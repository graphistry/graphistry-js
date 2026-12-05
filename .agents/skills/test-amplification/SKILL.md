---
name: test-amplification
description: Expand GraphistryJS tests through user workflows, risk discovery, causal analysis, and measurable rounds.
---

# Test Amplification

Use when a feature or defect needs broader behavioral coverage. Inspect actual entrypoints, package scripts, current tests, and side effects before designing a harness. Keep work within the assigned package and authorization; a test task does not authorize unrelated production changes.

## Goals

- Exercise real user-facing workflows and boundary conditions, not just implementation details.
- Trace failures to a behavioral invariant and cover both expected and rejected behavior.
- Add tests to the package's existing framework and report exact coverage and limitations.

## Required inputs

Record the source revision, changed packages, issue/spec/user workflows, supported runtimes and module formats, relevant public contracts, test/build/lint commands, and explicit exclusions. When information is unavailable, record the uncertainty and continue independent inspection.

## Multi-round artifacts

For each round, create a plan checkpoint and round-scoped artifacts in the task's evidence directory. Suggested files: `round-001-workflows.md`, `round-001-discovery.md`, `round-001-tests.md`, `round-001-scorecard.md`; keep a cumulative acceptance ledger and final report. Use monotonic round numbers. Do not overwrite raw outputs; label retries and superseded evidence.

## Workflow

1. **Explore user workflows.** Follow public package entrypoints and examples. For browser packages inspect iframe creation, origin and URL handling, ready/init/message flow, reload, error, and cleanup. For React packages inspect mount/update/unmount and StrictMode. For Node packages inspect CJS/ESM consumers, server-side behavior, and externalized dependencies. Select relevant workflows from evidence; do not force irrelevant domains.
2. **Inventory the feature surface.** Map inputs, outputs, state, async boundaries, event emitters, resources, errors, public APIs, module formats, and compatibility constraints to source and tests.
3. **Build a discovery matrix.** Vary one dimension at a time (valid/invalid/missing input, order/interleaving, repeated event, cancellation/retry, lifecycle, runtime/module format, browser/security origin). Include negative expectations and resource cleanup. Cite each row to code, specification, or observed behavior.
4. **Use five whys for each bug class.** Explain the trigger, failed assumption, missing invariant, why existing checks missed it, and the smallest test seam that would have caught it.
5. **Derive a reusable taxonomy.** Examples: ordering/idempotency, stale async result, listener leak, incorrect URL/encoding, bad error classification, partial initialization, duplicate refresh, cross-origin rejection, CJS/ESM mismatch, React effect replay, public type/runtime mismatch. Use only taxonomies supported by this change.
6. **Plan concrete tests.** Name package, test file, setup, input sequence, expected result, failure mode, and command. Prefer public observable behavior; use focused white-box assertions only when no stable public seam exists.
7. **Implement tests and minimal fixes only when authorized.** Preserve package conventions and deterministic fixtures. Add both positive and negative cases. Avoid timing sleeps where a controllable promise, fake timer, or event handshake is available.
8. **DRY pass.** Share setup and assertions where they clarify a stable concept. Keep tests readable and avoid over-general helpers that hide the scenario.
9. **Validate in repository order.** Run focused test first, then applicable package tests, lint/type check/build, and broader root checks when required. Record each as PASS/FAIL/NOT RUN with exact command, cwd, runtime/tool versions, and raw output path. Do not treat an unavailable test runner as a pass.
10. **Score and decide.** Measure workflow coverage, negative coverage, invariant coverage, reproducibility, and maintenance cost. List remaining gaps. Continue only when a new test round can reasonably add meaningful risk coverage.
11. **Checkpoint.** Update the owned plan with completed work, evidence, remaining scope, and next action. Read all new planner messages before closing.

## Property and state-machine testing

For asynchronous browser/client APIs, consider a model-based state machine with explicit states and commands. Define the model before generating traces. Useful commands may include iframe ready/init/partial-init/reload, API command, unsubscribe, malformed or untrusted message, transient failure, auth rejection/refresh, and duplicate event. Assert invariants after every transition: no command before readiness; no cross-origin acceptance; one active listener/subscription; no stale frame response; bounded retries; no duplicate side effect; cleanup after unsubscribe/unmount. Seed randomized failures and print the seed/command trace for reproduction. Keep a small deterministic regression for every discovered defect.

## Browser and consumer tests

Use the repository's available browser harness or propose one explicitly; do not claim browser coverage from a DOM mock. Browser tests should use a real browser with at least two frames/origins when origin isolation is relevant. Consumer smoke tests should install/build package artifacts and import the supported ESM/CJS/browser entrypoints. React lifecycle tests should isolate supported React versions and verify cleanup under StrictMode when relevant. Report which of these are unavailable.

## Round scorecard

For each round record: workflows selected/exercised; source/test files inspected; tests added/changed; positive and negative cases; packages and commands; pass/fail/not-run counts; new defects by severity and invariant; fixed/confirmed/deferred dispositions; raw evidence; and known blind spots. Separate test discovery from product correctness and CI/provider state.

## Convergence

Stop after two consecutive complete rounds at the same candidate head add zero new material failure modes and no unresolved blocker remains. A partial or targeted run does not count as a complete round. If the same invariant or material architecture issue defeats two repair attempts, pause routine repair and perform a bounded design checkpoint before further changes. Record why no further round is likely to add useful coverage.

## Anti-patterns

- Tests that assert private call sequences without a public contract.
- Mock-only evidence for cross-origin, browser, packaging, or runtime behavior.
- Broad exception matching that accepts unrelated failures.
- Arbitrary sleeps, nondeterministic network dependencies, shared mutable fixture state.
- Calling a focused test run full package or CI verification.
- Editing unrelated production code or claiming a fix based only on a newly passing test.
