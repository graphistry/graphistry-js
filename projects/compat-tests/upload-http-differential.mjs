#!/usr/bin/env node
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const required = ['A5_LEGACY_UPLOAD_API', 'A5_CANDIDATE_UPLOAD_API', 'BASELINE_VERSION'];
for (const key of required) if (!process.env[key]) throw new Error(`Set ${key} before running upload HTTP differential.`);
// Strict by default (PR CI fails on any unapproved or missing expected difference); discovery is
// an explicit local opt-in that the release producer refuses.
const discover = process.env.A5_DISCOVER === '1';
if (process.env.A5_REQUIRE_STRICT_REPORT === '1') assert.equal(discover, false, 'strict upload differential cannot run in discovery mode');

const baselineVersion = process.env.BASELINE_VERSION;
const candidateVersion = process.env.CANDIDATE_VERSION || 'unknown';
const allowlistPath = new URL('./intended-diffs.json', import.meta.url);
const allowlist = JSON.parse(readFileSync(allowlistPath, 'utf8'));
const baseline = allowlist.baselines?.[baselineVersion] || (allowlist.baseline === baselineVersion ? allowlist : undefined);
const expected = Object.fromEntries((baseline?.uploadEntries || []).map(({ id, reason }) => [id, reason]));

function sorted(value) {
  if (value === undefined) return { __a5Undefined: true };
  if (value === null || typeof value !== 'object') return value;
  if (ArrayBuffer.isView(value)) return { binaryHex: Buffer.from(value.buffer, value.byteOffset, value.byteLength).toString('hex') };
  if (value instanceof ArrayBuffer) return { binaryHex: Buffer.from(value).toString('hex') };
  if (Array.isArray(value)) return value.map(sorted);
  return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sorted(value[key])]));
}

// Every credential in this harness is a synthetic constant (synthetic-user, synthetic-password,
// synthetic-id, synthetic-secret, synthetic-bearer, synthetic-token-N), so request bodies are
// recorded verbatim. Authorization headers are normalized to structured placeholders that keep
// the scheme, the key shape, and which issued token is used (so a refresh or retry that switches
// tokens stays visible); any other value is recorded raw.
function normalizeAuthorization(value) {
  const text = String(value);
  if (/^PersonalKey synthetic-id:synthetic-secret$/.test(text)) return 'PersonalKey <id>:<secret>';
  const token = text.match(/^Bearer synthetic-token-(\d+)$/);
  if (token) return `Bearer <token-${token[1]}>`;
  if (text === 'Bearer synthetic-bearer') return 'Bearer <token-0>';
  return text;
}

function requestRecord(url, init) {
  let body = init.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { /* retain non-JSON body */ }
  }
  const headers = Object.fromEntries(Object.entries(init.headers || {}).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => [key, key.toLowerCase() === 'authorization' ? normalizeAuthorization(value) : value]));
  return sorted({ method: init.method || 'GET', url: String(url), headers, body });
}

function response(status, body) {
  return {
    status,
    ok: status >= 200 && status < 300,
    url: 'https://graphistry.test/api/v2/response',
    json: async () => body,
    arrayBuffer: async () => {
      const bytes = body instanceof Uint8Array ? body : new TextEncoder().encode(JSON.stringify(body));
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    },
  };
}

function makeFetch(scenario, requests) {
  let tokenCount = 0;
  let fileCreateCount = 0;
  return async (url, init = {}) => {
    const record = requestRecord(url, init);
    requests.push(record);
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/^\//, '');
    if (scenario === 'fetch-token-no-token' && (path === 'api/v2/auth/token/generate' || path === 'api/v2/auth/pkey/jwt/')) return response(200, { detail: 'token omitted' });
    // Scenario-specific auth failures must be answered before the generic token handlers below.
    if (scenario === 'fetch-token-4xx' && (path === 'api/v2/auth/token/generate' || path === 'api/v2/auth/pkey/jwt/')) {
      return response(401, { detail: 'synthetic rejection' });
    }
    if (path === 'api/v2/auth/token/generate') return response(200, { token: `synthetic-token-${++tokenCount}` });
    if (path === 'api/v2/auth/pkey/jwt/') {
      if (scenario === 'pkey-405' && init.method === 'POST') return response(405, { detail: 'method not allowed' });
      return response(200, { token: `synthetic-token-${++tokenCount}` });
    }
    if (scenario === 'http-4xx' && path === 'api/v2/files/') return response(422, { detail: 'synthetic rejection' });
    if (scenario === 'refresh-401' && path === 'api/v2/files/') {
      fileCreateCount++;
      if (fileCreateCount === 1) return response(401, { detail: 'expired' });
      return response(200, { file_id: 'file-1' });
    }
    if (path === 'api/v2/files/') return response(200, { file_id: `file-${fileCreateCount + 1}` });
    if (path.startsWith('api/v2/upload/files/')) return response(200, { is_uploaded: true, is_valid: true });
    if (path === 'api/v2/upload/datasets/') return response(200, { data: { dataset_id: 'dataset-1' } });
    if (path === 'api/v2/share/link/') return response(200, { status: 'OK' });
    throw new Error(`Unexpected request ${init.method || 'GET'} ${url}`);
  };
}

// Absolute expectations for the candidate: they hold whichever baseline it is compared with, so an
// approved baseline difference cannot hide a candidate regression in the same scenario.
const candidateSuccess = ['password', 'pkey', 'pkey-405', 'org', 'json', 'arrow', 'binary', 'dataset', 'privacy', 'refresh-401'];
function assertCandidateOutcome(name, outcome) {
  if (candidateSuccess.includes(name)) {
    assert.equal(outcome.kind, 'resolved', `candidate success scenario ${name} must resolve: ${JSON.stringify(outcome)}`);
  } else if (name === 'http-4xx' || name === 'fetch-token-4xx') {
    assert.equal(outcome.kind, 'rejected', `candidate ${name} must reject`);
    assert.equal(outcome.status, name === 'http-4xx' ? 422 : 401, `candidate ${name} rejection carries the HTTP status`);
  } else if (name === 'fetch-token-no-token') {
    assert.equal(outcome.password.kind, 'rejected', 'candidate password fetchToken rejects a 200 response without a token');
    assert.equal(outcome.pkey.kind, 'rejected', 'candidate personal-key fetchToken rejects a 200 response without a token');
  } else {
    throw new Error(`No candidate expectation for upload scenario ${name}`);
  }
}

async function runScenario(api, name, { candidate = false } = {}) {
  const requests = [];
  const fetch = makeFetch(name, requests);
  const { Client, ClientPKey, Dataset, EdgeFile, Privacy } = api;
  let outcome;
  try {
    switch (name) {
      case 'password': {
        const client = new Client('synthetic-user', 'synthetic-password', '', 'https', 'graphistry.test', undefined, fetch, 'a5-http-test');
        const file = await new EdgeFile({ s: ['a'], d: ['b'] }).upload(client);
        outcome = { kind: 'resolved', fileID: file.fileID };
        break;
      }
      case 'pkey': {
        const client = new ClientPKey('synthetic-id', 'synthetic-secret', '', 'https', 'graphistry.test', undefined, fetch, 'a5-http-test');
        const file = await new EdgeFile({ s: ['a'], d: ['b'] }).upload(client);
        outcome = { kind: 'resolved', fileID: file.fileID };
        break;
      }
      case 'pkey-405': {
        const client = new ClientPKey('', '', '', 'https', 'graphistry.test', undefined, fetch, 'a5-http-test');
        await client.fetchToken('synthetic-id', 'synthetic-secret', undefined, 'https', 'graphistry.test');
        outcome = { kind: 'resolved' };
        break;
      }
      case 'org': {
        const client = new Client('synthetic-user', 'synthetic-password', 'synthetic-org', 'https', 'graphistry.test', undefined, fetch, 'a5-http-test');
        const file = await new EdgeFile({ s: ['a'], d: ['b'] }).upload(client);
        outcome = { kind: 'resolved', fileID: file.fileID };
        break;
      }
      case 'json': {
        const client = new Client('', '', '', 'https', 'graphistry.test', undefined, fetch, 'a5-http-test');
        client.setToken('synthetic-bearer');
        const file = await new EdgeFile({ s: ['a'], d: ['b'], v: [1] }, 'json').upload(client);
        outcome = { kind: 'resolved', fileID: file.fileID };
        break;
      }
      case 'arrow': {
        const client = new Client('', '', '', 'https', 'graphistry.test', undefined, fetch, 'a5-http-test');
        client.setToken('synthetic-bearer');
        const file = await new EdgeFile(new Uint8Array([1, 2, 3, 4]), 'arrow').upload(client);
        outcome = { kind: 'resolved', fileID: file.fileID };
        break;
      }
      case 'binary': {
        const client = new Client('', '', '', 'https', 'graphistry.test', undefined, fetch, 'a5-http-test');
        client.setToken('synthetic-bearer');
        const file = await new EdgeFile(new Uint8Array([5, 6, 7, 8]), 'binary').upload(client);
        outcome = { kind: 'resolved', fileID: file.fileID };
        break;
      }
      case 'dataset': {
        const client = new Client('', '', '', 'https', 'graphistry.test', undefined, fetch, 'a5-http-test');
        client.setToken('synthetic-bearer');
        const dataset = new Dataset({ name: 'synthetic-dataset' }, new EdgeFile('existing-file-id'));
        await dataset.upload(client);
        outcome = { kind: 'resolved', datasetID: dataset.datasetID };
        break;
      }
      case 'privacy': {
        const client = new Client('', '', '', 'https', 'graphistry.test', undefined, fetch, 'a5-http-test');
        client.setToken('synthetic-bearer');
        await new Privacy('dataset-1').upload(client);
        outcome = { kind: 'resolved' };
        break;
      }
      case 'refresh-401': {
        const client = new Client('synthetic-user', 'synthetic-password', '', 'https', 'graphistry.test', undefined, fetch, 'a5-http-test');
        const file = await new EdgeFile({ s: ['a'], d: ['b'] }).upload(client);
        outcome = { kind: 'resolved', fileID: file.fileID };
        break;
      }
      case 'http-4xx': {
        const client = new Client('', '', '', 'https', 'graphistry.test', undefined, fetch, 'a5-http-test');
        client.setToken('synthetic-bearer');
        await client.post('api/v2/files/', { file_type: 'json' });
        outcome = { kind: 'resolved' };
        break;
      }
      case 'fetch-token-4xx': {
        const client = new Client('', '', '', 'https', 'graphistry.test', undefined, fetch, 'a5-http-test');
        outcome = { kind: 'resolved', token: await client.fetchToken('synthetic-user', 'synthetic-password', undefined, 'https', 'graphistry.test') };
        break;
      }
      case 'fetch-token-no-token': {
        const password = new Client('', '', '', 'https', 'graphistry.test', undefined, fetch, 'a5-http-test');
        const pkey = new ClientPKey('', '', '', 'https', 'graphistry.test', undefined, fetch, 'a5-http-test');
        const results = await Promise.allSettled([
          password.fetchToken('synthetic-user', 'synthetic-password', undefined, 'https', 'graphistry.test'),
          pkey.fetchToken('synthetic-id', 'synthetic-secret', undefined, 'https', 'graphistry.test'),
        ]);
        outcome = {
          password: results[0].status === 'fulfilled' ? { kind: 'resolved', token: results[0].value } : { kind: 'rejected', name: results[0].reason?.name, status: results[0].reason?.status },
          pkey: results[1].status === 'fulfilled' ? { kind: 'resolved', token: results[1].value } : { kind: 'rejected', name: results[1].reason?.name, status: results[1].reason?.status },
        };
        break;
      }
      default: throw new Error(`Unknown upload differential scenario ${name}`);
    }
  } catch (error) {
    outcome = {
      kind: 'rejected',
      name: error?.name || 'Error',
      message: error?.message || String(error),
      status: error?.status ?? error?.cause?.status,
      causeName: error?.cause?.name,
    };
  }
  if (candidate) assertCandidateOutcome(name, outcome);
  return sorted({ requests, outcome });
}

const moduleFor = async (file) => import(`${pathToFileURL(file).href}?a5=${Date.now()}-${Math.random()}`);
const scenarios = ['password', 'pkey', 'pkey-405', 'org', 'json', 'arrow', 'binary', 'dataset', 'privacy', 'refresh-401', 'http-4xx', 'fetch-token-4xx', 'fetch-token-no-token'];
const [legacy, candidate] = await Promise.all([moduleFor(process.env.A5_LEGACY_UPLOAD_API), moduleFor(process.env.A5_CANDIDATE_UPLOAD_API)]);
const differences = [];
for (const name of scenarios) {
  const before = await runScenario(legacy, name);
  const after = await runScenario(candidate, name, { candidate: true });
  if (JSON.stringify(before) !== JSON.stringify(after)) differences.push({ id: `upload.${name}`, before, after });
}
const unapproved = differences.filter(({ id }) => !expected[id]);
const missingExpected = Object.keys(expected).filter((id) => !differences.some((entry) => entry.id === id));
const report = {
  baselineVersion,
  candidateVersion,
  mode: discover ? 'discovery' : 'strict',
  coverage: scenarios,
  differences,
  unapproved: discover ? [] : unapproved,
  missingExpected: discover ? [] : missingExpected,
};
console.log(JSON.stringify(report, null, 2));
if (process.env.A5_UPLOAD_REPORT_PATH) writeFileSync(process.env.A5_UPLOAD_REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`);
if (!discover) {
  assert.deepEqual(unapproved, [], `Unapproved upload HTTP differences: ${unapproved.map(({ id }) => id).join(', ')}`);
  assert.deepEqual(missingExpected, [], `Expected upload HTTP differences not observed: ${missingExpected.join(', ')}`);
}
