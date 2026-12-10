#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
pack_dir="${1:?usage: tools/pack-public-packages.sh <pack-directory>}"
mkdir -p "$pack_dir"

install_mode="${A5_INSTALL_MODE:-ci}"
[[ "$install_mode" == "ci" || "$install_mode" == "install" ]] || { echo "A5_INSTALL_MODE must be ci or install" >&2; exit 2; }

if [[ "$install_mode" == "install" ]]; then
  echo "npm install: root workspaces"
  (cd "$repo_root" && npm install --no-audit --no-fund)
else
  echo "npm ci: root workspaces"
  (cd "$repo_root" && npm ci)
fi

if [[ -n "${A5_VERSION:-}" ]]; then
  node "$repo_root/tools/version-public-packages.mjs" "$repo_root" "$A5_VERSION"
fi

for package in js-upload-api client-api client-api-react node-api; do
  npm --prefix "$repo_root/projects/$package" run lint
  npm --prefix "$repo_root/projects/$package" run build
  (cd "$repo_root/projects/$package" && npm pack --pack-destination "$pack_dir")
done

count="$(find "$pack_dir" -maxdepth 1 -type f -name 'graphistry-*.tgz' | wc -l | tr -d ' ')"
[[ "$count" == 4 ]] || { echo "Expected 4 package tarballs in $pack_dir, found $count" >&2; exit 1; }
"$repo_root/tools/check-packed-package-surfaces.sh" "$pack_dir"
echo "Built, packed, and validated four public packages once into $pack_dir."
