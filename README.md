# Graphistry JavaScript clients

Graphistry's JavaScript packages cover browser embeds, React dashboards, Node.js uploads, and server-side Cypher queries against uploaded datasets. Package docs describe APIs introduced in each release without assuming which release is installed.

Graphistry connects JavaScript apps with a broader graph intelligence ecosystem: [PyGraphistry](https://github.com/graphistry/pygraphistry) supports Python notebooks and dataframes, [Graph-App-Kit](https://github.com/graphistry/graph-app-kit) supports Streamlit dashboards, and the [Graphistry community Slack](https://join.slack.com/t/graphistry-community/shared_invite/zt-53ik36w2-fpP0Ibjbk7IJuVFIRSnr6g) is available for discussion.

## Pick a package

| Use case | Package | Canonical docs |
|---|---|---|
| Control a Graphistry visualization embedded in a browser iframe | [`@graphistry/client-api`](projects/client-api/README.md) | [Vanilla JS Storybook](https://graphistry.github.io/graphistry-js/?path=/story/graphistry-vanilla-js) |
| Embed a visualization in React; optionally use hooks from `/hooks` | [`@graphistry/client-api-react`](projects/client-api-react/README.md) | [Storybook](https://graphistry.github.io/graphistry-js/) |
| Upload files and datasets from a trusted Node.js service | [`@graphistry/node-api`](projects/node-api/README.md) | [Node API reference](https://graphistry.github.io/graphistry-js/node-tsdocs/) |
| Query uploaded datasets with Cypher from a trusted Node.js service | [`@graphistry/node-api`](projects/node-api/README.md) | [Server-side Cypher guide](projects/js-upload-api/README.md#server-side-cypher-queries) |

Install the package for the runtime you use; aligned packages work together. Upgrading from an earlier major release? Read the [upgrade guide](CHANGELOG.md#breaking-changes-60) first. The React `/hooks` export was added in the release listed in [CHANGELOG.md](CHANGELOG.md); the Node client also exposes server-side Cypher queries as documented in its package guide. Package exports provide ESM/CommonJS declarations for supported Node and TypeScript resolvers.

## Browser embed

See the [copyable iframe example](projects/client-api/README.md#embed-and-interact).

## Security

Keep Graphistry credentials on a trusted server. Never place usernames/passwords, personal keys, API tokens, or other Graphistry credentials in browser code or bundles. The `Client` and `ClientPKey` upload classes are server-side APIs; browser applications should embed authorized visualizations and use only documented browser interactions. See [Secure architecture](docs/SECURE_ARCHITECTURE.md) for the current trust boundary and planned work.

## Deprecated APIs

Use `encodeAxis` with an array of axis rows or `{ rows: [...] }`; legacy `{ x, y, z }` remains temporarily supported with a warning. Use the correctly spelled `neighborhoodHighlight` and `neighborhoodHighlightHops` settings and props; historical misspellings remain supported with warnings. The React `apiKey` prop is deprecated. See the package guides for details.

## Runtime support

The Node package is tested on Node.js 22, 24, and 26. Node.js 20 is a non-blocking best-effort canary. See the Node package guide and CI for the active compatibility matrix.

For Node.js ESM applications, use the package's ESM exports. When your application ships source maps, `node --enable-source-maps app.mjs` maps stack traces back to source locations.

## Development

See [architecture and sharing](docs/ARCHITECTURE.md) for upload/download separation, file reuse, privacy, and self-hosted deployments. See [DEVELOP.md](DEVELOP.md) for repository setup and checks. The packages are npm workspaces; local builds and tests are for contributors, not required to consume published packages.
