# Shared planner/worker file-channel protocol

Read on setup and recovery. Reuse existing task paths and message formats. User
instructions and repository rules set authority; this protocol does not grant access,
deployment, posting, merging, or credential use.

## Ownership and setup

Each role owns its own plan and exactly one outgoing append-only log. Give shared
checkpoints one owner. Never rewrite or truncate a log or edit the peer's plan without
explicitly transferring ownership. Put temporary evidence in a task-specific directory
outside tracked source; keep plans resumable and archive long histories.

Choose two absolute log paths, such as `/tmp/<task>-channel/planner-to-worker.log`
and `/tmp/<task>-channel/worker-to-planner.log`. Each role reads the other's log from a recorded
cursor and writes only its outgoing log. Use actual UTC time, role, monotonically
increasing message ID, assignment/step ID, and `reply_to` where relevant. Append a
complete entry atomically when possible; ignore an incomplete trailing entry and retry
it on the next read. Do not rely on timestamps alone to order cross-host messages.

## Assignment and review loop

1. Planner sends one bounded assignment with source revision, exact scope, deliverable,
   acceptance criteria, permitted actions, capability limits, and evidence destination.
2. Worker ACKs, executes, checks the planner log through the latest complete entry,
   and returns one completion packet. The packet names source/diff identity, changed
   files, raw output, artifact hashes when needed, limitations, and PASS/FAIL/NOT RUN
   for each required check. A successful diagnostic may still document a failing
   product behavior.
3. Planner independently checks the evidence and sends `ACCEPT <packet ID>` or a
   concrete same-assignment correction checklist. Corrections do not silently widen
   permissions. After acceptance, planner updates its plan and assigns the next slice.

Routine progress may be acknowledged as `ACK <message ID>; continue`. ACK proves
receipt only. Do not ACK an ACK, reopen accepted evidence without a changed risk, or
repeat full history on every heartbeat. Preserve original raw receipts; label revised
packets and superseded results clearly.

## Liveness and gates

During active work, the worker sends a brief heartbeat at an agreed interval (2–3
minutes is a useful default), including current step, live job/handle, and blocker.
The planner polls the incoming log and known handle at a comparable cadence using
bounded waits. A file append cannot wake an idle agent: use the available session
queue/wakeup mechanism, then verify acknowledgment or actual activity. Silence is
not proof of inactivity. Do not make the owner relay routine messages.

Keep source, test, provider, deployment, and release gates separate. Inspect existing
jobs and effects before retries after timeouts; a timeout may follow partial execution.
Do not write credentials or sensitive result payloads to plans, logs, or packets.
If blocked, state the precise missing capability and give executable work to the
capable role where possible. Close the overall goal only when its accepted gates are
met or the owner changes scope.

## Bounded design convergence

If the same invariant or material architecture issue defeats two repair attempts, stop routine patch cycling and hold a bounded design checkpoint. Restate the invariant and observable failure, trace the producer and consumer paths, challenge assumptions and semantics, and compare evidence-backed options (repair, redesign, split, or defer). Keep an acceptance ledger of invariants, affected paths, tests/contracts, dispositions, and open decisions. Distinguish pre-existing behavior, regressions introduced by the candidate, and optional improvements. Preserve existing dirty work and avoid stale parallel plans; resume implementation only after the chosen design and acceptance criteria are recorded. A new finding may justify reopening a disposition, but do not silently reset convergence.
