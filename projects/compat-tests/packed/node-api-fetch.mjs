import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const kind = process.argv[2];
const api = kind === 'cjs' ? createRequire(import.meta.url)('@graphistry/node-api') : await import('@graphistry/node-api');
const originalFetch = globalThis.fetch;
const requests = [];
globalThis.fetch = async (url, init) => {
    requests.push({ url, init });
    return new Response(JSON.stringify({ accepted: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
};
try {
    const client = new api.Client('', '');
    client.setToken('provided-token');
    assert.deepEqual(await client.post('api/v2/files/', { payload: true }), { accepted: true });
    assert.equal(requests.length, 1);
    assert.equal(requests[0].url, 'https://hub.graphistry.com/api/v2/files/');
    assert.ok(requests[0].init.signal instanceof AbortSignal);
    console.log(`node-api global fetch PASS (${kind})`);
} finally {
    globalThis.fetch = originalFetch;
}
