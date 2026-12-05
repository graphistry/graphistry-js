import assert from 'node:assert/strict';
import test from 'node:test';
import { assertExpectedReactVersion } from '../react-version-check.mjs';

test('accepts a resolved React version inside the fixture range', () => {
    assert.equal(assertExpectedReactVersion(new Set(['18.3.1']), '^18.1.0'), '18.3.1');
});

test('rejects a resolved React version outside the fixture range', () => {
    assert.throws(
        () => assertExpectedReactVersion(new Set(['17.0.2']), '^18.1.0'),
        /does not satisfy expected \^18\.1\.0/
    );
});

test('rejects more than one resolved React version', () => {
    assert.throws(
        () => assertExpectedReactVersion(new Set(['18.3.1', '19.0.0']), '^18.1.0'),
        /expected one React version/
    );
});
