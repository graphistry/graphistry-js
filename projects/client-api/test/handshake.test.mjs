// Embed protocol tests for @graphistry/client-api: a fake browser window and fake viz frames that
// speak the real protocol (ready -> init from the frame's own window and origin, ack, Falcor
// operations, subscriptions). Run with `npm run test:unit` (bundles with esbuild, then runs in
// plain Node with assert; no test framework, so it runs on the Node version of the CI image).
import assert from 'assert';

// The fake window must exist before client-api is evaluated (it reads window at subscribe time).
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
globalThis.window = fakeWindow;
// client-api traces every step at debug/info level; keep the test output readable
console.debug = () => {};
console.info = () => {};
const messageListeners = () => Array.from(listeners.values()).reduce((a, b) => a + b, 0);

const { graphistryJS, labelUpdates, selectionUpdates, subscribeLabels, subscribeSelections, playUpdates, updateSetting, encodeAxis } = await import('../src/index.js');

const tests = [];
const test = (name, fn) => tests.push({ name, fn });
const tick = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitFor(predicate, label, timeoutMs = 2000) {
    const deadline = Date.now() + timeoutMs;
    while (!predicate()) {
        if (Date.now() > deadline) throw new Error(`timeout waiting for ${label}`);
        await tick(5);
    }
}
const withTimeout = (promise, ms, label) => Promise.race([
    promise,
    new Promise((resolve, reject) => setTimeout(() => reject(new Error(`timeout waiting for ${label}`)), ms))
]);

const messageEvent = (data, source, origin) => {
    const event = new Event('message');
    Object.defineProperties(event, { data: { value: data }, source: { value: source }, origin: { value: origin } });
    return event;
};

// A viz page in an iframe: posts to the parent from its own window and origin, and receives the
// parent's posts only when their targetOrigin matches, like a browser.
class FakeFrame {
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
        // a browser delivers a copy of each posted message (structured clone)
        const copy = JSON.parse(JSON.stringify(data));
        setTimeout(() => fakeWindow.dispatchEvent(messageEvent(copy, this.window, origin)), 0);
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

class FakeIframe extends EventTarget {
    constructor(frame) { super(); this.contentWindow = frame.window; }
    load() { this.dispatchEvent(new Event('load')); }
}

const viewPath = (g) => g.view.getPath().join('.');

// Subscribe to graphistryJS(iframe), collecting every emitted state.
function connect(iframe, options) {
    const states = [];
    const sub = graphistryJS(iframe, options).subscribe({ next: (g) => states.push(g), error: (e) => states.push(e) });
    return { states, sub, latest: () => states[states.length - 1] };
}

test('a graph accepts init only from its own iframe', async () => {
    const frameA = new FakeFrame({ workbook: 'wA', view: 'vA' });
    const frameB = new FakeFrame({ workbook: 'wB', view: 'vB' });
    const a = connect(new FakeIframe(frameA));
    await waitFor(() => a.states.length >= 1, 'graph A state');
    assert.strictEqual(viewPath(a.latest()), 'workbooksById.wA.viewsById.vA');

    // a second graph loads on the page: its init reaches every listener on the window
    const b = connect(new FakeIframe(frameB));
    await waitFor(() => b.states.length >= 1, 'graph B state');
    frameB.init();
    await tick(30);
    assert.ok(a.states.every((g) => viewPath(g) === 'workbooksById.wA.viewsById.vA'),
        `graph A adopted another frame's init: ${a.states.map(viewPath).join(', ')}`);
    // frame A sent one init per ready it received; graph A must acknowledge only those
    const countA = (type) => frameA.typesReceived().filter((t) => t === type).length;
    assert.strictEqual(countA('graphistry-init-ack'), countA('ready'), 'graph A acknowledged another frame\'s init');
    a.sub.unsubscribe();
    b.sub.unsubscribe();
});

test('after init, messages to the frame are sent to its origin, not to any origin', async () => {
    const frame = new FakeFrame({ origin: 'https://viz.test', workbook: 'w1', view: 'v1' });
    const iframe = new FakeIframe(frame);
    const a = connect(iframe);
    await waitFor(() => a.states.length >= 1, 'state');
    const done = new Promise((resolve, reject) =>
        a.latest().updateSettingCB('background', 'red', (err, val) => (err ? reject(err) : resolve(val))));
    await withTimeout(done, 1000, 'updateSettingCB callback');
    const afterReady = frame.received.filter(({ data }) => data.type !== 'ready');
    assert.ok(afterReady.length > 0);
    assert.deepStrictEqual(afterReady.filter(({ targetOrigin }) => targetOrigin !== 'https://viz.test')
        .map(({ data }) => data.type), []);
    a.sub.unsubscribe();
});

test('selection messages from a different origin on the same WindowProxy are ignored', async () => {
    const frame = new FakeFrame({ origin: 'https://viz.test', workbook: 'w1', view: 'v1' });
    const a = connect(new FakeIframe(frame));
    await waitFor(() => a.states.length >= 1, 'state');
    const seen = [];
    const sub = selectionUpdates(a.latest()).subscribe((selection) => seen.push(selection.point.join(',')));
    await tick(10);
    frame.toParent({ type: 'graphistry-sub-update', agent: 'graphistryjs', path: '.selection.labels', data: { point: [9], edge: [] } }, 'https://attacker.test');
    frame.toParent({ type: 'graphistry-sub-update', agent: 'graphistryjs', path: '.selection.labels', data: { point: [1], edge: [] } });
    await tick(30);
    assert.deepStrictEqual(seen, ['1']);
    sub.unsubscribe();
    a.sub.unsubscribe();
});

test('expectedOrigin rejects a wrong-origin init and accepts the configured origin', async () => {
    const frame = new FakeFrame({ origin: 'https://viz.test', workbook: 'w1', view: 'v1' });
    frame.init = function () {
        this.toParent({ type: 'init', agent: 'graphistryjs', cache: this.cache(), subscriptionAPIVersion: 1 }, 'https://attacker.test');
        setTimeout(() => this.toParent({ type: 'init', agent: 'graphistryjs', cache: this.cache(), subscriptionAPIVersion: 1 }), 10);
    };
    const a = connect(new FakeIframe(frame), { expectedOrigin: 'https://viz.test' });
    await waitFor(() => a.states.length >= 1, 'state from configured origin');
    assert.strictEqual(viewPath(a.latest()), 'workbooksById.w1.viewsById.v1');
    assert.throws(() => graphistryJS(new FakeIframe(frame), { expectedOrigin: '*' }), /expectedOrigin/);
    a.sub.unsubscribe();
});

test('the learned origin remains pinned across same-WindowProxy navigation and reload init', async () => {
    const frame = new FakeFrame({ origin: 'https://viz.test', workbook: 'w1', view: 'v1' });
    const iframe = new FakeIframe(frame);
    const a = connect(iframe);
    await waitFor(() => a.states.length >= 1, 'initial state');
    const count = a.states.length;
    frame.toParent({ type: 'init', agent: 'graphistryjs', cache: new FakeFrame({ workbook: 'attacker', view: 'evil' }).cache(), subscriptionAPIVersion: 1 }, 'https://attacker.test');
    await tick(5);
    assert.equal(a.states.length, count, 'a foreign-origin init did not replace the trusted state');
    iframe.load();
    await waitFor(() => a.states.length > count, 'trusted reload init');
    assert.equal(viewPath(a.latest()), 'workbooksById.w1.viewsById.v1');
    a.sub.unsubscribe();
});

test('label updates from another frame are ignored', async () => {
    const frameA = new FakeFrame({ workbook: 'wA', view: 'vA' });
    const frameB = new FakeFrame({ workbook: 'wB', view: 'vB' });
    const a = connect(new FakeIframe(frameA));
    await waitFor(() => a.states.length >= 1, 'state');
    const seen = [];
    const sub = labelUpdates(a.latest()).subscribe((label$) => label$.subscribe((label) => seen.push(label.id)));
    await tick(10);
    // frame B posts its update to the shared window whether or not graph A subscribed to it
    frameB.toParent({ type: 'graphistry-sub-update', agent: 'graphistryjs', path: '.labels', data: { labels: [{ id: 'from-B' }], simulating: false } });
    frameA.labels([{ id: 'from-A' }]);
    await tick(30);
    assert.deepStrictEqual(seen, ['from-A']);
    sub.unsubscribe();
    a.sub.unsubscribe();
});

test('selection updates from another frame are ignored', async () => {
    const frameA = new FakeFrame({ workbook: 'wA', view: 'vA' });
    const frameB = new FakeFrame({ workbook: 'wB', view: 'vB' });
    const a = connect(new FakeIframe(frameA));
    await waitFor(() => a.states.length >= 1, 'state');
    const seen = [];
    const sub = selectionUpdates(a.latest()).subscribe((selection) => seen.push(selection.point.join(',')));
    await tick(10);
    const selection = (point) => ({ type: 'graphistry-sub-update', agent: 'graphistryjs', path: '.selection.labels', data: { point, edge: [] } });
    frameB.toParent(selection([7]));
    frameA.toParent(selection([1, 2]));
    await tick(30);
    assert.deepStrictEqual(seen, ['1,2']);
    sub.unsubscribe();
    a.sub.unsubscribe();
});

test('same-option selection subscribers share a ref-counted stream across GraphistryState clones', async () => {
    const frame = new FakeFrame({ workbook: 'w-shared', view: 'v-shared' });
    const a = connect(new FakeIframe(frame));
    await waitFor(() => a.states.length >= 1, 'state');
    const clone = a.latest().clone();
    const seenA = [];
    const seenB = [];
    const subA = selectionUpdates(a.latest()).subscribe((value) => seenA.push(value.point.join(',')));
    const countMessages = (type) => frame.received.filter(({ data }) => data.type === type && data.path === '.selection.labels').length;
    await waitFor(() => countMessages('graphistry-subscribe') === 1, 'one shared selection subscribe');

    frame.selection([1]);
    await waitFor(() => seenA.length === 1, 'first subscriber receives update');
    const subB = selectionUpdates(clone).subscribe((value) => seenB.push(value.point.join(',')));
    await waitFor(() => seenB.length === 1, 'late sibling receives the current selection');
    assert.equal(countMessages('graphistry-subscribe'), 1, 'late sibling reuses the same upstream');
    subA.unsubscribe();
    assert.equal(countMessages('graphistry-unsubscribe'), 0, 'one sibling leaving keeps the shared upstream alive');
    frame.selection([2]);
    await waitFor(() => seenB.length === 2, 'remaining sibling receives update');
    subB.unsubscribe();
    await waitFor(() => countMessages('graphistry-unsubscribe') === 1, 'last sibling releases upstream');
    a.sub.unsubscribe();
});

test('selection options merge on one path, project per subscriber, and play completion is future-only', async () => {
    const frame = new FakeFrame({ workbook: 'w-options', view: 'v-options' });
    const a = connect(new FakeIframe(frame));
    await waitFor(() => a.states.length >= 1, 'state');
    const basicSeen = [];
    const detailedSeen = [];
    const basicOptions = { pageSize: 2, withColumns: false };
    const detailedOptions = { pageSize: 5, withColumns: true };
    const basic = selectionUpdates(a.latest(), basicOptions).subscribe((value) => basicSeen.push(value));
    await waitFor(() => frame.countForOptions('subscribe', '.selection.labels', basicOptions) === 1, 'basic selection subscription');
    const detailed = selectionUpdates(a.latest().clone(), detailedOptions).subscribe((value) => detailedSeen.push(value));
    await waitFor(() => frame.countForOptions('subscribe', '.selection.labels', { pageSize: 5, withColumns: true }) === 1, 'merged selection subscription');
    assert.equal(frame.subscriptions['.selection.labels'], 1, 'only one upstream subscription exists for the path');
    assert.equal(frame.countForOptions('unsubscribe', '.selection.labels', basicOptions), 1, 'the old options were unsubscribed before replacing them');

    frame.selection([1, 2, 3, 4, 5, 6], ['e1', 'e2', 'e3'], { point: ['name'], edge: ['weight'] });
    await waitFor(() => basicSeen.length === 1 && detailedSeen.length === 1, 'both option projections');
    assert.deepEqual(basicSeen[0], { point: [1, 2], edge: ['e1', 'e2'] }, 'basic subscriber is sliced and columns are stripped');
    assert.deepEqual(detailedSeen[0], { point: [1, 2, 3, 4, 5], edge: ['e1', 'e2', 'e3'], columns: { point: ['name'], edge: ['weight'] } });

    detailed.unsubscribe();
    await waitFor(() => frame.countForOptions('subscribe', '.selection.labels', basicOptions) === 2, 'survivor-only resubscription');
    assert.equal(frame.subscriptions['.selection.labels'], 1, 'surviving subscriber keeps the path active');
    frame.selection([7, 8, 9], [], { point: ['extra'] });
    await waitFor(() => basicSeen.length === 2, 'survivor receives projected update');
    assert.deepEqual(basicSeen[1], { point: [7, 8], edge: [] });
    basic.unsubscribe();
    await waitFor(() => frame.subscriptions['.selection.labels'] === 0, 'last selection unsubscribe');

    const firstCompletions = [];
    const firstPlay = playUpdates(a.latest()).subscribe((value) => firstCompletions.push(value));
    await waitFor(() => frame.subscriptions['.labels'] === 1, 'play subscription');
    frame.labels([], true);
    frame.labels([], false);
    await waitFor(() => firstCompletions.length === 1, 'first play completion');
    firstPlay.unsubscribe();

    const lateCompletions = [];
    const latePlay = playUpdates(a.latest().clone()).subscribe((value) => lateCompletions.push(value));
    await tick(15);
    assert.equal(lateCompletions.length, 0, 'late subscriber does not replay a completion from before subscription');
    frame.labels([], true);
    frame.labels([], false);
    await waitFor(() => lateCompletions.length === 1, 'future play completion reaches late subscriber');
    latePlay.unsubscribe();
    a.sub.unsubscribe();
});

test('late label subscribers receive the current labels snapshot', async () => {
    const frame = new FakeFrame({ workbook: 'w-label-replay', view: 'v-label-replay' });
    const a = connect(new FakeIframe(frame));
    await waitFor(() => a.states.length >= 1, 'state');
    const firstEvents = [];
    const first = subscribeLabels({ g: a.latest(), onChange: (event) => firstEvents.push(event) });
    await waitFor(() => frame.subscriptions['.labels'] === 1, 'one labels protocol stream');
    frame.labels([{ id: 'visible', pageX: 12, pageY: 34 }]);
    await waitFor(() => firstEvents.some(({ id, tag }) => id === 'visible' && tag === 'added'), 'initial label event');

    const lateEvents = [];
    const late = subscribeLabels({ g: a.latest().clone(), onChange: (event) => lateEvents.push(event) });
    await waitFor(() => lateEvents.some(({ id, tag }) => id === 'visible' && tag === 'added'), 'replayed label snapshot');
    assert.equal(frame.received.filter(({ data }) => data.type === 'graphistry-subscribe' && data.path === '.labels').length, 1);
    first.unsubscribe();
    late.unsubscribe();
    a.sub.unsubscribe();
});

test('subscription APIs report detached frames and reject conflicting origins', async () => {
    const detached = { subscriptionAPIVersion: 1, iFrame: { contentWindow: null }, expectedOrigin: 'https://viz.test' };
    for (const [name, stream] of [
        ['selectionUpdates', selectionUpdates(detached)], ['labelUpdates', labelUpdates(detached)], ['playUpdates', playUpdates(detached)]
    ]) await new Promise((resolve, reject) => stream.subscribe({ error: (error) => { assert.match(error.message, /detached/); resolve(); }, complete: () => reject(new Error(`${name} completed instead of reporting detach`)) }));
    const selectionErrors = [];
    subscribeSelections({ g: detached, onChange: () => {}, onError: (error) => selectionErrors.push(error) });
    await waitFor(() => selectionErrors.length === 1, 'subscribeSelections detach error');
    const labelErrors = [];
    subscribeLabels({ g: detached, onChange: () => {}, onError: (error) => labelErrors.push(error) });
    await waitFor(() => labelErrors.length === 1, 'subscribeLabels detach error');

    const attachedFrame = new FakeFrame({ workbook: 'w-detach-live', view: 'v-detach-live' });
    const attachedIframe = new FakeIframe(attachedFrame);
    const attached = connect(attachedIframe);
    await waitFor(() => attached.states.length >= 1, 'attached graph state');
    const activeSelection = selectionUpdates(attached.latest()).subscribe(() => {});
    const activeLabels = labelUpdates(attached.latest()).subscribe(() => {});
    const activePlay = playUpdates(attached.latest()).subscribe(() => {});
    await waitFor(() => attachedFrame.subscriptions['.selection.labels'] === 1 && attachedFrame.subscriptions['.labels'] === 1, 'active protocol paths');
    attachedIframe.contentWindow = null;
    for (const [name, stream] of [
        ['selectionUpdates after detach', selectionUpdates(attached.latest().clone())],
        ['labelUpdates after detach', labelUpdates(attached.latest().clone())],
        ['playUpdates after detach', playUpdates(attached.latest().clone())]
    ]) await new Promise((resolve, reject) => stream.subscribe({ error: (error) => { assert.match(error.message, /detached/); resolve(); }, complete: () => reject(new Error(`${name} completed instead of reporting detach`)) }));
    activeSelection.unsubscribe(); activeLabels.unsubscribe(); activePlay.unsubscribe(); attached.sub.unsubscribe();

    const frame = new FakeFrame({ workbook: 'w-origins', view: 'v-origins' });
    const a = connect(new FakeIframe(frame), { expectedOrigin: frame.origin });
    await waitFor(() => a.states.length >= 1, 'state');
    const first = selectionUpdates(a.latest()).subscribe(() => {});
    const conflicting = a.latest().clone();
    conflicting.expectedOrigin = 'https://other.test';
    const originErrors = [];
    const second = selectionUpdates(conflicting).subscribe({ error: (error) => originErrors.push(error) });
    await waitFor(() => originErrors.length === 1, 'conflicting origin error');
    assert.match(originErrors[0].message, /conflicting origins/);
    first.unsubscribe();
    second.unsubscribe();
    a.sub.unsubscribe();
});

test('selection distinctness and play pairwise state reset after iframe reboot', async () => {
    const frame = new FakeFrame({ workbook: 'w-reboot-subscriptions', view: 'v-reboot-subscriptions' });
    const iframe = new FakeIframe(frame);
    const a = connect(iframe);
    await waitFor(() => a.states.length >= 1, 'state');
    const selections = [];
    const selectionSub = selectionUpdates(a.latest()).subscribe((value) => selections.push(value.point.join(',')));
    await waitFor(() => frame.subscriptions['.selection.labels'] === 1, 'selection subscription');
    frame.selection([1]);
    await waitFor(() => selections.length === 1, 'initial selection');
    const completions = [];
    const playSub = playUpdates(a.latest()).subscribe((value) => completions.push(value));
    await waitFor(() => frame.subscriptions['.labels'] === 1, 'play labels subscription');
    frame.labels([], true);
    frame.reloadPage(iframe);
    await waitFor(() => frame.subscriptions['.selection.labels'] === 1 && frame.subscriptions['.labels'] === 1, 'subscriptions restored after reload');
    frame.selection([1]);
    await waitFor(() => selections.length === 2, 'same selection is emitted after reboot resets distinctness');
    frame.labels([], false);
    await tick(20);
    assert.equal(completions.length, 0, 'pre-reboot simulation state does not form a completion pair across frames');
    frame.labels([], true);
    frame.labels([], false);
    await waitFor(() => completions.length === 1, 'post-reboot play completion');
    selectionSub.unsubscribe();
    playSub.unsubscribe();
    a.sub.unsubscribe();
});

test('an init from the frame window with another agent is refused', async () => {
    const frame = new FakeFrame({ workbook: 'w1', view: 'v1' });
    frame.init = function () {
        this.toParent({ type: 'init', agent: 'someone-else', cache: this.cache(), subscriptionAPIVersion: 1 });
    };
    const a = connect(new FakeIframe(frame));
    await tick(50);
    assert.strictEqual(a.states.length, 0);
    a.sub.unsubscribe();
});

test('a repeated init from the same page keeps one state and one data source', async () => {
    const frame = new FakeFrame({ workbook: 'w1', view: 'v1' });
    const iframe = new FakeIframe(frame);
    const before = messageListeners();
    const a = connect(iframe);
    await waitFor(() => a.states.length >= 1, 'state');
    // the page also says hello again without a page reload
    frame.init();
    await tick(30);
    assert.strictEqual(a.states.length, 1, `emitted ${a.states.length} states for one page`);
    a.sub.unsubscribe();
    await tick(10);
    assert.strictEqual(messageListeners(), before, 'window message listeners left behind after unsubscribe');
});

test('partial inits of the same workbook (as the page streams its first read) give one state', async () => {
    const frame = new FakeFrame({ workbook: 'w1', view: 'v1' });
    const iframe = new FakeIframe(frame);
    const a = connect(iframe);
    await waitFor(() => a.states.length >= 1, 'state');
    // the viz page posts one init per partial result of its first read, as jsonGraph envelopes
    const { workbooks, workbooksById } = frame.cache();
    const envelope = (jsonGraph) => ({ type: 'init', agent: 'graphistryjs', subscriptionAPIVersion: 1, cache: { jsonGraph, paths: [] } });
    frame.toParent(envelope({ workbooks, workbooksById: { w1: { id: 'w1' } } }));
    frame.toParent(envelope({ workbooksById: { w1: { views: workbooksById.w1.views, viewsById: workbooksById.w1.viewsById } } }));
    frame.toParent(envelope({ workbooks, workbooksById }));
    await tick(40);
    assert.strictEqual(a.states.length, 1, `emitted ${a.states.length} states for one workbook`);
    a.sub.unsubscribe();
});

test('a reload into a new session replaces the state and releases the old data source', async () => {
    const frame = new FakeFrame({ workbook: 'w1', view: 'v1' });
    const iframe = new FakeIframe(frame);
    const a = connect(iframe);
    await waitFor(() => a.states.length >= 1, 'state');
    const listenersWithOneSource = messageListeners();
    frame.workbook = 'w2';
    frame.view = 'v2';
    iframe.load();
    await waitFor(() => a.states.length >= 2, 'second state');
    assert.strictEqual(viewPath(a.latest()), 'workbooksById.w2.viewsById.v2');
    assert.strictEqual(messageListeners(), listenersWithOneSource, 'the replaced data source still listens');
    a.sub.unsubscribe();
});

test('a same-workbook reload with a changed current view emits new state and disposes the old data source', async () => {
    const frame = new FakeFrame({ workbook: 'w1', view: 'v1' });
    const iframe = new FakeIframe(frame);
    const a = connect(iframe);
    await waitFor(() => a.states.length >= 1, 'initial state');
    const oldState = a.latest();
    const oldEmitter = oldState.models.model._source.emitter;
    let disposeCount = 0;
    const dispose = oldEmitter.dispose;
    oldEmitter.dispose = function () { disposeCount++; return dispose.call(this); };

    frame.view = 'v2';
    iframe.load();
    await waitFor(() => a.states.length >= 2, 'same-workbook changed-view state');

    assert.strictEqual(viewPath(a.latest()), 'workbooksById.w1.viewsById.v2');
    assert.strictEqual(disposeCount, 1, 'the replaced data source was not disposed exactly once');
    a.sub.unsubscribe();
});

test('a same-workbook and view reload replaces the model when cached data changes', async () => {
    const frame = new FakeFrame({ workbook: 'w1', view: 'v1' });
    const iframe = new FakeIframe(frame);
    const a = connect(iframe);
    await waitFor(() => a.states.length >= 1, 'initial state');
    const oldState = a.latest();
    const oldEmitter = oldState.models.model._source.emitter;
    let disposeCount = 0;
    const dispose = oldEmitter.dispose;
    oldEmitter.dispose = function () { disposeCount++; return dispose.call(this); };

    frame.title = 'updated cache';
    iframe.load();
    await waitFor(() => a.states.length >= 2, 'same-identity cache reload state');

    assert.strictEqual(viewPath(a.latest()), 'workbooksById.w1.viewsById.v1');
    assert.notStrictEqual(a.latest().models.model, oldState.models.model, 'reload reused the stale model');
    assert.equal(disposeCount, 1, 'old data source was not disposed exactly once');
    a.sub.unsubscribe();
});

test('a same-workbook, view, and cache reload still replaces the page state', async () => {
    const frame = new FakeFrame({ workbook: 'w1', view: 'v1' });
    const iframe = new FakeIframe(frame);
    const a = connect(iframe);
    await waitFor(() => a.states.length >= 1, 'initial state');
    const oldState = a.latest();
    const oldEmitter = oldState.models.model._source.emitter;
    let disposeCount = 0;
    const dispose = oldEmitter.dispose;
    oldEmitter.dispose = function () { disposeCount++; return dispose.call(this); };

    frame.reloadPage(iframe);
    await waitFor(() => a.states.length >= 2, 'same-identity page reload state');

    assert.strictEqual(viewPath(a.latest()), 'workbooksById.w1.viewsById.v1');
    assert.notStrictEqual(a.latest().models.model, oldState.models.model, 'same-cache reload reused the stale model');
    assert.equal(disposeCount, 1, 'old data source was not disposed exactly once');
    a.sub.unsubscribe();
});

test('a full init refines a partial view baseline before a later view change', async () => {
    const frame = new FakeFrame({ workbook: 'w1', view: 'v1' });
    const iframe = new FakeIframe(frame);
    const fullCache = frame.cache.bind(frame);
    let initCount = 0;
    frame.init = function () {
        const cache = initCount++ === 0
            ? { workbooks: { open: { $type: 'ref', value: ['workbooksById', 'w1'] } },
                workbooksById: { w1: { id: 'w1' } } }
            : fullCache();
        this.toParent({ type: 'init', agent: 'graphistryjs', cache, subscriptionAPIVersion: 1 });
    };
    const a = connect(iframe);
    await waitFor(() => a.states.length >= 1, 'state from partial init');
    const oldState = a.latest();
    const oldEmitter = oldState.models.model._source.emitter;
    let disposeCount = 0;
    const dispose = oldEmitter.dispose;
    oldEmitter.dispose = function () { disposeCount++; return dispose.call(this); };

    frame.init(); // full init completes the partial envelope with view v1; no duplicate state
    await tick(30);
    assert.equal(a.states.length, 1, 'the full init for the same view must refine the baseline without re-emitting');

    frame.view = 'v2';
    iframe.load(); // ready triggers the reload init for view v2
    await waitFor(() => a.states.length >= 2, 'state after changed-view reload');
    assert.equal(viewPath(a.latest()), 'workbooksById.w1.viewsById.v2');
    assert.equal(disposeCount, 1, 'the datasource from the partial init state must be disposed');
    a.sub.unsubscribe();
});

test('a command runs once and reports success to its callback', async () => {
    const frame = new FakeFrame({ workbook: 'w1', view: 'v1' });
    const iframe = new FakeIframe(frame);
    const a = connect(iframe);
    await waitFor(() => a.states.length >= 1, 'state');
    const results = [];
    a.latest().updateSettingCB('background', 'red', (err, val) => results.push(err || 'ok'));
    await waitFor(() => results.length >= 1, 'callback');
    assert.deepStrictEqual(results, ['ok']);
    // a later state (reload into a new session) must not run the earlier command again
    frame.workbook = 'w2';
    iframe.load();
    await waitFor(() => a.states.length >= 2, 'second state');
    await tick(30);
    const sets = frame.operations().filter(({ data }) => data.method === 'set');
    assert.strictEqual(sets.length, 1, `the command ran ${sets.length} times`);
    a.sub.unsubscribe();
});

test('the pipeable operators still drive the frame', async () => {
    const frame = new FakeFrame({ workbook: 'w1', view: 'v1' });
    const flow = graphistryJS(new FakeIframe(frame));
    const results = [];
    const sub = flow.pipe(updateSetting('pointSize', 2)).subscribe((g) => results.push(g));
    await waitFor(() => results.length >= 1, 'operator result');
    assert.strictEqual(frame.operations().filter(({ data }) => data.method === 'set').length, 1);
    sub.unsubscribe();
});

// Run g.<name>CB(...args) and resolve with its result, or reject with its error or a timeout.
async function runCommand(g, name, ...args) {
    return withTimeout(new Promise((resolve, reject) => {
        try {
            g[`${name}CB`](...args, (err, val) => (err ? reject(err) : resolve(val)));
        } catch (e) {
            reject(e);
        }
    }), 1000, `${name} callback`);
}
const lastSetOperation = (frame) => frame.operations().filter(({ data }) => data.method === 'set').at(-1)?.data;
const lastSet = (frame) => JSON.stringify(lastSetOperation(frame)?.jsonGraphEnvelope || {});

test('encodeDefaultPointSize sets the default point size encoding', async () => {
    const frame = new FakeFrame({ workbook: 'w1', view: 'v1' });
    const a = connect(new FakeIframe(frame));
    await waitFor(() => a.states.length >= 1, 'state');
    await runCommand(a.latest(), 'encodeDefaultPointSize', 'degree');
    assert.ok(lastSet(frame).includes('"encodings","defaults","point","size"'), lastSet(frame));
    assert.ok(lastSet(frame).includes('"attribute":"degree"'), lastSet(frame));
    a.sub.unsubscribe();
});

test('encodeDefaultPointColor passes the variation and the mapping like encodePointColor', async () => {
    const frame = new FakeFrame({ workbook: 'w1', view: 'v1' });
    const a = connect(new FakeIframe(frame));
    await waitFor(() => a.states.length >= 1, 'state');
    await runCommand(a.latest(), 'encodeDefaultPointColor', ['type', 'categorical', { a: '#f00' }]);
    const sent = lastSet(frame);
    assert.ok(sent.includes('"variation":"categorical"'), sent);
    assert.ok(sent.includes('"mapping":{"a":"#f00"}'), sent);
    await runCommand(a.latest(), 'encodeDefaultEdgeColor', ['weight', 'continuous', ['#000', '#fff']]);
    assert.ok(lastSet(frame).includes('"colors":["#000","#fff"]'), lastSet(frame));
    a.sub.unsubscribe();
});

test('correct neighborhood setting names and deprecated misspellings use identical paths', async () => {
    const frame = new FakeFrame({ workbook: 'w1', view: 'v1' });
    const a = connect(new FakeIframe(frame));
    await waitFor(() => a.states.length >= 1, 'state');
    const warnings = [];
    const originalWarn = console.warn;
    console.warn = (...args) => warnings.push(args.join(' '));
    try {
        await runCommand(a.latest(), 'updateSetting', 'neighborhoodHighlight', 'incoming');
        const highlightPath = lastSetOperation(frame).jsonGraphEnvelope.paths[0];
        await runCommand(a.latest(), 'updateSetting', 'neighbhorhoodHighlight', 'both');
        const legacyHighlightPath = lastSetOperation(frame).jsonGraphEnvelope.paths[0];
        assert.deepStrictEqual(legacyHighlightPath, highlightPath);

        await runCommand(a.latest(), 'updateSetting', 'neighborhoodHighlightHops', 2);
        const hopsPath = lastSetOperation(frame).jsonGraphEnvelope.paths[0];
        await runCommand(a.latest(), 'updateSetting', 'neighbhorhoodHighlightHops', 4);
        const legacyHopsPath = lastSetOperation(frame).jsonGraphEnvelope.paths[0];
        assert.deepStrictEqual(legacyHopsPath, hopsPath);
    } finally {
        console.warn = originalWarn;
    }
    assert.equal(warnings.length, 2);
    assert.match(warnings[0], /neighbhorhoodHighlight.*deprecated.*neighborhoodHighlight/);
    assert.match(warnings[1], /neighbhorhoodHighlightHops.*deprecated.*neighborhoodHighlightHops/);
    a.sub.unsubscribe();
});

test('saveWorkbook reports success when the visualization completes the save without a value', async () => {
    const frame = new FakeFrame({ workbook: 'w1', view: 'v1' });
    const a = connect(new FakeIframe(frame));
    await waitFor(() => a.states.length >= 1, 'state');
    await runCommand(a.latest(), 'saveWorkbook');
    assert.ok(frame.operations().some(({ data }) => data.method === 'call' && JSON.stringify(data.callPath).includes('save')));
    a.sub.unsubscribe();
});

test('a command whose call returns a value passes it to the callback', async () => {
    const frame = new FakeFrame({ workbook: 'w1', view: 'v1' });
    const a = connect(new FakeIframe(frame));
    await waitFor(() => a.states.length >= 1, 'state');
    // the tick call answers with the workbook id (makeCaller result on the state)
    const g = await runCommand(a.latest(), 'tickClustering', 1);
    assert.ok(g && g.result !== undefined, 'no call result on the returned state');
    a.sub.unsubscribe();
});

test('label updates keep arriving after the page in the iframe reloads', async () => {
    const frame = new FakeFrame({ workbook: 'w1', view: 'v1' });
    const iframe = new FakeIframe(frame);
    const a = connect(iframe);
    await waitFor(() => a.states.length >= 1, 'state');
    const seen = [];
    const sub = labelUpdates(a.latest()).subscribe((label$) => label$.subscribe((label) => seen.push(label.id)));
    await tick(10);
    frame.labels([{ id: 'before' }]);
    await tick(20);
    // same session: the new page starts without subscriptions
    frame.reloadPage(iframe);
    await tick(40);
    frame.labels([{ id: 'after' }]);
    await tick(30);
    assert.deepStrictEqual(seen, ['before', 'after']);
    sub.unsubscribe();
    await tick(10);
    assert.strictEqual(frame.subscriptions['.labels'], 0, 'unsubscribe did not reach the reloaded page');
    a.sub.unsubscribe();
});

test('Falcor requests leave no handlers behind in the transport', async () => {
    const frame = new FakeFrame({ workbook: 'w1', view: 'v1' });
    const a = connect(new FakeIframe(frame));
    await waitFor(() => a.states.length >= 1, 'state');
    for (let i = 0; i < 5; i++) {
        await runCommand(a.latest(), 'updateSetting', 'pointSize', i + 1);
    }
    const { listeners } = a.latest().models.model._source.emitter;
    assert.deepStrictEqual(Object.keys(listeners), [], 'response handlers left in the transport');
    a.sub.unsubscribe();
});

test('a message with a non-string type from the frame origin does not throw', async () => {
    const frame = new FakeFrame({ workbook: 'w1', view: 'v1' });
    const a = connect(new FakeIframe(frame));
    await waitFor(() => a.states.length >= 1, 'state');
    const thrown = [];
    const onError = (e) => thrown.push(e);
    process.on('uncaughtException', onError);
    try {
        // another script in a page of the same origin posts a message of its own
        fakeWindow.dispatchEvent(messageEvent({ type: 42 }, { postMessage() {} }, frame.origin));
        frame.toParent({ type: 42 });
        await tick(30);
        assert.deepStrictEqual(thrown.map(String), []);
        await runCommand(a.latest(), 'updateSetting', 'pointSize', 2);
    } finally {
        process.removeListener('uncaughtException', onError);
    }
    a.sub.unsubscribe();
});

test('a failed first read is retried and its error detail is logged', async () => {
    const frame = new FakeFrame({ workbook: 'w1', view: 'v1' });
    // the page sends no cache, so the first read goes to the frame, which fails it once
    frame.init = function () { this.toParent({ type: 'init', agent: 'graphistryjs', cache: {}, subscriptionAPIVersion: 1 }); };
    frame.failNextGet = { message: 'first read failed: boom' };
    const logged = [];
    const error = console.error;
    console.error = (...args) => logged.push(args.map((x) => (x && x.stack) || JSON.stringify(x) || String(x)).join(' '));
    try {
        const a = connect(new FakeIframe(frame));
        await waitFor(() => a.states.length >= 1, 'state after retry', 3000);
        assert.ok(logged.some((line) => line.includes('boom')), `error detail not logged: ${logged.join(' | ')}`);
        a.sub.unsubscribe();
    } finally {
        console.error = error;
    }
});

test('resetIcons and resetColor without a graph type reset points and edges; resetSize resets points', async () => {
    const frame = new FakeFrame({ workbook: 'w1', view: 'v1' });
    const a = connect(new FakeIframe(frame));
    await waitFor(() => a.states.length >= 1, 'state');
    // the encodings written by the last set, as { graphType: { encodingType: value } }
    const sentEncodings = () => JSON.parse(lastSet(frame)).jsonGraph.workbooksById.w1.viewsById.v1.encodings;
    const resets = () => Object.entries(sentEncodings()).flatMap(([graphType, byType]) =>
        Object.entries(byType).map(([encodingType, { value }]) => `${graphType}.${encodingType}:${value.reset}`)).sort();
    for (const [name, encodingType] of [['resetIcons', 'icon'], ['resetColor', 'color']]) {
        await runCommand(a.latest(), name);
        assert.deepStrictEqual(resets(), [`edge.${encodingType}:true`, `point.${encodingType}:true`], name);
    }
    await runCommand(a.latest(), 'resetSize');
    assert.deepStrictEqual(resets(), ['point.size:true']);
    await runCommand(a.latest(), 'resetIcons', 'edge');
    assert.deepStrictEqual(resets(), ['edge.icon:true']);
    a.sub.unsubscribe();
});

test('encodeAxis accepts row arrays and { rows } and rejects invalid shapes', async () => {
    const frame = new FakeFrame({ workbook: 'w1', view: 'v1' });
    const a = connect(new FakeIframe(frame));
    await waitFor(() => a.states.length >= 1, 'state');
    const legacyRows = { x: 'degree', y: 'pagerank', z: 'betweenness' };
    const warnings = [];
    const originalWarn = console.warn;
    console.warn = (message) => warnings.push(message);
    try {
        await runCommand(a.latest(), 'encodeAxis', legacyRows);
    } finally {
        console.warn = originalWarn;
    }
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /deprecated/);
    assert.match(warnings[0], /array of axis rows or \{ rows: \[\.\.\.\] \}/);
    const legacyEnvelope = lastSetOperation(frame).jsonGraphEnvelope;
    const legacyValue = legacyEnvelope.paths[0].reduce((node, part) => node && node[part], legacyEnvelope.jsonGraph);
    assert.deepStrictEqual(legacyValue.value.rows, [legacyRows]);

    const rows = [{ x: 'degree', y: 'pagerank' }];
    await runCommand(a.latest(), 'encodeAxis', rows);
    const directEnvelope = lastSetOperation(frame).jsonGraphEnvelope;
    const directValue = directEnvelope.paths[0].reduce((node, part) => node && node[part], directEnvelope.jsonGraph);
    assert.deepStrictEqual(directValue.value.rows, rows);

    await runCommand(a.latest(), 'encodeAxis', { rows });
    const wrappedEnvelope = lastSetOperation(frame).jsonGraphEnvelope;
    const wrappedValue = wrappedEnvelope.paths[0].reduce((node, part) => node && node[part], wrappedEnvelope.jsonGraph);
    assert.deepStrictEqual(wrappedValue.value.rows, rows);
    assert.deepStrictEqual(wrappedEnvelope.paths[0], directEnvelope.paths[0]);
    await runCommand(a.latest(), 'encodeAxis', []);
    const emptyEnvelope = lastSetOperation(frame).jsonGraphEnvelope;
    const emptyValue = emptyEnvelope.paths[0].reduce((node, part) => node && node[part], emptyEnvelope.jsonGraph);
    assert.deepStrictEqual(emptyValue.value.rows, []);
    assert.equal(emptyValue.value.reset, false);

    const nullProtoWrapped = Object.assign(Object.create(null), { rows });
    await runCommand(a.latest(), 'encodeAxis', nullProtoWrapped);
    const nullProtoEnvelope = lastSetOperation(frame).jsonGraphEnvelope;
    const nullProtoValue = nullProtoEnvelope.paths[0].reduce((node, part) => node && node[part], nullProtoEnvelope.jsonGraph);
    assert.deepStrictEqual(nullProtoValue.value.rows, rows);

    const nullProtoLegacy = Object.assign(Object.create(null), { x: 'degree' });
    const nullProtoWarnings = [];
    console.warn = (message) => nullProtoWarnings.push(message);
    try {
        await runCommand(a.latest(), 'encodeAxis', nullProtoLegacy);
    } finally {
        console.warn = originalWarn;
    }
    assert.equal(nullProtoWarnings.length, 1);
    assert.match(nullProtoWarnings[0], /deprecated/);
    const nullProtoLegacyEnvelope = lastSetOperation(frame).jsonGraphEnvelope;
    const nullProtoLegacyValue = nullProtoLegacyEnvelope.paths[0].reduce((node, part) => node && node[part], nullProtoLegacyEnvelope.jsonGraph);
    assert.deepStrictEqual(nullProtoLegacyValue.value.rows, [nullProtoLegacy]);

    for (const resetInput of [undefined, null]) {
        await runCommand(a.latest(), 'encodeAxis', resetInput);
        const resetEnvelope = lastSetOperation(frame).jsonGraphEnvelope;
        const resetValue = resetEnvelope.paths[0].reduce((node, part) => node && node[part], resetEnvelope.jsonGraph);
        assert.equal(resetValue.value.reset, true);
        assert.equal(resetValue.value.rows, undefined);
    }

    for (const invalid of [false, 1, 'degree', {}, { rows: null }, { rows: 'degree' }, { axis: 'degree' }]) {
        assert.throws(() => encodeAxis(invalid), {
            name: 'TypeError',
            message: /expects an array of axis rows, an object with a rows array/
        });
    }
    a.sub.unsubscribe();
});


test('one selection observable resolves a fresh registry after eviction', async () => {
    const frame = new FakeFrame({ workbook: 'w-selection-resubscribe', view: 'v-selection-resubscribe' });
    const a = connect(new FakeIframe(frame));
    await waitFor(() => a.states.length >= 1, 'state');
    const stream = selectionUpdates(a.latest(), { withColumns: false, pageSize: 2 });
    const first = stream.subscribe(() => {});
    await waitFor(() => frame.subscriptions['.selection.labels'] === 1, 'first subscription');
    first.unsubscribe();
    await waitFor(() => frame.subscriptions['.selection.labels'] === 0, 'first registry eviction');

    const seen = [];
    const second = stream.subscribe((value) => seen.push(value));
    await waitFor(() => frame.subscriptions['.selection.labels'] === 1, 'resubscription of same observable');
    const fresh = selectionUpdates(a.latest().clone(), { withColumns: false, pageSize: 4 }).subscribe(() => {});
    await waitFor(() => frame.countForOptions('subscribe', '.selection.labels', { pageSize: 4, withColumns: false }) === 1, 'fresh call changes merged options');
    assert.equal(frame.subscriptions['.selection.labels'], 1, 'same observable and fresh call share one active path');
    frame.selection([1, 2, 3, 4, 5]);
    await waitFor(() => seen.length === 1, 'resubscribed observable receives update');
    assert.deepEqual(seen[0].point, [1, 2]);
    second.unsubscribe();
    fresh.unsubscribe();
    a.sub.unsubscribe();
});

test('selection observable subscribed after detach errors instead of hanging', async () => {
    const frame = new FakeFrame({ workbook: 'w-selection-detach-lazy', view: 'v-selection-detach-lazy' });
    const iframe = new FakeIframe(frame);
    const a = connect(iframe);
    await waitFor(() => a.states.length >= 1, 'state');
    const stream = selectionUpdates(a.latest());
    iframe.contentWindow = null;
    const errors = [];
    stream.subscribe({ error: (error) => errors.push(error) });
    await tick(10);
    assert.equal(errors.length, 1);
    assert.match(errors[0].message, /detached/);
    a.sub.unsubscribe();
});

test('selection dedupe compares each subscriber projected from option-shaped payloads', async () => {
    const frame = new FakeFrame({ workbook: 'w-selection-option-payload', view: 'v-selection-option-payload' });
    const a = connect(new FakeIframe(frame));
    await waitFor(() => a.states.length >= 1, 'state');
    const basicSeen = [];
    const detailedSeen = [];
    const basic = selectionUpdates(a.latest(), { withColumns: false, pageSize: 2 }).subscribe((value) => basicSeen.push(value));
    await waitFor(() => frame.subscriptions['.selection.labels'] === 1, 'basic subscription');
    frame.selection([1, 2, 3], ['e1', 'e2', 'e3'], { point: ['name'] });
    await waitFor(() => basicSeen.length === 1, 'basic payload');
    const detailed = selectionUpdates(a.latest().clone(), { withColumns: true, pageSize: 5 }).subscribe((value) => detailedSeen.push(value));
    await waitFor(() => frame.countForOptions('subscribe', '.selection.labels', { pageSize: 5, withColumns: true }) === 1, 'wider options');
    frame.selection([1, 2, 3], ['e1', 'e2', 'e3'], { point: ['name'] });
    await waitFor(() => detailedSeen.length === 2, 'cached shape then option-shaped payload');
    assert.equal(basicSeen.length, 1, 'existing basic subscriber does not get a duplicate projected value');
    assert.deepEqual(detailedSeen[0], { point: [1, 2], edge: ['e1', 'e2'] });
    assert.deepEqual(detailedSeen[1], { point: [1, 2, 3], edge: ['e1', 'e2', 'e3'], columns: { point: ['name'] } });
    basic.unsubscribe();
    detailed.unsubscribe();
    a.sub.unsubscribe();
});

test('single selection subscriber preserves exact null and zero pageSize wire values', async () => {
    const frame = new FakeFrame({ workbook: 'w-page-size-wire', view: 'v-page-size-wire' });
    const a = connect(new FakeIframe(frame));
    await waitFor(() => a.states.length >= 1, 'state');
    for (const pageSize of [null, 0]) {
        const sub = selectionUpdates(a.latest(), { withColumns: false, pageSize }).subscribe(() => {});
        await waitFor(() => frame.countForOptions('subscribe', '.selection.labels', { pageSize, withColumns: false }) === 1, 'pageSize wire options');
        assert.equal(frame.subscriptions['.selection.labels'], 1);
        sub.unsubscribe();
        await waitFor(() => frame.subscriptions['.selection.labels'] === 0, 'pageSize cleanup');
    }
    a.sub.unsubscribe();
});


test('selection option changes suppress identical resubscribe snapshots', async () => {
    const frame = new FakeFrame({ workbook: 'w-resub-snapshot', view: 'v-resub-snapshot' });
    const a = connect(new FakeIframe(frame));
    await waitFor(() => a.states.length >= 1, 'state');
    const seen = [];
    const basic = selectionUpdates(a.latest(), { withColumns: false, pageSize: 2 }).subscribe((value) => seen.push(value));
    await waitFor(() => frame.subscriptions['.selection.labels'] === 1, 'basic subscription');
    frame.selection([1, 2, 3], ['e1', 'e2'], { point: ['name'] });
    await waitFor(() => seen.length === 1, 'initial snapshot');
    const detailed = selectionUpdates(a.latest().clone(), { withColumns: true, pageSize: 5 }).subscribe(() => {});
    await waitFor(() => frame.countForOptions('subscribe', '.selection.labels', { pageSize: 5, withColumns: true }) === 1, 'wider resubscribe');
    frame.selection([1, 2, 3], ['e1', 'e2'], { point: ['name'] });
    await tick(20);
    assert.equal(seen.length, 1, 'an identical snapshot after option resubscribe is not duplicated');
    detailed.unsubscribe();
    basic.unsubscribe();
    a.sub.unsubscribe();
});

test('selection subscribers receive isolated columns and null/zero pageSize passes through', async () => {
    const frame = new FakeFrame({ workbook: 'w-selection-isolation', view: 'v-selection-isolation' });
    const a = connect(new FakeIframe(frame));
    await waitFor(() => a.states.length >= 1, 'state');
    const mutated = [];
    const untouched = [];
    const first = selectionUpdates(a.latest(), { withColumns: true, pageSize: 2 }).subscribe((value) => {
        mutated.push(value);
        if (value.columns) value.columns.point[0] = 'changed';
    });
    const second = selectionUpdates(a.latest().clone(), { withColumns: true, pageSize: 4 }).subscribe((value) => untouched.push(value));
    await waitFor(() => frame.subscriptions['.selection.labels'] === 1, 'shared selection subscription');
    frame.selection([1, 2, 3, 4, 5], ['a', 'b', 'c', 'd', 'e'], { point: ['name', 'age'], edge: ['weight'] });
    await waitFor(() => mutated.length === 1 && untouched.length === 1, 'isolated projections');
    assert.deepEqual(mutated[0].point, [1, 2]);
    assert.deepEqual(mutated[0].edge, ['a', 'b']);
    assert.deepEqual(untouched[0].point, [1, 2, 3, 4]);
    assert.deepEqual(untouched[0].edge, ['a', 'b', 'c', 'd']);
    assert.deepEqual(untouched[0].columns, { point: ['name', 'age'], edge: ['weight'] }, 'a subscriber cannot mutate another subscriber columns');
    first.unsubscribe();
    second.unsubscribe();

    const nullSized = [];
    const zeroSized = [];
    const noLimitA = selectionUpdates(a.latest(), { withColumns: true, pageSize: null }).subscribe((value) => nullSized.push(value));
    const noLimitB = selectionUpdates(a.latest().clone(), { withColumns: true, pageSize: 0 }).subscribe((value) => zeroSized.push(value));
    await waitFor(() => frame.subscriptions['.selection.labels'] === 1, 'unlimited selection subscription');
    frame.selection([6, 7, 8], ['f', 'g', 'h'], { point: ['id'] });
    await waitFor(() => nullSized.length === 1 && zeroSized.length === 1, 'null and zero page size');
    assert.deepEqual(nullSized[0].point, [6, 7, 8]);
    assert.deepEqual(nullSized[0].edge, ['f', 'g', 'h']);
    assert.deepEqual(zeroSized[0].point, [6, 7, 8]);
    noLimitA.unsubscribe();
    noLimitB.unsubscribe();
    a.sub.unsubscribe();
});

test('detaching during option cleanup does not error surviving selection subscribers', async () => {
    const frame = new FakeFrame({ workbook: 'w-detach-resubscribe', view: 'v-detach-resubscribe' });
    const iframe = new FakeIframe(frame);
    const a = connect(iframe);
    await waitFor(() => a.states.length >= 1, 'state');
    const errors = [];
    const survivor = selectionUpdates(a.latest(), { withColumns: false, pageSize: 2 }).subscribe({ error: (error) => errors.push(error) });
    const temporary = selectionUpdates(a.latest().clone(), { withColumns: true, pageSize: 5 }).subscribe({ error: (error) => errors.push(error) });
    await waitFor(() => frame.subscriptions['.selection.labels'] === 1, 'merged selection subscription');
    iframe.contentWindow = null;
    temporary.unsubscribe();
    await tick(20);
    assert.deepEqual(errors, [], 'a detach during cleanup does not send a new detached error to survivors');
    assert.equal(survivor.closed, false, 'surviving subscriber remains active');
    survivor.unsubscribe();
    a.sub.unsubscribe();
});

test('selection, labels, and play registries evict after last unsubscribe and allow origin reuse', async () => {
    const frame = new FakeFrame({ workbook: 'w-origin-reuse', view: 'v-origin-reuse' });
    const iframe = new FakeIframe(frame);
    const first = connect(iframe, { expectedOrigin: frame.origin });
    await waitFor(() => first.states.length >= 1, 'first state');
    const selectionA = selectionUpdates(first.latest()).subscribe(() => {});
    const labelsA = labelUpdates(first.latest()).subscribe(() => {});
    const playA = playUpdates(first.latest()).subscribe(() => {});
    await waitFor(() => frame.subscriptions['.selection.labels'] === 1 && frame.subscriptions['.labels'] === 1, 'first protocol paths');
    selectionA.unsubscribe();
    labelsA.unsubscribe();
    playA.unsubscribe();
    await waitFor(() => frame.subscriptions['.selection.labels'] === 0 && frame.subscriptions['.labels'] === 0, 'last protocol unsubscriptions');
    first.sub.unsubscribe();

    frame.origin = 'https://second-viz.test';
    const second = connect(iframe, { expectedOrigin: frame.origin });
    await waitFor(() => second.states.length >= 1, 'second state from reused iframe');
    const errors = [];
    const selectionB = selectionUpdates(second.latest()).subscribe({ error: (error) => errors.push(error) });
    const labelsB = labelUpdates(second.latest()).subscribe({ error: (error) => errors.push(error) });
    const playB = playUpdates(second.latest()).subscribe({ error: (error) => errors.push(error) });
    await waitFor(() => frame.subscriptions['.selection.labels'] === 1 && frame.subscriptions['.labels'] === 1, 'second protocol paths');
    assert.deepEqual(errors, [], 'no stale origin or cached error survives last unsubscribe');
    selectionB.unsubscribe();
    labelsB.unsubscribe();
    playB.unsubscribe();
    second.sub.unsubscribe();
});


let failed = 0;
for (const { name, fn } of tests) {
    try {
        await fn();
        console.log(`ok - ${name}`);
    } catch (e) {
        failed++;
        console.log(`not ok - ${name}\n  ${(e && e.stack) || e}`);
    }
}
console.log(`# pass ${tests.length - failed}\n# fail ${failed}`);
process.exitCode = failed ? 1 : 0;
// rxjs timers from retry or delay operators must not keep the process alive
setTimeout(() => process.exit(process.exitCode), 50).unref();
