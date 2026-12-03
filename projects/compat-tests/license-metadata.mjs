import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const packageDirectories = [
  'projects/js-upload-api',
  'projects/client-api',
  'projects/client-api-react',
  'projects/node-api'
];
const rootLicense = readFileSync(join(root, 'LICENSE'), 'utf8');

function packageManifests(directory) {
  const found = [];
  for (const entry of readdirSync(directory)) {
    if (['node_modules', '.git', 'dist', 'build', 'docs', 'www'].includes(entry)) continue;
    const path = join(directory, entry);
    const stats = statSync(path);
    if (stats.isDirectory()) found.push(...packageManifests(path));
    else if (entry === 'package.json') found.push(path);
  }
  return found;
}

for (const manifestPath of packageManifests(root)) {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (manifest.license) {
    assert.equal(manifest.license, 'Apache-2.0', `${manifestPath} declares the repo license`);
  }
}
for (const directory of packageDirectories) {
  const manifest = JSON.parse(readFileSync(join(root, directory, 'package.json'), 'utf8'));
  assert.equal(manifest.license, 'Apache-2.0', `${directory} public package metadata`);
  assert.equal(readFileSync(join(root, directory, 'LICENSE'), 'utf8'), rootLicense,
    `${directory} ships the repository Apache 2.0 license`);
}
process.stdout.write('Apache-2.0 package metadata and license files verified.\\n');
