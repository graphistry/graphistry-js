# Private React and packed-consumer checks

Each React fixture has its own lockfile and pins one React/ReactDOM version. Every fixture
installs all four candidate package tarballs, then checks defaults, prop updates, and listener
release on unmount. React 18 and 19 run in StrictMode.

The behavioral runner runs twice per fixture: `react-fixture-runner.cjs` takes `Graphistry` from
`require` of the package root (the CJS build) and `react-fixture-runner-esm.mjs` from `import`
(the ESM build, asserted to be `dist/index.mjs`). Their stdout and stderr must be byte-identical.
The log includes a digest of the full iframe wire trace (operation ids renumbered, timestamps
masked, `Math.random` seeded), so every message the component sends is compared.

On React 18 and 19, `published-react-lifecycle.test.mjs` runs the hooks and the real `Graphistry`
lifecycle against the installed package with `react-dom/client` and `act` in jsdom: hook state before
and after connection, dataset replacement, unmount release, initialization errors, shared selection
subscriptions, and late play subscribers. Each scenario runs with StrictMode around the hook
consumers and again around the whole provider. It does not use `react-test-renderer`, which React 19
deprecates and which there always creates a concurrent root.

```sh
tools/pack-public-packages.sh /tmp/a5-packages
cd projects/compat-tests
for fixture in react16-14 react17 react18-strict react19; do
  (cd fixtures/$fixture && npm ci)
done
A5_PACK_DIR=/tmp/a5-packages npm run test:react-matrix
# A single CI matrix cell:
A5_PACK_DIR=/tmp/a5-packages A5_REACT_FIXTURE=react19 npm run test:react-fixture
```

The packed-consumer smoke expects built `client-api`, `client-api-react`, `js-upload-api`, and
`node-api` packages. It runs `npm pack`, installs those tarballs into clean temporary CJS and ESM
consumers, then checks runtime imports, TypeScript declarations, `module`, and `jsnext:main`:
the CJS and ESM entrypoints also execute with `process.cwd()` set to `os.tmpdir()` and assert that
the node-api client reports the version from its installed package.

The packed consumer smoke builds a fresh Vite app and runs the React 16.14/17/18 StrictMode/19 fixtures.


```sh
npm run test:packed
```

## Framework consumers

`build-framework-fixtures.mjs` (CI job `framework-consumers`) copies each fixture under `fixtures/`
to a temporary directory, installs its pinned toolchain with `npm ci`, adds the candidate tarballs,
builds, and runs the fixture's own `npm test` on the output:

| Fixture | Toolchain | Check |
|---|---|---|
| `webpack5` | webpack 5 | bundle loads in Node and server-renders `<Graphistry>` and the `/hooks` provider |
| `webpack4` | webpack 4.47 + Babel | same; webpack 4 cannot parse the published syntax (nor could it for the published 5.x packages), so the fixture transpiles `@graphistry/*` |
| `jest27` | Jest 27 | resolves the CJS `main`; mounts `<Graphistry>` and the hooks provider in Jest's jsdom environment |
| `rollup4` | Rollup 4 + node-resolve/commonjs | ESM-only bundle loads and server-renders both entry points |
| `next-app-router` | Next.js 15 App Router, React 19 | `next build` prerenders a server component that renders a `'use client'` wrapper around `<Graphistry>` and `GraphistryProvider` |

webpack 4 and Jest 27 ignore package `exports`; they resolve `@graphistry/client-api-react/hooks`
through the package's `hooks/package.json` stub (`main` is the CommonJS hooks build, `module` the
`.js` ESM build that webpack 4 can read).

```sh
A5_PACK_DIR=/tmp/a5-packages npm run test:framework-consumers
# Some fixtures only:
A5_PACK_DIR=/tmp/a5-packages A5_FRAMEWORK_FIXTURE=webpack5,next-app-router npm run test:framework-consumers
```

## Offline baseline differential

`npm run test:differential` compares extracted bundles from a published baseline with candidate build outputs. It
requires `A5_LEGACY_API`, `A5_CANDIDATE_API`, `A5_LEGACY_REACT`, `A5_CANDIDATE_REACT`, and
`A5_REACT_NODE_MODULES` paths. CI and `tools/rc-test.sh` supply these paths from unpacked tarballs
and built artifacts; `run-packed-differential.sh` runs it for every pinned baseline in `baselineRuns` of
`intended-diffs.json`, together with the upload HTTP and package-surface differentials. The runner checks every client-api `encode*`/`reset*`/`toggle*`,
`updateSetting`, and `updateZoom` export, every React binding and panel transition, and a graphURL
matrix. It fails on unapproved differences; expected behavior changes are pinned to #208 fixes in
the report.

The package-surface differential installs its probe consumers from lockfiles in `surface-consumers/`:
one directory per `baselineRuns` key (the four published packages plus React; their locked integrity
must equal the sha256-pinned baseline tarballs) and `candidate/` (the candidate's third-party
dependencies and peers, over which the candidate tarballs are unpacked; a declared dependency the
lock does not satisfy fails). When adding a baseline, add its directory and run
`npm install --package-lock-only` there; refresh `candidate/` when package dependencies change.

## Reference apps

`fixtures/vanilla-ts` is a browser-only TypeScript example using `@graphistry/client-api` with an explicit expected iframe origin. `fixtures/vite` is a React 18 + Vite + TypeScript dashboard using the `@graphistry/client-api-react/hooks` subpath. Its selection table uses selectionUpdates, which requires the server flag flag_unsafe_jsapi_export_row; without that flag the table receives no selection rows. When enabled, a selected row can be sent back to the graph; its filter panel applies and resets a sample graph filter. The `consumer-smoke.mjs` CI job installs the just-built package tarballs into fresh copies of both apps, type-checks them, and runs their production Vite builds. Each app also has `npm run dev` and `npm run preview` scripts for local use. The Next.js server-auth example remains deferred until the session design is approved.
