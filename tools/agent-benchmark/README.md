# Graphistry JS agent benchmark

This directory defines a repeatable, source-isolated benchmark for the #220 agent developer experience and public developer docs. It has two tasks: a vanilla TypeScript embed and a React/Vite dashboard with a selection table. The harness packs the four candidate npm workspaces, installs only those tarballs plus pinned app tooling, stages the canonical docs, and provides a `TASK.md` to the coding agent. The agent receives one task directory; it must not see the source repository.

## Pinned environment and inputs

Run both modes inside the pinned container `graphistry/browser-test-playwright:w1-4761`, digest `sha256:7835289a39c7e5f5071628be0f07be430f157f265cc7d658e931e8ae99e424a2`. The container supplies Node, npm, Playwright, Chromium, and SwiftShader; `benchmark-metadata.json` records actual Node/npm versions. Set both image digest variables to the exact runtime image digest. If the runtime image changes, record the new digest and treat the result as a new benchmark environment. The package build is rooted at candidate commit SHA recorded in metadata; the four tarballs are SHA256-summed. Each consumer directory retains its `package-lock.json`, lock hash, task prompt, copied package docs, and secure architecture guide.

A standard run uses the candidate checkout at the exact commit under test and a fresh output directory:

```sh
export BENCHMARK_NODE_IMAGE_DIGEST=sha256:7835289a39c7e5f5071628be0f07be430f157f265cc7d658e931e8ae99e424a2
export BENCHMARK_BROWSER_IMAGE_DIGEST=sha256:7835289a39c7e5f5071628be0f07be430f157f265cc7d658e931e8ae99e424a2
./tools/agent-benchmark/benchmark.sh prepare "$PWD" /tmp/graphistry-agent-run-001
```

Run the command inside the pinned container with the candidate checkout and `/work/run-001` mounted. The `prepare` mode installs the repository lockfile, builds the four packages, packs them, creates two independent empty consumer directories, installs the tarballs plus app development dependencies, and stages only docs/task inputs. Keep each agent restricted to a single consumer directory. Record the model/agent name, exact prompt, start/end timestamps, task directory, generated files, and logs outside the source repo.

After the agent finishes, do not alter its output except to return the two task folders to the harness. Run:

```sh
./tools/agent-benchmark/benchmark.sh verify /tmp/graphistry-agent-run-001
```

`verify` runs `npm ci`, TypeScript check, and production Vite build in each app with a synthetic credential sentinel in the environment. It scans every shipped JS file and source map for the sentinel, serves the production build, and uses Playwright to check a visible Hub `Miserables` iframe canvas and the expected `77` node / `254` edge sentinels. The React task also requires a visible `data-testid="selection-table"`. Screenshots, browser results (including page errors and failed requests), per-task build logs, and server logs are preserved in the output directory. Any listed pass criterion failure is a benchmark failure; retain external Hub page errors in the result for attribution rather than silently treating them as app errors. Do not manually patch an agent's app and report it as a pass.

For every run, retain `benchmark-metadata.json`, app lockfiles and hashes, tarball hashes, image digests, logs, screenshots, generated source, exact task prompt, and the agent/model identifier. Run only in a network-enabled sandbox that permits Hub access; never supply a real Graphistry credential. The synthetic sentinel is the only credential-like value used for the bundle leak check.

## Pass criteria

- Both app TypeScript checks and production builds succeed from installed tarballs.
- Both production builds render Hub's `Miserables` graph in headless Chromium: a visible canvas plus exactly 77 nodes and 254 edges.
- The React dashboard's selection table is visible.
- No synthetic sentinel appears in shipped JavaScript or source maps.
- Network failures, page errors, and screenshots are recorded; page errors fail the run except the documented Hub viz renderer error signature: the Hub viz chunk URL with reverseIndexIncomingEdges and renderSlowEffects in the stack and the known undefined.length message; this is recorded separately.

The benchmark evaluates whether public docs are sufficient for a clean consumer app; it does not evaluate server-auth/session design or run an authenticated upload.
