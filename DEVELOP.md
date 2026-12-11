# GraphistryJS Developer Docs

## TL;DR

Docker Compose v2 (`docker compose`; Node.js 22+ and npm 11):

```bash
./dc build
./dc up storybook # http://localhost:6006
```

and

```bash
docker compose run --rm graphistry-js npm run lint
```

# Docs

We use Storybook for React, plugged into github pages

See [Deploy Storybook to GitHub Pages](https://dev.to/kouts/deploy-storybook-to-github-pages-3bij) for a great tutorial:

* Storybook builds get checked into branch `docs` and hosted at [graphistry.github.io/graphistry-js](https://graphistry.github.io/graphistry-js)

* For local development:

```bash
docker compose build
docker compose up storybook
# http://localhost:6006
# All demos work except uploads
```

* To mimic gha building:

```bash
docker compose build
./tools/storybook.sh
./tools/jsdocs.sh
```

=>

```
./docs-build         # storybook
./docs-build/jsdocs  # jsdocs
```

# Local package development

The four published packages are npm workspaces. Install once from the repository root; npm links their declared internal dependencies automatically, so no `npm link` setup is needed.

```bash
npm ci
npm run build
npm run lint
```

For continuous rebuilds across all four packages, run `npm run dev`. To watch one package, run its command from the root, for example:

```bash
npm run dev:js-upload-api
npm run dev:client-api
npm run dev:client-api-react
npm run dev:node-api
```

Private compatibility, e2e, RC, and node-api test projects remain isolated and keep their own lockfiles. To use the local node API from a private test project after installing its isolated dependencies, run `npm install --no-save --package-lock=false ../../projects/node-api` from that test project's directory.

# Docker

## Environment

Enable buildkit for Docker and docker compose plugin, such as in your `.profile`:

```bash
export DOCKER_BUILDKIT=1
export COMPOSE_DOCKER_CLI_BUILD=1
```

For convenience, we setup `./dc` to do `docker compose` commands this for you, such as `./dc build`

## Build

```bash
docker compose build
```

## Run

```bash
docker compose run --rm graphistry-js
```

or

```bash
docker run --rm -it graphistry/graphistry:latest
```

=>

```
root@8f18f077e0b6:/opt/graphistry-js#
```

## Extract binaries

You can build natively to get per-project binaries (see below), or via docker:

`./tools/extract-dist.sh` => `projects/client-api[-react]/dist`

This copies from `graphistry/graphistry-js:latest` into host project folders

You may want to run `docker rm graphistry-js-tmp` if a stale container

## Native

```bash
apt get install jq
npm ci
npm run build
npm run lint
npm run storybook --workspace=@graphistry/client-api-react
# => http://localhost:6006/
```

## Dependencies

We use `package-lock.json` as part of aiding reproducibility

Use Node.js 22 or later and npm 11. CI installs npm 11.6.2 for reproducible builds and lockfile checks.

To regenerate:
- use the root `npm run lock:fix` for public workspace dependency changes
- update an isolated private project's lock from that project's directory
- check in the root lockfile and any intentionally changed private lockfiles


## GitHub Actions security

- Repository Actions settings require maintainer approval for workflows from all external contributors, including fork pull requests.
- CI uses `pull_request` with read-only repository permissions. Never use `pull_request_target`, expose secrets to fork jobs, or grant write permissions unless a job requires them.
- Keep npm publishing behind the protected `npm-release` environment. Pass workflow inputs through environment variables and quote them in shell commands; do not interpolate `${{ inputs.* }}` directly into `run:` scripts.

# Testing

Use Node.js 22, 24 or 26 for supported development and production runtimes. Node.js 20 is end of life; CI keeps it as a non-blocking best-effort canary only. CI pins npm 11.6.2 and has three tiers:

1. **Tier 1 — pull request CI**: clean install of the root workspace lockfile and every isolated private lockfile, package lint/build/unit tests on Node 22/26, property tests, packed artifact checks, the packed Node API runtime matrix on Node 22/24/26, a non-blocking Node 20 canary, the React 16.14/17/18 StrictMode/19 matrix (CJS and ESM behavior logs must match; hooks and lifecycle on the published package for 18 and 19), browser stub tests, CJS/ESM/TypeScript/Vite consumer builds, and the webpack 5, webpack 4.47, Jest 27, Rollup 4, and Next.js App Router consumers (`framework-consumers`). The packed differential compares the candidate with every pinned published baseline listed in `baselineRuns` of `projects/compat-tests/intended-diffs.json`.
2. **Tier 2 — release candidate**: `release-candidate.yml` builds the four tarballs once, tests the same artifact against the published baseline, runs the React 17/18 StrictMode/19 and CRA live rows in Chromium, and runs the public-Hub browser harness in Chromium, Firefox, and WebKit. In that harness, E1–E7 are explicitly skipped because no React wrapper is mounted; H1–H9 report the packed offline differential result; H10 is live. Browser install or TLS errors FAIL in every environment. Publishing stays behind `npm-release` approval.
3. **Tier 3 — post-merge/nightly**: `nightly-live.yml` runs the low-rate public-hub smoke against master; after an approved publish the release workflow verifies dist-tags, provenance and integrity of the published candidate and checks CJS/ESM imports.

Commands and locations:

- `npm --prefix projects/client-api run test:unit` and `npm --prefix projects/client-api run test:unit:property` — unit and fast-check property coverage.
- `projects/compat-tests/run-packed-differential.sh <pack-dir>` — compare packed candidate tarballs with every pinned baseline in `baselineRuns` of `intended-diffs.json` (each baseline tarball must match its recorded sha256). It runs the R2 wire/API/React differential, the R3 upload HTTP differential, and the R4 package-surface differential (every baseline tarball file probed as an import path with and without its extension through `require.resolve` and `import.meta.resolve`; policy in `surface-allowlist.json`). All three are strict: unapproved or missing expected differences fail. `A5_DISCOVER=1` writes reports without failing, for local investigation only. `BASELINE_VERSION` must name a configured baseline; a new baseline needs sha256 pins and a surface policy first. `npm --prefix projects/compat-tests run test:differential` runs the extracted-bundle comparison when its five `A5_*` input paths are supplied.
- `npm --prefix projects/compat-tests run test:react-matrix` — packed React compatibility matrix; set `A5_REACT_FIXTURE` for one fixture. `npm --prefix projects/compat-tests run test:packed` runs the packed consumer smoke; `A5_PACK_DIR=<pack-dir> npm --prefix projects/compat-tests run test:framework-consumers` runs the framework consumer fixtures (`A5_FRAMEWORK_FIXTURE` selects some).
- `npm --prefix projects/client-api-e2e run test:e2e:browser` — two-origin browser security tests.
- `projects/rc-tests/run-live.mjs` — live public-hub rows; `tools/rc-test.sh <ref> https://hub.graphistry.com <candidate-version>` builds, packs and runs the release harness on dgx-spark.

The differential allowlist lives in `projects/compat-tests/intended-diffs.json` and is keyed by baseline (`entries` for R2, `uploadEntries` for R3; wire scenarios are approved separately as `wire.<scenario>.messages` and `wire.<scenario>.values`, and each wire approval pins `candidateSha256`, the digest of the exact candidate trace it approves; re-approve a changed trace by reviewing the report and updating the digest). Package-surface differences are approved per baseline in `surface-allowlist.json`. A behavior-changing PR adds a baseline entry with a concise reason and issue link. After a release, the baseline changes and the old expected-diff set becomes empty; add entries only for intentional changes against the new baseline. Do not record temporary environment differences as intended behavior.

Live tests may use only public datasets. They do not upload files, save workbooks, or publish packages. The deterministic stub-browser suite covers attacker origins and sandbox edge cases.

# Publish for public consumption (Maintainer only)

The release-candidate workflow builds the four public packages once, stores the tarballs, checks those exact bytes with the packed differential and consumer suites, and runs the live browser suite. Pull-request validation never publishes. Publishing can run only from a manual `workflow_dispatch` on `master` or `release/*`, with `enable_publish=true`, `NPM_RELEASE_ENABLED=true`, and approval by the protected `npm-release` environment. Before packing, the release gate (`tools/release-gate.mjs check`) requires a valid, unpublished semver version and a `## <version>` CHANGELOG heading (rename `## Dev` on the release branch; a prerelease may use its release heading) and derives the npm dist-tag: prerelease `next`, lower than the current `latest` `backport`, otherwise `latest`. The publish job downloads and publishes those same tarballs in dependency order with that explicit `--tag`, skipping a package already published with the same integrity; the post-publish smoke checks dist-tags, provenance, `npm audit signatures`, the published integrity against the tested tarballs, and CJS/ESM imports of every package. For validation, dispatch `release-candidate.yml` and leave `enable_publish=false`: the gate then only warns about an already-published version or a missing CHANGELOG heading, so a dispatch on master with `## Dev` works. Publishing runs one at a time and re-checks the dist-tag order right before each `npm publish`. Baselines come from the pinned `baselineRuns` list; set `baseline_version` to another pinned key only for a deliberate reproduction.

Before enabling publishing, set up its protections in this order:

1. Create the GitHub Environment `npm-release`, require authorized reviewers, and restrict deployment branches to `master` and `release/*`.
2. Configure npm OIDC Trusted Publishing on npmjs.com for each of the four public packages (`@graphistry/js-upload-api`, `@graphistry/client-api`, `@graphistry/client-api-react`, `@graphistry/node-api`): owner `graphistry`, repository `graphistry-js`, workflow `release-candidate.yml`, environment `npm-release`. No static `NPM_TOKEN` secret is needed.
3. After verifying the environment rules and npm Trusted Publishers, set repository variable `NPM_RELEASE_ENABLED` to the exact string `true`.

Dispatch defaults `enable_publish` to false; keep it false for validation runs. Publishing also requires `workflow_dispatch` from `master` or `release/*`; pull-request, push, and schedule runs cannot publish. The job performs a runtime event/ref guard and records the source commit and package tarball SHA-256 values before publishing. GitHub environment approval remains required.

See [the release-candidate harness](projects/rc-tests/README.md) for setup details and local DGX instructions. For an emergency fallback only, a maintainer may use a clean release checkout and publish the already built, signed-off package tarballs individually with `npm publish <tarball> --access public`; record the candidate and package checksums and run the post-publish smoke. Do not version or rebuild packages in the fallback path.

After merge, the `nightly-live.yml` workflow can be started manually with `gh workflow run nightly-live.yml`.
