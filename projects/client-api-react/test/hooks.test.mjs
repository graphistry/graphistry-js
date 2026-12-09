import assert from 'node:assert/strict';
import React, { StrictMode, createRef } from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { GraphistryProvider, useGraphistry, useLabels, usePlayComplete, useSelection } from '../src/hooks.js';
import { currentGraphistryProps } from './mock-graphistry.js';
import { subscriptions } from './mock-client-api.js';

let observedGraph = 'not rendered';
function Probe() {
    observedGraph = useGraphistry();
    useSelection();
    useLabels();
    usePlayComplete();
    return null;
}

const forwarded = createRef();
let renderer;
await act(async () => {
    renderer = TestRenderer.create(React.createElement(StrictMode, null,
        React.createElement(GraphistryProvider, { ref: forwarded, dataset: 'first' },
            React.createElement(Probe))));
});
assert.equal(forwarded.current.mockGraphistry, true, 'provider forwards the Graphistry ref');
assert.equal(observedGraph, null, 'context begins disconnected');
assert.equal(subscriptions.length, 0, 'disconnected hooks do not subscribe');

const firstGraph = {};
await act(async () => currentGraphistryProps.onClientAPIConnected(firstGraph));
assert.equal(observedGraph, firstGraph, 'first graph reaches hook consumers');
assert.deepEqual(subscriptions.map(({ kind, graph }) => [kind, graph]), [
    ['selection', firstGraph], ['labels', firstGraph], ['play', firstGraph]
]);

const secondGraph = {};
await act(async () => currentGraphistryProps.onClientAPIConnected(secondGraph));
assert.equal(observedGraph, secondGraph, 'replacement graph reaches hook consumers');
assert.ok(subscriptions.slice(0, 3).every(({ unsubscribed }) => unsubscribed), 'replacement cleans up old subscriptions');
assert.deepEqual(subscriptions.slice(3).map(({ kind, graph }) => [kind, graph]), [
    ['selection', secondGraph], ['labels', secondGraph], ['play', secondGraph]
]);

await act(async () => currentGraphistryProps.onClientAPIDisconnected());
assert.equal(observedGraph, null, 'disconnect clears provider context');
assert.ok(subscriptions.slice(3).every(({ unsubscribed }) => unsubscribed), 'disconnect cleans up current subscriptions');

const finalGraph = {};
await act(async () => currentGraphistryProps.onClientAPIConnected(finalGraph));
await act(async () => renderer.unmount());
assert.ok(subscriptions.slice(6).every(({ unsubscribed }) => unsubscribed), 'unmount cleans up subscriptions in StrictMode');
console.log('React hooks effects, replacement, cleanup, StrictMode and forwarded ref PASS');
