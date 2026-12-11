export const HUB_ISSUE_REVIEW_BY = '2027-03-01';
export const SELECTION_HUB_ISSUE_REVIEW_BY = HUB_ISSUE_REVIEW_BY;

const unavailableSelectionSubscribe = /^Unavailable subscription path requested \{\s*data:\s*\{\s*type: 'graphistry-subscribe',\s*agent: 'graphistryjs',\s*path: '\.selection\.labels',\s*options:\s*\{\s*pageSize: 1000,\s*withColumns: false\s*\}\s*\},\s*allowedPaths: '\.labels',\s*flag_unsafe_jsapi_export_row: false\s*\}/;
const unavailableSelectionUnsubscribe = /^Unavailable subscription path requested \{\s*data:\s*\{\s*type: 'graphistry-unsubscribe',\s*agent: 'graphistryjs',\s*path: '\.selection\.labels'\s*\},\s*allowedPaths: '\.labels',\s*flag_unsafe_jsapi_export_row: false\s*\}/;
const reverseIndexIncomingEdges = (text) => {
    if (!/^(?:Uncaught )?TypeError: Cannot read properties of undefined \(reading 'length'\)/.test(text)) return false;
    const firstFrame = text.match(/(?:^|\n)\s*at\s+([^\n]+)/);
    return Boolean(firstFrame && /(?:^|\.)reverseIndexIncomingEdges(?:\s|\()/.test(firstFrame[1]));
};

const reportOnlyHubSignaturePatterns = [
    ['WebGL2 init', /\b(?:failed to initialize|could not initialize|cannot initialize|initialization failed|init failed|failed to init)\b.{0,80}\bwebgl\s*2\b|\bwebgl\s*2\b.{0,80}\b(?:initialization failed|init failed|failed to initialize|failed to init)\b/i],
    ['no-GL renderer', /(?:no|missing|unavailable|failed to create).{0,40}(?:webgl|gl)\s*renderer|(?:webgl|gl)\s*renderer.{0,40}(?:unavailable|missing|not found|failed)/i],
    ['getParameter', /\bgetParameter\b/i],
    ['context loss', /webglcontextlost|context\s+lost|context\s+loss|context_loss_webgl/i],
    ['no-GL', /\bno\s+(?:web\s*gl|webgl(?:\s*2)?|gl|gpu)\b|\b(?:cannot|could not|unable to|failed to|not supported|unavailable|disabled)\s+(?:initialize\s+|create\s+)?(?:web\s*gl|webgl(?:\s*2)?|gl|gpu)\b|\b(?:webgl(?:\s*2)?|web\s*gl|gl|gpu)\b.{0,60}\b(?:not supported|unavailable|failed|disabled)\b/i],
];

function recordText(record) {
    return [record.text, record.error].filter(Boolean).join('\n');
}

export function classifyHubVizSignature(record) {
    if (record.frameRole !== 'viz' && record.role !== 'viz') return null;
    const text = [recordText(record), record.url].filter(Boolean).join('\n');
    return reportOnlyHubSignaturePatterns.find(([, pattern]) => pattern.test(text))?.[0] ?? null;
}

export function classifyKnownHubIssue(record, today = new Date().toISOString().slice(0, 10)) {
    if (record.frameRole !== 'viz') return null;
    const text = recordText(record);
    let issueClass = null;
    if (record.console === true && (unavailableSelectionSubscribe.test(text) || unavailableSelectionUnsubscribe.test(text))) {
        issueClass = 'selection subscription refusal';
    } else if (reverseIndexIncomingEdges(text)) {
        issueClass = 'reverseIndexIncomingEdges undefined length';
    }
    if (!issueClass) return null;
    const expired = today > HUB_ISSUE_REVIEW_BY;
    return {
        label: expired ? 'expired Hub issue' : 'known Hub issue',
        issueClass,
        reviewBy: HUB_ISSUE_REVIEW_BY,
        expired,
    };
}

export function isReportOnlyHubVizAbort({ mode, kind, role, error }) {
    return mode === 'nightly' && kind === 'viz' && role === 'viz' && /ERR_ABORTED/.test(error || '');
}

export function isReportOnlyHubErrorTelemetry({ mode, kind, role, method, url, status }) {
    if (mode !== 'nightly' || kind !== 'viz' || role !== 'viz' || method !== 'POST') return false;
    if (status !== undefined && status < 400) return false;
    try {
        return new URL(url).pathname === '/error';
    } catch {
        return false;
    }
}

export function classifyHubVizError(record, today = new Date().toISOString().slice(0, 10)) {
    const issue = classifyKnownHubIssue(record, today);
    if (issue?.expired) return { policy: 'fail', signatureClass: issue.issueClass, reviewBy: issue.reviewBy };
    if (issue) return { policy: 'known', signatureClass: issue.issueClass, reviewBy: issue.reviewBy };
    const signatureClass = classifyHubVizSignature(record);
    if (signatureClass) return { policy: 'report-only', signatureClass, reviewBy: null };
    return { policy: 'fail', signatureClass: 'new Hub signature', reviewBy: null };
}
