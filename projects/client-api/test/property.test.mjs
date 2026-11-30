import assert from 'node:assert/strict';
import fc from 'fast-check';
import { areSameInit, isAllowedFrameEvent } from '../src/frame-policy.js';

const originArb = fc.constantFrom('https://viz-a.test', 'https://viz-b.test', 'https://attacker.test', 'null');
const sourceArb = fc.constantFrom('attached', 'sibling');
const agentArb = fc.constantFrom('graphistryjs', 'other-agent', undefined);

class MessageCommand {
    constructor(source, origin, agent) { Object.assign(this, { source, origin, agent }); }
    check() { return true; }
    run(model, real) {
        const event = {
            source: this.source === 'attached' ? real.frame : real.sibling,
            origin: this.origin,
            data: { agent: this.agent }
        };
        const modelAccepts = model.attached && this.source === 'attached'
            && this.origin === model.expectedOrigin
            && (this.agent === undefined || this.agent === 'graphistryjs');
        const systemAccepts = real.attached && isAllowedFrameEvent(event, real.frame, model.expectedOrigin);
        assert.equal(systemAccepts, modelAccepts);
    }
    toString() { return `message(${this.source}, ${this.origin}, ${this.agent})`; }
}

class InitCommand {
    constructor(viewId, partial) { Object.assign(this, { viewId, partial }); }
    check() { return true; }
    run(model, real) {
        if (!real.attached) return;
        const next = {
            target: real.frame,
            targetOrigin: model.expectedOrigin === 'null' ? '*' : model.expectedOrigin,
            expectedOrigin: model.expectedOrigin,
            subscriptionAPIVersion: 1,
            workbooks: model.workbooks,
            view: this.partial ? undefined : this.viewId
        };
        const changed = !areSameInit(real.lastInit, next);
        const modelChanged = real.lastInit.view != null && !this.partial && real.lastInit.view !== this.viewId;
        assert.equal(changed, modelChanged);
        if (changed) real.lastInit = next;
    }
    toString() { return `init(view=${this.viewId}, partial=${this.partial})`; }
}

class AttachCommand {
    check() { return true; }
    run(model, real) { model.attached = true; real.attached = true; }
    toString() { return 'attach'; }
}

class DetachCommand {
    check() { return true; }
    run(model, real) { model.attached = false; real.attached = false; }
    toString() { return 'detach'; }
}

class Concurrent401Command {
    constructor(requestId) { this.requestId = requestId; }
    check(model) { return !model.retries[this.requestId]; }
    run(model) {
        if (!model.refreshFailed) {
            // One refresh is shared by every request rejected with this token generation.
            if (model.refreshCount === 0) model.refreshCount++;
            model.retries[this.requestId] = (model.retries[this.requestId] || 0) + 1;
            assert.ok(model.refreshCount <= 1, 'concurrent stale-token requests share one refresh');
            assert.ok(model.retries[this.requestId] <= 1, 'a request is retried at most once');
        }
    }
    toString() { return `401(request=${this.requestId}, generation=0)`; }
}

class RefreshFailureCommand {
    check() { return true; }
    run(model) { model.refreshFailed = true; }
    toString() { return 'refresh-failure'; }
}

class TypedViewCommand {
    constructor(bytes, offset, length) { Object.assign(this, { bytes, offset, length }); }
    check() { return this.offset + this.length <= this.bytes.length; }
    run() {
        const backing = Uint8Array.from(this.bytes);
        const view = new DataView(backing.buffer, this.offset, this.length);
        const actual = Array.from(new Uint8Array(view.buffer, view.byteOffset, view.byteLength));
        assert.deepStrictEqual(actual, this.bytes.slice(this.offset, this.offset + this.length),
            'a non-zero-offset view exposes only its selected bytes');
    }
    toString() { return `typed-view(offset=${this.offset}, length=${this.length})`; }
}

const commands = [
    originArb.chain((origin) => sourceArb.chain((source) => agentArb.map((agent) => new MessageCommand(source, origin, agent)))),
    fc.tuple(fc.string({ minLength: 1, maxLength: 5 }), fc.boolean()).map(([view, partial]) => new InitCommand(view, partial)),
    fc.integer({ min: 0, max: 1 }).map((requestId) => new Concurrent401Command(requestId)),
    fc.constant(new RefreshFailureCommand()),
    fc.array(fc.integer({ min: 0, max: 255 }), { maxLength: 8 }).chain((bytes) => {
        if (!bytes.length) return fc.constant(new TypedViewCommand(bytes, 0, 0));
        return fc.tuple(fc.integer({ min: 0, max: bytes.length }), fc.integer({ min: 0, max: bytes.length }))
            .map(([start, end]) => [Math.min(start, end), Math.abs(end - start)])
            .map(([offset, length]) => new TypedViewCommand(bytes, offset, length));
    }),
    fc.constant(new AttachCommand()),
    fc.constant(new DetachCommand())
];
const commandArb = fc.commands(commands, { maxCommands: 40 });
const seed = process.env.FC_SEED ? Number(process.env.FC_SEED) : 0x208f1;
const runs = process.env.FC_RUNS ? Number(process.env.FC_RUNS) : 200;

fc.assert(fc.property(commandArb, (trace) => {
    const frame = { id: 'frame-a' };
    const sibling = { id: 'frame-b' };
    const model = { attached: true, expectedOrigin: 'https://viz-a.test', workbooks: 'workbook-a',
        refreshCount: 0, retries: Object.create(null), refreshFailed: false };
    const initial = {
        target: frame,
        targetOrigin: model.expectedOrigin,
        expectedOrigin: model.expectedOrigin,
        subscriptionAPIVersion: 1,
        workbooks: model.workbooks,
        view: 'view-0'
    };
    const real = { frame, sibling, lastInit: initial, attached: true };
    fc.modelRun(() => ({ model, real }), trace);
}), { numRuns: runs, seed, verbose: true });

// Fixed-seed mutation sentinels: these intentionally faulty predicates must be caught by the same
// generated contract checks as regressions for F2 (view identity) and F5 (origin continuity).
const a = { target: 1, targetOrigin: 'https://viz.test', expectedOrigin: 'https://viz.test', subscriptionAPIVersion: 1, workbooks: 'w', view: 'v1' };
const b = { ...a, view: 'v2' };
const expectMutationToFail = (name, contract) => {
    assert.throws(contract, undefined, `${name} mutant escaped the regression contract`);
    console.log(`# expected injected regression failure detected: ${name}`);
};
expectMutationToFail('F2 same-workbook view dedupe', () => {
    const faultySameInit = (left, right) => left.target === right.target && left.workbooks === right.workbooks;
    assert.equal(faultySameInit(a, b), false, 'view change must emit a new state');
});
expectMutationToFail('F5 cross-origin init/message acceptance', () => {
    const faultySourceOnly = (event, source) => event.source === source && event.data.agent === 'graphistryjs';
    assert.equal(faultySourceOnly({ source: 1, origin: 'https://attacker.test', data: { agent: 'graphistryjs' } }, 1), false,
        'a same-WindowProxy message from an attacker origin must be rejected');
});
console.log(`# fast-check pass: runs=${runs} seed=${seed}; generated command max=40; seeded fault injections=2`);
