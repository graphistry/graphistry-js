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
const pending = new Set();
console.debug = () => {};
console.info = () => {};
console.log = () => {};
console.warn = (...args) => warnings.push(args.map(String).join(' '));
console.error = (...args) => errors.push(args.map((value) => {
  if (typeof value === 'string') return value;
  if (value && value.message) return value.message;
  if (value && value.e && value.e.message) return value.e.message;
  return String(value);
}).join(' '));
const vizOrigin = 'https://hub.graphistry.com';
const contentWindowDescriptor = Object.getOwnPropertyDescriptor(window.HTMLIFrameElement.prototype, 'contentWindow');
const patchedFrames = new WeakSet();
let duplicateInitialModelGet = process.env.REACT_FIXTURE?.startsWith('react19');
let duplicateModelGetPending = false;
let delayInitialSetReply = false;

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
          const response = () => { reply('N', { jsonGraph: envelope.jsonGraph || {}, paths: envelope.paths || [] }); reply('C'); };
          if (delayInitialSetReply) setTimeout(async () => {
            await act(async () => {
              delayInitialSetReply = false;
              response();
              await new Promise((resolve) => setTimeout(resolve, 0));
            });
          }, 100);
          else setTimeout(response, 0);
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
function element(session, backgroundColor, callback = onConnected, dataset = 'dataset-1') {
  return React.createElement(Graphistry, {
    ...(apiRef ? { ref: apiRef } : {}),
    graphistryHost: vizOrigin, dataset: dataset === null ? undefined : dataset, session, backgroundColor,
    showLoadingIndicator: false, onClientAPIConnected: callback,
    onUpdateObservableG: (error, value) => updateObservable.push([error, value])
  });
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
  render(isStrict ? React.createElement(React.StrictMode, null, element('s2', 'blue', currentCallback)) : element('s2', 'blue', currentCallback));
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
  act(() => emit(sameIframe.contentWindow, {
    type: 'init', agent: 'graphistryjs', cache: cache('view-lifecycle-reload'), subscriptionAPIVersion: 1
  }));
  await settle();
  await waitForIdle();
  const afterPageReload = connected.at(-1)[1];
  assert.notStrictEqual(afterPageReload.models.model, beforePageReload.models.model,
    'a legitimate same-iframe page reload installs a fresh Model');
  const replacementViewPath = afterPageReload.models.view.getPath();
  assert.ok(replacementViewPath && replacementViewPath.includes('viewsById'),
    'the replacement Model exposes its reloaded view path');
  const replacementViewId = replacementViewPath.at(-1);
  const beforeReplacementPropSets = calls.length;
  render(isStrict ? React.createElement(React.StrictMode, null, element('s2', 'green', currentCallback)) : element('s2', 'green', currentCallback));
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

  const clearsBeforeUnmount = updateObservable.filter(([error, value]) => error === undefined && value === undefined).length;
  if (root) act(() => { root.unmount(); });
  else act(() => { ReactDOM.unmountComponentAtNode(rootNode); });
  await settle();
  const clearsAfterUnmount = updateObservable.filter(([error, value]) => error === undefined && value === undefined).length;
  assert.ok(clearsAfterUnmount > clearsBeforeUnmount, 'unmount cleared onUpdateObservableG handles');
  assert.ok(Graphistry.defaultProps && Graphistry.defaultProps.play === 5, 'the component retains its documented defaultProps metadata');
  if (checksLegacyRef) assert.deepStrictEqual(errors, [], 'detach/unmount produced no React or Falcor transport errors');
  process.stdout.write(JSON.stringify({ react: React.version, strict: isStrict, connected: connected.length, cleared: clearsAfterUnmount,
    defaultPropsMetadata: Graphistry.defaultProps.play, peerRange: require('@graphistry/client-api-react/package.json').peerDependencies,
    warnings, errors }) + '\n');
  dom.window.close();
  process.exit(0);
})().catch((error) => { process.stderr.write(String(error.stack || error) + "\\n"); process.exit(1); });
