// Fixtures for tools/check-version-agnostic.mjs: literals the guard must reject or accept.
// Release-like versions here are built at runtime so this file itself stays version-agnostic.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classifyLine } from '../../../tools/check-version-agnostic.mjs';

const v = ['6', '0', '1'].join('.');
const policy = { pinnedBaselines: new Set([['5', '1', '10'].join('.')]), policyBaselines: new Set([['5', '1', '10'].join('.')]) };
const verdicts = (file, line) => classifyLine(file, line, policy).map(({ verdict }) => verdict);

test('rejects our packages pinned, as a range, as a manifest range, or as a tarball name', () => {
    for (const [file, line] of [
        ['tools/rc-test.sh', `npm install @graphistry/client-api@${v}`],
        ['tools/rc-test.sh', `npm install @graphistry/client-api@^${v}`],
        ['DEVELOP.md', `Use \`@graphistry/node-api@~${v}\` or newer`],
        ['DEVELOP.md', `@graphistry/client-api-react@>=${v}`],
        ['projects/compat-tests/fixtures/vite/package.json', `    "@graphistry/client-api": "~${v}",`],
        ['projects/compat-tests/fixtures/vite/package.json', `    "@graphistry/js-upload-api": "^${v}",`],
        ['projects/compat-tests/fixtures/vite/package.json', `    "@graphistry/node-api": "${v}",`],
        ['DEVELOP.md', `See graphistry-node-api-${v}.tgz`],
    ]) assert.deepEqual(verdicts(file, line), ['ours'], line);
});

test('detects literals after "/" or "."', () => {
    assert.deepEqual(verdicts('README.md', `https://github.com/graphistry/graphistry-js/releases/tag/v${v}`), ['unexplained']);
    assert.deepEqual(verdicts('README.md', `see docs/${v}/index.html`), ['unexplained']);
    assert.deepEqual(verdicts('README.md', `release.${v}`), ['unexplained']);
    assert.deepEqual(verdicts('README.md', `const x = "${v}";`), ['unexplained']);
});

test('accepts third-party pins, ranges, placeholders, addresses and baseline data', () => {
    assert.deepEqual(verdicts('.github/workflows/ci.yml', `run: npm install --global npm@${v}`), ['ok']);
    assert.deepEqual(verdicts('.github/workflows/ci.yml', `uses: owner/action@${v}`), ['ok']);
    assert.deepEqual(verdicts('index.html', `https://cdn.jsdelivr.net/npm/react@${v}/umd/react.js`), ['ok']);
    assert.deepEqual(verdicts('projects/compat-tests/fixtures/vite/package.json', `    "react": "^${v}",`), ['ok']);
    assert.deepEqual(verdicts('projects/rc-tests/package.json', `  "version": "0.0.0",`), ['ok']);
    assert.deepEqual(verdicts('projects/rc-tests/run-live.mjs', `const host = 'http://127.0.0.1:8080';`), []);
    assert.deepEqual(verdicts('projects/compat-tests/intended-diffs.json', `    "${['5', '1', '10'].join('.')}": {`), ['ok']);
    assert.deepEqual(verdicts(`projects/compat-tests/surface-consumers/${['5', '1', '10'].join('.')}/package.json`, `    "@graphistry/client-api": "${['5', '1', '10'].join('.')}",`), ['ok']);
    assert.deepEqual(verdicts('projects/rc-tests/test/x.test.mjs', "'@graphistry/node-api@1.1.0 is already published'"), ['ok'], 'synthetic test version');
});

test('the package.json version field and unpinned baselines are not exempt', () => {
    assert.deepEqual(verdicts('projects/rc-tests/package.json', `  "version": "${v}",`), ['unexplained']);
    assert.deepEqual(verdicts(`projects/compat-tests/surface-consumers/${v}/package.json`, `    "@graphistry/client-api": "${v}",`), ['ours']);
});
