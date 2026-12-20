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
// Test discovery: CI runs only test:workflow-policy, which names its test files explicitly, so a new *.test.mjs that is not listed would never run.
const packageScripts = JSON.parse(await readFile(resolve(here, '../package.json'), 'utf8')).scripts;
for (const file of (await readdir(here)).filter((name) => name.endsWith('.test.mjs'))) {
    assert.ok(packageScripts['test:workflow-policy'].includes(`test/${file}`), `rc-tests/test/${file} must be listed in the test:workflow-policy script that CI runs`);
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

// Release safeguards: a prerelease can never fall back to npm's default latest tag, and the gate and preflight run before any publish.
const pack = workflow.jobs['candidate-pack'];
const publishCalls = publishStep.run.match(/npm publish[^\n]*/g) || [];
assert.ok(publishCalls.length > 0, 'publish step must call npm publish');
for (const call of publishCalls) assert.match(call, /--tag "\$DIST_TAG"$/, `every npm publish must pass the gate-derived dist-tag explicitly: ${call}`);
assert.equal(publishStep.env?.DIST_TAG, '${{ needs.candidate-pack.outputs.dist_tag }}', 'publish must use the dist-tag derived by the release gate');
assert.match(publishStep.run, /Prerelease .* must publish under dist-tag next/, 'publish must refuse a prerelease outside next');
assert.match(publishStep.run, /release-gate\.mjs order/, 'publish must re-check dist-tag order right before publishing');
assert.equal(pack.outputs?.dist_tag, '${{ steps.gates.outputs.dist_tag }}', 'candidate-pack must expose the derived dist-tag');
const gateStep = pack.steps.find((step) => step.id === 'gates');
assert.ok(gateStep, 'candidate-pack must run the release gate');
assert.match(gateStep.run, /tools\/release-gate\.mjs check/);
assert.match(gateStep.env.GATE_MODE, /github\.event_name == 'workflow_dispatch' && inputs\.enable_publish == true && 'publish' \|\| 'dry-run'/, 'only a publish dispatch runs the gate in publish mode');
assert.ok(pack.steps.indexOf(gateStep) < pack.steps.findIndex((step) => String(step.run || '').includes('pack-public-packages.sh')), 'the gate must run before packing');
const packPreflight = pack.steps.find((step) => String(step.run || '').includes('release-preflight.mjs'));
assert.ok(packPreflight, 'candidate-pack must preflight the packed tarballs');
assert.equal(packPreflight.env?.DIST_TAG, '${{ steps.gates.outputs.dist_tag }}');
assert.ok(pack.steps.indexOf(packPreflight) < pack.steps.findIndex((step) => step.uses === 'actions/upload-artifact@v7'), 'preflight must run before the tarballs are uploaded');
for (const [label, step] of [['candidate-pack', packPreflight], ['publish', publish.steps.find((step) => String(step.run || '').includes('release-preflight.mjs'))]]) {
    assert.match(step.run, /--tarballs "\$RUNNER_TEMP\/rc-packages" --version "\$CANDIDATE_VERSION" --tag "\$DIST_TAG"$/, `${label} preflight must check the candidate version and the derived dist-tag`);
}
const publishPreflight = publish.steps.find((step) => String(step.run || '').includes('release-preflight.mjs'));
assert.ok(publishPreflight, 'publish must preflight the exact downloaded tarballs');
assert.ok(publish.steps.indexOf(publishPreflight) < publish.steps.indexOf(publishStep), 'preflight must run before npm publish');
const publishCheckout = publish.steps.find((step) => step.uses === 'actions/checkout@v7');
assert.equal(publishCheckout?.with?.['persist-credentials'], false, 'publish checkout must not persist credentials');
assert.equal(publish.concurrency?.['cancel-in-progress'], false, 'a running publish must never be cancelled');

const digestStep = publish.steps.find((step) => step.name === 'Identify exact package artifact digests');
assert.ok(digestStep, 'publish job must identify the exact tarballs');
assert.match(digestStep.run, /sha256sum/);

const consumerRun = consumers.steps.find((step) => String(step.run || '').includes('run-packed-differential.sh'));
assert.ok(consumerRun, 'candidate-consumers must run the packed differential producer');
assert.equal(consumerRun.env.A5_REPORT_PATH, '${{ runner.temp }}/a5-differential.json');
assert.equal(consumerRun.env.A5_REQUIRE_STRICT_REPORT, '1', 'candidate-consumers must reject discovery-mode reports');
const upload = consumers.steps.find((step) => step.uses === 'actions/upload-artifact@v7' && step.with?.name === 'a5-differential-report');
assert.ok(upload, 'candidate-consumers must upload the differential report');
assert.equal(upload.with.path, '${{ runner.temp }}/a5-differential.json');
assert.equal(upload.with['if-no-files-found'], 'error');
assert.equal(upload.if, undefined, 'differential report upload must run only after successful producer and consumer steps');
assert.ok(live.needs.includes('candidate-consumers'), 'candidate-live must wait for the report producer job');
assert.ok(live.steps.some((step) => step.uses === 'actions/download-artifact@v8' && step.with?.name === 'a5-differential-report'), 'candidate-live must download the report artifact');
const liveRun = live.steps.find((step) => String(step.run || '').includes('run-live.mjs'));
assert.equal(liveRun.env.A5_DIFFERENTIAL_REPORT, '${{ runner.temp }}/a5-differential.json');
assert.equal(liveRun.env.A5_REQUIRE_DIFFERENTIAL_REPORT, '1', 'release browser jobs must fail closed without a strict report');

console.log('Release publish workflow policy passed.');
