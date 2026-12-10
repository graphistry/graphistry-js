import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
for (const [source, target] of [
    ['index.d.ts', 'index.d.ts'],
    ['index.d.mts', 'index.d.mts'],
    ['hooks.d.ts', 'hooks.d.ts'],
    ['hooks.d.mts', 'hooks.d.mts']
]) {
    const declaration = await readFile(resolve(root, 'src', source));
    await writeFile(resolve(dist, target), declaration);
}
const esm = await readFile(resolve(dist, 'index.esm.min.js'), 'utf8');
const esmWithClientDirective = esm.startsWith("'use client';") ? esm : "'use client';\n" + esm;
await writeFile(resolve(dist, 'index.mjs'), esmWithClientDirective);
