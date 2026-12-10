#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
pattern='5\.1\.[0-9]+'
set +e
matches="$(git grep -nE "$pattern" -- .github/workflows tools projects/compat-tests projects/rc-tests projects/client-api-e2e \
  | grep -vE '(^|/)package-lock\.json:|(^|/)CHANGELOG\.md:|projects/compat-tests/intended-diffs\.json:[0-9]+:[[:space:]]*"baseline":|projects/compat-tests/(intended-diffs|surface-allowlist)\.json:[0-9]+:[[:space:]]*"5\.1\.[0-9]+":|tools/check-version-agnostic\.sh:')"
status=$?
set -e
if [[ $status -eq 0 ]]; then
  printf '%s\n' "$matches" >&2
  echo 'Hard-coded release version found; use the resolved baseline/candidate inputs.' >&2
  exit 1
fi
if [[ $status -gt 1 ]]; then exit "$status"; fi
echo 'Version-agnostic guard PASS.'
