import assert from 'node:assert/strict';
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { GraphistryProvider, usePlayComplete, useSelection } from '../src/hooks.js';
import { Graphistry } from '../src/index.js';

globalThis.window = new EventTarget();
const disconnects = [];
const protocolPosts = [];
let activeContentWindow;
const observedSelections = {};
let observedCompletion;
let failOperations = false;
const createNodeMock = (element) => {
    if (element.type !== 'iframe') return {};
    const origin = 'https://hub.example';
    const cache = {
        workbooks: { open: { $type: 'ref', value: ['workbooksById', 'w1'] } },
        workbooksById: { w1: {
            id: 'w1',
            views: { current: { $type: 'ref', value: ['workbooksById', 'w1', 'viewsById', 'v1'] } },
            viewsById: { v1: { id: 'v1' } }
        } }
    };
    let contentWindow;
    const toParent = (data) => {
        const event = new Event('message');
        Object.defineProperties(event, {
            source: { value: contentWindow },
            origin: { value: origin },
            data: { value: JSON.parse(JSON.stringify(data)) }
        });
        setTimeout(() => window.dispatchEvent(event), 0);
    };
    const respond = (message, result) => toParent({ type: `falcor-operation-${message.id}`, ...result });
    contentWindow = {
        postMessage(message) {
            if (message.type === 'graphistry-subscribe' || message.type === 'graphistry-unsubscribe') {
                protocolPosts.push(message);
            }
            if (message.type === 'ready') {
                toParent({ type: 'init', agent: 'graphistryjs', cache, subscriptionAPIVersion: 1 });
            } else if (message.type === 'falcor-operation') {
                if (failOperations) {
                    respond(message, { kind: 'E', error: { message: 'test iframe initialization failure' } });
                } else {
                    respond(message, { kind: 'N', value: { jsonGraph: cache, paths: message.pathSets || [] } });
                    respond(message, { kind: 'C' });
                }
            }
        }
    };
    activeContentWindow = contentWindow;
    return {
        addEventListener() {},
        removeEventListener() {},
        contentWindow
    };
};
function tree(dataset, extraProps = {}) {
    return React.createElement(GraphistryProvider, {
        dataset,
        graphistryHost: 'https://hub.example',
        onClientAPIDisconnected: () => disconnects.push(dataset),
        ...extraProps
    });
}
const saved = { debug: console.debug, info: console.info, warn: console.warn, error: console.error };
console.debug = () => {};
console.info = () => {};
console.warn = () => {};
console.error = () => {};
function SelectionHookProbe({ id }) {
    observedSelections[id] = useSelection().selection;
    return null;
}
function PlayHookProbe() {
    observedCompletion = usePlayComplete().completion;
    return null;
}
function emitFrameMessage(data) {
    const event = new Event('message');
    Object.defineProperties(event, {
        source: { value: activeContentWindow },
        origin: { value: 'https://hub.example' },
        data: { value: data }
    });
    window.dispatchEvent(event);
}
try {
    let renderer;
    await act(async () => { renderer = TestRenderer.create(tree('first'), { createNodeMock }); });
    assert.equal(renderer.root.findAllByType(Graphistry).length, 1, 'test mounts the real Graphistry component');
    await act(async () => renderer.update(tree('second')));
    assert.deepEqual(disconnects, ['second'], 'Graphistry emits disconnect when a dataset URL replaces its iframe');
    await act(async () => renderer.unmount());
    assert.deepEqual(disconnects, ['second', 'second'], 'Graphistry emits disconnect when its iframe unmounts');

    failOperations = true;
    await act(async () => {
        renderer = TestRenderer.create(tree('error', { pointSize: 2, tolerateLoadErrors: false }), { createNodeMock });
        await new Promise((resolve) => setTimeout(resolve, 100));
    });
    failOperations = false;
    assert.equal(disconnects.includes('error'), false, 'an initialization operation error is not a real iframe disconnect');
    await act(async () => renderer.unmount());

    protocolPosts.length = 0;
    const rootSelectionUpdates = [];
    const onRootSelectionUpdate = (error, selection) => rootSelectionUpdates.push({ error, selection });
    await act(async () => {
        renderer = TestRenderer.create(tree('shared-selection', {
            onSelectionUpdate: onRootSelectionUpdate,
            children: React.createElement(React.Fragment, null,
                React.createElement(SelectionHookProbe, { id: 'first' }),
                React.createElement(SelectionHookProbe, { id: 'second' }))
        }), { createNodeMock });
        await new Promise((resolve) => setTimeout(resolve, 80));
    });
    const selectionMessages = protocolPosts.filter(({ path }) => path === '.selection.labels');
    assert.equal(selectionMessages.filter(({ type }) => type === 'graphistry-subscribe').length, 1,
        'root onSelectionUpdate and same-option useSelection hooks share one frame subscription');
    await act(async () => renderer.update(tree('shared-selection', {
        onSelectionUpdate: onRootSelectionUpdate,
        children: React.createElement(SelectionHookProbe, { id: 'second' })
    })));
    assert.equal(protocolPosts.filter(({ type, path }) => type === 'graphistry-unsubscribe' && path === '.selection.labels').length, 0,
        'unmounting one same-option useSelection leaves the shared upstream alive');
    const selectionEvent = new Event('message');
    Object.defineProperties(selectionEvent, {
        source: { value: activeContentWindow },
        origin: { value: 'https://hub.example' },
        data: { value: { type: 'graphistry-sub-update', path: '.selection.labels', data: { point: ['node-1'], edge: [] } } }
    });
    await act(async () => window.dispatchEvent(selectionEvent));
    assert.deepEqual(rootSelectionUpdates.at(-1).selection.point, ['node-1'], 'root callback receives the shared selection update');
    assert.deepEqual(observedSelections.second.point, ['node-1'], 'remaining hook receives the same shared selection update');
    await act(async () => renderer.unmount());
    assert.equal(protocolPosts.filter(({ type, path }) => type === 'graphistry-unsubscribe' && path === '.selection.labels').length, 1,
        'unmounting both subscribers releases the shared frame subscription once');

    const rootPlayCompletions = [];
    const onPlayComplete = (error, completion) => rootPlayCompletions.push({ error, completion });
    await act(async () => {
        renderer = TestRenderer.create(tree('late-play', { onPlayComplete }), { createNodeMock });
        await new Promise((resolve) => setTimeout(resolve, 80));
    });
    assert.equal(protocolPosts.filter(({ type, path }) => type === 'graphistry-subscribe' && path === '.labels').length, 1,
        'root play callback subscribes to the shared labels path');
    const playUpdate = (simulating) => ({
        type: 'graphistry-sub-update',
        path: '.labels',
        data: { labels: [], simulating }
    });
    await act(async () => {
        emitFrameMessage(playUpdate(true));
        emitFrameMessage(playUpdate(false));
    });
    assert.equal(rootPlayCompletions.length, 1, 'root play callback receives the first completion');
    await act(async () => renderer.update(tree('late-play', {
        onPlayComplete,
        children: React.createElement(PlayHookProbe)
    })));
    assert.equal(observedCompletion, null, 'late usePlayComplete does not receive an earlier completion');
    await act(async () => {
        emitFrameMessage(playUpdate(true));
        emitFrameMessage(playUpdate(false));
    });
    assert.equal(rootPlayCompletions.length, 2, 'root callback receives the next completion');
    assert.ok(observedCompletion, 'late usePlayComplete receives the next completion');
    await act(async () => renderer.unmount());
    assert.equal(protocolPosts.filter(({ type, path }) => type === 'graphistry-unsubscribe' && path === '.labels').length, 1,
        'unmounting root and hook play subscribers releases labels once');
    // Legacy edges upload: the loading state the upload sets re-renders the component, and that
    // render must not cancel the request (it did, so the iframe never got the uploaded dataset).
    const xhrs = [];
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
        getAllResponseHeaders() { return 'content-type: application/json\r\n'; }
        respond(json) {
            this.status = 200;
            this.readyState = 4;
            this.response = json;
            this.dispatchEvent(new Event('load'));
        }
    }
    const savedXHR = globalThis.XMLHttpRequest;
    globalThis.XMLHttpRequest = FakeXHR;
    try {
        const edges = [{ s: 'a', d: 'b' }];
        const uploadTree = (graphEdges) => React.createElement(Graphistry, {
            graphistryHost: 'https://hub.example', apiKey: 'test-key', showSplashScreen: true,
            bindings: { sourceField: 's', destinationField: 'd', idField: 'n' }, edges: graphEdges
        });
        const iframeSrcs = () => renderer.root.findAllByType('iframe').map((node) => node.props.src);
        await act(async () => {
            renderer = TestRenderer.create(uploadTree(edges), { createNodeMock });
            await new Promise((resolve) => setTimeout(resolve, 20));
        });
        assert.equal(xhrs.length, 1, 'edges upload posts once');
        assert.equal(xhrs[0].method, 'POST');
        assert.match(xhrs[0].url, /^https:\/\/hub\.example\/etl\?key=test-key&apiversion=1&/);
        assert.equal(xhrs[0].aborted, false, 'the re-render caused by the upload loading state keeps the request');
        await act(async () => renderer.update(uploadTree([...edges])));
        assert.equal(xhrs.length, 1, 'an equal edges array does not upload again');
        assert.equal(xhrs[0].aborted, false);
        await act(async () => {
            xhrs[0].respond({ success: true, dataset: 'uploaded-1' });
            await new Promise((resolve) => setTimeout(resolve, 20));
        });
        assert.equal(iframeSrcs().filter((src) => src.includes('dataset=uploaded-1')).length, 1, 'the iframe loads the uploaded dataset');
        await act(async () => renderer.update(uploadTree([{ s: 'b', d: 'c' }])));
        assert.equal(xhrs.length, 2, 'new edges upload again');
        await act(async () => renderer.unmount());
        assert.equal(xhrs[1].aborted, true, 'unmount cancels the upload in flight');
    } finally {
        globalThis.XMLHttpRequest = savedXHR;
    }
} finally {
    Object.assign(console, saved);
}
console.log('Real Graphistry lifecycle, root-plus-hook shared selection, late play subscription and edges upload PASS');
