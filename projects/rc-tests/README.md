# Release candidate harness

The harness compares with the baseline (latest published, currently 5&#46;1&#46;8). It builds the four public packages, runs their normal prepack/build lifecycle, and saves the resulting `.tgz` files as the release artifact. Tier 1, Tier 2, the nightly smoke, and `tools/rc-test.sh` consume the same tarball layout. The publish job downloads that artifact and publishes those files without rebuilding.

## One-time GitHub setup before publishing

1. Create a GitHub Environment named `npm-release`.
2. Enable required reviewers for that environment; choose the authorized release reviewers and enable prevention of self-review if required by the repository policy.
3. Add the `NPM_TOKEN` secret to that environment. Use an npm automation token scoped to the four `@graphistry/*` packages.
4. After verifying the environment protection and secret, set the repository variable `NPM_RELEASE_ENABLED` to the exact string `true`.

The workflow resolves the candidate from its required dispatch input or release branch and resolves the baseline from `npm view` unless overridden. It prints both versions in job logs and reports. The workflow references the Environment and secret but never creates either. With `NPM_RELEASE_ENABLED` unset or any other value, the `publish` job is skipped and the environment is not entered. Workflow dispatch also defaults `enable_publish` to false; set it true only for an intentionally approved release. When enabled, GitHub pauses the publish job for its environment approval. The publish job downloads `rc-packages-<candidate-version>` and calls `npm publish <tarball> --access public` in dependency order. The post-publish smoke then installs the selected candidate version from npm and checks the Node CJS/ESM exports.

No workflow-dispatch proof of Tier 2 should enable `NPM_RELEASE_ENABLED`; publishing is not part of release-candidate validation.

## Local DGX run

On `dgx-spark`, run:

```sh
tools/rc-test.sh <branch-or-ref> https://hub.graphistry.com <candidate-version>
```

It makes a disposable clone, runs on the pinned Node 22 arm64 image, versions manifests to the requested candidate without a Git tag, builds and packs once, runs the packed-consumer and published-baseline differential checks, then runs the live React/CRA rows and live smoke with Chromium, Firefox and WebKit. It uses only the public Miserables and Twitter datasets, does not log in, upload, call `saveWorkbook`, or publish. Evidence is written under `/tmp/graphistry-rc-evidence-*` unless `A5_EVIDENCE_DIR` is supplied. Set `A5_KEEP_WORK=1` only when debugging a failed scratch run.

Live rows that need credentials, a writable public workbook, a stable public selection target, or an older server are reported as SKIP with the reason. The stub-server CI remains the deterministic coverage for attacker-origin and sandbox edge cases.
