// Installed-package verification through real npm: installs synthetic packed tarballs (with and without a lockfile) and checks what is
// actually in node_modules against the tarballs, then substitutes, mutates and nests packages and expects rejection. Versions are
// synthetic (majors 0 and 1). Local tarballs only: the registry is pointed at a closed loopback port so npm fails fast instead of
// contacting anything (it still asks for the packument of an internal dependency before using the local tarball).
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, symlinkSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { assertInstalledCandidate } from '../../compat-tests/lock-provenance.mjs';
import { verifyInstalledPackages } from '../../../tools/release-preflight.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const script = resolve(here, '../../../tools/release-preflight.mjs');
const root = mkdtempSync(join(tmpdir(), 'installed-packages-test-'));
const VERSION = '1.4.0-rc.1';
const SLUGS = ['js-upload-api', 'client-api', 'client-api-react', 'node-api'];
const NAMES = SLUGS.map((slug) => `@graphistry/${slug}`);
const edges = { 'client-api': ['js-upload-api'], 'client-api-react': ['client-api'], 'node-api': ['js-upload-api'] };
let counter = 0;

function packs({ version = VERSION, marker = 'candidate' } = {}) {
    const dir = join(root, `packs-${counter += 1}`);
    mkdirSync(dir);
    for (const slug of SLUGS) {
        const stage = join(root, `stage-${counter += 1}`, 'package');
        mkdirSync(join(stage, 'dist'), { recursive: true });
        const dependencies = Object.fromEntries((edges[slug] || []).map((dep) => [`@graphistry/${dep}`, version]));
        writeFileSync(join(stage, 'package.json'), JSON.stringify({ name: `@graphistry/${slug}`, version, main: 'dist/index.js', ...(Object.keys(dependencies).length ? { dependencies } : {}) }));
        writeFileSync(join(stage, 'dist', 'index.js'), `module.exports = { slug: '${slug}', marker: '${marker}' };\n`);
        execFileSync('tar', ['-czf', join(dir, `graphistry-${slug}-${version}.tgz`), '-C', dirname(stage), 'package']);
    }
    return dir;
}

async function install(packDir, slugs, extraArgs = []) {
    const consumer = join(root, `consumer-${counter += 1}`);
    mkdirSync(consumer);
    writeFileSync(join(consumer, 'package.json'), '{"private":true}');
    const files = slugs.map((slug) => join(packDir, readdirSync(packDir).find((file) => file.startsWith(`graphistry-${slug}-`))));
    const child = spawn('npm', ['install', '--no-audit', '--no-fund', '--legacy-peer-deps', '--cache', join(root, `npm-cache-${counter}`), '--userconfig', join(root, 'npmrc'), '--registry', 'http://127.0.0.1:9', '--fetch-retries', '0', ...extraArgs, ...files], { cwd: consumer, stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    assert.equal(await new Promise((done) => child.on('close', done)), 0, `npm install failed: ${stderr}`);
    return consumer;
}
const verify = (consumer, packDir, expected = NAMES) => verifyInstalledPackages({ cwd: consumer, tarballs: packDir, expected });
const messages = (findings) => findings.map((finding) => finding.message).join('\n');
const installed = (consumer, slug) => join(consumer, 'node_modules', '@graphistry', slug);

test('a real install passes with and without a lockfile, for all four packages and for a subset', async () => {
    const dir = packs();
    const locked = await install(dir, SLUGS);
    assert.deepEqual(verify(locked, dir), []);
    const unlocked = await install(dir, SLUGS, ['--no-save', '--package-lock=false']);
    assert.equal(readdirSync(unlocked).includes('package-lock.json'), false, 'the fixture must really install without a lockfile');
    assert.deepEqual(verify(unlocked, dir), []);
    assert.deepEqual(verify(unlocked, dir, ['@graphistry/node-api', '@graphistry/js-upload-api']), [], 'a consumer may expect fewer packages than the pack directory holds');
    assert.doesNotThrow(() => assertInstalledCandidate({ cwd: unlocked, packDir: dir, expected: SLUGS, label: 'test' }));
});

test('a substituted installed file is rejected', async () => {
    const dir = packs();
    const consumer = await install(dir, SLUGS, ['--no-save', '--package-lock=false']);
    writeFileSync(join(installed(consumer, 'client-api'), 'dist', 'index.js'), "module.exports = { slug: 'client-api', marker: 'tampered' };\n");
    assert.match(messages(verify(consumer, dir)), /@graphistry\/client-api: dist\/index\.js differs from the packed tarball/);
    assert.throws(() => assertInstalledCandidate({ cwd: consumer, packDir: dir, expected: SLUGS, label: 'test' }), /the installed packages are not the candidate tarballs/);
});

test('a lookalike package with the same name and version but different bytes is rejected', async () => {
    const candidate = packs();
    const lookalike = packs({ marker: 'lookalike' });
    const consumer = await install(lookalike, SLUGS, ['--no-save', '--package-lock=false']);
    assert.deepEqual(verify(consumer, lookalike), [], 'the lookalike verifies against itself, which is why the candidate directory must be the reference');
    const findings = verify(consumer, candidate);
    for (const slug of SLUGS) assert.match(messages(findings), new RegExp(`@graphistry/${slug}: dist/index\\.js differs from the packed tarball`));
});

test('another installed version, a missing package, an extra file, a symlink and a nested duplicate are each rejected', async () => {
    const candidate = packs();
    // other version
    const old = packs({ version: '0.9.0' });
    const oldConsumer = await install(old, SLUGS, ['--no-save', '--package-lock=false']);
    assert.match(messages(verify(oldConsumer, candidate)), /installed @graphistry\/client-api@0\.9\.0, expected @graphistry\/client-api@1\.4\.0-rc\.1/);
    // missing package
    const partial = await install(candidate, ['node-api', 'js-upload-api'], ['--no-save', '--package-lock=false']);
    assert.match(messages(verify(partial, candidate)), /@graphistry\/client-api is not installed/);
    // extra file
    const extra = await install(candidate, SLUGS, ['--no-save', '--package-lock=false']);
    writeFileSync(join(installed(extra, 'node-api'), 'postinstall-payload.js'), '// extra\n');
    assert.match(messages(verify(extra, candidate)), /@graphistry\/node-api: installed copy has extra file postinstall-payload\.js/);
    // symlink to a directory (linked or workspace copy)
    const linked = await install(candidate, SLUGS, ['--no-save', '--package-lock=false']);
    const target = join(root, `linked-target-${counter += 1}`);
    cpSync(installed(linked, 'js-upload-api'), target, { recursive: true });
    rmSync(installed(linked, 'js-upload-api'), { recursive: true });
    symlinkSync(target, installed(linked, 'js-upload-api'));
    assert.match(messages(verify(linked, candidate)), /js-upload-api is a symlink/);
    // nested duplicate
    const nested = await install(candidate, SLUGS, ['--no-save', '--package-lock=false']);
    const nestedDir = join(installed(nested, 'client-api-react'), 'node_modules', '@graphistry');
    mkdirSync(nestedDir, { recursive: true });
    cpSync(installed(nested, 'client-api'), join(nestedDir, 'client-api'), { recursive: true });
    assert.match(messages(verify(nested, candidate)), /nested duplicate of @graphistry\/client-api at .*client-api-react\/node_modules\/@graphistry\/client-api/);
});

test('a nested release copy is found at any depth, with no traversal limit', async () => {
    const dir = packs();
    const consumer = await install(dir, SLUGS, ['--no-save', '--package-lock=false']);
    for (const depth of [12, 13, 40]) {
        const chain = join(consumer, 'node_modules', ...Array.from({ length: depth }, (_, index) => [`level${index}`, 'node_modules']).flat(), '@graphistry');
        mkdirSync(chain, { recursive: true });
        cpSync(installed(consumer, 'js-upload-api'), join(chain, 'js-upload-api'), { recursive: true });
        assert.match(messages(verify(consumer, dir)), new RegExp(`nested duplicate of @graphistry/js-upload-api at .*level${depth - 1}/node_modules/@graphistry/js-upload-api`), `depth ${depth}`);
        rmSync(join(consumer, 'node_modules', 'level0'), { recursive: true, force: true });
    }
    assert.deepEqual(verify(consumer, dir), [], 'removing the copies leaves a clean install');
});

test('deep legitimate nesting, including nested non-release @graphistry packages, is not reported', async () => {
    const dir = packs();
    const consumer = await install(dir, SLUGS, ['--no-save', '--package-lock=false']);
    const deep = join(consumer, 'node_modules', ...Array.from({ length: 30 }, (_, index) => [`dep${index}`, 'node_modules']).flat(), '@graphistry', 'falcor-json-graph');
    mkdirSync(deep, { recursive: true });
    writeFileSync(join(deep, 'package.json'), '{"name":"@graphistry/falcor-json-graph","version":"2.9.10"}');
    assert.deepEqual(verify(consumer, dir), []);
});

test('symlink cycles end, and a symlinked directory that holds a nested release copy is still found', async () => {
    const dir = packs();
    const consumer = await install(dir, SLUGS, ['--no-save', '--package-lock=false']);
    const modules = join(consumer, 'node_modules');
    mkdirSync(join(modules, 'a', 'node_modules'), { recursive: true });
    mkdirSync(join(modules, 'b', 'node_modules'), { recursive: true });
    symlinkSync(modules, join(modules, 'a', 'node_modules', 'up'));
    symlinkSync(join(modules, 'b'), join(modules, 'a', 'node_modules', 'sibling'));
    symlinkSync(join(modules, 'a'), join(modules, 'b', 'node_modules', 'sibling'));
    symlinkSync('.', join(modules, 'self'));
    const started = Date.now();
    assert.deepEqual(verify(consumer, dir), [], 'cycles must neither hang nor produce findings');
    assert.ok(Date.now() - started < 20000, 'the traversal must end quickly');
    // A release copy reachable only through a symlinked directory outside node_modules.
    const outside = join(root, `outside-${counter += 1}`);
    mkdirSync(join(outside, 'node_modules', '@graphistry'), { recursive: true });
    cpSync(installed(consumer, 'node-api'), join(outside, 'node_modules', '@graphistry', 'node-api'), { recursive: true });
    symlinkSync(outside, join(modules, 'linked'));
    assert.match(messages(verify(consumer, dir)), /nested duplicate of @graphistry\/node-api at .*linked\/node_modules\/@graphistry\/node-api/);
});

// The duplicate check judges a directory by its logical name (a scope directory called @graphistry), so a store directory that is first
// reached under a plain name must still be judged when it is reached again as a nested @graphistry scope, in either visit order.
test('a release copy behind a nested @graphistry symlink is found whichever way the shared store is visited first', async () => {
    const dir = packs();
    for (const [depName, storeName] of [['dep', 'z-store'], ['z-dep', 'a-store'], ['a-dep', 'z-store'], ['dep', 'a-store']]) {
        const consumer = await install(dir, SLUGS, ['--no-save', '--package-lock=false']);
        const modules = join(consumer, 'node_modules');
        mkdirSync(join(modules, storeName), { recursive: true });
        cpSync(installed(consumer, 'client-api'), join(modules, storeName, 'client-api'), { recursive: true });
        mkdirSync(join(modules, depName, 'node_modules'), { recursive: true });
        symlinkSync(join(modules, storeName), join(modules, depName, 'node_modules', '@graphistry'));
        assert.match(messages(verify(consumer, dir)), new RegExp(`nested duplicate of @graphistry/client-api at .*${depName}/node_modules/@graphistry/client-api`), `${depName} -> ${storeName}`);
    }
});

test('symlink context does not hide the top-level scope or cause false findings', async () => {
    const dir = packs();
    const consumer = await install(dir, SLUGS, ['--no-save', '--package-lock=false']);
    const modules = join(consumer, 'node_modules');
    // A nested @graphistry link to the real top-level scope is still a nested layout and is reported, but a link elsewhere to a plain
    // directory without release copies is not.
    mkdirSync(join(modules, 'dep', 'node_modules'), { recursive: true });
    mkdirSync(join(modules, 'plain-store', 'falcor'), { recursive: true });
    symlinkSync(join(modules, 'plain-store'), join(modules, 'dep', 'node_modules', 'plain-link'));
    assert.deepEqual(verify(consumer, dir), []);
    symlinkSync(join(modules, '@graphistry'), join(modules, 'dep', 'node_modules', '@graphistry'));
    const findings = messages(verify(consumer, dir));
    assert.match(findings, /nested duplicate of @graphistry\/js-upload-api at .*dep\/node_modules\/@graphistry\/js-upload-api/);
});

test('stat failures other than a dangling link are findings, and dangling links stay harmless', async (context) => {
    const dir = packs();
    const consumer = await install(dir, SLUGS, ['--no-save', '--package-lock=false']);
    const modules = join(consumer, 'node_modules');
    symlinkSync(join(modules, 'does-not-exist'), join(modules, 'dangling'));
    symlinkSync('self-loop', join(modules, 'self-loop'));
    assert.deepEqual(verify(consumer, dir), [], 'dangling and self-referencing links hold nothing and are not findings');
    if (process.getuid?.() === 0) return context.skip('root can stat everything');
    const locked = join(modules, 'locked-store');
    mkdirSync(join(locked, 'inner'), { recursive: true });
    symlinkSync(join(locked, 'inner'), join(modules, 'behind-locked'));
    chmodSync(locked, 0o000);
    try {
        assert.match(messages(verify(consumer, dir)), /cannot stat .*behind-locked \(EACCES\)/);
    } finally {
        chmodSync(locked, 0o755);
    }
});

test('a directory that cannot be read is an explicit finding, not a skipped part of the scan', async (context) => {
    if (process.getuid?.() === 0) return context.skip('root can read everything');
    const dir = packs();
    const consumer = await install(dir, SLUGS, ['--no-save', '--package-lock=false']);
    const locked = join(consumer, 'node_modules', 'locked-dep');
    mkdirSync(join(locked, 'node_modules'), { recursive: true });
    chmodSync(locked, 0o000);
    try {
        assert.match(messages(verify(consumer, dir)), /cannot traverse .*locked-dep/);
    } finally {
        chmodSync(locked, 0o755);
    }
});

test('unknown evidence fails: no node_modules, an empty expected list, an ambiguous or empty tarball directory', async () => {
    const dir = packs();
    const consumer = await install(dir, SLUGS, ['--no-save', '--package-lock=false']);
    const bare = join(root, `bare-${counter += 1}`);
    mkdirSync(bare);
    assert.match(messages(verify(bare, dir)), /nothing was installed/);
    assert.match(messages(verify(consumer, dir, [])), /no expected packages/);
    const ambiguous = packs();
    cpSync(join(ambiguous, `graphistry-node-api-${VERSION}.tgz`), join(ambiguous, 'graphistry-node-api-0.0.1.tgz'));
    assert.match(messages(verify(consumer, ambiguous)), /ambiguous: more than one tarball for @graphistry\/node-api/);
    const empty = join(root, `empty-${counter += 1}`);
    mkdirSync(empty);
    assert.match(messages(verify(consumer, empty)), /no single candidate version|no tarball for expected package/);
});

test('the CLI exits 0 for the candidate, 1 for a substituted package, and checks the lock when asked', async () => {
    const dir = packs();
    const consumer = await install(dir, SLUGS);
    const args = ['verify-installed', '--cwd', consumer, '--tarballs', dir, '--expect', SLUGS.join(',')];
    const pass = spawnSync('node', [script, ...args, '--require-lock', 'true'], { encoding: 'utf8' });
    assert.equal(pass.status, 0, pass.stderr);
    assert.match(pass.stdout, /Installed-package verification PASS/);
    const noLockConsumer = await install(dir, SLUGS, ['--no-save', '--package-lock=false']);
    const noLock = spawnSync('node', [script, 'verify-installed', '--cwd', noLockConsumer, '--tarballs', dir, '--expect', SLUGS.join(','), '--require-lock', 'true'], { encoding: 'utf8' });
    assert.equal(noLock.status, 1, 'requiring a lock when none was written must fail, not pass');
    assert.match(noLock.stderr, /cannot read lock/);
    writeFileSync(join(installed(consumer, 'client-api'), 'dist', 'index.js'), 'tampered\n');
    const fail = spawnSync('node', [script, ...args], { encoding: 'utf8' });
    assert.equal(fail.status, 1);
    assert.match(fail.stderr, /FAIL C08 @graphistry\/client-api: dist\/index\.js differs/);
    assert.equal(spawnSync('node', [script, 'verify-installed', '--cwd', consumer], { encoding: 'utf8' }).status, 2);
});

test('every candidate-only install path verifies the installed package after npm install and before anything loads it', () => {
    const repo = resolve(here, '../../..');
    const read = (path) => readFileSync(join(repo, path), 'utf8');
    const stepAfter = (text, installMarker, verifyMarker, nextMarker, label) => {
        const install = text.indexOf(installMarker);
        const verifyAt = text.indexOf(verifyMarker, install);
        const next = text.indexOf(nextMarker, install);
        assert.ok(install >= 0, `${label}: install marker missing`);
        assert.ok(verifyAt > install, `${label}: must verify after the install`);
        assert.ok(next < 0 || verifyAt < next, `${label}: must verify before ${nextMarker}`);
    };
    const ci = read('.github/workflows/ci.yml');
    stepAfter(ci, 'npm install --no-audit --no-fund "$RUNNER_TEMP"/a5-packages/*.tgz', 'release-preflight.mjs" verify-installed --cwd . --tarballs "$RUNNER_TEMP/a5-packages"', '- name: Install compatibility test dependencies', 'artifact-unit-differential');
    assert.equal((ci.match(/verify-installed --cwd \. --tarballs "\$RUNNER_TEMP\/a5-packages" --expect js-upload-api,client-api,client-api-react,node-api --require-lock true/g) || []).length, 2, 'the inline install and the stub-browser install both have a lockfile, so both must require one');
    stepAfter(ci, '--save-exact --package-lock=true --no-audit --no-fund "$RUNNER_TEMP"/a5-packages/*.tgz', 'release-preflight.mjs" verify-installed --cwd . --tarballs "$RUNNER_TEMP/a5-packages"', '- name: Install Chromium', 'stub-browser');
    const rc = read('.github/workflows/release-candidate.yml');
    stepAfter(rc, '--save-exact --package-lock=true --no-audit --no-fund "$RUNNER_TEMP"/rc-packages/*.tgz', 'release-preflight.mjs" verify-installed --cwd . --tarballs "$RUNNER_TEMP/rc-packages"', '- name: Install ${{ matrix.browser }}', 'candidate-live');
    const react = read('projects/rc-tests/run-react-live.mjs');
    const installAt = react.indexOf("run('npm', ['install', '--no-audit', '--no-fund'], app);");
    const gate = react.indexOf("if (variant === 'candidate') {", installAt);
    const verifyAt = react.indexOf('assertInstalledCandidate(', gate);
    const build = react.indexOf("run('npm', ['run', 'build'], app);", installAt);
    assert.ok(installAt >= 0 && gate > installAt && verifyAt > gate && build > verifyAt, 'candidate-react-live must verify the candidate app (only) after its install and before its build');
    assert.ok(react.indexOf('assertLocalProvenance(', gate) > gate, 'the candidate app must also pass the lock check');
    assert.match(react, /import \{ assertInstalledCandidate, assertLocalProvenance \} from '\.\.\/compat-tests\/lock-provenance\.mjs';/);
});
