// Lock provenance through the real path: a real `npm install` of synthetic packed tarballs into a fresh consumer, then the same
// assertLocalProvenance helper the packed-consumer scripts call. Registry fallback and nested duplicates are produced by npm itself
// against a loopback stub registry, so nothing leaves the machine. Versions are synthetic (majors 0 and 1).
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { assertLocalProvenance } from '../../compat-tests/lock-provenance.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = mkdtempSync(join(tmpdir(), 'lock-provenance-test-'));
const VERSION = '1.4.0-rc.1';
const SLUGS = ['js-upload-api', 'client-api', 'client-api-react', 'node-api'];
const edges = { 'client-api': ['js-upload-api'], 'client-api-react': ['client-api'], 'node-api': ['js-upload-api'] };
let counter = 0;

function makeTarball(dir, name, version, dependencies) {
    const stage = join(root, `stage-${counter += 1}`, 'package');
    mkdirSync(stage, { recursive: true });
    writeFileSync(join(stage, 'package.json'), JSON.stringify({ name, version, main: 'index.js', ...(dependencies ? { dependencies } : {}) }));
    writeFileSync(join(stage, 'index.js'), 'module.exports = {};\n');
    const file = join(dir, `${name.slice(1).replace('/', '-')}-${version}.tgz`);
    execFileSync('tar', ['-czf', file, '-C', dirname(stage), 'package']);
    return file;
}

function packDir(mutateDeps = {}) {
    const dir = join(root, `packs-${counter += 1}`);
    mkdirSync(dir);
    for (const slug of SLUGS) {
        const dependencies = Object.fromEntries((edges[slug] || []).map((dep) => [`@graphistry/${dep}`, VERSION]));
        makeTarball(dir, `@graphistry/${slug}`, VERSION, mutateDeps[slug] ? { ...dependencies, ...mutateDeps[slug] } : (Object.keys(dependencies).length ? dependencies : undefined));
    }
    return dir;
}

// Stub registry: serves packuments and tarballs for the listed package versions, and nothing else.
const served = new Map();
let server;
let registry;
before(async () => {
    server = createServer((request, response) => {
        const url = decodeURIComponent(request.url);
        const packument = /^\/(@graphistry\/[^/]+)$/.exec(url);
        if (packument && served.has(packument[1])) {
            const versions = served.get(packument[1]);
            const body = { name: packument[1], 'dist-tags': { latest: Object.keys(versions).at(-1) }, versions: {} };
            for (const [version, tarball] of Object.entries(versions)) {
                const bytes = readFileSync(tarball);
                const manifest = JSON.parse(execFileSync('tar', ['-xzOf', tarball, 'package/package.json']).toString());
                body.versions[version] = { ...manifest, dist: { tarball: `${registry}/-/${basename(tarball)}`, shasum: createHash('sha1').update(bytes).digest('hex'), integrity: `sha512-${createHash('sha512').update(bytes).digest('base64')}` } };
            }
            response.setHeader('content-type', 'application/json');
            return response.end(JSON.stringify(body));
        }
        const file = /^\/-\/(.+\.tgz)$/.exec(url);
        for (const versions of served.values()) for (const tarball of Object.values(versions)) if (file && basename(tarball) === file[1]) return response.end(readFileSync(tarball));
        response.statusCode = 404;
        response.end('{"error":"not found"}');
    });
    await new Promise((done) => server.listen(0, '127.0.0.1', done));
    registry = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());
const basename = (path) => path.split('/').pop();

// Async on purpose: the loopback registry lives in this process, so a synchronous spawn would deadlock it.
async function install(packs, slugs, label) {
    const consumer = join(root, `consumer-${counter += 1}`);
    mkdirSync(consumer);
    writeFileSync(join(consumer, 'package.json'), '{"private":true}');
    const files = slugs.map((slug) => join(packs, readdirSync(packs).find((file) => file.startsWith(`graphistry-${slug}-`))));
    const args = ['install', '--no-audit', '--no-fund', '--legacy-peer-deps', '--registry', registry, '--cache', join(root, 'npm-cache'), '--userconfig', join(root, 'npmrc'), ...files];
    const child = spawn('npm', args, { cwd: consumer, stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    const status = await new Promise((done) => child.on('close', done));
    assert.equal(status, 0, `${label}: npm install failed: ${stderr}`);
    return consumer;
}
const provenance = (consumer, packs, expected) => () => assertLocalProvenance({ cwd: consumer, packDir: packs, expected, label: 'test consumer' });

test('a fresh install of the four packed tarballs passes, and a two-package consumer passes with its own expected list', async () => {
    const packs = packDir();
    served.clear();
    const all = await install(packs, SLUGS, 'all four');
    assert.doesNotThrow(provenance(all, packs, SLUGS));
    const nodeOnly = await install(packs, ['node-api', 'js-upload-api'], 'node runtime');
    assert.doesNotThrow(provenance(nodeOnly, packs, ['node-api', 'js-upload-api']));
});

test('registry fallback: a package npm had to fetch from the registry is reported', async () => {
    const packs = packDir();
    served.clear();
    // The registry "has" the candidate packages too, so installing only the React wrapper pulls its internal dependencies from it.
    for (const slug of ['client-api', 'js-upload-api']) served.set(`@graphistry/${slug}`, { [VERSION]: join(packs, `graphistry-${slug}-${VERSION}.tgz`) });
    const consumer = await install(packs, ['client-api-react'], 'react only');
    const lock = JSON.parse(readFileSync(join(consumer, 'package-lock.json'), 'utf8'));
    assert.match(lock.packages['node_modules/@graphistry/client-api'].resolved, /^http:\/\/127\.0\.0\.1:\d+\//, 'the fixture must really make npm use the registry');
    assert.throws(provenance(consumer, packs, ['client-api-react', 'client-api', 'js-upload-api']), (error) => {
        assert.match(error.message, /@graphistry\/client-api resolved from "http:\/\/127\.0\.0\.1:\d+\/.*", not a local file: tarball \(registry fallback\)/);
        assert.match(error.message, /@graphistry\/js-upload-api resolved from "http:\/\/127\.0\.0\.1/);
        return true;
    });
    assert.doesNotThrow(provenance(consumer, packs, ['client-api-react']), 'the one package that really is local still passes on its own');
});

test('nested duplicate: a stale internal pin makes npm install a second copy from the registry', async () => {
    served.clear();
    const stale = '0.9.0';
    const packs = packDir({ 'client-api-react': { '@graphistry/client-api': stale } });
    const old = makeTarball(join(root), '@graphistry/client-api', stale);
    served.set('@graphistry/client-api', { [stale]: old });
    const consumer = await install(packs, SLUGS, 'stale pin');
    const lock = JSON.parse(readFileSync(join(consumer, 'package-lock.json'), 'utf8'));
    assert.ok(lock.packages['node_modules/@graphistry/client-api-react/node_modules/@graphistry/client-api'], 'npm must have nested the stale copy');
    assert.throws(provenance(consumer, packs, SLUGS), (error) => {
        assert.match(error.message, /nested duplicate node_modules\/@graphistry\/client-api-react\/node_modules\/@graphistry\/client-api@0\.9\.0/);
        return true;
    });
});

test('integrity mismatch: tarball bytes that changed after the install are reported', async () => {
    const packs = packDir();
    served.clear();
    const consumer = await install(packs, SLUGS, 'integrity');
    assert.doesNotThrow(provenance(consumer, packs, SLUGS));
    // Same file name, different bytes: what a rebuilt or swapped artifact in the pack directory would look like.
    const replaced = join(packs, `graphistry-client-api-${VERSION}.tgz`);
    const stage = join(root, `stage-${counter += 1}`);
    mkdirSync(stage);
    execFileSync('tar', ['-xzf', replaced, '-C', stage]);
    writeFileSync(join(stage, 'package', 'extra.txt'), 'changed\n');
    execFileSync('tar', ['-czf', replaced, '-C', stage, 'package']);
    assert.throws(provenance(consumer, packs, SLUGS), /@graphistry\/client-api integrity does not match the tarball/);
});

test('a missing lockfile fails instead of passing silently', () => {
    const packs = packDir();
    const empty = join(root, `empty-${counter += 1}`);
    mkdirSync(empty);
    assert.throws(provenance(empty, packs, SLUGS), /npm did not write package-lock\.json/);
});

test('every packed-consumer script verifies provenance right after its npm install and before its smoke checks', () => {
    const compat = resolve(here, '../../compat-tests');
    const cases = [
        ['consumer-smoke.mjs', "run('npm', ['install', '--no-audit', '--no-fund', '--legacy-peer-deps'], cwd);", 'verifySingleReact(cwd, expectedReactVersion);'],
        ['build-react-fixtures.mjs', "run('npm', ['install', '--no-audit', '--no-fund', '--legacy-peer-deps'], cwd);", 'verifySingleReact(cwd, expectedReactVersion);'],
        ['packed-smoke.mjs', "...tarballs, 'typescript@5.9.3'], consumer);", "const source = join(here, 'packed', kind"],
        ['node-runtime-smoke.mjs', "nodeApiTarball, uploadTarball, 'typescript@4.6.4'], consumer);", "const cjs = `"],
    ];
    for (const [file, installMarker, smokeMarker] of cases) {
        const source = readFileSync(join(compat, file), 'utf8');
        const install = source.indexOf(installMarker);
        const call = source.indexOf('assertLocalProvenance({', install);
        const smoke = source.indexOf(smokeMarker, install);
        assert.ok(install >= 0 && call > install, `${file} must verify lock provenance after its install`);
        assert.ok(smoke > call, `${file} must verify provenance before its smoke checks`);
        const importAt = source.indexOf("import { assertLocalProvenance } from './lock-provenance.mjs';");
        assert.ok(importAt >= 0 && importAt < source.indexOf('const here'), `${file} must import the helper at the top of the module, not inside a template`);
    }
});

test('the helper fails closed on an ambiguous or incomplete pack directory and keeps legitimate subset consumers working', async () => {
    const packs = packDir();
    served.clear();
    const consumer = await install(packs, SLUGS, 'subset');
    assert.doesNotThrow(provenance(consumer, packs, ['node-api', 'js-upload-api']), 'a consumer may expect fewer packages than the pack directory holds');
    writeFileSync(join(packs, 'graphistry-node-api-0.0.1.tgz'), readFileSync(join(packs, `graphistry-node-api-${VERSION}.tgz`)));
    assert.throws(provenance(consumer, packs, ['node-api']), /ambiguous: more than one tarball for @graphistry\/node-api/);
    const empty = join(root, `empty-packs-${counter += 1}`);
    mkdirSync(empty);
    assert.throws(provenance(consumer, empty, ['node-api']), /no single candidate version|no tarball for expected package/);
    assert.throws(provenance(consumer, packDir(), []), /no expected packages/);
});
