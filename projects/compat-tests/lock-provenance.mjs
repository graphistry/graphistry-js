// Shared by the packed-consumer scripts: after `npm install` of the candidate tarballs into a fresh consumer, prove the lockfile
// npm just wrote resolved those packages from the local tarballs (right version, file: resolution, integrity, no nested duplicate,
// no registry fallback) before any smoke test runs. A consumer that silently pulled published packages would otherwise pass.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { checkLockProvenance, loadTarballs } from '../../tools/release-preflight.mjs';

export function assertLocalProvenance({ cwd, packDir, expected, label = cwd }) {
    const lock = resolve(cwd, 'package-lock.json');
    if (!existsSync(lock)) throw new Error(`${label}: npm did not write package-lock.json, so install provenance cannot be verified.`);
    const { byName, candidate } = loadTarballs(packDir);
    const names = expected.map((name) => (name.startsWith('@') ? name : `@graphistry/${name}`));
    const findings = checkLockProvenance({ lock, byName, candidate, expected: names });
    if (findings.length) throw new Error(`${label}: the install did not resolve the candidate packages from the local tarballs:\n${findings.map((finding) => `  - ${finding.message}`).join('\n')}`);
    console.log(`Lock provenance PASS (${label}): ${names.join(', ')} resolved from local tarballs at ${candidate}.`);
}
