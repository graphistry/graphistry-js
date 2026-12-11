import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyKnownHubIssue, SELECTION_HUB_ISSUE_REVIEW_BY } from './docs-usage-policy.mjs';

const selectionIssue = {
    step: 'examples/example.html',
    frameRole: 'viz',
    console: true,
    text: "Unavailable subscription path requested { data: { type: 'graphistry-subscribe', agent: 'graphistryjs', path: '.selection.labels', options: { pageSize: 1000, withColumns: false } }, allowedPaths: '.labels', flag_unsafe_jsapi_export_row: false } @LocalDataSink { params: Object }",
};

test('only the exact nightly Hub selection subscribe entry is known through its review date', () => {
    assert.deepEqual(classifyKnownHubIssue(selectionIssue, '2026-12-11'), {
        label: 'known Hub issue', reviewBy: SELECTION_HUB_ISSUE_REVIEW_BY, expired: false,
    });
    assert.equal(classifyKnownHubIssue(selectionIssue, '2027-03-01').expired, false);
    assert.equal(classifyKnownHubIssue(selectionIssue, '2027-03-02').expired, true);
});

test('known Hub issue match rejects a different entry, frame, event or wire signature', () => {
    assert.equal(classifyKnownHubIssue({ ...selectionIssue, step: 'graphistry-react-style--on-selection-update' }, '2026-12-11'), null);
    assert.equal(classifyKnownHubIssue({ ...selectionIssue, frameRole: 'storybook-preview' }, '2026-12-11'), null);
    assert.equal(classifyKnownHubIssue({ ...selectionIssue, console: false }, '2026-12-11'), null);
    assert.equal(classifyKnownHubIssue({ ...selectionIssue, text: selectionIssue.text.replace('graphistry-subscribe', 'graphistry-unsubscribe') }, '2026-12-11'), null);
    assert.equal(classifyKnownHubIssue({ ...selectionIssue, text: selectionIssue.text.replace("allowedPaths: '.labels'", "allowedPaths: '.other'") }, '2026-12-11'), null);
});
