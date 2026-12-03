import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyExpectedLiveStatusDifference, validateDifferentialReport } from '../differential-report.mjs';

const versions = { baselineVersion: '5.1.8', candidateVersion: '5.1.9' };
const valid = { ...versions, mode: 'strict', unapproved: [], missingExpected: [] };

test('accepts a matching strict report with explicit empty result arrays', () => {
    assert.equal(validateDifferentialReport(valid, versions), valid);
});

test('allows only the exact candidate-only packed consumer PASS / baseline SKIP pair', () => {
    const fixes = new Map();
    assert.match(classifyExpectedLiveStatusDifference('G1', 'PASS (packed consumer job)', 'SKIP', fixes), /Candidate-only packed consumer verification/);
    assert.equal(classifyExpectedLiveStatusDifference('G1', 'PASS', 'SKIP', fixes), null);
    assert.equal(classifyExpectedLiveStatusDifference('G1', 'PASS (packed consumer job)', 'EXPECTED FAILURE', fixes), null);
    assert.equal(classifyExpectedLiveStatusDifference('B1', 'PASS', 'EXPECTED FAILURE', fixes), null);
    fixes.set('B1', 'expected B1 fix');
    assert.equal(classifyExpectedLiveStatusDifference('B1', 'PASS', 'EXPECTED FAILURE', fixes), 'expected B1 fix');
});

for (const [name, report] of [
    ['missing report', undefined],
    ['JSON null', null],
    ['discover mode', { ...valid, mode: 'discover' }],
    ['missing unapproved array', { ...valid, unapproved: undefined }],
    ['missing expected array', { ...valid, missingExpected: undefined }],
    ['unapproved change', { ...valid, unapproved: [{ id: 'x' }] }],
    ['missing expected difference', { ...valid, missingExpected: ['x'] }],
    ['wrong baseline version', { ...valid, baselineVersion: '5.1.7' }],
    ['wrong candidate version', { ...valid, candidateVersion: '5.1.10' }],
]) {
    test(`rejects ${name}`, () => assert.throws(() => validateDifferentialReport(report, versions)));
}
