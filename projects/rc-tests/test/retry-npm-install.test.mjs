import test from 'node:test';
import assert from 'node:assert/strict';
import { installWithRetry } from '../retry-npm-install.mjs';

test('retries failed installs with bounded exponential delay and returns the first success', async () => {
    const statuses = [1, 1, 0];
    const delays = [];
    const retries = [];
    const result = await installWithRetry(() => ({ status: statuses.shift() }), {
        delayMs: 10,
        sleep: async (ms) => delays.push(ms),
        onRetry: (retry) => retries.push(retry),
    });
    assert.deepEqual(result, { status: 0 });
    assert.deepEqual(delays, [10, 20]);
    assert.deepEqual(retries.map(({ attempt, nextAttempt }) => [attempt, nextAttempt]), [[1, 2], [2, 3]]);
});

test('stops after the configured attempt bound', async () => {
    let attempts = 0;
    await assert.rejects(
        installWithRetry(() => { attempts += 1; return { status: 1 }; }, {
            maxAttempts: 3,
            delayMs: 0,
            sleep: async () => {},
        }),
        /failed \(1\) after 3 attempts/,
    );
    assert.equal(attempts, 3);
});

test('does not delay after the final failed attempt', async () => {
    let waits = 0;
    await assert.rejects(
        installWithRetry(() => ({ status: 1 }), {
            maxAttempts: 1,
            sleep: async () => { waits += 1; },
        }),
        /after 1 attempts/,
    );
    assert.equal(waits, 0);
});
