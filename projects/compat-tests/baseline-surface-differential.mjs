#!/usr/bin/env node
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [baselineDirArg, candidateDirArg] = process.argv.slice(2);
if (!baselineDirArg || !candidateDirArg) throw new Error('usage: baseline-surface-differential.mjs <5.1.10-tarballs> <candidate-tarballs>');
const baselineDir = resolve(baselineDirArg);
const candidateDir = resolve(candidateDirArg);
const baselineVersion = process.env.BASELINE_VERSION;
if (!baselineVersion) throw new Error('Set BASELINE_VERSION to the published surface baseline.');
const candidateVersion = process.env.CANDIDATE_VERSION || 'unknown';
const discover = process.env.A5_DISCOVER === '1';
const packageSlugs = ['client-api', 'client-api-react', 'js-upload-api', 'node-api'];
const packageNames = Object.fromEntries(packageSlugs.map((slug) => [slug, `@graphistry/${slug}`]));
const work = mkdtempSync(join(tmpdir(), 'graphistry-surface-'));

function archiveFor(dir, slug, version) {
  const file = join(dir, `graphistry-${slug}-${version}.tgz`);
  return file;
}
function sha256(file) { return createHash('sha256').update(readFileSync(file)).digest('hex'); }
function pathsInArchive(file) {
  return execFileSync('tar', ['-tzf', file], { encoding: 'utf8' }).trim().split('\n')
    .filter((path) => path.startsWith('package/') && !path.endsWith('/'))
    .map((path) => path.slice('package/'.length)).sort();
}
function extract(file, dir) {
  mkdirSync(dir, { recursive: true });
  execFileSync('tar', ['-xzf', file, '--strip-components=1', '-C', dir]);
  return JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
}
function sourcePathSpecifier(packageName, target) {
  return `${packageName}/${target.replace(/^\.\//, '')}`;
}

const baselineTarballs = packageSlugs.map((slug) => archiveFor(baselineDir, slug, baselineVersion));
const candidateTarballs = packageSlugs.map((slug) => archiveFor(candidateDir, slug, candidateVersion));
for (const path of [...baselineTarballs, ...candidateTarballs]) assert.ok(readFileSync(path).length > 0, `missing tarball ${path}`);
const extracted = { baseline: {}, candidate: {} };
const pathDiffs = [];
const packageMetadata = {};
for (const slug of packageSlugs) {
  const oldArchive = archiveFor(baselineDir, slug, baselineVersion);
  const newArchive = archiveFor(candidateDir, slug, candidateVersion);
  const oldPaths = pathsInArchive(oldArchive);
  const newPaths = pathsInArchive(newArchive);
  const missing = oldPaths.filter((path) => !newPaths.includes(path));
  const added = newPaths.filter((path) => !oldPaths.includes(path));
  if (missing.length) pathDiffs.push({ package: packageNames[slug], missing });
  packageMetadata[slug] = {
    name: packageNames[slug],
    baselineTarballSha256: sha256(oldArchive),
    candidateTarballSha256: sha256(newArchive),
    baselineFileCount: oldPaths.length,
    candidateFileCount: newPaths.length,
    missingTarballPaths: missing,
    addedTarballPaths: added,
  };
  extracted.baseline[slug] = extract(oldArchive, join(work, 'baseline', slug));
  extracted.candidate[slug] = extract(newArchive, join(work, 'candidate', slug));
}

const surfaceAllowlistPath = resolve(fileURLToPath(new URL('./surface-allowlist.json', import.meta.url)));
const surfaceAllowlist = JSON.parse(readFileSync(surfaceAllowlistPath, 'utf8'));
const baselinePolicy = surfaceAllowlist.baselines?.[baselineVersion] || {};
const allowedMissingPaths = new Set((baselinePolicy.missingTarballPaths || []).map((entry) => `${entry.package}:${entry.path}`));
const allowedMissingExports = new Set((baselinePolicy.removedExportNames || []).map((entry) => `${entry.package}:${entry.mode}:${entry.name}`));
const allowedUnresolved = new Set((baselinePolicy.unresolvedPaths || []).map((entry) => `${entry.package}:${entry.mode}:${entry.path}`));

const consumers = {};
for (const side of ['baseline', 'candidate']) {
  const consumerDir = join(work, `consumer-${side}`);
  mkdirSync(consumerDir, { recursive: true });
  const tarballs = (side === 'baseline' ? baselineTarballs : candidateTarballs);
  execFileSync('npm', ['install', '--prefix', consumerDir, '--no-audit', '--no-fund', ...tarballs, 'react@18.3.1', 'react-dom@18.3.1'], { stdio: 'pipe' });
  consumers[side] = consumerDir;
}

const probes = {};
for (const side of ['baseline', 'candidate']) {
  const consumerDir = consumers[side];
  const paths = [];
  for (const slug of packageSlugs) {
    const name = packageNames[slug];
    const manifest = extracted.baseline[slug];
    const specifiers = new Set([name]);
    for (const key of Object.keys(manifest.exports || {})) {
      if (key === '.') specifiers.add(name);
      else if (!key.includes('*')) specifiers.add(`${name}/${key.replace(/^\.\//, '')}`);
    }
    for (const target of [manifest.main, manifest.module, manifest.browser]) {
      if (typeof target === 'string') specifiers.add(sourcePathSpecifier(name, target));
    }
    if (slug === 'client-api-react') {
      specifiers.add(`${name}/dist/index.cjs.min`);
      specifiers.add(`${name}/README.md`);
    }
    for (const specifier of specifiers) paths.push({ package: name, specifier, root: specifier === name });
  }
  const probeFile = join(consumerDir, 'surface-probe.mjs');
  writeFileSync(probeFile, `
    import { createRequire } from 'node:module';
    const require = createRequire(import.meta.url);
    const roots = ${JSON.stringify(packageSlugs.map((slug) => packageNames[slug]))};
    const paths = ${JSON.stringify(paths)};
    const results = { roots: {}, paths: [] };
    const names = (value) => value && (typeof value === 'object' || typeof value === 'function') ? Object.keys(value).sort() : [];
    for (const name of roots) {
      const entry = { require: null, import: null, errors: [] };
      try { const value = require(name); entry.require = { resolved: require.resolve(name), names: names(value) }; }
      catch (error) { entry.errors.push({ mode: 'require', message: error.message }); }
      try { const value = await import(name); entry.import = { resolved: import.meta.resolve(name), names: names(value), defaultNames: names(value.default) }; }
      catch (error) { entry.errors.push({ mode: 'import', message: error.message }); }
      results.roots[name] = entry;
    }
    for (const item of paths) {
      const entry = { package: item.package, specifier: item.specifier, require: null, import: null, errors: [] };
      try { entry.require = require.resolve(item.specifier); } catch (error) { entry.errors.push({ mode: 'require', message: error.message }); }
      try { entry.import = import.meta.resolve(item.specifier); } catch (error) { entry.errors.push({ mode: 'import', message: error.message }); }
      results.paths.push(entry);
    }
    console.log(JSON.stringify(results));
  `);
  const output = execFileSync('node', [probeFile], { encoding: 'utf8' });
  probes[side] = JSON.parse(output);
}

const deltas = [];
for (const [packageName, info] of Object.entries(probes.baseline.roots)) {
  const next = probes.candidate.roots[packageName];
  for (const mode of ['require', 'import']) {
    const oldEntry = info[mode];
    const newEntry = next?.[mode];
    if (!oldEntry || !newEntry) {
      deltas.push({ id: `${packageName}:${mode}:root-resolution`, package: packageName, mode, baseline: oldEntry, candidate: newEntry });
      continue;
    }
    const candidateNames = new Set(newEntry.names || []);
    const missingNames = (oldEntry.names || []).filter((name) => !candidateNames.has(name));
    for (const name of missingNames) deltas.push({ id: `${packageName}:${mode}:export:${name}`, package: packageName, mode, name });
    if (mode === 'import') {
      const newDefaultNames = new Set(newEntry.defaultNames || []);
      for (const name of (oldEntry.defaultNames || []).filter((item) => !newDefaultNames.has(item))) {
        deltas.push({ id: `${packageName}:default-import:export:${name}`, package: packageName, mode: 'default-import', name });
      }
    }
  }
}
const oldPathResults = new Map(probes.baseline.paths.map((entry) => [`${entry.package}:${entry.specifier}`, entry]));
const newPathResults = new Map(probes.candidate.paths.map((entry) => [`${entry.package}:${entry.specifier}`, entry]));
for (const [key, oldEntry] of oldPathResults) {
  const next = newPathResults.get(key);
  if (!next) {
    deltas.push({ id: `${oldEntry.package}:surface-probe-missing:${oldEntry.specifier}`, package: oldEntry.package, mode: 'both', path: oldEntry.specifier });
    continue;
  }
  for (const mode of ['require', 'import']) {
    if (oldEntry[mode] && !next[mode]) deltas.push({ id: `${oldEntry.package}:${mode}:path:${oldEntry.specifier}`, package: oldEntry.package, mode, path: oldEntry.specifier });
  }
}
for (const diff of pathDiffs) {
  for (const path of diff.missing) {
    const key = `${diff.package}:${path}`;
    if (!allowedMissingPaths.has(key)) deltas.push({ id: `${diff.package}:tarball-path:${path}`, package: diff.package, mode: 'file', path });
  }
}
const unapproved = deltas.filter((delta) => {
  if (delta.id.includes(':export:')) return !allowedMissingExports.has(`${delta.package}:${delta.mode}:${delta.name}`);
  if (delta.path) return !allowedUnresolved.has(`${delta.package}:${delta.mode}:${delta.path}`);
  return true;
});
const expected = [
  ...[...allowedMissingPaths].map((key) => `path:${key}`),
  ...[...allowedMissingExports].map((key) => `export:${key}`),
  ...[...allowedUnresolved].map((key) => `unresolved:${key}`),
];
const missingExpected = expected.filter((id) => !deltas.some((delta) => id.endsWith(delta.id)));
const report = {
  baselineVersion,
  candidateVersion,
  packages: packageMetadata,
  baselineProbe: probes.baseline,
  candidateProbe: probes.candidate,
  differences: deltas,
  unapproved: discover ? [] : unapproved,
  missingExpected: discover ? [] : missingExpected,
};
const reportPath = process.env.A5_SURFACE_REPORT_PATH;
if (reportPath) writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ baselineVersion, candidateVersion, removedPathCount: pathDiffs.reduce((sum, diff) => sum + diff.missing.length, 0), deltas, unapproved: report.unapproved, missingExpected: report.missingExpected }, null, 2));
if (!discover) {
  assert.deepEqual(unapproved, [], 'Unapproved baseline surface differences');
  assert.deepEqual(missingExpected, [], 'Expected baseline surface differences not observed');
}
rmSync(work, { recursive: true, force: true });
