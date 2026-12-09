export const subscriptions = [];
export const selectionUpdates = (g, options) => observable('selection', g, options);
export const playUpdates = (g) => observable('play', g);
export const subscribeLabels = ({ g }) => subscription('labels', g);

function subscription(kind, graph, options) {
    const record = { kind, graph, options, unsubscribed: false };
    subscriptions.push(record);
    return { unsubscribe() { record.unsubscribed = true; } };
}
function observable(kind, graph, options) {
    return { subscribe() { return subscription(kind, graph, options); } };
}
