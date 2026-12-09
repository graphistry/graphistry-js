export const subscriptions = [];
export const selectionUpdates = (g) => observable('selection', g);
export const playUpdates = (g) => observable('play', g);
export const subscribeLabels = ({ g }) => subscription('labels', g);

function subscription(kind, graph) {
    const record = { kind, graph, unsubscribed: false };
    subscriptions.push(record);
    return { unsubscribe() { record.unsubscribed = true; } };
}
function observable(kind, graph) {
    return { subscribe() { return subscription(kind, graph); } };
}
