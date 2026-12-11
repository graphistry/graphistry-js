const assert = require('node:assert/strict');

// Deterministic Math.random (mulberry32) so generated names in the wire trace match across runs and
// across the CJS and ESM modes. The state is reset once every module has loaded (see below), because
// the two modes load React and the builds in a different order.
const RANDOM_SEED = 0x5eed;
let randomState = RANDOM_SEED;
Math.random = () => {
  randomState = (randomState + 0x6d2b79f5) | 0;
  let t = Math.imul(randomState ^ (randomState >>> 15), 1 | randomState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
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
let holdUploadResponse = false;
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
    if (!holdUploadResponse) {
      setTimeout(async () => {
        await act(async () => {
          this.respond({ success: true, dataset: 'mock-upload-dataset' });
          await new Promise((resolve) => setTimeout(resolve, 0));
        });
      }, 0);
    }
  }
  respond(response) {
    this.status = 200;
    this.statusText = 'OK';
    this.readyState = 4;
    this.response = response;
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
const GraphistryReact = globalThis.__A5_GRAPHISTRY_ESM__ || require('@graphistry/client-api-react');
const { Graphistry } = GraphistryReact;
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
          act(() => {
            emit(child, { type: 'falcor-operation-' + data.id, kind, ...(value ? { value } : {}) });
            if (kind === 'C') pending.delete(data.id);
          });
        };
        if (data.type === 'ready') {
          let initialCache = currentCache;
          if (duplicateInitialModelGet && new URL(frame.src).searchParams.get('dataset') === 'Miserables') {
            duplicateInitialModelGet = false;
            duplicateModelGetPending = true;
            initialCache = cache();
            const currentView = initialCache.workbooksById.w.views.current.value.at(-1);
            delete initialCache.workbooksById.w.viewsById[currentView].id;
          }
          setTimeout(() => act(() => emit(child, {
            type: 'init', agent: 'graphistryjs', cache: initialCache, subscriptionAPIVersion: 1
          })), 0);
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
  assert.ok(rootEsm.default?.Graphistry, 'root ESM default import preserves the published namespace shape');
  for (const name of ['Client', 'ClientPKey', 'ETLUploader', 'REACT_SETTING_NAMES', 'URL_PARAM_NAMES']) {
    assert.ok(rootEsm.default[name], `root ESM default namespace includes ${name}`);
  }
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

(async () => {
  const isStrict = process.env.REACT_FIXTURE.endsWith('-strict');
  await assertPublishedImportStyles();
  randomState = RANDOM_SEED;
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

  const uploadedFrame = document.querySelector('iframe');
  assert.ok(uploadedFrame, 'the completed ETL upload mounted its dataset iframe');
  const uploadedDatasetId = upload.response.dataset;
  assert.equal(new URL(uploadedFrame.src).searchParams.get('dataset'), uploadedDatasetId,
    'the mounted iframe uses the dataset id returned by ETLUploader');
  const uploadToolbarSets = calls.filter((message) =>
    message.type === 'falcor-operation' && message.method === 'set' &&
    (message.jsonGraphEnvelope?.paths || []).some((path) => path.slice(4).join('.') === 'toolbar.visible'));
  assert.equal(uploadToolbarSets.length, 1,
    'the uploaded dataset iframe sends exactly one initial toolbar.visible SET');

  holdUploadResponse = true;
  render(React.createElement(Graphistry, {
    graphistryHost: vizOrigin,
    apiKey: 'fixture-api-key',
    nodes: [{ id: 'pending-1' }, { id: 'pending-2' }],
    edges: [{ source: 'pending-1', target: 'pending-2' }],
    bindings: { idField: 'id', sourceField: 'source', destinationField: 'target' },
    showLoadingIndicator: false,
    showSplashScreen: false
  }));
  await settle();
  assert.equal(uploadRequests.length, 2, 'a second upload remains pending for the unmount case');
  const pendingUpload = uploadRequests[1];
  assert.equal(pendingUpload.aborted, false, 'the second upload is pending before render(null)');
  const callsAtUploadUnmount = calls.length;
  render(null);
  assert.equal(pendingUpload.aborted, true, 'render(null) aborts the in-flight upload');
  await act(async () => {
    pendingUpload.respond({ success: true, dataset: 'late-after-render-null' });
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  assert.equal(calls.length, callsAtUploadUnmount, 'a late upload response after render(null) emits no iframe operations');
  assert.equal(document.querySelector('iframe'), null, 'a late upload response after render(null) does not remount Graphistry');
  holdUploadResponse = false;

  await assertDefaultsOnly({ React, jsx, Graphistry, render, strict: isStrict, settle, waitForIdle, rootNode, calls,
    isInitialSetPending: () => delayInitialSetReply });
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
  // The full iframe wire trace goes into the log, so the CJS/ESM parity check compares every message
  // the component sent, not only the summary counts. Random operation ids are renumbered by first use
  // and wall-clock `$timestamp` metadata is masked; everything else is compared as sent.
  const operationIds = new Map();
  const operationId = (id) => {
    if (!operationIds.has(id)) operationIds.set(id, operationIds.size);
    return operationIds.get(id);
  };
  const normalizeWire = (value, key) => {
    if (key === '$timestamp') return '<timestamp>';
    if (key === 'id' && value !== undefined && value !== null) return operationId(value);
    if (typeof value === 'string') {
      const cancel = /^cancel-falcor-operation-(.+)$/.exec(value);
      return cancel ? 'cancel-falcor-operation-' + operationId(cancel[1]) : value;
    }
    if (Array.isArray(value)) return value.map((item) => normalizeWire(item));
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, normalizeWire(item, name)]));
    }
    return value;
  };
  const wireTrace = calls.map((message) => normalizeWire(message));
  if (process.env.A5_WIRE_TRACE_FILE) require('node:fs').writeFileSync(process.env.A5_WIRE_TRACE_FILE, JSON.stringify(wireTrace, null, 1) + '\n');
  process.stdout.write(JSON.stringify({ react: React.version, strict: isStrict, connected: connected.length, cleared: clearsAfterUnmount,
    wireMessages: wireTrace.length, wireSha256: require('node:crypto').createHash('sha256').update(JSON.stringify(wireTrace)).digest('hex'),
    defaultPropsMetadata: Graphistry.defaultProps.play, peerRange: require('@graphistry/client-api-react/package.json').peerDependencies,
    // Tolerated "overlapping act()" warnings come from the mock iframe's own act() calls and their count
    // depends on timing, so the log carries only the unexpected ones (asserted empty above).
    warnings, errors, unexpectedActWarnings }) + '\n');
  dom.window.close();
  process.exit(0);
})().catch((error) => { process.stderr.write(String(error.stack || error) + "\\n"); process.exit(1); });
