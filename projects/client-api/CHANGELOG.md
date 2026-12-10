# Changelog

## Unreleased

- Share one selection protocol subscription per iframe path. Merge live subscriber options (`withColumns` OR, maximum `pageSize`), re-subscribe when the merged options change, and project each subscriber's own columns and page-size view.
- Preserve the current labels snapshot for late `labelUpdates`/`subscribeLabels` subscribers; keep play completion non-replaying and reset subscription state after frame reloads.
