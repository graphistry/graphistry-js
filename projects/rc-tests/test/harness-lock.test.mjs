// The browser jobs install candidate tarballs on top of a harness (projects/client-api-e2e, projects/rc-tests) that has its own committed lock.
// Real npm and a loopback stub registry show that installing on top of the lock keeps the harness dependencies where the lock put them,
// that the old no-lock overlay moves them, and that the verifier rejects that drift. Versions are synthetic. No external network.
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';
import { verifyHarnessLock } from '../../../tools/release-preflight.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../..');
const script = join(repo, 'tools/release-preflight.mjs');
const root = mkdtempSync(join(tmpdir(), 'harness-lock-test-'));
const VERSION = '1.4.0-rc.1';
const SLUGS = ['js-upload-api', 'client-api', 'client-api-react', 'node-api'];
const edges = { 'client-api': ['js-upload-api'], 'client-api-react': ['client-api'], 'node-api': ['js-upload-api'] };
let counter = 0;

function tarball(dir, name, version, extra = {}) {
    const stage = join(root, `stage-${counter += 1}`, 'package');
    mkdirSync(join(stage, 'dist'), { recursive: true });
    writeFileSync(join(stage, 'package.json'), JSON.stringify({ name, version, main: 'dist/index.js', ...extra }));
    writeFileSync(join(stage, 'dist', 'index.js'), `module.exports = { name: '${name}', version: '${version}' };\n`);
    const file = join(dir, `${name.replace('@', '').replace('/', '-')}-${version}.tgz`);
    execFileSync('tar', ['-czf', file, '-C', dirname(stage), 'package']);
    return file;
}
function candidatePacks() {
    const dir = join(root, `packs-${counter += 1}`);
    mkdirSync(dir);
    for (const slug of SLUGS) {
        const dependencies = Object.fromEntries((edges[slug] || []).map((dep) => [`@graphistry/${dep}`, VERSION]));
        tarball(dir, `@graphistry/${slug}`, VERSION, Object.keys(dependencies).length ? { dependencies } : {});
    }
    return dir;
}

const served = new Map();
let server; let registry;
before(async () => {
    server = createServer((request, response) => {
        const url = decodeURIComponent(request.url);
        const packument = /^\/([^/@][^/]*)$/.exec(url);
        if (packument && served.has(packument[1])) {
            const versions = served.get(packument[1]);
            const body = { name: packument[1], 'dist-tags': { latest: Object.keys(versions).at(-1) }, versions: {} };
            for (const [version, file] of Object.entries(versions)) {
                const bytes = readFileSync(file);
                body.versions[version] = { name: packument[1], version, dist: { tarball: `${registry}/-/${file.split('/').pop()}`, shasum: createHash('sha1').update(bytes).digest('hex'), integrity: `sha512-${createHash('sha512').update(bytes).digest('base64')}` } };
            }
            response.setHeader('content-type', 'application/json');
            return response.end(JSON.stringify(body));
        }
        const file = /^\/-\/(.+\.tgz)$/.exec(url);
        for (const versions of served.values()) for (const path of Object.values(versions)) if (file && path.endsWith(`/${file[1]}`)) return response.end(readFileSync(path));
        response.statusCode = 404;
        response.end('{"error":"not found"}');
    });
    await new Promise((done) => server.listen(0, '127.0.0.1', done));
    registry = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

async function npm(args, cwd) {
    const child = spawn('npm', [...args, '--registry', registry, '--cache', join(root, `cache-${counter += 1}`), '--userconfig', join(root, 'npmrc'), '--no-audit', '--no-fund', '--fetch-retries', '0'], { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    const status = await new Promise((done) => child.on('close', done));
    assert.equal(status, 0, `npm ${args.join(' ')} failed: ${stderr}`);
}
const installedVersion = (cwd, name) => JSON.parse(readFileSync(join(cwd, 'node_modules', name, 'package.json'), 'utf8')).version;

// A harness whose committed lock pins harness-dep 1.0.0 although its manifest range also allows a newer 1.1.0 (the playwright situation).
async function harness() {
    const dep100 = tarball(root, 'harness-dep', '1.0.0');
    const dep110 = tarball(root, 'harness-dep', '1.1.0');
    served.set('harness-dep', { '1.0.0': dep100 });
    const source = join(root, `harness-${counter += 1}`);
    mkdirSync(source);
    writeFileSync(join(source, 'package.json'), JSON.stringify({ name: 'harness', version: '0.0.0', private: true, devDependencies: { 'harness-dep': '^1.0.0' } }, null, 2));
    await npm(['install', '--package-lock-only'], source);
    served.set('harness-dep', { '1.0.0': dep100, '1.1.0': dep110 }); // a newer release now exists, as playwright 1.66.1 did
    return source;
}
async function freshInstall(source) {
    const dir = join(root, `work-${counter += 1}`);
    cpSync(source, dir, { recursive: true });
    await npm(['ci'], dir);
    assert.equal(installedVersion(dir, 'harness-dep'), '1.0.0', 'npm ci installs the locked version');
    const lockCopy = join(root, `lock-${counter += 1}.json`);
    cpSync(join(dir, 'package-lock.json'), lockCopy);
    return { dir, lockCopy };
}
const SLUG_LIST = SLUGS.join(',');
const verify = (dir, packs, lockCopy, extra = []) => spawnSync('node', [script, 'verify-installed', '--cwd', dir, '--tarballs', packs, '--expect', SLUG_LIST, ...(lockCopy ? ['--harness-lock', lockCopy] : []), ...extra], { encoding: 'utf8' });
const tgz = (packs) => SLUGS.map((slug) => join(packs, `graphistry-${slug}-${VERSION}.tgz`));

test('installing the candidate on top of the committed lock keeps harness dependencies locked and passes every check', async () => {
    const source = await harness();
    const packs = candidatePacks();
    const { dir, lockCopy } = await freshInstall(source);
    const manifestBefore = readFileSync(join(dir, 'package.json'), 'utf8');
    const lockBefore = readFileSync(join(dir, 'package-lock.json'), 'utf8');
    await npm(['install', '--save-exact', '--package-lock=true', ...tgz(packs)], dir);
    assert.equal(installedVersion(dir, 'harness-dep'), '1.0.0', 'the harness dependency must not move');
    const result = verify(dir, packs, lockCopy, ['--require-lock', 'true']);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Installed-package verification PASS/);
    // The overlay rewrites the tracked files to record the tarballs; restoring the snapshot leaves them as committed.
    assert.notEqual(readFileSync(join(dir, 'package.json'), 'utf8'), manifestBefore);
    assert.notEqual(readFileSync(join(dir, 'package-lock.json'), 'utf8'), lockBefore);
    writeFileSync(join(dir, 'package.json'), manifestBefore); writeFileSync(join(dir, 'package-lock.json'), lockBefore);
    assert.equal(readFileSync(join(dir, 'package-lock.json'), 'utf8'), readFileSync(lockCopy, 'utf8'));
    assert.equal(installedVersion(dir, 'harness-dep'), '1.0.0', 'restoring the tracked files does not touch node_modules');
    assert.equal(installedVersion(dir, '@graphistry/client-api'), VERSION);
});

test('the old no-lock overlay moves the harness dependency and the verifier rejects it', async () => {
    const source = await harness();
    const packs = candidatePacks();
    const { dir, lockCopy } = await freshInstall(source);
    await npm(['install', '--no-save', '--package-lock=false', ...tgz(packs)], dir);
    assert.equal(installedVersion(dir, 'harness-dep'), '1.1.0', 'the fixture must really reproduce the drift');
    const result = verify(dir, packs, lockCopy, ['--require-lock', 'true']);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /FAIL C09 harness dependency drift: harness-dep is installed at 1\.1\.0 but the committed lock says 1\.0\.0/);
    assert.match(result.stderr, /FAIL C04 /, 'the committed lock never recorded the candidate tarballs, so the lock check fails too');
    // Without the harness lock the candidate bytes alone pass, which is why drift needs its own check.
    const bytesOnly = verify(dir, packs, undefined);
    assert.equal(bytesOnly.status, 0, bytesOnly.stderr);
});

test('a substituted candidate file is still rejected when the harness lock holds', async () => {
    const source = await harness();
    const packs = candidatePacks();
    const { dir, lockCopy } = await freshInstall(source);
    await npm(['install', '--save-exact', '--package-lock=true', ...tgz(packs)], dir);
    writeFileSync(join(dir, 'node_modules/@graphistry/client-api/dist/index.js'), 'tampered\n');
    const result = verify(dir, packs, lockCopy, ['--require-lock', 'true']);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /FAIL C08 @graphistry\/client-api: dist\/index\.js differs/);
    assert.doesNotMatch(result.stderr, /C09/);
});

test('verifyHarnessLock judges optional, linked, release and unreadable entries correctly and rejects unknown evidence', () => {
    const dir = join(root, `unit-${counter += 1}`);
    mkdirSync(join(dir, 'node_modules/present'), { recursive: true });
    writeFileSync(join(dir, 'node_modules/present/package.json'), '{"name":"present","version":"2.0.0"}');
    const lock = (packages) => { const file = join(root, `unit-lock-${counter += 1}.json`); writeFileSync(file, JSON.stringify({ lockfileVersion: 3, packages: { '': {}, ...packages } })); return file; };
    const messages = (file) => verifyHarnessLock({ cwd: dir, baseLock: file }).map((finding) => finding.message).join('\n');
    assert.equal(messages(lock({ 'node_modules/present': { version: '2.0.0', resolved: 'https://r/present.tgz' } })), '');
    assert.match(messages(lock({ 'node_modules/present': { version: '1.9.0', resolved: 'https://r/present.tgz' } })), /present is installed at 2\.0\.0 but the committed lock says 1\.9\.0/);
    assert.match(messages(lock({ 'node_modules/present': { version: '2.0.0' }, 'node_modules/gone': { version: '1.0.0' } })), /gone is locked at 1\.0\.0 but is not installed/);
    assert.equal(messages(lock({ 'node_modules/present': { version: '2.0.0' }, 'node_modules/fsevents': { version: '2.3.3', optional: true }, 'node_modules/@x/linux-arm64': { version: '1.0.0', os: ['linux'], cpu: ['arm64'] }, 'node_modules/peerish': { version: '1.0.0', peerOptional: true } })), '');
    assert.equal(messages(lock({ 'node_modules/present': { version: '2.0.0' }, 'node_modules/@graphistry/client-api': { version: '6.0.0', resolved: 'file:../x.tgz' }, 'node_modules/linked': { version: '1.0.0', link: true }, 'node_modules/tarballed': { version: '1.0.0', resolved: 'file:../t.tgz' } })), '', 'candidate, linked and file: entries are not harness dependencies');
    assert.match(messages(lock({ 'node_modules/@graphistry/falcor': { version: '9.9.9' } })), /is locked at 9\.9\.9 but is not installed/, 'non-release @graphistry packages are harness dependencies');
    for (const bad of ['null', '[]', '{}', '{"packages":{}}', '{"packages":{"":{}}}', 'not json']) {
        const file = join(root, `bad-lock-${counter += 1}.json`); writeFileSync(file, bad);
        assert.ok(verifyHarnessLock({ cwd: dir, baseLock: file }).length > 0, `lock ${bad} must be rejected`);
    }
    assert.ok(verifyHarnessLock({ cwd: dir, baseLock: join(root, 'does-not-exist.json') }).length > 0);
    assert.match(messages(lock({ 'node_modules/only-optional': { version: '1.0.0', optional: true } })), /matched no installed package/);
});

test('both browser install steps put the candidate on top of the committed lock, verify it, and leave the tracked files clean', () => {
    const steps = [
        ['.github/workflows/ci.yml', 'stub-browser', 'Install Playwright dependencies and candidate tarballs', 'projects/client-api-e2e', 'a5-packages', 'e2e-harness-lock.json'],
        ['.github/workflows/release-candidate.yml', 'candidate-live', 'Install Playwright runner and candidate tarballs', 'projects/rc-tests', 'rc-packages', 'rc-harness-lock.json'],
    ];
    for (const [file, job, name, directory, packDir, snapshot] of steps) {
        const step = load(readFileSync(join(repo, file), 'utf8')).jobs[job].steps.find((candidate) => candidate.name === name);
        assert.ok(step, `${file} ${job} step "${name}" must exist`);
        const run = step.run;
        const at = (needle) => { const index = run.indexOf(needle); assert.ok(index >= 0, `${job}: missing "${needle}"`); return index; };
        const order = [
            at(`cd ${directory}`), at('npm ci'), at(`cp package-lock.json "$RUNNER_TEMP/${snapshot}"`),
            at(`npm install --save-exact --package-lock=true --no-audit --no-fund "$RUNNER_TEMP"/${packDir}/*.tgz`),
            at(`verify-installed --cwd . --tarballs "$RUNNER_TEMP/${packDir}" --expect js-upload-api,client-api,client-api-react,node-api --require-lock true --harness-lock "$RUNNER_TEMP/${snapshot}"`),
            at('git checkout -- package.json package-lock.json'), at('git diff --exit-code -- package.json package-lock.json'),
        ];
        assert.deepEqual(order, [...order].sort((a, b) => a - b), `${job}: steps must run in this order`);
        const commands = run.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n');
        assert.doesNotMatch(commands, /--package-lock=false|--no-save/, `${job}: an install that ignores the lock must not come back`);
        assert.doesNotMatch(run, /No lockfile exists/i, `${job}: the comment must not claim there is no lockfile`);
        assert.match(run, /lock/i);
    }
});
