import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const scenario = process.argv[2];
const warnings = [];
let networkCalls = 0;
console.warn = (...args) => warnings.push(args.map(String).join(' '));
console.info = () => {};
console.debug = () => {};
globalThis.fetch = async () => {
    networkCalls += 1;
    throw new Error('network disabled for browser deprecation smoke');
};
const makeWindow = () => ({ fetch: globalThis.fetch });
const instantiate = (api, name) => new api[name]('', '');
const assertWindowMarker = (hostWindow) => {
    const marker = Symbol.for('@graphistry/client-api/browser-credential-client-deprecation-warning');
    const descriptor = Object.getOwnPropertyDescriptor(hostWindow, marker);
    assert.equal(descriptor && descriptor.value, true, 'the shared window owns the warning marker');
    assert.equal(descriptor.enumerable, false, 'the shared window marker is non-enumerable');
};

switch (scenario) {
    case 'mixed': {
        const entryOrder = process.argv[3];
        const firstConstructor = process.argv[4];
        assert.ok(entryOrder === 'cjs-first' || entryOrder === 'esm-first');
        assert.ok(firstConstructor === 'Client' || firstConstructor === 'ClientPKey');
        globalThis.window = makeWindow();
        const hostWindow = globalThis.window;
        let cjs;
        let esm;
        if (entryOrder === 'cjs-first') {
            cjs = require('@graphistry/client-api');
            esm = await import('@graphistry/client-api');
        } else {
            esm = await import('@graphistry/client-api');
            cjs = require('@graphistry/client-api');
        }
        assert.equal(warnings.length, 0, 'loading both entries emits no warning');
        const firstApi = entryOrder === 'cjs-first' ? cjs : esm;
        const secondApi = entryOrder === 'cjs-first' ? esm : cjs;
        const secondConstructor = firstConstructor === 'Client' ? 'ClientPKey' : 'Client';
        instantiate(firstApi, firstConstructor);
        assert.equal(warnings.length, 1, 'the first constructor emits exactly one warning immediately');
        assert.match(warnings[0], /@graphistry\/node-api/);
        instantiate(secondApi, secondConstructor);
        assert.equal(warnings.length, 1, 'the second constructor does not warn again');
        assertWindowMarker(hostWindow);
        break;
    }
    case 'separate-windows': {
        const cjs = require('@graphistry/client-api');
        const first = makeWindow();
        globalThis.window = first;
        instantiate(cjs, 'Client');
        const second = makeWindow();
        globalThis.window = second;
        instantiate(cjs, 'ClientPKey');
        assert.equal(warnings.length, 2, 'independent windows warn independently');
        assertWindowMarker(first);
        assertWindowMarker(second);
        assert.deepEqual(Object.keys(first), ['fetch']);
        assert.deepEqual(Object.keys(second), ['fetch']);
        break;
    }
    case 'frozen-window': {
        globalThis.window = Object.freeze(makeWindow());
        const cjs = require('@graphistry/client-api');
        instantiate(cjs, 'ClientPKey');
        assert.equal(warnings.length, 1);
        instantiate(cjs, 'Client');
        assert.equal(warnings.length, 1, 'the non-extensible window fallback is safe and dedupes this entry');
        break;
    }
    case 'missing-console-warn':
    case 'throwing-console-warn': {
        globalThis.window = makeWindow();
        const originalWarn = console.warn;
        try {
            if (scenario === 'missing-console-warn') delete console.warn;
            else console.warn = () => { throw new Error('host logger failed'); };
            const api = require('@graphistry/client-api');
            assert.doesNotThrow(() => instantiate(api, 'Client'));
            assert.doesNotThrow(() => instantiate(api, 'ClientPKey'));
            assertWindowMarker(globalThis.window);
        } finally {
            console.warn = originalWarn;
        }
        break;
    }
    case 'imports-without-window': {
        delete globalThis.window;
        require('@graphistry/client-api');
        await import('@graphistry/client-api');
        assert.equal(warnings.length, 0, 'importing browser entries does not inspect browser globals or warn');
        assert.equal(Object.hasOwn(globalThis, 'window'), false);
        break;
    }
    case 'node-only': {
        delete globalThis.window;
        const nodeApi = await import('@graphistry/node-api');
        const client = instantiate(nodeApi, 'Client');
        const clientPKey = instantiate(nodeApi, 'ClientPKey');
        assert.equal(client.agent, '@graphistry/node-api');
        assert.equal(clientPKey.agent, '@graphistry/node-api');
        assert.equal(warnings.length, 0, 'node-api constructors are silent');
        assert.equal(Object.hasOwn(globalThis, 'window'), false, 'node-api does not install browser state');
        break;
    }
    default:
        throw new Error('unknown scenario: ' + scenario);
}
assert.equal(networkCalls, 0, 'constructor smoke made no network calls');
process.stdout.write(JSON.stringify({ scenario, entryOrder: process.argv[3], firstConstructor: process.argv[4], warningCount: warnings.length, networkCalls }) + '\n');
