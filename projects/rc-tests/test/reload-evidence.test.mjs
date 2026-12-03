import test from 'node:test';
import assert from 'node:assert/strict';
import { hasCompletedReloadState } from '../reload-evidence.mjs';

test('requires iframe reload completion and a graph-state advance for B1 evidence', () => {
    assert.equal(hasCompletedReloadState({ graphStates: 2, graphStatesAtLoad: 1, reloadCompleted: false }), false, 'a pre-load state advance alone is insufficient');
    assert.equal(hasCompletedReloadState({ graphStates: 1, graphStatesAtLoad: 1, reloadCompleted: true }), false, 'load without a later state is insufficient');
    assert.equal(hasCompletedReloadState({ graphStates: 2, graphStatesAtLoad: 2, reloadCompleted: true }), false, 'an advance before the load event is insufficient');
    assert.equal(hasCompletedReloadState({ graphStates: 3, graphStatesAtLoad: 2, reloadCompleted: true }), true, 'a state emitted after the load event is required');
});
