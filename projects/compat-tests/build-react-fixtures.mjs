import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const packDir = process.env.A5_PACK_DIR;
assert.ok(packDir, 'A5_PACK_DIR must point to the packed public package tarballs.');
const tarballs = readdirSync(packDir)
    .filter((file) => /^graphistry-(js-upload-api|client-api|client-api-react|node-api)-[0-9].*\\.tgz$/.test(file))
    .map((file) => resolve(packDir, file));
assert.equal(tarballs.length, 4, `Expected all 4 public package tarballs in ${packDir}`);

const allFixtures = ['react16-14', 'react17', 'react18-strict', 'react19'];
const requested = process.env.A5_REACT_FIXTURE;
const fixtures = requested ? [requested] : allFixtures;
assert.ok(fixtures.every((name) => allFixtures.includes(name)), `Unknown React fixture: ${requested}`);

function run(command, args, cwd) {
    const result = spawnSync(command, args, { cwd, stdio: 'inherit' });
    if (result.status !== 0) process.exit(result.status || 1);
}

for (const name of fixtures) {
    const cwd = resolve(here, 'fixtures', name);
    run('npm', ['install', '--no-save', '--package-lock=false', '--no-audit', '--no-fund', ...tarballs], cwd);
    run('npm', ['test'], cwd);
}
