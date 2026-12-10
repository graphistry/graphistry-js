import assert from 'node:assert/strict';
import test from 'node:test';
import { getHubErrorAllowlist } from '../hub-error-allowlist.mjs';

const signature = "error|Hub|Unavailable subscription path requested { path: '.selection.labels', type: 'graphistry-subscribe' }";

test('uses only the exact allowlist for the requested baseline', () => {
    const intendedDiffs = {
        baseline: '0.0.1',
        hubErrorSignatures: [{ signature, reason: 'legacy baseline Hub gate' }],
        hubErrorSignaturesByBaseline: {
            '0.0.2': [{ signature, reason: 'verified on published 0.0.2' }],
        },
    };

    const current = getHubErrorAllowlist(intendedDiffs, '0.0.2');
    assert.deepEqual([...current.signatures], [signature]);
    assert.equal(current.expectedSelectionGateSignature, signature);

    const unknown = getHubErrorAllowlist(intendedDiffs, '0.0.3');
    assert.equal(unknown.signatures.size, 0);
    assert.equal(unknown.expectedSelectionGateSignature, undefined);
});

test('retains the legacy single-baseline allowlist', () => {
    const current = getHubErrorAllowlist({
        baseline: '0.0.1',
        hubErrorSignatures: [{ signature, reason: 'legacy baseline Hub gate' }],
    }, '0.0.1');

    assert.deepEqual([...current.signatures], [signature]);
    assert.equal(current.expectedSelectionGateSignature, signature);
});
