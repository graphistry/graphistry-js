// Post-publish smoke for the four public packages.
//
//   node post-publish-smoke.mjs <version> --tag <dist-tag> --pack-dir <tested-tarball-dir>
//
// Registry checks: dist-tags.<tag> is the version for every package, the published dist.integrity
// equals the sha512 of the tarball that was tested and published, and the version carries an npm
// provenance attestation. Install checks: `npm audit signatures` verifies registry signatures and
// attestations of the installed tree, then the client-api, React (root and /hooks), upload and Node
// packages load through both require() and import().
//
// Validation-only modes (never used by the release workflow):
//   --registry-checks-only   skip the install and import checks (e.g. against an older release)
//   --imports-from-pack      skip registry checks and install the --pack-dir tarballs instead of npm
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { installWithRetry } from './retry-npm-install.mjs';

const slugs = ['js-upload-api', 'client-api', 'client-api-react', 'node-api'];
const args = process.argv.slice(2);
const version = args[0];
const option = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
};
const tag = option('--tag');
const packDir = option('--pack-dir');
const registryChecksOnly = args.includes('--registry-checks-only');
const importsFromPack = args.includes('--imports-from-pack');
if (!version || version.startsWith('--') || !packDir || (!importsFromPack && !tag)) {
  throw new Error('Usage: node post-publish-smoke.mjs <version> --tag <dist-tag> --pack-dir <dir> [--registry-checks-only | --imports-from-pack]');
}
const registry = process.env.npm_config_registry || 'https://registry.npmjs.org';
const delayMs = Number(process.env.A5_NPM_INSTALL_RETRY_DELAY_MS ?? 15_000);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
console.log(`Post-publish smoke candidate=${version} tag=${tag || '-'} pack=${packDir}`);

const tarballFor = (slug) => join(packDir, `graphistry-${slug}-${version}.tgz`);
const integrityOf = async (path) => `sha512-${createHash('sha512').update(await readFile(path)).digest('base64')}`;
const failures = [];
const check = (condition, message) => {
  if (condition) console.log(`PASS ${message}`);
  else { console.error(`FAIL ${message}`); failures.push(message); }
};

function npmJson(argsList, cwd) {
  const result = spawnSync('npm', [...argsList, '--json', '--registry', registry], { cwd, encoding: 'utf8' });
  if (result.status !== 0) return { error: (result.stderr || result.stdout || '').trim().split('\n').slice(0, 3).join(' ') };
  return { value: result.stdout.trim() ? JSON.parse(result.stdout) : undefined };
}

if (!importsFromPack) {
  // Registry metadata can lag right after publish; retry each package before failing.
  for (const slug of slugs) {
    const name = `@graphistry/${slug}`;
    const expectedIntegrity = await integrityOf(tarballFor(slug));
    let meta;
    for (let attempt = 1; attempt <= 6; attempt += 1) {
      const tags = npmJson(['view', name, 'dist-tags']);
      const dist = npmJson(['view', `${name}@${version}`, 'dist']);
      meta = { tags: tags.value, dist: dist.value, error: tags.error || dist.error };
      if (!meta.error && meta.tags?.[tag] === version && meta.dist?.integrity) break;
      if (attempt < 6) {
        console.warn(`${name}: registry metadata not ready (attempt ${attempt}: ${meta.error || `dist-tags.${tag}=${meta.tags?.[tag]}`}); retrying in ${delayMs}ms`);
        await wait(delayMs);
      }
    }
    check(!meta.error, `${name}@${version} metadata is readable${meta.error ? ` (${meta.error})` : ''}`);
    check(meta.tags?.[tag] === version, `${name} dist-tags.${tag} is ${version} (got ${meta.tags?.[tag]})`);
    check(meta.dist?.integrity === expectedIntegrity, `${name}@${version} dist.integrity equals the tested tarball sha512`);
    const predicate = meta.dist?.attestations?.provenance?.predicateType || '';
    check(predicate.startsWith('https://slsa.dev/provenance/'), `${name}@${version} has an npm provenance attestation (${predicate || 'none'})`);
  }
}

if (!registryChecksOnly) {
  const cwd = await mkdtemp(join(tmpdir(), 'graphistry-post-publish-'));
  await writeFile(join(cwd, 'package.json'), '{"private":true}\n');
  let sources;
  if (importsFromPack) {
    const files = await readdir(packDir);
    sources = slugs.map((slug) => {
      const file = `graphistry-${slug}-${version}.tgz`;
      assert.ok(files.includes(file), `missing ${file} in ${packDir}`);
      return join(packDir, file);
    });
  } else {
    sources = slugs.map((slug) => `@graphistry/${slug}@${version}`);
  }
  // React and react-dom are peers of the React package; pin them so the import check is stable.
  const packages = [...sources, 'react@18.3.1', 'react-dom@18.3.1'];
  await installWithRetry(async () => {
    await rm(join(cwd, 'node_modules'), { recursive: true, force: true });
    await rm(join(cwd, 'package-lock.json'), { force: true });
    return spawnSync('npm', ['install', '--no-audit', '--no-fund', ...packages], { cwd, stdio: 'inherit' });
  }, {
    delayMs,
    onRetry: ({ attempt, nextAttempt, waitMs, result }) => {
      console.warn(`npm install attempt ${attempt} failed (${result.status ?? result.error?.message}); retry ${nextAttempt} in ${waitMs}ms`);
    },
  });
  for (const slug of slugs) {
    const installed = JSON.parse(await readFile(join(cwd, 'node_modules', '@graphistry', slug, 'package.json'), 'utf8')).version;
    check(installed === version, `installed @graphistry/${slug} is ${version} (got ${installed})`);
  }
  if (!importsFromPack) {
    const audit = spawnSync('npm', ['audit', 'signatures', '--registry', registry], { cwd, encoding: 'utf8' });
    process.stdout.write(audit.stdout);
    process.stderr.write(audit.stderr);
    check(audit.status === 0, 'npm audit signatures verifies registry signatures and attestations of the installed tree');
  }
  const probes = {
    'node-api': ['Client', 'ClientPKey', 'Dataset', 'GraphistryHttpError'],
    'js-upload-api': ['Client', 'ClientPKey', 'Dataset', 'GraphistryAuthError'],
    'client-api': ['graphistryJS', 'addFilter', 'selectionUpdates'],
    'client-api-react': ['Graphistry'],
    'client-api-react/hooks': ['GraphistryProvider', 'useGraphistry', 'useSelection'],
  };
  for (const [specifier, names] of Object.entries(probes)) {
    const id = `@graphistry/${specifier}`;
    const list = JSON.stringify(names);
    const body = `const missing = ${list}.filter((n) => m[n] === undefined); if (missing.length) { console.error('missing ' + missing); process.exit(1); }`;
    const cjs = spawnSync('node', ['-e', `const m = require(${JSON.stringify(id)}); ${body}`], { cwd, stdio: 'inherit' });
    check(cjs.status === 0, `${id} loads through require() with ${names.join(', ')}`);
    const esm = spawnSync('node', ['--input-type=module', '-e', `const m = await import(${JSON.stringify(id)}); ${body}`], { cwd, stdio: 'inherit' });
    check(esm.status === 0, `${id} loads through import() with ${names.join(', ')}`);
  }
}

if (failures.length) {
  console.error(`Post-publish smoke FAILED for ${version}: ${failures.length} check(s)`);
  process.exit(1);
}
console.log(`Post-publish smoke PASS for ${version}${importsFromPack ? ' (imports from pack, validation mode)' : ''}${registryChecksOnly ? ' (registry checks only, validation mode)' : ''}.`);
