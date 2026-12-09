import assert from 'node:assert/strict';
import React, { StrictMode, createRef } from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { GraphistryProvider, useGraphistry, useLabels, usePlayComplete, useSelection } from '../src/hooks.js';
import { currentGraphistryProps } from './mock-graphistry.js';
import { subscriptions } from './mock-client-api.js';

let observedGraph = 'not rendered';
function DetailedSelectionProbe() {
    useSelection({ withColumns: true, pageSize: 25 });
    return null;
}
function Probe({ includeDetailed = true }) {
    observedGraph = useGraphistry();
    useSelection();
    useLabels();
    usePlayComplete();
    return includeDetailed ? React.createElement(DetailedSelectionProbe) : null;
}
let disconnectedCallbacks = 0;
const onDisconnected = () => { disconnectedCallbacks++; };
function tree({ dataset = 'first', includeDetailed = true } = {}) {
    return React.createElement(StrictMode, null,
        React.createElement(GraphistryProvider, {
            dataset,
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

const firstGraph = {};
await act(async () => currentGraphistryProps.onClientAPIConnected(firstGraph));
assert.equal(observedGraph, firstGraph, 'first graph reaches hook consumers');
let firstSubscriptions = subscriptions.filter(({ graph }) => graph === firstGraph);
assert.equal(firstSubscriptions.length, 4, 'two selection option streams plus labels and play subscribe');
assert.deepEqual(firstSubscriptions.filter(({ kind }) => kind === 'selection').map(({ options }) => options).sort((a, b) => Number(a.withColumns) - Number(b.withColumns)), [
    { withColumns: false, pageSize: 1000 }, { withColumns: true, pageSize: 25 }
]);

const secondGraph = {};
await act(async () => currentGraphistryProps.onClientAPIConnected(secondGraph));
assert.equal(observedGraph, secondGraph, 'replacement graph reaches hook consumers');
assert.ok(firstSubscriptions.every(({ unsubscribed }) => unsubscribed), 'replacement cleans up old subscriptions');
let secondSubscriptions = subscriptions.filter(({ graph }) => graph === secondGraph);
assert.equal(secondSubscriptions.length, 4);

await act(async () => currentGraphistryProps.onClientAPIDisconnected());
assert.equal(observedGraph, null, 'disconnect clears provider context');
assert.equal(disconnectedCallbacks, 1, 'provider forwards the consumer disconnect callback');
assert.ok(secondSubscriptions.every(({ unsubscribed }) => unsubscribed), 'disconnect cleans up current subscriptions');

const finalGraph = {};
await act(async () => currentGraphistryProps.onClientAPIConnected(finalGraph));
const finalSubscriptions = subscriptions.filter(({ graph }) => graph === finalGraph);
assert.equal(finalSubscriptions.length, 4);
const detailedSelection = finalSubscriptions.find(({ kind, options }) => kind === 'selection' && options.withColumns);
const defaultSelection = finalSubscriptions.find(({ kind, options }) => kind === 'selection' && !options.withColumns);
assert.ok(detailedSelection && defaultSelection);

await act(async () => renderer.update(tree({ dataset: 'first', includeDetailed: false })));
assert.equal(detailedSelection.unsubscribed, true, 'unmounting the detailed hook releases its option stream');
assert.equal(defaultSelection.unsubscribed, false, 'the default selection stream remains active');

await act(async () => renderer.update(tree({ dataset: 'second', includeDetailed: false })));
assert.equal(observedGraph, null, 'context clears synchronously when the embed URL changes');
assert.equal(defaultSelection.unsubscribed, true, 'dataset replacement releases the remaining selection stream');

await act(async () => renderer.unmount());
assert.ok(finalSubscriptions.every(({ unsubscribed }) => unsubscribed), 'unmount releases remaining subscriptions');
console.log('React hooks effects, option-aware selection cleanup, disconnect forwarding, URL reset, StrictMode and ref pass');
