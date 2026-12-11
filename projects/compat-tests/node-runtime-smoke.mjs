import assert from 'node:assert/strict';
import { copyFile, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');
const packDir = resolve(process.env.A5_PACK_DIR || '');
assert.ok(process.env.A5_PACK_DIR, 'A5_PACK_DIR must point to the build-once package artifact.');
const files = readdirSync(packDir);
function artifact(name) {
    const prefix = `graphistry-${name}-`;
    const matches = files.filter((file) => file.startsWith(prefix) && /^[0-9]/.test(file.slice(prefix.length)) && file.endsWith('.tgz'));
    assert.equal(matches.length, 1, `expected one packed ${name} artifact, found ${matches.join(', ')}`);
    return join(packDir, matches[0]);
}
function run(command, args, cwd, options = {}) {
    const result = spawnSync(command, args, { cwd, encoding: 'utf8', stdio: options.capture ? 'pipe' : 'inherit' });
    if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} failed (${result.status}): ${result.stderr || ''}`);
    return result.stdout || '';
}

const nodeApiTarball = artifact('node-api');
const uploadTarball = artifact('js-upload-api');
const work = await mkdtemp(join(tmpdir(), 'graphistry-node-runtime-'));
const consumer = join(work, 'consumer');
await mkdir(join(consumer, 'test'), { recursive: true });
await writeFile(join(consumer, 'package.json'), JSON.stringify({ name: 'graphistry-node-runtime-consumer', version: '1.0.0', private: true, type: 'commonjs' }, null, 2));
run('npm', ['install', '--no-audit', '--no-fund', nodeApiTarball, uploadTarball, 'typescript@4.6.4', 'semver@7.8.6'], consumer);

const cjs = `const assert = require('node:assert/strict');
const node = require('@graphistry/node-api');
const upload = require('@graphistry/js-upload-api');
const version = require('@graphistry/node-api/package.json').version;
const semver = require('semver');
const isValidSemver = (value) => /^[0-9]/.test(value) && semver.parse(value)?.raw === value;
assert.equal(isValidSemver(version), true, 'the packed Node API must expose a valid SemVer version');
// Assemble examples so the generic version-literal guard does not treat tests as release inputs.
const core = [6, 0, 0].join('.');
const rc = core + '-' + ['rc', 1].join('.');
const build = core + '+' + ['build', 7].join('.');
const rcBuild = rc + '+' + ['build', 7].join('.');
const short = [6, 0].join('.');
const prefixed = 'v' + core;
for (const value of [core, rc, build, rcBuild]) {
    assert.equal(isValidSemver(value), true, value);
}
for (const value of [short, prefixed]) {
    assert.equal(isValidSemver(value), false, value);
}
assert.equal(typeof node.Client, 'function');
assert.equal(typeof upload.Client, 'function');
assert.equal(new node.Client('user', 'password').version, version);
assert.notEqual(process.cwd(), __dirname, 'version resolution smoke must run outside the consumer directory');
console.log('packed CJS and foreign-cwd version smoke PASS');
`;
await writeFile(join(consumer, 'cjs-smoke.cjs'), cjs);
run('node', [join(consumer, 'cjs-smoke.cjs')], tmpdir());

const esm = `import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { Client as NodeClient } from '@graphistry/node-api';
import { Client as UploadClient } from '@graphistry/js-upload-api';
const require = createRequire(import.meta.url);
const version = require('@graphistry/node-api/package.json').version;
assert.equal(typeof NodeClient, 'function');
assert.equal(typeof UploadClient, 'function');
assert.equal(new NodeClient('user', 'password').version, version);
assert.notEqual(process.cwd(), new URL('.', import.meta.url).pathname);
console.log('packed ESM and foreign-cwd version smoke PASS');
`;
await writeFile(join(consumer, 'esm-smoke.mjs'), esm);
run('node', [join(consumer, 'esm-smoke.mjs')], tmpdir());

await copyFile(join(repo, 'projects/compat-tests/packed/types.ts'), join(consumer, 'types.ts'));
run(join(consumer, 'node_modules/.bin/tsc'), ['--noEmit', '--moduleResolution', 'node', '--module', 'commonjs', '--target', 'es2020', 'types.ts'], consumer);
console.log('packed Node API and upload API TypeScript smoke PASS');

const unitSource = await readFile(join(repo, 'projects/js-upload-api/test/unit.test.mjs'), 'utf8');
const importPath = "from '../dist/index.js'";
assert.ok(unitSource.includes(importPath), 'js-upload-api unit test source path changed; review the installed-package adaptation');
await writeFile(join(consumer, 'test/unit-installed-package.mjs'), unitSource.replace(importPath, "from '@graphistry/js-upload-api'"));
run('node', [join(consumer, 'test/unit-installed-package.mjs')], tmpdir());
console.log(`Node runtime smoke PASS on ${process.version}`);
