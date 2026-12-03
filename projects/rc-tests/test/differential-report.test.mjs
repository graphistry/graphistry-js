import test from 'node:test';
import assert from 'node:assert/strict';
import { validateDifferentialReport } from '../differential-report.mjs';

const versions = { baselineVersion: '5.1.8', candidateVersion: '5.1.9' };
const valid = { ...versions, mode: 'strict', unapproved: [], missingExpected: [] };

test('accepts a matching strict report with explicit empty result arrays', () => {
    assert.equal(validateDifferentialReport(valid, versions), valid);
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
