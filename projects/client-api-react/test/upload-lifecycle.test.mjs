import assert from 'node:assert/strict';
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { renderToString } from 'react-dom/server.js';
import { Graphistry, ETLUploader } from '../src/index.js';

globalThis.window = new EventTarget();
const xhrs = [];
let connectedCount = 0;

const cache = {
  workbooks: { open: { $type: 'ref', value: ['workbooksById', 'w1'] } },
  workbooksById: { w1: { id: 'w1', views: { current: { $type: 'ref', value: ['workbooksById', 'w1', 'viewsById', 'v1'] } }, viewsById: { v1: { id: 'v1' } } } },
};
const createNodeMock = (element) => {
  if (element.type !== 'iframe') return {};
  let contentWindow;
  const postToParent = (data) => {
    const event = new Event('message');
    Object.defineProperties(event, {
      source: { value: contentWindow },
      origin: { value: 'https://hub.example' },
      data: { value: JSON.parse(JSON.stringify(data)) },
    });
    setTimeout(() => window.dispatchEvent(event), 0);
  };
  contentWindow = {
    postMessage(message) {
      if (message.type === 'ready') postToParent({ type: 'init', agent: 'graphistryjs', cache, subscriptionAPIVersion: 1 });
      else if (message.type === 'falcor-operation') {
        postToParent({ type: 'falcor-operation-' + message.id, kind: 'N', value: { jsonGraph: cache, paths: message.pathSets || [] } });
        postToParent({ type: 'falcor-operation-' + message.id, kind: 'C' });
      }
    },
  };
  return { addEventListener() {}, removeEventListener() {}, contentWindow };
};
class FakeXHR extends EventTarget {
  constructor() {
    super();
    this.upload = new EventTarget();
    this.readyState = 0;
    this.status = 0;
    this.response = null;
    this.responseType = '';
    this.aborted = false;
    xhrs.push(this);
  }
  open(method, url) { this.method = method; this.url = url; this.readyState = 1; }
  setRequestHeader() {}
  send(body) { this.body = body; }
  abort() { this.aborted = true; }
  fail() {
    this.status = 500;
    this.readyState = 4;
    this.response = { success: false };
    this.dispatchEvent(new Event('error'));
  }
  getAllResponseHeaders() { return 'content-type: application/json'; }
  respond(json) {
    this.status = 200;
    this.readyState = 4;
    this.response = json;
    this.dispatchEvent(new Event('load'));
  }
}

const savedXHR = globalThis.XMLHttpRequest;
globalThis.XMLHttpRequest = FakeXHR;
let renderer;
try {
  const originalRows = [{ s: 'a', d: 'b', v: 2 }];
  const bindings = { sourceField: 's', destinationField: 'd', idField: 'n' };
  const tree = (edges, extra = {}) => React.createElement(Graphistry, {
    graphistryHost: 'https://hub.example',
    apiKey: 'synthetic-test-key',
    showSplashScreen: true,
    onClientAPIConnected: () => { connectedCount += 1; },
    bindings,
    edges,
    ...extra,
  });
  const wait = () => new Promise((resolve) => setTimeout(resolve, 20));
  const iframeSrcs = () => renderer.root.findAllByType('iframe').map((node) => node.props.src);

  await act(async () => {
    renderer = TestRenderer.create(tree(originalRows), { createNodeMock });
    await wait();
  });
  assert.equal(xhrs.length, 1, 'mount starts one delayed synthetic upload');
  assert.equal(xhrs[0].method, 'POST');
  assert.match(xhrs[0].url, /^https:\/\/hub\.example\/etl\?key=synthetic-test-key&apiversion=1&/);
  assert.equal(xhrs[0].aborted, false, 'the loading-state rerender does not cancel the upload');

  await act(async () => {
    renderer.update(tree([...originalRows], { containerStyle: { width: '100%' } }));
    await wait();
  });
  assert.equal(xhrs.length, 1, 'equal row identities and an unrelated rerender do not duplicate the upload');
  assert.equal(xhrs[0].aborted, false, 'the delayed upload remains active across rerenders');

  await act(async () => {
    xhrs[0].respond({ success: true, dataset: 'uploaded-1' });
    await wait();
  });
  assert.equal(iframeSrcs().filter((src) => src.includes('dataset=uploaded-1')).length, 1,
    'the returned dataset is used in the visualization iframe URL');
  assert.ok(connectedCount > 0, 'post-response visualization completed the client API connection');

  await act(async () => {
    renderer.update(tree([{ s: 'b', d: 'c', v: 3 }]));
    await wait();
  });
  assert.equal(xhrs.length, 2, 'changed graph input starts a replacement upload');
  await act(async () => {
    renderer.update(tree([{ s: 'c', d: 'd', v: 4 }]));
    await wait();
  });
  assert.equal(xhrs.length, 3, 'a newer replacement starts its own upload');
  assert.equal(xhrs[1].aborted, true, 'the stale in-flight upload is cancelled');

  await act(async () => {
    xhrs[1].respond({ success: true, dataset: 'stale-upload' });
    await wait();
  });
  assert.equal(iframeSrcs().some((src) => src.includes('dataset=stale-upload')), false,
    'a late response from a replaced upload is ignored');

  await act(async () => renderer.unmount());
  assert.equal(xhrs[2].aborted, true, 'unmount cancels the current upload');

  const setterWrites = { old: [], latest: [] };
  const uploadProps = (which) => ({
    graphistryHost: 'https://hub.example',
    apiKey: 'synthetic-test-key',
    edges: originalRows,
    bindings,
    setLoading: (value) => setterWrites[which].push(['loading', value]),
    setDataset: (value) => setterWrites[which].push(['dataset', value]),
    setLoadingMessage: (value) => setterWrites[which].push(['message', value]),
  });
  await act(async () => {
    renderer = TestRenderer.create(React.createElement(ETLUploader, uploadProps('old')));
    await wait();
  });
  const beforeSetterUpdate = xhrs.length;
  await act(async () => {
    renderer.update(React.createElement(ETLUploader, uploadProps('latest')));
    await wait();
  });
  const retiredSuccessWrites = setterWrites.old.length;
  assert.equal(xhrs.length, beforeSetterUpdate, 'setter-only updates do not duplicate ETL POSTs');
  await act(async () => {
    xhrs[beforeSetterUpdate - 1].respond({ success: true, dataset: 'latest-setter-success' });
    await wait();
  });
  assert.equal(setterWrites.old.some(([kind]) => kind === 'dataset'), true,
    'the initial committed setters received the initial pending state');
  assert.equal(setterWrites.old.length, retiredSuccessWrites,
    'delayed success makes zero writes through retired setters');
  assert.equal(setterWrites.latest.some(([kind, value]) => kind === 'dataset' && value === 'latest-setter-success'), true,
    'delayed success uses the latest committed setters');
  await act(async () => renderer.unmount());

  const beforeErrorUpload = xhrs.length;
  await act(async () => {
    renderer = TestRenderer.create(React.createElement(ETLUploader, uploadProps('old')));
    await wait();
  });
  await act(async () => {
    renderer.update(React.createElement(ETLUploader, uploadProps('latest')));
    await wait();
  });
  const retiredErrorWrites = setterWrites.old.length;
  assert.equal(xhrs.length, beforeErrorUpload + 1, 'error case starts exactly one ETL POST');
  await act(async () => {
    xhrs[beforeErrorUpload].fail();
    await wait();
  });
  assert.equal(setterWrites.old.length, retiredErrorWrites,
    'delayed error makes zero writes through retired setters');
  assert.equal(setterWrites.latest.some(([kind, value]) => kind === 'message' && value === 'Error uploading graph'), true,
    'delayed error uses the latest committed setters');
  await act(async () => renderer.unmount());

  await act(async () => {
    renderer = TestRenderer.create(React.createElement(Graphistry, {
      loading: true,
      loadingMessage: 'Preparing data',
      showSplashScreen: false,
      showLoadingIndicator: true,
    }), { createNodeMock });
    await wait();
  });
  const placeholders = renderer.root.findAll((node) => node.props.className === 'graphistry-loading-placeholder-message');
  assert.equal(placeholders.length, 1, 'loading placeholder remains mounted without graph input');
  assert.equal(placeholders[0].findByType('p').children.join(''), 'Preparing data',
    'initial host mismatch preserves the requested loading message');
  await act(async () => {
    renderer.update(React.createElement(Graphistry, {
      loading: true,
      loadingMessage: 'Preparing data',
      showSplashScreen: false,
      edges: [],
    }), { createNodeMock });
    await wait();
  });
  assert.equal(renderer.root.findAll((node) => node.props.className === 'graphistry-loading-placeholder-message').length, 0,
    'an explicitly supplied empty graph clears the initial loading placeholder');
  await act(async () => renderer.unmount());

  await act(async () => {
    renderer = TestRenderer.create(React.createElement(Graphistry, {
      dataset: 'before-init',
      graphistryHost: 'https://hub.example',
      showSplashScreen: false,
    }), { createNodeMock });
    await wait();
  });
  await act(async () => {
    renderer.update(React.createElement(Graphistry, {
      dataset: undefined,
      graphistryHost: 'https://hub.example',
      edges: [],
      showSplashScreen: false,
    }), { createNodeMock });
    await wait();
  });
  assert.equal(renderer.root.findAll((node) =>
    node.props.className === 'graphistry-loading-placeholder-message' &&
    node.findByType('p').children.join('') === 'Fetching session').length, 0,
  'removing an explicit dataset before initialization does not leave a Fetching session placeholder');
  assert.equal(renderer.root.findAllByType('iframe').length, 0,
    'removing the explicit dataset before initialization clears its iframe');
  await act(async () => renderer.unmount());

  const previousError = console.error;
  const serverWarnings = [];
  console.error = (...args) => serverWarnings.push(args.join(' '));
  try {
    renderToString(React.createElement(ETLUploader, {
      edges: originalRows,
      bindings,
      setLoading() {},
      setDataset() {},
      setLoadingMessage() {},
    }));
  } finally {
    console.error = previousError;
  }
  assert.equal(serverWarnings.some((warning) => warning.includes('useLayoutEffect does nothing on the server')), false,
    'server rendering does not warn about useLayoutEffect');
} finally {
  globalThis.XMLHttpRequest = savedXHR;
}
console.log('ETLUploader delayed rerender, response dataset, stale replacement, and unmount cancellation PASS');
