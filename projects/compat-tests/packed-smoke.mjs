import assert from 'node:assert/strict';
import { copyFile, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');
const work = await mkdtemp(join(tmpdir(), 'graphistry-packed-consumer-'));
const cache = join(work, 'npm-cache');
const packDir = join(work, 'packs');
await mkdir(packDir, { recursive: true });
const packages = [
    ['client-api', '@graphistry/client-api', 'graphistry-client-api-5.1.6.tgz'],
    ['client-api-react', '@graphistry/client-api-react', 'graphistry-client-api-react-5.1.6.tgz'],
    ['js-upload-api', '@graphistry/js-upload-api', 'graphistry-js-upload-api-5.1.6.tgz'],
    ['node-api', '@graphistry/node-api', 'graphistry-node-api-5.1.6.tgz']
];
function run(command, args, cwd) {
    const result = spawnSync(command, args, { cwd, stdio: 'inherit', env: process.env });
    if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} failed (${result.status})`);
}
for (const [directory] of packages) {
    run('npm', ['--cache', cache, 'pack', '--pack-destination', packDir], resolve(repo, 'projects', directory));
}
for (const kind of ['cjs', 'esm']) {
    const consumer = join(work, kind);
    await mkdir(consumer);
    await writeFile(join(consumer, 'package.json'), JSON.stringify({ private: true, type: kind === 'esm' ? 'module' : 'commonjs' }));
    const tarballs = [];
    for (const [directory, packageName, tarball] of packages) {
        const manifest = JSON.parse(await readFile(resolve(repo, 'projects', directory, 'package.json'), 'utf8'));
        assert.equal(manifest.name, packageName);
        tarballs.push(join(packDir, tarball));
    }
    run('npm', ['install', '--no-audit', '--no-fund', '--cache', cache, ...tarballs, 'typescript@4.6.4'], consumer);
    const source = join(here, 'packed', kind, kind === 'cjs' ? 'index.cjs' : 'index.mjs');
    await copyFile(source, join(consumer, kind === 'cjs' ? 'index.cjs' : 'index.mjs'));
    await copyFile(join(here, 'packed', 'types.ts'), join(consumer, 'types.ts'));
    const clientManifest = JSON.parse(await readFile(join(consumer, 'node_modules/@graphistry/client-api/package.json'), 'utf8'));
    const reactManifest = JSON.parse(await readFile(join(consumer, 'node_modules/@graphistry/client-api-react/package.json'), 'utf8'));
    assert.ok(existsSync(join(consumer, 'node_modules/@graphistry/client-api', clientManifest['jsnext:main'])));
    assert.ok(existsSync(join(consumer, 'node_modules/@graphistry/client-api-react', reactManifest.module)));
    run('node', [join(consumer, kind === 'cjs' ? 'index.cjs' : 'index.mjs')], tmpdir());
    run(join(consumer, 'node_modules/.bin/tsc'), ['--noEmit', '--moduleResolution', 'node', '--module', 'commonjs', '--target', 'es2020', 'types.ts'], consumer);
}
console.log('Packed CJS, ESM, types, module and jsnext:main smoke PASS');
