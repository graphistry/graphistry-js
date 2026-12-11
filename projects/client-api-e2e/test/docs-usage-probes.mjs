import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const testDir = dirname(fileURLToPath(import.meta.url));
const packageRoot = resolve(testDir, '..');
const runner = resolve(testDir, 'docs-usage.mjs');
const evidenceRoot = resolve(process.env.DOCS_USAGE_PROBE_EVIDENCE_DIR || '/tmp/docs-usage-probes-' + process.pid);
const probes = ['redirect', 'hub-wss', 'worker', 'unknown-hub-error'];

for (const probe of probes) {
  const evidence = resolve(evidenceRoot, probe);
  await mkdir(evidence, { recursive: true });
  const env = { ...process.env, DOCS_USAGE_NETWORK_PROBE: probe, DOCS_USAGE_EVIDENCE_DIR: evidence };
  env.DOCS_USAGE_ONLY = '__network_probe_only__';
  const child = spawnSync(process.execPath, [runner, '--mode=pr', '--host=pages'], {
    cwd: packageRoot, env, stdio: 'inherit',
  });
  assert.notEqual(child.status, 0, probe + ' probe unexpectedly passed');
  if (child.error) throw child.error;
  const reportPath = resolve(evidence, 'pr-pages', 'docs-usage.json');
  const report = JSON.parse(await readFile(reportPath, 'utf8'));
  assert.equal(report.result, 'FAIL', probe + ' probe must fail policy classification');

  const thirdParty = [
    ...(report.thirdParty?.docsInitiated || []),
    ...(report.thirdParty?.vizInitiated || []),
  ];
  if (probe === 'redirect') {
    const record = thirdParty.find((item) => item.url.includes('third-party.invalid/network-policy-probe'));
    assert.ok(record, 'redirect probe records the third-origin hop');
    assert.equal(record.role, 'top', 'redirect probe records the top-frame role');
    assert.ok(record.redirectedFrom?.includes('/__network-policy/redirect'), 'redirect probe records its allowed-origin parent');
    assert.equal(record.kind, 'third', 'redirect hop is classified as third-origin');
    assert.equal(record.policyViolation, 'third-origin request forbidden', 'redirect hop carries the expected policy violation');
    assert.ok(report.requestFailures.some((item) => item.url === record.url && item.role === 'top'), 'redirect hop failure is recorded with its top-frame role');
  } else if (probe === 'hub-wss') {
    const record = thirdParty.find((item) => item.method === 'WEBSOCKET' && item.url.includes('/network-policy-probe'));
    assert.ok(record, 'Hub WebSocket probe is recorded');
    assert.equal(record.role, 'viz', 'WebSocket role comes from its initiating viz frame');
    assert.equal(record.policyViolation, 'real Hub WebSocket forbidden in PR mode');
  } else if (probe === 'worker') {
    const record = report.blockedThirdRequests.find((item) => item.step === 'network-policy/worker' && item.url.includes('/worker-probe'));
    assert.ok(record, 'dedicated-worker request is route-blocked');
    assert.equal(record.role, 'worker', 'dedicated-worker request is attributed to the worker');
  } else {
    const captured = report.vizReported.find((item) =>
      item.step === 'network-policy/unknown-hub-error' && item.console === true
      && item.frameRole === 'viz' && item.text.includes('P0120 planted unknown Hub-viz error'));
    assert.ok(captured, 'unknown-Hub probe goes through real console capture in the viz frame');
    assert.ok(report.newHubSignatures.some((item) =>
      item.step === 'network-policy/unknown-hub-error' && item.frameRole === 'viz'
      && item.text.includes('P0120 planted unknown Hub-viz error')),
    'unknown-Hub probe fails with the expected signature classification');
  }
  process.stdout.write('verified ' + probe + ' negative: exit=' + child.status + ', evidence=' + reportPath + '\n');
}
