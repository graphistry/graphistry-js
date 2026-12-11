import assert from 'node:assert/strict';
import test from 'node:test';
import {
    classifyHubVizSignature, classifyKnownHubIssue, classifyHubVizError, isReportOnlyHubVizAbort,
    HUB_ISSUE_REVIEW_BY, SELECTION_HUB_ISSUE_REVIEW_BY,
} from './docs-usage-policy.mjs';

const selectionIssue = {
    step: 'examples/example.html',
    frameRole: 'viz',
    console: true,
    text: "Unavailable subscription path requested { data: { type: 'graphistry-subscribe', agent: 'graphistryjs', path: '.selection.labels', options: { pageSize: 1000, withColumns: false } }, allowedPaths: '.labels', flag_unsafe_jsapi_export_row: false } @LocalDataSink { params: Object }",
};

test('selection refusal is exact, viz-only, and reviewed through 2027-03-01 on any entry', () => {
    for (const step of ['examples/example.html', 'graphistry-react-style--on-selection-update']) {
        assert.deepEqual(classifyKnownHubIssue({ ...selectionIssue, step }, '2026-12-11'), {
            label: 'known Hub issue', issueClass: 'selection subscription refusal',
            reviewBy: SELECTION_HUB_ISSUE_REVIEW_BY, expired: false,
        });
    }
    assert.equal(classifyKnownHubIssue(selectionIssue, '2027-03-01').expired, false);
    assert.equal(classifyKnownHubIssue(selectionIssue, '2027-03-02').expired, true);
    assert.equal(classifyKnownHubIssue({ ...selectionIssue, frameRole: 'storybook-preview' }, '2026-12-11'), null);
    assert.equal(classifyKnownHubIssue({ ...selectionIssue, console: false }, '2026-12-11'), null);
    assert.equal(classifyKnownHubIssue({ ...selectionIssue, text: selectionIssue.text.replace('graphistry-subscribe', 'graphistry-unsubscribe') }, '2026-12-11').issueClass, 'selection subscription refusal');
    assert.equal(classifyKnownHubIssue({ ...selectionIssue, text: selectionIssue.text.replace("allowedPaths: '.labels'", "allowedPaths: '.other'") }, '2026-12-11'), null);
});

test('reverseIndexIncomingEdges known Hub error requires exact undefined-length signature and viz role', () => {
    const record = {
        step: 'graphistry-react-style--on-selection-update', frameRole: 'viz', pageError: true,
        error: "TypeError: Cannot read properties of undefined (reading 'length')\n    at c2.reverseIndexIncomingEdges (https://hub.graphistry.com/graph/static/viz/index.js:2994:10124)",
    };
    assert.deepEqual(classifyKnownHubIssue(record, '2026-12-11'), {
        label: 'known Hub issue', issueClass: 'reverseIndexIncomingEdges undefined length',
        reviewBy: HUB_ISSUE_REVIEW_BY, expired: false,
    });
    assert.equal(classifyKnownHubIssue({ ...record, error: record.error.replace('reverseIndexIncomingEdges', 'otherFunction') }, '2026-12-11'), null);
    assert.equal(classifyKnownHubIssue({ ...record, frameRole: 'top' }, '2026-12-11'), null);
});

test('documented WebGL signatures are report-only by class; unknown Hub errors stay unknown', () => {
    const cases = [
        ['WebGL2 context initialization failed', 'WebGL2 init'],
        ['Could not initialize WebGL 2', 'WebGL2 init'],
        ['No WebGL renderer available', 'no-GL renderer'],
        ['WebGLRenderingContext.getParameter failed', 'getParameter'],
        ['WebGL Context Loss', 'context loss'],
        ['WebGL is not supported', 'no-GL'],
        ['setupDOMAndSourceListeners: no GL initialized', 'no-GL'],
        ['Cannot initialize renderer due to no GL', 'no-GL'],
    ];
    for (const [text, expected] of cases) {
        assert.equal(classifyHubVizSignature({ frameRole: 'viz', text }), expected, text);
    }
    assert.equal(classifyHubVizSignature({ frameRole: 'viz', text: 'Hub introduced a new error' }), null);
    assert.deepEqual(classifyHubVizError({ frameRole: 'viz', text: 'Hub introduced a new error' }), { policy: 'fail', signatureClass: 'new Hub signature', reviewBy: null });
    assert.equal(classifyHubVizSignature({ frameRole: 'storybook-preview', text: 'WebGL Context Loss' }), null);
});

test('only nightly viz-origin Hub aborts are report-only', () => {
    assert.equal(isReportOnlyHubVizAbort({ mode: 'nightly', kind: 'viz', role: 'viz', error: 'net::ERR_ABORTED' }), true);
    assert.equal(isReportOnlyHubVizAbort({ mode: 'nightly', kind: 'viz', role: 'top', error: 'net::ERR_ABORTED' }), false);
    assert.equal(isReportOnlyHubVizAbort({ mode: 'nightly', kind: 'viz', role: 'storybook-preview', error: 'net::ERR_ABORTED' }), false);
    assert.equal(isReportOnlyHubVizAbort({ mode: 'pr', kind: 'viz', role: 'viz', error: 'net::ERR_ABORTED' }), false);
    assert.equal(isReportOnlyHubVizAbort({ mode: 'nightly', kind: 'docs', role: 'viz', error: 'net::ERR_ABORTED' }), false);
    assert.equal(isReportOnlyHubVizAbort({ mode: 'nightly', kind: 'viz', role: 'viz', error: 'net::ERR_FAILED' }), false);
});
