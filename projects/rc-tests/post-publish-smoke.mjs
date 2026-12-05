import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { installWithRetry } from './retry-npm-install.mjs';

const version = process.argv[2];
if (!version) throw new Error('Usage: node post-publish-smoke.mjs <candidate-version>');
console.log(`Post-publish smoke candidate=${version}`);
const cwd = await mkdtemp(join(tmpdir(), 'graphistry-post-publish-'));
await writeFile(join(cwd, 'package.json'), '{"private":true,"type":"module"}\n');
const packages = ['client-api', 'client-api-react', 'js-upload-api', 'node-api'].map((name) => `@graphistry/${name}@${version}`);
await installWithRetry(async () => {
  await rm(join(cwd, 'node_modules'), { recursive: true, force: true });
  await rm(join(cwd, 'package-lock.json'), { force: true });
  return spawnSync('npm', ['install', '--no-audit', '--no-fund', ...packages], { cwd, stdio: 'inherit' });
}, {
  delayMs: Number(process.env.A5_NPM_INSTALL_RETRY_DELAY_MS ?? 15_000),
  onRetry: ({ attempt, nextAttempt, waitMs, result }) => {
    console.warn(`npm install attempt ${attempt} failed (${result.status ?? result.error?.message}); retry ${nextAttempt} in ${waitMs}ms`);
  },
});
const cjs = spawnSync('node', ['-e', "const api=require('@graphistry/node-api'); if(!api) process.exit(1);"], { cwd, stdio: 'inherit' });
assert.equal(cjs.status, 0, 'node-api CommonJS export loads');
const esm = spawnSync('node', ['--input-type=module', '-e', "const api=await import('@graphistry/node-api'); if(!api) process.exit(1);"], { cwd, stdio: 'inherit' });
assert.equal(esm.status, 0, 'node-api ESM export loads');
console.log(`Post-publish CJS/ESM smoke PASS for ${version}.`);
