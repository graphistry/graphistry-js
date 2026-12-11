// Published-package hooks and Graphistry lifecycle integration test (React 18 and 19, StrictMode).
//
// Runs inside a packed React fixture (build-react-fixtures.mjs) against the installed tarballs, using
// react-dom/client + act in jsdom. react-test-renderer is not used: React 19 deprecates it and makes
// every TestRenderer root concurrent (React 18 defaulted to a legacy synchronous root), so a test that
// renders and then waits inside the same act() scope does not commit the tree until that scope ends.
// Each render/update/unmount below gets its own act() scope and asynchronous conditions are polled
// with waitFor(), which behaves the same on React 18 and 19.
//
// Every scenario runs twice: with StrictMode around the hook consumers only (exact subscription
// counts, as in the source-level lifecycle test) and with StrictMode around the whole provider, so the
// Graphistry component itself goes through StrictMode's double effects and, on React 19, the double
// ref-callback attach.
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'https://host.test', pretendToBeVisual: true });
for (const [name, value] of Object.entries({
    window: dom.window,
    document: dom.window.document,
    navigator: dom.window.navigator,
    HTMLElement: dom.window.HTMLElement,
    Event: dom.window.Event,
    MessageEvent: dom.window.MessageEvent,
    requestAnimationFrame: dom.window.requestAnimationFrame.bind(dom.window),
    cancelAnimationFrame: dom.window.cancelAnimationFrame.bind(dom.window),
    IS_REACT_ACT_ENVIRONMENT: true
})) {
    // Node 22 defines some of these (e.g. navigator) as getter-only globals.
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
}

const React = (await import('react')).default;
const { createRoot } = await import('react-dom/client');
const { act } = React;
const { Graphistry } = await import('@graphistry/client-api-react');
const {
    GraphistryProvider, useFilters, useGraphistry, useLabels, usePlayComplete, useSelection
} = await import('@graphistry/client-api-react/hooks');

const reactMajor = Number.parseInt(React.version, 10);
assert.ok(reactMajor >= 18, `this test needs react-dom/client (React 18+), got ${React.version}`);
assert.equal(typeof act, 'function', 'React exports act');

const origin = 'https://hub.example';
const cache = {
    workbooks: { open: { $type: 'ref', value: ['workbooksById', 'w1'] } },
    workbooksById: { w1: {
        id: 'w1',
        views: { current: { $type: 'ref', value: ['workbooksById', 'w1', 'viewsById', 'v1'] } },
        viewsById: { v1: { id: 'v1' } }
    } }
};

// The viz iframe: jsdom's real child window, with postMessage answered like the Graphistry server.
const protocolPosts = [];
const failedOperations = [];
let failOperations = false;
const contentWindowDescriptor = Object.getOwnPropertyDescriptor(window.HTMLIFrameElement.prototype, 'contentWindow');
const patchedFrames = new WeakSet();
function emit(child, data) {
    window.dispatchEvent(new window.MessageEvent('message', { data: JSON.parse(JSON.stringify(data)), origin, source: child }));
}
Object.defineProperty(window.HTMLIFrameElement.prototype, 'contentWindow', {
    configurable: true,
    get() {
        const child = contentWindowDescriptor.get.call(this);
        if (child && !patchedFrames.has(child)) {
            patchedFrames.add(child);
            Object.defineProperty(child, 'postMessage', { configurable: true, value: (message) => {
                if (message.type === 'graphistry-subscribe' || message.type === 'graphistry-unsubscribe') {
                    protocolPosts.push(message);
                }
                const later = (data) => setTimeout(() => emit(child, data), 0);
                if (message.type === 'ready') {
                    later({ type: 'init', agent: 'graphistryjs', cache, subscriptionAPIVersion: 1 });
                } else if (message.type === 'falcor-operation') {
                    if (failOperations) {
                        failedOperations.push(message.id);
                        later({ type: `falcor-operation-${message.id}`, kind: 'E', error: { message: 'test iframe initialization failure' } });
                    } else {
                        later({ type: `falcor-operation-${message.id}`, kind: 'N', value: { jsonGraph: cache, paths: message.pathSets || [] } });
                        later({ type: `falcor-operation-${message.id}`, kind: 'C' });
                    }
                }
            } });
        }
        return child;
    }
});
function frameWindow() {
    const frames = document.querySelectorAll('iframe');
    assert.equal(frames.length, 1, 'exactly one Graphistry iframe is mounted');
    return frames[0].contentWindow;
}

const saved = { debug: console.debug, info: console.info, log: console.log, warn: console.warn, error: console.error };
const reactErrors = [];
function quiet() {
    console.debug = () => {};
    console.info = () => {};
    console.log = () => {};
    console.warn = () => {};
    // The component logs its own errors (e.g. the induced initialization failure). React warnings,
    // including act() warnings, are collected and must not occur.
    console.error = (...args) => {
        const text = args.map(String).join(' ');
        if (/^Warning: |not wrapped in act|act\(\.\.\.\)|act\(\) calls/.test(text)) reactErrors.push(text);
    };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function settle(ms = 30) { await act(async () => { await sleep(ms); }); }
async function waitFor(label, check, timeout = 3000) {
    const deadline = Date.now() + timeout;
    for (;;) {
        try { return check(); } catch (error) {
            if (Date.now() > deadline) {
                error.message = `${label}: ${error.message}`;
                throw error;
            }
        }
        await settle(10);
    }
}
const count = (type, path) => protocolPosts.filter((message) => message.type === type && message.path === path).length;
const live = (path) => count('graphistry-subscribe', path) - count('graphistry-unsubscribe', path);

async function runScenarios(mode) {
    const strictAll = mode === 'provider';
    const disconnects = [];
    const connects = [];
    const observed = {};
    const observedSelections = {};
    let observedCompletion;
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    function tree(dataset, { children, ...props } = {}) {
        const provider = React.createElement(GraphistryProvider, {
            dataset,
            graphistryHost: origin,
            showLoadingIndicator: false,
            onClientAPIConnected: (g) => connects.push({ dataset, g }),
            onClientAPIDisconnected: () => disconnects.push(dataset),
            ...props,
            children: strictAll ? children : React.createElement(React.StrictMode, null, children)
        });
        return strictAll ? React.createElement(React.StrictMode, null, provider) : provider;
    }
    const render = (element) => act(() => { root.render(element); });
    function Probe({ id }) {
        observed[id] = {
            graph: useGraphistry(),
            selection: useSelection(),
            labels: useLabels(),
            play: usePlayComplete(),
            filters: useFilters()
        };
        return null;
    }
    function SelectionHookProbe({ id }) {
        observedSelections[id] = useSelection().selection;
        return null;
    }
    function PlayHookProbe() {
        observedCompletion = usePlayComplete().completion;
        return null;
    }

    // 1. Hooks: disconnected state, connection, dataset replacement, unmount.
    protocolPosts.length = 0;
    render(tree('one', { children: React.createElement(Probe, { id: 'probe' }) }));
    assert.equal(document.querySelectorAll('iframe').length, 1, 'provider mounts the real Graphistry iframe');
    assert.equal(observed.probe.graph, null, 'useGraphistry starts disconnected');
    assert.deepEqual(observed.probe.selection, { selection: null, error: null }, 'useSelection starts empty');
    assert.deepEqual(observed.probe.labels, { change: null, exit: null, error: null }, 'useLabels starts empty');
    assert.deepEqual(observed.probe.play, { completion: null, error: null }, 'usePlayComplete starts empty');
    const firstGraph = await waitFor('hooks connect', () => {
        assert.ok(observed.probe.graph, 'useGraphistry receives the connected client');
        return observed.probe.graph;
    });
    assert.equal(firstGraph, connects.at(-1).g, 'useGraphistry returns the client passed to onClientAPIConnected');
    assert.equal(typeof observed.probe.filters.addFilter, 'function', 'useFilters binds filter commands');
    await waitFor('hook subscriptions', () => {
        assert.equal(live('.selection.labels'), 1, 'useSelection holds one frame selection subscription');
        assert.equal(live('.labels'), 1, 'useLabels and usePlayComplete share one frame labels subscription');
    });
    render(tree('two', { children: React.createElement(Probe, { id: 'probe' }) }));
    assert.equal(observed.probe.graph, null, 'provider resets hook context as soon as the requested dataset changes');
    assert.ok(disconnects.includes('two'), 'dataset replacement disconnects the replaced Graphistry session');
    const secondGraph = await waitFor('hooks reconnect', () => {
        assert.ok(observed.probe.graph, 'useGraphistry receives the replacement client');
        return observed.probe.graph;
    });
    assert.notEqual(secondGraph, firstGraph, 'the replacement session is a new client');
    await waitFor('hook resubscribe', () => assert.equal(live('.selection.labels'), 1, 'hooks resubscribe on the replacement session only'));
    const disconnectsBeforeUnmount = disconnects.filter((dataset) => dataset === 'two').length;
    render(null);
    assert.ok(disconnects.filter((dataset) => dataset === 'two').length > disconnectsBeforeUnmount, 'unmount disconnects the session');
    await settle();
    assert.equal(live('.selection.labels'), 0, 'unmount releases the selection subscription');
    assert.equal(live('.labels'), 0, 'unmount releases the labels subscription');

    // 2. An iframe initialization error is not reported as a disconnect.
    failOperations = true;
    failedOperations.length = 0;
    render(tree('error', { pointSize: 2, tolerateLoadErrors: false }));
    const disconnectsAfterMount = disconnects.filter((dataset) => dataset === 'error').length;
    await waitFor('initialization error', () => assert.ok(failedOperations.length > 0, 'the iframe rejected an initialization operation'));
    await settle(50);
    failOperations = false;
    assert.equal(disconnects.filter((dataset) => dataset === 'error').length, disconnectsAfterMount,
        'an initialization operation error is not a real iframe disconnect');
    render(null);

    // 3. Root onSelectionUpdate and same-option useSelection hooks share one frame subscription.
    protocolPosts.length = 0;
    const rootSelectionUpdates = [];
    const onSelectionUpdate = (error, selection) => rootSelectionUpdates.push({ error, selection });
    render(tree('shared-selection', {
        onSelectionUpdate,
        children: React.createElement(React.Fragment, null,
            React.createElement(SelectionHookProbe, { id: 'first' }),
            React.createElement(SelectionHookProbe, { id: 'second' }))
    }));
    await waitFor('shared selection subscribe', () => assert.equal(count('graphistry-subscribe', '.selection.labels'), 1,
        'root onSelectionUpdate and same-option useSelection hooks share one frame subscription'));
    await settle(50);
    assert.equal(count('graphistry-subscribe', '.selection.labels'), 1, 'no further selection subscription is opened');
    render(tree('shared-selection', { onSelectionUpdate, children: React.createElement(SelectionHookProbe, { id: 'second' }) }));
    await settle(50);
    assert.equal(count('graphistry-unsubscribe', '.selection.labels'), 0,
        'unmounting one same-option useSelection leaves the shared upstream alive');
    act(() => emit(frameWindow(), { type: 'graphistry-sub-update', path: '.selection.labels', data: { point: ['node-1'], edge: [] } }));
    await waitFor('shared selection update', () => {
        assert.deepEqual(rootSelectionUpdates.at(-1)?.selection?.point, ['node-1'], 'root callback receives the shared selection update');
        assert.deepEqual(observedSelections.second?.point, ['node-1'], 'remaining hook receives the same shared selection update');
    });
    render(null);
    await settle();
    assert.equal(count('graphistry-unsubscribe', '.selection.labels'), 1,
        'unmounting both subscribers releases the shared frame subscription once');

    // 4. A late usePlayComplete joins the shared labels subscription without replaying earlier completions.
    protocolPosts.length = 0;
    const rootPlayCompletions = [];
    const onPlayComplete = (error, completion) => rootPlayCompletions.push({ error, completion });
    render(tree('late-play', { onPlayComplete }));
    await waitFor('play subscribe', () => assert.equal(count('graphistry-subscribe', '.labels'), 1,
        'root play callback subscribes to the shared labels path'));
    const playUpdate = (simulating) => ({ type: 'graphistry-sub-update', path: '.labels', data: { labels: [], simulating } });
    act(() => {
        emit(frameWindow(), playUpdate(true));
        emit(frameWindow(), playUpdate(false));
    });
    await waitFor('first completion', () => assert.equal(rootPlayCompletions.length, 1, 'root play callback receives the first completion'));
    render(tree('late-play', { onPlayComplete, children: React.createElement(PlayHookProbe) }));
    await settle(50);
    assert.equal(observedCompletion, null, 'late usePlayComplete does not receive an earlier completion');
    assert.equal(count('graphistry-subscribe', '.labels'), 1, 'late usePlayComplete joins the shared labels subscription');
    act(() => {
        emit(frameWindow(), playUpdate(true));
        emit(frameWindow(), playUpdate(false));
    });
    await waitFor('next completion', () => {
        assert.equal(rootPlayCompletions.length, 2, 'root callback receives the next completion');
        assert.ok(observedCompletion, 'late usePlayComplete receives the next completion');
    });
    render(null);
    await settle();
    assert.equal(count('graphistry-unsubscribe', '.labels'), 1, 'unmounting root and hook play subscribers releases labels once');

    if (strictAll) {
        const originalXHR = globalThis.XMLHttpRequest;
        const originalWindowXHR = window.XMLHttpRequest;
        const uploadRequests = [];
        class FakeXHR extends window.EventTarget {
            constructor() {
                super();
                this.upload = new window.EventTarget();
                this.headers = {};
                this.readyState = 0;
                this.status = 0;
                this.response = null;
                this.responseType = '';
                this.aborted = false;
                uploadRequests.push(this);
            }
            open(method, url) { this.method = method; this.url = url; this.readyState = 1; }
            setRequestHeader(name, value) { this.headers[name] = value; }
            getAllResponseHeaders() { return 'content-type: application/json\r\n'; }
            getResponseHeader(name) { return name.toLowerCase() === 'content-type' ? 'application/json' : null; }
            send(body) { this.body = body; }
            abort() {
                this.aborted = true;
                this.dispatchEvent(new window.Event('abort'));
            }
            respond(response) {
                this.status = 200;
                this.readyState = 4;
                this.response = response;
                this.dispatchEvent(new window.Event('load'));
            }
        }
        globalThis.XMLHttpRequest = FakeXHR;
        window.XMLHttpRequest = FakeXHR;
        const uploadEdges = [{ source: 'upload-source', target: 'upload-target' }];
        const uploadBindings = { idField: 'id', sourceField: 'source', destinationField: 'target' };
        const renderUpload = (props = {}) => render(React.createElement(React.StrictMode, null,
            React.createElement(Graphistry, {
                graphistryHost: origin,
                apiKey: 'key-one',
                edges: uploadEdges,
                nodes: [{ id: 'upload-source' }, { id: 'upload-target' }],
                bindings: uploadBindings,
                showLoadingIndicator: false,
                showSplashScreen: true,
                ...props
            })));
        const nextRequest = async (after, label) => waitFor(label, () => {
            const request = uploadRequests.slice(after).findLast((item) => !item.aborted);
            assert.ok(request, label + ': a current XHR exists');
            return request;
        });
        try {
            renderUpload();
            const firstStart = 0;
            const firstRequest = await nextRequest(firstStart, 'StrictMode ETL upload starts');
            assert.equal(firstRequest.method, 'POST', 'ETLUploader uses POST in the published fixture');
            assert.equal(new URL(firstRequest.url).searchParams.get('key'), 'key-one');

            const beforeKeyChange = uploadRequests.length;
            renderUpload({ apiKey: 'key-two' });
            const keyRequest = await nextRequest(beforeKeyChange, 'apiKey change replaces upload');
            assert.equal(firstRequest.aborted, true, 'apiKey changes abort the previous upload');
            assert.equal(new URL(keyRequest.url).searchParams.get('key'), 'key-two');
            await act(async () => {
                firstRequest.respond({ success: true, dataset: 'stale-key-dataset' });
                await sleep(0);
            });
            assert.equal([...document.querySelectorAll('iframe')].some((frame) =>
                new URL(frame.src).searchParams.get('dataset') === 'stale-key-dataset'), false,
                'a late response from the old apiKey is ignored');

            const beforeHostChange = uploadRequests.length;
            renderUpload({ apiKey: 'key-two', graphistryHost: 'https://other.example' });
            const hostRequest = await nextRequest(beforeHostChange, 'graphistryHost change replaces upload');
            assert.equal(keyRequest.aborted, true, 'graphistryHost changes abort the previous upload');
            assert.equal(new URL(hostRequest.url).origin, 'https://other.example');
            await act(async () => {
                keyRequest.respond({ success: true, dataset: 'stale-host-dataset' });
                hostRequest.respond({ success: true, dataset: 'host-dataset' });
                await sleep(20);
            });
            await waitFor('host upload iframe', () => {
                const frame = [...document.querySelectorAll('iframe')].find((item) =>
                    new URL(item.src).searchParams.get('dataset') === 'host-dataset');
                assert.ok(frame, 'the latest host upload controls the rendered dataset');
                assert.equal(new URL(frame.src).origin, 'https://other.example');
            });

            const beforeExplicit = uploadRequests.length;
            renderUpload({
                apiKey: 'key-two',
                graphistryHost: 'https://other.example',
                edges: [{ source: 'next-source', target: 'next-target' }]
            });
            const pendingEdges = await nextRequest(beforeExplicit, 'changed edges start a replacement upload');
            const explicitEdges = [{ source: 'next-source', target: 'next-target' }];
            renderUpload({
                apiKey: 'key-two',
                graphistryHost: 'https://other.example',
                edges: explicitEdges,
                dataset: 'explicit-dataset'
            });
            assert.equal(pendingEdges.aborted, true, 'an explicit dataset cancels the changed-edges upload');
            await act(async () => {
                pendingEdges.respond({ success: true, dataset: 'late-explicit-dataset' });
                await sleep(20);
            });
            await waitFor('explicit dataset iframe', () => assert.ok([...document.querySelectorAll('iframe')].some((frame) =>
                new URL(frame.src).searchParams.get('dataset') === 'explicit-dataset')));
            assert.equal([...document.querySelectorAll('iframe')].some((frame) =>
                new URL(frame.src).searchParams.get('dataset') === 'late-explicit-dataset'), false,
                'a late upload cannot override the explicit dataset prop');
        } finally {
            render(null);
            globalThis.XMLHttpRequest = originalXHR;
            window.XMLHttpRequest = originalWindowXHR;
            await settle();
        }
    }

    act(() => root.unmount());
    container.remove();
}

quiet();
try {
    for (const mode of ['hooks', 'provider']) {
        await runScenarios(mode);
        saved.log(`React ${React.version} StrictMode(${mode === 'hooks' ? 'hook consumers' : 'whole provider'}): published hooks and Graphistry lifecycle PASS`);
    }
    assert.deepEqual(reactErrors, [], 'React reported no warnings or act() errors');
} finally {
    Object.assign(console, saved);
}
console.log(`Published React ${React.version} hooks + Graphistry lifecycle (react-dom/client, StrictMode) PASS`);
