import assert from 'node:assert/strict';
import { playUpdates, selectionUpdates } from '../src/index.js';

globalThis.window = new EventTarget();
function makeGraph() {
    const messages = [];
    const iFrame = new EventTarget();
    const contentWindow = { postMessage(message, targetOrigin) { messages.push({ message, targetOrigin }); } };
    iFrame.contentWindow = contentWindow;
    return {
        graph: { subscriptionAPIVersion: 1, iFrame, contentWindow, targetOrigin: 'https://hub.example', expectedOrigin: 'https://hub.example' },
        messages,
        contentWindow
    };
}

{
    const { graph, messages } = makeGraph();
    const basic = selectionUpdates(graph).subscribe(() => {});
    assert.deepEqual(messages.at(-1).message.options, { withColumns: false, pageSize: 1000 });
    const detailed = selectionUpdates(graph, { withColumns: true, pageSize: 5000 }).subscribe(() => {});
    assert.deepEqual(messages.at(-1).message.options, { withColumns: true, pageSize: 5000 }, 'active options combine for the shared selection path');
    detailed.unsubscribe();
    assert.equal(messages.at(-1).message.type, 'graphistry-subscribe', 'removing one option stream preserves the other path subscriber');
    assert.deepEqual(messages.at(-1).message.options, { withColumns: false, pageSize: 1000 }, 'remaining stream options are restored');
    basic.unsubscribe();
    assert.equal(messages.at(-1).message.type, 'graphistry-unsubscribe', 'the path unsubscribes after its final stream leaves');
    assert.equal(messages.filter(({ message }) => message.type === 'graphistry-unsubscribe').length, 1);
}

{
    const { graph, contentWindow } = makeGraph();
    const values = [];
    const first = playUpdates(graph).subscribe((value) => values.push(['first', value]));
    const send = (simulating) => {
        const event = new Event('message');
        Object.defineProperties(event, {
            source: { value: contentWindow },
            origin: { value: 'https://hub.example' },
            data: { value: { type: 'graphistry-sub-update', agent: 'graphistryjs', path: '.labels', data: { simulating } } }
        });
        window.dispatchEvent(event);
    };
    send(true);
    send(false);
    const second = playUpdates(graph).subscribe((value) => values.push(['second', value]));
    assert.equal(values.filter(([who]) => who === 'second').length, 0, 'late play subscribers do not receive a stale replay');
    send(true);
    send(false);
    assert.equal(values.filter(([who]) => who === 'first').length, 2);
    assert.equal(values.filter(([who]) => who === 'second').length, 1, 'late subscriber receives the next live completion');
    first.unsubscribe();
    second.unsubscribe();
}

console.log('Selection path ref-count/options and live-only play updates PASS');
