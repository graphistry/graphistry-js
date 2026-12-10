# Changelog

## Unreleased

- Share one selection protocol subscription per iframe path. Merge live subscriber options (`withColumns` OR, maximum `pageSize`), re-subscribe when the merged options change, and project each subscriber's own columns and page-size view.
- Preserve the current labels snapshot for late `labelUpdates`/`subscribeLabels` subscribers; keep play completion non-replaying and reset subscription state after frame reloads.

- Release protocol registry entries after the last selection, labels, or play subscriber leaves; play subscriptions now share the same origin-validated labels entry. Reusing an iframe after all subscribers leave can pin a new origin, while simultaneous conflicting origins are rejected.
- Keep surviving selection subscribers active if the iframe detaches during another subscriber's cleanup. Deep-copy each subscriber's columns, pass through rows for pageSize null/0, and suppress duplicate snapshots on option resubscription; a newly widened subscriber can receive one cached payload in the prior shape.
- Preserve the base wire order pageSize then withColumns (including a single subscriber's null pageSize); unsubscribe the old path before resubscribing after option changes or frame reboot.
