# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## Dev

### Breaking changes (6.0)

6.0 is a major release. Most applications upgrade without code changes; read each item below that matches how you use the packages.

#### Package `exports` maps and deep imports

`@graphistry/client-api` and `@graphistry/client-api-react` now declare `exports`. Node.js and exports-aware bundlers (webpack 5, Rollup, Vite, Next.js, esbuild) resolve only mapped subpaths, and `import` of a package root loads a native ESM build instead of the CommonJS `main`:

```js
// Before: import() and ESM-aware tools received the CommonJS build (dist/index.full.cjs.min.js)
// After: they receive native ESM (client-api: dist/index.full.mjs, React: dist/index.mjs); require() still gets CommonJS
import { graphistryJS } from '@graphistry/client-api';
const { graphistryJS: fromRequire } = require('@graphistry/client-api'); // separate module instance
```

What still works: named imports and the default import of each package root; every file path shipped in the earlier packages under `dist/`, `src/`, `docs/`, `jsdocs/` and `assets/`, with or without its extension for the `dist/` bundles (for example `@graphistry/client-api-react/dist/index.esm`); `README.md`, `LICENSE`, `package.json` and the `package` alias. Exports-unaware tools such as webpack 4 and Jest 27 keep using `main` and `module`, and resolve `@graphistry/client-api-react/hooks` through a `hooks/package.json` stub.

What changed: a subpath outside the map fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`, and `require()` of the generated JSDoc assets needs the file extension. ESM and CommonJS entries are separate module instances, so do not mix `import` and `require()` of the same package in one application when class or singleton identity matters.

```js
// Before
require.resolve('@graphistry/client-api/docs/scripts/search');
// After
require.resolve('@graphistry/client-api/docs/scripts/search.js');
```

#### React ESM entry and classic JSX

`import` of `@graphistry/client-api-react` loads `dist/index.mjs`. The React package is compiled with the classic JSX transform (`React.createElement`) and no longer imports `react/jsx-runtime`, so direct Node ESM imports work with React 16.8+, 17, 18 and 19. Named imports are recommended; the default import is still an object with the same exports:

```js
// Recommended (before and after)
import { Graphistry } from '@graphistry/client-api-react';
// Still supported
import GraphistryReact from '@graphistry/client-api-react';
const { Graphistry: FromDefault } = GraphistryReact;
```

#### `@graphistry/node-api` requires Node.js 18 or newer

The Node client uses the global `fetch` and no longer depends on `node-fetch-commonjs` (`engines.node` is `>=18`). Upgrade older runtimes; CI tests Node.js 22, 24 and 26. If your own code imported `node-fetch-commonjs` through this package, add it as your own dependency.

```json
// package.json of your service
"engines": { "node": ">=18" }
```

#### Upload requests reject with `GraphistryHttpError`

The low-level request calls change: `client.post()`, `file.createFile()`, `file.uploadData()` and dataset creation now reject with `GraphistryHttpError` on a non-2xx response instead of resolving with the error body. The parsed body is on `error.response` and the HTTP status on `error.status`; the diagnostic fields are still set before the rejection (`file.fileCreateResponse`, `file.fileUploadResponse`, `dataset.getCreateDatasetResponse()`).

```js
import { GraphistryHttpError } from '@graphistry/node-api';

// Before: a non-2xx response resolved with the error body
const created = await file.createFile(client);
if (!created.file_id) console.error(created);

// After: it rejects
try {
  await file.createFile(client);
} catch (error) {
  if (!(error instanceof GraphistryHttpError)) throw error;
  console.error(error.status, error.response, file.fileCreateResponse);
}
```

The high-level `file.upload()` and `dataset.upload()` already rejected on failed requests and still do, but the error for an HTTP failure is now a `GraphistryHttpError` with a message such as `Graphistry request failed with HTTP 422 (api/v2/files/)`, instead of a plain `Error` with messages such as `File creation failed 1`, `File upload failed 2, check file.fileUploadResponse`, `Unexpected file creation response, check file._fileCreateResponse` or `Unexpected dataset response, check dataset._createDatasetResponse`. If you match on those messages, check `error instanceof GraphistryHttpError` and `error.status` instead.

```js
// Before
try { await dataset.upload(client); } catch (error) { if (/File upload failed/.test(error.message)) retry(); }
// After
try { await dataset.upload(client); } catch (error) { if (error instanceof GraphistryHttpError && error.status >= 500) retry(); else throw error; }
```

#### `fetchToken()` rejects with `GraphistryAuthError`

`fetchToken()` rejects with `GraphistryAuthError` for an HTTP error with a JSON body (including 401) and for a 200 response without a token, instead of resolving `undefined`. A non-JSON error body, such as a proxy's HTML 502 page, rejects with `GraphistryResponseError`. Privacy failures keep their public message and keep the HTTP error as `cause`.

```js
import { GraphistryAuthError } from '@graphistry/node-api';

// Before
const token = await client.fetchToken(username, password);
if (!token) throw new Error('login failed');

// After
try {
  await client.fetchToken(username, password);
} catch (error) {
  if (error instanceof GraphistryAuthError) console.error('login failed', error.status);
  else throw error;
}
```

#### Shared subscriptions per frame in `client-api`

Subscriptions to one iframe now share a single protocol subscription, including cloned `GraphistryState` values and React's root `onSelectionUpdate` together with `useSelection`:

* **Selection options merge.** The upstream subscription uses `withColumns` if any subscriber asks for it and the largest `pageSize`; each subscriber still receives its own page slice and only the columns it requested. Adding a subscriber with different options replaces the upstream subscription.
* **Labels replay.** A late `labelUpdates` or `subscribeLabels` subscriber immediately receives the current label snapshot.
* **Play completion does not replay.** `playUpdates` and React `usePlayComplete` only report completions that happen after subscribing, including after a frame reload. Keep your own flag if you need to know about an earlier completion.
* **Detached frames** report an `iframe is detached` error instead of a `TypeError`.

```js
import { selectionUpdates } from '@graphistry/client-api';

// g is the connected GraphistryState. Before: two protocol subscriptions with their own options.
// After: one shared subscription (withColumns on, pageSize 100); each subscriber gets its own shape.
selectionUpdates(g, { pageSize: 10 }).subscribe(showIds);
selectionUpdates(g, { pageSize: 100, withColumns: true }).subscribe(showTable);
```

#### Unchanged

* `@graphistry/client-api` and `@graphistry/client-api-react` still export `Client` and `ClientPKey`. They are credentialed upload classes; keep them on a trusted server.
* webpack 4 still needs to transpile the packages, as with earlier releases.

### Changed

* `client-api` and `client-api-react` declare package `exports`; see the upgrade guide above.
* js-upload-api and node-api export typed request errors and RequestOptions, including timeoutMs and signal.

### Fixed

* Fixed direct Node ESM imports with React 16/17 by removing the JSX runtime subpath import from the React package build.

### Added

* Added the `@graphistry/client-api-react/hooks` package subpath; see the React package guide for usage. Exports-unaware tools resolve it through `hooks/package.json`.
* Aligned client-api TypeScript declarations with supported operator chaining, nested encoding mappings, setting keys, and selection inputs.
* Typed React selection/label update callbacks and options; deprecated the ignored `showPointsOfInterestLabels` prop.
* Added the supported `onError` callback to `subscribeSelections` declarations.

### Infra

* CI compares packed candidates with pinned published baselines (wire protocol, upload HTTP and package surface) and builds webpack 5, webpack 4, Jest 27, Rollup 4 and Next.js App Router consumers.
* Release automation checks the version, dist-tag and CHANGELOG heading before packing, publishes with an explicit dist-tag and skips packages already published with the tested bytes, and verifies dist-tags, provenance and integrity after publishing.

## 5.1.10 - 2026-12-08

### Fixed

* Avoided default-only background writes, deduplicated initial settings per iframe Model, and kept prop updates bound to a reloaded Model.

### Added

* Invalid `encodeAxis` shapes now raise an actionable `TypeError` before a Falcor write.
* Added frozen `REACT_SETTING_NAMES` and `URL_PARAM_NAMES` exports and singular icon prop aliases; deprecated neighborhood setting misspellings now warn.

## 5.1.9 - 2026-12-05

### Changed

* `client-api` now binds each embed to its own iframe and validates message source and origin. Callers can pin the visualization origin with `expectedOrigin`.
* During same-origin navigation, a message queued by the previous document may be attributed to the new document; a follow-up protocol change will add per-load correlation.
* `client-api` and `client-api-react` keep commands, callbacks, and subscriptions attached to the current visualization across iframe reloads, and release resources when components or subscribers are removed.
* `client-api-react` resolves documented defaults with React 19 while retaining support for React 16.8/16.14, 17, 18, and 19. Iframe query values are encoded before navigation.
* Upload clients refresh expired authentication, share concurrent refreshes, handle binary data without modifying the input, and report failed uploads.

### Fixed

* Corrected default size and color encoders, neighborhood setting names, reset behavior, and workbook save completion in `client-api`.
* Fixed selection cache updates and restored selection, label, and play subscriptions after iframe reloads.
* Fixed React prop updates, panel closing, in-flight update handling, and unmount cleanup across supported React versions.
* Fixed CommonJS package version reporting and the minified full-bundle build output.
* Fixed upload URL encoding, stale-setting checks, and error reporting for failed authentication and uploads.

### Security

* Removed logging of sensitive request, credential, token, URL, and upload-payload data from upload clients.
* Removed the unused `crypto-browserify` dependency and updated the wrapper UUID dependency. The datasource still includes UUID 9, which has a moderate advisory.

### Added

* `node-api` exports the `ClientType` union for password and personal-key clients.
* Added protocol, upload, and React lifecycle coverage for the corrected behavior.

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
