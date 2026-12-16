import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const packDir = process.env.A5_PACK_DIR;
assert.ok(packDir, 'A5_PACK_DIR must point to the build-once artifact directory.');
const tarballs = readdirSync(packDir).filter((name) => /^graphistry-client-api-[0-9].*\.tgz$/.test(name));
assert.equal(tarballs.length, 1, `Expected one client-api tarball, found ${tarballs.join(', ')}`);
const work = await mkdtemp(join(tmpdir(), 'graphistry-export-parity-'));
try {
    const extracted = join(work, 'package');
    const tar = spawnSync('tar', ['-xzf', join(packDir, tarballs[0]), '-C', work], { encoding: 'utf8' });
    if (tar.status !== 0) throw new Error(`tar extraction failed: ${tar.error?.message || tar.stderr}`);
    const cjsPath = join(work, 'package', 'dist', 'index.full.cjs.min.js');
    const esmPath = join(work, 'package', 'dist', 'index.full.mjs');
    const require = createRequire(join(work, 'parity.cjs'));
    const cjsNames = Object.keys(require(cjsPath)).sort();
    const esm = await import(pathToFileURL(esmPath).href);
    const esmNames = Object.keys(esm).filter((name) => name !== 'default').sort();
    assert.deepEqual(cjsNames, esmNames, 'CJS and ESM named runtime export names differ');
    assert.deepEqual(Object.keys(esm.default).sort(), cjsNames, 'ESM default export must be the named export namespace');

    function declaredNames(text) {
        const values = new Set();
        const types = new Set();
        const valueDecls = /\bexport\s+(?:(?:declare|abstract)\s+)*(?:class|const|function|enum|namespace)\s+([A-Za-z_$][\w$]*)/g;
        for (const match of text.matchAll(valueDecls)) values.add(match[1]);
        const typeDecls = /\bexport\s+(?:declare\s+)?(?:interface|type)\s+([A-Za-z_$][\w$]*)/g;
        for (const match of text.matchAll(typeDecls)) types.add(match[1]);
        const valueLists = /\bexport\s*\{([^}]+)\}/g;
        for (const match of text.matchAll(valueLists)) {
            for (const part of match[1].split(',')) {
                const cleaned = part.trim();
                const isTypeItem = /^type\s+/.test(cleaned);
                const tokens = cleaned.replace(/^type\s+/, '').split(/\s+as\s+/);
                const name = tokens.at(-1)?.trim();
                if (name) (isTypeItem ? types : values).add(name);
            }
        }
        const typeLists = /\bexport\s+type\s*\{([^}]+)\}/g;
        for (const match of text.matchAll(typeLists)) {
            for (const part of match[1].split(',')) {
                const tokens = part.trim().split(/\s+as\s+/);
                const name = tokens.at(-1)?.trim();
                if (name) types.add(name);
            }
        }
        return { values, types };
    }
    const dts = await readFile(join(extracted, 'dist', 'index.d.ts'), 'utf8');
    const dmts = await readFile(join(extracted, 'dist', 'index.d.mts'), 'utf8');
    const cjsDecls = declaredNames(dts);
    const esmDecls = declaredNames(dmts);
    assert.deepEqual([...cjsDecls.values].sort(), [...esmDecls.values].sort(), 'CJS/ESM named value declaration exports differ');
    assert.deepEqual([...cjsDecls.types].sort(), [...esmDecls.types].sort(), 'CJS/ESM named type declaration exports differ');
    assert.match(dmts, /export\s+default\s+Graphistry/, 'ESM declarations must include the default namespace export');
    const missing = cjsNames.filter((name) => !cjsDecls.values.has(name));
    assert.deepEqual(missing, [], `Runtime exports missing value declarations: ${missing.join(', ')}`);
    const extraValues = [...cjsDecls.values].filter((name) => !cjsNames.includes(name));
    assert.deepEqual(extraValues, [], `Value declarations without runtime exports: ${extraValues.join(', ')}`);
    const declarationOnly = [...cjsDecls.types].filter((name) => !cjsNames.includes(name)).sort();
    const expectedTypeOnly = [
        'AxisConfiguration', 'AxisRow', 'CategoricalValueMapping', 'ColorMapping', 'EncodingOption', 'GraphistryApiSetting', 'GraphistryCallback',
        'GraphistryJSOptions', 'GraphistryModels', 'GraphistryOperator', 'GraphistryState',
        'GraphistryLegacyObservable', 'GraphistryStateChain', 'GraphistryStateData', 'GraphistryStream', 'GraphType', 'IconMapping', 'IconOption', 'LabelEvent',
        'PanelName', 'SelectionUpdate', 'SizeEncodingOption', 'SizeMapping', 'ValueMapping', 'Variation'
    ].sort();
    assert.deepEqual(declarationOnly, expectedTypeOnly, 'Unexpected type-only declaration exports');
    console.log(`Export parity PASS: ${cjsNames.length} CJS + ESM runtime names; ${declarationOnly.length} documented type-only names.`);
} finally {
    await rm(work, { recursive: true, force: true });
}
