# Release candidate harness

The harness compares with the baseline: the latest published `@graphistry/client-api`, resolved with `npm view` when the run starts, unless a published version is pinned with the `baseline_version` dispatch input (or `BASELINE_VERSION` for local runs). It builds the four public packages, runs their normal prepack/build lifecycle, and saves the resulting `.tgz` files as the release artifact. Tier 1, Tier 2, the nightly smoke, and `tools/rc-test.sh` consume the same tarball layout. The publish job downloads that artifact and publishes those files without rebuilding. Pull-request validation never publishes; publication is gated to an explicitly enabled manual dispatch from `master` or `release/*`.

## One-time GitHub setup before publishing

1. Create a GitHub Environment named `npm-release`, enable required reviewers, and restrict deployment branches to `master` and `release/*`.
2. Configure npm OIDC Trusted Publishing on npmjs.com for each of the four `@graphistry/*` packages (`@graphistry/js-upload-api`, `@graphistry/client-api`, `@graphistry/client-api-react`, `@graphistry/node-api`): owner `graphistry`, repository `graphistry-js`, workflow `release-candidate.yml`, environment `npm-release`. No static `NPM_TOKEN` secret is needed.
3. Only after verifying the environment rules and npm Trusted Publishers, set the repository variable `NPM_RELEASE_ENABLED` to the exact string `true`.

The workflow resolves the candidate from its required dispatch input or release branch and resolves the baseline from `npm view` unless overridden. It prints both versions in job logs and reports. The workflow references the Environment and uses GitHub OIDC (`id-token: write` on Node 24 / npm >= 11.5.1) rather than a static token. With `NPM_RELEASE_ENABLED` unset or any other value, the `publish` job is skipped and the environment is not entered. Workflow dispatch also defaults `enable_publish` to false; set it true only for an intentionally approved release. Publishing is limited to `workflow_dispatch` on `master` or `release/*`, with `enable_publish=true`; pull-request, push and schedule events cannot publish. The publish job first verifies the event/ref and logs the source commit SHA, then downloads the tested tarballs and prints each tarball SHA-256. When enabled, GitHub pauses the publish job for its environment approval. The publish job downloads `rc-packages-<candidate-version>` and first runs `tools/release-preflight.mjs` on the downloaded tarballs, then calls `npm publish <tarball> --access public --provenance --registry https://registry.npmjs.org --tag <derived-dist-tag>` in dependency order (a prerelease is always `next`; see the [Release safeguards](../../DEVELOP.md#publish-for-public-consumption-maintainer-only) list in DEVELOP.md for the dist-tag rules, release-ref formats and how to recover from a partial publish). The post-publish smoke then installs the selected candidate version from npm and checks the Node CJS/ESM exports.

No workflow-dispatch proof of Tier 2 should enable `NPM_RELEASE_ENABLED`; publishing is not part of release-candidate validation.

## Local DGX run

On `dgx-spark`, run:

```sh
tools/rc-test.sh <branch-or-ref> https://hub.graphistry.com <candidate-version>
```

It makes a disposable clone, runs on the pinned Node 22 arm64 image, versions manifests to the requested candidate without a Git tag, builds and packs once, runs the packed-consumer and published-baseline differential checks, then runs the live React/CRA rows and live smoke with Chromium, Firefox and WebKit. It uses only the public Miserables and Twitter datasets, does not log in, upload, call `saveWorkbook`, or publish. Evidence is written under `/tmp/graphistry-rc-evidence-*` unless `A5_EVIDENCE_DIR` is supplied. Set `A5_KEEP_WORK=1` only when debugging a failed scratch run.

Live rows that need credentials, a writable public workbook, a stable public selection target, or an older server are reported as SKIP with the reason. The stub-server CI remains the deterministic coverage for attacker-origin and sandbox edge cases.
