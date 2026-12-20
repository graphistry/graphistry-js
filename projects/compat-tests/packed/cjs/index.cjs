const assert = require('node:assert/strict');
const client = require('@graphistry/client-api');
const react = require('@graphistry/client-api-react');
const upload = require('@graphistry/js-upload-api');
const node = require('@graphistry/node-api');
assert.equal(typeof client.graphistryJS, 'function');
assert.equal(typeof client.encodeAxis, 'function');
assert.equal(typeof upload.GraphistryApiError, 'function');
assert.equal(typeof node.GraphistryTimeoutError, 'function');
const legacyClient = require('@graphistry/client-api/dist/index.full.cjs.min.js');
const reactDeep = require('@graphistry/client-api-react/dist/index.cjs.min.js');
const reactExtensionless = require('@graphistry/client-api-react/dist/index.cjs.min');
const reactEsmAlias = require('@graphistry/client-api-react/dist/index.esm');
const reactIifeAlias = require('@graphistry/client-api-react/dist/index.iife');
const reactUmdAlias = require('@graphistry/client-api-react/dist/index.umd');
assert.equal(typeof legacyClient.graphistryJS, 'function');
assert.equal(typeof reactDeep.Graphistry, 'object');
assert.equal(typeof reactExtensionless.Graphistry, 'object');
assert.ok(react.default?.Graphistry, 'React CJS exposes namespace default');
for (const subpath of ['@graphistry/client-api-react/README.md', '@graphistry/client-api-react/LICENSE', '@graphistry/client-api-react/package.json', '@graphistry/client-api-react/package']) {
    assert.ok(require.resolve(subpath), 'unresolvable published React subpath: ' + subpath);
}
void [reactEsmAlias, reactIifeAlias, reactUmdAlias];
const extensionlessClient = require('@graphistry/client-api/dist/index.full.cjs.min');
assert.equal(typeof extensionlessClient.graphistryJS, 'function');
for (const subpath of ['@graphistry/client-api/README.md', '@graphistry/client-api/docs/index.html']) {
    assert.ok(require.resolve(subpath), 'unresolvable published subpath: ' + subpath);
}
assert.equal(typeof react.Graphistry, 'object');
assert.ok(Object.isFrozen(react.REACT_SETTING_NAMES));
assert.ok(react.REACT_SETTING_NAMES.includes('encodePointIcon'));
assert.ok(react.REACT_SETTING_NAMES.includes('encodePointIcons'));
assert.ok(react.REACT_SETTING_NAMES.includes('encodeEdgeIcon'));
assert.ok(react.REACT_SETTING_NAMES.includes('encodeEdgeIcons'));
assert.ok(!react.REACT_SETTING_NAMES.includes('dataset'));
assert.ok(Object.isFrozen(react.URL_PARAM_NAMES));
assert.deepEqual(react.URL_PARAM_NAMES, ['play', 'info', 'menu', 'splashAfter', 'dataset', 'type', 'controls', 'session', 'workbook']);
assert.equal(typeof upload.Client, 'function');
assert.equal(typeof node.Client, 'function');
const version = require('@graphistry/node-api/package.json').version;
assert.match(version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*)?$/);  // stable or prerelease SemVer; build metadata is dropped by npm
assert.equal(new node.Client('', '').version, version);
console.log('packed CJS imports PASS');
