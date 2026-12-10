# Private React and packed-consumer checks

Each React fixture has its own lockfile and pins one React/ReactDOM version. Every fixture
installs all four candidate package tarballs, then checks defaults, prop updates, and listener
release on unmount. React 18 and 19 run in StrictMode.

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

## Offline baseline differential

`npm run test:differential` compares extracted bundles from a published baseline with candidate build outputs. It
requires `A5_LEGACY_API`, `A5_CANDIDATE_API`, `A5_LEGACY_REACT`, `A5_CANDIDATE_REACT`, and
`A5_REACT_NODE_MODULES` paths. CI and `tools/rc-test.sh` supply these paths from unpacked tarballs
and built artifacts; `run-packed-differential.sh` runs it for every pinned baseline in `baselineRuns` of
`intended-diffs.json`, together with the upload HTTP and package-surface differentials. The runner checks every client-api `encode*`/`reset*`/`toggle*`,
`updateSetting`, and `updateZoom` export, every React binding and panel transition, and a graphURL
matrix. It fails on unapproved differences; expected behavior changes are pinned to #208 fixes in
the report.

## Reference apps

`fixtures/vanilla-ts` is a browser-only TypeScript example using `@graphistry/client-api` with an explicit expected iframe origin. `fixtures/vite` is a React 18 + Vite + TypeScript dashboard using the `@graphistry/client-api-react/hooks` subpath. Its selection table uses selectionUpdates, which requires the server flag flag_unsafe_jsapi_export_row; without that flag the table receives no selection rows. When enabled, a selected row can be sent back to the graph; its filter panel applies and resets a sample graph filter. The `consumer-smoke.mjs` CI job installs the just-built package tarballs into fresh copies of both apps, type-checks them, and runs their production Vite builds. Each app also has `npm run dev` and `npm run preview` scripts for local use. The Next.js server-auth example remains deferred until the session design is approved.
