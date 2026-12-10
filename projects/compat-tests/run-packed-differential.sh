#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
pack_dir="${1:?usage: projects/compat-tests/run-packed-differential.sh <pack-directory>}"
work="$(mktemp -d "${TMPDIR:-/tmp}/graphistry-diff.XXXXXX")"
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/candidate/api" "$work/candidate/react" "$work/candidate/upload"

candidate_api="$(find "$pack_dir" -maxdepth 1 -type f -name 'graphistry-client-api-[0-9]*.tgz' -print -quit)"
candidate_react="$(find "$pack_dir" -maxdepth 1 -type f -name 'graphistry-client-api-react-[0-9]*.tgz' -print -quit)"
candidate_upload="$(find "$pack_dir" -maxdepth 1 -type f -name 'graphistry-js-upload-api-[0-9]*.tgz' -print -quit)"
[[ -n "$candidate_api" && -n "$candidate_react" && -n "$candidate_upload" ]]
candidate_version="$(tar -xOf "$candidate_api" package/package.json | node -p 'JSON.parse(require("fs").readFileSync(0,"utf8")).version')"
printf 'Differential candidate=%s\n' "$candidate_version"
tar -xzf "$candidate_api" --strip-components=1 -C "$work/candidate/api"
tar -xzf "$candidate_react" --strip-components=1 -C "$work/candidate/react"
tar -xzf "$candidate_upload" --strip-components=1 -C "$work/candidate/upload"

mapfile -t baseline_versions < <(node -e 'const data = require(process.argv[1]); for (const version of Object.keys(data.baselineRuns || {})) console.log(version);' "$repo_root/projects/compat-tests/intended-diffs.json")
if [[ -n "${BASELINE_VERSION:-}" ]]; then
  found=false
  for version in "${baseline_versions[@]}"; do
    [[ "$version" == "$BASELINE_VERSION" ]] && found=true
  done
  if [[ "$found" == false ]]; then baseline_versions+=("$BASELINE_VERSION"); fi
fi
((${#baseline_versions[@]} > 0)) || { echo 'No differential baselines are configured.' >&2; exit 2; }
surface_baseline="$(node -e 'const data = require(process.argv[1]); console.log(Object.keys(data.baselines || {})[0] || "");' "$repo_root/projects/compat-tests/surface-allowlist.json")"

for index in "${!baseline_versions[@]}"; do
  baseline_version="${baseline_versions[$index]}"
  [[ "$baseline_version" =~ ^[0-9]+\.[0-9]+\.[0-9]+([+-][0-9A-Za-z.-]+)?$ ]] || {
    echo "Invalid differential baseline version: $baseline_version" >&2
    exit 2
  }
  baseline_dir="$work/baselines/$baseline_version"
  mkdir -p "$baseline_dir/api" "$baseline_dir/react" "$baseline_dir/upload" "$work/react-deps/$baseline_version"
  npm pack "@graphistry/client-api@$baseline_version" --pack-destination "$work"
  npm pack "@graphistry/client-api-react@$baseline_version" --pack-destination "$work"
  npm pack "@graphistry/js-upload-api@$baseline_version" --pack-destination "$work"
  npm pack "@graphistry/node-api@$baseline_version" --pack-destination "$work"
  legacy_api="$work/graphistry-client-api-$baseline_version.tgz"
  legacy_react="$work/graphistry-client-api-react-$baseline_version.tgz"
  legacy_upload="$work/graphistry-js-upload-api-$baseline_version.tgz"
  legacy_node="$work/graphistry-node-api-$baseline_version.tgz"
  [[ -f "$legacy_api" && -f "$legacy_react" && -f "$legacy_upload" && -f "$legacy_node" ]]
  tar -xzf "$legacy_api" --strip-components=1 -C "$baseline_dir/api"
  tar -xzf "$legacy_react" --strip-components=1 -C "$baseline_dir/react"
  tar -xzf "$legacy_upload" --strip-components=1 -C "$baseline_dir/upload"
  npm install --prefix "$work/react-deps/$baseline_version" --no-audit --no-fund \
    react@18.3.1 react-dom@18.3.1 \
    "@graphistry/client-api@$baseline_version" "@graphistry/client-api-react@$baseline_version"

  report_path=""
  upload_report_path=""
  if [[ -n "${A5_REPORT_PATH:-}" ]]; then
    if (( index == 0 )); then report_path="$A5_REPORT_PATH"; else report_path="${A5_REPORT_PATH%.*}-$baseline_version.${A5_REPORT_PATH##*.}"; fi
  fi
  if [[ -n "${A5_UPLOAD_REPORT_PATH:-}" ]]; then
    if (( index == 0 )); then upload_report_path="$A5_UPLOAD_REPORT_PATH"; else upload_report_path="${A5_UPLOAD_REPORT_PATH%.*}-$baseline_version.${A5_UPLOAD_REPORT_PATH##*.}"; fi
  fi
  printf 'Differential baseline=%s candidate=%s\n' "$baseline_version" "$candidate_version"
  A5_LEGACY_API="$baseline_dir/api/dist/index.full.esm.js" \
  A5_CANDIDATE_API="$work/candidate/api/dist/index.full.esm.js" \
  A5_LEGACY_REACT="$baseline_dir/react/dist/index.esm.js" \
  A5_CANDIDATE_REACT="$work/candidate/react/dist/index.esm.js" \
  A5_REACT_NODE_MODULES="$work/react-deps/$baseline_version/node_modules" \
  BASELINE_VERSION="$baseline_version" CANDIDATE_VERSION="$candidate_version" \
  A5_REPORT_PATH="$report_path" \
    node "$repo_root/projects/compat-tests/offline-differential.mjs"
  A5_LEGACY_UPLOAD_API="$baseline_dir/upload/dist/index.js" \
  A5_CANDIDATE_UPLOAD_API="$work/candidate/upload/dist/index.js" \
  BASELINE_VERSION="$baseline_version" CANDIDATE_VERSION="$candidate_version" \
  A5_UPLOAD_REPORT_PATH="$upload_report_path" \
    node "$repo_root/projects/compat-tests/upload-http-differential.mjs"
  if [[ -n "$surface_baseline" && "$baseline_version" == "$surface_baseline" ]]; then
    BASELINE_VERSION="$baseline_version" CANDIDATE_VERSION="$candidate_version" \
    A5_SURFACE_REPORT_PATH="${A5_SURFACE_REPORT_PATH:-}" \
      node "$repo_root/projects/compat-tests/baseline-surface-differential.mjs" "$work" "$pack_dir"
  fi
done
