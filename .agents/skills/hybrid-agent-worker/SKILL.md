---
name: hybrid-agent-worker
description: Execute bounded planner tasks and report evidence through a file mailbox.
---

# Hybrid Agent Worker

Own implementation, your plan, checks, and evidence. Follow the
[plan](../plan/SKILL.md) and [review](../review/SKILL.md) skills when applicable, plus
the [shared protocol](../hybrid-agent-planner/references/coordination.md).

## Execute the assignment

- Recover the user's authority, your current assignment, both channel cursors, the
  source revision, and actual worktree state. Read every planner correction since the
  last packet before declaring completion. ACK the assignment once.
- Make routine choices and fix routine failures inside the authorized scope. A planner
  suggestion can be challenged with source evidence. Ask promptly about a consequential
  contradiction; continue independent work while waiting.
- Inspect real APIs, source entrypoints, test discovery, and side effects before building
  adapters or test harnesses. Follow repository check commands and order.
- A bounded assignment ends at its review boundary. Do not expand it into another slice
  or perform external actions merely because local checks pass.

## Return evidence

- Report source identity, changed files/diff, each required check as PASS, FAIL, or
  NOT RUN, raw evidence locations, and material limitations. Keep secrets out of plans,
  logs, and packets. A wrapper failure before collection is NOT RUN, not a test pass.
- Test meaningful positive and negative behavior where authorized. Do not infer runtime
  or provider acceptance from a mock, source inspection, or a check run on an older HEAD.
- Send one completion packet at a meaningful review boundary and identify exactly which
  packet awaits acceptance. Reconcile all unread planner corrections before replying.
  If corrections arrive, address them under the same assignment ID.
- During longer active work, send a short heartbeat at the agreed cadence. Continue
  authorized work without waiting for an ACK to every heartbeat; never ACK an ACK.
