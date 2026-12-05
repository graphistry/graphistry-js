import assert from 'node:assert/strict';
import fc from 'fast-check';
import { Client, EdgeFile } from '../dist/index.js';

const token = (generation) => `property-token-${generation}`;
const response = (status, body) => ({
    status,
    ok: status >= 200 && status < 300,
    json: async () => body
});
const authPath = (path) => path.startsWith('api/v2/auth/');
const runs = Number(process.env.UPLOAD_FC_RUNS || 200);
const seed = Number(process.env.UPLOAD_FC_SEED || 0xa7f1);

await fc.assert(fc.asyncProperty(fc.integer({ min: 2, max: 8 }), async (requestCount) => {
    let loginCount = 0;
    let expiredCount = 0;
    const apiRequests = [];
    const fetch = async (url, init = {}) => {
        const path = url.replace(/^https?:\/\/[^/]+\//, '');
        if (authPath(path)) {
            loginCount += 1;
            return response(200, { token: token(loginCount) });
        }
        assert.equal(path, 'api/v2/files/');
        const authorization = init.headers.Authorization;
        apiRequests.push(authorization);
        if (authorization === `Bearer ${token(1)}` && expiredCount < requestCount) {
            expiredCount += 1;
            return response(401, { detail: 'expired' });
        }
        return response(200, { file_id: `file-${apiRequests.length}` });
    };
    const client = new Client('user', 'secret', '', 'https', 'graphistry.test', undefined, fetch);
    await Promise.all(Array.from({ length: requestCount }, (_, id) =>
        client.post('api/v2/files/', { id })));

    assert.equal(expiredCount, requestCount, 'every generated request should see one stale token');
    assert.equal(loginCount, 2, 'the production client shares exactly one refresh across concurrent 401s');
    assert.equal(apiRequests.length, requestCount * 2, 'each production request retries exactly once');
    assert.deepEqual(apiRequests.slice(0, requestCount), Array(requestCount).fill(`Bearer ${token(1)}`));
    assert.deepEqual(apiRequests.slice(requestCount), Array(requestCount).fill(`Bearer ${token(2)}`));
}), { numRuns: runs, seed, verbose: true });

await fc.assert(fc.asyncProperty(fc.integer({ min: 0, max: 100 }), async (requestId) => {
    let loginCount = 0;
    let apiCount = 0;
    const fetch = async (url, init = {}) => {
        const path = url.replace(/^https?:\/\/[^/]+\//, '');
        if (authPath(path)) {
            loginCount += 1;
            if (loginCount === 2) return response(401, { detail: 'refresh rejected' });
            return response(200, { token: token(loginCount) });
        }
        apiCount += 1;
        if (init.headers.Authorization === `Bearer ${token(1)}`) return response(401, { detail: 'expired' });
        return response(200, { file_id: `file-${requestId}` });
    };
    const client = new Client('user', 'secret', '', 'https', 'graphistry.test', undefined, fetch);

    await assert.rejects(client.post('api/v2/files/', { requestId }), /Auth token failure/);
    assert.equal(loginCount, 2, 'the failed production refresh must be observed');
    assert.equal(apiCount, 1, 'the protected request must not retry without a refreshed token');

    await client.post('api/v2/files/', { requestId });
    assert.equal(loginCount, 3, 'a later request must start a fresh login after the failed refresh');
    assert.equal(apiCount, 2);
}), { numRuns: runs, seed: seed + 1, verbose: true });

await fc.assert(fc.asyncProperty(
    fc.tuple(
        fc.array(fc.integer({ min: 0, max: 255 }), { maxLength: 8 }),
        fc.array(fc.integer({ min: 0, max: 255 }), { minLength: 1, maxLength: 32 }),
        fc.array(fc.integer({ min: 0, max: 255 }), { maxLength: 8 }),
        fc.boolean()
    ),
    async ([prefix, selectedBytes, suffix, useDataView]) => {
        const backing = Uint8Array.from([...prefix, ...selectedBytes, ...suffix]);
        const view = useDataView
            ? new DataView(backing.buffer, prefix.length, selectedBytes.length)
            : backing.subarray(prefix.length, prefix.length + selectedBytes.length);
        let uploadedBody;
        const fetch = async (url, init = {}) => {
            const path = url.replace(/^https?:\/\/[^/]+\//, '');
            if (path.startsWith('api/v2/auth/')) return response(200, { token: 'property-token' });
            if (path.startsWith('api/v2/files/')) return response(200, { file_id: 'property-file' });
            if (path.startsWith('api/v2/upload/files/')) {
                uploadedBody = init.body;
                return response(200, { is_uploaded: true, is_valid: true });
            }
            throw new Error(`unexpected production upload request: ${path}`);
        };
        const client = new Client('', '', '', 'https', 'graphistry.test', undefined, fetch).setToken('token');
        await new EdgeFile(view, 'arrow').upload(client);

        assert.ok(ArrayBuffer.isView(uploadedBody), 'production upload should send a binary view');
        assert.equal(uploadedBody.byteLength, selectedBytes.length);
        assert.deepEqual(
            Array.from(new Uint8Array(uploadedBody.buffer, uploadedBody.byteOffset, uploadedBody.byteLength)),
            selectedBytes,
            'production serializer must send only bytes inside the generated view'
        );
    }
), { numRuns: runs, seed: seed + 2, verbose: true });

console.log(`# production upload fast-check pass: runs=${runs}; seed=${seed}; concurrent refresh, refresh failure/recovery, typed-view serialization`);
