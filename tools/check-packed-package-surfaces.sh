#!/usr/bin/env bash
set -euo pipefail

pack_dir="${1:?usage: tools/check-packed-package-surfaces.sh <pack-directory>}"
mapfile -t tarballs < <(find "$pack_dir" -maxdepth 1 -type f -name 'graphistry-*.tgz' | sort)
[[ "${#tarballs[@]}" == 4 ]] || { echo "Expected four public package tarballs in $pack_dir, found ${#tarballs[@]}" >&2; exit 1; }

for tarball in "${tarballs[@]}"; do
  echo "attw strict profile: $tarball (node10, node16 CJS/ESM, bundler)"
  npx --yes @arethetypeswrong/cli@0.18.5 "$tarball" --profile strict --exclude-entrypoints ./README.md
  echo "publint: $tarball"
  npx --yes publint@0.3.25 run "$tarball"
done
