#!/usr/bin/env bash
# Generic semver guard: every MAJOR.MINOR.PATCH literal in CI, release tooling, test harnesses and
# docs must be explained by a rule in tools/check-version-agnostic.mjs or a reasoned entry in
# tools/version-allowlist.json; versions attached to the public @graphistry packages always fail.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
exec node tools/check-version-agnostic.mjs
