import assert from 'node:assert/strict';

export function classifyLiveStatusPair(id, candidate, baseline, expectedFixes, expectedCandidateRows = new Set(['A2', 'B1'])) {
    if (candidate === 'FAIL') return { classification: 'regression', expectedFix: null };
    if (candidate === 'SKIP') return { classification: 'candidate-skip', expectedFix: null, fails: baseline?.startsWith('PASS') || expectedCandidateRows.has(id) };
    if (baseline === 'PASS' && !candidate.startsWith('PASS')) return { classification: 'regression', expectedFix: null };
    if (candidate.startsWith('PASS') && baseline === 'EXPECTED FAILURE') {
        const expectedFix = expectedFixes.get(id) || null;
        return { classification: expectedFix ? 'intended' : 'regression', expectedFix };
    }
    if (candidate.startsWith('PASS') && (baseline === 'SKIP' || baseline === 'NOT RUN')) {
        return { classification: 'inconclusive-baseline', expectedFix: null };
    }
    return { classification: candidate === baseline ? 'same' : 'inconclusive', expectedFix: null };
}

export function groupCandidateOnlyPasses(candidateRows, baselineRows) {
    const candidateOnlyPasses = Object.keys(candidateRows).filter((id) => {
        const candidate = candidateRows[id];
        const baseline = baselineRows[id];
        return candidate?.startsWith('PASS') && (!baseline || baseline === 'NOT RUN' || baseline === 'SKIP');
    }).sort().map((id) => ({
        id,
        candidate: candidateRows[id],
        baseline: baselineRows[id] || 'NOT RUN',
    }));
    return {
        candidateOnlyPasses,
        missingBaselineRows: candidateOnlyPasses.filter((row) => row.baseline === 'NOT RUN').map((row) => row.id),
        skippedBaselineRows: candidateOnlyPasses.filter((row) => row.baseline === 'SKIP').map((row) => row.id),
    };
}

export function findMissingCandidateRows(candidateRows, baselineRows, requiredCandidateRows = new Set(['A2', 'B1'])) {
    const rowIds = new Set([...Object.keys(candidateRows), ...Object.keys(baselineRows), ...requiredCandidateRows]);
    return [...rowIds].filter((id) => !Object.hasOwn(candidateRows, id)).sort();
}

export function missingCandidateRowFailures(candidateRows, baselineRows, requiredCandidateRows = new Set(['A2', 'B1'])) {
    return findMissingCandidateRows(candidateRows, baselineRows, requiredCandidateRows).map((id) => ({
        id,
        status: 'FAIL',
        detail: 'Candidate live row was not emitted; the browser comparison is incomplete.',
    }));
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
