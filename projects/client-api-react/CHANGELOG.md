# Changelog

## Unreleased

- Root `onSelectionUpdate` and `useSelection` now share one iframe selection path with merged live options and per-subscriber projections. Late label subscribers receive the current snapshot; play completion remains future-only across frame reloads.
