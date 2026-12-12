import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { assertGraphLoaded, assertNoRouteErrors, captureAndFinalizeOutcome, storybookGateExitCode } from './support/storybook-assertions.mjs';

test('graph gate rejects a missing or unloaded visualization', () => {
  assert.throws(() => assertGraphLoaded({ id: 'vanilla-story', graphFrameCount: 0, loadedFrameCount: 0 }), /no visible graph iframe/);
  assert.throws(() => assertGraphLoaded({ id: 'vanilla-story', graphFrameCount: 1, loadedFrameCount: 0 }), /loaded 0 of 1/);
  assert.doesNotThrow(() => assertGraphLoaded({ id: 'vanilla-story', graphFrameCount: 1, loadedFrameCount: 1 }));
});

test('index gate rejects browser errors even when route inventory exists', () => {
  assert.throws(() => assertNoRouteErrors({ id: 'index', errors: ['console: planted error'], externalBlocked: [] }), /index recorded browser errors/);
  assert.throws(() => assertNoRouteErrors({ id: 'index', errors: [], externalBlocked: ['https://bad.invalid/'] }), /external requests were blocked/);
  assert.doesNotThrow(() => assertNoRouteErrors({ id: 'index', errors: [], externalBlocked: [] }));
});

test('screenshot-time browser errors fail the route, aggregate, and gate exit code', async () => {
  const outcome = { id: 'capture-control', errors: [], externalBlocked: [], passed: false };
  await captureAndFinalizeOutcome(outcome, async () => {
    outcome.errors.push('console: planted during screenshot');
  });
  assert.equal(outcome.passed, false);
  const report = { passed: [outcome].every((route) => route.passed) };
  assert.equal(report.passed, false);
  assert.equal(storybookGateExitCode(report), 1);
});

test('public postdeploy smoke is limited to upstream pushes on master', async () => {
  const workflow = await readFile(new URL('../../../.github/workflows/storybook.yml', import.meta.url), 'utf8');
  const job = workflow.match(/post-deploy-smoke:\n\s+if: ([^\n]+)/);
  assert.ok(job, 'postdeploy job and condition exist');
  const normalizedGuard = job[1].trim().replace(/\s+/g, ' ');
  assert.equal(normalizedGuard,
    "github.event_name == 'push' && github.ref == 'refs/heads/master' && github.repository == 'graphistry/graphistry-js'",
    'all three upstream-only clauses must remain joined by strict conjunctions');
  const shouldRun = ({ event, ref, repository }) => event === 'push'
    && ref === 'refs/heads/master'
    && repository === 'graphistry/graphistry-js';
  assert.equal(shouldRun({ event: 'push', ref: 'refs/heads/master', repository: 'graphistry/graphistry-js' }), true);
  assert.equal(shouldRun({ event: 'push', ref: 'refs/heads/master', repository: 'fork/graphistry-js' }), false);
  assert.equal(shouldRun({ event: 'pull_request', ref: 'refs/heads/master', repository: 'graphistry/graphistry-js' }), false);
  assert.equal(shouldRun({ event: 'push', ref: 'refs/heads/feature', repository: 'graphistry/graphistry-js' }), false);
});
