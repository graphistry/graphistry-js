import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';

const here = dirname(fileURLToPath(import.meta.url));
const workflowPath = resolve(here, '../../../.github/workflows/release-candidate.yml');
const workflow = load(await readFile(workflowPath, 'utf8'));
const workflowDir = resolve(here, '../../../.github/workflows');
const actionMajors = { 'actions/checkout': 7, 'actions/setup-node': 7, 'actions/upload-artifact': 7, 'actions/download-artifact': 8 };
for (const file of await readdir(workflowDir)) {
    if (!file.endsWith('.yml')) continue;
    const source = await readFile(resolve(workflowDir, file), 'utf8');
    for (const [action, major] of Object.entries(actionMajors)) {
        for (const match of source.matchAll(new RegExp('uses:\\s*' + action.replace('/', '\\/') + '@v(\\d+)', 'g'))) {
            assert.equal(Number(match[1]), major, `${file} must use ${action}@v${major}`);
        }
    }
}
const publish = workflow.jobs.publish;
const smoke = workflow.jobs['post-publish-smoke'];
const consumers = workflow.jobs['candidate-consumers'];
const live = workflow.jobs['candidate-live'];
const normalize = (condition) => String(condition).replace(/\s+/g, ' ');
const requiredGate = (condition) => {
    assert.match(condition, /github\.event_name == 'workflow_dispatch'/);
    assert.match(condition, /inputs\.enable_publish == true/);
    assert.match(condition, /vars\.NPM_RELEASE_ENABLED == 'true'/);
    assert.match(condition, /github\.ref == 'refs\/heads\/master'/);
    assert.match(condition, /startsWith\(github\.ref, 'refs\/heads\/release\/'\)/);
};

assert.equal(publish.environment.name, 'npm-release');
assert.equal(publish.permissions?.contents, 'read', 'publish must keep contents read-only');
assert.equal(publish.permissions?.['id-token'], 'write', 'publish must request id-token: write for npm OIDC Trusted Publishing');
requiredGate(normalize(publish.if));
requiredGate(normalize(smoke.if));
assert.match(normalize(smoke.if), /needs\.publish\.result == 'success'/);

const firstRunStep = publish.steps.find((step) => step.run);
assert.match(firstRunStep.name, /Guard publish trigger/);
assert.match(firstRunStep.run, /GITHUB_EVENT_NAME/);
assert.match(firstRunStep.run, /GITHUB_REF/);
assert.match(firstRunStep.run, /GITHUB_SHA/);
const nodeSetup = publish.steps.find((step) => step.uses === 'actions/setup-node@v7');
assert.equal(nodeSetup?.with?.['node-version'], 24, 'publish must use Node 24+ (npm >= 11.5.1) for OIDC Trusted Publishing');
assert.equal(nodeSetup?.with?.['registry-url'], undefined, 'publish must not configure static token registry-url auth alongside OIDC');

const publishStep = publish.steps.find((step) => String(step.run || '').includes('npm publish'));
assert.ok(publishStep, 'publish job must run npm publish');
assert.equal(publishStep.env?.NODE_AUTH_TOKEN, undefined, 'publish must not pass NODE_AUTH_TOKEN when using OIDC Trusted Publishing');
assert.doesNotMatch(JSON.stringify(publish), /NPM_TOKEN/, 'publish must not reference static NPM_TOKEN secret');
assert.match(publishStep.run, /--access public --provenance --registry https:\/\/registry\.npmjs\.org/);

const digestStep = publish.steps.find((step) => step.name === 'Identify exact package artifact digests');
assert.ok(digestStep, 'publish job must identify the exact tarballs');
assert.match(digestStep.run, /sha256sum/);

const consumerRun = consumers.steps.find((step) => String(step.run || '').includes('run-packed-differential.sh'));
assert.ok(consumerRun, 'candidate-consumers must run the packed differential producer');
assert.equal(consumerRun.env.A5_REPORT_PATH, '${{ runner.temp }}/a5-differential.json');
assert.equal(consumerRun.env.A5_REQUIRE_STRICT_REPORT, '1', 'candidate-consumers must reject discovery-mode reports');
const upload = consumers.steps.find((step) => step.uses === 'actions/upload-artifact@v7' && step.with?.name === 'a5-differential-report');
assert.ok(upload, 'candidate-consumers must upload the differential report');
assert.deepEqual(upload.with.path.trim().split('\n'), ['${{ runner.temp }}/a5-differential.json', '${{ runner.temp }}/a5-differential-*.json'], 'upload the report of every pinned baseline');
assert.equal(upload.with['if-no-files-found'], 'error');
assert.equal(upload.if, undefined, 'differential report upload must run only after successful producer and consumer steps');
assert.ok(live.needs.includes('candidate-consumers'), 'candidate-live must wait for the report producer job');
assert.ok(live.steps.some((step) => step.uses === 'actions/download-artifact@v8' && step.with?.name === 'a5-differential-report'), 'candidate-live must download the report artifact');
const liveRun = live.steps.find((step) => String(step.run || '').includes('run-live.mjs'));
assert.equal(liveRun.env.A5_REQUIRE_DIFFERENTIAL_REPORT, '1', 'release browser jobs must fail closed without a strict report');

// Release gates run before packing and feed the explicit dist-tag to publish and smoke.
const pack = workflow.jobs['candidate-pack'];
const packSteps = pack.steps;
const gateIndex = packSteps.findIndex((step) => String(step.run || '').includes('tools/release-gate.mjs check'));
const packIndex = packSteps.findIndex((step) => String(step.run || '').includes('tools/pack-public-packages.sh'));
assert.ok(gateIndex >= 0, 'candidate-pack must run the release gate');
assert.ok(packIndex > gateIndex, 'the release gate must run before packing');
const gate = packSteps[gateIndex];
assert.equal(gate.id, 'gates');
assert.match(gate.run, /--version "\$CANDIDATE_VERSION"/);
assert.match(gate.run, /--changelog CHANGELOG\.md/, 'the gate must require a CHANGELOG heading');
assert.match(gate.run, /--tag "\$\{REQUESTED_DIST_TAG:-\}"/, 'a requested dist-tag must be checked against the derived one');
assert.match(gate.run, /--github-output "\$GITHUB_OUTPUT"/);
assert.equal(gate.env.REQUESTED_DIST_TAG, '${{ inputs.dist_tag }}', 'pass dispatch inputs through env, never inline');
assert.equal(pack.outputs.dist_tag, '${{ steps.gates.outputs.dist_tag }}');
const gateSource = await readFile(resolve(here, '../../../tools/release-gate.mjs'), 'utf8');
for (const pattern of [/already published/, /'next'/, /'backport'/, /'latest'/, /changelogHasHeading/, /build metadata/]) {
    assert.match(gateSource, pattern, `release-gate.mjs must implement ${pattern}`);
}

// Baselines come from the pinned baselineRuns list, never from npm latest.
const workflowSource = await readFile(workflowPath, 'utf8');
assert.doesNotMatch(workflowSource, /npm view @graphistry\/client-api version/, 'release baselines must not float with npm latest');
const resolveStep = packSteps.find((step) => step.id === 'versions');
assert.match(resolveStep.run, /baselineRuns/, 'the live baseline must come from intended-diffs.json baselineRuns');
assert.match(resolveStep.run, /is not a pinned baselineRuns key/, 'an unpinned baseline override must fail');
const intendedDiffs = JSON.parse(await readFile(resolve(here, '../../compat-tests/intended-diffs.json'), 'utf8'));
const pinned = Object.keys(intendedDiffs.baselineRuns || {});
const semverParts = (value) => value.split(/[.-]/).slice(0, 3).map(Number);
const newest = [...pinned].sort((a, b) => {
    const [x, y] = [semverParts(a), semverParts(b)];
    return (y[0] - x[0]) || (y[1] - x[1]) || (y[2] - x[2]);
})[0];
assert.equal(pinned[0], newest, 'the first baselineRuns key is the default live baseline and must be the newest pinned baseline');
assert.equal(pack.outputs.differential_report, '${{ steps.versions.outputs.differential_report }}');
assert.equal(liveRun.env.A5_DIFFERENTIAL_REPORT, '${{ runner.temp }}/${{ needs.candidate-pack.outputs.differential_report }}');
assert.equal(consumerRun.env.BASELINE_VERSION, '${{ needs.candidate-pack.outputs.baseline_version }}');

// Gate mode: only a publishing dispatch makes the publish-only checks fatal.
assert.equal(gate.env.GATE_MODE, "${{ github.event_name == 'workflow_dispatch' && inputs.enable_publish == true && 'publish' || 'dry-run' }}");
assert.match(gate.run, /--mode "\$GATE_MODE"/);
assert.match(gateSource, /mode === 'publish' \? failures : warnings/, 'only the publish-only checks may become warnings');

// Publish waits for every test job, and its condition cannot bypass a failed or cancelled dependency.
for (const job of ['candidate-pack', 'candidate-consumers', 'candidate-live', 'candidate-react-live']) {
    assert.ok(publish.needs.includes(job), `publish must need ${job}`);
}
for (const job of [publish, smoke]) assert.doesNotMatch(normalize(job.if), /always\(\)|cancelled\(\)|failure\(\)|success\(\)/, 'publish conditions must not override failed or cancelled needs');

// Release race: one publish at a time, never cancelled, and the dist-tag order is re-checked right
// before each npm publish.
assert.equal(publish.concurrency?.group, 'npm-publish-graphistry');
assert.equal(publish.concurrency?.['cancel-in-progress'], false, 'a running publish must never be cancelled');
const orderIndex = publishStep.run.indexOf('tools/release-gate.mjs order');
assert.ok(orderIndex > 0 && orderIndex < publishStep.run.indexOf('npm publish "$tarball"'), 'the dist-tag order re-check must run right before npm publish');
assert.match(publishStep.run, /current_tag "\$package" latest/);
assert.match(publishStep.run, /current_tag "\$package" next/);
assert.ok(publish.steps.some((step) => step.uses === 'actions/checkout@v7' && step.with?.['persist-credentials'] === false), 'publish checks out the release gate without persisted credentials');

// Publish passes the derived dist-tag explicitly and is idempotent per package.
assert.equal(publishStep.env.DIST_TAG, '${{ needs.candidate-pack.outputs.dist_tag }}');
assert.match(publishStep.run, /npm publish "\$tarball" --access public --provenance --registry https:\/\/registry\.npmjs\.org --tag "\$DIST_TAG"/);
assert.match(publishStep.run, /latest\|next\|backport\)/, 'publish must reject an unexpected dist-tag');
assert.match(publishStep.run, /must publish under dist-tag next/, 'publish must refuse a prerelease outside next');
assert.match(publishStep.run, /dist\.integrity/, 'publish must compare the published integrity before publishing');
assert.match(publishStep.run, /continue/, 'publish must skip a package already published with the same integrity');
assert.doesNotMatch(publishStep.run, /npm publish(?![^\n]*--tag)/, 'every npm publish must pass --tag');

// Post-publish smoke asserts dist-tags, provenance, integrity and imports against the tested tarballs.
const smokeRun = smoke.steps.find((step) => String(step.run || '').includes('post-publish-smoke.mjs'));
assert.equal(smokeRun.env.DIST_TAG, '${{ needs.candidate-pack.outputs.dist_tag }}');
assert.match(smokeRun.run, /--tag "\$DIST_TAG" --pack-dir "\$RUNNER_TEMP\/rc-packages"/);
assert.doesNotMatch(smokeRun.run, /--registry-checks-only|--imports-from-pack/, 'validation-only smoke modes must not run in the release workflow');
assert.ok(smoke.steps.some((step) => step.uses === 'actions/download-artifact@v8' && step.with?.name === 'rc-packages-${{ needs.candidate-pack.outputs.candidate_version }}'), 'smoke must download the tested tarballs to compare integrity');
const smokeSource = await readFile(resolve(here, '../post-publish-smoke.mjs'), 'utf8');
for (const pattern of [/dist-tags/, /'audit', 'signatures'/, /slsa\.dev\/provenance/, /dist\.integrity equals the tested tarball/, /'client-api-react\/hooks'/, /'client-api':/, /--input-type=module/]) {
    assert.match(smokeSource, pattern, `post-publish-smoke.mjs must check ${pattern}`);
}

// Required status checks: ci.yml must keep rendering every committed required check name.
const required = JSON.parse(await readFile(resolve(here, '../../../.github/required-checks.json'), 'utf8'));
assert.deepEqual([...required.checks].sort(), [
    'React react16-14', 'React react17', 'React react18-strict', 'React react19',
    'artifact-unit-differential', 'build-pack', 'ci (22)', 'ci (26)', 'consumer-apps', 'stub-browser',
].sort(), 'required-checks.json lists exactly the ten required checks; change branch protection and this list together');
function renderJobNames(jobs) {
    const names = [];
    for (const [id, job] of Object.entries(jobs)) {
        const matrix = job.strategy?.matrix;
        const base = job.name ?? id;
        const keys = matrix ? Object.keys(matrix).filter((key) => key !== 'include' && key !== 'exclude') : [];
        if (!keys.length) { names.push(base); continue; }
        let combos = [{}];
        for (const key of keys) combos = combos.flatMap((combo) => matrix[key].map((value) => ({ ...combo, [key]: value })));
        const usesMatrix = /\$\{\{\s*matrix\./.test(base);
        for (const combo of combos) {
            const rendered = base.replace(/\$\{\{\s*matrix\.([\w-]+)\s*\}\}/g, (_, key) => String(combo[key]));
            names.push(usesMatrix ? rendered : `${rendered} (${keys.map((key) => combo[key]).join(', ')})`);
        }
    }
    return names;
}
assert.deepEqual(renderJobNames({ a: { strategy: { matrix: { n: [1, 2] } } }, b: { name: 'B ${{ matrix.f }}', strategy: { matrix: { f: ['x'] } } }, c: {} }), ['a (1)', 'a (2)', 'B x', 'c']);
const ci = load(await readFile(resolve(workflowDir, 'ci.yml'), 'utf8'));
const rendered = renderJobNames(ci.jobs);
for (const name of required.checks) assert.ok(rendered.includes(name), `ci.yml no longer renders required check "${name}" (rendered: ${rendered.join(', ')})`);

// Storybook deploys only from master, with the write permission the Pages push needs, and ignores
// screenshot asset tags.
const storybook = load(await readFile(resolve(workflowDir, 'storybook.yml'), 'utf8'));
const storybookPush = storybook.on?.push;
assert.ok(storybookPush, 'storybook.yml must trigger on push');
assert.ok(Array.isArray(storybookPush['tags-ignore']) && storybookPush['tags-ignore'].includes('screenshot-*'), "storybook.yml push must set tags-ignore: ['screenshot-*']");
assert.equal('tags' in storybookPush, false, 'storybook.yml cannot combine tags with tags-ignore');
assert.ok(Array.isArray(storybookPush.branches), 'storybook.yml must keep branch pushes when it filters tags');
const deployJobs = Object.entries(storybook.jobs).filter(([, job]) => job.steps.some((step) => /github-pages-deploy-action/.test(String(step.uses || ''))));
assert.ok(deployJobs.length > 0, 'storybook.yml must have a deploy job');
for (const [id, job] of deployJobs) {
    assert.equal(String(job.if).replace(/\s+/g, ' ').trim(), "github.ref == 'refs/heads/master'", `${id} must deploy only from master`);
    assert.equal(job.permissions?.contents, 'write', `${id} needs permissions: contents: write to push the docs branch`);
}
for (const [id, job] of Object.entries(storybook.jobs)) {
    if (deployJobs.some(([deployId]) => deployId === id)) continue;
    assert.notEqual(job.permissions?.contents, 'write', `${id} does not deploy and must not get contents: write`);
}

console.log('Release publish workflow policy passed.');
