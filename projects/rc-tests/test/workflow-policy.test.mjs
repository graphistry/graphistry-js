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

const digestStep = publish.steps.find((step) => step.name === 'Identify exact package artifact digests');
assert.ok(digestStep, 'publish job must identify the exact tarballs');
assert.match(digestStep.run, /sha256sum/);

console.log('Release publish workflow policy passed.');
