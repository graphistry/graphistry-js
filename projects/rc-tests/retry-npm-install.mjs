const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function installWithRetry(runInstall, {
    maxAttempts = 6,
    delayMs = 15_000,
    sleep = wait,
    onRetry = () => {},
} = {}) {
    if (!Number.isInteger(maxAttempts) || maxAttempts < 1) throw new RangeError('maxAttempts must be a positive integer');
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        const result = await runInstall();
        if (result.status === 0) return result;
        if (attempt === maxAttempts) {
            const reason = result.error?.message || result.signal || result.status;
            throw new Error(`npm install failed (${reason}) after ${maxAttempts} attempts`);
        }
        const waitMs = delayMs * (2 ** (attempt - 1));
        onRetry({ attempt, nextAttempt: attempt + 1, waitMs, result });
        await sleep(waitMs);
    }
    throw new Error('unreachable retry state');
}
