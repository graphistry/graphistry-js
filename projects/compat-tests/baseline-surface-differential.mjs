#!/usr/bin/env node
// R4 package-surface differential: every file a published baseline tarball ships is probed as an
// import path (with and without its extension) through both Node resolvers from a consumer
// location. Anything that resolved for baseline consumers but no longer resolves (or resolves to a
// different file) for the candidate is a difference; so are removed tarball paths, root export
// names, and the bytes of files kept only for compatibility. Strict by default: every difference
// needs an entry in surface-allowlist.json for that baseline, and every entry must be observed.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [baselineDirArg, candidateDirArg] = process.argv.slice(2);
if (!baselineDirArg || !candidateDirArg) throw new Error('usage: baseline-surface-differential.mjs <baseline-tarball-dir> <candidate-tarball-dir>');
const baselineDir = resolve(baselineDirArg);
const candidateDir = resolve(candidateDirArg);
const baselineVersion = process.env.BASELINE_VERSION;
if (!baselineVersion) throw new Error('Set BASELINE_VERSION to the published surface baseline.');
const candidateVersion = process.env.CANDIDATE_VERSION || 'unknown';
const discover = process.env.A5_DISCOVER === '1';
if (process.env.A5_REQUIRE_STRICT_REPORT === '1') assert.equal(discover, false, 'strict surface differential cannot run in discovery mode');
const packageSlugs = ['client-api', 'client-api-react', 'js-upload-api', 'node-api'];
const packageNames = Object.fromEntries(packageSlugs.map((slug) => [slug, `@graphistry/${slug}`]));
// Files shipped only so that the tarball stays a superset of the published layout must keep their
// published bytes. js-upload-api's README.json is Markdown despite its name: every published 5.x
// tarball ships it, and tools that read node_modules paths directly may still look for it. It is
// not resolvable through the package exports map, so only its presence and bytes matter.
const byteIdenticalFiles = [['js-upload-api', 'README.json']];

const surfaceAllowlistPath = resolve(fileURLToPath(new URL('./surface-allowlist.json', import.meta.url)));
const surfaceAllowlist = JSON.parse(readFileSync(surfaceAllowlistPath, 'utf8'));
const baselinePolicy = surfaceAllowlist.baselines?.[baselineVersion];
if (!baselinePolicy) throw new Error(`surface-allowlist.json has no policy for baseline ${baselineVersion}; add one (an empty entries list is fine).`);
const allowed = new Map((baselinePolicy.entries || []).map(({ id, reason }) => {
  assert.ok(typeof id === 'string' && id.length, 'surface allowlist entries need an id');
  assert.ok(typeof reason === 'string' && reason.length > 10, `surface allowlist entry ${id} needs a written reason`);
  return [id, reason];
}));

// Probe consumers install from committed lockfiles (surface-consumers/<baseline>/ and
// surface-consumers/candidate/), so no dependency floats between runs.
const consumersDir = resolve(fileURLToPath(new URL('./surface-consumers/', import.meta.url)));
const semver = createRequire(import.meta.url)('semver');

const work = mkdtempSync(join(tmpdir(), 'graphistry-surface-'));
const archiveFor = (dir, slug, version) => join(dir, `graphistry-${slug}-${version}.tgz`);
const sha256 = (data) => createHash('sha256').update(data).digest('hex');
function pathsInArchive(file) {
  return execFileSync('tar', ['-tzf', file], { encoding: 'utf8' }).trim().split('\n')
    .filter((path) => path.startsWith('package/') && !path.endsWith('/'))
    // Some published tarballs list a file as package/./dist/...; it unpacks to the same file.
    .map((path) => path.slice('package/'.length).replace(/^(\.\/)+/, ''))
    .filter((path, index, all) => all.indexOf(path) === index).sort();
}
function extract(file, dir) {
  mkdirSync(dir, { recursive: true });
  execFileSync('tar', ['-xzf', file, '--strip-components=1', '-C', dir]);
  return JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
}
const withoutExtension = (path) => path.replace(/(?<=[^/])\.[^./]+$/, '');

const deltas = [];
const packages = {};
const specifiers = [];
for (const slug of packageSlugs) {
  const name = packageNames[slug];
  const oldArchive = archiveFor(baselineDir, slug, baselineVersion);
  const newArchive = archiveFor(candidateDir, slug, candidateVersion);
  const oldPaths = pathsInArchive(oldArchive);
  const newPaths = new Set(pathsInArchive(newArchive));
  const missing = oldPaths.filter((path) => !newPaths.has(path));
  for (const path of missing) deltas.push({ id: `tarball-path:${name}:${path}`, package: name, path });
  const baselineManifest = extract(oldArchive, join(work, 'baseline', slug));
  extract(newArchive, join(work, 'candidate', slug));
  for (const [byteSlug, path] of byteIdenticalFiles) {
    if (byteSlug !== slug || !oldPaths.includes(path) || !newPaths.has(path)) continue;
    const before = sha256(readFileSync(join(work, 'baseline', slug, path)));
    const after = sha256(readFileSync(join(work, 'candidate', slug, path)));
    if (before !== after) deltas.push({ id: `bytes:${name}:${path}`, package: name, path, before, after });
  }
  packages[slug] = {
    name,
    baselineTarballSha256: sha256(readFileSync(oldArchive)),
    candidateTarballSha256: sha256(readFileSync(newArchive)),
    baselineFileCount: oldPaths.length,
    candidateFileCount: newPaths.size,
    missingTarballPaths: missing,
    addedTarballPaths: [...newPaths].filter((path) => !oldPaths.includes(path)),
  };
  // Every baseline file, with and without its last extension, plus the declared entry points.
  const candidates = new Set([name]);
  for (const path of oldPaths) {
    candidates.add(`${name}/${path}`);
    const bare = withoutExtension(path);
    if (bare !== path) candidates.add(`${name}/${bare}`);
  }
  for (const key of Object.keys(baselineManifest.exports || {})) {
    if (key !== '.' && !key.includes('*')) candidates.add(`${name}/${key.replace(/^\.\//, '')}`);
  }
  for (const target of [baselineManifest.main, baselineManifest.module, baselineManifest.browser]) {
    if (typeof target === 'string') candidates.add(`${name}/${target.replace(/^\.\//, '')}`);
  }
  for (const specifier of [...candidates].sort()) specifiers.push({ package: name, specifier });
}

const integrityOf = (file) => `sha512-${createHash('sha512').update(readFileSync(file)).digest('base64')}`;
function installLockedConsumer(side, consumerDir) {
  const lockDir = join(consumersDir, side === 'baseline' ? baselineVersion : 'candidate');
  if (!existsSync(join(lockDir, 'package-lock.json'))) {
    throw new Error(`Missing locked probe consumer ${lockDir}; add package.json and package-lock.json for it (see compat-tests/README.md).`);
  }
  cpSync(join(lockDir, 'package.json'), join(consumerDir, 'package.json'));
  cpSync(join(lockDir, 'package-lock.json'), join(consumerDir, 'package-lock.json'));
  execFileSync('npm', ['ci', '--prefix', consumerDir, '--no-audit', '--no-fund'], { stdio: 'pipe' });
  const lock = JSON.parse(readFileSync(join(consumerDir, 'package-lock.json'), 'utf8'));
  if (side === 'baseline') {
    // The baseline lock installs the published packages from the registry; tie each one to the
    // sha256-pinned tarball that run-packed-differential.sh verified.
    for (const slug of packageSlugs) {
      const entry = lock.packages?.[`node_modules/${packageNames[slug]}`];
      assert.equal(entry?.version, baselineVersion, `${lockDir} must lock ${packageNames[slug]}@${baselineVersion}`);
      assert.equal(entry.integrity, integrityOf(archiveFor(baselineDir, slug, baselineVersion)), `${lockDir} locks different bytes for ${packageNames[slug]}@${baselineVersion} than the pinned baseline tarball`);
    }
    return;
  }
  // The candidate lock holds the candidate's third-party dependencies and peers; the candidate
  // tarballs are unpacked over it. Every declared dependency must be satisfied by the locked tree.
  for (const slug of packageSlugs) {
    const target = join(consumerDir, 'node_modules', packageNames[slug]);
    rmSync(target, { recursive: true, force: true });
    mkdirSync(target, { recursive: true });
    execFileSync('tar', ['-xzf', archiveFor(candidateDir, slug, candidateVersion), '--strip-components=1', '-C', target]);
  }
  for (const slug of packageSlugs) {
    const manifest = JSON.parse(readFileSync(join(consumerDir, 'node_modules', packageNames[slug], 'package.json'), 'utf8'));
    for (const [name, range] of Object.entries({ ...manifest.peerDependencies, ...manifest.dependencies })) {
      if (Object.values(packageNames).includes(name)) continue;
      const file = join(consumerDir, 'node_modules', name, 'package.json');
      const installed = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).version : null;
      assert.ok(installed && semver.satisfies(installed, range), `${packageNames[slug]} needs ${name}@${range} but ${lockDir} locks ${installed || 'nothing'}; update that lockfile.`);
    }
  }
}

function probe(side) {
  const consumerDir = join(work, `consumer-${side}`);
  mkdirSync(consumerDir, { recursive: true });
  installLockedConsumer(side, consumerDir);
  const probeFile = join(consumerDir, 'surface-probe.mjs');
  writeFileSync(probeFile, `
    import { createRequire } from 'node:module';
    import { statSync } from 'node:fs';
    import { join, relative } from 'node:path';
    import { fileURLToPath } from 'node:url';
    const require = createRequire(import.meta.url);
    const roots = ${JSON.stringify(packageSlugs.map((slug) => packageNames[slug]))};
    const specifiers = ${JSON.stringify(specifiers)};
    const roots_ = Object.fromEntries(roots.map((name) => [name, join(process.cwd(), 'node_modules', name) + '/']));
    const names = (value) => value && (typeof value === 'object' || typeof value === 'function') ? Object.keys(value).sort() : [];
    const isFile = (path) => { try { return statSync(path).isFile(); } catch { return false; } };
    // Paths are reported relative to the owning package so baseline and candidate compare directly.
    const local = (pkg, path) => roots_[pkg] && path.startsWith(roots_[pkg]) ? relative(roots_[pkg], path) : path;
    const results = { roots: {}, paths: [] };
    for (const name of roots) {
      const entry = { require: null, import: null, errors: [] };
      try { const value = require(name); entry.require = { resolved: local(name, require.resolve(name)), names: names(value) }; }
      catch (error) { entry.errors.push({ mode: 'require', message: error.message }); }
      try { const value = await import(name); entry.import = { resolved: local(name, fileURLToPath(import.meta.resolve(name))), names: names(value), defaultNames: names(value.default) }; }
      catch (error) { entry.errors.push({ mode: 'import', message: error.message }); }
      results.roots[name] = entry;
    }
    for (const item of specifiers) {
      const entry = { package: item.package, specifier: item.specifier, require: null, import: null };
      try { entry.require = local(item.package, require.resolve(item.specifier)); } catch {}
      // import.meta.resolve does not check that the target exists; a resolution counts only when it
      // names an existing file, as an actual import would require.
      try {
        const url = import.meta.resolve(item.specifier);
        const path = url.startsWith('file:') ? fileURLToPath(url) : null;
        if (path && isFile(path)) entry.import = local(item.package, path);
      } catch {}
      results.paths.push(entry);
    }
    console.log(JSON.stringify(results));
  `);
  return JSON.parse(execFileSync('node', [probeFile], { cwd: consumerDir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
}

const probes = { baseline: probe('baseline'), candidate: probe('candidate') };
for (const [packageName, info] of Object.entries(probes.baseline.roots)) {
  const next = probes.candidate.roots[packageName];
  for (const mode of ['require', 'import']) {
    const oldEntry = info[mode];
    const newEntry = next?.[mode];
    if (!oldEntry) continue;
    if (!newEntry) {
      deltas.push({ id: `root:${mode}:${packageName}`, package: packageName, mode, baseline: oldEntry, candidate: null, errors: next?.errors });
      continue;
    }
    const candidateNames = new Set(newEntry.names || []);
    for (const name of (oldEntry.names || []).filter((item) => !candidateNames.has(item))) {
      deltas.push({ id: `export:${mode}:${packageName}:${name}`, package: packageName, mode, name });
    }
    if (mode === 'import') {
      const newDefaultNames = new Set(newEntry.defaultNames || []);
      for (const name of (oldEntry.defaultNames || []).filter((item) => !newDefaultNames.has(item))) {
        deltas.push({ id: `default-export:${packageName}:${name}`, package: packageName, mode: 'default-import', name });
      }
    }
  }
}
const candidatePaths = new Map(probes.candidate.paths.map((entry) => [entry.specifier, entry]));
for (const oldEntry of probes.baseline.paths) {
  const next = candidatePaths.get(oldEntry.specifier);
  for (const mode of ['require', 'import']) {
    if (!oldEntry[mode]) continue;
    if (!next?.[mode]) {
      deltas.push({ id: `unresolved:${mode}:${oldEntry.specifier}`, package: oldEntry.package, mode, specifier: oldEntry.specifier, baseline: oldEntry[mode] });
    } else if (next[mode] !== oldEntry[mode]) {
      deltas.push({ id: `retargeted:${mode}:${oldEntry.specifier}`, package: oldEntry.package, mode, specifier: oldEntry.specifier, baseline: oldEntry[mode], candidate: next[mode] });
    }
  }
}

const unapproved = deltas.filter(({ id }) => !allowed.has(id));
const missingExpected = [...allowed.keys()].filter((id) => !deltas.some((delta) => delta.id === id));
const resolvedCount = (side) => probes[side].paths.reduce((sum, entry) => sum + (entry.require ? 1 : 0) + (entry.import ? 1 : 0), 0);
const report = {
  baselineVersion,
  candidateVersion,
  mode: discover ? 'discovery' : 'strict',
  coverage: { specifiers: specifiers.length, baselineResolutions: resolvedCount('baseline'), candidateResolutions: resolvedCount('candidate') },
  packages,
  baselineProbe: probes.baseline,
  candidateProbe: probes.candidate,
  differences: deltas.map((delta) => ({ ...delta, expectedReason: allowed.get(delta.id) || null })),
  unapproved: discover ? [] : unapproved,
  missingExpected: discover ? [] : missingExpected,
};
const reportPath = process.env.A5_SURFACE_REPORT_PATH;
if (reportPath) writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ baselineVersion, candidateVersion, mode: report.mode, coverage: report.coverage, differences: report.differences.map(({ id, expectedReason }) => ({ id, approved: Boolean(expectedReason) })), unapproved: report.unapproved, missingExpected: report.missingExpected }, null, 2));
rmSync(work, { recursive: true, force: true });
if (!discover) {
  assert.deepEqual(unapproved.map(({ id }) => id), [], 'Unapproved baseline surface differences');
  assert.deepEqual(missingExpected, [], 'Expected baseline surface differences not observed');
}
