import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
const declaration = await readFile(resolve(root, 'src/index.d.ts'));
const declarationMts = await readFile(resolve(root, 'src/index.d.mts'));
const esm = await readFile(resolve(dist, 'index.esm.min.js'), 'utf8');
const esmWithClientDirective = esm.startsWith("'use client';") ? esm : "'use client';\n" + esm;
await writeFile(resolve(dist, 'index.d.ts'), declaration);
await writeFile(resolve(dist, 'index.d.mts'), declarationMts);
await writeFile(resolve(dist, 'index.mjs'), esmWithClientDirective);
