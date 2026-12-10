import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { copyFile, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { readdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { assertExpectedReactVersion } from './react-version-check.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const packDir = process.env.A5_PACK_DIR;
if (!packDir) throw new Error('A5_PACK_DIR must point to the build-once package artifact.');
const packedFileNames = readdirSync(packDir);
const names = ['client-api', 'client-api-react', 'js-upload-api', 'node-api'];
const tarballs = Object.fromEntries(names.map((name) => {
    const pattern = new RegExp(`^graphistry-${name}-[0-9].*\\.tgz$`);
    const file = packedFileNames.find((candidate) => pattern.test(candidate));
    assert.ok(file, `A5_PACK_DIR is missing graphistry-${name}-<version>.tgz`);
    return [`@graphistry/${name}`, resolve(packDir, file)];
}));
const work = await mkdtemp(resolve(tmpdir(), 'graphistry-react-tarball-matrix-'));

function run(command, args, cwd, options = {}) {
    const result = spawnSync(command, args, { cwd, stdio: options.capture ? 'pipe' : 'inherit', encoding: 'utf8', env: options.env });
    if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} failed (${result.status}): ${result.stderr || result.stdout || ''}`);
    return result.stdout || '';
}

function verifySingleReact(cwd, expectedVersionSpec) {
    const tree = JSON.parse(run('npm', ['ls', 'react', '--all', '--json'], cwd, { capture: true }));
    const versions = new Set();
    const instances = [];
    function visit(dependencies, chain = []) {
        for (const [name, dependency] of Object.entries(dependencies || {})) {
            if (name === 'react' && dependency.version) {
                versions.add(dependency.version);
                instances.push({ path: [...chain, name].join(' > '), version: dependency.version, deduped: dependency.deduped === true });
            }
            visit(dependency.dependencies, [...chain, name]);
        }
    }
    visit(tree.dependencies);
    assert.ok(instances.length > 0, 'npm ls react did not report a React package');
    const actualVersion = assertExpectedReactVersion(versions, expectedVersionSpec, cwd);
    writeFileSync(resolve(cwd, 'npm-ls-react.json'), `${JSON.stringify({ versions: [...versions], instances }, null, 2)}\n`);
    console.log(`npm ls react: ${cwd} -> ${actualVersion} (expected ${expectedVersionSpec})`);
}

const allFixtures = ['react16-14', 'react17', 'react18-strict', 'react19'];
const selectedFixture = process.env.A5_REACT_FIXTURE;
const fixtures = selectedFixture ? [selectedFixture] : allFixtures;
assert.ok(fixtures.every((fixture) => allFixtures.includes(fixture)),
    `A5_REACT_FIXTURE must be one of: ${allFixtures.join(', ')}`);

for (const fixture of fixtures) {
    const source = resolve(here, 'fixtures', fixture);
    const cwd = resolve(work, fixture);
    await mkdir(cwd, { recursive: true });
    const manifest = JSON.parse(await readFile(resolve(source, 'package.json'), 'utf8'));
    const expectedReactVersion = manifest.dependencies?.react;
    assert.ok(expectedReactVersion, `${fixture} must declare its expected React version`);
    manifest.dependencies = { ...(manifest.dependencies || {}), ...Object.fromEntries(Object.entries(tarballs).map(([name, file]) => [name, `file:${file}`])) };
    await writeFile(resolve(cwd, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);
    await copyFile(resolve(source, 'package-lock.json'), resolve(cwd, 'package-lock.json'));
    await copyFile(resolve(here, 'react-fixture-runner.cjs'), resolve(cwd, 'test.cjs'));
    await copyFile(resolve(here, 'react-fixture-runner-esm.mjs'), resolve(cwd, 'test-esm.mjs'));
    await copyFile(resolve(here, 'defaults-only.cjs'), resolve(cwd, 'defaults-only.cjs'));
    if (fixture === 'react18-strict' || fixture === 'react19') {
        await copyFile(resolve(here, 'packed/s5-types.tsx'), resolve(cwd, 's5-types.tsx'));
        await copyFile(resolve(here, 'published-react-lifecycle.test.mjs'), resolve(cwd, 'published-react-lifecycle.test.mjs'));
    }
    await writeFile(resolve(cwd, 'Graphistry.cjs'), "module.exports = require('@graphistry/client-api-react');\n");
    run('npm', ['install', '--no-audit', '--no-fund', '--legacy-peer-deps'], cwd);
    verifySingleReact(cwd, expectedReactVersion);
    if (fixture === 'react18-strict' || fixture === 'react19') {
        run(resolve(cwd, 'node_modules/.bin/tsc'), [
            '--noEmit', '--strict', '--skipLibCheck', 'false', '--jsx', 'react-jsx',
            '--esModuleInterop', '--moduleResolution', 'node16', '--module', 'node16',
            '--target', 'es2020', 's5-types.tsx'
        ], cwd);
        run(resolve(cwd, 'node_modules/.bin/tsc'), [
            '--noEmit', '--strict', '--skipLibCheck', 'false', '--jsx', 'react-jsx',
            '--esModuleInterop', '--moduleResolution', 'bundler', '--module', 'esnext',
            '--target', 'es2020', 's5-types.tsx'
        ], cwd);
        console.log(`S5 TypeScript node16/bundler PASS (${fixture})`);
        run('npm', ['exec', '--yes', '--package=typescript@4.6.4', '--', 'tsc',
            '--noEmit', '--strict', '--skipLibCheck', 'false', '--jsx', 'react-jsx',
            '--esModuleInterop', '--moduleResolution', 'node', '--module', 'commonjs',
            '--target', 'es2020', 's5-types.tsx'], cwd);
        console.log(`S5 TypeScript 4.6 legacy node floor PASS (${fixture})`);
        // Hooks + real Graphistry lifecycle on the published package (react-dom/client, StrictMode).
        run(process.execPath, ['published-react-lifecycle.test.mjs'], cwd);
    }
    const importEntry = resolve(cwd, 'import-smoke.mjs');
    await writeFile(importEntry, [
        "import * as root from '@graphistry/client-api-react';",
        "import { Graphistry as deepGraphistry } from '@graphistry/client-api-react/dist/index.esm.js';",
        "if (!root.Graphistry || !deepGraphistry) throw new Error('ESM import did not expose Graphistry');",
        ""
    ].join('\n'));
    const importBundle = resolve(cwd, 'import-smoke.bundle.mjs');
    await build({ absWorkingDir: cwd, entryPoints: [importEntry], bundle: true, platform: 'node', format: 'esm',
        outfile: importBundle, logLevel: 'silent' });
    await import(pathToFileURL(importBundle));
    console.log(fixture + ': packed root/deep ESM imports PASS');
    const directNodeImports = [
        ['package root', "import * as root from '@graphistry/client-api-react'; if (!root.Graphistry) throw new Error('Missing root Graphistry export');"],
        ['deep ESM file', "import { Graphistry } from '@graphistry/client-api-react/dist/index.esm.js'; if (!Graphistry) throw new Error('Missing deep Graphistry export');"]
    ].map(([label, source]) => {
        const result = spawnSync(process.execPath, ['--input-type=module', '--eval', source], {
            cwd, encoding: 'utf8'
        });
        return { label, status: result.status, stdout: result.stdout, stderr: result.stderr };
    });
    const directFailures = directNodeImports.filter(({ status }) => status !== 0);
    assert.equal(directFailures.length, 0,
        fixture + ': direct Node ESM import failed\n' + JSON.stringify(directFailures, null, 2));
    console.log(fixture + ': direct Node package-root and deep ESM imports PASS');
    // Behavioral runner, twice: package root via require (CJS build) and via import (ESM build).
    // REACT_FIXTURE comes from the fixture's own `npm test` script so both modes match it exactly.
    const reactFixture = /REACT_FIXTURE=(\S+)/.exec(manifest.scripts?.test || '')?.[1];
    assert.ok(reactFixture, `${fixture} package.json test script must set REACT_FIXTURE`);
    const fixtureEnv = { ...process.env, REACT_FIXTURE: reactFixture };
    const runBehavior = (entry) => {
        const result = spawnSync(process.execPath, [entry], { cwd, encoding: 'utf8',
            env: { ...fixtureEnv, A5_WIRE_TRACE_FILE: resolve(cwd, `${entry}.wire.json`) } });
        assert.equal(result.status, 0, `${fixture} ${entry} failed: ${result.stderr || result.stdout}`);
        writeFileSync(resolve(cwd, `${entry}.stdout.log`), result.stdout);
        writeFileSync(resolve(cwd, `${entry}.stderr.log`), result.stderr);
        return result;
    };
    const cjsLog = runBehavior('test.cjs');
    const esmLog = runBehavior('test-esm.mjs');
    assert.ok(cjsLog.stdout.trim(), `${fixture}: behavioral runner printed its log`);
    assert.equal(esmLog.stdout, cjsLog.stdout, `${fixture}: behavioral ESM and CJS stdout logs differ`);
    assert.equal(esmLog.stderr, cjsLog.stderr, `${fixture}: behavioral ESM and CJS stderr logs differ`);
    process.stdout.write(cjsLog.stdout);
    const digest = createHash('sha256').update(cjsLog.stdout).update('\0').update(cjsLog.stderr).digest('hex');
    console.log(`${fixture}: behavioral CJS/ESM log parity PASS (stdout+stderr sha256 ${digest})`);
}
console.log(`Fresh tarball installs PASS: ${fixtures.join(', ')}; npm ls reports exactly one React version per app.`);
