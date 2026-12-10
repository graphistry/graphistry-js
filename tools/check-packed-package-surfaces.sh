#!/usr/bin/env bash
# R7: attw (strict profile) and publint over the exact packed tarballs. publint errors always fail;
# publint warnings fail unless tools/publint-policy.mjs justifies that exact warning for that package.
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
pack_dir="${1:?usage: tools/check-packed-package-surfaces.sh <pack-directory>}"
mapfile -t tarballs < <(find "$pack_dir" -maxdepth 1 -type f -name 'graphistry-*.tgz' | sort)
[[ "${#tarballs[@]}" == 4 ]] || { echo "Expected four public package tarballs in $pack_dir, found ${#tarballs[@]}" >&2; exit 1; }
log="$(mktemp "${TMPDIR:-/tmp}/publint.XXXXXX")"
trap 'rm -f "$log"' EXIT

for tarball in "${tarballs[@]}"; do
  name="$(tar -xOzf "$tarball" package/package.json | node -p 'JSON.parse(require("fs").readFileSync(0, "utf8")).name')"
  echo "attw strict profile: $tarball (node10, node16 CJS/ESM, bundler)"
  # Excluded entry points are 5.x compatibility subpaths, not typed API: README.md, LICENSE and the
  # extensionless ./package alias are not code, and React's extensionless dist/index.cjs and
  # dist/index.full.cjs aliases restore untyped 5.x deep paths (5.x shipped no types at all).
  # Their require/import resolution is covered by the R4 surface differential instead.
  npx --yes @arethetypeswrong/cli@0.18.5 "$tarball" --profile strict \
    --exclude-entrypoints ./README.md ./LICENSE ./package ./dist/index.cjs ./dist/index.full.cjs
  echo "publint: $tarball"
  npx --yes publint@0.3.25 run "$tarball" | tee "$log"
  node "$repo_root/tools/publint-policy.mjs" "$name" "$log"
done
