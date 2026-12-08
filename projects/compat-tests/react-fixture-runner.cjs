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

function cache() {
  const workbook = 'w';
  const session = new URLSearchParams(document.querySelector('iframe')?.src || '').get('session') || 's1';
  const view = 'view-' + session;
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
          setTimeout(() => emit(child, { type: 'init', agent: 'graphistryjs', cache: currentCache, subscriptionAPIVersion: 1 }), 0);
        } else if (data.type === 'falcor-operation' && data.method === 'get') {
          pending.add(data.id);
          setTimeout(() => { reply('N', { jsonGraph: currentCache, paths: data.pathSets || [] }); reply('C'); }, 0);
        } else if (data.type === 'falcor-operation') {
          pending.add(data.id);
          const envelope = data.jsonGraphEnvelope || {};
          setTimeout(() => { reply('N', { jsonGraph: envelope.jsonGraph || {}, paths: envelope.paths || [] }); reply('C'); }, 0);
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
  await assertDefaultsOnly({ React, jsx, Graphistry, render, strict: isStrict, settle, waitForIdle, rootNode, calls });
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
