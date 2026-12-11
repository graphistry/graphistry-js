// Shared fake browser window, viz iframe, and iframe element for protocol tests and cross-version traces.
export function createFakeWindow() {
    const listeners = new Map();
    const fakeWindow = new EventTarget();
    const addEventListener = fakeWindow.addEventListener.bind(fakeWindow);
    const removeEventListener = fakeWindow.removeEventListener.bind(fakeWindow);
    fakeWindow.addEventListener = (type, handler, ...rest) => {
        if (type === 'message') listeners.set(handler, (listeners.get(handler) || 0) + 1);
        return addEventListener(type, handler, ...rest);
    };
    fakeWindow.removeEventListener = (type, handler, ...rest) => {
        if (type === 'message' && listeners.has(handler)) {
            const count = listeners.get(handler) - 1;
            if (count) listeners.set(handler, count); else listeners.delete(handler);
        }
        return removeEventListener(type, handler, ...rest);
    };
    return {
        window: fakeWindow,
        messageListeners: () => Array.from(listeners.values()).reduce((a, b) => a + b, 0),
    };
}

const messageEvent = (data, source, origin) => {
    const event = new Event('message');
    Object.defineProperties(event, { data: { value: data }, source: { value: source }, origin: { value: origin } });
    return event;
};

// A viz page in an iframe: posts to the parent from its own window and origin, and receives the
// parent's posts only when their targetOrigin matches, like a browser.
export class FakeFrame {
    constructor({ origin = 'https://viz.test', workbook, view }) {
        this.origin = origin;
        this.workbook = workbook;
        this.view = view;
        this.title = 'first cache';
        this.received = [];
        this.dropped = [];
        // Active subscription counts per path and exact wire options.
        this.subscriptions = {};
        this.activeSubscriptionOptions = {};
        this.subscriptionCountsByOptions = {};
        // when set, the next get is answered with this Falcor error
        this.failNextGet = null;
        this.window = { postMessage: (data, targetOrigin) => this.receive(data, targetOrigin) };
    }
    // the page in the iframe reloads: its subscriptions start empty and it says hello again
    reloadPage(iframe) {
        this.subscriptions = {};
        this.activeSubscriptionOptions = {};
        this.subscriptionCountsByOptions = {};
        iframe.load();
        this.init();
    }
    cache() {
        const { workbook: w, view: v } = this;
        return {
            workbooks: { open: { $type: 'ref', value: ['workbooksById', w] } },
            workbooksById: { [w]: {
                id: w,
                title: this.title,
                views: { current: { $type: 'ref', value: ['workbooksById', w, 'viewsById', v] } },
                viewsById: { [v]: { id: v } }
            } }
        };
    }
    toParent(data, origin = this.origin) {
        // A browser structured-clones posted messages, including cycles in error objects.
        const copy = structuredClone(data);
        setTimeout(() => globalThis.window.dispatchEvent(messageEvent(copy, this.window, origin)), 0);
    }
    init() {
        this.toParent({ type: 'init', agent: 'graphistryjs', cache: this.cache(), subscriptionAPIVersion: 1 });
    }
    // label updates reach the parent only while it is subscribed, like the viz page
    labels(labels, simulating = false) {
        if (!(this.subscriptions['.labels'] > 0)) return;
        this.toParent({ type: 'graphistry-sub-update', agent: 'graphistryjs', path: '.labels', data: { labels, simulating } });
    }
    selection(point, edge = [], columns = undefined) {
        if (!(this.subscriptions['.selection.labels'] > 0)) return;
        const active = this.activeSubscriptionOptions['.selection.labels'] || [];
        const options = active.length ? active[active.length - 1].options : null;
        const pageSize = options && options.pageSize;
        const limit = pageSize == null || pageSize === 0 ? undefined : pageSize;
        const data = {
            point: limit === undefined ? point : point.slice(0, limit),
            edge: limit === undefined ? edge : edge.slice(0, limit)
        };
        if (options && options.withColumns && columns !== undefined) data.columns = columns;
        this.toParent({ type: 'graphistry-sub-update', agent: 'graphistryjs', path: '.selection.labels', data });
    }
    countForOptions(type, path, options) {
        const key = `${path}:${JSON.stringify(options || null)}`;
        return this.subscriptionCountsByOptions[`${type}:${key}`] || 0;
    }
    receive(data, targetOrigin) {
        this.received.push({ data, targetOrigin });
        if (targetOrigin !== '*' && targetOrigin !== this.origin) {
            this.dropped.push(data);
            return;
        }
        if (data.type === 'ready') {
            this.init();
        } else if (data.type === 'graphistry-subscribe' || data.type === 'graphistry-unsubscribe') {
            const optionsKey = `${data.path}:${JSON.stringify(data.options || null)}`;
            if (data.type === 'graphistry-subscribe') {
                const active = this.activeSubscriptionOptions[data.path] || (this.activeSubscriptionOptions[data.path] = []);
                active.push({ optionsKey, options: data.options || null });
                this.subscriptions[data.path] = active.length;
                const countKey = `subscribe:${optionsKey}`;
                this.subscriptionCountsByOptions[countKey] = (this.subscriptionCountsByOptions[countKey] || 0) + 1;
            } else {
                const active = this.activeSubscriptionOptions[data.path] || [];
                const removed = active.pop();
                this.subscriptions[data.path] = active.length;
                if (removed) {
                    const countKey = `unsubscribe:${removed.optionsKey}`;
                    this.subscriptionCountsByOptions[countKey] = (this.subscriptionCountsByOptions[countKey] || 0) + 1;
                }
            }
        } else if (data.type === 'falcor-operation' && data.method === 'get' && this.failNextGet) {
            const error = this.failNextGet;
            this.failNextGet = null;
            this.toParent({ type: `falcor-operation-${data.id}`, kind: 'E', error });
        } else if (data.type === 'falcor-operation') {
            const reply = (message) => this.toParent({ type: `falcor-operation-${data.id}`, ...message });
            if (data.method === 'call' && JSON.stringify(data.callPath).includes('"save"')) {
                // the viz save route saves and completes without a value (schema/workbooks.js)
            } else if (data.method === 'call') {
                // other calls answer with the workbook id
                const w = this.workbook;
                reply({ kind: 'N', value: { jsonGraph: { workbooksById: { [w]: { id: w } } }, paths: [['workbooksById', w, 'id']] } });
            } else if (data.method === 'get') {
                // a get answers from the page's own workbook and view
                reply({ kind: 'N', value: { jsonGraph: this.cache(), paths: data.pathSets || [] } });
            } else {
                const jsonGraph = (data.jsonGraphEnvelope && data.jsonGraphEnvelope.jsonGraph) || {};
                reply({ kind: 'N', value: { jsonGraph, paths: (data.jsonGraphEnvelope && data.jsonGraphEnvelope.paths) || [] } });
            }
            reply({ kind: 'C' });
        }
    }
    operations() { return this.received.filter(({ data }) => data.type === 'falcor-operation'); }
    typesReceived() { return this.received.map(({ data }) => data.type); }
}

export class FakeIframe extends EventTarget {
    constructor(frame) { super(); this.contentWindow = frame.window; }
    load() { this.dispatchEvent(new Event('load')); }
}

