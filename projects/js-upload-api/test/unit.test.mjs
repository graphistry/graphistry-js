// Unit tests for @graphistry/js-upload-api with a mocked fetch, run against the built package:
//   npm run build && npm run test:unit
// Plain Node and assert (no test framework), so it runs on the Node version of the CI image.
import assert from 'assert';
import { getEventListeners } from 'node:events';
import { Client, ClientPKey, Dataset, EdgeFile, NodeFile, GraphistryAbortError, GraphistryAuthError, GraphistryHttpError, GraphistryNetworkError, GraphistryResponseError,
    GraphistryTimeoutError, Privacy } from '../dist/index.js';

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

const tick = () => new Promise((resolve) => setTimeout(resolve, 20));
const waitFor = async (predicate, label, timeoutMs = 1000) => {
    const started = Date.now();
    while (!predicate()) {
        if (Date.now() - started > timeoutMs) throw new Error(`timed out waiting for ${label}`);
        await tick();
    }
};

test('the shared client uses the global web fetch when no implementation is injected', async () => {
    const originalFetch = globalThis.fetch;
    const requests = [];
    globalThis.fetch = async (url, init) => {
        requests.push({ url, init });
        return { status: 200, ok: true, url, json: async () => ({ accepted: true }) };
    };
    try {
        const client = new Client('', '', '', 'https', 'graphistry.test');
        client.setToken('provided-token');
        assert.deepStrictEqual(await client.post('api/v2/files/', {}), { accepted: true });
        assert.strictEqual(requests.length, 1);
        assert.ok(requests[0].init.signal instanceof AbortSignal);
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test('HTTP errors are typed and retain status and parsed response data', async () => {
    const { fetch } = mockFetch({ 'api/v2/files/': () => [403, { detail: 'forbidden' }] });
    const client = new Client('', '', '', 'https', 'graphistry.test', undefined, fetch);
    client.setToken('provided-token');
    await assert.rejects(client.post('api/v2/files/', {}), (error) => {
        assert.ok(error instanceof GraphistryHttpError);
        assert.strictEqual(error.name, 'GraphistryHttpError');
        assert.strictEqual(error.kind, 'http');
        assert.strictEqual(error.status, 403);
        assert.deepStrictEqual(error.response, { detail: 'forbidden' });
        assert.match(error.url, /api\/v2\/files\/$/);
        return true;
    });
});

test('network failures are wrapped in a typed Graphistry error', async () => {
    const client = new Client('', '', '', 'https', 'graphistry.test', undefined, async () => { throw new Error('offline'); });
    client.setToken('provided-token');
    await assert.rejects(client.post('api/v2/files/', {}), (error) => {
        assert.ok(error instanceof GraphistryNetworkError);
        assert.strictEqual(error.kind, 'network');
        return true;
    });
});

test('a request timeout aborts the injected fetch and rejects with a typed timeout', async () => {
    const hangingFetch = (_url, init) => new Promise((_resolve, reject) => {
        init.signal.addEventListener('abort', () => reject(new Error('fetch aborted')), { once: true });
    });
    const client = new Client('', '', '', 'https', 'graphistry.test', undefined, hangingFetch);
    client.setToken('provided-token');
    await assert.rejects(client.post('api/v2/files/', {}, undefined, { timeoutMs: 15 }), (error) => {
        assert.ok(error instanceof GraphistryTimeoutError);
        assert.strictEqual(error.kind, 'timeout');
        assert.strictEqual(error.timeoutMs, 15);
        return true;
    });
});

test('a caller AbortSignal cancels the request with a typed abort error', async () => {
    const controller = new AbortController();
    const hangingFetch = (_url, init) => new Promise((_resolve, reject) => {
        init.signal.addEventListener('abort', () => reject(new Error('fetch aborted')), { once: true });
    });
    const client = new Client('', '', '', 'https', 'graphistry.test', undefined, hangingFetch);
    client.setToken('provided-token');
    const request = client.post('api/v2/files/', {}, undefined, { signal: controller.signal, timeoutMs: 100 });
    setTimeout(() => controller.abort(), 15);
    await assert.rejects(request, (error) => {
        assert.ok(error instanceof GraphistryAbortError);
        assert.strictEqual(error.name, 'GraphistryAbortError');
        assert.strictEqual(error.kind, 'abort');
        return true;
    });
});

const authRequests = (requests) => requests.filter(({ path }) => path.startsWith('api/v2/auth/'));
const htmlPage = () => [502, undefined];
const htmlFetchBody = (mock) => async (url, init) => {
    const response = await mock(url, init);
    // a proxy error page: the body is not JSON
    return response.status === 502 ? { ...response, json: async () => { throw new SyntaxError('Unexpected token <'); } } : response;
};

test('a failed first login is not an unhandled rejection and the next request logs in again', async () => {
    let logins = 0;
    const { fetch, requests } = mockFetch({
        'api/v2/auth/token/generate': () => (++logins === 1 ? htmlPage() : [200, { token: TOKEN }])
    });
    const unhandled = [];
    const onUnhandled = (reason) => unhandled.push(reason);
    process.on('unhandledRejection', onUnhandled);
    try {
        const client = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, htmlFetchBody(fetch));
        await tick();
        assert.deepStrictEqual(unhandled, [], 'the constructor login failure escaped as an unhandled rejection');
        const dataset = await uploadDataset(client);
        assert.strictEqual(dataset.datasetID, 'dataset-1');
        assert.strictEqual(authRequests(requests).length, 2, 'the failed login was cached instead of retried');
    } finally {
        process.removeListener('unhandledRejection', onUnhandled);
    }
});

test('an expired token is refreshed once with the stored credentials and the request retried', async () => {
    let logins = 0;
    const { fetch, requests } = mockFetch({
        'api/v2/auth/token/generate': () => [200, { token: `${TOKEN}-${++logins}` }],
        'api/v2/files/': (path, init) => (init.headers.Authorization === `Bearer ${TOKEN}-1`
            ? [401, { detail: 'token expired' }] : [200, { file_id: 'file-x' }])
    });
    const client = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, fetch);
    const dataset = await uploadDataset(client);
    assert.strictEqual(dataset.datasetID, 'dataset-1');
    assert.strictEqual(authRequests(requests).length, 2);
});

test('a delayed stale 401 does not clear a refreshed token with shared headers', async () => {
    let logins = 0;
    let fileRequests = 0;
    let client;
    const sentTokens = [];
    const fetch = async (url, init = {}) => {
        const path = url.replace(/^https?:\/\/[^/]+\//, '');
        if (path.startsWith('api/v2/auth/token/generate')) {
            const token = `${TOKEN}-${++logins}`;
            return { status: 200, json: async () => ({ token }) };
        }
        assert.ok(path.startsWith('api/v2/files/'), `unexpected request ${path}`);
        const sentAuthorization = init.headers.Authorization;
        sentTokens.push(sentAuthorization);
        fileRequests++;
        if (sentAuthorization === `Bearer ${TOKEN}-1` && fileRequests <= 2) {
            if (fileRequests === 2) {
                const deadline = Date.now() + 2000;
                while (client._token !== `${TOKEN}-2`) {
                    if (Date.now() > deadline) throw new Error('timed out waiting for the first token refresh');
                    await tick();
                }
            }
            return { status: 401, json: async () => ({ detail: 'token expired' }) };
        }
        return { status: 200, json: async () => ({ file_id: `file-${fileRequests}` }) };
    };
    client = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, fetch);
    const sharedHeaders = { 'X-Request-Group': 'shared' };

    await Promise.all([
        client.post('api/v2/files/', {}, sharedHeaders),
        client.post('api/v2/files/', {}, sharedHeaders)
    ]);

    assert.equal(logins, 2, 'a delayed stale 401 triggered a redundant login');
    assert.equal(fileRequests, 4, 'each request should retry exactly once');
    assert.deepEqual(sentTokens.slice(0, 2), [`Bearer ${TOKEN}-1`, `Bearer ${TOKEN}-1`]);
    assert.deepEqual(sentTokens.slice(2), [`Bearer ${TOKEN}-2`, `Bearer ${TOKEN}-2`]);
});

for (const [name, ClientType, credential, tokenPath] of [
    ['password', Client, PASSWORD, 'api/v2/auth/token/generate'],
    ['personal key', ClientPKey, PKEY_SECRET, 'api/v2/auth/pkey/jwt/']
]) {
    test(`concurrent expired-token requests share one ${name} refresh`, async () => {
        let logins = 0;
        let expiredRequests = 0;
        const { fetch, requests } = mockFetch({
            [tokenPath]: () => [200, { token: `${TOKEN}-${++logins}` }],
            'api/v2/files/': (path, init) => {
                if (init.headers.Authorization === `Bearer ${TOKEN}-1` && expiredRequests < 2) {
                    expiredRequests++;
                    return [401, { detail: 'token expired' }];
                }
                return [200, { file_id: `file-${requests.length}` }];
            }
        });
        const client = new ClientType(name === 'password' ? 'user' : 'pkey-id', credential, '', 'https', 'graphistry.test', undefined, fetch);
        await Promise.all([
            new EdgeFile({ s: ['a'], d: ['b'] }).upload(client),
            new EdgeFile({ s: ['c'], d: ['d'] }).upload(client)
        ]);
        assert.strictEqual(authRequests(requests).length, 2, 'both stale requests initiated a refresh');
        assert.strictEqual(expiredRequests, 2);
        assert.strictEqual(requests.filter(({ path }) => path.startsWith('api/v2/files/')).length, 4,
            'each request was retried exactly once');
    });
}

test('a non-JSON response is reported with its HTTP status', async () => {
    const { fetch } = mockFetch({ 'api/v2/files/': htmlPage });
    const client = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, htmlFetchBody(fetch));
    await assert.rejects(uploadDataset(client), /non-JSON response from api\/v2\/files\/ \(HTTP 502\)/);
});

test('a rejected login is an Error with a readable message', async () => {
    const { fetch } = mockFetch({ 'api/v2/auth/token/generate': () => [400, { non_field_errors: ['bad credentials'] }] });
    const client = new Client('user', 'wrong', '', 'https', 'graphistry.test', undefined, fetch);
    await assert.rejects(uploadDataset(client), (e) => {
        assert.ok(e instanceof GraphistryAuthError);
        assert.strictEqual(e.kind, 'auth');
        assert.strictEqual(e.status, 400);
        assert.strictEqual(e.message, 'Auth token failure');
        assert.deepStrictEqual(e.response, { non_field_errors: ['bad credentials'] });
        return true;
    });
});

test('a dataset upload fails when a file does not validate', async () => {
    const { fetch, requests } = mockFetch({ 'api/v2/upload/files/': () => [200, { is_uploaded: true, is_valid: false }] });
    const client = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, fetch);
    await assert.rejects(uploadDataset(client), /File upload failed/);
    assert.ok(!requests.some(({ path }) => path.startsWith('api/v2/upload/datasets/')), 'a dataset was created from invalid files');
});

test('a file given by id is not uploaded again', async () => {
    const { fetch, requests } = mockFetch();
    const client = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, fetch);
    const dataset = new Dataset({}, new EdgeFile('existing-file-id'));
    await dataset.upload(client);
    assert.strictEqual(dataset.datasetID, 'dataset-1');
    assert.ok(!requests.some(({ path }) => path.startsWith('api/v2/upload/files/')));
});

test('binary file data is sent as bytes, whatever its binary type', async () => {
    const { fetch, requests } = mockFetch();
    const client = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, fetch);
    const bytes = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
    const samples = {
        ArrayBuffer: bytes.buffer.slice(0),
        DataView: new DataView(bytes.buffer.slice(0)),
        Int32Array: new Int32Array(bytes.buffer.slice(0))
    };
    for (const [kind, data] of Object.entries(samples)) {
        await new EdgeFile(data, 'arrow').upload(client);
        const { body } = requests.filter(({ path }) => path.startsWith('api/v2/upload/files/')).pop().init;
        assert.notStrictEqual(typeof body, 'string', `${kind} was sent as ${JSON.stringify(body)}`);
        assert.strictEqual(body.byteLength, 8, kind);
        assert.strictEqual(data.agent_name, undefined, `${kind} got metadata written onto it`);
    }
});

test('typed-array views with a non-zero offset upload only their view bytes', async () => {
    const { fetch, requests } = mockFetch();
    const client = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, fetch);
    const backing = new Uint8Array([90, 91, 1, 2, 3, 4, 92, 93]);
    const samples = [
        ['Uint8Array', backing.subarray(2, 6)],
        ['DataView', new DataView(backing.buffer, 2, 4)]
    ];
    for (const [kind, data] of samples) {
        await new EdgeFile(data, 'arrow').upload(client);
        const { body } = requests.filter(({ path }) => path.startsWith('api/v2/upload/files/')).pop().init;
        assert.strictEqual(body.byteLength, 4, kind);
        assert.deepStrictEqual(Array.from(new Uint8Array(body.buffer, body.byteOffset, body.byteLength)), [1, 2, 3, 4], kind);
    }
});

test('File.upload fails when the server did not store the data', async () => {
    const { fetch } = mockFetch({ 'api/v2/upload/files/': () => [200, { is_uploaded: false, is_valid: true }] });
    const client = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, fetch);
    await assert.rejects(new EdgeFile({ s: ['a'], d: ['b'] }).upload(client), /upload response/);
});

test('File.upload on a file given by id resolves without uploading', async () => {
    const { fetch, requests } = mockFetch();
    const client = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, fetch);
    const file = await new EdgeFile('existing-file-id').upload(client);
    assert.strictEqual(file.fileID, 'existing-file-id');
    assert.ok(!requests.some(({ path }) => path.startsWith('api/v2/files/') || path.startsWith('api/v2/upload/files/')));
});

test('invalid file IDs reject before upload and preserve retry', async () => {
    const invalidIDs = [1, {}, '', undefined, null];
    for (const fileID of invalidIDs) {
        let returnValidID = false;
        let createCalls = 0;
        let uploadCalls = 0;
        const fetch = async (url, init = {}) => {
            const path = url.replace(/^https?:\/\/[^/]+\//, '');
            if (path.startsWith('api/v2/auth/')) {
                return { ok: true, status: 200, json: async () => ({ token: TOKEN }) };
            }
            if (path.startsWith('api/v2/files/')) {
                createCalls++;
                return { ok: true, status: 200, json: async () => ({ file_id: returnValidID ? 'file-recovered' : fileID }) };
            }
            assert.strictEqual(path, 'api/v2/upload/files/file-recovered');
            assert.strictEqual(init.headers.Authorization, `Bearer ${TOKEN}`);
            uploadCalls++;
            return { ok: true, status: 200, json: async () => ({ is_uploaded: true, is_valid: true }) };
        };
        const client = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, fetch);
        client.setToken(TOKEN);
        const file = new EdgeFile({ s: ['a'], d: ['b'] });
        await assert.rejects(file.upload(client), (error) => {
            assert.ok(error instanceof Error);
            assert.match(error.message, /Invalid file_id response/);
            return true;
        });
        assert.deepStrictEqual(file.fileCreateResponse, { file_id: fileID });
        assert.strictEqual(file.fileID, undefined);
        assert.strictEqual(file.fileCreated, false);
        assert.strictEqual(createCalls, 1);
        assert.strictEqual(uploadCalls, 0);
        returnValidID = true;
        await file.upload(client);
        assert.strictEqual(file.fileID, 'file-recovered');
        assert.strictEqual(createCalls, 2);
        assert.strictEqual(uploadCalls, 1);
    }
});

test('invalid dataset IDs reject and preserve retry', async () => {
    const invalidIDs = [1, {}, '', undefined, null];
    for (const datasetID of invalidIDs) {
        let returnValidID = false;
        let createCalls = 0;
        const fetch = async (url) => {
            const path = url.replace(/^https?:\/\/[^/]+\//, '');
            if (path.startsWith('api/v2/auth/')) {
                return { ok: true, status: 200, json: async () => ({ token: TOKEN }) };
            }
            assert.strictEqual(path, 'api/v2/upload/datasets/');
            createCalls++;
            return { ok: true, status: 200, json: async () => ({ data: { dataset_id: returnValidID ? 'dataset-recovered' : datasetID } }) };
        };
        const client = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, fetch);
        client.setToken(TOKEN);
        const dataset = new Dataset({}, new EdgeFile('existing-file-id'));
        await assert.rejects(dataset.upload(client), /Invalid dataset_id response/);
        assert.deepStrictEqual(dataset.getCreateDatasetResponse(), { data: { dataset_id: datasetID } });
        assert.strictEqual(dataset.datasetID, undefined);
        assert.strictEqual(createCalls, 1);
        returnValidID = true;
        await dataset.upload(client);
        assert.strictEqual(dataset.datasetID, 'dataset-recovered');
        assert.strictEqual(createCalls, 2);
    }
});

test('datasetURL encodes the URL options', async () => {
    const { fetch } = mockFetch();
    const client = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, fetch);
    const dataset = new Dataset({}, new EdgeFile('existing-file-id'), [], { bg: '#fff', title: 'a&b c', play: 0 });
    await dataset.upload(client);
    const url = new URL(dataset.datasetURL);
    assert.strictEqual(url.searchParams.get('dataset'), 'dataset-1');
    assert.strictEqual(url.searchParams.get('bg'), '#fff');
    assert.strictEqual(url.searchParams.get('title'), 'a&b c');
    assert.strictEqual(url.searchParams.get('play'), '0');
    assert.strictEqual(url.hash, '');
});

test('checkStale is false for the same settings and true when one changes', async () => {
    const { fetch } = mockFetch();
    const client = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, fetch);
    assert.strictEqual(client.checkStale('user', PASSWORD, 'https', 'graphistry.test'), false);
    assert.strictEqual(client.checkStale('user', PASSWORD, 'https', 'graphistry.test', 'https://graphistry.test'), false);
    assert.strictEqual(client.checkStale('user', 'other', 'https', 'graphistry.test'), true);
    assert.strictEqual(client.checkStale('user', PASSWORD, 'https', 'graphistry.test', 'https://public.example'), true);
    const pkey = new ClientPKey('pkey-id', PKEY_SECRET, '', 'https', 'graphistry.test', undefined, fetch);
    assert.strictEqual(pkey.checkStale('pkey-id', PKEY_SECRET, 'https', 'graphistry.test'), false);
});


test('the fetch implementation is called without a client receiver', async () => {
    const fetch = async function(url, init) {
        assert.ok(this === undefined || this === globalThis, 'fetch must not receive the client as this');
        return { status: 200, ok: true, url, json: async () => ({ accepted: true }) };
    };
    const client = new Client('', '', '', 'https', 'graphistry.test', undefined, fetch);
    client.setToken('provided-token');
    assert.deepStrictEqual(await client.post('api/v2/files/', {}), { accepted: true });
});

test('constructor request options time out automatic authentication requests', async () => {
    const requests = [];
    const fetch = async (url, init = {}) => {
        requests.push({ url, init });
        return new Promise((_resolve, reject) => {
            init.signal.addEventListener('abort', () => reject(new Error('fetch aborted')), { once: true });
        });
    };
    const client = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined,
        fetch, undefined, undefined, { timeoutMs: 10 });
    await assert.rejects(client.startLogin(), (error) => {
        assert.ok(error instanceof GraphistryTimeoutError);
        assert.strictEqual(error.timeoutMs, 10);
        return true;
    });
    assert.strictEqual(requests.length, 1, 'constructor should start one authentication request');
    assert.strictEqual(requests[0].init.signal.aborted, true, 'constructor timeout should abort fetch');
});

test('file and dataset response getters retain typed HTTP error bodies', async () => {
    {
        const { fetch } = mockFetch({ 'api/v2/files/': () => [400, { detail: 'file create rejected' }] });
        const client = new Client('', '', '', 'https', 'graphistry.test', undefined, fetch);
        client.setToken('provided-token');
        const file = new EdgeFile({ s: ['a'], d: ['b'] });
        await assert.rejects(file.createFile(client), GraphistryHttpError);
        assert.deepStrictEqual(file.fileCreateResponse, { detail: 'file create rejected' });
    }
    {
        const { fetch } = mockFetch({ 'api/v2/upload/files/': () => [400, { detail: 'file upload rejected' }] });
        const client = new Client('', '', '', 'https', 'graphistry.test', undefined, fetch);
        client.setToken('provided-token');
        const file = new EdgeFile({ s: ['a'], d: ['b'] });
        await file.createFile(client);
        await assert.rejects(file.uploadData(client), GraphistryHttpError);
        assert.deepStrictEqual(file.fileUploadResponse, { detail: 'file upload rejected' });
    }
    {
        const { fetch } = mockFetch({ 'api/v2/upload/datasets/': () => [400, { detail: 'dataset rejected' }] });
        const client = new Client('', '', '', 'https', 'graphistry.test', undefined, fetch);
        client.setToken('provided-token');
        const dataset = new Dataset({}, new EdgeFile('existing-file-id'));
        await assert.rejects(dataset.upload(client), GraphistryHttpError);
        assert.deepStrictEqual(dataset.getCreateDatasetResponse(), { detail: 'dataset rejected' });
    }
});

test('public password and personal-key fetchToken keep auth errors typed', async () => {
    const { fetch } = mockFetch({
        'api/v2/auth/token/generate': () => [401, { detail: 'bad password' }],
        'api/v2/auth/pkey/jwt/': () => [403, { detail: 'bad key' }]
    });
    const passwordClient = new Client('', '', '', 'https', 'graphistry.test', undefined, fetch);
    await assert.rejects(passwordClient.fetchToken('user', 'bad'), (error) => {
        assert.ok(error instanceof GraphistryAuthError);
        assert.strictEqual(error.name, 'GraphistryAuthError');
        assert.strictEqual(error.message, 'Auth token failure');
        assert.strictEqual(error.status, 401);
        return true;
    });
    const pkeyClient = new ClientPKey('', '', '', 'https', 'graphistry.test', undefined, fetch);
    await assert.rejects(pkeyClient.fetchToken('pkey-id', 'bad'), (error) => {
        assert.ok(error instanceof GraphistryAuthError);
        assert.strictEqual(error.message, 'Auth token failure');
        assert.strictEqual(error.status, 403);
        return true;
    });
});

test('privacy upload preserves its established message on an HTTP error', async () => {
    const { fetch } = mockFetch({ 'api/v2/share/link/': () => [400, { message: 'permission denied' }] });
    const client = new Client('', '', '', 'https', 'graphistry.test', undefined, fetch);
    client.setToken('provided-token');
    const calls = await captureConsole(async () => {
        await assert.rejects(new Privacy('dataset-1').upload(client), (error) => {
            assert.strictEqual(error.message, 'Privacy upload failed');
            assert.ok(error.cause instanceof GraphistryHttpError);
            assert.deepStrictEqual(error.cause.response, { message: 'permission denied' });
            return true;
        });
    });
    assert.deepStrictEqual(calls, ['Privacy.upload error: permission denied']);
});

test('pre-aborted AbortSignal short-circuits post() without calling fetchImpl or startLogin', async () => {
    let calls = 0;
    const client = new Client('', '', '', 'https', 'hub.example', 'https://hub.example', async () => {
        calls += 1;
        return { ok: true, status: 200, json: async () => ({ token: 'tok' }) };
    });
    const controller = new AbortController();
    controller.abort(new Error('caller-cancelled'));
    await assert.rejects(
        () => client.post('api/v2/upload/files/', { a: 1 }, undefined, { signal: controller.signal, timeoutMs: 50 }),
        (err) => err instanceof GraphistryAbortError && err.kind === 'abort' && err.cause instanceof Error && err.cause.message === 'caller-cancelled'
    );
    assert.equal(calls, 0);
});

test('invalid timeoutMs throws RangeError before calling fetchImpl or startLogin', async () => {
    let calls = 0;
    const client = new Client('', '', '', 'https', 'hub.example', 'https://hub.example', async () => {
        calls += 1;
        return { ok: true, status: 200, json: async () => ({ token: 'tok' }) };
    });
    for (const bad of [0, -10, Number.NaN, Number.POSITIVE_INFINITY]) {
        await assert.rejects(
            () => client.post('api/v2/upload/files/', { a: 1 }, undefined, { timeoutMs: bad }),
            RangeError
        );
    }
    assert.equal(calls, 0);
});

test('GraphistryResponseError preserves kind, status, and cause on non-JSON response', async () => {
    const client = new Client('', '', '', 'https', 'hub.example', 'https://hub.example', async () => ({
        ok: false,
        status: 502,
        json: async () => { throw new SyntaxError('Unexpected token <'); },
    }));
    client.setToken('tok');
    await assert.rejects(
        () => client.post('api/v2/upload/files/', {}),
        (err) => err instanceof GraphistryResponseError && err.kind === 'response' && err.status === 502 && err.cause instanceof SyntaxError
    );
});

test('Client and ClientPKey preserve the successful status on malformed auth responses', async () => {
    const secretPw = 'SUPER_SECRET_PW_999';
    const secretKey = 'SUPER_SECRET_PKEY_999';
    for (const body of [{}, null]) {
        const c1 = new Client('', '', '', 'https', 'hub.example', 'https://hub.example', async () => ({
            ok: true, status: 201, json: async () => body,
        }));
        await assert.rejects(
            () => c1.fetchToken('user', secretPw, '', 'https', 'hub.example'),
            (err) => {
                assert.ok(err instanceof GraphistryAuthError && err.kind === 'auth');
                assert.strictEqual(err.status, 201);
                const serialized = JSON.stringify({ message: err.message, url: err.url, response: err.response });
                assert.ok(!serialized.includes(secretPw));
                return true;
            }
        );
        const c2 = new ClientPKey('', '', '', 'https', 'hub.example', 'https://hub.example', async () => ({
            ok: true, status: 201, json: async () => body,
        }));
        await assert.rejects(
            () => c2.fetchToken('pkey-id', secretKey, '', 'https', 'hub.example'),
            (err) => {
                assert.ok(err instanceof GraphistryAuthError && err.kind === 'auth');
                assert.strictEqual(err.status, 201);
                const serialized = JSON.stringify({ message: err.message, url: err.url, response: err.response });
                assert.ok(!serialized.includes(secretKey));
                return true;
            }
        );
    }
});

test('Client and ClientPKey reject malformed constructor login and recover through post', async () => {
    const invalidTokens = [{ token: 'object' }, 1, true];
    for (const [name, ClientType, credential] of [
        ['password', Client, PASSWORD],
        ['personal key', ClientPKey, PKEY_SECRET]
    ]) {
        for (const badToken of invalidTokens) {
            let loginCalls = 0;
            let dataCalls = 0;
            let respondWithBadToken = true;
            const tokenPath = name === 'password'
                ? 'api/v2/auth/token/generate'
                : 'api/v2/auth/pkey/jwt/';
            const fetch = async (url, init = {}) => {
                const path = url.replace(/^https?:\/\/[^/]+\//, '');
                if (path.startsWith(tokenPath)) {
                    loginCalls++;
                    return {
                        ok: true,
                        status: 201,
                        json: async () => ({ token: respondWithBadToken ? badToken : TOKEN })
                    };
                }
                assert.strictEqual(path, 'api/v2/files/');
                assert.strictEqual(init.headers.Authorization, `Bearer ${TOKEN}`);
                dataCalls++;
                return { ok: true, status: 200, json: async () => ({ file_id: 'file-1' }) };
            };
            const client = new ClientType(
                name === 'password' ? 'user' : 'pkey-id',
                credential, '', 'https', 'graphistry.test', undefined, fetch
            );

            await assert.rejects(
                () => client.post('api/v2/files/', {}),
                (error) => {
                    assert.ok(error instanceof GraphistryAuthError);
                    assert.strictEqual(error.name, 'GraphistryAuthError');
                    assert.strictEqual(error.message, 'Auth token failure');
                    assert.strictEqual(error.status, 201);
                    return true;
                }
            );
            assert.strictEqual(loginCalls, 1, `${name} malformed login was shared`);
            assert.strictEqual(dataCalls, 0, `${name} sent data with a malformed token`);

            respondWithBadToken = false;
            assert.deepStrictEqual(await client.post('api/v2/files/', {}), { file_id: 'file-1' });
            assert.strictEqual(loginCalls, 2, `${name} did not cache the malformed login`);
            assert.strictEqual(dataCalls, 1, `${name} did not retry data after a valid login`);
        }
    }
});

test('Client and ClientPKey fetchToken rejects truthy non-string tokens', async () => {
    const invalidTokens = [{ token: 'object' }, 1, true];
    for (const [name, ClientType, credential] of [
        ['password', Client, PASSWORD],
        ['personal key', ClientPKey, PKEY_SECRET]
    ]) {
        for (const badToken of invalidTokens) {
            const fetch = async () => ({
                ok: true,
                status: 201,
                json: async () => ({ token: badToken })
            });
            const client = new ClientType('', '', '', 'https', 'graphistry.test', undefined, fetch);
            const userId = name === 'password' ? 'user' : 'pkey-id';
            await assert.rejects(
                () => client.fetchToken(userId, credential, '', 'https', 'graphistry.test'),
                (error) => {
                    assert.ok(error instanceof GraphistryAuthError);
                    assert.strictEqual(error.name, 'GraphistryAuthError');
                    assert.strictEqual(error.message, 'Auth token failure');
                    assert.strictEqual(error.status, 201);
                    return true;
                }
            );
        }
    }
});

test('a caller abort during constructor login leaves the shared login intact', async () => {
    const reason = new Error('constructor-login-cancelled');
    for (const [ClientType, credential] of [[Client, PASSWORD], [ClientPKey, PKEY_SECRET]]) {
        let loginCalls = 0;
        let dataCalls = 0;
        let releaseLogin;
        const loginGate = new Promise((resolve) => { releaseLogin = resolve; });
        const fetch = async (url, init = {}) => {
            const path = url.replace(/^https?:\/\/[^/]+\//, '');
            if (path.startsWith('api/v2/auth/')) {
                loginCalls++;
                return loginGate.then(() => ({
                    ok: true, status: 200, json: async () => ({ token: TOKEN })
                }));
            }
            assert.strictEqual(path, 'api/v2/files/');
            assert.strictEqual(init.headers.Authorization, `Bearer ${TOKEN}`);
            dataCalls++;
            return { ok: true, status: 200, json: async () => ({ file_id: 'file-1' }) };
        };
        const client = new ClientType(
            ClientType === Client ? 'user' : 'pkey-id',
            credential, '', 'https', 'graphistry.test', undefined, fetch
        );
        const controller = new AbortController();
        const cancelled = client.post('api/v2/files/', {}, undefined, { signal: controller.signal });
        const survivor = client.post('api/v2/files/', {});
        await waitFor(() => loginCalls === 1, 'constructor login');
        assert.strictEqual(getEventListeners(controller.signal, 'abort').length, 1);
        controller.abort(reason);
        await assert.rejects(() => cancelled, (error) => {
            assert.ok(error instanceof GraphistryAbortError && error.kind === 'abort');
            assert.strictEqual(error.cause, reason);
            return true;
        });
        releaseLogin();
        assert.deepStrictEqual(await survivor, { file_id: 'file-1' });
        assert.strictEqual(loginCalls, 1);
        assert.strictEqual(dataCalls, 1);
        assert.strictEqual(getEventListeners(controller.signal, 'abort').length, 0);
    }
});

test('a caller abort during a 401 refresh leaves ordinary recovery intact', async () => {
    const reason = new Error('refresh-cancelled');
    let loginCalls = 0;
    let dataCalls = 0;
    let releaseLogin;
    const loginGate = new Promise((resolve) => { releaseLogin = resolve; });
    let refreshPhase = false;
    const fetch = async (url, init = {}) => {
        const path = url.replace(/^https?:\/\/[^/]+\//, '');
        if (path.startsWith('api/v2/auth/token/generate')) {
            loginCalls++;
            if (!refreshPhase) {
                return { ok: true, status: 200, json: async () => ({ token: TOKEN }) };
            }
            return loginGate.then(() => ({
                ok: true, status: 200, json: async () => ({ token: TOKEN })
            }));
        }
        assert.strictEqual(path, 'api/v2/files/');
        dataCalls++;
        if (init.headers.Authorization === 'Bearer expired-token') {
            return { ok: false, status: 401, json: async () => ({ detail: 'token expired' }) };
        }
        assert.strictEqual(init.headers.Authorization, `Bearer ${TOKEN}`);
        return { ok: true, status: 200, json: async () => ({ file_id: 'file-1' }) };
    };
    const client = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, fetch);
    await client.post('api/v2/files/', {});
    refreshPhase = true;
    client.setToken('expired-token');
    const controller = new AbortController();
    const cancelled = client.post('api/v2/files/', {}, undefined, { signal: controller.signal });
    await waitFor(() => loginCalls >= 2, '401 refresh');
    assert.strictEqual(getEventListeners(controller.signal, 'abort').length, 1);
    controller.abort(reason);
    assert.strictEqual(dataCalls, 2);
    await assert.rejects(() => cancelled, (error) => {
        assert.ok(error instanceof GraphistryAbortError && error.kind === 'abort');
        assert.strictEqual(error.cause, reason);
        return true;
    });
    releaseLogin();
    assert.deepStrictEqual(await client.post('api/v2/files/', {}), { file_id: 'file-1' });
    assert.strictEqual(loginCalls, 2);
    assert.strictEqual(dataCalls, 3);
    assert.strictEqual(getEventListeners(controller.signal, 'abort').length, 0);
});

test('a caller abort during active data fetch leaves other callers intact', async () => {
    const reason = new Error('data-cancelled');
    let loginCalls = 0;
    let dataCalls = 0;
    const dataSignals = [];
    let releaseData;
    const dataGate = new Promise((resolve) => { releaseData = resolve; });
    const fetch = async (url, init = {}) => {
        const path = url.replace(/^https?:\/\/[^/]+\//, '');
        if (path.startsWith('api/v2/auth/')) {
            loginCalls++;
            return { ok: true, status: 200, json: async () => ({ token: TOKEN }) };
        }
        assert.strictEqual(path, 'api/v2/files/');
        assert.strictEqual(init.headers.Authorization, `Bearer ${TOKEN}`);
        dataCalls++;
        dataSignals.push({ caller: init.headers['X-Caller'], signal: init.signal });
        return dataGate.then(() => ({
            ok: true, status: 200, json: async () => ({ file_id: 'file-1' })
        }));
    };
    const client = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, fetch);
    const controller = new AbortController();
    const cancelled = client.post('api/v2/files/', {}, { 'X-Caller': 'cancelled' }, { signal: controller.signal });
    const survivor = client.post('api/v2/files/', {}, { 'X-Caller': 'survivor' });
    await waitFor(() => dataCalls === 2, 'active data requests');
    assert.strictEqual(getEventListeners(controller.signal, 'abort').length, 1);
    controller.abort(reason);
    await assert.rejects(() => cancelled, (error) => {
        assert.ok(error instanceof GraphistryAbortError && error.kind === 'abort');
        assert.strictEqual(error.cause, reason);
        return true;
    });
    releaseData();
    assert.deepStrictEqual(await survivor, { file_id: 'file-1' });
    assert.strictEqual(loginCalls, 1);
    assert.strictEqual(dataCalls, 2);
    assert.strictEqual(dataSignals.find(({ caller }) => caller === 'cancelled').signal.aborted, true);
    assert.strictEqual(dataSignals.find(({ caller }) => caller === 'survivor').signal.aborted, false);
    assert.strictEqual(getEventListeners(controller.signal, 'abort').length, 0);
});

test('caller signal listeners clean up after success, HTTP, network, and cancel', async () => {
    const { fetch } = mockFetch({ 'api/v2/files/': () => [403, { detail: 'forbidden' }] });
    const client = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, fetch);
    client.setToken(TOKEN);
    const networkClient = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, async () => {
        throw new Error('offline');
    });
    networkClient.setToken(TOKEN);
    const cancelController = new AbortController();
    const cancelFetch = async (_url, init) => new Promise((_resolve, reject) => {
        init.signal.addEventListener('abort', () => reject(new Error('fetch aborted')), { once: true });
    });
    const cancelClient = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, cancelFetch);
    cancelClient.setToken(TOKEN);
    const successSignal = new AbortController();
    const httpSignal = new AbortController();
    const networkSignal = new AbortController();
    const cases = [
        ['success', successSignal.signal, client.post('api/v2/upload/files/', {}, undefined, { signal: successSignal.signal })],
        ['HTTP error', httpSignal.signal, client.post('api/v2/files/', {}, undefined, { signal: httpSignal.signal })],
        ['network error', networkSignal.signal, networkClient.post('api/v2/files/', {}, undefined, { signal: networkSignal.signal })],
        ['cancel', cancelController.signal, cancelClient.post('api/v2/files/', {}, undefined, { signal: cancelController.signal })]
    ];
    for (const [name, signal, request] of cases) {
        if (name === 'cancel') cancelController.abort(new Error('cleanup-cancelled'));
        await (name === 'success' ? assert.doesNotReject(request) : assert.rejects(request));
        assert.strictEqual(getEventListeners(signal, 'abort').length, 0);
    }
});

test('caller-owned headers are not mutated during deferred initial login', async () => {
    const reason = new Error('initial-header-cancelled');
    let loginCalls = 0;
    const sentHeaders = [];
    let releaseLogin;
    const loginGate = new Promise((resolve) => { releaseLogin = resolve; });
    const fetch = async (url, init = {}) => {
        const path = url.replace(/^https?:\/\/[^/]+\//, '');
        if (path.startsWith('api/v2/auth/')) {
            loginCalls++;
            return loginGate.then(() => ({ ok: true, status: 200, json: async () => ({ token: TOKEN }) }));
        }
        sentHeaders.push({ ...init.headers });
        return { ok: true, status: 200, json: async () => ({ file_id: 'file-1' }) };
    };
    const client = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, fetch);
    const callerHeaders = { 'X-Caller': 'initial' };
    const controller = new AbortController();
    const cancelled = client.post('api/v2/files/', {}, callerHeaders, { signal: controller.signal });
    const survivor = client.post('api/v2/files/', {}, callerHeaders);
    await waitFor(() => loginCalls === 1, 'initial login');
    controller.abort(reason);
    await assert.rejects(() => cancelled, (error) => {
        assert.ok(error instanceof GraphistryAbortError && error.cause === reason);
        return true;
    });
    assert.deepStrictEqual(callerHeaders, { 'X-Caller': 'initial' });
    releaseLogin();
    assert.deepStrictEqual(await survivor, { file_id: 'file-1' });
    assert.deepStrictEqual(callerHeaders, { 'X-Caller': 'initial' });
    assert.strictEqual(sentHeaders[0].Authorization, `Bearer ${TOKEN}`);
    assert.strictEqual(sentHeaders[0]['X-Caller'], 'initial');
});

test('caller-owned headers are not mutated during deferred 401 refresh', async () => {
    let loginCalls = 0;
    const sentHeaders = [];
    let releaseLogin;
    const loginGate = new Promise((resolve) => { releaseLogin = resolve; });
    let refreshPhase = false;
    const fetch = async (url, init = {}) => {
        const path = url.replace(/^https?:\/\/[^/]+\//, '');
        if (path.startsWith('api/v2/auth/token/generate')) {
            loginCalls++;
            if (!refreshPhase) return { ok: true, status: 200, json: async () => ({ token: TOKEN }) };
            return loginGate.then(() => ({ ok: true, status: 200, json: async () => ({ token: TOKEN }) }));
        }
        sentHeaders.push({ ...init.headers });
        if (init.headers.Authorization === 'Bearer expired-token') {
            return { ok: false, status: 401, json: async () => ({ detail: 'token expired' }) };
        }
        return { ok: true, status: 200, json: async () => ({ file_id: 'file-1' }) };
    };
    const client = new Client('user', PASSWORD, '', 'https', 'graphistry.test', undefined, fetch);
    await client.post('api/v2/files/', {});
    refreshPhase = true;
    client.setToken('expired-token');
    const callerHeaders = { 'X-Caller': 'refresh' };
    const controller = new AbortController();
    const cancelled = client.post('api/v2/files/', {}, callerHeaders, { signal: controller.signal });
    await waitFor(() => loginCalls === 2, '401 refresh');
    controller.abort(new Error('refresh-header-cancelled'));
    await assert.rejects(() => cancelled, GraphistryAbortError);
    assert.deepStrictEqual(callerHeaders, { 'X-Caller': 'refresh' });
    releaseLogin();
    assert.deepStrictEqual(await client.post('api/v2/files/', {}, callerHeaders), { file_id: 'file-1' });
    assert.deepStrictEqual(callerHeaders, { 'X-Caller': 'refresh' });
    assert.strictEqual(sentHeaders.at(-1).Authorization, `Bearer ${TOKEN}`);
    assert.strictEqual(sentHeaders.at(-1)['X-Caller'], 'refresh');
});

test('fetchToken preserves HTTP status on non-JSON 502 responses', async () => {
    for (const [ClientType, userId, credential] of [
        [Client, 'user', PASSWORD],
        [ClientPKey, 'pkey-id', PKEY_SECRET]
    ]) {
        const client = new ClientType('', '', '', 'https', 'hub.example', 'https://hub.example', async () => ({
            ok: false, status: 502, json: async () => { throw new SyntaxError('Unexpected token <'); }
        }));
        await assert.rejects(() => client.fetchToken(userId, credential, '', 'https', 'hub.example'), (error) => {
            assert.ok(error instanceof GraphistryResponseError && error.kind === 'response');
            assert.strictEqual(error.status, 502);
            assert.ok(error.cause instanceof SyntaxError);
            return true;
        });
    }
});

test('per-call requestOptions override constructor requestOptions timeoutMs', async () => {
    const client = new Client('', '', '', 'https', 'hub.example', 'https://hub.example', (_url, init) => new Promise((_resolve, reject) => {
        init.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
    }), '1.0.0', '@graphistry/js-upload-api', { timeoutMs: 5000 });
    client.setToken('tok');
    await assert.rejects(
        () => client.post('api/v2/upload/files/', {}, undefined, { timeoutMs: 20 }),
        (err) => err instanceof GraphistryTimeoutError && err.timeoutMs === 20
    );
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
