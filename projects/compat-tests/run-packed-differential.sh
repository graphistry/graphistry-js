#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
pack_dir="${1:?usage: projects/compat-tests/run-packed-differential.sh <pack-directory>}"
work="$(mktemp -d "${TMPDIR:-/tmp}/graphistry-a5-diff.XXXXXX")"
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/legacy/api" "$work/legacy/react" "$work/candidate/api" "$work/candidate/react" "$work/react-deps"

npm pack @graphistry/client-api@5.1.8 --pack-destination "$work"
npm pack @graphistry/client-api-react@5.1.8 --pack-destination "$work"
tar -xzf "$work/graphistry-client-api-5.1.8.tgz" --strip-components=1 -C "$work/legacy/api"
tar -xzf "$work/graphistry-client-api-react-5.1.8.tgz" --strip-components=1 -C "$work/legacy/react"
candidate_api="$(find "$pack_dir" -maxdepth 1 -type f -name 'graphistry-client-api-[0-9]*.tgz' -print -quit)"
candidate_react="$(find "$pack_dir" -maxdepth 1 -type f -name 'graphistry-client-api-react-[0-9]*.tgz' -print -quit)"
[[ -n "$candidate_api" && -n "$candidate_react" ]]
tar -xzf "$candidate_api" --strip-components=1 -C "$work/candidate/api"
tar -xzf "$candidate_react" --strip-components=1 -C "$work/candidate/react"
npm install --prefix "$work/react-deps" --no-audit --no-fund react@18.3.1 react-dom@18.3.1 @graphistry/client-api@5.1.8 @graphistry/client-api-react@5.1.8

A5_LEGACY_API="$work/legacy/api/dist/index.full.esm.js" \
A5_CANDIDATE_API="$work/candidate/api/dist/index.full.esm.js" \
A5_LEGACY_REACT="$work/legacy/react/dist/index.esm.js" \
A5_CANDIDATE_REACT="$work/candidate/react/dist/index.esm.js" \
A5_REACT_NODE_MODULES="$work/react-deps/node_modules" \
  node "$repo_root/projects/compat-tests/offline-differential.mjs"
