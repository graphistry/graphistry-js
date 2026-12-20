import assert from 'node:assert/strict';
import { copyFile, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertLocalProvenance } from './lock-provenance.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');
const work = await mkdtemp(join(tmpdir(), 'graphistry-packed-consumer-'));
const cache = join(work, 'npm-cache');
const packDir = process.env.A5_PACK_DIR ? resolve(process.env.A5_PACK_DIR) : join(work, 'packs');
await mkdir(packDir, { recursive: true });
const packages = [
    ['client-api', '@graphistry/client-api'],
    ['client-api-react', '@graphistry/client-api-react'],
    ['js-upload-api', '@graphistry/js-upload-api'],
    ['node-api', '@graphistry/node-api']
];
function run(command, args, cwd, options = {}) {
    const result = spawnSync(command, args, { cwd, stdio: options.capture ? 'pipe' : 'inherit', encoding: 'utf8', env: process.env });
    if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} failed (${result.status})`);
    return result.stdout || '';
}
if (!process.env.A5_PACK_DIR) {
    for (const [directory] of packages) {
        run('npm', ['--cache', cache, 'pack', '--pack-destination', packDir], resolve(repo, 'projects', directory));
    }
}
const availableTarballs = new Set(readdirSync(packDir));
const ts46Dir = join(work, 'typescript-4.6');
await mkdir(ts46Dir);
run('npm', ['install', '--no-audit', '--no-fund', '--cache', cache, '--prefix', ts46Dir, 'typescript@4.6.4'], work);
for (const kind of ['cjs', 'esm']) {
    const consumer = join(work, kind);
    await mkdir(consumer);
    await writeFile(join(consumer, 'package.json'), JSON.stringify({ private: true, type: kind === 'esm' ? 'module' : 'commonjs' }));
    const tarballs = [];
    for (const [directory, packageName] of packages) {
        const manifest = JSON.parse(await readFile(resolve(repo, 'projects', directory, 'package.json'), 'utf8'));
        assert.equal(manifest.name, packageName);
        const packageSlug = packageName.split('/')[1];
        const prefix = `graphistry-${packageSlug}-`;
        const matchingTarballs = [...availableTarballs].filter((candidate) => candidate.startsWith(prefix) && candidate.charCodeAt(prefix.length) >= 48 && candidate.charCodeAt(prefix.length) <= 57 && candidate.endsWith('.tgz'));
        assert.equal(matchingTarballs.length, 1, `expected one packed artifact for ${packageName}, found ${matchingTarballs.join(', ')}`);
        tarballs.push(join(packDir, matchingTarballs[0]));
    }
    run('npm', ['install', '--no-audit', '--no-fund', '--cache', cache, ...tarballs, 'typescript@5.9.3'], consumer);
    assertLocalProvenance({ cwd: consumer, packDir, expected: packages.map(([, packageName]) => packageName), label: `packed ${kind} consumer` });
    const source = join(here, 'packed', kind, kind === 'cjs' ? 'index.cjs' : 'index.mjs');
    await copyFile(source, join(consumer, kind === 'cjs' ? 'index.cjs' : 'index.mjs'));
    await copyFile(join(here, 'packed', 'types.ts'), join(consumer, 'types.ts'));
    await copyFile(join(here, 'packed', 'node-api-fetch.mjs'), join(consumer, 'node-api-fetch.mjs'));
    await copyFile(join(here, 'packed', 'client-api-types.ts'), join(consumer, 'client-api-types.ts'));
    if (kind === 'esm') await copyFile(join(here, 'packed', 'client-api-esm-types.ts'), join(consumer, 'client-api-esm-types.ts'));
    await copyFile(join(here, 'packed', 's4-types.ts'), join(consumer, 's4-types.ts'));
    const nodeManifest = JSON.parse(await readFile(join(consumer, 'node_modules/@graphistry/node-api/package.json'), 'utf8'));
    assert.equal(nodeManifest.dependencies?.['node-fetch-commonjs'], undefined, 'node-api package must not depend on node-fetch-commonjs');
    const pathResolver = join(consumer, 'resolve-client-api-paths.mjs');
    await writeFile(pathResolver, [
        "import assert from 'node:assert/strict';",
        "import { createRequire } from 'node:module';",
        "import { readdirSync } from 'node:fs';",
        "import { dirname, join, resolve, sep } from 'node:path';",
        "import { fileURLToPath } from 'node:url';",
        "const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), 'node_modules/@graphistry/client-api');",
        "const packageRequire = createRequire(import.meta.url);",
        "function packageFiles(prefix) {",
        "    return readdirSync(join(packageRoot, prefix), { withFileTypes: true }).flatMap((entry) => {",
        "        const relative = join(prefix, entry.name);",
        "        return entry.isDirectory() ? packageFiles(relative) : [relative];",
        "    });",
        "}",
        "for (const directory of ['dist', 'src']) {",
        "    for (const relative of packageFiles(directory)) {",
        "        const specifier = '@graphistry/client-api/' + relative.split(sep).join('/');",
        "        const expected = resolve(packageRoot, relative);",
        "        assert.equal(packageRequire.resolve(specifier), expected, 'require resolves ' + relative + ' to itself');",
        "        assert.equal(fileURLToPath(import.meta.resolve(specifier)), expected, 'import resolves ' + relative + ' to itself');",
        "    }",
        "}",
        "console.log('Packed client-api dist/src path identity PASS');"
    ].join('\n'));
    run('node', [pathResolver], consumer);
    const clientManifest = JSON.parse(await readFile(join(consumer, 'node_modules/@graphistry/client-api/package.json'), 'utf8'));
    const reactManifest = JSON.parse(await readFile(join(consumer, 'node_modules/@graphistry/client-api-react/package.json'), 'utf8'));
    assert.equal(reactManifest.peerDependencies.react, '>=16.8.6', 'React peer floor must remain backward compatible');
    assert.ok(reactManifest.exports['./assets/*'] && reactManifest.exports['./dist/*'] && reactManifest.exports['./docs/*'], 'documented package subpaths remain exported');
    assert.ok(reactManifest.exports['./dist/*.min'] && reactManifest.exports['./dist/*.esm'] && reactManifest.exports['./dist/*.iife'] && reactManifest.exports['./dist/*.umd'] && reactManifest.exports['./README.md'] && reactManifest.exports['./LICENSE'] && reactManifest.exports['./package'], 'shipped React compatibility paths remain exported');
    const reactRequire = createRequire(join(consumer, 'package.json'));
    const reactDist = join(consumer, 'node_modules/@graphistry/client-api-react/dist');
    const reactBundles = readdirSync(reactDist).filter((file) => file.endsWith('.js')).sort();
    assert.ok(reactBundles.length > 0, 'React package must ship dist JavaScript bundles');
    for (const bundle of reactBundles) {
        const withExtension = '@graphistry/client-api-react/dist/' + bundle;
        assert.doesNotThrow(() => reactRequire.resolve(withExtension), `unresolvable React dist bundle: ${withExtension}`);
        if (bundle.endsWith('.js')) {
            const withoutExtension = withExtension.slice(0, -3);
            assert.doesNotThrow(() => reactRequire.resolve(withoutExtension), `unresolvable extensionless React alias: ${withoutExtension}`);
        }
    }
    for (const subpath of ['./README.md', './LICENSE', './package.json', './package']) {
        assert.doesNotThrow(() => reactRequire.resolve('@graphistry/client-api-react' + subpath.slice(1)), `unresolvable React path: ${subpath}`);
    }
    assert.equal(reactManifest.exports['.'].default, './dist/index.cjs.min.js', 'unaware resolvers retain the CommonJS default');
    const reactEsmEntry = reactManifest.exports['.'].import.default;
    assert.ok(existsSync(join(consumer, 'node_modules/@graphistry/client-api-react', reactEsmEntry)));
    const reactEsmText = await readFile(join(consumer, 'node_modules/@graphistry/client-api-react', reactEsmEntry), 'utf8');
    assert.ok(reactEsmText.startsWith("'use client';"), 'the React ESM entry starts with the client directive');
    assert.equal((reactEsmText.match(/'use client';/g) || []).length, 1, 'the React ESM entry has one client directive');
    assert.ok(existsSync(join(consumer, 'node_modules/@graphistry/client-api', clientManifest['jsnext:main'])));
    assert.ok(existsSync(join(consumer, 'node_modules/@graphistry/client-api-react', reactManifest.module)));
    run('node', [join(consumer, kind === 'cjs' ? 'index.cjs' : 'index.mjs')], tmpdir());
    run('node', [join(consumer, 'node-api-fetch.mjs'), kind], tmpdir());
    const modernVersion = run(join(consumer, 'node_modules/.bin/tsc'), ['--version'], consumer, { capture: true }).trim();
    assert.equal(modernVersion, 'Version 5.9.3', `unexpected packed compiler version: ${modernVersion}`);
    console.log(`Packed compiler version verified: ${modernVersion} (${kind})`);
    run(join(consumer, 'node_modules/.bin/tsc'), [
        '--noEmit', '--moduleResolution', 'node', '--module', 'commonjs',
        '--target', 'es2020', '--skipLibCheck', 'false', 'types.ts'
    ], consumer);
    run(join(consumer, "node_modules/.bin/tsc"), [
        "--noEmit", "--moduleResolution", "node16", "--module", "node16",
        "--target", "es2020", "--skipLibCheck", "false", "types.ts"
    ], consumer);
    console.log("shared package TypeScript node16 resolution PASS (" + kind + ")");
    for (const [resolution, module] of [['node', 'commonjs'], ['node16', 'node16'], ['bundler', 'esnext']]) {
        run(join(consumer, 'node_modules/.bin/tsc'), [
            '--noEmit', '--strict', '--moduleResolution', resolution, '--module', module,
            '--target', 'es2020', '--skipLibCheck', 'false', 'client-api-types.ts'
        ], consumer);
        console.log(`client-api TypeScript ${resolution} resolution PASS (${kind})`);
        run(join(consumer, 'node_modules/.bin/tsc'), [
            '--noEmit', '--strict', '--moduleResolution', resolution, '--module', module,
            '--target', 'es2020', '--skipLibCheck', 'false', 's4-types.ts'
        ], consumer);
        console.log(`S4 shared/node-api TypeScript ${resolution} resolution PASS (${kind})`);
    }
    if (kind === 'esm') {
        run(join(consumer, 'node_modules/.bin/tsc'), [
            '--noEmit', '--strict', '--moduleResolution', 'node16', '--module', 'node16',
            '--target', 'es2020', '--skipLibCheck', 'false', 'client-api-esm-types.ts'
        ], consumer);
        console.log('client-api ESM default TypeScript import PASS');
    }
    run(join(ts46Dir, 'node_modules/.bin/tsc'), [
        '--noEmit', '--strict', '--moduleResolution', 'node', '--module', 'commonjs',
        '--target', 'es2020', '--skipLibCheck', 'false', 'client-api-types.ts'
    ], consumer);
    console.log(`client-api TypeScript 4.6 floor PASS (${kind})`);
}
process.env.A5_PACK_DIR = packDir;
await import('./export-parity.mjs');
console.log('Packed CJS, ESM, exports, types, module and jsnext:main smoke PASS');
