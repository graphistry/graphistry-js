// Shared by the packed-consumer scripts: after `npm install` of the candidate tarballs into a fresh consumer, prove the lockfile
// npm just wrote resolved those packages from the local tarballs (right version, file: resolution, integrity, no nested duplicate,
// no registry fallback) before any smoke test runs. A consumer that silently pulled published packages would otherwise pass.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { checkLockProvenance, loadTarballs, verifyInstalledPackages } from '../../tools/release-preflight.mjs';

export function assertLocalProvenance({ cwd, packDir, expected, label = cwd }) {
    const lock = resolve(cwd, 'package-lock.json');
    if (!existsSync(lock)) throw new Error(`${label}: npm did not write package-lock.json, so install provenance cannot be verified.`);
    const { byName, candidate } = loadTarballs(packDir);
    const names = expected.map((name) => (name.startsWith('@') ? name : `@graphistry/${name}`));
    const findings = checkLockProvenance({ lock, byName, candidate, expected: names });
    if (findings.length) throw new Error(`${label}: the install did not resolve the candidate packages from the local tarballs:\n${findings.map((finding) => `  - ${finding.message}`).join('\n')}`);
    console.log(`Lock provenance PASS (${label}): ${names.join(', ')} resolved from local tarballs at ${candidate}.`);
}

// For installs that write no lockfile (npm install --package-lock=false) or that need more than resolution evidence: the files npm put
// in node_modules must be byte-identical to the packed tarballs, with no nested duplicate (see verifyInstalledPackages).
export function assertInstalledCandidate({ cwd, packDir, expected, label = cwd }) {
    const names = expected.map((name) => (name.startsWith('@') ? name : `@graphistry/${name}`));
    const findings = verifyInstalledPackages({ cwd, tarballs: packDir, expected: names });
    if (findings.length) throw new Error(`${label}: the installed packages are not the candidate tarballs:\n${findings.map((finding) => `  - ${finding.message}`).join('\n')}`);
    console.log(`Installed candidate PASS (${label}): ${names.join(', ')} are byte-identical to the packed tarballs.`);
}
