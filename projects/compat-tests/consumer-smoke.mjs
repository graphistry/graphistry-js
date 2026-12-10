import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { readdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve, dirname, relative, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { assertExpectedReactVersion } from './react-version-check.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');
const packDir = process.env.A5_PACK_DIR;
assert.ok(packDir, 'A5_PACK_DIR must point to the build-once artifact directory.');
const packFiles = readdirSync(packDir);
const packageNames = ['client-api', 'client-api-react', 'js-upload-api', 'node-api'];
const packageTarballs = Object.fromEntries(packageNames.map((name) => {
    const pattern = new RegExp(`^graphistry-${name}-[0-9].*\\.tgz$`);
    const file = packFiles.find((candidate) => pattern.test(candidate));
    assert.ok(file, `Missing graphistry-${name}-<version>.tgz in ${packDir}`);
    return [`@graphistry/${name}`, resolve(packDir, file)];
}));
const packages = Object.values(packageTarballs);
const work = await mkdtemp(resolve(tmpdir(), 'graphistry-packed-consumers-'));

function run(command, args, cwd, options = {}) {
    const result = spawnSync(command, args, { cwd, stdio: options.capture ? 'pipe' : 'inherit', encoding: 'utf8' });
    if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} failed (${result.status}): ${result.stderr || ''}`);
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

async function installFreshApp(source, cwd, { checkSingleReact = true } = {}) {
    await mkdir(cwd, { recursive: true });
    await cp(source, cwd, {
        recursive: true,
        filter: (path) => {
            const name = relative(source, path).split(sep)[0];
            return name !== 'node_modules' && name !== 'build' && name !== 'dist';
        }
    });
    const manifest = JSON.parse(await readFile(resolve(cwd, 'package.json'), 'utf8'));
    const expectedReactVersion = manifest.dependencies?.react;
    manifest.dependencies = { ...(manifest.dependencies || {}), ...Object.fromEntries(Object.entries(packageTarballs).map(([name, file]) => [name, `file:${file}`])) };
    await writeFile(resolve(cwd, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);
    run('npm', ['install', '--no-audit', '--no-fund', '--legacy-peer-deps'], cwd);
    if (checkSingleReact) {
        assert.ok(expectedReactVersion, source + ' must declare React when the single-React check is enabled');
        verifySingleReact(cwd, expectedReactVersion);
    }
    run('npm', ['run', 'build'], cwd);
}

run('npm', ['run', 'test:react-matrix'], resolve(repo, 'projects/compat-tests'));
await installFreshApp(resolve(repo, 'projects/compat-tests/fixtures/vanilla-ts'), resolve(work, 'vanilla-ts'), { checkSingleReact: false });
await installFreshApp(resolve(repo, 'projects/compat-tests/fixtures/vite'), resolve(work, 'react-vite-ts'));
const clientApiAudit = JSON.parse(await readFile(resolve(work, 'react-vite-ts/client-api-copy-audit.json'), 'utf8'));
assert.equal(clientApiAudit.markerCount, 1, 'Vite root + hooks output has one client-api implementation marker');
assert.equal(clientApiAudit.rootEntries.length, 1, 'Vite includes one React package root');
assert.equal(clientApiAudit.hookEntries.length, 1, 'Vite includes one React hooks entry');
assert.deepEqual(clientApiAudit.standaloneClientApi, [], 'hooks import client-api helpers through the root package');
run('npm', ['run', 'test:packed'], resolve(repo, 'projects/compat-tests'));
console.log('Fresh tarball consumers PASS: CJS, ESM, TypeScript, React 16.14/17/18 StrictMode/19, vanilla TS, and React/Vite/TS.');
