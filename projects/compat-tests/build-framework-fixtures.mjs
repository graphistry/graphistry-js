// Packed framework consumers (R6): webpack 5, webpack 4.47, Jest 27, Rollup 4 and the Next.js App
// Router. Each fixture installs its pinned toolchain from its lockfile (`npm ci`), adds the exact
// build-pack tarballs, builds when it has a build step, and then runs its own `npm test`, which
// executes the build output (server render, jsdom mount or prerendered HTML check).
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const packDir = process.env.A5_PACK_DIR;
assert.ok(packDir, 'A5_PACK_DIR must point to the exact build-pack tarballs.');
const packFiles = readdirSync(packDir);
const names = ['client-api', 'client-api-react', 'js-upload-api', 'node-api'];
const tarballs = names.map((name) => {
    const file = packFiles.find((candidate) => new RegExp('^graphistry-' + name + '-[0-9].*\\.tgz$').test(candidate));
    assert.ok(file, 'Missing graphistry-' + name + ' tarball in ' + packDir);
    return resolve(packDir, file);
});
const allFixtures = [
    { name: 'webpack5', build: true },
    // webpack 4 needs the legacy OpenSSL hash on Node 17+.
    { name: 'webpack4', build: true, env: { NODE_OPTIONS: '--openssl-legacy-provider' } },
    { name: 'jest27', build: false },
    { name: 'rollup4', build: true },
    { name: 'next-app-router', build: true, env: { NEXT_TELEMETRY_DISABLED: '1' } }
];
const selected = (process.env.A5_FRAMEWORK_FIXTURE || '').split(',').filter(Boolean);
const fixtures = selected.length ? allFixtures.filter((fixture) => selected.includes(fixture.name)) : allFixtures;
assert.equal(fixtures.length, selected.length || allFixtures.length,
    'A5_FRAMEWORK_FIXTURE must name some of: ' + allFixtures.map((fixture) => fixture.name).join(', '));

function run(command, args, cwd, env = {}) {
    console.log(`$ (${cwd}) ${command} ${args.join(' ')}`);
    const result = spawnSync(command, args, { cwd, stdio: 'inherit', env: { ...process.env, ...env } });
    assert.equal(result.status, 0, `${command} ${args.join(' ')} failed (${result.status}) in ${cwd}`);
}

// Fixtures are copied out of the checkout so build outputs and installs never touch the repo.
const work = mkdtempSync(join(tmpdir(), 'graphistry-framework-fixtures-'));
const passed = [];
try {
    for (const fixture of fixtures) {
        const cwd = join(work, fixture.name);
        cpSync(resolve(here, 'fixtures', fixture.name), cwd, {
            recursive: true,
            filter: (path) => !/[\\/](node_modules|\.next|dist)$/.test(path)
        });
        run('npm', ['ci', '--no-audit', '--no-fund'], cwd);
        run('npm', ['install', '--no-save', '--package-lock=false', '--no-audit', '--no-fund', ...tarballs], cwd);
        if (fixture.build) run('npm', ['run', 'build'], cwd, fixture.env);
        run('npm', ['test'], cwd, fixture.env);
        console.log(`${fixture.name}: packed consumer PASS`);
        passed.push(fixture.name);
    }
} finally {
    if (!process.env.A5_KEEP_FIXTURE_WORK) rmSync(work, { recursive: true, force: true });
}
console.log(passed.join(', ') + ' packed framework consumer fixtures PASS.');
