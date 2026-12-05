import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';

const here = dirname(fileURLToPath(import.meta.url));
const workflowPath = resolve(here, '../../../.github/workflows/release-candidate.yml');
const workflow = load(await readFile(workflowPath, 'utf8'));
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
requiredGate(normalize(publish.if));
requiredGate(normalize(smoke.if));
assert.match(normalize(smoke.if), /needs\.publish\.result == 'success'/);

const firstRunStep = publish.steps.find((step) => step.run);
assert.match(firstRunStep.name, /Guard publish trigger/);
assert.match(firstRunStep.run, /GITHUB_EVENT_NAME/);
assert.match(firstRunStep.run, /GITHUB_REF/);
assert.match(firstRunStep.run, /GITHUB_SHA/);
const registrySetup = publish.steps.find((step) => step.uses === 'actions/setup-node@v4' && step.with?.['registry-url']);
assert.equal(registrySetup?.with['registry-url'], 'https://registry.npmjs.org', 'publish must configure npm registry-scoped token auth');

const digestStep = publish.steps.find((step) => step.name === 'Identify exact package artifact digests');
assert.ok(digestStep, 'publish job must identify the exact tarballs');
assert.match(digestStep.run, /sha256sum/);

const consumerRun = consumers.steps.find((step) => String(step.run || '').includes('run-packed-differential.sh'));
assert.ok(consumerRun, 'candidate-consumers must run the packed differential producer');
assert.equal(consumerRun.env.A5_REPORT_PATH, '${{ runner.temp }}/a5-differential.json');
assert.equal(consumerRun.env.A5_REQUIRE_STRICT_REPORT, '1', 'candidate-consumers must reject discovery-mode reports');
const upload = consumers.steps.find((step) => step.uses === 'actions/upload-artifact@v4' && step.with?.name === 'a5-differential-report');
assert.ok(upload, 'candidate-consumers must upload the differential report');
assert.equal(upload.with.path, '${{ runner.temp }}/a5-differential.json');
assert.equal(upload.with['if-no-files-found'], 'error');
assert.equal(upload.if, undefined, 'differential report upload must run only after successful producer and consumer steps');
assert.ok(live.needs.includes('candidate-consumers'), 'candidate-live must wait for the report producer job');
assert.ok(live.steps.some((step) => step.uses === 'actions/download-artifact@v4' && step.with?.name === 'a5-differential-report'), 'candidate-live must download the report artifact');
const liveRun = live.steps.find((step) => String(step.run || '').includes('run-live.mjs'));
assert.equal(liveRun.env.A5_DIFFERENTIAL_REPORT, '${{ runner.temp }}/a5-differential.json');
assert.equal(liveRun.env.A5_REQUIRE_DIFFERENTIAL_REPORT, '1', 'release browser jobs must fail closed without a strict report');

console.log('Release publish workflow policy passed.');
