#!/usr/bin/env node
// Rejects hard-coded release versions in CI, release tooling, test harnesses and docs. Every
// MAJOR.MINOR.PATCH[-PRERELEASE] literal must be explained by a generic rule below or by an exact
// entry in tools/version-allowlist.json (path, versions, reason). Allowlist entries that no longer
// match anything fail too, so the list cannot go stale. A version attached to one of the four public
// @graphistry package names (pinned, as a range, or as a tarball name) is never allowed: release
// versions come from workflow inputs (A5_VERSION, CANDIDATE_VERSION) and baselines from
// intended-diffs.json baselineRuns. Unit tests: projects/rc-tests/test/version-guard.test.mjs.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const scope = [
    '.github', 'tools', 'projects/compat-tests', 'projects/rc-tests', 'projects/client-api-e2e',
    // Docs may name the upgrade guide by MAJOR.MINOR, never by a full release version.
    '*.md', 'docs/*.md', 'projects/*/README.md', 'projects/*/REFERENCE.md', 'projects/*/DEVELOP.md',
];
const excluded = [
    /(^|\/)package-lock\.json$/, // npm lockfiles record resolved third-party versions
    /(^|\/)CHANGELOG\.md$/, // release notes are where released versions belong
    /^tools\/version-allowlist\.json$/, // the allowlist lists the literals it explains
];
const publicPackage = '(?:client-api-react|client-api|js-upload-api|node-api)';
// @graphistry/client-api@<version>, @graphistry/client-api@^<version>, graphistry-client-api-<version>.tgz,
// and a manifest entry "@graphistry/client-api": "~<version>".
export const attachedToOurs = new RegExp(
    `@graphistry\\/${publicPackage}@[\\^~<>=\\s]*v?$|graphistry-${publicPackage}-v?$|"@graphistry\\/${publicPackage}"\\s*:\\s*"[\\^~<>=\\s]*v?$`,
);
// A dotted triple that is not part of a longer word or dotted number (so 127.0.0.1 is not a
// version), including after "/" or "." as in releases/tag/v<version>.
export const literalPattern = /(?<![\w\\]|\d\.)v?\d+\.\d+\.\d+(?:-[0-9A-Za-z]+(?:[.-][0-9A-Za-z]+)*)?(?![\w]|\.\d)/g;
const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Exceptions checked before the package-name rule. Synthetic unit-test versions: no public
// @graphistry package has published a 0.x or 1.x release (client-api and client-api-react start at
// 2.12, js-upload-api and node-api at 4.0), so they may sit next to a package name in a stub. Locked
// baseline consumers name the pinned baseline they are for (surface-consumers/<version>/).
const exceptions = [
    ({ file, literal }) => /^projects\/(?:rc-tests|compat-tests)\/test\//.test(file) && /^v?0*[01]\./.test(literal),
    ({ file, literal }, { pinnedBaselines }) => pinnedBaselines.has(literal) && file === `projects/compat-tests/surface-consumers/${literal}/package.json`,
];

// Generic rules for everything else; each returns a truthy reason when it explains the literal.
const rules = [
    // name@1.2.3: a third-party tool, dependency or action pin (npm@, playwright@, react@, owner/action@).
    ({ before }) => /(?:^|[\s'"`(=,[{/])(?:@[\w.-]+\/)?[\w.-]+(?:\/[\w.-]+)?@v?$/.test(before) && 'third-party tool or dependency pin',
    // ^1.2.3, ~1.2.3, >=1.2.3, < 1.2.3: dependency ranges and runtime floors, never a release output.
    ({ before }) => /(?:\^|~|[<>]=?)\s*v?$/.test(before) && 'semver range or minimum version',
    // The placeholder version of private workspaces and scratch consumers.
    ({ literal }) => literal === '0.0.0' && 'private placeholder version',
    // A third-party dependency entry in a package.json; lockfiles pin the exact resolution.
    ({ file, before }) => {
        if (!file.endsWith('package.json')) return false;
        const key = /^\s*"([^"]+)"\s*:\s*"$/.exec(before)?.[1];
        return key && key !== 'version' && 'third-party dependency in a manifest';
    },
    // Baseline policy data: object keys (and the legacy "baseline" value) in intended-diffs.json and
    // surface-allowlist.json.
    ({ file, line, literal }, { policyBaselines }) => /^projects\/compat-tests\/(?:intended-diffs|surface-allowlist)\.json$/.test(file) && policyBaselines.has(literal)
        && (new RegExp(`^\\s*"${escape(literal)}"\\s*:\\s*[[{]`).test(line) || /^\s*"baseline"\s*:/.test(line)) && 'baseline policy key',
];

// Classifies every version literal on one line: { literal, verdict: 'ok' | 'ours' | 'unexplained' }.
export function classifyLine(file, line, policy = { pinnedBaselines: new Set(), policyBaselines: new Set() }) {
    return [...line.matchAll(literalPattern)].map((match) => {
        const literal = match[0];
        const context = { file, line, literal, before: line.slice(0, match.index) };
        if (exceptions.some((rule) => rule(context, policy))) return { literal, verdict: 'ok' };
        if (attachedToOurs.test(context.before)) return { literal, verdict: 'ours' };
        if (rules.some((rule) => rule(context, policy))) return { literal, verdict: 'ok' };
        return { literal, verdict: 'unexplained' };
    });
}

function main() {
    const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
    const intendedDiffs = JSON.parse(readFileSync(join(root, 'projects/compat-tests/intended-diffs.json'), 'utf8'));
    const surfaceAllowlist = JSON.parse(readFileSync(join(root, 'projects/compat-tests/surface-allowlist.json'), 'utf8'));
    const policy = {
        pinnedBaselines: new Set(Object.keys(intendedDiffs.baselineRuns || {})),
        // Every published version that keys baseline policy data (pins, intended diffs, hub error
        // signatures, surface policies); those files are validated against baselineRuns by their tools.
        policyBaselines: new Set([
            intendedDiffs.baseline,
            ...['baselineRuns', 'baselines', 'hubErrorSignaturesByBaseline'].flatMap((key) => Object.keys(intendedDiffs[key] || {})),
            ...Object.keys(surfaceAllowlist.baselines || {}),
        ]),
    };
    const allowlistPath = 'tools/version-allowlist.json';
    const allowlist = JSON.parse(readFileSync(join(root, allowlistPath), 'utf8')).entries;
    for (const entry of allowlist) {
        if (!entry.path || !Array.isArray(entry.versions) || !(typeof entry.reason === 'string' && entry.reason.length > 15)) {
            throw new Error(`${allowlistPath}: each entry needs path, versions and a written reason: ${JSON.stringify(entry)}`);
        }
    }
    const used = new Set();
    const files = execFileSync('git', ['ls-files', '-z', '--', ...scope], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean)
        .filter((file) => !excluded.some((pattern) => pattern.test(file)));
    const violations = [];
    let checked = 0;
    for (const file of files) {
        readFileSync(join(root, file), 'utf8').split('\n').forEach((line, index) => {
            for (const { literal, verdict } of classifyLine(file, line, policy)) {
                checked += 1;
                if (verdict === 'ok') continue;
                if (verdict === 'ours') { violations.push(`${file}:${index + 1}: ${literal} (attached to a public @graphistry package)`); continue; }
                const entryIndex = allowlist.findIndex((entry) => entry.path === file && entry.versions.includes(literal));
                if (entryIndex >= 0) { used.add(`${entryIndex}:${literal}`); continue; }
                violations.push(`${file}:${index + 1}: ${literal}`);
            }
        });
    }
    const stale = allowlist.flatMap((entry, index) => entry.versions.filter((version) => !used.has(`${index}:${version}`)).map((version) => `${entry.path}: ${version}`));
    if (violations.length) {
        console.error(violations.join('\n'));
        console.error(`Hard-coded release version found; use the resolved baseline/candidate inputs, or add a reasoned entry to ${allowlistPath} for a third-party version.`);
    }
    if (stale.length) console.error(`Stale ${allowlistPath} entries (remove them):\n${stale.join('\n')}`);
    if (violations.length || stale.length) process.exit(1);
    console.log(`Version-agnostic guard PASS (${checked} version literals in ${files.length} files).`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main();
