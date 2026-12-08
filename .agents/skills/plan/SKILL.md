---
name: plan
description: OPT-IN file-based planning for multi-session tasks. Only use when user explicitly requests it or work spans multiple sessions. For single-session work, prefer your platform's native planning features.
disable-model-invocation: true
---

# File-Based Plan Template

## Default: Native planning

**For single-session work, prefer native planning; file-based plans add overhead.**

## Opt-in use

Only use this file-based plan template when:
- **User explicitly requests it** ("use the plan template", "create a plan file")
- **Work spans multiple sessions** and must survive context resets
- **Handoff to another AI/human** who needs full written context
- **Complex multi-PR coordination** requiring persistent state

## Setup

1. Copy this template to `plans/[task_name]/plan.md`
2. Replace all `[placeholders]` with actual values
3. Fill out Context sections completely
4. Start with Step 1 marked as IN_PROGRESS

## Anti-Drift Protocol

The plan MUST be self-describing: it and preserved evidence links are the single source of truth,
with all context a new reader needs to resume safely without chat or memory. Use only verified
recorded facts, never assumptions. Keep one compact state: scope, constraints, evidence, pins,
handles, next action. An action is a substantive step or bounded batch, not each tool call.

1. Reload the full plan at action start and after interruption, compaction, steering,
   or conflicting state; follow evidence links needed for the current IN_PROGRESS step.
2. Reconcile workers/saved results before replacements; hidden replies/timeouts do not prove loss.
   Record verified recoveries/adaptations before work. Locate the sole IN_PROGRESS step;
   execute only its authorized recorded Action. Never jump ahead or offroad.
3. Save durable pre-action intent: action, component, expected proof; checkpoint risky boundaries.
4. Immediately record results/failures in the step and update/read back state before the next action
   or handoff. Batch bookkeeping through approved wrappers without separate interpreter launches.

Verify new handoffs/receipts at import; reserve full digest audits for wave boundaries, sign-off,
or suspected corruption. Link history rather than copying it.
At step close, scan future TODOs; put needed outputs in every consuming step as
`**from_step <id>**: <fact/pointer> (<how to re-verify>)`; at step start recheck/update stale lines
in place.
If unsure, stop, reload, and resume from the last completed step.
Generally shrink or keep Markdown length. Map each edited/deleted obligation to explicit equivalent
meaning or an authorized change; test counterexamples for scope, conditions, timing, and strength.

### Claude subagent artifact names

Claude Code can reject Markdown files written by a subagent when their basenames begin with
`report`, `summary`, `findings`, or `analysis` (case-insensitive). Give delegated artifacts a
descriptive prefix such as `worker-`, and update the task prompt and every reader together.

- Include the naming rule and intended artifact path in every delegation prompt, including nested
  delegations.
- If the writer rejects a path, it returns the content and intended path. Do not retry under a
  different name or route around the rejection with another write method.
- The receiver writes returned content verbatim only inside the artifact directory it owns. It
  reports any path outside that directory instead of writing there.
- The writer verifies that each expected artifact exists and is nonempty before it is used or
  reported. A forwarder may pass the content upward while marking the artifact pending; the
  responsible writer completes the write or reruns the task.

### Outcome ownership

Plan the agreed user outcome across the lifecycle that applies; do not reduce it to the work already
implemented. Close small, direct gaps in the same theme at shared boundaries. A required deferral
needs the user's recorded decision, an owner, and a due point beside the step. Existing user
decisions remain valid, but issue status or a documented failure is not a decision. Create a follow-up
issue or PR only when authorized. Acceptance evidence must prove the required outcome, not merely
record an unsuccessful attempt.

## Template

```markdown
# [Task Name] Plan
**THIS PLAN FILE**: `plans/[task_name]/plan.md`
**Created**: [DATE TIME TIMEZONE]
**Current Branch**: [from `git branch --show-current`]
**PRs**: [PR number + title + plan role]
**PR Target Branch**: [where this will merge]
**Base branch**: [FILL ME IN, TYPICALLY PR TARGET BRANCH]

## Context (READ-ONLY)

### Plan Overview
**Raw Prompt**: [What the user said, verbatim]
**Goal**: [What we're trying to achieve]
**Description**: [Brief description of the task]
**User outcome**: [Observable result and applicable lifecycle steps]
**Success Criteria**: [Evidence that verifies the user outcome]
**Required-outcome deferrals**: [none, or user decision, owner, and due point]
**Key Constraints**: [Important limitations or requirements]

### Technical Context
**Initial State**:
- Working Directory: [pwd output]
- Current Branch: `[branch-name]` (forked from `[parent]` at `[SHA]`)
- Target Branch: `[where this merges to]`

### Strategy
**Approach**: [High-level plan]
**Key Decisions**:
- [Decision 1]: [Reasoning]
- [Decision 2]: [Reasoning]

## Quick Reference
```bash
# Reload the owned plan
cat plans/[task_name]/plan.md

# Install and run the GraphistryJS workspace checks from the repository root
npm ci
npm run lint
npm run build

# Run package tests only when the package defines the selected script
npm test --workspace=@graphistry/js-upload-api
npm run test:unit --workspace=@graphistry/client-api
npm run test:unit --workspace=@graphistry/client-api-react

# Run repository-specific checks when the change needs them
tools/check-version-agnostic.sh
npm run docs:test --workspace=@graphistry/node-api

gh pr checks [PR] --watch
```

Inspect the root and package scripts before selecting a command; a workspace package may not define
every test, lint, build, or documentation script.

## Status Legend
- TODO: Not started
- IN_PROGRESS: Currently working on this
- DONE: Completed successfully
- FAILED: Failed, needs retry
- SKIPPED: Not needed
- BLOCKED: Can't proceed

## LIVE PLAN

### Current state
**Authoritative evidence**: [coverage/receipts and latest full integrity audit]
**Pins**: [reviewed source and instruction revisions]
**Pending handles/results**: [actual workers, saved handoffs, or none]
**Next action**: [bounded step and expected proof]
**History**: [links to preserved prior steps and failures]

### Steps

#### Step 1: [Description]
**Status**: IN_PROGRESS
**Action**: [What to do]
**Success Criteria**: [How to verify]
**Result**:
```
[Fill in with commands, output, decisions, errors]
```

#### Step 2: [Description]
**Status**: TODO
**Action**: [What to do]
**Success Criteria**: [How to verify]
```

## Step Compaction

**Every ~30 completed steps, compact the plan:**
1. Create history file: `plans/[task_name]/history/steps<start>-to-<end>.md`
2. Replace archived steps with summary in plan
3. Continue with next step number
