const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');

const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'https://host.test', pretendToBeVisual: true });
global.window = dom.window;
global.document = dom.window.document;
global.navigator = dom.window.navigator;
global.HTMLElement = dom.window.HTMLElement;
global.Event = dom.window.Event;
global.MessageEvent = dom.window.MessageEvent;
global.requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window);
global.cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(dom.window);

const uploadRequests = [];
class MockUploadXMLHttpRequest {
  constructor() {
    this.listeners = new Map();
    this.headers = {};
    this.status = 0;
    this.readyState = 0;
    this.response = null;
    this.aborted = false;
  }
  addEventListener(name, callback) {
    const listeners = this.listeners.get(name) || [];
    listeners.push(callback);
    this.listeners.set(name, listeners);
  }
  removeEventListener(name, callback) {
    this.listeners.set(name, (this.listeners.get(name) || []).filter((item) => item !== callback));
  }
  dispatch(name) {
    for (const callback of this.listeners.get(name) || []) callback.call(this, { type: name, target: this });
  }
  open(method, url) {
    this.method = method;
    this.url = url;
    this.readyState = 1;
  }
  setRequestHeader(name, value) { this.headers[name] = value; }
  getAllResponseHeaders() { return 'content-type: application/json\r\n'; }
  getResponseHeader(name) { return name.toLowerCase() === 'content-type' ? 'application/json' : null; }
  send(body) {
    this.body = body;
    uploadRequests.push(this);
  }
  respond(dataset = 'mock-upload-dataset') {
    this.status = 200;
    this.statusText = 'OK';
    this.readyState = 4;
    this.response = { success: true, dataset };
    this.dispatch('load');
  }
  abort() { this.aborted = true; this.dispatch('abort'); }
}
global.XMLHttpRequest = MockUploadXMLHttpRequest;
dom.window.XMLHttpRequest = MockUploadXMLHttpRequest;

const React = require('react');
const { jsx } = require('react/jsx-runtime');
const ReactDOM = require('react-dom');
global.IS_REACT_ACT_ENVIRONMENT = true;
const { act } = React.act ? React : require('react-dom/test-utils');
const { Graphistry } = require('@graphistry/client-api-react');
const { assertDefaultsOnly } = require('./defaults-only.cjs');
const calls = [];
const connected = [];
const updateObservable = [];
const warnings = [];
const errors = [];
const actWarnings = [];
const pending = new Set();
console.debug = () => {};
console.info = () => {};
console.log = () => {};
console.warn = (...args) => warnings.push(args.map(String).join(' '));
console.error = (...args) => {
  const message = args.map((value) => {
    if (typeof value === 'string') return value;
    if (value && value.message) return value.message;
    if (value && value.e && value.e.message) return value.e.message;
    return String(value);
  }).join(' ');
  if (/^(?:Warning: )?You seem to have overlapping act\(\) calls/.test(message)) actWarnings.push(message);
  else errors.push(message);
};
const vizOrigin = 'https://hub.graphistry.com';
const contentWindowDescriptor = Object.getOwnPropertyDescriptor(window.HTMLIFrameElement.prototype, 'contentWindow');
const patchedFrames = new WeakSet();
let duplicateInitialModelGet = process.env.REACT_FIXTURE?.startsWith('react19');
let duplicateModelGetPending = false;
let delayInitialSetReply = false;
let delayInitialSetReplyOutsideAct = false;
let delayInitialSetReplyMs = 100;
let delayNextFilterCallReply = false;

function cache(viewName) {
  const workbook = 'w';
  const session = new URLSearchParams(document.querySelector('iframe')?.src || '').get('session') || 's1';
  const view = viewName || 'view-' + session;
  return { workbooks: { open: { $type: 'ref', value: ['workbooksById', workbook] } }, workbooksById: {
    [workbook]: { id: workbook, views: { current: { $type: 'ref', value: ['workbooksById', workbook, 'viewsById', view] } }, viewsById: { [view]: { id: view } } }
  } };
}
function emit(frame, data) {
  window.dispatchEvent(new window.MessageEvent('message', { data, origin: vizOrigin, source: frame }));
}
Object.defineProperty(window.HTMLIFrameElement.prototype, 'contentWindow', {
  configurable: true,
  get() {
    const child = contentWindowDescriptor.get.call(this);
    if (!patchedFrames.has(child)) {
      patchedFrames.add(child);
      Object.defineProperty(child, 'postMessage', { configurable: true, value: (data) => {
        const frame = child.frameElement;
        if (!frame || frame.ownerDocument.defaultView !== window) return;
        calls.push(data);
        const currentCache = cache();
        const reply = (kind, value) => {
          emit(child, { type: 'falcor-operation-' + data.id, kind, ...(value ? { value } : {}) });
          if (kind === 'C') pending.delete(data.id);
        };
        if (data.type === 'ready') {
          let initialCache = currentCache;
          if (duplicateInitialModelGet) {
            duplicateInitialModelGet = false;
            duplicateModelGetPending = true;
            initialCache = cache();
            const currentView = initialCache.workbooksById.w.views.current.value.at(-1);
            delete initialCache.workbooksById.w.viewsById[currentView].id;
          }
          setTimeout(() => emit(child, { type: 'init', agent: 'graphistryjs', cache: initialCache, subscriptionAPIVersion: 1 }), 0);
        } else if (data.type === 'falcor-operation' && data.method === 'get') {
          pending.add(data.id);
          const repeatForSameModel = duplicateModelGetPending;
          if (repeatForSameModel) {
            duplicateModelGetPending = false;
            delayInitialSetReply = true;
          }
          setTimeout(async () => {
            const sendFirstResponse = () => reply('N', { jsonGraph: currentCache, paths: data.pathSets || [] });
            if (repeatForSameModel) await act(async () => {
              sendFirstResponse();
              await new Promise((resolve) => setTimeout(resolve, 0));
            });
            else sendFirstResponse();
            if (repeatForSameModel) {
              setTimeout(async () => {
                await act(async () => {
                  calls.push({ type: 'test-same-model-get-response', id: data.id });
                  reply('N', { jsonGraph: currentCache, paths: data.pathSets || [] });
                  reply('C');
                  await new Promise((resolve) => setTimeout(resolve, 0));
                });
              }, 0);
            } else {
              reply('C');
            }
          }, 0);
        } else if (data.type === 'falcor-operation') {
          pending.add(data.id);
          const envelope = data.jsonGraphEnvelope || {};
          const response = () => {
            let value;
            if (data.method === 'call') {
              const jsonGraph = {};
              let node = jsonGraph;
              data.callPath.forEach((part, index) => {
                if (index === data.callPath.length - 1) node[part] = { $type: 'atom', value: true };
                else node = node[part] = node[part] || {};
              });
              value = { jsonGraph, paths: [data.callPath] };
            } else {
              value = { jsonGraph: envelope.jsonGraph || {}, paths: envelope.paths || [] };
            }
            reply('N', value);
            reply('C');
          };
          const isFilterAdd = data.method === 'call' && JSON.stringify(data.callPath).includes('"filters","add"');
          if (delayInitialSetReply) setTimeout(async () => {
            delayInitialSetReply = false;
            if (delayInitialSetReplyOutsideAct) {
              delayInitialSetReplyOutsideAct = false;
              response();
            } else {
              await act(async () => {
                response();
                await new Promise((resolve) => setTimeout(resolve, 0));
              });
            }
          }, delayInitialSetReplyMs);
          else if (delayNextFilterCallReply && isFilterAdd) {
            delayNextFilterCallReply = false;
            setTimeout(async () => {
              await act(async () => {
                response();
                await new Promise((resolve) => setTimeout(resolve, 0));
              });
            }, 250);
          } else setTimeout(response, 0);
        }
      } });
    }
    return child;
  }
});

const rootNode = document.getElementById('root');
const root = parseInt(React.version, 10) >= 18 ? require('react-dom/client').createRoot(rootNode) : null;
const fixtureVersion = Number.parseInt(React.version, 10);
const checksLegacyRef = fixtureVersion < 18;
const apiRef = checksLegacyRef ? React.createRef() : null;
let onConnected = (g) => connected.push(['old', g]);
function element(session, backgroundColor, callback = onConnected, dataset = 'dataset-1', filters) {
  return React.createElement(Graphistry, {
    ...(apiRef ? { ref: apiRef } : {}),
    graphistryHost: vizOrigin, dataset: dataset === null ? undefined : dataset, session, backgroundColor,
    ...(filters === undefined ? {} : { filters }),
    showLoadingIndicator: false, onClientAPIConnected: callback,
    onUpdateObservableG: (error, value) => updateObservable.push([error, value])
  });
}
async function assertPublishedImportStyles() {
  const rootCjs = require('@graphistry/client-api-react');
  const rootEsm = await import('@graphistry/client-api-react');
  const deepCjs = require('@graphistry/client-api-react/dist/index.cjs.js');
  for (const [style, module] of [['root CJS require', rootCjs], ['dist/index.cjs.js', deepCjs]]) {
    assert.ok(module.Graphistry, style + ' exposes the Graphistry component');
  }
  assert.ok(rootEsm.Graphistry, 'root ESM import exposes the named Graphistry export');
  assert.ok(rootEsm.default?.Graphistry, 'root ESM import exposes the namespace default');
  assert.equal(rootEsm.default.Graphistry, rootEsm.Graphistry, 'namespace default and named Graphistry are identical');
}

function render(value) {
  act(() => {
    if (root) root.render(value);
    else ReactDOM.render(value, rootNode);
  });
}
async function settle() { await act(async () => { await new Promise((resolve) => setTimeout(resolve, 80)); }); }
async function waitForIdle() {
  const deadline = Date.now() + 3000;
  let quietSince = pending.size ? 0 : Date.now();
  while (Date.now() < deadline) {
    if (pending.size) quietSince = 0;
    else if (!quietSince) quietSince = Date.now();
    if (quietSince && Date.now() - quietSince >= 250) break;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  assert.equal(pending.size, 0, 'mock iframe completed every request before navigation');
}

async function assertReact18SuspenseUploadRestart() {
  const strictFixture = process.env.REACT_FIXTURE.endsWith('-strict');
  const selectedCase = process.env.REACT_SUSPENSE_CASE;
  assert.ok(!selectedCase || ['pending', 'settled', 'idle'].includes(selectedCase),
    'REACT_SUSPENSE_CASE must be pending, settled, or idle');
  const wrapStrict = (value) => strictFixture ? React.createElement(React.StrictMode, null, value) : value;
  const makeGraph = (key, withGraph = true) => React.createElement(Graphistry, {
    graphistryHost: vizOrigin,
    apiKey: 'fixture-api-key',
    ...(withGraph ? {
      nodes: [{ id: key + '-node-1' }, { id: key + '-node-2' }],
      edges: [{ source: key + '-node-1', target: key + '-node-2' }],
      bindings: { idField: 'id', sourceField: 'source', destinationField: 'target' }
    } : {}),
    showLoadingIndicator: false,
    showSplashScreen: false,
    onClientAPIConnected: onConnected,
    onUpdateObservableG: (error, value) => updateObservable.push([error, value])
  });
  const makeHarness = (initialGraph) => {
    let graph = initialGraph;
    let shouldSuspend = false;
    let resolveSuspender;
    const suspended = new Promise((resolve) => { resolveSuspender = resolve; });
    function Suspender() {
      if (shouldSuspend) throw suspended;
      return null;
    }
    return {
      tree() {
        return React.createElement(React.Suspense, {
          fallback: React.createElement('div', { 'data-suspense-fallback': 'true' }, 'Suspended')
        }, graph, React.createElement(Suspender));
      },
      setGraph(value) { graph = value; },
      suspend() { shouldSuspend = true; },
      reveal() {
        shouldSuspend = false;
        resolveSuspender();
      }
    };
  };
  const displayDatasets = () => [...rootNode.querySelectorAll('iframe')]
    .map((iframe) => new URL(iframe.src).searchParams.get('dataset'));
  const hasLoadingPlaceholder = () => {
    const container = rootNode.firstElementChild;
    for (let child = container && container.firstElementChild; child; child = child.nextElementSibling) {
      if (child.className === 'graphistry-loading-placeholder') return true;
    }
    return false;
  };
  const finishHarness = async () => {
    render(null);
    await settle();
    await waitForIdle();
    assert.equal(rootNode.firstElementChild, null, 'Suspense regression fixture fully unmounted');
  };

  if (!selectedCase || selectedCase === 'pending') {
    const graph = makeGraph('suspense-pending');
    const harness = makeHarness(graph);
    const start = uploadRequests.length;
    render(wrapStrict(harness.tree()));
    await settle();
    const initial = uploadRequests.slice(start);
    assert.ok(initial.length >= 1, 'Graphistry started an upload before its sibling suspended');
    assert.equal(initial.filter((request) => !request.aborted).length, 1,
      'StrictMode replay settled to one live pending upload before the Suspense transition');
    const strictReplayAborts = initial.filter((request) => request.aborted).length;
    assert.equal(strictReplayAborts, 1, 'StrictMode mount replay abort was recorded before the Suspense hide/reveal transition');
    const liveBeforeHide = initial.filter((request) => !request.aborted);
    const beforeHide = uploadRequests.length;
    harness.suspend();
    render(wrapStrict(harness.tree()));
    await settle();
    assert.ok(rootNode.querySelector('[data-suspense-fallback="true"]'), 'the sibling suspender showed the Suspense fallback');
    assert.equal(liveBeforeHide.filter((request) => request.aborted).length, 1,
      'hiding the stable Graphistry child canceled its one live upload');
    assert.equal(uploadRequests.length, beforeHide, 'suspending did not start another upload');

    await act(async () => {
      harness.reveal();
      await Promise.resolve();
    });
    await settle();
    assert.equal(rootNode.querySelector('[data-suspense-fallback="true"]'), null, 'resolving the sibling revealed Graphistry');
    const replacement = uploadRequests.slice(beforeHide);
    assert.equal(replacement.length, 1, 'Suspense reveal restarted exactly one replacement upload');
    assert.equal(replacement[0].aborted, false, 'the replacement upload remains live after reveal');
    const connectionsBeforeReplacement = connected.length;
    await act(async () => {
      replacement[0].respond('suspense-replacement-dataset');
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    await settle();
    await waitForIdle();
    assert.deepEqual(displayDatasets(), ['suspense-replacement-dataset'],
      'only the replacement upload dataset was rendered after reveal');
    assert.ok(connected.length > connectionsBeforeReplacement,
      'the replacement upload iframe established its new Graphistry client connection');
    process.stdout.write(JSON.stringify({ react: React.version, case: 'pending', strictReplayAborts,
      canceledOnHide: 1, replacementUploads: replacement.length, renderedDatasets: displayDatasets() }) + '\n');
    await finishHarness();
  }

  if (!selectedCase || selectedCase === 'settled') {
    const graph = makeGraph('suspense-settled');
    const harness = makeHarness(graph);
    const start = uploadRequests.length;
    render(wrapStrict(harness.tree()));
    await settle();
    const initial = uploadRequests.slice(start);
    assert.equal(initial.filter((request) => !request.aborted).length, 1,
      'StrictMode replay settled to one live upload before completion');
    const strictReplayAborts = initial.filter((request) => request.aborted).length;
    assert.equal(strictReplayAborts, 1, 'StrictMode replay is counted separately in the settled case');
    const upload = initial.find((request) => !request.aborted);
    const connectionsBeforeUpload = connected.length;
    await act(async () => {
      upload.respond('suspense-settled-dataset');
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    await settle();
    await waitForIdle();
    assert.deepEqual(displayDatasets(), ['suspense-settled-dataset'], 'the settled upload dataset rendered before hide');
    assert.ok(connected.length > connectionsBeforeUpload, 'the settled iframe connected before hide');
    const uploadsAfterCompletion = uploadRequests.length;
    harness.suspend();
    render(wrapStrict(harness.tree()));
    await settle();
    assert.ok(rootNode.querySelector('[data-suspense-fallback="true"]'), 'the settled child entered the Suspense fallback');
    assert.equal(upload.aborted, false, 'hide did not abort an already completed upload');
    await act(async () => {
      harness.reveal();
      await Promise.resolve();
    });
    await settle();
    assert.equal(rootNode.querySelector('[data-suspense-fallback="true"]'), null, 'the settled Graphistry child was revealed');
    assert.equal(uploadRequests.length, uploadsAfterCompletion,
      'revealing a settled input did not issue a duplicate upload');
    assert.deepEqual(displayDatasets(), ['suspense-settled-dataset'],
      'the settled dataset was preserved across Suspense hide/reveal');
    process.stdout.write(JSON.stringify({ react: React.version, case: 'settled', strictReplayAborts,
      uploadsAfterCompletion, uploadsAfterReveal: uploadRequests.length, renderedDatasets: displayDatasets() }) + '\n');
    await finishHarness();
  }

  if (!selectedCase || selectedCase === 'idle') {
    const harness = makeHarness(makeGraph('suspense-pending-to-idle'));
    const start = uploadRequests.length;
    render(wrapStrict(harness.tree()));
    await settle();
    const initial = uploadRequests.slice(start);
    assert.equal(initial.filter((request) => !request.aborted).length, 1,
      'StrictMode replay left one live upload before the pending-to-idle transition');
    const live = initial.find((request) => !request.aborted);
    assert.equal(hasLoadingPlaceholder(), true, 'the pending graph shows loading before it is hidden');
    const beforeHide = uploadRequests.length;
    harness.suspend();
    render(wrapStrict(harness.tree()));
    await settle();
    assert.ok(rootNode.querySelector('[data-suspense-fallback="true"]'), 'pending input showed the Suspense fallback');
    assert.equal(live.aborted, true, 'hide canceled the pending upload before graph props were removed');
    harness.setGraph(makeGraph('suspense-pending-to-idle', false));
    render(wrapStrict(harness.tree()));
    await settle();
    await act(async () => {
      harness.reveal();
      await Promise.resolve();
    });
    await settle();
    assert.equal(rootNode.querySelector('[data-suspense-fallback="true"]'), null, 'the idle Graphistry child was revealed');
    assert.equal(uploadRequests.length, beforeHide, 'pending-to-idle reveal did not restart an unnecessary upload');
    assert.equal(hasLoadingPlaceholder(), false,
      'removing graph props while hidden cleared the loading placeholder on reveal');
    const container = rootNode.firstElementChild;
    const containerChildren = [];
    for (let child = container && container.firstElementChild; child && containerChildren.length < 10; child = child.nextElementSibling) {
      containerChildren.push(child);
    }
    const idleIframe = containerChildren.find((child) => child.tagName === 'IFRAME');
    const idleDataset = idleIframe ? new URL(idleIframe.src).searchParams.get('dataset') : null;
    assert.equal(Boolean(idleDataset), false, 'pending-to-idle reveal rendered no uploaded dataset');
    process.stdout.write(JSON.stringify({ react: React.version, case: 'idle', beforeHide,
      uploadsAfterReveal: uploadRequests.length, loadingPlaceholder: false, renderedDataset: idleDataset }) + '\n');
    await finishHarness();
  }
}

(async () => {
  const isStrict = process.env.REACT_FIXTURE.endsWith('-strict');
  await assertPublishedImportStyles();
  await assertDefaultsOnly({ React, jsx, Graphistry, render, strict: isStrict, settle, waitForIdle, rootNode, calls,
    isInitialSetPending: () => delayInitialSetReply });
  assert.equal(rootNode.firstElementChild, null, 'defaults-only fixture was fully unmounted before upload lifecycle checks');
  calls.length = 0;
  connected.length = 0;
  updateObservable.length = 0;
  uploadRequests.length = 0;
  render(React.createElement(Graphistry, {
    graphistryHost: vizOrigin,
    apiKey: 'fixture-api-key',
    nodes: [{ id: 'node-1' }, { id: 'node-2' }],
    edges: [{ source: 'node-1', target: 'node-2' }],
    bindings: { idField: 'id', sourceField: 'source', destinationField: 'target' },
    showLoadingIndicator: false,
    showSplashScreen: false,
    onClientAPIConnected: onConnected,
    onUpdateObservableG: (error, value) => updateObservable.push([error, value])
  }));
  await settle();
  await waitForIdle();
  assert.equal(uploadRequests.length, 1, 'Graphistry nodes/edges rendered ETLUploader exactly once');
  const upload = uploadRequests[0];
  assert.equal(upload.method, 'POST', 'ETLUploader used POST');
  assert.equal(new URL(upload.url).origin, vizOrigin, 'ETLUploader targeted the mocked Hub origin');
  assert.equal(new URL(upload.url).pathname, '/etl', 'ETLUploader targeted the upload endpoint');
  const payload = JSON.parse(upload.body);
  assert.equal(payload.type, 'edgelist', 'ETLUploader selected the edge-list API');
  assert.equal(payload.graph.length, 1, 'ETLUploader sent graph edges');
  assert.equal(payload.labels.length, 2, 'ETLUploader sent node labels');
  assert.deepEqual(payload.bindings, { idField: 'id', sourceField: 'source', destinationField: 'target' },
    'ETLUploader sent graph bindings');
  await act(async () => {
    upload.respond();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 80)); });
  await waitForIdle();
  assert.ok([...rootNode.querySelectorAll('iframe')].some((iframe) =>
    new URL(iframe.src).searchParams.get('dataset') === 'mock-upload-dataset'),
  'ETLUploader mounted the iframe for the returned synthetic dataset');
  assert.ok(connected.length > 0,
    'the returned upload dataset completed the Graphistry client connection handshake');

  render(null);
  await settle();
  await waitForIdle();
  assert.equal(rootNode.firstElementChild, null, 'upload lifecycle fixture was fully unmounted before compatibility checks');
  if (fixtureVersion === 18) await assertReact18SuspenseUploadRestart();
  calls.length = 0;
  connected.length = 0;
  updateObservable.length = 0;
  render(isStrict ? React.createElement(React.StrictMode, null, element('s1', 'red')) : element('s1', 'red'));
  await settle();
  assert.ok(document.querySelector('iframe'), 'Graphistry mounted an iframe');
  if (checksLegacyRef) assert.ok(apiRef.current && apiRef.current.g, 'the imperative ref exposes the attached client');
  assert.equal(new URL(document.querySelector('iframe').src).searchParams.get('play'), '5000', 'defaultProps supplied the default play setting');
  assert.ok(updateObservable.some(([, value]) => value && value.subscription), 'onUpdateObservableG received the live subscription');
  await waitForIdle();
  const oldCount = connected.filter(([label]) => label === 'old').length;

  const currentCallback = (g) => connected.push(['current', g]);
  const sharedFilter = 'point:degree > 0';
  const nextFilters = [sharedFilter, 'point:degree > 1'];
  render(isStrict ? React.createElement(React.StrictMode, null, element('s2', 'blue', currentCallback, 'dataset-1', [sharedFilter])) : element('s2', 'blue', currentCallback, 'dataset-1', [sharedFilter]));
  await settle();
  await waitForIdle();
  assert.ok(connected.filter(([label]) => label === 'current').length > 0,
    `the latest callback handled the new iframe session: ${JSON.stringify({ connected: connected.map(([label]) => label), calls: calls.map((x) => [x.type, x.method]) })}`);
  const latestSet = calls.filter((message) => message.type === 'falcor-operation' && message.method === 'set')
    .map((message) => JSON.stringify(message.jsonGraphEnvelope));
  assert.ok(latestSet.some((body) => body.includes('blue')), 'the latest backgroundColor prop was applied after reload');
  assert.ok(connected.filter(([label]) => label === 'old').length <= oldCount, 'the stale callback did not handle the new session');

  const beforePageReload = connected.at(-1)[1];
  const sameIframe = document.querySelector('iframe');
  const callsBeforeReload = calls.length;
  delayNextFilterCallReply = true;
  act(() => emit(sameIframe.contentWindow, {
    type: 'init', agent: 'graphistryjs', cache: cache('view-lifecycle-reload'), subscriptionAPIVersion: 1
  }));
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });
  assert.equal(delayNextFilterCallReply, false, 'replacement Model started its initial filter command');
  render(isStrict ? React.createElement(React.StrictMode, null, element('s2', 'blue', currentCallback, 'dataset-1', nextFilters)) : element('s2', 'blue', currentCallback, 'dataset-1', nextFilters));
  await waitForIdle();
  const afterPageReload = connected.at(-1)[1];
  const reloadFilterCalls = calls.slice(callsBeforeReload).filter((message) =>
    message.type === 'falcor-operation' && message.method === 'call' &&
    JSON.stringify(message.callPath).includes('"filters","add"'));
  assert.equal(reloadFilterCalls.filter((message) => JSON.stringify(message).includes(sharedFilter)).length, 1,
    'reload initialization and a concurrent prop change submit a shared filter only once');
  assert.equal(reloadFilterCalls.filter((message) => JSON.stringify(message).includes('point:degree > 1')).length, 1,
    'the prop added during reload initialization is applied once after the initial pass');
  assert.notStrictEqual(afterPageReload.models.model, beforePageReload.models.model,
    'a legitimate same-iframe page reload installs a fresh Model');
  const replacementViewPath = afterPageReload.models.view.getPath();
  assert.ok(replacementViewPath && replacementViewPath.includes('viewsById'),
    'the replacement Model exposes its reloaded view path');
  const replacementViewId = replacementViewPath.at(-1);
  const beforeReplacementPropSets = calls.length;
  render(isStrict ? React.createElement(React.StrictMode, null, element('s2', 'green', currentCallback, 'dataset-1', nextFilters)) : element('s2', 'green', currentCallback, 'dataset-1', nextFilters));
  await settle();
  await waitForIdle();
  const afterReloadSets = calls.slice(beforeReplacementPropSets)
    .filter((message) => message.type === 'falcor-operation' && message.method === 'set');
  assert.ok(afterReloadSets.some(({ jsonGraphEnvelope }) =>
    (jsonGraphEnvelope.paths || []).some((path) => {
      const value = path.reduce((node, part) => node && node[part], jsonGraphEnvelope.jsonGraph);
      return path.includes(replacementViewId) && value && value.value === 'green';
    })),
  'prop updates after the same-iframe reload write green to the replacement Model view');

  if (checksLegacyRef) {
    const clearsBeforeEmpty = updateObservable.filter(([error, value]) => error === undefined && value === undefined).length;
    render(isStrict ? React.createElement(React.StrictMode, null, element('s2', 'blue', currentCallback, null)) : element('s2', 'blue', currentCallback, null));
    await settle();
    await waitForIdle();
    const clearsAfterEmpty = updateObservable.filter(([error, value]) => error === undefined && value === undefined).length;
    assert.ok(clearsAfterEmpty > clearsBeforeEmpty, 'empty dataset detached the iframe and cleared its observable handles');
    assert.equal(apiRef.current.g, null, 'the imperative ref no longer exposes the disposed client after detach');

    render(isStrict ? React.createElement(React.StrictMode, null, element('s2', 'blue', currentCallback, 'dataset-1')) : element('s2', 'blue', currentCallback, 'dataset-1'));
    await settle();
    await waitForIdle();
    assert.ok(connected.filter(([label]) => label === 'current').length >= 2, 'restoring the dataset reconnected the current callback');

  }

  const aliasesWarningsBefore = warnings.length;
  const aliasCallsBefore = calls.length;
  const iconSingular = ['kind', { categorical: { fixed: { a: 'star' } } }];
  const iconPlural = ['kind', { categorical: { fixed: { a: 'flag' } } }];
  const aliasProps = {
    ...(apiRef ? { ref: apiRef } : {}),
    graphistryHost: vizOrigin,
    dataset: 'dataset-1',
    session: 'alias-precedence',
    encodePointIcon: iconSingular,
    encodePointIcons: iconPlural,
    neighborhoodHighlight: 'outgoing',
    neighbhorhoodHighlight: 'none',
    neighborhoodHighlightHops: 2,
    neighbhorhoodHighlightHops: 1,
    showLoadingIndicator: false,
    onClientAPIConnected: currentCallback,
    onUpdateObservableG: (error, value) => updateObservable.push([error, value])
  };
  render(React.createElement(Graphistry, aliasProps));
  await settle();
  await waitForIdle();
  const canonicalWarnings = warnings.slice(aliasesWarningsBefore);
  assert.ok(!canonicalWarnings.some((message) => /Setting "neighbhorhoodHighlight(?:Hops)?" is deprecated/.test(message)),
    'canonical neighborhood props suppress deprecated alias warnings');
  const countPathWrites = (messages, suffix) => messages
    .filter((message) => message.type === 'falcor-operation' && message.method === 'set')
    .flatMap((message) => message.jsonGraphEnvelope.paths || [])
    .filter((path) => path.slice(4).join('.') === suffix).length;
  const aliasInitialCalls = calls.slice(aliasCallsBefore);
  assert.equal(countPathWrites(aliasInitialCalls, 'encodings.point.icon'), 1,
    'the singular canonical icon prop wins over its plural alias at mount');
  assert.equal(countPathWrites(aliasInitialCalls, 'scene.renderer.points.neighborhoodHighlight'), 1,
    'the canonical neighborhood setting wins over its deprecated alias at mount');
  assert.equal(countPathWrites(aliasInitialCalls, 'scene.renderer.points.neighborhoodHighlightHops'), 1,
    'the canonical neighborhood hops setting wins over its deprecated alias at mount');

  const callsBeforeUnmask = calls.length;
  const warningsBeforeUnmask = warnings.length;
  render(React.createElement(Graphistry, {
    ...aliasProps,
    encodePointIcon: undefined,
    neighborhoodHighlight: undefined,
    neighborhoodHighlightHops: undefined
  }));
  await settle();
  await waitForIdle();
  const fallbackCalls = calls.slice(callsBeforeUnmask);
  assert.equal(countPathWrites(fallbackCalls, 'encodings.point.icon'), 1,
    'the plural icon alias reapplies after the singular prop is cleared');
  assert.equal(countPathWrites(fallbackCalls, 'scene.renderer.points.neighborhoodHighlight'), 1,
    'the deprecated neighborhood alias reapplies after the canonical prop is cleared');
  assert.equal(countPathWrites(fallbackCalls, 'scene.renderer.points.neighborhoodHighlightHops'), 1,
    'the deprecated neighborhood hops alias reapplies after the canonical prop is cleared');
  const fallbackWarnings = warnings.slice(warningsBeforeUnmask);
  assert.ok(fallbackWarnings.some((message) => message.includes('neighbhorhoodHighlight" is deprecated')),
    'an unmasked deprecated neighborhood alias warns when it becomes active');
  assert.ok(fallbackWarnings.some((message) => message.includes('neighbhorhoodHighlightHops" is deprecated')),
    'an unmasked deprecated neighborhood hops alias warns when it becomes active');

  await waitForIdle();
  await new Promise((resolve) => setTimeout(resolve, 100));
  const callsBeforeDelayedInit = calls.length;
  delayInitialSetReply = true;
  delayInitialSetReplyOutsideAct = true;
  delayInitialSetReplyMs = 500;
  render(element('unmount-during-delayed-init', 'red', currentCallback, 'dataset-1', [sharedFilter]));
  await settle();
  const delayedInitSets = calls.slice(callsBeforeDelayedInit)
    .filter((message) => message.type === 'falcor-operation' && message.method === 'set');
  assert.ok(delayedInitSets.length > 0 && pending.size > 0, 'the delayed initial SET is still in flight before unmount');
  render(element('unmount-during-delayed-init', 'red', currentCallback, 'dataset-1', nextFilters));
  const clearsBeforeUnmount = updateObservable.filter(([error, value]) => error === undefined && value === undefined).length;
  const callsAtUnmount = calls.length;
  if (root) act(() => { root.unmount(); });
  else act(() => { ReactDOM.unmountComponentAtNode(rootNode); });
  await new Promise((resolve) => setTimeout(resolve, 550));
  await waitForIdle();
  assert.equal(calls.length, callsAtUnmount,
    'initialization catch-up does not emit follow-up Falcor commands after the component unmounts');

  const clearsAfterUnmount = updateObservable.filter(([error, value]) => error === undefined && value === undefined).length;
  assert.ok(clearsAfterUnmount > clearsBeforeUnmount, 'unmount cleared onUpdateObservableG handles');
  assert.ok(Graphistry.defaultProps && Graphistry.defaultProps.play === 5, 'the component retains its documented defaultProps metadata');
  const unexpectedWarnings = warnings.filter((message) =>
    !message.includes('ETLUploader will be switching to JWT based methods') &&
    !/neighbhorhoodHighlight(?:Hops)?" is deprecated/.test(message));
  assert.deepStrictEqual(unexpectedWarnings, [], 'the full fixture emitted no unexpected console.warn messages');
  assert.deepStrictEqual(errors, [], 'the full fixture emitted no unexpected console.error messages');
  const unexpectedActWarnings = actWarnings.filter((message) =>
    !/^(?:Warning: )?You seem to have overlapping act\(\) calls/.test(message));
  assert.deepStrictEqual(unexpectedActWarnings, [], 'the full fixture emitted no unexpected React act warnings');
  process.stdout.write(JSON.stringify({ react: React.version, strict: isStrict, connected: connected.length, cleared: clearsAfterUnmount,
    defaultPropsMetadata: Graphistry.defaultProps.play, peerRange: require('@graphistry/client-api-react/package.json').peerDependencies,
    warnings, errors, actWarnings }) + '\n');
  dom.window.close();
  process.exit(0);
})().catch((error) => { process.stderr.write(String(error.stack || error) + "\\n"); process.exit(1); });
