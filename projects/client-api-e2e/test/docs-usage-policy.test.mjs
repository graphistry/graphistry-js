import assert from 'node:assert/strict';
import test from 'node:test';
import {
    classifyHubVizSignature, classifyKnownHubIssue, classifyHubVizError, isReportOnlyHubVizAbort, isReportOnlyHubErrorTelemetry,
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
    const unsubscribeIssue = {
        ...selectionIssue,
        text: "Unavailable subscription path requested { data: { type: 'graphistry-unsubscribe', agent: 'graphistryjs', path: '.selection.labels' }, allowedPaths: '.labels', flag_unsafe_jsapi_export_row: false }",
    };
    assert.equal(classifyKnownHubIssue(unsubscribeIssue, '2026-12-11').issueClass, 'selection subscription refusal');
    assert.equal(classifyKnownHubIssue({ ...unsubscribeIssue, text: unsubscribeIssue.text.replace('.selection.labels', '.other') }, '2026-12-11'), null);
    assert.equal(classifyKnownHubIssue({ ...unsubscribeIssue, frameRole: 'top' }, '2026-12-11'), null);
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
    const consoleRecord = { ...record, error: undefined, console: true, text: 'Uncaught ' + record.error };
    assert.equal(classifyKnownHubIssue(consoleRecord, '2026-12-11').issueClass, 'reverseIndexIncomingEdges undefined length');
    assert.equal(classifyKnownHubIssue({ ...record, error: record.error.replace('reverseIndexIncomingEdges', 'otherFunction') }, '2026-12-11'), null);
    assert.equal(classifyKnownHubIssue({ ...record, frameRole: 'top' }, '2026-12-11'), null);
    const buriedFrame = record.error.replace(
        'at c2.reverseIndexIncomingEdges',
        'at c2.unrelatedRenderer'
    ).replace('at c2.renderSlowEffects', 'at c2.reverseIndexIncomingEdges');
    assert.equal(classifyKnownHubIssue({ ...record, error: buriedFrame }, '2026-12-11'), null,
        'reverseIndexIncomingEdges only in a later stack frame is not the documented issue');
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
    for (const text of [
        'Failed to execute bufferData on WebGL2RenderingContext',
        'WebGL2RenderingContext failed to execute bufferData',
        'gpuBuffer allocation failed',
        'notifyGPU was not found',
    ]) {
        assert.equal(classifyHubVizSignature({ frameRole: 'viz', text }), null, text);
    }
    assert.equal(classifyHubVizSignature({ frameRole: 'viz', text: 'WebGL2 initialization failed' }), 'WebGL2 init');
    assert.deepEqual(classifyHubVizError({ frameRole: 'viz', text: 'Hub introduced a new error' }), { policy: 'fail', signatureClass: 'new Hub signature', reviewBy: null });
    assert.equal(classifyHubVizSignature({ frameRole: 'storybook-preview', text: 'WebGL Context Loss' }), null);
    assert.equal(classifyHubVizSignature({ frameRole: 'viz', text: 'WebGL shader link failed' }), null);
    assert.equal(classifyHubVizSignature({ frameRole: 'viz', text: 'GL draw failed: buffer too small' }), null);
    assert.equal(classifyHubVizSignature({ frameRole: 'viz', text: 'Unknown graphics error', stack: 'at renderer (WebGL context unavailable)' }), 'no-GL');
    assert.equal(classifyHubVizSignature({ frameRole: 'viz', text: 'Hub introduced a new error', url: 'https://hub.graphistry.com/graph/gl-webgl-unavailable' }), null);
});

test('only nightly viz-origin Hub aborts are report-only', () => {
    assert.equal(isReportOnlyHubVizAbort({ mode: 'nightly', kind: 'viz', role: 'viz', error: 'net::ERR_ABORTED' }), true);
    assert.equal(isReportOnlyHubVizAbort({ mode: 'nightly', kind: 'viz', role: 'top', error: 'net::ERR_ABORTED' }), false);
    assert.equal(isReportOnlyHubVizAbort({ mode: 'nightly', kind: 'viz', role: 'storybook-preview', error: 'net::ERR_ABORTED' }), false);
    assert.equal(isReportOnlyHubVizAbort({ mode: 'pr', kind: 'viz', role: 'viz', error: 'net::ERR_ABORTED' }), false);
    assert.equal(isReportOnlyHubVizAbort({ mode: 'nightly', kind: 'docs', role: 'viz', error: 'net::ERR_ABORTED' }), false);
    assert.equal(isReportOnlyHubVizAbort({ mode: 'nightly', kind: 'viz', role: 'viz', error: 'net::ERR_FAILED' }), false);
});


test('only nightly viz-origin Hub /error POST failures are report-only telemetry', () => {
    const request = { mode: 'nightly', kind: 'viz', role: 'viz', method: 'POST', url: 'https://hub.graphistry.com/error' };
    assert.equal(isReportOnlyHubErrorTelemetry(request), true);
    for (const changes of [
        { mode: 'pr' },
        { role: 'top' },
        { role: 'storybook-preview' },
        { kind: 'docs' },
        { method: 'GET' },
        { url: 'https://hub.graphistry.com/error/' },
        { url: 'https://hub.graphistry.com/graph/graph.html/error' },
        { url: 'not a URL' },
    ]) {
        assert.equal(isReportOnlyHubErrorTelemetry({ ...request, ...changes }), false, JSON.stringify(changes));
    }
    // Error codes are deliberately not part of this predicate: all failure codes at this boundary count.
    for (const error of ['net::ERR_INSUFFICIENT_RESOURCES', 'net::ERR_FAILED', 'net::ERR_ABORTED']) {
        assert.equal(isReportOnlyHubErrorTelemetry({ ...request, error }), true, error);
    }
    for (const status of [400, 429, 500, 503]) {
        assert.equal(isReportOnlyHubErrorTelemetry({ ...request, status }), true, 'HTTP ' + status);
    }
    assert.equal(isReportOnlyHubErrorTelemetry({ ...request, status: 204 }), false, 'successful POST response is not failure telemetry');
});
