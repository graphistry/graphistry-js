import assert from 'node:assert/strict';
import React, { StrictMode, createRef } from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { GraphistryProvider, useGraphistry, useLabels, usePlayComplete, useSelection } from '../src/hooks.js';
import { currentGraphistryProps } from './mock-graphistry.js';
import { subscriptions } from './mock-client-api.js';

let observedGraph = 'not rendered';
function Probe({ includeDetailed = false }) {
    observedGraph = useGraphistry();
    useSelection(includeDetailed ? { withColumns: true, pageSize: 25 } : undefined);
    useLabels();
    usePlayComplete();
    return null;
}
let disconnectedCallbacks = 0;
const onDisconnected = () => { disconnectedCallbacks++; };
function tree({ dataset = 'first', includeDetailed = false } = {}) {
    return React.createElement(StrictMode, null,
        React.createElement(GraphistryProvider, {
            dataset,
            graphistryHost: 'https://hub.example',
            ref: forwarded,
            onClientAPIDisconnected: onDisconnected
        }, React.createElement(Probe, { includeDetailed })));
}

const forwarded = createRef();
let renderer;
await act(async () => {
    renderer = TestRenderer.create(tree());
});
assert.equal(forwarded.current.mockGraphistry, true, 'provider forwards the Graphistry ref');
assert.equal(observedGraph, null, 'context begins disconnected');
assert.equal(subscriptions.length, 0, 'disconnected hooks do not subscribe');

const firstGraph = { iFrame: { src: 'https://hub.example/graph/graph.html?play=5000&info=true&menu=true&splashAfter=false&dataset=effective-first&type=vgraph' } };
await act(async () => currentGraphistryProps.onClientAPIConnected(firstGraph));
assert.equal(observedGraph, firstGraph, 'effective iframe URL keeps context connected when ETL changed the dataset');
let firstSubscriptions = subscriptions.filter(({ graph }) => graph === firstGraph);
assert.equal(firstSubscriptions.length, 3, 'one selection option stream plus labels and play subscribe');
assert.deepEqual(firstSubscriptions.find(({ kind }) => kind === 'selection').options, { withColumns: false, pageSize: 1000 });
await act(async () => renderer.update(tree({ dataset: 'effective-first' })));
assert.equal(observedGraph, firstGraph, 'a parent prop change to the effective ETL dataset keeps context connected without a URL change');
assert.ok(firstSubscriptions.every(({ unsubscribed }) => !unsubscribed), 'matching the effective URL does not release subscriptions');

const secondGraph = { iFrame: { src: 'https://hub.example/graph/graph.html?play=5000&info=true&menu=true&splashAfter=false&dataset=effective-second&type=vgraph' } };
await act(async () => currentGraphistryProps.onClientAPIConnected(secondGraph));
assert.equal(observedGraph, secondGraph, 'replacement graph reaches hook consumers');
assert.ok(firstSubscriptions.every(({ unsubscribed }) => unsubscribed), 'replacement cleans up old subscriptions');
let secondSubscriptions = subscriptions.filter(({ graph }) => graph === secondGraph);
assert.equal(secondSubscriptions.length, 3);

await act(async () => currentGraphistryProps.onClientAPIDisconnected());
assert.equal(observedGraph, null, 'disconnect clears provider context');
assert.equal(disconnectedCallbacks, 1, 'provider forwards the consumer disconnect callback');
assert.ok(secondSubscriptions.every(({ unsubscribed }) => unsubscribed), 'disconnect cleans up current subscriptions');

const finalGraph = { iFrame: { src: 'https://hub.example/graph/graph.html?play=5000&info=true&menu=true&splashAfter=false&dataset=effective-final&type=vgraph' } };
await act(async () => currentGraphistryProps.onClientAPIConnected(finalGraph));
const finalSubscriptions = subscriptions.filter(({ graph }) => graph === finalGraph);
assert.equal(finalSubscriptions.length, 3);
const originalSelection = finalSubscriptions.find(({ kind }) => kind === 'selection');
assert.ok(originalSelection);

await act(async () => renderer.update(tree({ dataset: 'effective-first', includeDetailed: true })));
assert.equal(originalSelection.unsubscribed, true, 'changing the single subscription option set releases the old stream');
const detailedSelection = subscriptions.filter(({ graph, kind, options }) => graph === finalGraph && kind === 'selection' && options.withColumns).at(-1);
assert.ok(detailedSelection, 'the replacement stream uses the requested option set');

await act(async () => renderer.update(tree({ dataset: 'second', includeDetailed: false })));
assert.equal(observedGraph, null, 'context clears synchronously when the embed URL changes');
assert.equal(detailedSelection.unsubscribed, true, 'dataset replacement releases the selection stream');

await act(async () => renderer.unmount());
assert.ok(finalSubscriptions.every(({ unsubscribed }) => unsubscribed), 'unmount releases remaining subscriptions');
console.log('React hooks effects, single-option selection cleanup, disconnect forwarding, URL reset, StrictMode and ref pass');
