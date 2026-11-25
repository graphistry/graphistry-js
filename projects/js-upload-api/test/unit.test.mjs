// Unit tests for @graphistry/js-upload-api with a mocked fetch, run against the built package:
//   npm run build && npm run test:unit
// Plain Node and assert (no test framework), so it runs on the Node version of the CI image.
import assert from 'assert';
import { Client, ClientPKey, Dataset, EdgeFile, NodeFile } from '../dist/index.js';

const PASSWORD = 'password-SECRET-1';
const PKEY_SECRET = 'pkey-SECRET-2';
const TOKEN = 'jwt-SECRET-3';
const ROW_VALUE = 'row-SECRET-4';

const tests = [];
const test = (name, fn) => tests.push({ name, fn });

// fetch double: answers the upload API routes and records each request
function mockFetch(overrides = {}) {
    const requests = [];
    const routes = {
        'api/v2/auth/token/generate': () => [200, { token: TOKEN }],
        'api/v2/auth/pkey/jwt/': () => [200, { token: TOKEN }],
        'api/v2/files/': () => [200, { file_id: `file-${requests.length}` }],
        'api/v2/upload/files/': () => [200, { is_uploaded: true, is_valid: true }],
        'api/v2/upload/datasets/': () => [200, { data: { dataset_id: 'dataset-1' } }],
        ...overrides
    };
    const fetch = async (url, init = {}) => {
        const path = url.replace(/^https?:\/\/[^/]+\//, '');
        requests.push({ path, init });
        const route = Object.keys(routes).sort((a, b) => b.length - a.length).find((prefix) => path.startsWith(prefix));
        assert.ok(route, `unexpected request ${path}`);
        const [status, body] = routes[route](path, init, requests);
        return { status, ok: status >= 200 && status < 300, json: async () => body };
    };
    return { fetch, requests };
}

// Records every console call made while fn runs, as one string per call.
async function captureConsole(fn) {
    const calls = [];
    const levels = ['log', 'debug', 'trace', 'info', 'warn', 'error'];
    const saved = levels.map((level) => console[level]);
    const describe = (arg) => {
        try { return typeof arg === 'string' ? arg : JSON.stringify(arg); } catch (e) { return String(arg); }
    };
    levels.forEach((level) => { console[level] = (...args) => calls.push(args.map(describe).join(' ')); });
    try {
        await fn();
    } finally {
        levels.forEach((level, i) => { console[level] = saved[i]; });
    }
    return calls;
}

const assertNoSecretsLogged = (calls) => {
    for (const secret of [PASSWORD, PKEY_SECRET, TOKEN, ROW_VALUE]) {
        const leaked = calls.filter((line) => line.includes(secret));
        assert.deepStrictEqual(leaked, [], `console output contains ${secret}`);
    }
};

const uploadDataset = async (client) => {
    const edges = new EdgeFile({ s: ['a'], d: ['b'], v: [ROW_VALUE] });
    const nodes = new NodeFile({ n: ['a', 'b'], v: [ROW_VALUE, ROW_VALUE] });
    const dataset = new Dataset({ node_encodings: { bindings: { node: 'n' } }, edge_encodings: { bindings: { source: 's', destination: 'd' } } }, edges, nodes);
    await dataset.upload(client);
    return dataset;
};

test('a password login and a dataset upload log no password, token or row data', async () => {
    const { fetch } = mockFetch();
    const calls = await captureConsole(async () => {
        const client = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, fetch);
        const dataset = await uploadDataset(client);
        assert.strictEqual(dataset.datasetID, 'dataset-1');
    });
    assertNoSecretsLogged(calls);
});

test('a personal key login and a dataset upload log no secret, token or row data', async () => {
    const { fetch } = mockFetch();
    const calls = await captureConsole(async () => {
        const client = new ClientPKey('pkey-id', PKEY_SECRET, '', 'https', 'graphistry.test', undefined, fetch);
        const dataset = await uploadDataset(client);
        assert.strictEqual(dataset.datasetID, 'dataset-1');
    });
    assertNoSecretsLogged(calls);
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
