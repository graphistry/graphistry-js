// The real resolver script, spawned with the environment the workflow gives it. Versions are synthetic (majors 0 and 1).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import { deriveDistTag } from '../../../tools/release-gate.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const script = resolve(here, '../../../tools/resolve-candidate.mjs');
const dir = mkdtempSync(join(tmpdir(), 'resolve-candidate-'));
const manifest = join(dir, 'package.json');
writeFileSync(manifest, JSON.stringify({ name: 'x', version: '0.9.3' }));

const resolveWith = (env) => {
    const result = spawnSync('node', [script, '--manifest', manifest], { encoding: 'utf8', env: { PATH: process.env.PATH, ...env } });
    return { status: result.status, version: result.stdout.trim(), stderr: result.stderr };
};
const pr = (headRef) => resolveWith({ GITHUB_EVENT_NAME: 'pull_request', GITHUB_HEAD_REF: headRef });
const dispatch = (version) => resolveWith({ GITHUB_EVENT_NAME: 'workflow_dispatch', REQUESTED_VERSION: version });
const tagFor = (version) => deriveDistTag(version, '0.9.3');

test('dispatch uses the typed SemVer version, stable or prerelease', () => {
    assert.deepEqual([dispatch('1.4.0').status, dispatch('1.4.0').version], [0, '1.4.0']);
    const rc = dispatch(' 1.4.0-rc.1 ');
    assert.deepEqual([rc.status, rc.version], [0, '1.4.0-rc.1']);
    assert.equal(tagFor(rc.version), 'next');
    assert.equal(tagFor(dispatch('1.4.0').version), 'latest');
});

test('dispatch fails closed on a missing or invalid version', () => {
    for (const bad of ['', '   ', '1.4', 'v1.4.0', '1.4.0+build.7', '1.4.0-01', '1.4.0-', 'latest']) {
        const result = dispatch(bad);
        assert.equal(result.status, 2, `"${bad}" must be rejected`);
        assert.equal(result.version, '');
        assert.match(result.stderr, /Candidate version is missing|not valid semver|build metadata/);
    }
});

test('a release branch keeps the SemVer prerelease suffix, so an rc exercises next', () => {
    const stable = pr('release/1.4.0');
    assert.deepEqual([stable.status, stable.version, tagFor(stable.version)], [0, '1.4.0', 'latest']);
    for (const [branch, expected] of [['release/1.4.0-rc.1', '1.4.0-rc.1'], ['release/1.4.0-rc.1/fix-docs', '1.4.0-rc.1'], ['release/1.4.0/fix-docs', '1.4.0'], ['release/1.4.0-beta', '1.4.0-beta']]) {
        const result = pr(branch);
        assert.deepEqual([result.status, result.version], [0, expected], branch);
    }
    assert.equal(tagFor(pr('release/1.4.0-rc.1').version), 'next');
});

test('a release branch with an invalid prerelease fails closed instead of being reinterpreted', () => {
    for (const branch of ['release/1.4.0-01', 'release/1.4.0-rc..1']) {
        const result = pr(branch);
        assert.equal(result.status, 2, branch);
        assert.match(result.stderr, /not valid semver/);
    }
});

test('a release ref whose first segment looks like a version but is not strictly valid fails closed', () => {
    for (const branch of ['release/1.4.0+build', 'release/1.4', 'release/v1.4.0', 'release/1.4.0-', 'release/1.4.0-rc.1+build', 'release/01.4.0', 'release/1.4.x', 'release/1.4.0.1', 'release/1.4/fix']) {
        const result = pr(branch);
        assert.equal(result.status, 2, `${branch} must not fall back to the manifest`);
        assert.equal(result.version, '');
        assert.match(result.stderr, /not valid semver|build metadata|Release branch/);
    }
});

test('ordinary non-release branches and release/<non-version> names keep the manifest fallback', () => {
    for (const branch of ['', 'feature/x', 'my-release/1.4.0', 'releases/1.4.0', 'release/notes', 'release/next-docs', 'release', 'release/']) {
        const result = pr(branch);
        assert.deepEqual([result.status, result.version], [0, '0.9.3'], branch);
    }
});

test('a missing manifest version fails closed', () => {
    const empty = join(dir, 'empty.json');
    writeFileSync(empty, JSON.stringify({ name: 'x' }));
    const result = spawnSync('node', [script, '--manifest', empty], { encoding: 'utf8', env: { PATH: process.env.PATH, GITHUB_EVENT_NAME: 'pull_request', GITHUB_HEAD_REF: 'feature/x' } });
    assert.equal(result.status, 2);
    assert.match(result.stderr, /manifest has no version/);
});

test('the workflow step calls this resolver and keeps no private branch parsing', () => {
    const workflow = load(readFileSync(resolve(here, '../../../.github/workflows/release-candidate.yml'), 'utf8'));
    const step = workflow.jobs['candidate-pack'].steps.find((candidate) => candidate.id === 'versions');
    assert.match(step.run, /node tools\/resolve-candidate\.mjs --manifest projects\/js-upload-api\/package\.json/);
    assert.doesNotMatch(step.run, /BASH_REMATCH|GITHUB_HEAD_REF/, 'branch parsing must live in the tested resolver');
    assert.equal(step.env.REQUESTED_VERSION, '${{ inputs.version }}');
});
