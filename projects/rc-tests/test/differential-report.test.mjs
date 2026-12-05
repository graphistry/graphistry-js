import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyLiveStatusPair, groupCandidateOnlyPasses, missingCandidateRowFailures, validateDifferentialReport } from '../differential-report.mjs';

const versions = { baselineVersion: '1.2.3', candidateVersion: '2.3.4' };
const valid = { ...versions, mode: 'strict', unapproved: [], missingExpected: [] };

test('accepts a matching strict report with explicit empty result arrays', () => {
    assert.equal(validateDifferentialReport(valid, versions), valid);
});

test('reports candidate PASS / baseline SKIP as inconclusive, including G1', () => {
    const fixes = new Map();
    assert.equal(classifyLiveStatusPair('G1', 'PASS (packed consumer job)', 'SKIP', fixes).classification, 'inconclusive-baseline');
    assert.equal(classifyLiveStatusPair('A2', 'PASS', 'SKIP', fixes).classification, 'inconclusive-baseline');
});


test('groups candidate-only passes by missing and skipped baseline rows', () => {
    assert.deepEqual(groupCandidateOnlyPasses(
        { A2: 'PASS', B1: 'PASS (candidate)', C1: 'PASS' },
        { A2: 'SKIP', B1: 'EXPECTED FAILURE', C1: 'PASS' },
    ), {
        candidateOnlyPasses: [{ id: 'A2', candidate: 'PASS', baseline: 'SKIP' }],
        missingBaselineRows: [],
        skippedBaselineRows: ['A2'],
    });
    assert.deepEqual(groupCandidateOnlyPasses(
        { A2: 'PASS', B1: 'PASS' },
        { A2: 'NOT RUN' },
    ), {
        candidateOnlyPasses: [
            { id: 'A2', candidate: 'PASS', baseline: 'NOT RUN' },
            { id: 'B1', candidate: 'PASS', baseline: 'NOT RUN' },
        ],
        missingBaselineRows: ['A2', 'B1'],
        skippedBaselineRows: [],
    });
});

test('allows candidate PASS / baseline EXPECTED FAILURE only when the row is intended', () => {
    const fixes = new Map();
    fixes.set('B1', 'expected B1 fix');
    assert.deepEqual(classifyLiveStatusPair('B1', 'PASS', 'EXPECTED FAILURE', fixes), { classification: 'intended', expectedFix: 'expected B1 fix' });
    assert.equal(classifyLiveStatusPair('D7', 'PASS', 'EXPECTED FAILURE', fixes).classification, 'regression');
});

test('classifies a candidate FAIL as a regression for every baseline status', () => {
    const fixes = new Map();
    for (const baseline of ['PASS', 'EXPECTED FAILURE', 'SKIP', 'NOT RUN']) {
        assert.equal(classifyLiveStatusPair('B1', 'FAIL', baseline, fixes).classification, 'regression');
    }
});

test('reports candidate SKIP and fails expected candidate rows', () => {
    const fixes = new Map();
    assert.deepEqual(classifyLiveStatusPair('A2', 'SKIP', 'PASS', fixes), { classification: 'candidate-skip', expectedFix: null, fails: true });
    assert.deepEqual(classifyLiveStatusPair('G2', 'SKIP', 'PASS', fixes), { classification: 'candidate-skip', expectedFix: null, fails: true });
    assert.deepEqual(classifyLiveStatusPair('G2', 'SKIP', 'PASS (closest public analog)', fixes), { classification: 'candidate-skip', expectedFix: null, fails: true });
    assert.deepEqual(classifyLiveStatusPair('E9', 'SKIP', 'EXPECTED FAILURE', fixes, new Set(['E9'])), { classification: 'candidate-skip', expectedFix: null, fails: true });
    assert.deepEqual(classifyLiveStatusPair('G2', 'SKIP', 'SKIP', fixes), { classification: 'candidate-skip', expectedFix: null, fails: false });
});

test('fails a non-pass candidate when the baseline passed', () => {
    const fixes = new Map();
    assert.equal(classifyLiveStatusPair('A2', 'SKIP', 'PASS', fixes).fails, true);
    assert.equal(classifyLiveStatusPair('A2', 'EXPECTED FAILURE', 'PASS', fixes).classification, 'regression');
});

test('reports baseline-only rows and required rows missing from both variants', () => {
    assert.deepEqual(
        missingCandidateRowFailures({ B1: 'PASS', E1: 'SKIP' }, { A2: 'PASS', B1: 'PASS', E1: 'SKIP', E2: 'PASS' }),
        [
            { id: 'A2', status: 'FAIL', detail: 'Candidate live row was not emitted; the browser comparison is incomplete.' },
            { id: 'E2', status: 'FAIL', detail: 'Candidate live row was not emitted; the browser comparison is incomplete.' },
        ],
    );
    assert.deepEqual(
        missingCandidateRowFailures({}, {}, new Set(['A2', 'B1'])).map((failure) => failure.id),
        ['A2', 'B1'],
    );
});

for (const [name, report] of [
    ['missing report', undefined],
    ['JSON null', null],
    ['discover mode', { ...valid, mode: 'discover' }],
    ['missing unapproved array', { ...valid, unapproved: undefined }],
    ['missing expected array', { ...valid, missingExpected: undefined }],
    ['unapproved change', { ...valid, unapproved: [{ id: 'x' }] }],
    ['missing expected difference', { ...valid, missingExpected: ['x'] }],
    ['wrong baseline version', { ...valid, baselineVersion: '1.2.2' }],
    ['wrong candidate version', { ...valid, candidateVersion: '2.3.5' }],
]) {
    test(`rejects ${name}`, () => assert.throws(() => validateDifferentialReport(report, versions)));
}
