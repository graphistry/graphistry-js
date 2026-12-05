#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
pack_dir="${1:?usage: projects/compat-tests/run-packed-differential.sh <pack-directory>}"
baseline_version="${BASELINE_VERSION:-$(npm view @graphistry/client-api version)}"
work="$(mktemp -d "${TMPDIR:-/tmp}/graphistry-diff.XXXXXX")"
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/legacy/api" "$work/legacy/react" "$work/candidate/api" "$work/candidate/react" "$work/react-deps"

npm pack "@graphistry/client-api@$baseline_version" --pack-destination "$work"
npm pack "@graphistry/client-api-react@$baseline_version" --pack-destination "$work"
legacy_api="$work/graphistry-client-api-$baseline_version.tgz"
legacy_react="$work/graphistry-client-api-react-$baseline_version.tgz"
tar -xzf "$legacy_api" --strip-components=1 -C "$work/legacy/api"
tar -xzf "$legacy_react" --strip-components=1 -C "$work/legacy/react"
candidate_api="$(find "$pack_dir" -maxdepth 1 -type f -name 'graphistry-client-api-[0-9]*.tgz' -print -quit)"
candidate_react="$(find "$pack_dir" -maxdepth 1 -type f -name 'graphistry-client-api-react-[0-9]*.tgz' -print -quit)"
[[ -n "$candidate_api" && -n "$candidate_react" ]]
candidate_version="$(tar -xOf "$candidate_api" package/package.json | node -p 'JSON.parse(require("fs").readFileSync(0,"utf8")).version')"
printf 'Differential baseline=%s candidate=%s\n' "$baseline_version" "$candidate_version"
tar -xzf "$candidate_api" --strip-components=1 -C "$work/candidate/api"
tar -xzf "$candidate_react" --strip-components=1 -C "$work/candidate/react"
npm install --prefix "$work/react-deps" --no-audit --no-fund react@18.3.1 react-dom@18.3.1 "@graphistry/client-api@$baseline_version" "@graphistry/client-api-react@$baseline_version"

A5_LEGACY_API="$work/legacy/api/dist/index.full.esm.js" \
A5_CANDIDATE_API="$work/candidate/api/dist/index.full.esm.js" \
A5_LEGACY_REACT="$work/legacy/react/dist/index.esm.js" \
A5_CANDIDATE_REACT="$work/candidate/react/dist/index.esm.js" \
A5_REACT_NODE_MODULES="$work/react-deps/node_modules" \
BASELINE_VERSION="$baseline_version" CANDIDATE_VERSION="$candidate_version" \
  node "$repo_root/projects/compat-tests/offline-differential.mjs"
