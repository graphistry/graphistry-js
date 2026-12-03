import assert from 'node:assert/strict';

export function classifyExpectedLiveStatusDifference(id, candidate, baseline, expectedFixes) {
    if (candidate === 'PASS' && baseline === 'EXPECTED FAILURE') return expectedFixes.get(id) || null;
    if (id === 'G1' && candidate === 'PASS (packed consumer job)' && baseline === 'SKIP') {
        return 'Candidate-only packed consumer verification; the published baseline is intentionally not rerun through that matrix.';
    }
    return null;
}

export function validateDifferentialReport(report, { baselineVersion, candidateVersion }) {
    assert.ok(report && typeof report === 'object' && !Array.isArray(report), 'offline differential report must be a JSON object');
    assert.equal(report.mode, 'strict', 'offline differential must use strict mode');
    assert.equal(report.baselineVersion, baselineVersion, 'offline differential baseline must match the live baseline');
    assert.equal(report.candidateVersion, candidateVersion, 'offline differential candidate must match the live candidate');
    assert.ok(Array.isArray(report.unapproved), 'offline differential must include the unapproved array');
    assert.ok(Array.isArray(report.missingExpected), 'offline differential must include the missingExpected array');
    assert.equal(report.unapproved.length, 0, 'offline differential has an unapproved change');
    assert.equal(report.missingExpected.length, 0, 'offline differential missed an expected #208 change');
    return report;
}
