# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## Unreleased

### Migration notes: upgrading from npm 5.1.10

When upgrading from 5.1.10, first identify whether you consume the Node API, import package internals, or call request/upload APIs. Keep personal keys, passwords, and issued JWTs on the server. For a browser preview, pass the server-generated dataset ID instead of credentials.

#### Node API: require Node.js 18 and native fetch

`@graphistry/node-api` now requires Node.js 18 or newer and uses the platform `fetch`. The package no longer supplies `node-fetch-commonjs` to itself. If your application also imports that package directly, continue to declare it in your own dependencies; otherwise there is no need to add a fetch compatibility package. Check the runtime boundary before deploying:

```javascript
import { Client, ClientPKey } from '@graphistry/node-api';

if (typeof fetch !== 'function') {
  throw new Error('Graphistry Node clients require Node.js 18 with native fetch');
}
console.log({ client: Client.name, clientPKey: ClientPKey.name, nativeFetch: typeof fetch });
```

#### ESM, CJS, and package resolution

`client-api` and `client-api-react` now publish explicit package `exports` maps. Unlisted package files that Node could resolve from 5.1.10 can now fail. Prefer package root imports; use documented durable paths only when selecting a module format. Do not remap `@graphistry/*` imports or mix regular and full bundles.

ESM resolves the named root. Its default export is an object whose `Graphistry` property equals the named export; it is not itself the component. `import` and `require` may load distinct module instances:

```javascript
import { default as ReactDefault, Graphistry } from '@graphistry/client-api-react';

if (ReactDefault.Graphistry !== Graphistry) {
  throw new Error('React ESM default/named identity mismatch');
}
console.log({ module: 'esm', graphistry: typeof Graphistry });
```

CJS resolves the package root through its CommonJS condition and exposes the default namespace identity:

```javascript
const reactNamespace = require('@graphistry/client-api-react');

if (reactNamespace.default?.Graphistry !== reactNamespace.Graphistry) {
  throw new Error('React CJS default/named identity mismatch');
}
console.log({ module: 'cjs', graphistry: typeof reactNamespace.Graphistry });
```

#### Typed request failures

Data requests that receive a non-2xx response with a JSON body reject with `GraphistryHttpError`; `error.response` contains that parsed body. A non-JSON body rejects with `GraphistryResponseError`. A rejected or aborted fetch rejects with `GraphistryNetworkError`, `GraphistryTimeoutError`, or `GraphistryAbortError`. Authentication failures reject with `GraphistryAuthError` and retain the HTTP error as `cause` when available.

Exercise the ordinary data boundary with a local token and mock response:

```javascript
import assert from 'node:assert/strict';
import { ClientPKey, GraphistryHttpError } from '@graphistry/js-upload-api';

const client = new ClientPKey(
  undefined, undefined, '', 'https', 'graphistry.example',
  undefined,
  async () => new Response(JSON.stringify({ message: 'ordinary request diagnostic' }), {
    status: 503,
    headers: { 'content-type': 'application/json' }
  })
);
client.setToken('server-issued-jwt');

try {
  await client.post('api/data', { value: 1 });
  throw new Error('Expected the 503 data response to fail');
} catch (error) {
  assert.ok(error instanceof GraphistryHttpError);
  assert.equal(error.status, 503);
  assert.deepEqual(error.response, { message: 'ordinary request diagnostic' });
}
```

Exercise the separate authentication boundary with a local credential placeholder and mock response; real credentials stay server-side:

```javascript
import assert from 'node:assert/strict';
import { Client, GraphistryAuthError, GraphistryHttpError } from '@graphistry/js-upload-api';

const client = new Client(
  'credential-id', 'credential-secret', '', 'https', 'graphistry.example',
  undefined,
  async () => new Response(JSON.stringify({ message: 'auth diagnostic' }), {
    status: 503,
    headers: { 'content-type': 'application/json' }
  })
);

try {
  await client.fetchToken('credential-id', 'credential-secret', '', 'https', 'graphistry.example');
  throw new Error('Expected the 503 auth response to fail');
} catch (error) {
  assert.ok(error instanceof GraphistryAuthError);
  assert.ok(error.cause instanceof GraphistryHttpError);
  assert.equal(error.cause.status, 503);
  assert.deepEqual(error.cause.response, { message: 'auth diagnostic' });
}
```

#### Browser clients remain available

The browser-facing `Client` and `ClientPKey` exports remain public on `client-api` and its wrappers. The same named root imports apply in a browser ESM consumer:

```javascript
import { Client, ClientPKey } from '@graphistry/client-api';

console.log({ client: Client.name, clientPKey: ClientPKey.name });
```

### Changed

* `client-api` now binds each embed to its own iframe and validates message source and origin. Callers can pin the visualization origin with `expectedOrigin`.
* During same-origin navigation, a message queued by the previous document may be attributed to the new document; a follow-up protocol change will add per-load correlation.
* `client-api` and `client-api-react` keep commands, callbacks, and subscriptions attached to the current visualization across iframe reloads, and release resources when components or subscribers are removed.
* `client-api-react` resolves documented defaults with React 19 while retaining support for React 16.8/16.14, 17, 18, and 19. Iframe query values are encoded before navigation.
* Upload clients refresh expired authentication, share concurrent refreshes, handle binary data without modifying the input, and report failed uploads.
* Non-2xx JSON upload responses reject with GraphistryHttpError: ordinary upload callers should catch GraphistryHttpError and inspect its response for the server's diagnostic body. Authentication failures and successful auth responses without a valid token reject fetchToken() with GraphistryAuthError; non-JSON responses become GraphistryResponseError with the actual HTTP status. Privacy failures keep their public message and retain the HTTP error as cause.
* @graphistry/node-api now requires Node.js 18 or newer with native global fetch; its node-fetch-commonjs dependency was removed.
* js-upload-api and node-api export typed request errors and RequestOptions, including timeoutMs and signal.

### Fixed

* Corrected default size and color encoders, neighborhood setting names, reset behavior, and workbook save completion in `client-api`.
* Fixed selection cache updates and restored selection, label, and play subscriptions after iframe reloads.
* Fixed React prop updates, panel closing, in-flight update handling, and unmount cleanup across supported React versions.
* Avoided default-only background writes, deduplicated initial settings per iframe Model, and kept prop updates bound to a reloaded Model.
* Fixed CommonJS package version reporting and the minified full-bundle build output.
* Fixed upload URL encoding, stale-setting checks, and error reporting for failed authentication and uploads.

### Security

* Removed logging of sensitive request, credential, token, URL, and upload-payload data from upload clients.
* Removed the unused `crypto-browserify` dependency and updated the wrapper UUID dependency. The datasource still includes UUID 9, which has a moderate advisory.

### Added

* Invalid `encodeAxis` shapes now raise an actionable `TypeError` before a Falcor write.
* `node-api` exports the `ClientType` union for password and personal-key clients.
* Added frozen `REACT_SETTING_NAMES` and `URL_PARAM_NAMES` exports and singular icon prop aliases; deprecated neighborhood setting misspellings now warn.
* Added protocol, upload, and React lifecycle coverage for the corrected behavior.
* Aligned client-api TypeScript declarations with supported operator chaining, nested encoding mappings, setting keys, and selection inputs.
* Typed React selection/label update callbacks and options; deprecated the ignored `showPointsOfInterestLabels` prop.

### Infra

* The Docker build image no longer installs Python, make, or g++; the root watcher lock uses packaged platform binaries.

* CI verifies packed consumers, the supported React matrix, browser messaging, and supported Node.js runtimes.
* Release automation builds package tarballs once and tests those artifacts before publication.

## 5.1.8 - 2025-07-16

### Fixed

* Fix DEVELOP.md documentation.

## 5.1.8 - 2025-07-16

### Fix

* Fix DEVELOP.md documentation.

## 5.1.6 - 2025-07-09

### Fix

* **client-api**: Fix handling of addFilters and addExclusions calls with empty arg to prevent either function from stalling client-api initialization.
* **client-api-react**: Fix updating props or using ref functions ocasionally causing repeated function calls.

## 5.1.5 - 2025-06-18

### Added

* **client-api**: Add `resetFilters` and `resetExclusions` calls, requires minimum Graphistry version 2.42.18
* **client-api**: Add `playUpdates` observer which creates event when graph simulation completes
* **client-api-react**: Add `onPlayComplete` callback property

## 5.1.4 - 2025-05-29

### Added

* **client-api-react**: Add `pointStrokeWidth` and `showCollections` bindings

### Security

- Strip logs from client API authentication code

### Fix

* **client-api**: Fixed selectionUpdates by filtering out messages with the same selection, preventing unnecessary callbacks from hover events

## 5.1.3 - 2025-05-16

### Fix

* **client-api-react**: Fixed issues with ESM and UMD builds to ensure they work correctly when imported directly in a browser
* **client-api-react**: Updated `react` and `react-dom` dev dependency version to match peer dependency version
* **client-api-react**: Add `queryParamExtra` property to add arbitrary query parameters to Graphistry iframe

## 5.1.2 - 2025-05-10

### Fix

* **client-api**: Add missing menu URL parameter to iframe generation

## 5.1.1 - 2024-03-22

### Fix

* **client-api**: Add missing classes to documentation

## 5.1.0 - 2024-03-15

### Added

* **client-api**: Add API-key-based `ClientPKey` upload client
* **client-api-react**: Add API-key-based `ClientPKey` upload client
* **node-api**: Add API-key-based `ClientPKey` upload client
* **js-upload-api**: Add API-key-based `ClientPKey` upload client

### Refactor

* Factor out base class `AbstractClient` and add type export of `ClientType`

## 5.0.2 - 2024-02-13

### Added

* **client-api**: Gracefully ignore null values passed to `togglePanel`, `addFilter`, `addExclusion`
* **client-api**: Added `setTogglePanel`

### Fix

* **client-api-react**: Fix `filters`, `filter`, `exclusions`, `exclusion` to run again

## 5.0.1 - 2024-02-05

### Security

- Disable Storybook telemetry

### Fix

- Storybook docs: Basepath determined by being Graphistry Github (=> Hub) else uses the serving basepath

### Docs

- Storybook: `@graphistry/client-api-react` dynamic clustering demo

## 5.0.0 - 2024-02-02

### Added

- **client-api**: `toggleClustering(isOn)` to start/stop clustering

### Infra

- Update Storybook from 6 to 7

### Security

- Update dependencies

### Fix

- **client-api**: `tickClustering(milliseconds)` now works, requires Graphistry server upgrade

## 4.6.1

### Added
**js-upload-api**: Public helper `fetchToken()`

### Fix
**js-upload-api**: Upload config checks now pass when a token is used instead of creds

## 4.6.0

### Added

- **js-upload-api**: CommonJS support with output binaries at `dist/cjs`
- **node-api**: CommonJS support with output binaries at `dist/cjs`
- **all**: Optional orgs login

### Docs

- **all**: Arrow uploads and login modes

## 4.5.0 - 2023-03-23

### Added
- **js-upload-api**: Apache Arrow upload support
- **js-upload-api**: Privacy settings support
- **js-upload-api**: `Client::setToken()` for passing in existing JWT tokens

### Change
- **node-api**: Refactor to importing from `js-upload-api` vs previous code clone
- **node-api**: Refactor exports (non-breaking)

### Docs
- **js-upload-api**: Methods point to examples

### Fix
- **js-upload-api**: Throw error if invalid credentials
- **js-upload-api**: Throw error if file upload has an unrecognized format

## 4.2.0 - 2022-10-29

### Fix

- **js-upload-api**: publish js-upload-api dist/
- **client-api**: avoid client-api/dist/dist nesting
- **client-api**: fix default import path typo
- **client-app**: Update Falcor to gain `uuid@9` upgrade to work around cra / webpack 5 bundler polyfill bugs (crypto, sessions)
- **client-app-react**: Update Falcor, `uuid@9` to work around cra / webpack 5 bundler polyfill bugs (crypto, sessions)
- **infra**: Extract node-api, js-upload-api dist/ folders

## 4.1.8 - 2022-09-01

### Infra
- **js-upload-api**: Drop unused production dependencies (all) - `debug`
- **js-upload-api**: Publish

## 4.1.7 - 2022-09-01

### Infra

- **node-api**: Update `node-fetch` dependency
- **node-api**: Dropped unused direct dependency on `debug`
- **node-api**: Loosened unnecessarily pinned dependencies to minor (`^`) - `rimraf`, `node-fetch`
- **gha**: Add `js-upload-api` to audit matrix + do as explicit matrix

## 4.1.6 - 2022-08-31

### Added
- **client-api**: `updateSetting()` options `"neighborhoodHighlight"`, `"neighborhoodHighlightHops"`, `"labelInspectorEnabled"`, `"labelShowActions"`
- **client-api-react**: React props `neighborhoodHighlight`, `neighborhoodHighlightHops`, `showLabelInspector`, `showLabelActions`,  
### Docs

- **Node**: Added data portion of row-oriented example
- **client-api-react**: Stories for new modes

## 4.1.3 - 2022-06-29

### Features

- **client-api**: api=3 uploads via top-level exports `Dataset`, `File`, `EdgeFile`, `NodeFile`, and `Client` - **js-upload-api**: Created environment-neutral upload API; node-api will soon switch to this, client-api already does
- **client-api**: Add single delayed retry during initialization
- **client-api**: Exposed rxjs helper `retryWhen`

### Changed

- **client-api**: Code reformat

### Fix

- **client-api**: Polyfill crypto-browserify; missed in recent update to webpack 5

## 4.1.2 - 2022-05-21

### Docs

- **client-api-react**: More React 18 docs

## 4.1.1 - 2022-05-21

### Features

- **client-api**: Support for webpack 5 by explicitly excluding crypto
- **client-api-react**: Support for webpack 5 by explicitly excluding crypto

### Docs

- **client-api-react**: CRA React 18 example

## 4.1.0 - 2022-05-20

### Breaking 🔥

- **Node:** `4.0.5`'s new `NodeFile`. `EdgeFile` constructors now passing `createOpts` to `File`, taking the position of previous incorrect `urlOpts` param
- **React:** Move CRA's `react-scripts` from `peerDependencies` to `devDependencies` so `npm audit --production` passes

### Changed

- Dependency updates (non-breaking)

### Docs

- **Node:** Example of file parse options like row-oriented json vs column-oriented
- **Node:** Examples of simple bindings, complex bindings, metadata, and url options

## 4.0.6 - 2022-05-19

### Docs

- **React:** Restructure `projects/cra-test` example to prioritize users (vs contributors)

## 4.0.5 - 2022-05-14

### Features

- **node-api**: Initial implementation of `@graphistry/node-api`

### Docs

- **node-api**: Initial implementation of `@graphistry/node-api` typedocs

### Fix

- **docs**: Work around storybook linking bugs

## 4.0.3 - 2022-05-14

### Docs

- **docs**: Link `@graphistry/node-api` from main docs

## 4.0.2 - 2022-05-12

### Infra

- CI badges
- Only publish docs on master merge
- Only run CI on project changes

### Bug Fixes

- .dockerignore includes nested node_modules

### Changed

- Dependency updates (non-breaking)

## 4.0.0

### Features

- **React:** Upgraded to hooks (v17)
- **React:** Unpinned, peer dependency, and optional externalization in binaries
- **React:** Added new experimental props and callers
- **tolerateLoadErrors:** React initial load continues even if some settings fail (default `true`)
- **RxJS:** Upgraded (v7)
- **RxJS:** Unpinned, peer dependency, and optional externalization in binaries
- React now a required peer dependency when used from client-api-react
- **Multiple format bundles**: `dist/index.{cjs,esm,iife}(.full?)(.min?).js` . Use `full` for inlined `rxjs`, `react`, `react-dom`, otherwise must supply.

### Infra

- **gha:** Automate build using github actions and docker
- **esbuild:** Faster build
- **docker:** Use buildkit caching and layering

### Bug Fixes

- **nodes proptype:** Set to `arrayOf([])` to work around webpack build crashes
- **props:** Changing props such as background no longer triggers a page reload
- **filters:** Demos run on a delay to avoid racy load issue

### Docs

- **CHANGELOG.md**: Only use root-level, removing project-level
- **storybook:**: Added storybook-based demos
- **gh pages:** New site at [graphistry.github.io/graphistry-js](https://graphistry.github.io/graphistry-js)

### Deprecated

- Removal of RxJS prototype dot chaining, replaced with composition (pipe). For interim backwards compatibility, old example usages will largely still work via interim backporting.
- Use of api=1 `apiKey` and corresponding upload methods are deprecated. Will be replaced with JWT methods (see REST API).

### Breaking 🔥

We expect no breaking changes for most users

Use of old chained rxjs calling pattern are deprecated: old demos still work, but not all rxjs operators are chainable, nor in nested use

- **Hooks:** Removed recompose in favor of hooks, pushing minimum React version to 16.8
- **React:** Removed `withClientAPI`; instead use `Graphistry` directly
- **React:** Changed styling override fields and behavior:
  - Removed `vizStyle`, `vizClassName`, `style`, `className`
  - Added `containerStyle`, `containerClassName`, `containerProps`
  - Added `iframeStyle`, `iframeClassName`, `iframeProps`

<a name="3.7.6"></a>

## [3.7.6](https://github.com/graphistry/graphistry-js/compare/v3.7.5...v3.7.6) (2020-11-06)

**Note:** Version bump only for package graphistry-js

<a name="3.7.5"></a>

## [3.7.5](https://github.com/graphistry/graphistry-js/compare/v3.7.4...v3.7.5) (2020-11-06)

**Note:** Version bump only for package graphistry-js

<a name="3.7.4"></a>

## [3.7.4](https://github.com/graphistry/graphistry-js/compare/v3.7.3...v3.7.4) (2020-11-06)

**Note:** Version bump only for package graphistry-js

<a name="3.7.3"></a>

## [3.7.3](https://github.com/graphistry/graphistry-js/compare/v3.7.1...v3.7.3) (2020-11-06)

### Features

- **containerized build:** client-api ([6fa934d](https://github.com/graphistry/graphistry-js/commit/6fa934d))

<a name="3.7.2"></a>

## [3.7.2](https://github.com/graphistry/graphistry-js/compare/v3.7.1...v3.7.2) (2020-11-06)

### Features

- **containerized build:** client-api ([6fa934d](https://github.com/graphistry/graphistry-js/commit/6fa934d))

<a name="3.6.0"></a>

# [3.6.0](https://github.com/graphistry/graphistry-js/compare/v3.5.0...v3.6.0) (2019-02-21)

### Features

- **iframe:** Propagate session parameter to the iframe url ([e443ae5](https://github.com/graphistry/graphistry-js/commit/e443ae5))
- **poi:** label toggle ([74bf15f](https://github.com/graphistry/graphistry-js/commit/74bf15f))

<a name="3.5.0"></a>

# [3.5.0](https://github.com/graphistry/graphistry-js/compare/v3.4.4...v3.5.0) (2018-10-18)

### Bug Fixes

- **revert bg control:** redundant with iframe control ([fd2161a](https://github.com/graphistry/graphistry-js/commit/fd2161a))

### Features

- **client-api:** expose edge curvature ([987ebe4](https://github.com/graphistry/graphistry-js/commit/987ebe4))
- **client-api-react:** expose more controls ([1180984](https://github.com/graphistry/graphistry-js/commit/1180984))

<a name="3.4.4"></a>

## [3.4.4](https://github.com/graphistry/graphistry-js/compare/v3.4.3...v3.4.4) (2018-07-11)

**Note:** Version bump only for package graphistry-js

<a name="3.4.3"></a>

## [3.4.3](https://github.com/graphistry/graphistry-js/compare/v3.4.2...v3.4.3) (2018-07-03)

### Bug Fixes

- **client-api-react:** use a weakmap to diff axes prop ([2858663](https://github.com/graphistry/graphistry-js/commit/2858663))

<a name="3.4.2"></a>

## [3.4.2](https://github.com/graphistry/graphistry-js/compare/v3.4.1...v3.4.2) (2018-07-03)

**Note:** Version bump only for package graphistry-js

<a name="3.4.1"></a>

## [3.4.1](https://github.com/graphistry/graphistry-js/compare/v3.4.0...v3.4.1) (2018-07-03)

### Bug Fixes

- **client-api-react:** fix client-api-react props invalidation checks ([57cab3e](https://github.com/graphistry/graphistry-js/commit/57cab3e))
