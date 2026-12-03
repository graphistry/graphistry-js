// Shared protocol predicates kept pure so generated tests can exercise the same logic as the
// window-message stream without replacing the browser's MessageEvent behavior.
export function isAllowedFrameEvent(event, frameWindow, expectedOrigin) {
    return Boolean(event && event.data && (!frameWindow || event.source === frameWindow)
        && (!expectedOrigin || event.origin === expectedOrigin)
        && (!event.data || event.data.agent === undefined || event.data.agent === 'graphistryjs'));
}

// Partial init envelopes may omit current-view identity. Missing data is unknown; known view ids
// distinguish otherwise identical workbook states.
export function areSameInit(a, b) {
    return a.target === b.target
        && a.targetOrigin === b.targetOrigin
        && a.expectedOrigin === b.expectedOrigin
        && a.subscriptionAPIVersion === b.subscriptionAPIVersion
        && (a.frameGeneration === b.frameGeneration || a.cacheSignature === b.cacheSignature)
        && a.workbooks === b.workbooks
        && (a.view == null || b.view == null || a.view === b.view);
}

// Keep the comparison baseline current when the page first sends a partial init without a view.
// RxJS distinctUntilChanged retains its previous value when the comparator says "same", so a
// later full init would otherwise leave an undefined view latched forever.
export function advanceInitState(previous, next) {
    if (!previous || !areSameInit(previous, next)) return { state: next, emit: true };
    if (previous.view == null && next.view != null) {
        return { state: { ...previous, view: next.view }, emit: false };
    }
    return { state: previous, emit: false };
}
