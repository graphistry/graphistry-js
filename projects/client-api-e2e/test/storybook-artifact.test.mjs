import test from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { digestDirectory, requireTrustedIdentity, verifyMarker, waitForMatchingMarker, writeMarker } from './storybook-artifact.mjs';

const marker = { sourceCommit: 'a'.repeat(40), sourceTree: 'c'.repeat(40), artifactSha256: 'b'.repeat(64) };

test('post-deploy marker accepts the expected source and tested artifact', async () => {
  let calls = 0;
  const result = await waitForMatchingMarker({
    markerUrl: 'https://pages.test/storybook-build-marker.json?expected=candidate',
    expectedCommit: marker.sourceCommit,
    expectedTree: marker.sourceTree,
    expectedSha256: marker.artifactSha256,
    attempts: 2,
    fetchImpl: async () => { calls += 1; return Response.json(marker); },
  });
  assert.equal(result.marker.artifactSha256, marker.artifactSha256);
  assert.equal(result.attempts, 1);
  assert.equal(calls, 1);
});

test('post-deploy marker rejects stale source, tree, or digest until timeout', async () => {
  await assert.rejects(waitForMatchingMarker({
    markerUrl: 'https://pages.test/storybook-build-marker.json',
    expectedCommit: marker.sourceCommit,
    expectedTree: marker.sourceTree,
    expectedSha256: marker.artifactSha256,
    attempts: 2,
    delayMs: 0,
    sleep: async () => {},
    fetchImpl: async () => Response.json({ ...marker, sourceCommit: 'old-sha' }),
  }), /stale or mismatched marker source=old-sha/);
});

test('post-deploy marker reports HTTP errors and times out', async () => {
  await assert.rejects(waitForMatchingMarker({
    markerUrl: 'https://pages.test/storybook-build-marker.json',
    expectedCommit: marker.sourceCommit,
    expectedTree: marker.sourceTree,
    expectedSha256: marker.artifactSha256,
    attempts: 1,
    fetchImpl: async () => new Response('unavailable', { status: 503 }),
  }), /HTTP 503/);
});

test('changed artifact bytes and a matching changed marker still fail the trusted digest check', async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'storybook-artifact-'));
  const original = path.join(temp, 'original');
  const tampered = path.join(temp, 'tampered');
  try {
    await fs.mkdir(path.join(original, 'node-tsdocs'), { recursive: true });
    await fs.writeFile(path.join(original, 'index.html'), '<main>tested</main>');
    await fs.writeFile(path.join(original, 'node-tsdocs/.nojekyll'), '');
    const tested = await writeMarker(original, 'commit-a', 'tree-a');
    await fs.cp(original, tampered, { recursive: true });
    await fs.writeFile(path.join(tampered, 'index.html'), '<main>changed</main>');
    const alteredMarker = JSON.parse(await fs.readFile(path.join(tampered, 'storybook-build-marker.json'), 'utf8'));
    alteredMarker.artifactSha256 = await digestDirectory(tampered);
    await fs.writeFile(path.join(tampered, 'storybook-build-marker.json'), JSON.stringify(alteredMarker, null, 2) + '\n');
    await assert.rejects(verifyMarker(tampered, {
      expectedSha256: tested.artifactSha256,
      expectedCommit: tested.sourceCommit,
      expectedTree: tested.sourceTree,
    }), /trusted artifactSha256 mismatch/);
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});


test('artifact digest frames file names and content lengths unambiguously', async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'storybook-digest-framing-'));
  const split = path.join(temp, 'split');
  const joined = path.join(temp, 'joined');
  try {
    await fs.mkdir(split);
    await fs.mkdir(joined);
    await fs.writeFile(path.join(split, 'a.bin'), Buffer.from('X'));
    await fs.writeFile(path.join(split, 'b.bin'), Buffer.from('Y'));
    await fs.writeFile(path.join(joined, 'a.bin'), Buffer.from('X\0b.bin\0Y'));
    assert.notEqual(await digestDirectory(split), await digestDirectory(joined));
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});

test('marker creation rejects node-tsdocs/.nojekyll when it is a directory', async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'storybook-nojekyll-kind-'));
  try {
    await fs.mkdir(path.join(temp, 'node-tsdocs/.nojekyll'), { recursive: true });
    await fs.writeFile(path.join(temp, 'index.html'), '<main>test</main>');
    await assert.rejects(writeMarker(temp, 'commit-a', 'tree-a'), /\.nojekyll must be a regular file/);
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
});

test('trusted deploy identity rejects missing, empty, and malformed values before use', () => {
  for (const identity of [
    {},
    { expectedCommit: '', expectedTree: 'a'.repeat(40), expectedSha256: 'b'.repeat(64) },
    { expectedCommit: 'a'.repeat(40), expectedTree: '', expectedSha256: 'b'.repeat(64) },
    { expectedCommit: 'a'.repeat(40), expectedTree: 'c'.repeat(40), expectedSha256: '' },
    { expectedCommit: 'a'.repeat(39), expectedTree: 'c'.repeat(40), expectedSha256: 'b'.repeat(64) },
    { expectedCommit: 'a'.repeat(40), expectedTree: 'c'.repeat(40), expectedSha256: 'b'.repeat(63) },
  ]) assert.throws(() => requireTrustedIdentity(identity), /nonempty/);
  requireTrustedIdentity({
    expectedCommit: 'a'.repeat(40),
    expectedTree: 'c'.repeat(40),
    expectedSha256: 'b'.repeat(64),
  });
});
