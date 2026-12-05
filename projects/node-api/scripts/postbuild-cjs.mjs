import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const versionModule = fileURLToPath(new URL('../dist/cjs/version.js', import.meta.url));
const source = await readFile(versionModule, 'utf8');
if (!source.includes('import.meta.url')) {
    throw new Error('Expected the CommonJS TypeScript output to contain import.meta.url');
}
await writeFile(versionModule, source.replaceAll('import.meta.url', '__filename'));
