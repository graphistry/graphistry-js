export const SELECTION_HUB_ISSUE_REVIEW_BY = '2027-03-01';

const unavailableSelectionSubscribe = /^Unavailable subscription path requested \{\s*data:\s*\{\s*type: 'graphistry-subscribe',\s*agent: 'graphistryjs',\s*path: '\.selection\.labels',\s*options:\s*\{\s*pageSize: 1000,\s*withColumns: false\s*\}\s*\},\s*allowedPaths: '\.labels',\s*flag_unsafe_jsapi_export_row: false\s*\}/;

export function classifyKnownHubIssue(record, today = new Date().toISOString().slice(0, 10)) {
    if (record.frameRole !== 'viz' || record.step !== 'examples/example.html' || record.console !== true
        || !unavailableSelectionSubscribe.test(record.text || '')) {
        return null;
    }
    const expired = today > SELECTION_HUB_ISSUE_REVIEW_BY;
    return {
        label: expired ? 'expired Hub issue' : 'known Hub issue',
        reviewBy: SELECTION_HUB_ISSUE_REVIEW_BY,
        expired,
    };
}
