# Private client-api browser tests

This workspace is private and is not part of a published package. Build the browser IIFE first,
then install this workspace and run Chromium with access to bind local loopback ports:

```sh
cd projects/client-api && npm run build:js:full
cd ../client-api-e2e && npm ci
npm run test:e2e:browser
```

The tests use two local HTTP origins and a real headless Chromium browser. Set `CHROME_BIN` to a
Chromium executable when it is not available at `/usr/bin/google-chrome`.

## Docs checks

Build the docs as the Storybook workflow does (`docker compose build`, then `tools/storybook.sh`,
`tools/jsdocs.sh`, `tools/node-tsdocs.sh`, `tools/examples.sh`), then:

```sh
node tools/check-docs-airgap-static.mjs   # static resource and absolute-URL scan, .nojekyll
node tools/check-docs-url-guard.mjs       # published Storybook IDs (tools/docs-storybook-ids.json)
cd projects/client-api-e2e
npm run test:docs-airgap                  # every entry loads with no outside request
npm run test:docs-usage                   # every entry used; only the docs and viz origins
npm run test:docs-usage:nightly           # same against the real hub.graphistry.com (network)
```

`test:docs-usage` runs `test/docs-usage.mjs` twice: GitHub Pages layout (docs at
`graphistry.github.io/graphistry-js/`, viz at `hub.graphistry.com` answered by the offline viz stub
in `test/support/viz-stub.mjs` on its own port) and self-hosted layout (`/tenant/static/js-docs/`,
viz on the serving origin). It writes `summary.md`, `docs-usage.json` and `requests.json` (every
request with its initiating frame) under `DOCS_USAGE_EVIDENCE_DIR`. `DOCS_USAGE_ONLY=<ids>` limits a
debugging run to some entries or example files.
