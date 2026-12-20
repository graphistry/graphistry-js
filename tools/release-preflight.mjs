#!/usr/bin/env node
// Offline preflight for the four packed @graphistry tarballs. Reads local files only: it never touches the network,
// the registry, git, or npm, and it never publishes. Registry state is only used when a snapshot directory is passed.
//
//   node tools/release-preflight.mjs --tarballs <dir> --tag <dist-tag> [--version <semver>] [--lock <package-lock.json>]
//        [--registry-snapshot <dir>] [--preserve-latest <semver>] [--out <report.json>]
//
// Always checked (C01-C03, C06): exactly the four expected tarballs, one shared valid semver that equals --version when given,
// exact internal @graphistry pins, and an explicit dist-tag that agrees with the version (prerelease -> next, never latest).
// Optional: --lock verifies that a fresh install of the tarballs resolved the four packages from those local files (C04);
// --registry-snapshot dir with <slug>.json ({"dist-tags":{...}}) and <slug>.versions.json (["x.y.z", ...]) verifies the
// candidate is not already published or tagged, that latest still points where --preserve-latest says, and the dist-tag order
// (C05, C06, C07). A snapshot is a recorded fact, not the live registry; release-gate.mjs reads the live registry.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DIST_TAGS, PACKAGES, checkOrder, compareVersions, deriveDistTag, parseVersion, tarballIntegrity } from './release-gate.mjs';

const slugOf = (name) => name.split('/')[1];
const tarballName = (name, version) => `${name.slice(1).replace('/', '-')}-${version}.tgz`;
// Anything that is not a plain registry version: protocols, git/url specs, github shorthand.
const NON_REGISTRY_SPEC = /^(workspace|file|link|git|git\+[a-z]+|github|http|https|npm):|^[\w.-]+\/[\w.-]+(#.*)?$/;
const DEPENDENCY_FIELDS = ['dependencies', 'peerDependencies', 'optionalDependencies', 'devDependencies'];

function readManifest(tarball) {
    return JSON.parse(execFileSync('tar', ['-xzOf', tarball, 'package/package.json'], { maxBuffer: 1 << 26 }).toString());
}

// C04: a lock written by a fresh `npm install` of the packed tarballs must resolve every expected @graphistry package from
// those exact local files: right version, `file:` resolution of the matching tarball, matching integrity, dependencies equal to
// the manifest, no nested duplicate copy and no registry fallback. `expected` lists the packages the consumer installed
// (a subset for consumers that install fewer than four); `byName` maps package name to { file, manifest, integrity }.
export function checkLockProvenance({ lock, byName, candidate, expected = PACKAGES }) {
    const findings = [];
    const fail = (message) => findings.push({ id: 'C04', level: 'fail', message });
    // Unknown evidence is never a pass: every input the checks depend on must be present and well formed.
    if (!candidate) fail('no single candidate version: the tarballs are missing or disagree');
    if (!expected.length) fail('no expected packages were given');
    let lockJson;
    try { lockJson = JSON.parse(readFileSync(lock, 'utf8')); } catch (error) { fail(`cannot read lock ${lock}: ${error.message}`); return findings; }
    const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
    if (!isObject(lockJson) || !isObject(lockJson.packages) || !isObject(lockJson.packages[''])) {
        fail(`lock ${lock} is not a lockfile with a packages map and a root entry (lockfileVersion 1 or a null, empty or hand-made file cannot prove provenance)`);
        return findings;
    }
    const packages = lockJson.packages;
    for (const name of expected) {
        const key = `node_modules/${name}`;
        const entry = packages[key];
        const tarball = byName.get(name);
        if (!tarball) fail(`no tarball for expected package ${name}; its integrity and manifest cannot be verified`);
        if (!entry) { fail(`lock has no ${key}`); continue; }
        if (candidate && entry.version !== candidate) fail(`lock ${key} is ${entry.version}, expected ${candidate}`);
        if (!String(entry.resolved || '').startsWith('file:')) fail(`lock ${key} resolved from "${entry.resolved}", not a local file: tarball (registry fallback)`);
        else if (tarball && basename(entry.resolved) !== tarball.file) fail(`lock ${key} resolves ${basename(entry.resolved)}, expected ${tarball.file}`);
        if (tarball && entry.integrity !== tarball.integrity) fail(`lock ${key} integrity does not match the tarball`);
        if (tarball) {
            const fromLock = JSON.stringify(Object.entries(entry.dependencies || {}).sort());
            const fromManifest = JSON.stringify(Object.entries(tarball.manifest.dependencies || {}).sort());
            if (fromLock !== fromManifest) fail(`lock ${key} dependencies differ from the tarball manifest`);
        }
    }
    for (const [key, entry] of Object.entries(packages)) {
        const match = /node_modules\/(@graphistry\/[^/]+)$/.exec(key);
        if (match && PACKAGES.includes(match[1]) && key !== `node_modules/${match[1]}`) fail(`lock has nested duplicate ${key}@${entry.version}`);
    }
    for (const name of expected) {
        const spec = packages['']?.dependencies?.[name];
        if (spec !== undefined && !String(spec).startsWith('file:')) fail(`lock root dependency ${name} is "${spec}", not a file: tarball`);
    }
    return findings;
}

// Reads every .tgz in a directory (any subset of the release set) for consumers that install packed tarballs.
export function loadTarballs(dir) {
    const byName = new Map();
    for (const file of readdirSync(dir).filter((entry) => entry.endsWith('.tgz')).sort()) {
        let manifest;
        try { manifest = readManifest(join(dir, file)); } catch (error) { throw new Error(`${file}: cannot read package/package.json (${String(error.message).split('\n')[0]})`); }
        if (byName.has(manifest.name)) throw new Error(`ambiguous: more than one tarball for ${manifest.name} (${byName.get(manifest.name).file}, ${file})`);
        byName.set(manifest.name, { file, manifest, integrity: tarballIntegrity(join(dir, file)) });
    }
    const versions = [...new Set([...byName.values()].map((entry) => entry.manifest.version))];
    return { byName, candidate: versions.length === 1 ? versions[0] : null };
}

// C08: what npm actually put in node_modules must be the candidate. For each expected package the installed directory must hold the
// same version and exactly the files of the packed tarball with identical bytes (no missing, changed or extra file), and no other
// copy of any release package may be nested anywhere under node_modules. This works for installs that write no lockfile
// (--package-lock=false) and checks the files a browser or test actually loads, so a registry copy or a substituted package fails.
export function verifyInstalledPackages({ cwd, tarballs, expected = PACKAGES }) {
    const findings = [];
    const fail = (message) => findings.push({ id: 'C08', level: 'fail', message });
    if (!expected.length) { fail('no expected packages were given'); return findings; }
    let byName;
    let candidate;
    try { ({ byName, candidate } = loadTarballs(tarballs)); } catch (error) { fail(error.message); return findings; }
    if (!candidate) fail('no single candidate version: the tarballs are missing or disagree');
    const modules = join(cwd, 'node_modules');
    if (!existsSync(modules)) { fail(`${modules} does not exist; nothing was installed`); return findings; }
    const hashFiles = (root) => {
        const hashes = new Map();
        const walk = (directory, prefix) => {
            for (const entry of readdirSync(directory, { withFileTypes: true })) {
                const path = join(directory, entry.name);
                const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
                if (entry.isDirectory()) { if (!(prefix === '' && entry.name === 'node_modules')) walk(path, relative); }
                else if (entry.isFile()) hashes.set(relative, createHash('sha256').update(readFileSync(path)).digest('hex'));
                else fail(`${path} is a ${lstatSync(path).isSymbolicLink() ? 'symlink' : 'special file'}, not a regular package file`);
            }
        };
        walk(root, '');
        return hashes;
    };
    for (const name of expected) {
        const tarball = byName.get(name);
        if (!tarball) { fail(`no tarball for expected package ${name}; the installed copy cannot be verified`); continue; }
        const installedDir = join(modules, name);
        if (!existsSync(installedDir) || !statSync(installedDir).isDirectory()) { fail(`${name} is not installed at ${installedDir}`); continue; }
        if (lstatSync(installedDir).isSymbolicLink()) { fail(`${installedDir} is a symlink (a linked or workspace copy), not an installed tarball`); continue; }
        let installed;
        try { installed = JSON.parse(readFileSync(join(installedDir, 'package.json'), 'utf8')); } catch (error) { fail(`${name}: cannot read the installed package.json (${error.message})`); continue; }
        if (installed.name !== name || (candidate && installed.version !== candidate)) fail(`${name}: installed ${installed.name}@${installed.version}, expected ${name}@${candidate}`);
        const staging = mkdtempSync(join(tmpdir(), 'verify-installed-'));
        try {
            execFileSync('tar', ['-xzf', join(tarballs, tarball.file), '-C', staging]);
            const packed = hashFiles(join(staging, 'package'));
            const present = hashFiles(installedDir);
            for (const [file, digest] of packed) {
                if (!present.has(file)) fail(`${name}: installed copy is missing ${file}`);
                else if (present.get(file) !== digest) fail(`${name}: ${file} differs from the packed tarball`);
            }
            for (const file of present.keys()) if (!packed.has(file)) fail(`${name}: installed copy has extra file ${file}`);
        } finally {
            rmSync(staging, { recursive: true, force: true });
        }
    }
    // Every directory under node_modules is visited, however deep, so the nested-duplicate guarantee has no depth limit. Symlinked
    // directories are followed. The duplicate check judges a directory by its logical name (a scope directory called @graphistry), so
    // the visited key is the realpath plus that logical context: the same store directory reached as a plain directory and again as a
    // nested @graphistry scope is judged both times, in either visit order, while cycles still end because each (realpath, context)
    // pair is walked once. A directory that cannot be read, resolved or stat'ed is a finding because a nested copy can no longer be
    // ruled out there; a link whose target does not exist (ENOENT, ENOTDIR, ELOOP) holds nothing and is ignored.
    const topLevel = join(modules, '@graphistry');
    const contextOf = (path) => (path === topLevel ? 'top-scope' : basename(path) === '@graphistry' ? 'scope' : 'plain');
    const releaseDirectory = (path) => basename(dirname(path)) === '@graphistry' && PACKAGES.includes(`@graphistry/${basename(path)}`);
    const visited = new Set();
    try { visited.add(`${realpathSync(modules)}|plain`); } catch (error) { fail(`cannot resolve ${modules} (${error.code || error.message})`); return findings; }
    const stack = [modules];
    while (stack.length) {
        const directory = stack.pop();
        let entries;
        try { entries = readdirSync(directory, { withFileTypes: true }); } catch (error) { fail(`cannot traverse ${directory} (${error.code || error.message}); a nested release copy cannot be ruled out there`); continue; }
        const children = [];
        for (const entry of entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
            const path = join(directory, entry.name);
            let isDirectory = entry.isDirectory();
            if (entry.isSymbolicLink()) {
                try {
                    isDirectory = statSync(path).isDirectory();
                } catch (error) {
                    isDirectory = false;
                    if (!['ENOENT', 'ENOTDIR', 'ELOOP'].includes(error.code)) fail(`cannot stat ${path} (${error.code || error.message}); a nested release copy cannot be ruled out behind it`);
                }
            }
            if (!isDirectory) continue;
            if (releaseDirectory(path) && dirname(path) !== topLevel) fail(`nested duplicate of @graphistry/${basename(path)} at ${path}`);
            let target;
            try { target = realpathSync(path); } catch (error) { fail(`cannot resolve ${path} (${error.code || error.message})`); continue; }
            const key = `${target}|${contextOf(path)}`;
            if (visited.has(key)) continue;
            visited.add(key);
            children.push(path);
        }
        // Visit in name order: the stack is last in, first out.
        for (const path of children.reverse()) stack.push(path);
    }
    return findings;
}

// C09: the committed harness lock must keep governing the harness dependencies when candidate tarballs are installed on top of it.
// `baseLock` is a copy of the committed package-lock.json taken before the overlay install. Every registry package it records (anything
// that is not a release package, a link or a file: entry) must be installed at exactly the locked version, so an install that re-resolves
// the tree (for example --package-lock=false after npm ci, which moved playwright to a newer release) is a finding, not a silent drift.
// A package missing from disk is a finding unless the lock marks it optional or platform specific.
export function verifyHarnessLock({ cwd, baseLock }) {
    const findings = [];
    const fail = (message) => findings.push({ id: 'C09', level: 'fail', message });
    let lockJson;
    try { lockJson = JSON.parse(readFileSync(baseLock, 'utf8')); } catch (error) { fail(`cannot read the harness lock ${baseLock}: ${error.message}`); return findings; }
    const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
    if (!isObject(lockJson) || !isObject(lockJson.packages) || !isObject(lockJson.packages[''])) {
        fail(`harness lock ${baseLock} is not a lockfile with a packages map and a root entry`);
        return findings;
    }
    const entries = Object.entries(lockJson.packages).filter(([key]) => key.startsWith('node_modules/'));
    if (!entries.length) { fail(`harness lock ${baseLock} records no installed packages, so nothing can be compared`); return findings; }
    const isRelease = (key) => PACKAGES.some((name) => key === `node_modules/${name}` || key.endsWith(`/node_modules/${name}`));
    let compared = 0;
    for (const [key, entry] of entries) {
        if (!isObject(entry) || isRelease(key) || entry.link === true || String(entry.resolved || '').startsWith('file:') || typeof entry.version !== 'string') continue;
        const manifestPath = join(cwd, key, 'package.json');
        if (!existsSync(manifestPath)) {
            if (!(entry.optional === true || entry.peerOptional === true || entry.os || entry.cpu)) fail(`harness dependency ${key.replace(/^node_modules\//, '')} is locked at ${entry.version} but is not installed`);
            continue;
        }
        let installed;
        try { installed = JSON.parse(readFileSync(manifestPath, 'utf8')); } catch (error) { fail(`cannot read ${manifestPath} (${error.message})`); continue; }
        compared += 1;
        if (installed.version !== entry.version) fail(`harness dependency drift: ${key.replace(/^node_modules\//, '')} is installed at ${installed.version} but the committed lock says ${entry.version}`);
    }
    if (!compared && !findings.length) fail(`harness lock ${baseLock} matched no installed package; the comparison proved nothing`);
    return findings;
}

export function runPreflight({ tarballs, version = '', tag = '', lock = '', registry = '', preserveLatest = '' }) {
    const findings = [];
    const fail = (id, message) => findings.push({ id, level: 'fail', message });
    const facts = { tarballs: {}, snapshot: {} };

    // C01 tarball set
    const files = existsSync(tarballs) ? readdirSync(tarballs).filter((file) => file.endsWith('.tgz')).sort() : [];
    const byName = new Map();
    for (const file of files) {
        let manifest;
        try {
            manifest = readManifest(join(tarballs, file));
        } catch (error) {
            fail('C01', `${file}: cannot read package/package.json (${String(error.message).split('\n')[0]})`);
            continue;
        }
        if (byName.has(manifest.name)) fail('C01', `${manifest.name} appears in more than one tarball (${byName.get(manifest.name).file}, ${file})`);
        byName.set(manifest.name, { file, manifest, integrity: tarballIntegrity(join(tarballs, file)), sha256: createHash('sha256').update(readFileSync(join(tarballs, file))).digest('hex') });
        if (!PACKAGES.includes(manifest.name)) fail('C01', `${file}: unexpected package ${manifest.name}; the release set is exactly ${PACKAGES.join(', ')}`);
        else if (file !== tarballName(manifest.name, manifest.version)) fail('C01', `${file}: filename does not match ${manifest.name}@${manifest.version}`);
    }
    for (const name of PACKAGES) if (!byName.has(name)) fail('C01', `missing tarball for ${name}`);
    if (files.length !== 4) fail('C01', `expected exactly 4 tarballs, found ${files.length}`);
    for (const [name, entry] of byName) facts.tarballs[name] = { file: entry.file, version: entry.manifest.version, sha256: entry.sha256, integrity: entry.integrity };

    // C02 one valid version, equal to the requested one
    for (const entry of byName.values()) {
        try { parseVersion(entry.manifest.version); } catch (error) { fail('C02', `${entry.manifest.name}: ${error.message}`); }
    }
    const versions = [...new Set([...byName.values()].map((entry) => entry.manifest.version))];
    if (versions.length > 1) fail('C02', `tarballs disagree on version: ${[...byName.values()].map((entry) => `${entry.manifest.name}@${entry.manifest.version}`).join(', ')}`);
    const candidate = versions.length === 1 ? versions[0] : null;
    if (version && candidate && candidate !== version) fail('C02', `tarballs carry ${candidate} but ${version} was requested`);
    facts.candidate = candidate;

    // C03 internal pins: the exact candidate in every shipped dependency field, no protocol or range
    for (const { manifest } of byName.values()) {
        for (const field of DEPENDENCY_FIELDS) {
            for (const [dependency, spec] of Object.entries(manifest[field] || {})) {
                if (!PACKAGES.includes(dependency)) continue;
                if (dependency === manifest.name) fail('C03', `${manifest.name} depends on itself in ${field}`);
                if (NON_REGISTRY_SPEC.test(spec)) fail('C03', `${manifest.name} ${field}.${dependency} uses non-registry spec "${spec}"`);
                else if (candidate && spec !== candidate) fail('C03', `${manifest.name} ${field}.${dependency} is "${spec}", expected exact ${candidate}`);
            }
        }
    }

    // C04 lock provenance (optional): the four packages were installed from these exact local tarballs
    // With an unknown candidate version C02 already fails; the lock check needs a version to compare against.
    if (lock && candidate) findings.push(...checkLockProvenance({ lock, byName, candidate, expected: PACKAGES }));

    // C06 explicit dist-tag agreeing with the version (no registry needed)
    if (!tag) fail('C06', 'no dist-tag given; npm would apply latest to a prerelease');
    else {
        if (!DIST_TAGS.includes(tag)) fail('C06', `dist-tag "${tag}" is not one of ${DIST_TAGS.join(', ')}`);
        if (candidate) {
            try {
                if (parseVersion(candidate).prerelease.length && tag !== 'next') fail('C06', `prerelease ${candidate} must use dist-tag next, not ${tag}`);
                if (!parseVersion(candidate).prerelease.length && tag === 'next') fail('C06', `release ${candidate} cannot use dist-tag next`);
            } catch { /* reported by C02 */ }
        }
    }

    // C05, C07 and the latest/order checks against a recorded snapshot (optional)
    if (registry) {
        const snapshot = {};
        for (const name of PACKAGES) {
            const slug = slugOf(name);
            try {
                const view = JSON.parse(readFileSync(join(registry, `${slug}.json`), 'utf8'));
                const list = JSON.parse(readFileSync(join(registry, `${slug}.versions.json`), 'utf8'));
                if (!Array.isArray(list) || typeof view['dist-tags']?.latest !== 'string') throw new Error('malformed snapshot');
                if (!list.includes(view['dist-tags'].latest)) throw new Error(`latest ${view['dist-tags'].latest} is not in the versions list`);
                snapshot[name] = { versions: list, tags: view['dist-tags'] };
                facts.snapshot[name] = { latest: view['dist-tags'].latest, tags: view['dist-tags'], versionCount: list.length, capturedAt: statSync(join(registry, `${slug}.json`)).mtime.toISOString(), kind: 'SNAPSHOT (not live)' };
            } catch (error) {
                fail('C07', `${name}: snapshot unusable (${error.message})`);
            }
        }
        for (const [name, snap] of Object.entries(snapshot)) {
            if (candidate && snap.versions.includes(candidate)) fail('C05', `${name}@${candidate} already appears in the registry snapshot`);
            for (const [distTag, tagged] of Object.entries(snap.tags)) if (candidate && tagged === candidate) fail('C05', `${name} dist-tag ${distTag} already points at ${candidate}`);
        }
        const latests = Object.entries(snapshot).map(([name, snap]) => [name, snap.tags.latest]);
        const distinct = [...new Set(latests.map(([, value]) => value))];
        if (distinct.length > 1) fail('C06', `packages disagree on current latest in the snapshot: ${latests.map(([name, value]) => `${name}@${value}`).join(', ')}`);
        if (preserveLatest) for (const [name, value] of latests) if (value !== preserveLatest) fail('C06', `${name} latest is ${value}, expected it to stay ${preserveLatest}`);
        if (candidate && tag && DIST_TAGS.includes(tag)) {
            const highest = distinct.filter(Boolean).sort(compareVersions).pop() || null;
            try {
                const derived = deriveDistTag(candidate, highest);
                if (derived !== tag) fail('C06', `planned tag "${tag}" differs from derived "${derived}" for ${candidate} (latest ${highest})`);
            } catch (error) { fail('C06', error.message); }
            for (const [name, snap] of Object.entries(snapshot)) {
                const problem = checkOrder({ version: candidate, tag, latest: snap.tags.latest || '', next: snap.tags.next || '' });
                if (problem) fail('C06', `${name}: ${problem}`);
            }
        }
    }
    return { pass: !findings.length, candidate, tag, facts, findings };
}

function parseArgs(argv) {
    const options = {};
    for (let index = 0; index < argv.length; index += 2) {
        const flag = argv[index];
        const value = argv[index + 1];
        if (!flag?.startsWith('--') || value === undefined || value.startsWith('--')) throw new Error(`Bad argument near "${flag ?? ''}"; every flag takes one value.`);
        options[flag.slice(2).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())] = value;
    }
    return options;
}

function verifyInstalledMain(argv) {
    const options = parseArgs(argv);
    if (!options.cwd || !options.tarballs || !options.expect) throw new Error('usage: release-preflight.mjs verify-installed --cwd <consumer-dir> --tarballs <dir> --expect <slug,slug,...> [--require-lock true] [--harness-lock <committed-lock-copy>]');
    const expected = options.expect.split(',').map((slug) => (slug.startsWith('@') ? slug : `@graphistry/${slug}`));
    const findings = verifyInstalledPackages({ cwd: options.cwd, tarballs: options.tarballs, expected });
    if (options.harnessLock) findings.push(...verifyHarnessLock({ cwd: options.cwd, baseLock: options.harnessLock }));
    if (options.requireLock === 'true') {
        try {
            const { byName, candidate } = loadTarballs(options.tarballs);
            findings.push(...checkLockProvenance({ lock: join(options.cwd, 'package-lock.json'), byName, candidate, expected }));
        } catch (error) { findings.push({ id: 'C04', level: 'fail', message: error.message }); }
    }
    for (const finding of findings) console.error(`FAIL ${finding.id} ${finding.message}`);
    if (findings.length) { console.error(`Installed-package verification FAILED (${findings.length} finding${findings.length === 1 ? '' : 's'}).`); return 1; }
    console.log(`Installed-package verification PASS: ${expected.join(', ')} in ${options.cwd} are byte-identical to the packed tarballs.`);
    return 0;
}

function main(argv) {
    if (argv[0] === 'verify-installed') return verifyInstalledMain(argv.slice(1));
    const options = parseArgs(argv);
    if (!options.tarballs) throw new Error('usage: release-preflight.mjs --tarballs <dir> --tag <dist-tag> [--version <semver>] [--lock <file>] [--registry-snapshot <dir>] [--preserve-latest <semver>] [--out <file>]');
    const result = runPreflight({ tarballs: options.tarballs, version: options.version, tag: options.tag, lock: options.lock, registry: options.registrySnapshot, preserveLatest: options.preserveLatest });
    if (options.out) writeFileSync(options.out, `${JSON.stringify(result, null, 2)}\n`);
    for (const finding of result.findings) console.error(`FAIL ${finding.id} ${finding.message}`);
    if (!result.pass) {
        console.error(`Release preflight FAILED (${result.findings.length} finding${result.findings.length === 1 ? '' : 's'}).`);
        return 1;
    }
    console.log(`Release preflight PASS: four tarballs at ${result.candidate} for dist-tag ${result.tag}.`);
    return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
    try {
        process.exitCode = main(process.argv.slice(2));
    } catch (error) {
        console.error(error.message);
        process.exitCode = 2;
    }
}
