# Graphistry JS agent benchmark

This directory defines a repeatable, source-isolated benchmark for the #220 agent developer experience and public developer docs. It has two tasks: a vanilla TypeScript embed and a React/Vite dashboard with a selection table. The harness packs the four candidate npm workspaces, installs only those tarballs plus pinned app tooling, stages the canonical docs, and provides a `TASK.md` to the coding agent. The agent receives one task directory; it must not see the source repository.

## Pinned environment and inputs

Run preparation and verification in a pinned Node 22 Docker image; run Chromium from `graphistry/browser-test-playwright:w1-4761`, digest `sha256:7835289a39c7e5f5071628be0f07be430f157f265cc7d658e931e8ae99e424a2`. The browser image contains Chromium/SwiftShader but no Node or npm. Mount the browser image's `/ms-playwright` directory into a named Docker volume, then mount that volume into the Node runner and set `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/ms-playwright/chromium-1255/chrome-linux-arm64/chrome`. This lets the pinned Playwright package launch the pinned browser directly. `benchmark-metadata.json` records actual Node/npm versions and both image digests. If either runtime image changes, record the new digest and treat the result as a new benchmark environment. The package build is rooted at candidate commit SHA recorded in metadata; the four tarballs are SHA256-summed. Each consumer directory retains its `package-lock.json`, lock hash, task prompt, copied package docs, and secure architecture guide.

A standard run uses the candidate checkout at the exact commit under test and a fresh output directory outside that checkout. Example from a Node container with the checkout mounted at /work and evidence at /tmp/graphistry-agent-run-001:

```sh
cd /work
export BENCHMARK_NODE_IMAGE_DIGEST=sha256:3a319ce3282091a28f5b19946999334d01698ed92c95f4e5a56b6c2d800d5139
# Paste the exact candidate SHA resolved on the host before starting the container.
export BENCHMARK_CANDIDATE_COMMIT='candidate-git-sha'
export BENCHMARK_BROWSER_IMAGE_DIGEST=sha256:7835289a39c7e5f5071628be0f07be430f157f265cc7d658e931e8ae99e424a2
./tools/agent-benchmark/benchmark.sh prepare /work /tmp/graphistry-agent-run-001
```

Run the command from `/work`, the repository root, inside the pinned Node container with the checkout mounted at `/work`. `prepare` rejects output directories inside the candidate checkout. Populate a named volume from the pinned browser image, then mount it at `/ms-playwright` in the Node container; the verifier launches that Chromium executable directly. The `prepare` mode installs the repository lockfile, builds the four packages, packs them, creates two independent empty consumer directories, installs the tarballs plus app development dependencies, and stages only docs/task inputs. If ports 4173/4174 may already be in use, set `BENCHMARK_VANILLA_PORT` and `BENCHMARK_REACT_PORT` to unused ports for verification. Keep each agent restricted to a single consumer directory. Record the model/agent name, exact prompt, start/end timestamps, task directory, generated files, and logs outside the source repo.

After the agent finishes, do not alter its output except to return the two task folders to the harness. Run:

```sh
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/ms-playwright/chromium-1255/chrome-linux-arm64/chrome ./tools/agent-benchmark/benchmark.sh verify /tmp/graphistry-agent-run-001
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
