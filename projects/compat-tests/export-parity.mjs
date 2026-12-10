import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const packDir = process.env.A5_PACK_DIR;
assert.ok(packDir, 'A5_PACK_DIR must point to the build-once artifact directory.');
const tarballs = readdirSync(packDir).filter((name) => /^graphistry-client-api-[0-9].*\.tgz$/.test(name));
assert.equal(tarballs.length, 1, `Expected one client-api tarball, found ${tarballs.join(', ')}`);
const work = await mkdtemp(join(tmpdir(), 'graphistry-export-parity-'));
const extracted = join(work, 'package');
const tar = spawnSync('tar', ['-xzf', join(packDir, tarballs[0]), '-C', work], { encoding: 'utf8' });
if (tar.status !== 0) throw new Error(`tar extraction failed: ${tar.stderr}`);
const cjsPath = join(work, 'package', 'dist', 'index.full.cjs.min.js');
const esmPath = join(work, 'package', 'dist', 'index.full.mjs');
const require = createRequire(join(work, 'parity.cjs'));
const cjsNames = Object.keys(require(cjsPath)).sort();
const esm = await import(pathToFileURL(esmPath).href);
const esmNames = Object.keys(esm).filter((name) => name !== 'default').sort();
assert.deepEqual(cjsNames, esmNames, 'CJS and ESM named runtime export names differ');
assert.deepEqual(Object.keys(esm.default).sort(), cjsNames, 'ESM default export must be the named export namespace');

function declaredNames(text) {
    const names = new Set();
    const declarations = /\bexport\s+(?:(?:declare|abstract)\s+)*(?:class|const|function|interface|type|enum|namespace)\s+([A-Za-z_$][\w$]*)/g;
    for (const match of text.matchAll(declarations)) names.add(match[1]);
    const lists = /\bexport\s*\{([^}]+)\}/g;
    for (const match of text.matchAll(lists)) {
        for (const part of match[1].split(',')) {
            const tokens = part.trim().split(/\s+as\s+/);
            const name = tokens.at(-1)?.trim();
            if (name) names.add(name);
        }
    }
    return names;
}
const dts = await readFile(join(extracted, 'dist', 'index.d.ts'), 'utf8');
const dmts = await readFile(join(extracted, 'dist', 'index.d.mts'), 'utf8');
const cjsTypes = declaredNames(dts);
const esmTypes = declaredNames(dmts);
assert.deepEqual([...cjsTypes].sort(), [...esmTypes].sort(), 'CJS/ESM named declaration exports differ');
assert.match(dmts, /export\s+default\s+Graphistry/, 'ESM declarations must include the default namespace export');
const missing = cjsNames.filter((name) => !cjsTypes.has(name));
assert.deepEqual(missing, [], `Runtime exports missing declarations: ${missing.join(', ')}`);
const declarationOnly = [...cjsTypes].filter((name) => !cjsNames.includes(name)).sort();
const expectedTypeOnly = [
    'AxisConfiguration', 'AxisRow', 'CategoricalValueMapping', 'ColorMapping', 'EncodingOption', 'GraphistryApiSetting', 'GraphistryCallback',
    'GraphistryJSOptions', 'GraphistryModels', 'GraphistryOperator', 'GraphistryState',
    'GraphistryLegacyObservable', 'GraphistryStateChain', 'GraphistryStateData', 'GraphistryStream', 'GraphType', 'IconMapping', 'IconOption', 'LabelEvent',
    'PanelName', 'SelectionUpdate', 'SizeEncodingOption', 'SizeMapping', 'ValueMapping', 'Variation'
].sort();
assert.deepEqual(declarationOnly, expectedTypeOnly, 'Unexpected type-only declaration exports');

// The upload API's additive GFQL subpath has its own CJS/ESM entrypoints and declarations.
const uploadTarballs = readdirSync(packDir).filter((name) => /^graphistry-js-upload-api-[0-9].*\.tgz$/.test(name));
assert.equal(uploadTarballs.length, 1, `Expected one js-upload-api tarball, found ${uploadTarballs.join(', ')}`);
const uploadWork = join(work, 'upload');
await import('node:fs/promises').then(({ mkdir }) => mkdir(uploadWork, { recursive: true }));
const uploadTar = spawnSync('tar', ['-xzf', join(packDir, uploadTarballs[0]), '-C', uploadWork], { encoding: 'utf8' });
if (uploadTar.status !== 0) throw new Error(`upload tar extraction failed: ${uploadTar.stderr}`);
const uploadRoot = join(uploadWork, 'package');
const gfqlRequire = createRequire(join(uploadWork, 'parity.cjs'));
const gfqlCjsPath = join(uploadRoot, 'dist', 'cjs', 'gfql', 'index.js');
const gfqlEsmPath = join(uploadRoot, 'dist', 'gfql', 'index.js');
const gfqlCjsNames = Object.keys(gfqlRequire(gfqlCjsPath)).sort();
const gfqlEsmNames = Object.keys(await import(pathToFileURL(gfqlEsmPath).href)).sort();
assert.deepEqual(gfqlCjsNames, gfqlEsmNames, 'GFQL CJS and ESM runtime export names differ');
async function gfqlDeclarationNames(directory) {
    const names = new Set();
    for (const file of readdirSync(directory).filter((name) => name.endsWith('.d.ts'))) {
        for (const name of declaredNames(await readFile(join(directory, file), 'utf8'))) names.add(name);
    }
    return names;
}
const gfqlCjsTypes = await gfqlDeclarationNames(join(uploadRoot, 'dist', 'cjs', 'gfql'));
const gfqlEsmTypes = await gfqlDeclarationNames(join(uploadRoot, 'dist', 'gfql'));
assert.deepEqual([...gfqlCjsTypes].sort(), [...gfqlEsmTypes].sort(), 'GFQL CJS/ESM declaration exports differ');
const gfqlMissing = gfqlCjsNames.filter((name) => !gfqlCjsTypes.has(name));
assert.deepEqual(gfqlMissing, [], `GFQL runtime exports missing declarations: ${gfqlMissing.join(', ')}`);
console.log(`Export parity PASS: ${cjsNames.length} client-api CJS + ESM names; ${gfqlCjsNames.length} GFQL CJS + ESM names; ${declarationOnly.length} documented type-only names.`);
