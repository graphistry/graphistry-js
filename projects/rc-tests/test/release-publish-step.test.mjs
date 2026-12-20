// Runs the publish job's shell step from release-candidate.yml with a fake `npm` on PATH, so the
// idempotency and dist-tag rules are tested as written in the workflow. Versions are synthetic.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';

const here = dirname(fileURLToPath(import.meta.url));
const workflow = load(readFileSync(resolve(here, '../../../.github/workflows/release-candidate.yml'), 'utf8'));
const script = workflow.jobs.publish.steps.find((step) => String(step.run || '').includes('npm publish')).run;
const slugs = ['js-upload-api', 'client-api', 'client-api-react', 'node-api'];
const version = '1.4.0';

// Fake npm: `view <spec> <field>` answers from $FAKE_REGISTRY/<spec>__<field> with "/" replaced by
// "_" (missing file -> E404, or ECONNRESET when $FAKE_REGISTRY/network-error exists, or for one field when
// $FAKE_REGISTRY/error__<spec>__<field> exists); every call is
// logged to $FAKE_LOG.
const fakeNpm = `#!/usr/bin/env bash
if [[ "$1" == "--version" ]]; then echo fake; exit 0; fi
echo "$*" >> "$FAKE_LOG"
if [[ "$1" == "view" ]]; then
  file="$FAKE_REGISTRY/\${2//\\//_}__$3"
  if [[ -f "$FAKE_REGISTRY/error__\${2//\\//_}__$3" ]]; then echo "npm error code ECONNRESET" >&2; exit 1; fi
  if [[ -f "$file" ]]; then cat "$file"; exit 0; fi
  if [[ -f "$FAKE_REGISTRY/network-error" ]]; then echo "npm error code ECONNRESET" >&2; exit 1; fi
  echo "npm error code E404" >&2; exit 1
fi
exit 0
`;

function setup({ prerelease = false } = {}) {
    const root = mkdtempSync(join(tmpdir(), 'publish-step-'));
    const bin = join(root, 'bin');
    const registry = join(root, 'registry');
    const temp = join(root, 'runner-temp');
    mkdirSync(bin); mkdirSync(registry); mkdirSync(join(temp, 'rc-packages'), { recursive: true });
    writeFileSync(join(bin, 'npm'), fakeNpm);
    chmodSync(join(bin, 'npm'), 0o755);
    const candidate = prerelease ? `${version}-rc.1` : version;
    const integrity = {};
    for (const slug of slugs) {
        const file = join(temp, 'rc-packages', `graphistry-${slug}-${candidate}.tgz`);
        writeFileSync(file, `tarball ${slug}`);
        integrity[slug] = `sha512-${createHash('sha512').update(readFileSync(file)).digest('base64')}`;
    }
    return { bin, registry, temp, candidate, integrity, log: join(root, 'npm.log') };
}

function run(ctx, distTag) {
    const result = spawnSync('bash', ['-c', script], {
        cwd: resolve(here, '../../..'),
        encoding: 'utf8',
        env: { ...process.env, PATH: `${ctx.bin}:${process.env.PATH}`, RUNNER_TEMP: ctx.temp, CANDIDATE_VERSION: ctx.candidate, DIST_TAG: distTag, FAKE_REGISTRY: ctx.registry, FAKE_LOG: ctx.log },
    });
    let log = '';
    try { log = readFileSync(ctx.log, 'utf8'); } catch {}
    return { ...result, publishes: log.split('\n').filter((line) => line.startsWith('publish ')) };
}

const published = (ctx, slug, value) => writeFileSync(join(ctx.registry, `@graphistry_${slug}@${ctx.candidate}__dist.integrity`), `${value}\n`);
const distTag = (ctx, slug, tag, value) => writeFileSync(join(ctx.registry, `@graphistry_${slug}__dist-tags.${tag}`), `${value}\n`);
const files = (result) => result.publishes.map((line) => line.split(' ')[1].split('/').pop());

test('publishes every unpublished package with an explicit --tag in dependency order', () => {
    const ctx = setup();
    const result = run(ctx, 'latest');
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(files(result), slugs.map((slug) => `graphistry-${slug}-${version}.tgz`));
    for (const line of result.publishes) assert.match(line, /--access public --provenance --registry https:\/\/registry\.npmjs\.org --tag latest$/);
});

test('re-run after a partial publish skips packages published with the same integrity under the target dist-tag', () => {
    const ctx = setup();
    for (const slug of ['js-upload-api', 'client-api']) {
        published(ctx, slug, ctx.integrity[slug]);
        distTag(ctx, slug, 'latest', ctx.candidate);
    }
    const result = run(ctx, 'latest');
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Skipping @graphistry\/js-upload-api@1\.4\.0: already published with the tested integrity under dist-tag latest/);
    assert.deepEqual(files(result), [`graphistry-client-api-react-${version}.tgz`, `graphistry-node-api-${version}.tgz`]);
});

test('re-run of a prerelease skips identical packages only when next points at the candidate and latest does not', () => {
    const ctx = setup({ prerelease: true });
    for (const slug of ['js-upload-api', 'client-api']) {
        published(ctx, slug, ctx.integrity[slug]);
        distTag(ctx, slug, 'next', ctx.candidate);
        distTag(ctx, slug, 'latest', '1.3.9');
    }
    const result = run(ctx, 'next');
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(files(result), [`graphistry-client-api-react-${ctx.candidate}.tgz`, `graphistry-node-api-${ctx.candidate}.tgz`]);
    for (const line of result.publishes) assert.match(line, /--tag next$/);
});

test('fails closed when identical bytes are published but the target dist-tag is missing or wrong', () => {
    for (const [label, tags] of [['missing', {}], ['points at another version', { next: '1.3.9' }], ['points at a newer version', { next: '1.4.0-rc.9' }]]) {
        const ctx = setup({ prerelease: true });
        published(ctx, 'js-upload-api', ctx.integrity['js-upload-api']);
        for (const [tag, value] of Object.entries(tags)) distTag(ctx, 'js-upload-api', tag, value);
        const result = run(ctx, 'next');
        assert.equal(result.status, 1, label);
        assert.match(result.stderr, /already published with the tested integrity, but dist-tag next points at/, label);
        assert.deepEqual(result.publishes, [], `${label}: nothing may be published after the refusal`);
    }
});

test('fails closed when a prerelease was published as latest by an earlier attempt', () => {
    const ctx = setup({ prerelease: true });
    published(ctx, 'js-upload-api', ctx.integrity['js-upload-api']);
    distTag(ctx, 'js-upload-api', 'next', ctx.candidate);
    distTag(ctx, 'js-upload-api', 'latest', ctx.candidate);
    const result = run(ctx, 'next');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Prerelease @graphistry\/js-upload-api@1\.4\.0-rc\.1 is the latest dist-tag/);
    assert.deepEqual(result.publishes, []);
});

test('fails when a package is published with different bytes', () => {
    const ctx = setup();
    published(ctx, 'js-upload-api', ctx.integrity['js-upload-api']);
    distTag(ctx, 'js-upload-api', 'latest', ctx.candidate);
    published(ctx, 'client-api', 'sha512-different');
    const result = run(ctx, 'latest');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /@graphistry\/client-api@1\.4\.0 is published with integrity sha512-different/);
    assert.deepEqual(result.publishes, []);
});

test('fails closed on registry errors other than E404', () => {
    const ctx = setup();
    writeFileSync(join(ctx.registry, 'network-error'), '');
    const result = run(ctx, 'latest');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /ECONNRESET/);
    assert.deepEqual(result.publishes, []);
});

test('fails: missing or unexpected dist-tag, and a prerelease outside next', () => {
    for (const tag of ['', 'beta']) {
        const result = run(setup(), tag);
        assert.equal(result.status, 1, tag);
        assert.match(result.stderr, /dist-tag is missing or unexpected/);
        assert.deepEqual(result.publishes, []);
    }
    const pre = run(setup({ prerelease: true }), 'latest');
    assert.equal(pre.status, 1);
    assert.match(pre.stderr, /Prerelease 1\.4\.0-rc\.1 must publish under dist-tag next, not latest/);
    assert.deepEqual(pre.publishes, []);
    const ok = run(setup({ prerelease: true }), 'next');
    assert.equal(ok.status, 0, ok.stderr);
    assert.equal(ok.publishes.length, 4);
    for (const line of ok.publishes) assert.match(line, /--tag next$/);
});

test('re-checks dist-tag order right before each publish', () => {
    const ok = setup();
    for (const slug of slugs) distTag(ok, slug, 'latest', '1.3.9');
    const passed = run(ok, 'latest');
    assert.equal(passed.status, 0, passed.stderr);
    assert.equal(passed.publishes.length, 4);

    const raced = setup();
    distTag(raced, 'js-upload-api', 'latest', '1.3.9');
    distTag(raced, 'client-api', 'latest', '1.5.0');
    const failed = run(raced, 'latest');
    assert.equal(failed.status, 1);
    assert.match(failed.stderr, /dist-tag latest moved to 1\.5\.0 since the release gate ran/);
    assert.deepEqual(files(failed), [`graphistry-js-upload-api-${version}.tgz`], 'publishing stops at the package whose latest moved');

    const pre = setup({ prerelease: true });
    distTag(pre, 'js-upload-api', 'next', '1.4.0-rc.2');
    const nextRace = run(pre, 'next');
    assert.equal(nextRace.status, 1);
    assert.match(nextRace.stderr, /dist-tag next moved to 1\.4\.0-rc\.2/);
    assert.deepEqual(nextRace.publishes, []);
});

const lookupError = (ctx, slug, field) => writeFileSync(join(ctx.registry, `error__@graphistry_${slug}__${field}`), '');

test('a failed latest lookup for an identical prerelease halts instead of being read as no latest tag', () => {
    const ctx = setup({ prerelease: true });
    published(ctx, 'js-upload-api', ctx.integrity['js-upload-api']);
    distTag(ctx, 'js-upload-api', 'next', ctx.candidate);
    lookupError(ctx, 'js-upload-api', 'dist-tags.latest');
    const result = run(ctx, 'next');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /ECONNRESET/);
    assert.deepEqual(result.publishes, [], 'nothing may be published after an unknown latest tag');
    assert.doesNotMatch(result.stdout, /Skipping/, 'an unknown tag must not count as a pass');
});

test('a failed target-tag lookup for an identical package halts before any publish', () => {
    for (const [prerelease, tag] of [[false, 'latest'], [true, 'next']]) {
        const ctx = setup({ prerelease });
        published(ctx, 'js-upload-api', ctx.integrity['js-upload-api']);
        lookupError(ctx, 'js-upload-api', `dist-tags.${tag}`);
        const result = run(ctx, tag);
        assert.equal(result.status, 1, tag);
        assert.match(result.stderr, /ECONNRESET/, tag);
        assert.deepEqual(result.publishes, [], tag);
    }
});

test('a lookup error on a later package stops the run after only the earlier publishes', () => {
    const ctx = setup({ prerelease: true });
    published(ctx, 'client-api', ctx.integrity['client-api']);
    distTag(ctx, 'client-api', 'next', ctx.candidate);
    lookupError(ctx, 'client-api', 'dist-tags.latest');
    const result = run(ctx, 'next');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /ECONNRESET/);
    assert.deepEqual(files(result), [`graphistry-js-upload-api-${ctx.candidate}.tgz`], 'only the package before the unknown one may have been published');
});
