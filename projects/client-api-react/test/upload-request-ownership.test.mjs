import assert from 'node:assert/strict';
import React, { useState } from 'react';
import TestRenderer, { act } from 'react-test-renderer';

globalThis.window = new EventTarget();
const { Graphistry, ETLUploader } = await import('../src/index.js?request-ownership');
const requests = [];
class FakeXHR extends EventTarget {
  constructor() {
    super();
    this.upload = new EventTarget();
    this.readyState = 0;
    this.status = 0;
    this.response = null;
    this.aborted = false;
    requests.push(this);
  }
  open(method, url) { this.method = method; this.url = url; this.readyState = 1; }
  setRequestHeader() {}
  send(body) { this.body = body; }
  abort() { this.aborted = true; }
  getAllResponseHeaders() { return 'content-type: application/json'; }
  respond(response) {
    this.status = 200;
    this.readyState = 4;
    this.response = response;
    this.dispatchEvent(new Event('load'));
  }
  fail() {
    this.status = 500;
    this.readyState = 4;
    this.response = { success: false };
    this.dispatchEvent(new Event('error'));
  }
}
const savedXHR = globalThis.XMLHttpRequest;
const savedWarn = console.warn;
const savedError = console.error;
const expectedUploadErrors = [];
globalThis.XMLHttpRequest = FakeXHR;
console.warn = (...args) => {
  if (!String(args[0]).includes('ETLUploader will be switching to JWT based methods')) savedWarn(...args);
};
console.error = (...args) => {
  if (args[0] === 'upload failed' || args[0] === 'error uploading graph') expectedUploadErrors.push(args[0]);
  else savedError(...args);
};
const bindings = { sourceField: 's', destinationField: 'd' };
const rows = [{ s: 'A', d: 'C' }];
let renderer;
try {
  for (const [label, input] of [
    ['nodes only', { nodes: [{ id: 'n' }] }],
    ['bindings only', { bindings }],
    ['empty edges', { edges: [] }],
  ]) {
    act(() => {
      renderer = TestRenderer.create(React.createElement(Graphistry, {
        loading: true,
        loadingMessage: 'Preparing data',
        showSplashScreen: false,
        graphistryHost: 'https://hub.example',
        ...input,
      }));
    });
    assert.equal(renderer.root.findAll((node) =>
      node.props.className === 'graphistry-loading-placeholder-message').length, 0,
    label + ' is graph intent and clears the initial loading placeholder');
    act(() => renderer.unmount());
  }

  const idleWrites = [];
  act(() => {
    renderer = TestRenderer.create(React.createElement(ETLUploader, {
      graphistryHost: 'https://hub.example',
      apiKey: 'synthetic',
      setLoading: (v) => idleWrites.push(['loading', v]),
      setDataset: (v) => idleWrites.push(['dataset', v]),
      setLoadingMessage: (v) => idleWrites.push(['message', v]),
    }));
  });
  assert.deepEqual(idleWrites, [], 'host/key-only idle input makes no setter writes');
  act(() => renderer.unmount());


  const committedFrames = [];
  const createNodeMock = (element) => element.type === 'iframe'
    ? { addEventListener() {}, removeEventListener() {}, contentWindow: { postMessage() {} } }
    : {};
  let graphRenderer;
  function HostOwner({ host }) {
    React.useLayoutEffect(() => {
      if (host === 'https://b.example' && graphRenderer) {
        committedFrames.push(graphRenderer.root.findAllByType('iframe').map((node) => node.props.src));
      }
    }, [host]);
    return React.createElement(Graphistry, {
      graphistryHost: host,
      apiKey: 'synthetic',
      edges: rows,
      bindings,
      showSplashScreen: true,
    });
  }
  const hostSwitchStart = requests.length;
  await act(async () => {
    graphRenderer = TestRenderer.create(React.createElement(HostOwner, { host: 'https://a.example' }), { createNodeMock });
  });
  await act(async () => {
    requests[hostSwitchStart].respond({ success: true, dataset: 'A-render-owner' });
  });
  assert.ok(graphRenderer.root.findAllByType('iframe').some((node) =>
    node.props.src.includes('a.example') && node.props.src.includes('dataset=A-render-owner')),
  'host A renders its completed upload');
  await act(async () => {
    graphRenderer.update(React.createElement(HostOwner, { host: 'https://b.example' }));
  });
  assert.equal(committedFrames.some((frameSet) => frameSet.some((src) =>
    src.includes('b.example') && src.includes('dataset=A-render-owner'))),
  false, 'A dataset must not appear in B iframe in the committed layout');
  await act(async () => {
    requests[hostSwitchStart + 1].respond({ success: true, dataset: 'B-render-owner' });
  });
  assert.ok(graphRenderer.root.findAllByType('iframe').some((node) =>
    node.props.src.includes('b.example') && node.props.src.includes('dataset=B-render-owner')),
  'host B eventually renders its own completed upload');
  act(() => graphRenderer.unmount());

  for (const action of ['unmount', 'replace', 'same', 'explicit']) {
    for (const trigger of ['success', 'error', 'errorAfterDataset']) {
      const start = requests.length;
      const writes = [];
      let switched = false;
      let ready = false;
      let didUnmount = false;
      const change = () => {
        if (switched) return;
        switched = true;
        if (action === 'unmount') {
          renderer.unmount();
          didUnmount = true;
        } else renderer.update(props('B'));
      };
      const props = (id) => React.createElement(ETLUploader, {
        apiKey: 'synthetic',
        graphistryHost: 'https://hub.example',
        edges: id === 'B' && action === 'replace' ? [{ s: 'B', d: 'C' }] : rows,
        bindings,
        dataset: id === 'B' && action === 'explicit' ? 'explicit-override' : undefined,
        setLoading: (value) => {
          if (switched) writes.push([id, 'loading', value]);
          if (id === 'A' && ready && !value && trigger !== 'errorAfterDataset') change();
        },
        setDataset: (value) => {
          if (switched) writes.push([id, 'dataset', value]);
          if (id === 'A' && ready && trigger === 'errorAfterDataset' && value === null) change();
        },
        setLoadingMessage: (value) => {
          if (switched) writes.push([id, 'message', value]);
        },
      });

      act(() => { renderer = TestRenderer.create(props('A')); });
      ready = true;
      {
        if (trigger === 'success') requests[start].respond({ success: true, dataset: 'A-result' });
        else requests[start].fail();
      } await act(async () => {});

      const nullDatasetWrites = writes.filter(([, kind, value]) => kind === 'dataset' && value === null);
      const staleResultWrites = writes.filter(([, kind, value]) => kind === 'dataset' && value === 'A-result');
      const staleErrorWrites = writes.filter(([, kind, value]) => kind === 'message' && value === 'Error uploading graph');
      if (action === 'same') {
        if (trigger === 'success') {
          assert.deepEqual(writes, [['B', 'dataset', 'A-result']],
            'same-input setter replacement stays live for success');
        } else if (trigger === 'error') {
          assert.deepEqual(writes, [['B', 'dataset', null], ['B', 'message', 'Error uploading graph']],
            'same-input error preserves both dataset cleanup and error message through current setters');
        } else {
          assert.deepEqual(writes, [['B', 'message', 'Error uploading graph']],
            'same-input setter replacement stays live after dataset cleanup');
        }
        assert.equal(requests.length, start + 1, 'same-input replacement does not duplicate POST');
      } else {
        assert.deepEqual(staleResultWrites, [], action + ' prevents A result writes after committed ' + action);
        assert.deepEqual(staleErrorWrites, [], action + ' prevents A error-message writes after committed ' + action);
        const expectedNullWrites = action === 'replace' ? 1 : 0;
        assert.equal(nullDatasetWrites.length, expectedNullWrites,
          action + ' prevents stale null cleanup; only a replacement B setup may clear its own dataset');
        assert.ok(switched, action + ' transition happened synchronously in the setter');
      }

      if (action === 'replace') {
        assert.equal(requests.length, start + 2, 'replacement starts exactly one B request');
        act(() => requests[start + 1].respond({ success: true, dataset: 'B-result' }));
        assert.ok(writes.some(([owner, kind, value]) =>
          owner === 'B' && kind === 'dataset' && value === 'B-result'),
        'replacement request B completes through B setters');
      }
      if (action === 'unmount') assert.equal(didUnmount, true);
      if (action !== 'unmount') act(() => renderer.unmount());
    }
  }

  const queuedWrites = [];
  let setGraph;
  function QueuedOwner() {
    const [graph, updateGraph] = useState('A');
    setGraph = updateGraph;
    return React.createElement(ETLUploader, {
      apiKey: 'synthetic',
      graphistryHost: 'https://hub.example',
      edges: [{ s: graph, d: 'C' }],
      bindings,
      setLoading: (value) => {
        if (graph === 'A' && !value) queueMicrotask(() => setGraph('B'));
      },
      setDataset: (value) => queuedWrites.push([graph, value]),
      setLoadingMessage() {},
    });
  }
  const queuedStart = requests.length;
  await act(async () => {
    renderer = TestRenderer.create(React.createElement(QueuedOwner));
  });
  await act(async () => {
    requests[queuedStart].respond({ success: true, dataset: 'A-result' });
    await Promise.resolve();
  });
  assert.ok(queuedWrites.some(([owner, value]) => owner === 'A' && value === 'A-result'),
    'an update queued for a later microtask is not mistaken for an already committed replacement');
  assert.equal(queuedWrites.some(([owner, value]) => owner === 'B' && value === 'A-result'), false,
    'the queued replacement never receives A data through B setters');
  assert.equal(requests.length, queuedStart + 2, 'queued B input starts after its commit');
  act(() => renderer.unmount());

  assert.equal(expectedUploadErrors.length, 2,
    'success/error callback controls exercised expected upload failure logging without hiding other errors');
  console.log('ETLUploader idle/partial classification and 12 synchronous reentry transitions PASS');
} finally {
  globalThis.XMLHttpRequest = savedXHR;
  console.warn = savedWarn;
  console.error = savedError;
}
