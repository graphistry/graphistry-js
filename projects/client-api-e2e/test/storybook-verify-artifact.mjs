import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkoutIdentity, requireTrustedIdentity, verifyMarker } from './storybook-artifact.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const artifactDir = path.resolve(process.env.STORYBOOK_ARTIFACT_DIR || path.join(repo, 'docs-build'));
const identity = checkoutIdentity(repo);
const expectedCommit = process.env.EXPECTED_SOURCE_COMMIT;
const expectedTree = process.env.EXPECTED_SOURCE_TREE;
const expectedSha256 = process.env.EXPECTED_ARTIFACT_SHA256;
requireTrustedIdentity({ expectedCommit, expectedTree, expectedSha256 });
const marker = await verifyMarker(artifactDir, { expectedSha256, expectedCommit, expectedTree });
console.log(JSON.stringify({ ...marker, verified: true }, null, 2));
