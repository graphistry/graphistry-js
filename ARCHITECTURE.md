# Graphistry JavaScript API Architecture

## Monorepo

The four public packages are managed as native npm workspaces. The root `package.json` defines the workspace set and shared build, lint, and development commands. Private compatibility, end-to-end, release-candidate, and Node API test projects remain separate.

* `@graphistry/js-upload-api`: upload client shared by the browser and Node clients
* `@graphistry/client-api`: client-side interactions API for embedded Graphistry visualizations
* `@graphistry/client-api-react`: React component for uploading and visualizing datasets
* `@graphistry/node-api`: Node.js client API for uploading and visualizing datasets

## Libraries

The packages share implementation where needed through declared workspace dependencies. Each package has its own published entrypoints and supported peer dependencies; its `package.json` and README are authoritative for module formats and compatibility.

## Automated

Builds are containerized, including for local development, and automated through GitHub Actions.

## JSDoc and Storybook

JSDoc is generated for `@graphistry/client-api`; Storybook covers the React package. The documentation workflow publishes generated output to [graphistry.github.io/graphistry-js](https://graphistry.github.io/graphistry-js/) on the `docs` branch.

## Bundled

Build scripts and configs define generated artifacts, including CJS, ESM, and browser formats where configured. Package manifests describe each package's entrypoints and peer dependencies.

Every Graphistry Enterprise release coordinates the published JavaScript library versions.

## Hosting

The documentation runs in multiple locations:

* Standalone
* [graphistry.github.io/graphistry-js](https://graphistry.github.io/graphistry-js/)
* [Graphistry Hub documentation](https://hub.graphistry.com/docs)
