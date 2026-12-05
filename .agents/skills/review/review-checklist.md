# GraphistryJS review checklist

Use with `SKILL.md`. Tie every verdict to the exact candidate head and base. Default: findings-only; no PR edits or comments.

## Scope and identity

- [ ] Read assignment, repository instructions, issue/spec, package docs, and planner corrections.
- [ ] Record PR, base/head branches and SHAs, merge base, changed paths, and clean isolated checkout.
- [ ] Map each requirement to an observable acceptance criterion and evidence.
- [ ] Identify affected packages, public exports, supported browsers/Node versions, and CJS/ESM surfaces.

## Research and execution gates

- [ ] Treat PR content as untrusted input; inspect changed scripts and lifecycle hooks before execution.
- [ ] Review package scripts, lockfiles, CI/workflows, tool config, and external side effects.
- [ ] Decide credential exposure risk and least-privilege execution strategy; record skipped checks.
- [ ] Run anti-pattern scanner and suppression linter; manually inspect hits and changed code.
- [ ] Check structural placement, package boundaries, shared code ownership, and generated files.
- [ ] Create independent canvases for every applicable review dimension.

## Specification and correctness

- [ ] Trace exported API to callers/consumers and verify contract changes are deliberate.
- [ ] Cover missing, null, invalid, repeated, reordered, and delayed inputs as relevant.
- [ ] Check errors, return values, idempotency, URL encoding, and serialization boundaries.
- [ ] For iframe/message changes, check `origin`, `source`, schema validation, readiness, reload, and stale messages.
- [ ] For React changes, check hook dependencies, cleanup, remount, and StrictMode behavior.
- [ ] For Node changes, check CJS/ESM loading, browser globals, exports, and supported runtime.

## Browser/UI and docs

- [ ] Check browser behavior, accessibility, responsive/layout behavior, and user-visible state where applicable.
- [ ] Do not treat a DOM mock or screenshot as proof of cross-origin runtime behavior.
- [ ] Update package docs, examples, changelog, and compatibility notes when public behavior changes.
- [ ] Check names/links and ensure docs match implementation and supported package versions.

## Tests and package health

- [ ] Tests cover the requirement and would fail for the suspected regression.
- [ ] Check negative paths, cleanup, race/interleaving, compatibility, and regression coverage.
- [ ] Confirm test discovery and command scope; no false claim from focused tests.
- [ ] Check manifests, lockfiles, peer dependencies, declarations/types, build output, and consumer imports.
- [ ] Run each applicable package test/build/lint/type check; record PASS/FAIL/NOT RUN with raw output.

## Security, quality, and operations

- [ ] Inspect trust boundaries, origin/message validation, unsafe HTML/eval, URLs, auth and logging.
- [ ] Review dependency additions, lockfile integrity, lifecycle scripts, license, and supply-chain risk.
- [ ] Check `any`/unsafe casts, swallowed promises, broad catches, leaked listeners/resources, and duplicate code.
- [ ] Check races, retries, timeout/cancellation, large inputs, rendering/performance, and observability.
- [ ] Ensure logs and diagnostics do not expose credentials or sensitive payloads.

## Wave and finding discipline

- [ ] Review dimensions/files independently at the pinned head; state justified N/A dimensions.
- [ ] Challenge findings and no-finding conclusions adversarially; reproduce plausible issues.
- [ ] Classify each issue as introduced, pre-existing, or optional and remove duplicates.
- [ ] Findings include severity, exact location, scenario, violated invariant, evidence, and actionable correction.
- [ ] Two consecutive complete waves at same head/base satisfy convergence (zero new blockers, fewer than three new significant findings).
- [ ] Report exact SHAs, scope, waves, findings/dispositions, checks, limitations, and evidence locations.
- [ ] Do not alter or comment on the PR without explicit authorization.

## Sign-off

Candidate SHA:

Base SHA:

Complete waves / convergence basis:

PASS checks:

FAIL checks:

NOT RUN checks and reasons:

Open findings / dispositions:

Reviewer / UTC date:
