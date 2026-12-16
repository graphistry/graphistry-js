import path from 'node:path';
import { appendFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { checkoutIdentity, writeMarker } from './storybook-artifact.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const artifactDir = path.resolve(process.env.STORYBOOK_ARTIFACT_DIR || path.join(repo, 'docs-build'));
const identity = checkoutIdentity(repo);
const marker = await writeMarker(artifactDir, identity.sourceCommit, identity.sourceTree, identity);
if (process.env.GITHUB_OUTPUT) {
  const outputs = {
    source_commit: marker.sourceCommit,
    source_tree: marker.sourceTree,
    event_sha: marker.eventSha,
    pr_head_sha: marker.pullRequestHeadSha || '',
    artifact_sha256: marker.artifactSha256,
  };
  await appendFile(process.env.GITHUB_OUTPUT, Object.entries(outputs).map(([key, value]) => key + '=' + value).join('\n') + '\n');
}
console.log(JSON.stringify(marker, null, 2));
