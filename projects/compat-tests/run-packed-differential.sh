#!/usr/bin/env bash
# Compare packed candidate tarballs with every pinned published baseline in intended-diffs.json
# (baselineRuns): R2 wire/API/React differential, R3 upload HTTP differential, and R4 package
# surface differential. All three are strict unless A5_DISCOVER=1. Every configured baseline must
# run; a baseline tarball whose sha256 differs from its pin fails the run.
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
compat="$repo_root/projects/compat-tests"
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

mapfile -t baseline_versions < <(node -e 'const data = require(process.argv[1]); for (const version of Object.keys(data.baselineRuns || {})) console.log(version);' "$compat/intended-diffs.json")
((${#baseline_versions[@]} > 0)) || { echo 'No differential baselines are configured.' >&2; exit 2; }
if [[ -n "${BASELINE_VERSION:-}" ]]; then
  found=false
  for version in "${baseline_versions[@]}"; do
    [[ "$version" == "$BASELINE_VERSION" ]] && found=true
  done
  if [[ "$found" == false ]]; then
    echo "BASELINE_VERSION=$BASELINE_VERSION is not a configured baseline. Add it to baselineRuns in intended-diffs.json with sha256 pins, plus a surface-allowlist.json policy." >&2
    exit 2
  fi
fi
# Every surface policy must belong to a baseline that runs, so a policy can never be skipped silently.
node -e '
  const runs = Object.keys(require(process.argv[1]).baselineRuns || {});
  const surface = Object.keys(require(process.argv[2]).baselines || {});
  const orphan = surface.filter((version) => !runs.includes(version));
  const missing = runs.filter((version) => !surface.includes(version));
  if (orphan.length || missing.length) {
    console.error(`surface-allowlist.json baselines must match baselineRuns: orphan=${orphan.join(",") || "-"} missing=${missing.join(",") || "-"}`);
    process.exit(2);
  }
  // R4 probe consumers install from lockfiles: one per pinned baseline plus the candidate.
  const fs = require("fs");
  const consumers = fs.readdirSync(process.argv[3]).filter((name) => name !== "candidate");
  const extra = consumers.filter((version) => !runs.includes(version));
  const absent = runs.filter((version) => !consumers.includes(version));
  if (extra.length || absent.length || !fs.existsSync(process.argv[3] + "/candidate/package-lock.json")) {
    console.error(`surface-consumers/ must hold one locked consumer per baselineRuns key plus candidate/: extra=${extra.join(",") || "-"} missing=${absent.join(",") || "-"}`);
    process.exit(2);
  }
' "$compat/intended-diffs.json" "$compat/surface-allowlist.json" "$compat/surface-consumers"

# React and react-dom for rendering the extracted React bundles come from a lockfile (both React
# bundles inline their own client-api), so the comparison never floats with npm latest.
cp -R "$compat/react-baseline-deps" "$work/react-deps"
npm ci --prefix "$work/react-deps" --no-audit --no-fund

report_path_for() {
  local base="$1" index="$2" version="$3"
  [[ -n "$base" ]] || return 0
  if (( index == 0 )); then printf '%s' "$base"; else printf '%s' "${base%.*}-$version.${base##*.}"; fi
}

ran=()
for index in "${!baseline_versions[@]}"; do
  baseline_version="${baseline_versions[$index]}"
  [[ "$baseline_version" =~ ^[0-9]+\.[0-9]+\.[0-9]+([+-][0-9A-Za-z.-]+)?$ ]] || {
    echo "Invalid differential baseline version: $baseline_version" >&2
    exit 2
  }
  baseline_tgz="$work/baseline-tarballs/$baseline_version"
  baseline_dir="$work/baselines/$baseline_version"
  mkdir -p "$baseline_tgz" "$baseline_dir/api" "$baseline_dir/react" "$baseline_dir/upload"
  for slug in client-api client-api-react js-upload-api node-api; do
    npm pack "@graphistry/$slug@$baseline_version" --pack-destination "$baseline_tgz" >/dev/null
    tarball="$baseline_tgz/graphistry-$slug-$baseline_version.tgz"
    [[ -f "$tarball" ]] || { echo "npm pack did not produce $tarball" >&2; exit 1; }
    pinned="$(node -e 'const pin = require(process.argv[1]).baselineRuns?.[process.argv[2]]?.sha256?.[process.argv[3]]; if (!pin) process.exit(3); console.log(pin);' "$compat/intended-diffs.json" "$baseline_version" "$slug")" || {
      echo "No sha256 pin for @graphistry/$slug@$baseline_version in intended-diffs.json baselineRuns." >&2
      exit 1
    }
    actual="$(sha256sum "$tarball" | cut -d' ' -f1)"
    if [[ "$actual" != "$pinned" ]]; then
      echo "Baseline tarball sha256 mismatch for @graphistry/$slug@$baseline_version: pinned=$pinned actual=$actual" >&2
      exit 1
    fi
    printf 'Baseline %s@%s sha256=%s (pinned)\n' "$slug" "$baseline_version" "$actual"
  done
  tar -xzf "$baseline_tgz/graphistry-client-api-$baseline_version.tgz" --strip-components=1 -C "$baseline_dir/api"
  tar -xzf "$baseline_tgz/graphistry-client-api-react-$baseline_version.tgz" --strip-components=1 -C "$baseline_dir/react"
  tar -xzf "$baseline_tgz/graphistry-js-upload-api-$baseline_version.tgz" --strip-components=1 -C "$baseline_dir/upload"

  printf 'Differential baseline=%s candidate=%s\n' "$baseline_version" "$candidate_version"
  A5_LEGACY_API="$baseline_dir/api/dist/index.full.esm.js" \
  A5_CANDIDATE_API="$work/candidate/api/dist/index.full.esm.js" \
  A5_LEGACY_REACT="$baseline_dir/react/dist/index.esm.js" \
  A5_CANDIDATE_REACT="$work/candidate/react/dist/index.esm.js" \
  A5_REACT_NODE_MODULES="$work/react-deps/node_modules" \
  BASELINE_VERSION="$baseline_version" CANDIDATE_VERSION="$candidate_version" \
  A5_REPORT_PATH="$(report_path_for "${A5_REPORT_PATH:-}" "$index" "$baseline_version")" \
    node "$compat/offline-differential.mjs"
  A5_LEGACY_UPLOAD_API="$baseline_dir/upload/dist/index.js" \
  A5_CANDIDATE_UPLOAD_API="$work/candidate/upload/dist/index.js" \
  BASELINE_VERSION="$baseline_version" CANDIDATE_VERSION="$candidate_version" \
  A5_UPLOAD_REPORT_PATH="$(report_path_for "${A5_UPLOAD_REPORT_PATH:-}" "$index" "$baseline_version")" \
    node "$compat/upload-http-differential.mjs"
  BASELINE_VERSION="$baseline_version" CANDIDATE_VERSION="$candidate_version" \
  A5_SURFACE_REPORT_PATH="$(report_path_for "${A5_SURFACE_REPORT_PATH:-}" "$index" "$baseline_version")" \
    node "$compat/baseline-surface-differential.mjs" "$baseline_tgz" "$pack_dir"
  ran+=("$baseline_version")
done

[[ "${#ran[@]}" == "${#baseline_versions[@]}" ]] || { echo "Ran ${#ran[@]} of ${#baseline_versions[@]} configured baselines." >&2; exit 1; }
printf 'Differential complete: candidate=%s baselines=%s (R2 wire/API/React, R3 upload HTTP, R4 package surface)\n' "$candidate_version" "${ran[*]}"
