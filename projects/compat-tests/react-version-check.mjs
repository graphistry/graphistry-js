import assert from 'node:assert/strict';
import semver from 'semver';

export function assertExpectedReactVersion(versions, expectedVersionSpec, label = 'consumer fixture') {
    assert.ok(typeof expectedVersionSpec === 'string' && expectedVersionSpec.length > 0,
        `${label}: package.json must declare dependencies.react`);
    assert.notEqual(semver.validRange(expectedVersionSpec), null,
        `${label}: invalid expected React version spec ${expectedVersionSpec}`);
    assert.equal(versions.size, 1, `${label}: expected one React version, found ${[...versions].join(', ')}`);
    const [actualVersion] = versions;
    assert.ok(semver.satisfies(actualVersion, expectedVersionSpec),
        `${label}: resolved React ${actualVersion} does not satisfy expected ${expectedVersionSpec}`);
    return actualVersion;
}
