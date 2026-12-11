// Release gate logic against a local stub registry. Versions here are synthetic (majors 0 and 1) and
// never name a real @graphistry release.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { changelogHasHeading, compareVersions, deriveDistTag, parseVersion, runChecks, tarballIntegrity } from '../../../tools/release-gate.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const gateScript = resolve(here, '../../../tools/release-gate.mjs');
const work = mkdtempSync(join(tmpdir(), 'release-gate-test-'));
const changelog = join(work, 'CHANGELOG.md');
writeFileSync(changelog, '# Change Log\n\n## Dev\n\n## 1.1.0 - 2026-01-01\n\n## 0.9.3\n');

// Stub registry: every package has 0.9.3 and 1.0.0 published with latest 1.0.0; node-api also has
// 1.1.0, so a version present in only one of the four packages is still caught.
const published = { '0.9.3': {}, '1.0.0': {} };
let server;
let registry;
let failNext = false;
before(async () => {
    server = createServer((request, response) => {
        if (failNext) { failNext = false; response.writeHead(503); response.end(); return; }
        const name = decodeURIComponent(request.url.slice(1));
        const versions = name === '@graphistry/node-api' ? { ...published, '1.1.0': {} } : published;
        response.writeHead(200, { 'content-type': 'application/json' });
        response.end(JSON.stringify({ name, 'dist-tags': { latest: '1.0.0' }, versions }));
    });
    await new Promise((done) => server.listen(0, '127.0.0.1', done));
    registry = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

let changelogCount = 0;
function writeChangelog(body) {
    const file = join(work, `CHANGELOG-${changelogCount += 1}.md`);
    writeFileSync(file, `# Change Log\n\n${body}`);
    return file;
}

test('semver parsing and precedence', () => {
    assert.deepEqual(parseVersion('1.0.0-rc.1').prerelease, ['rc', '1']);
    for (const bad of ['1.0', 'v1.0.0', '01.0.0', '1.0.0-', '1.0.0-01', '', 'latest']) assert.throws(() => parseVersion(bad), /not valid semver/, bad);
    assert.throws(() => parseVersion('1.0.0+build.1'), /build metadata/);
    const ordered = ['0.1.0-alpha', '0.1.0-alpha.1', '0.1.0-alpha.beta', '0.1.0-beta', '0.1.0-beta.2', '0.1.0-beta.11', '0.1.0-rc.1', '0.1.0', '0.1.1', '0.2.0', '0.10.0', '1.0.0'];
    for (let index = 1; index < ordered.length; index += 1) {
        assert.equal(compareVersions(ordered[index - 1], ordered[index]), -1, `${ordered[index - 1]} < ${ordered[index]}`);
        assert.equal(compareVersions(ordered[index], ordered[index - 1]), 1);
    }
    assert.equal(compareVersions('0.1.0', '0.1.0'), 0);
});

test('dist-tag derivation', () => {
    assert.equal(deriveDistTag('1.1.0-rc.1', '1.0.0'), 'next');
    assert.equal(deriveDistTag('0.9.4', '1.0.0'), 'backport');
    assert.equal(deriveDistTag('1.0.1', '1.0.0'), 'latest');
    assert.equal(deriveDistTag('0.0.1', null), 'latest');
});

test('changelog heading', () => {
    const text = readFileSync(changelog, 'utf8');
    assert.equal(changelogHasHeading(text, '1.1.0'), true);
    assert.equal(changelogHasHeading(text, '1.1.0-rc.2'), true, 'a prerelease may use its release heading');
    assert.equal(changelogHasHeading(text, '1.1.1'), false);
    assert.equal(changelogHasHeading(text, '1.2.0-rc.2'), false);
    assert.equal(changelogHasHeading('## [1.2.0] - date\n', '1.2.0'), true);
    assert.equal(changelogHasHeading('## 1.2.00\n', '1.2.0'), false);
    assert.equal(changelogHasHeading('### 1.2.0\n', '1.2.0'), false, 'only a level-2 release heading counts');
});

test('a new release passes and derives its tag', async () => {
    const result = await runChecks({ version: '1.1.0-rc.1', changelog, registry });
    assert.deepEqual(result.failures, []);
    assert.equal(result.distTag, 'next');
    assert.equal(result.latest, '1.0.0');
    const backport = await runChecks({ version: '0.9.4', changelog: writeChangelog('## 0.9.4\n'), registry });
    assert.deepEqual(backport.failures, []);
    assert.equal(backport.distTag, 'backport');
});

test('fails: version already published by any package', async () => {
    const result = await runChecks({ version: '1.0.0', changelog: writeChangelog('## 1.0.0\n'), registry });
    assert.equal(result.failures.filter((line) => /already published/.test(line)).length, 4);
    const one = await runChecks({ version: '1.1.0', changelog, registry });
    assert.deepEqual(one.failures, ['@graphistry/node-api@1.1.0 is already published; pick an unpublished version.']);
});

test('fails: missing changelog heading', async () => {
    const result = await runChecks({ version: '1.3.0', changelog, registry });
    assert.equal(result.failures.length, 1);
    assert.match(result.failures[0], /has no "## 1\.3\.0" heading/);
});

test('fails: prerelease without the next tag, and tag mismatches', async () => {
    const pre = await runChecks({ version: '1.1.0-rc.1', tag: 'latest', changelog, registry });
    assert.ok(pre.failures.some((line) => /must publish under dist-tag next, not "latest"/.test(line)));
    const mismatch = await runChecks({ version: '0.9.4', tag: 'latest', changelog: writeChangelog('## 0.9.4\n'), registry });
    assert.deepEqual(mismatch.failures, ['Requested dist-tag "latest" does not match the derived dist-tag "backport" (current latest 1.0.0).']);
    const unknown = await runChecks({ version: '1.3.0', tag: 'beta', changelog: writeChangelog('## 1.3.0\n'), registry });
    assert.match(unknown.failures[0], /not one of latest, next, backport/);
});

test('fails: invalid semver, and registry errors fail closed', async () => {
    const invalid = await runChecks({ version: '1.3', changelog, registry });
    assert.match(invalid.failures[0], /not valid semver/);
    failNext = true;
    await assert.rejects(runChecks({ version: '1.3.0', changelog: writeChangelog('## 1.3.0\n'), registry }), /HTTP 503/);
});

// The stub registry runs in this process, so the CLI must run asynchronously (spawnSync would block it).
function runCli(args) {
    return new Promise((done) => {
        const child = spawn(process.execPath, [gateScript, ...args]);
        let stdout = '';
        let stderr = '';
        child.stdout.on('data', (chunk) => { stdout += chunk; });
        child.stderr.on('data', (chunk) => { stderr += chunk; });
        child.on('close', (status) => done({ status, stdout, stderr }));
    });
}

test('CLI writes outputs on success and exits 1 on a gate failure', async () => {
    const output = join(work, 'github-output');
    writeFileSync(output, '');
    const ok = await runCli(['check', '--version', '1.0.1', '--changelog', writeChangelog('## 1.0.1\n'), '--registry', registry, '--github-output', output]);
    assert.equal(ok.status, 0, ok.stderr);
    assert.equal(readFileSync(output, 'utf8'), 'dist_tag=latest\ncurrent_latest=1.0.0\n');
    const bad = await runCli(['check', '--version', '1.0.0', '--changelog', changelog, '--registry', registry, '--github-output', output]);
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /Release gate FAILED/);
    assert.equal(readFileSync(output, 'utf8'), 'dist_tag=latest\ncurrent_latest=1.0.0\n', 'a failed gate writes no outputs');
    const tarball = join(work, 'x.tgz');
    writeFileSync(tarball, 'bytes');
    const integrity = await runCli(['integrity', tarball]);
    assert.equal(integrity.stdout.trim(), tarballIntegrity(tarball));
    assert.match(integrity.stdout, /^sha512-[A-Za-z0-9+/]+=*\n$/);
});
