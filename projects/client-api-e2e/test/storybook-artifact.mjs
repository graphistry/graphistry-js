import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export const MARKER_NAME = 'storybook-build-marker.json';
export const ALLOWED_HIDDEN_FILES = ['node-tsdocs/.nojekyll'];

export function requireTrustedIdentity({ expectedCommit, expectedTree, expectedSha256 }) {
  if (!/^[a-f0-9]{40}$/i.test(expectedCommit || '')) throw new Error('Trusted source commit must be a nonempty 40-hex SHA');
  if (!/^[a-f0-9]{40}$/i.test(expectedTree || '')) throw new Error('Trusted source tree must be a nonempty 40-hex SHA');
  if (!/^[a-f0-9]{64}$/i.test(expectedSha256 || '')) throw new Error('Trusted artifact digest must be a nonempty 64-hex SHA-256');
}

export async function digestDirectory(root) {
  const files = [];
  async function visit(current, relative = '') {
    for (const entry of await fs.readdir(current, { withFileTypes: true })) {
      const rel = path.posix.join(relative, entry.name);
      const full = path.join(current, entry.name);
      if (entry.isSymbolicLink()) throw new Error('Artifact contains symlink: ' + rel);
      if (entry.isDirectory()) await visit(full, rel);
      else if (entry.isFile() && rel !== MARKER_NAME) files.push([rel, full]);
    }
  }
  await visit(root);
  files.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  const hash = createHash('sha256');
  hash.update('graphistry-storybook-artifact-v1\0', 'utf8');
  for (const [relative, full] of files) {
    const name = Buffer.from(relative, 'utf8');
    const content = await fs.readFile(full);
    const nameLength = Buffer.alloc(4);
    const contentLength = Buffer.alloc(8);
    nameLength.writeUInt32BE(name.length);
    contentLength.writeBigUInt64BE(BigInt(content.length));
    hash.update(nameLength);
    hash.update(name);
    hash.update(contentLength);
    hash.update(content);
  }
  return hash.digest('hex');
}

export async function hiddenPathsDirectory(root) {
  const hidden = [];
  async function visit(current, relative = '') {
    for (const entry of await fs.readdir(current, { withFileTypes: true })) {
      const rel = path.posix.join(relative, entry.name);
      if (entry.name.startsWith('.')) hidden.push(rel);
      if (entry.isDirectory()) await visit(path.join(current, entry.name), rel);
    }
  }
  await visit(root);
  return hidden.sort();
}

export async function validateHiddenPaths(root, allowed = ALLOWED_HIDDEN_FILES) {
  const nojekyllPath = path.join(root, 'node-tsdocs/.nojekyll');
  let nojekyll;
  try { nojekyll = await fs.lstat(nojekyllPath); } catch {}
  if (!nojekyll || !nojekyll.isFile()) {
    throw new Error('Static Storybook node-tsdocs/.nojekyll must be a regular file');
  }
  const actual = await hiddenPathsDirectory(root);
  const unexpected = actual.filter((name) => !allowed.includes(name));
  const missing = allowed.filter((name) => !actual.includes(name));
  if (unexpected.length || missing.length) {
    throw new Error('Static Storybook hidden-file allowlist mismatch: unexpected=' + unexpected.join(',') + '; missing=' + missing.join(','));
  }
  return actual;
}

export async function writeMarker(root, sourceCommit, sourceTree, metadata = {}) {
  const hiddenFiles = await validateHiddenPaths(root);
  const marker = {
    schemaVersion: 1,
    sourceCommit,
    sourceTree,
    eventSha: metadata.eventSha || sourceCommit,
    pullRequestHeadSha: metadata.pullRequestHeadSha || null,
    artifactSha256: await digestDirectory(root),
    artifactDigestExcludes: MARKER_NAME,
    hiddenFiles,
    vizStub: 'Local Playwright viz-stub.mjs; no external visualization network or credentials',
  };
  await fs.writeFile(path.join(root, MARKER_NAME), JSON.stringify(marker, null, 2) + '\n');
  return marker;
}

export async function verifyMarker(root, expected = {}) {
  const marker = JSON.parse(await fs.readFile(path.join(root, MARKER_NAME), 'utf8'));
  const actual = await digestDirectory(root);
  if (marker.schemaVersion !== 1 || marker.artifactSha256 !== actual) {
    throw new Error('Static Storybook artifact digest mismatch: marker=' + marker.artifactSha256 + ', actual=' + actual);
  }
  const checks = [
    ['artifactSha256', expected.expectedSha256],
    ['sourceCommit', expected.expectedCommit],
    ['sourceTree', expected.expectedTree],
  ];
  for (const [field, value] of checks) {
    if (value && marker[field] !== value) {
      throw new Error('Static Storybook trusted ' + field + ' mismatch: marker=' + marker[field] + ', expected=' + value);
    }
  }
  const hidden = await validateHiddenPaths(root);
  if (JSON.stringify(marker.hiddenFiles) !== JSON.stringify(hidden)) {
    throw new Error('Static Storybook hidden-file manifest mismatch');
  }
  return marker;
}

export async function waitForMatchingMarker({ fetchImpl = fetch, markerUrl, expectedCommit, expectedTree, expectedSha256, attempts = 12, delayMs = 10000, sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)) }) {
  requireTrustedIdentity({ expectedCommit, expectedTree, expectedSha256 });
  let lastReason = 'marker not found';
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetchImpl(markerUrl, { cache: 'no-store' });
      if (!response.ok) lastReason = 'marker request returned HTTP ' + response.status;
      else {
        const marker = await response.json();
        const matches = marker.sourceCommit === expectedCommit
          && (!expectedTree || marker.sourceTree === expectedTree)
          && (!expectedSha256 || marker.artifactSha256 === expectedSha256);
        if (matches) return { marker, attempts: attempt };
        lastReason = 'stale or mismatched marker source=' + marker.sourceCommit
          + ' tree=' + marker.sourceTree + ' digest=' + marker.artifactSha256;
      }
    } catch (error) {
      lastReason = 'marker request failed: ' + error.message;
    }
    if (attempt < attempts) await sleep(delayMs);
  }
  throw new Error('Timed out waiting for Storybook build marker after ' + attempts + ' attempts: ' + lastReason);
}

export function checkoutIdentity(cwd = process.cwd()) {
  return {
    sourceCommit: process.env.STORYBOOK_SOURCE_COMMIT || execFileSync('git', ['rev-parse', 'HEAD'], { cwd, encoding: 'utf8' }).trim(),
    sourceTree: process.env.STORYBOOK_SOURCE_TREE || execFileSync('git', ['rev-parse', 'HEAD^{tree}'], { cwd, encoding: 'utf8' }).trim(),
    eventSha: process.env.GITHUB_EVENT_SHA || process.env.GITHUB_SHA || null,
    pullRequestHeadSha: process.env.GITHUB_PR_HEAD_SHA || null,
  };
}
