#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(process.argv[2] || process.cwd());
const version = process.argv[3] || process.env.A5_VERSION;
if (!version) throw new Error('Pass the scratch release version, e.g. 5.1.9.');
const packageDirs = ['js-upload-api', 'client-api', 'client-api-react', 'node-api'];
const packageNames = new Set(packageDirs.map((name) => `@graphistry/${name}`));
for (const name of packageDirs) {
    const dir = resolve(root, 'projects', name);
    const manifestPath = resolve(dir, 'package.json');
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
    manifest.version = version;
    for (const section of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
        for (const dependency of Object.keys(manifest[section] || {})) {
            if (packageNames.has(dependency)) manifest[section][dependency] = version;
        }
    }
    await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
}
console.log(`Set four public package manifests and internal dependency ranges to ${version}.`);
