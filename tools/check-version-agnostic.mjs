#!/usr/bin/env node
// Rejects hard-coded release versions in CI, release tooling, test harnesses and docs. Every
// MAJOR.MINOR.PATCH[-PRERELEASE] literal must be explained by a generic rule below or by an exact
// entry in tools/version-allowlist.json (path, versions, reason). Allowlist entries that no longer
// match anything fail too, so the list cannot go stale. A version attached to one of the four public
// @graphistry package names is never allowed: release versions come from workflow inputs
// (A5_VERSION, CANDIDATE_VERSION) and baselines from intended-diffs.json baselineRuns.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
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
const attachedToOurs = new RegExp(`@graphistry\\/${publicPackage}@v?$|graphistry-${publicPackage}-v?$`);
const intendedDiffs = JSON.parse(readFileSync(join(root, 'projects/compat-tests/intended-diffs.json'), 'utf8'));
const surfaceAllowlist = JSON.parse(readFileSync(join(root, 'projects/compat-tests/surface-allowlist.json'), 'utf8'));
const pinnedBaselines = new Set(Object.keys(intendedDiffs.baselineRuns || {}));
// Every published version that keys baseline policy data (pins, intended diffs, hub error
// signatures, surface policies); the files are validated against baselineRuns by their own tools.
const policyBaselines = new Set([
    intendedDiffs.baseline,
    ...['baselineRuns', 'baselines', 'hubErrorSignaturesByBaseline'].flatMap((key) => Object.keys(intendedDiffs[key] || {})),
    ...Object.keys(surfaceAllowlist.baselines || {}),
]);
const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Synthetic versions in unit tests. No public @graphistry package has published a 0.x or 1.x
// release (client-api and client-api-react start at 2.12, js-upload-api and node-api at 4.0), so
// these may appear even next to a package name (e.g. a stub registry answer).
const syntheticTestVersion = ({ file, literal }) => /^projects\/(?:rc-tests|compat-tests)\/test\//.test(file) && /^v?0*[01]\./.test(literal);

// Generic rules; each returns a truthy reason when it explains the literal.
const rules = [
    // name@1.2.3: a third-party tool, dependency or action pin (npm@, playwright@, react@, owner/action@).
    ({ before }) => /(?:^|[\s'"`(=,[{])(?:@[\w.-]+\/)?[\w.-]+(?:\/[\w.-]+)?@v?$/.test(before) && 'third-party tool or dependency pin',
    // ^1.2.3, ~1.2.3, >=1.2.3, < 1.2.3: dependency ranges and runtime floors, never a release output.
    ({ before }) => /(?:\^|~|[<>]=?)\s*v?$/.test(before) && 'semver range or minimum version',
    // The placeholder version of private workspaces and scratch consumers.
    ({ literal }) => literal === '0.0.0' && 'private placeholder version',
    // A third-party dependency entry in a package.json; lockfiles pin the exact resolution.
    ({ file, before }) => {
        if (!file.endsWith('package.json')) return false;
        const key = /^\s*"([^"]+)"\s*:\s*"$/.exec(before)?.[1];
        return key && key !== 'version' && !new RegExp(`^@graphistry\\/${publicPackage}$`).test(key) && 'third-party dependency in a manifest';
    },
    // Baseline policy data: object keys (and the legacy "baseline" value) in intended-diffs.json and
    // surface-allowlist.json, and the locked consumers under surface-consumers/<version>/, which must
    // be named after a pinned baselineRuns key.
    ({ file, line, literal }) => {
        if (/^projects\/compat-tests\/(?:intended-diffs|surface-allowlist)\.json$/.test(file) && policyBaselines.has(literal)
            && (new RegExp(`^\\s*"${escape(literal)}"\\s*:\\s*[[{]`).test(line) || /^\s*"baseline"\s*:/.test(line))) return 'baseline policy key';
        if (pinnedBaselines.has(literal) && file === `projects/compat-tests/surface-consumers/${literal}/package.json`) return 'locked consumer of the pinned baseline it is named after';
        return false;
    },
];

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
// A dotted triple not embedded in a longer dotted number (so 127.0.0.1 is not a version).
const literalPattern = /(?<![\w.\\/])v?\d+\.\d+\.\d+(?:-[0-9A-Za-z]+(?:[.-][0-9A-Za-z]+)*)?(?![\w]|\.\d)/g;
const violations = [];
let checked = 0;
for (const file of files) {
    readFileSync(join(root, file), 'utf8').split('\n').forEach((line, index) => {
        for (const match of line.matchAll(literalPattern)) {
            checked += 1;
            const literal = match[0];
            const context = { file, line, literal, before: line.slice(0, match.index) };
            if (syntheticTestVersion(context)) continue;
            if (attachedToOurs.test(context.before)) { violations.push(`${file}:${index + 1}: ${literal} (attached to a public @graphistry package)`); continue; }
            if (rules.some((rule) => rule(context))) continue;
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
