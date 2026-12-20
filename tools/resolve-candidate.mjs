#!/usr/bin/env node
// Resolves the candidate version the release-candidate workflow builds, gates, packs and (for a publish dispatch) publishes.
//   workflow_dispatch      the typed version, which must be valid SemVer
//   pull request           the version in a release/<semver>[/...] head branch, keeping any prerelease suffix (release/X.Y.Z-rc.N is
//                          the prerelease X.Y.Z-rc.N and therefore exercises dist-tag next); any other branch uses the manifest version
// Prints the version. Fails closed (exit 2) on a missing or invalid version so a malformed branch or input is never reinterpreted.
// Env: GITHUB_EVENT_NAME, GITHUB_HEAD_REF, REQUESTED_VERSION. Arg: --manifest <package.json> (default projects/js-upload-api/package.json).
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseVersion } from './release-gate.mjs';

const RELEASE_BRANCH = /^release\/(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)(?:\/.*)?$/;

export function resolveCandidate({ eventName = '', headRef = '', requestedVersion = '', manifestVersion = '' }) {
    let candidate;
    if (eventName === 'workflow_dispatch') {
        candidate = String(requestedVersion).trim();
        if (!candidate) throw new Error('Candidate version is missing: workflow_dispatch needs the version input.');
    } else {
        const match = RELEASE_BRANCH.exec(headRef);
        candidate = match ? match[1] : String(manifestVersion).trim();
        if (!candidate) throw new Error('Candidate version is missing: the manifest has no version.');
    }
    parseVersion(candidate);
    return candidate;
}

function main(argv) {
    const manifestFlag = argv.indexOf('--manifest');
    const manifestPath = manifestFlag >= 0 ? argv[manifestFlag + 1] : 'projects/js-upload-api/package.json';
    const eventName = process.env.GITHUB_EVENT_NAME || '';
    const headRef = process.env.GITHUB_HEAD_REF || '';
    const needsManifest = eventName !== 'workflow_dispatch' && !RELEASE_BRANCH.test(headRef);
    const manifestVersion = needsManifest ? JSON.parse(readFileSync(manifestPath, 'utf8')).version || '' : '';
    console.log(resolveCandidate({ eventName, headRef, requestedVersion: process.env.REQUESTED_VERSION || '', manifestVersion }));
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
    try {
        main(process.argv.slice(2));
    } catch (error) {
        console.error(error.message);
        process.exitCode = 2;
    }
}
