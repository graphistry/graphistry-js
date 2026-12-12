import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { copyFile, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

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
function hasDeprecatedClassTag(ts, text, fileName, className) {
    const sourceFile = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    const declaration = sourceFile.statements.find((statement) =>
        ts.isClassDeclaration(statement) && statement.name && statement.name.text === className);
    return declaration !== undefined
        && ts.getJSDocTags(declaration).some((tag) => tag.tagName.text === 'deprecated');
}

function assertPackedDeprecationTags(ts, text, fileName) {
    const sourceFile = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    for (const className of ['Client', 'ClientPKey']) {
        const declaration = sourceFile.statements.find((statement) =>
            ts.isClassDeclaration(statement) && statement.name && statement.name.text === className);
        assert.ok(declaration, fileName + ' contains ' + className);
        assert.ok(hasDeprecatedClassTag(ts, text, fileName, className), className + ' has class-attached @deprecated in ' + fileName);
        const classLeadingTrivia = text.slice(declaration.getFullStart(), declaration.getStart(sourceFile));
        assert.match(classLeadingTrivia, /@deprecated/, className + " has a class-attached JSDoc block in " + fileName);
        const withoutClassBlock = text.slice(0, declaration.getFullStart()) + text.slice(declaration.getStart(sourceFile));
        assert.equal(
            hasDeprecatedClassTag(ts, withoutClassBlock, fileName, className),
            false,
            className + ' tag assertion fails if that class JSDoc block is deleted'
        );
    }
}

function run(command, args, cwd) {
    const result = spawnSync(command, args, { cwd, stdio: 'inherit', env: process.env });
    if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} failed (${result.status})`);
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
    const reactVersion = process.env.S6_REACT_VERSION || '19.2.4';
    const reactTypesVersion = process.env.S6_REACT_TYPES_VERSION || '19.2.7';
    run('npm', ['install', '--no-audit', '--no-fund', '--cache', cache, ...tarballs, 'typescript@5.9.3', '@types/node@22.20.7', `react@${reactVersion}`, `react-dom@${reactVersion}`, `@types/react@${reactTypesVersion}`], consumer);
    const source = join(here, 'packed', kind, kind === 'cjs' ? 'index.cjs' : 'index.mjs');
    await copyFile(source, join(consumer, kind === 'cjs' ? 'index.cjs' : 'index.mjs'));
    await copyFile(join(here, 'packed', 'types.ts'), join(consumer, 'types.ts'));
    await copyFile(join(here, 'packed', 'node-api-fetch.mjs'), join(consumer, 'node-api-fetch.mjs'));
    await copyFile(join(here, 'packed', 'client-api-types.ts'), join(consumer, 'client-api-types.ts'));
    if (kind === 'esm') await copyFile(join(here, 'packed', 'client-api-esm-types.ts'), join(consumer, 'client-api-esm-types.ts'));
    await copyFile(join(here, 'packed', 's4-types.ts'), join(consumer, 's4-types.ts'));
    await copyFile(join(here, 'packed', 's6-types.tsx'), join(consumer, 's6-types.tsx'));
    run('node', [join(here, 'compile-doc-examples.mjs'), repo, consumer], repo);
    for (const packageName of ['client-api', 'client-api-react', 'node-api']) {
        assert.ok(existsSync(join(consumer, 'node_modules/@graphistry', packageName, 'REFERENCE.md')), `packed ${packageName} reference guide must ship`);
    }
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
    if (kind === 'cjs') {
        const consumerRequire = createRequire(join(consumer, 'package.json'));
        const ts = consumerRequire('typescript');
        for (const extension of ['d.ts', 'd.mts']) {
            const declarationPath = join(consumer, 'node_modules/@graphistry/client-api/dist/index.' + extension);
            const declaration = await readFile(declarationPath, 'utf8');
            assertPackedDeprecationTags(ts, declaration, declarationPath);
        }
        console.log('Packed Client and ClientPKey class-attached @deprecated tags and deletion controls PASS (.d.ts/.d.mts)');
    }
    assert.equal(reactManifest.peerDependencies.react, '>=16.8.6', 'React peer floor must remain backward compatible');
    assert.ok(reactManifest.exports['./assets/*'] && reactManifest.exports['./dist/*'] && reactManifest.exports['./docs/*'], 'documented package subpaths remain exported');
    assert.deepEqual(reactManifest.typesVersions['*'].hooks, ['dist/hooks.d.ts'], 'exports-unaware TypeScript resolves the hooks declaration');
    assert.equal(reactManifest.exports['.'].default, './dist/index.cjs.min.js', 'unaware resolvers retain the CommonJS default');
    const reactEsmEntry = reactManifest.exports['.'].import.default;
    assert.ok(existsSync(join(consumer, 'node_modules/@graphistry/client-api-react', reactEsmEntry)));
    const reactEsmText = await readFile(join(consumer, 'node_modules/@graphistry/client-api-react', reactEsmEntry), 'utf8');
    assert.ok(reactEsmText.startsWith("'use client';"), 'the React ESM entry starts with the client directive');
    assert.equal((reactEsmText.match(/'use client';/g) || []).length, 1, 'the React ESM entry has one client directive');
    assert.ok(existsSync(join(consumer, 'node_modules/@graphistry/client-api', clientManifest['jsnext:main'])));
    assert.ok(existsSync(join(consumer, 'node_modules/@graphistry/client-api-react', reactManifest.module)));
    run('node', [join(consumer, kind === 'cjs' ? 'index.cjs' : 'index.mjs')], tmpdir());
    if (kind === 'cjs') {
        const audit = [
            "const assert = require('node:assert/strict');",
            "const { createRequire } = require('node:module');",
            "const { readFileSync } = require('node:fs');",
            "const packageRequire = createRequire(process.cwd() + '/package.json');",
            "const rootSpecifier = '@graphistry/client-api-react';",
            "const hooksSpecifier = '@graphistry/client-api-react/hooks';",
            "const rootEntry = packageRequire.resolve(rootSpecifier);",
            "const hooksEntry = packageRequire.resolve(hooksSpecifier);",
            "const root = packageRequire(rootSpecifier);",
            "const hooks = packageRequire(hooksSpecifier);",
            "assert.equal(typeof root.Graphistry, 'object', 'Graphistry is the React forwardRef component');",
            "assert.equal(typeof hooks.GraphistryProvider, 'object');",
            "assert.ok(require.cache[rootEntry] && require.cache[hooksEntry], 'one resolved CJS root and hooks entry');",
            "const marker = 'selectionUpdates is not available the currently embedded graphistry viz.';",
            "const markerCount = [rootEntry, hooksEntry].reduce((total, file) => total + readFileSync(file, 'utf8').split(marker).length - 1, 0);",
            "assert.equal(markerCount, 1, 'one CJS client-api implementation marker across root and hooks');",
            "assert.equal(Object.keys(require.cache).some((file) => file.includes('/node_modules/@graphistry/client-api/dist/')), false, 'hooks do not load a second client-api package');",
            "console.log('Packed CJS root + hooks single client-api copy PASS');"
        ].join('\n');
        run('node', ['-e', audit], consumer);
    }
    run('node', [join(consumer, 'node-api-fetch.mjs'), kind], tmpdir());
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
        {
            run(join(consumer, 'node_modules/.bin/tsc'), [
                '--noEmit', '--strict', '--jsx', 'react-jsx', '--moduleResolution', resolution, '--module', module,
                '--target', 'es2020', '--skipLibCheck', 'false', 's6-types.tsx'
            ], consumer);
            console.log(`S6 React hooks TypeScript ${resolution} resolution PASS (${kind})`);
        run('npm', ['exec', '--yes', '--package=typescript@4.6.4', '--', 'tsc',
            '--noEmit', '--strict', '--jsx', 'react-jsx', '--moduleResolution', 'node', '--module', 'commonjs',
            '--target', 'es2020', '--skipLibCheck', 'false', '--types', 'react', 's6-types.tsx'], consumer);
        console.log(`S6 React hooks TypeScript 4.6 legacy node floor PASS (${kind})`);
        }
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
        '--target', 'es2020', '--skipLibCheck', 'false', '--types', 'react', 'client-api-types.ts'
    ], consumer);
    console.log(`client-api TypeScript 4.6 floor PASS (${kind})`);
}
const packedWarningConsumer = join(work, 'cjs');
const packedWarningTest = join(here, 'packed/browser-client-deprecation.mjs');
const mixedWarningCases = [
    { entryOrder: 'cjs-first', firstConstructor: 'Client' },
    { entryOrder: 'cjs-first', firstConstructor: 'ClientPKey' },
    { entryOrder: 'esm-first', firstConstructor: 'Client' },
    { entryOrder: 'esm-first', firstConstructor: 'ClientPKey' }
];
const warningScenarios = ['separate-windows', 'frozen-window', 'missing-console-warn', 'throwing-console-warn', 'imports-without-window', 'node-only'];
await copyFile(packedWarningTest, join(packedWarningConsumer, 'browser-client-deprecation.mjs'));
for (const { entryOrder, firstConstructor } of mixedWarningCases) {
    run('node', ['browser-client-deprecation.mjs', 'mixed', entryOrder, firstConstructor], packedWarningConsumer);
}
for (const scenario of warningScenarios) {
    run('node', ['browser-client-deprecation.mjs', scenario], packedWarningConsumer);
}
console.log('Packed browser Client/ClientPKey deprecation contract PASS');
process.env.A5_PACK_DIR = packDir;
await import('./export-parity.mjs');
console.log('Packed CJS, ESM, exports, types, React hooks, README examples, module and jsnext:main smoke PASS');
