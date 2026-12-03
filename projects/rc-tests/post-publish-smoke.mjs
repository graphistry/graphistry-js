import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const version = process.argv[2] || '5.1.9';
const cwd = await mkdtemp(join(tmpdir(), 'graphistry-post-publish-'));
await writeFile(join(cwd, 'package.json'), '{"private":true,"type":"module"}\n');
const packages = ['client-api', 'client-api-react', 'js-upload-api', 'node-api'].map((name) => `@graphistry/${name}@${version}`);
const install = spawnSync('npm', ['install', '--no-audit', '--no-fund', ...packages], { cwd, stdio: 'inherit' });
if (install.status !== 0) throw new Error(`npm install failed (${install.status})`);
const cjs = spawnSync('node', ['-e', "const api=require('@graphistry/node-api'); if(!api) process.exit(1);"], { cwd, stdio: 'inherit' });
assert.equal(cjs.status, 0, 'node-api CommonJS export loads');
const esm = spawnSync('node', ['--input-type=module', '-e', "const api=await import('@graphistry/node-api'); if(!api) process.exit(1);"], { cwd, stdio: 'inherit' });
assert.equal(esm.status, 0, 'node-api ESM export loads');
console.log(`Post-publish CJS/ESM smoke PASS for ${version}.`);
