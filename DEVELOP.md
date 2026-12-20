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

1. **Tier 1 — pull request CI**: clean install of the root workspace lockfile and every isolated private lockfile, package lint/build/unit tests on Node 22/26, property tests, packed artifact checks, the packed Node API runtime matrix on Node 22/24/26, a non-blocking Node 20 canary, the React 16.14/17/18 StrictMode/19 matrix, browser stub tests, and CJS/ESM/TypeScript/Vite consumer builds. The offline differential compares the candidate with the baseline (the latest published `@graphistry/client-api`, resolved with `npm view`; `BASELINE_VERSION` pins another published version).
2. **Tier 2 — release candidate**: `release-candidate.yml` builds the four tarballs once, tests the same artifact against the published baseline, runs the React 17/18 StrictMode/19 and CRA live rows in Chromium, and runs the public-Hub browser harness in Chromium, Firefox, and WebKit. In that harness, E1–E7 are explicitly skipped because no React wrapper is mounted; H1–H9 report the packed offline differential result; H10 is live. Browser install or TLS errors FAIL in every environment. Publishing stays behind `npm-release` approval.
3. **Tier 3 — post-merge/nightly**: `nightly-live.yml` runs the low-rate public-hub smoke against master; after an approved publish the release workflow installs the published candidate and checks Node CJS/ESM exports.

Commands and locations:

- `npm --prefix projects/client-api run test:unit` and `npm --prefix projects/client-api run test:unit:property` — unit and fast-check property coverage.
- `projects/compat-tests/run-packed-differential.sh <pack-dir>` — compare packed candidate bundles with the baseline (the latest published version). It resolves the baseline from `npm view @graphistry/client-api version`; set `BASELINE_VERSION` to reproduce another published baseline. `npm --prefix projects/compat-tests run test:differential` runs the extracted-bundle comparison when its five `A5_*` input paths are supplied.
- `npm --prefix projects/compat-tests run test:react-matrix` — packed React compatibility matrix; set `A5_REACT_FIXTURE` for one fixture. `npm --prefix projects/compat-tests run test:packed` runs the packed consumer smoke.
- `npm --prefix projects/client-api-e2e run test:e2e:browser` — two-origin browser security tests.
- `projects/rc-tests/run-live.mjs` — live public-hub rows; `tools/rc-test.sh <ref> https://hub.graphistry.com <candidate-version>` builds, packs and runs the release harness on dgx-spark.

The differential allowlist lives in `projects/compat-tests/intended-diffs.json` and is keyed by baseline. A behavior-changing PR adds a baseline entry with a concise reason and issue link. After a release, the baseline changes and the old expected-diff set becomes empty; add entries only for intentional changes against the new baseline. Do not record temporary environment differences as intended behavior.

Live tests may use only public datasets. They do not upload files, save workbooks, or publish packages. The deterministic stub-browser suite covers attacker origins and sandbox edge cases.

# Publish for public consumption (Maintainer only)

The release-candidate workflow builds the four public packages once, stores the tarballs, checks those exact bytes with the packed differential and consumer suites, and runs the live browser suite. Pull-request validation never publishes. Publishing can run only from a manual `workflow_dispatch` on `master` or `release/*`, with `enable_publish=true`, `NPM_RELEASE_ENABLED=true`, and approval by the protected `npm-release` environment. The publish job downloads and publishes those same tarballs in dependency order; the post-publish smoke installs the published version and checks CJS/ESM exports. For validation, dispatch `release-candidate.yml` with the required candidate version and leave `enable_publish=false`. The baseline defaults to the latest published `@graphistry/client-api`; set `baseline_version` only for a deliberate reproduction.

**Release safeguards**

- **Candidate version.** `tools/resolve-candidate.mjs` uses the typed version for `workflow_dispatch`. For pull requests, `release/X.Y.Z` or `release/X.Y.Z-<prerelease>` (for example `release/6.0.0-rc.1`), optionally followed by `/<anything>`, resolves to that exact SemVer version, so an rc branch exercises dist-tag `next`. A ref whose first segment after `release/` starts like a version (a digit, or `v` and a digit) but is not strictly valid, such as `release/1.4`, `release/v1.4.0` or `release/1.4.0+build`, fails the run instead of silently using the manifest version. Other branches (feature branches, `release/notes`) use the manifest version.
- **Gate.** `tools/release-gate.mjs` validates the version (valid SemVer, not already published on any of the four packages, changelog heading) and derives the npm dist-tag: a prerelease is always `next`, a version below the current `latest` is `backport`, anything else is `latest`. The optional `dist_tag` input only asserts the expected tag. In a validation run (no `enable_publish`) the already-published and changelog-heading findings are warnings.
- **Offline checks.** `tools/release-preflight.mjs` checks the packed tarballs: exactly the four packages, one shared version equal to the typed one, exact internal `@graphistry` pins, and a dist-tag that agrees with the version. It runs after packing and again on the downloaded tarballs right before publishing. Its `--lock` and `--registry-snapshot` options add lockfile and recorded-registry checks (see the script header), and `verify-installed` proves that what npm installed is byte-identical to the tarballs; the packed consumers and the candidate-only installs in CI call these checks.
- **Publish.** The publish step passes the derived tag with `--tag`, re-checks dist-tag order per package, and skips a package only when it is already published with identical bytes under the target dist-tag. A prerelease can therefore never become `latest`, and any lookup that cannot be read stops the job.
- **Partial publish.** Use GitHub's "Re-run failed jobs" on the same run, not "Re-run all jobs" and not a new dispatch of the same version. Re-running only the failed publish job reuses the uploaded tarballs; it stops (fix by hand with `npm dist-tag`, then re-run) if identical bytes sit under a missing or wrong target tag, if a prerelease is on `latest`, or if a package was published with different bytes. A full re-run or a new dispatch repeats the release gate in publish mode, which refuses because the version is already published on at least one package; that collision is expected and is not a safeguard failure.

Before enabling publishing, set up its protections in this order:

1. Create the GitHub Environment `npm-release`, require authorized reviewers, and restrict deployment branches to `master` and `release/*`.
2. Configure npm OIDC Trusted Publishing on npmjs.com for each of the four public packages (`@graphistry/js-upload-api`, `@graphistry/client-api`, `@graphistry/client-api-react`, `@graphistry/node-api`): owner `graphistry`, repository `graphistry-js`, workflow `release-candidate.yml`, environment `npm-release`. No static `NPM_TOKEN` secret is needed.
3. After verifying the environment rules and npm Trusted Publishers, set repository variable `NPM_RELEASE_ENABLED` to the exact string `true`.

Dispatch defaults `enable_publish` to false; keep it false for validation runs. Publishing also requires `workflow_dispatch` from `master` or `release/*`; pull-request, push, and schedule runs cannot publish. The job performs a runtime event/ref guard and records the source commit and package tarball SHA-256 values before publishing. GitHub environment approval remains required.

See [the release-candidate harness](projects/rc-tests/README.md) for setup details and local DGX instructions. For an emergency fallback only, a maintainer may use a clean release checkout and publish the already built, signed-off package tarballs individually with `npm publish <tarball> --access public`; pass an explicit `--tag` (`next` for a prerelease, never rely on the default), run `node tools/release-preflight.mjs` on the tarballs first, record the candidate and package checksums and run the post-publish smoke. Do not version or rebuild packages in the fallback path.

After merge, the `nightly-live.yml` workflow can be started manually with `gh workflow run nightly-live.yml`.
