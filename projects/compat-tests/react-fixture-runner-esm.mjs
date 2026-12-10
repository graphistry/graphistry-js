// ESM mode of react-fixture-runner.cjs: the same scenarios, with the Graphistry component taken from
// an `import` of the package root (the ESM build) instead of `require` (the CJS build).
// build-react-fixtures.mjs requires byte-identical stdout/stderr from both modes.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as GraphistryReactESM from '@graphistry/client-api-react';

const require = createRequire(import.meta.url);
const esmEntry = fileURLToPath(import.meta.resolve('@graphistry/client-api-react'));
const cjsEntry = require.resolve('@graphistry/client-api-react');
assert.match(esmEntry, /[\\/]dist[\\/]index\.mjs$/, `package root import resolves to the ESM build, got ${esmEntry}`);
assert.notEqual(esmEntry, cjsEntry, 'import and require resolve different builds');
assert.notEqual(GraphistryReactESM.Graphistry, require('@graphistry/client-api-react').Graphistry,
    'the ESM Graphistry is a separate module instance, not the CJS export re-wrapped');

globalThis.__A5_GRAPHISTRY_ESM__ = GraphistryReactESM;
await import('./test.cjs');
