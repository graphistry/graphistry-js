# `@graphistry/node-api` Developer Docs


## Main SDLC

Currently setup primarily for local uncontainerized use. Docs & CI already flow uses GHA/containers. 

### Install

`npm ci` from the monorepo root (the package is an npm workspace).

For local use from an isolated `projects/node-api-test` harness, install its private dependencies, then run `npm install --no-save --package-lock=false ../../projects/node-api` from the harness. The workspace root install already links this package to `@graphistry/js-upload-api`.

### Build

* `npm run build` converts `src/*.ts` into node.js-runnable `dist/*.js`
* `npm run watch` does this continuously

### Update

Update the root workspace lockfile with `npm run lock:fix` from the monorepo root.

### Test

* `npm run test` currently just lints and ensures docs build
* CI will do roughly the same, with more building

### Publish

* Include release notes in monorepo-wide changelog
* Publishes from the protected release-candidate workflow
* Docs publish as part of monorepo-wide docs publish during PR landing

## Docs

### Build

* `npm run docs:build` generates `docs/`

### Live watchers

* `npm run docs:watch` live-generates `docs/`
* `npm run docs:start` launches a browser with live updates on `docs/`

### Publish

* Part of monorepo's GHA `storybook.yml` that publishes on PR merge to main