import assert from 'node:assert/strict';
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { GraphistryProvider } from '../src/hooks.js';
import { Graphistry } from '../src/index.js';

globalThis.window = new EventTarget();
const disconnects = [];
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
} finally {
    Object.assign(console, saved);
}
console.log('Real Graphistry disconnect callback on dataset replacement and unmount; init error remains connected PASS');
