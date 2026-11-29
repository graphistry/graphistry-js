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

Claude Code subagent Write can reject Markdown basenames beginning with `report`, `summary`,
`findings`, or `analysis`, case-insensitively
([Claude Code #44657](https://github.com/anthropics/claude-code/issues/44657)).
Apply this naming guidance in task prompts and check that expected artifacts exist before using them. Every delegated artifact must reach disk. Put these rules in each spawn prompt, including
prompts a subagent writes for its own workers:
1. Give Markdown files a subagent may write a descriptive prefix such as `worker-` (e.g.
   `worker-findings-parser.md`); update task prompts and their readers together.
2. If Write rejects a file anyway, return its content and intended path, as the error asks.
3. The receiver Writes returned content verbatim, only inside the artifact directory it delegated;
   it reports any path outside it instead of writing it. A receiver that is also a subagent and is
   rejected forwards the content upward the same way.
4. Each receiver verifies an expected artifact exists and is nonempty before using or reporting it.
   A forwarder instead reports the path as pending and may use the content it holds; the writer
   verifies. Recover a missing artifact by rule 3 or a rerun, never by skipping it.
Never route around a rejection: no renamed retry, shell, or other writing tool.

### Outcome ownership

Plan the agreed outcome across its applicable lifecycle; do not narrow it to match completed work.
Close small, direct gaps in the same theme. Record required-outcome deferrals beside the step as
`**user_decision**: <quote>`, with owner and due point; existing decisions remain valid, but issue
status alone is not a decision. Create follow-up issues or PRs only when authorized.
Proof must demonstrate the required outcome; a captured failure does not pass it.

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
# Reload plan
cat plans/[task_name]/plan.md

# Local validation before pushing
npm run lint && npm run build  # GraphistryJS root sweep; inspect package scripts for focused checks

# CI monitoring
gh pr checks [PR] --watch
```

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
