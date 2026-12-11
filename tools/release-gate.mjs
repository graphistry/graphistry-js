#!/usr/bin/env node
// Release gates for the four public @graphistry packages. Every check is read-only: it reads the
// registry and CHANGELOG.md and never publishes, tags, or writes to the registry.
//
//   node tools/release-gate.mjs check --version <semver> [--mode publish|dry-run] [--tag <dist-tag>]
//        [--changelog <file>] [--registry <url>] [--github-output <file>]
//     Fails unless: the version is valid semver without build metadata; none of the four packages has
//     already published it; the requested dist-tag (if any) equals the derived one; and the changelog
//     has a heading for the version (a prerelease may use its release heading). Derives the dist-tag:
//     prerelease -> next, lower than the current latest -> backport, otherwise latest. In dry-run mode
//     (a validation dispatch that cannot publish) the already-published and CHANGELOG-heading checks
//     are reported as warnings; semver and dist-tag problems still fail. The default mode is publish.
//   node tools/release-gate.mjs order --version <semver> --tag <dist-tag> [--latest <v>] [--next <v>]
//     Offline re-check run right before each npm publish against the package's current dist-tags:
//     latest must not have moved past the candidate (latest), must still be above it (backport), and
//     next must not be ahead of it (next). Equal versions pass so a re-run after a partial publish works.
//   node tools/release-gate.mjs integrity <tarball>
//     Prints the npm dist.integrity value (sha512, base64) of a local tarball.
import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const PACKAGES = ['js-upload-api', 'client-api', 'client-api-react', 'node-api'].map((slug) => `@graphistry/${slug}`);
export const DIST_TAGS = ['latest', 'next', 'backport'];

// Semantic Versioning grammar (semver.org, version 2). Build metadata is rejected separately: npm drops it on publish.
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;

export function parseVersion(version) {
    const match = SEMVER.exec(String(version ?? ''));
    if (!match) throw new Error(`Version "${version}" is not valid semver (MAJOR.MINOR.PATCH[-PRERELEASE]).`);
    if (match[5] !== undefined) throw new Error(`Version "${version}" has build metadata; npm drops it on publish, so it cannot identify a release.`);
    return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]), prerelease: match[4] ? match[4].split('.') : [] };
}

export function compareVersions(left, right) {
    const a = parseVersion(left);
    const b = parseVersion(right);
    for (const key of ['major', 'minor', 'patch']) if (a[key] !== b[key]) return a[key] < b[key] ? -1 : 1;
    if (!a.prerelease.length || !b.prerelease.length) return Math.sign(b.prerelease.length - a.prerelease.length);
    for (let index = 0; index < Math.max(a.prerelease.length, b.prerelease.length); index += 1) {
        const x = a.prerelease[index];
        const y = b.prerelease[index];
        if (x === undefined) return -1;
        if (y === undefined) return 1;
        if (x === y) continue;
        const xNumeric = /^\d+$/.test(x);
        const yNumeric = /^\d+$/.test(y);
        if (xNumeric && yNumeric) return Number(x) < Number(y) ? -1 : 1;
        if (xNumeric !== yNumeric) return xNumeric ? -1 : 1;
        return x < y ? -1 : 1;
    }
    return 0;
}

export function deriveDistTag(version, latest) {
    if (parseVersion(version).prerelease.length) return 'next';
    if (latest && compareVersions(version, latest) < 0) return 'backport';
    return 'latest';
}

export function changelogHasHeading(text, version) {
    const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const { major, minor, patch } = parseVersion(version);
    const accepted = [version];
    // A prerelease is cut from its release's section, e.g. an rc documents under its MAJOR.MINOR.PATCH.
    if (version.includes('-')) accepted.push(`${major}.${minor}.${patch}`);
    return accepted.some((candidate) => new RegExp(`^##\\s+\\[?v?${escape(candidate)}\\]?(?=\\s|$)`, 'm').test(text));
}

export function tarballIntegrity(path) {
    return `sha512-${createHash('sha512').update(readFileSync(path)).digest('base64')}`;
}

async function fetchPackument(registry, name) {
    const url = `${registry.replace(/\/+$/, '')}/${name.replace('/', '%2f')}`;
    let response;
    try {
        response = await fetch(url, { headers: { accept: 'application/vnd.npm.install-v1+json' } });
    } catch (error) {
        throw new Error(`Registry request failed for ${name} (${url}): ${error.message}`);
    }
    if (response.status === 404) return { name, exists: false, versions: [], latest: null };
    if (!response.ok) throw new Error(`Registry returned HTTP ${response.status} for ${name} (${url}); refusing to guess publish state.`);
    const document = await response.json();
    return { name, exists: true, versions: Object.keys(document.versions || {}), latest: document['dist-tags']?.latest || null };
}

export const MODES = ['publish', 'dry-run'];

export function checkOrder({ version, tag, latest = '', next = '' }) {
    const parsed = parseVersion(version);
    if (tag === 'latest') {
        if (parsed.prerelease.length) return `Prerelease ${version} cannot publish under latest.`;
        if (latest && compareVersions(version, latest) < 0) return `dist-tag latest moved to ${latest} since the release gate ran; ${version} would no longer be the newest release (it is a backport now).`;
        return null;
    }
    if (tag === 'backport') {
        if (!latest || compareVersions(version, latest) >= 0) return `${version} is no longer below dist-tag latest (${latest || 'none'}); it must not publish as a backport.`;
        return null;
    }
    if (tag === 'next') {
        if (!parsed.prerelease.length) return `Only prereleases publish under next; ${version} is a release.`;
        if (next && compareVersions(version, next) < 0) return `dist-tag next moved to ${next} since the release gate ran; ${version} is older.`;
        return null;
    }
    return `Unexpected dist-tag "${tag}".`;
}

export async function runChecks({ version, tag = '', changelog = 'CHANGELOG.md', registry = 'https://registry.npmjs.org', mode = 'publish' }) {
    if (!MODES.includes(mode)) throw new Error(`Unknown gate mode "${mode}"; use ${MODES.join(' or ')}.`);
    const failures = [];
    const warnings = [];
    // Checks that only matter for an actual publish are warnings in a validation (dry-run) dispatch.
    const publishOnly = mode === 'publish' ? failures : warnings;
    const notes = [];
    let parsed = null;
    try {
        parsed = parseVersion(version);
    } catch (error) {
        failures.push(error.message);
    }
    const registryState = await Promise.all(PACKAGES.map((name) => fetchPackument(registry, name)));
    let latest = null;
    for (const state of registryState) {
        if (!state.exists) notes.push(`${state.name} is not on the registry yet; it will be created.`);
        if (state.versions.includes(version)) publishOnly.push(`${state.name}@${version} is already published; pick an unpublished version.`);
        if (state.latest && (!latest || compareVersions(state.latest, latest) > 0)) latest = state.latest;
    }
    const latestValues = [...new Set(registryState.map((state) => state.latest).filter(Boolean))];
    if (latestValues.length > 1) notes.push(`The packages disagree on dist-tag latest (${latestValues.join(', ')}); using the highest, ${latest}.`);
    const distTag = parsed ? deriveDistTag(version, latest) : null;
    if (tag) {
        if (!DIST_TAGS.includes(tag)) failures.push(`Requested dist-tag "${tag}" is not one of ${DIST_TAGS.join(', ')}.`);
        else if (parsed?.prerelease.length && tag !== 'next') failures.push(`Prerelease ${version} must publish under dist-tag next, not "${tag}".`);
        else if (distTag && tag !== distTag) failures.push(`Requested dist-tag "${tag}" does not match the derived dist-tag "${distTag}" (current latest ${latest || 'none'}).`);
    }
    let changelogText = '';
    try {
        changelogText = readFileSync(changelog, 'utf8');
    } catch (error) {
        failures.push(`Cannot read changelog ${changelog}: ${error.message}`);
    }
    if (parsed && changelogText && !changelogHasHeading(changelogText, version)) {
        publishOnly.push(`${changelog} has no "## ${version}" heading${version.includes('-') ? ' (or a heading for its release version)' : ''}; rename the Dev section before releasing.`);
    }
    return { version, mode, distTag, latest, packages: registryState.map(({ name, exists, latest: packageLatest }) => ({ name, exists, latest: packageLatest })), notes, warnings, failures };
}

function parseArgs(argv) {
    const options = {};
    for (let index = 0; index < argv.length; index += 1) {
        const arg = argv[index];
        if (!arg.startsWith('--')) throw new Error(`Unexpected argument ${arg}`);
        const value = argv[index + 1];
        if (value === undefined || value.startsWith('--')) throw new Error(`Missing value for ${arg}`);
        options[arg.slice(2).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())] = value;
        index += 1;
    }
    return options;
}

async function main(argv) {
    const [command, ...rest] = argv;
    if (command === 'integrity') {
        if (rest.length !== 1) throw new Error('usage: release-gate.mjs integrity <tarball>');
        console.log(tarballIntegrity(rest[0]));
        return 0;
    }
    if (command === 'order') {
        const options = parseArgs(rest);
        if (!options.version || !options.tag) throw new Error('order needs --version and --tag');
        const problem = checkOrder({ version: options.version, tag: options.tag, latest: options.latest || '', next: options.next || '' });
        if (problem) {
            console.error(`Release order check FAILED: ${problem}`);
            return 1;
        }
        console.log(`Release order check PASS: ${options.version} under ${options.tag} (latest ${options.latest || 'none'}, next ${options.next || 'none'}).`);
        return 0;
    }
    if (command !== 'check') throw new Error('usage: release-gate.mjs check --version <semver> [--mode publish|dry-run] [--tag <dist-tag>] [--changelog <file>] [--registry <url>] [--github-output <file>]');
    const options = parseArgs(rest);
    if (!options.version) throw new Error('check needs --version');
    const result = await runChecks({
        version: options.version,
        mode: options.mode || 'publish',
        tag: options.tag || '',
        changelog: options.changelog || 'CHANGELOG.md',
        registry: options.registry || process.env.npm_config_registry || 'https://registry.npmjs.org',
    });
    for (const note of result.notes) console.log(`note: ${note}`);
    for (const warning of result.warnings) console.log(`::warning::Release gate (dry-run, not publishing): ${warning}`);
    console.log(JSON.stringify({ version: result.version, distTag: result.distTag, latest: result.latest, packages: result.packages }, null, 2));
    if (result.failures.length) {
        console.error(`Release gate FAILED for ${options.version}:\n${result.failures.map((line) => `  - ${line}`).join('\n')}`);
        return 1;
    }
    if (options.githubOutput) appendFileSync(options.githubOutput, `dist_tag=${result.distTag}\ncurrent_latest=${result.latest || ''}\n`);
    console.log(`Release gate PASS (${result.mode}${result.warnings.length ? `, ${result.warnings.length} warning(s)` : ''}): ${options.version} publishes under dist-tag ${result.distTag} (current latest ${result.latest || 'none'}).`);
    return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
    main(process.argv.slice(2)).then((code) => { process.exitCode = code; }, (error) => {
        console.error(error.message);
        process.exitCode = 2;
    });
}
