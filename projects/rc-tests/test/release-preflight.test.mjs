// Offline release preflight against synthetic tarballs, lock files and registry snapshots built in a temp dir.
// Versions are synthetic (majors 0 and 1) and never name a real @graphistry release. No network, no registry.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { tarballIntegrity } from '../../../tools/release-gate.mjs';
import { checkLockProvenance, loadTarballs, runPreflight } from '../../../tools/release-preflight.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const script = resolve(here, '../../../tools/release-preflight.mjs');
const SLUGS = ['js-upload-api', 'client-api', 'client-api-react', 'node-api'];
const NAMES = SLUGS.map((slug) => `@graphistry/${slug}`);
const [UPLOAD, CLIENT, REACT, NODE] = NAMES;
const root = mkdtempSync(join(tmpdir(), 'release-preflight-test-'));
let counter = 0;

// Internal dependency edges as shipped: client-api and node-api need the upload api, react needs client-api.
const edges = { [CLIENT]: [UPLOAD], [REACT]: [CLIENT], [NODE]: [UPLOAD] };

function manifestFor(name, version) {
    const dependencies = Object.fromEntries((edges[name] || []).map((dependency) => [dependency, version]));
    return { name, version, ...(Object.keys(dependencies).length ? { dependencies } : {}), devDependencies: { eslint: '^9.0.0' } };
}

function pack(dir, manifest, file = `${manifest.name.slice(1).replace('/', '-')}-${manifest.version}.tgz`) {
    const staging = join(dir, `.stage-${counter += 1}`, 'package');
    mkdirSync(staging, { recursive: true });
    writeFileSync(join(staging, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);
    execFileSync('tar', ['-czf', join(dir, file), '-C', dirname(staging), 'package']);
    rmSync(dirname(staging), { recursive: true, force: true });
    return file;
}

// Builds a candidate directory: tarballs, a fresh-install lock that resolved them locally, and a registry snapshot.
function fixture({ version = '1.4.0-rc.1', latest = '1.3.9', mutate = {} } = {}) {
    const dir = join(root, `case-${counter += 1}`);
    mkdirSync(join(dir, 'packs'), { recursive: true });
    mkdirSync(join(dir, 'registry'));
    const manifests = Object.fromEntries(NAMES.map((name) => [name, manifestFor(name, version)]));
    mutate.manifests?.(manifests);
    const files = {};
    for (const [name, manifest] of Object.entries(manifests)) files[name] = pack(join(dir, 'packs'), manifest, mutate.file?.(name, manifest));
    const packages = { '': { dependencies: Object.fromEntries(NAMES.map((name) => [name, `file:../packs/${files[name]}`])) } };
    for (const name of NAMES) {
        packages[`node_modules/${name}`] = { version: manifests[name].version, resolved: `file:../packs/${files[name]}`, integrity: tarballIntegrity(join(dir, 'packs', files[name])), ...(manifests[name].dependencies ? { dependencies: manifests[name].dependencies } : {}) };
    }
    mutate.lock?.(packages);
    writeFileSync(join(dir, 'package-lock.json'), JSON.stringify({ lockfileVersion: 3, packages }));
    const snapshots = Object.fromEntries(SLUGS.map((slug) => [slug, { view: { 'dist-tags': { latest } }, versions: ['0.9.0', '1.3.8', latest] }]));
    mutate.snapshots?.(snapshots);
    for (const [slug, { view, versions }] of Object.entries(snapshots)) {
        if (view) writeFileSync(join(dir, 'registry', `${slug}.json`), JSON.stringify(view));
        if (versions) writeFileSync(join(dir, 'registry', `${slug}.versions.json`), JSON.stringify(versions));
    }
    mutate.after?.(dir);
    return { tarballs: join(dir, 'packs'), lock: join(dir, 'package-lock.json'), registry: join(dir, 'registry'), version, latest, dir };
}

const run = (fx, overrides = {}) => runPreflight({ tarballs: fx.tarballs, version: fx.version, tag: 'next', lock: fx.lock, registry: fx.registry, preserveLatest: fx.latest, ...overrides });
const failedIds = (result) => [...new Set(result.findings.map((finding) => finding.id))].sort();

test('a consistent prerelease passes with an explicit next tag, a local lock and a snapshot', () => {
    const result = run(fixture());
    assert.deepEqual(result.findings, []);
    assert.equal(result.pass, true);
    assert.equal(result.candidate, '1.4.0-rc.1');
});

test('a consistent stable release passes with latest, and tarballs alone are enough for C01-C03 and C06', () => {
    const fx = fixture({ version: '1.4.0' });
    assert.deepEqual(run(fx, { tag: 'latest' }).findings, []);
    assert.deepEqual(runPreflight({ tarballs: fx.tarballs, version: fx.version, tag: 'latest' }).findings, []);
});

const CASES = [
    ['mixed versions', ['C02'], { mutate: { manifests: (m) => { m[NODE].version = '1.4.0-rc.2'; m[NODE].dependencies[UPLOAD] = '1.4.0-rc.1'; } } }],
    ['build metadata', ['C02'], { mutate: { manifests: (m) => { m[UPLOAD].version = '1.4.0-rc.1+local'; } } }],
    ['tarballs carry a different version than requested', ['C02'], { run: { version: '1.4.0-rc.2' } }],
    ['stale internal pin', ['C03'], { mutate: { manifests: (m) => { m[REACT].dependencies[CLIENT] = '0.9.0'; } } }],
    ['caret internal range', ['C03'], { mutate: { manifests: (m) => { m[NODE].dependencies[UPLOAD] = '^1.4.0-rc.1'; } } }],
    ['workspace protocol', ['C03'], { mutate: { manifests: (m) => { m[CLIENT].dependencies[UPLOAD] = 'workspace:*'; } } }],
    ['file protocol', ['C03'], { mutate: { manifests: (m) => { m[REACT].dependencies[CLIENT] = 'file:../client-api'; } } }],
    ['internal peer dependency left on an old range', ['C03'], { mutate: { manifests: (m) => { m[REACT].peerDependencies = { [CLIENT]: '>=0.9.0' }; } } }],
    ['missing tarball', ['C01', 'C04'], { mutate: { after: (dir) => rmSync(join(dir, 'packs', 'graphistry-node-api-1.4.0-rc.1.tgz')) } }],
    ['extra tarball', ['C01'], { mutate: { after: (dir) => writeFileSync(join(dir, 'packs', 'graphistry-extra-1.4.0-rc.1.tgz'), readFileSync(join(dir, 'packs', 'graphistry-node-api-1.4.0-rc.1.tgz'))) } }],
    ['unexpected package name', ['C01', 'C04'], { mutate: { manifests: (m) => { m[NODE].name = '@graphistry/node-api-fork'; }, file: (name) => (name === NODE ? 'graphistry-node-api-fork-1.4.0-rc.1.tgz' : undefined) } }],
    ['filename does not match its manifest', ['C01'], { mutate: { file: (name) => (name === CLIENT ? 'graphistry-client-api-1.4.0-rc.9.tgz' : undefined) } }],
    ['lock resolved from the registry', ['C04'], { mutate: { lock: (p) => { p[`node_modules/${CLIENT}`].resolved = 'https://registry.npmjs.org/@graphistry/client-api/-/client-api-1.4.0-rc.1.tgz'; } } }],
    ['lock integrity differs', ['C04'], { mutate: { lock: (p) => { p[`node_modules/${UPLOAD}`].integrity = `sha512-${Buffer.alloc(64, 7).toString('base64')}`; } } }],
    ['lock holds another version', ['C04'], { mutate: { lock: (p) => { p[`node_modules/${CLIENT}`].version = '0.9.0'; } } }],
    ['lock misses a package', ['C04'], { mutate: { lock: (p) => { delete p[`node_modules/${NODE}`]; } } }],
    ['lock has a nested duplicate', ['C04'], { mutate: { lock: (p) => { p[`node_modules/${REACT}/node_modules/${CLIENT}`] = { version: '0.9.0', resolved: 'https://registry.npmjs.org/x.tgz', integrity: 'sha512-x' }; } } }],
    ['lock root asks the registry', ['C04'], { mutate: { lock: (p) => { p[''].dependencies[NODE] = '^1.4.0-rc.1'; } } }],
    ['candidate already in the versions list', ['C05'], { mutate: { snapshots: (s) => { s['client-api-react'].versions.push('1.4.0-rc.1'); } } }],
    ['a dist-tag already points at the candidate', ['C05'], { mutate: { snapshots: (s) => { s['node-api'].view['dist-tags'].next = '1.4.0-rc.1'; } } }],
    ['no dist-tag', ['C06'], { run: { tag: '' } }],
    ['prerelease under latest', ['C06'], { run: { tag: 'latest' } }],
    ['version-like dist-tag', ['C06'], { run: { tag: '1.4.0' } }],
    ['unknown dist-tag', ['C06'], { run: { tag: 'rc' } }],
    ['latest moved ahead', ['C06'], { mutate: { snapshots: (s) => { s['client-api'].view['dist-tags'].latest = '1.5.0'; s['client-api'].versions.push('1.5.0'); } } }],
    ['packages disagree on latest', ['C06'], { mutate: { snapshots: (s) => { s['js-upload-api'].view['dist-tags'].latest = '0.9.0'; } } }],
    ['next is already ahead', ['C06'], { mutate: { snapshots: (s) => { s['node-api'].view['dist-tags'].next = '1.4.0-rc.5'; s['node-api'].versions.push('1.4.0-rc.5'); } } }],
    ['snapshot is missing a package', ['C07'], { mutate: { snapshots: (s) => { delete s['node-api'].view; } } }],
    ['snapshot latest is not in its versions', ['C07'], { mutate: { snapshots: (s) => { s['js-upload-api'].versions = ['0.9.0']; } } }],
];

for (const [label, expected, spec] of CASES) {
    test(`fails exactly ${expected.join(',')}: ${label}`, () => {
        const result = run(fixture({ mutate: spec.mutate }), spec.run);
        assert.equal(result.pass, false);
        assert.deepEqual(failedIds(result), [...expected].sort(), JSON.stringify(result.findings));
    });
}

test('a stable release cannot use next, and a prerelease cannot use latest or backport', () => {
    const stable = fixture({ version: '1.4.0' });
    assert.deepEqual(failedIds(run(stable, { tag: 'next' })), ['C06']);
    for (const tag of ['latest', 'backport']) assert.deepEqual(failedIds(run(fixture(), { tag })), ['C06'], tag);
});

test('CLI exits 0 on pass, 1 on findings, 2 on bad usage, and writes the report', () => {
    const fx = fixture();
    const out = join(fx.dir, 'report.json');
    const pass = spawnSync('node', [script, '--tarballs', fx.tarballs, '--version', fx.version, '--tag', 'next', '--lock', fx.lock, '--registry-snapshot', fx.registry, '--preserve-latest', fx.latest, '--out', out], { encoding: 'utf8' });
    assert.equal(pass.status, 0, pass.stderr);
    assert.match(pass.stdout, /Release preflight PASS: four tarballs at 1\.4\.0-rc\.1 for dist-tag next\./);
    assert.equal(JSON.parse(readFileSync(out, 'utf8')).pass, true);
    const bad = spawnSync('node', [script, '--tarballs', fx.tarballs, '--version', fx.version, '--tag', 'latest'], { encoding: 'utf8' });
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /FAIL C06 prerelease 1\.4\.0-rc\.1 must use dist-tag next, not latest/);
    const usage = spawnSync('node', [script, '--tag'], { encoding: 'utf8' });
    assert.equal(usage.status, 2);
});

// Fail-closed lock provenance: unknown evidence is a finding, never a pass.
const lockCases = (name) => {
    const fx = fixture();
    const { byName, candidate } = loadTarballs(fx.tarballs);
    return { fx, byName, candidate, check: (lockText, overrides = {}) => {
        const path = join(fx.dir, `${name}.json`);
        writeFileSync(path, lockText);
        return checkLockProvenance({ lock: path, byName, candidate, expected: NAMES, ...overrides });
    } };
};

test('checkLockProvenance rejects a lock that parses but is not a lockfile', () => {
    const { check } = lockCases('shapes');
    for (const text of ['null', '[]', '0', '"x"', 'true', '{}', '{"packages":null}', '{"packages":[]}', '{"packages":"x"}', '{"lockfileVersion":1,"dependencies":{}}', '{"packages":{"node_modules/x":{}}}']) {
        const findings = check(text);
        assert.ok(findings.length > 0, `lock ${text} must be rejected`);
        assert.ok(findings.every((finding) => finding.id === 'C04'), text);
    }
    assert.ok(check('not json').some((finding) => /cannot read lock/.test(finding.message)));
});

test('checkLockProvenance rejects an unknown candidate version, an empty expected list and a missing, duplicated or unreadable artifact', () => {
    const { fx, byName, candidate, check } = lockCases('artifacts');
    const good = readFileSync(fx.lock, 'utf8');
    assert.deepEqual(check(good), []);
    assert.match(check(good, { candidate: null })[0].message, /no single candidate version/);
    assert.match(check(good, { expected: [] })[0].message, /no expected packages/);
    const missing = new Map(byName);
    missing.delete(CLIENT);
    assert.ok(check(good, { byName: missing }).some((finding) => finding.message.includes(`no tarball for expected package ${CLIENT}`)));
    assert.deepEqual(check(good, { expected: [UPLOAD] }), [], 'a subset consumer that installed one package still passes');
    assert.throws(() => loadTarballs(join(fx.dir, 'does-not-exist')), /ENOENT|cannot read/);
    writeFileSync(join(fx.tarballs, 'graphistry-junk-1.0.0.tgz'), 'not a tarball');
    assert.throws(() => loadTarballs(fx.tarballs), /cannot read package\/package\.json/);
    rmSync(join(fx.tarballs, 'graphistry-junk-1.0.0.tgz'));
    writeFileSync(join(fx.tarballs, 'graphistry-client-api-0.0.1.tgz'), readFileSync(join(fx.tarballs, `graphistry-client-api-${fx.version}.tgz`)));
    assert.throws(() => loadTarballs(fx.tarballs), /ambiguous: more than one tarball for @graphistry\/client-api/);
});
