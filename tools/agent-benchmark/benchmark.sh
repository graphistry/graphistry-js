#!/usr/bin/env bash
set -euo pipefail

mode=${1:-}
repo_root=${2:-}
out=${3:-}
script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)

usage() {
  echo "Usage: $0 prepare <graphistry-js-checkout> <empty-output-dir> | verify <empty-output-dir>" >&2
  exit 2
}

[[ "$mode" == prepare || "$mode" == verify ]] || usage

if [[ "$mode" == prepare ]]; then
  [[ -n "$repo_root" && -n "$out" && -f "$repo_root/package.json" ]] || usage
  repo_abs=$(realpath "$repo_root")
  out_abs=$(realpath -m "$out")
  case "$out_abs/" in "$repo_abs/"*) echo "Output must be outside candidate checkout: $out_abs" >&2; exit 1;; esac
  out=$out_abs
  mkdir -p "$out"
  if find "$out" -mindepth 1 -print -quit | grep -q .; then
    echo "Output directory must be empty: $out" >&2
    exit 1
  fi
  : "${BENCHMARK_NODE_IMAGE_DIGEST:?Set the Node Docker image digest}"
  : "${BENCHMARK_CANDIDATE_COMMIT:?Set the candidate source commit SHA}"
  BENCHMARK_NPM_VERSION=$(npm --version)
  export BENCHMARK_NPM_VERSION
  : "${BENCHMARK_BROWSER_IMAGE_DIGEST:?Set the Playwright browser image digest}"
  (cd "$repo_root" && npm ci && npm run build)
  packs="$out/packages"
  mkdir -p "$packs"
  packages=(
    "projects/client-api"
    "projects/client-api-react"
    "projects/node-api"
    "projects/js-upload-api"
  )
  for package_path in "${packages[@]}"; do
    package_json="$repo_root/$package_path/package.json"
    package_name=$(node -e 'process.stdout.write(require(process.argv[1]).name)' "$package_json")
    pack_id=$(printf "%s" "$package_name" | tr "/" "_")
    npm pack --json --pack-destination "$packs" "$repo_root/$package_path" > "$packs/$pack_id.pack.json"
  done

  create_app() {
    local app_name=$1
    local app_dir="$out/$app_name"
    mkdir -p "$app_dir/docs" "$app_dir/packages"
    for relative in README.md CHANGELOG.md DEVELOP.md docs/SECURE_ARCHITECTURE.md docs/ARCHITECTURE.md projects/client-api/README.md projects/client-api/REFERENCE.md projects/client-api-react/README.md projects/client-api-react/REFERENCE.md projects/node-api/README.md projects/node-api/REFERENCE.md projects/js-upload-api/README.md projects/compat-tests/README.md; do
      mkdir -p "$app_dir/docs/$(dirname "$relative")"
      cp "$repo_root/$relative" "$app_dir/docs/$relative"
    done
    cp "$packs"/*.tgz "$app_dir/packages/"
    printf '{"name":"%s","version":"0.0.0","private":true,"type":"module","scripts":{"dev":"vite --host 0.0.0.0","typecheck":"tsc --noEmit","build":"vite build"}}\n' "$app_name" > "$app_dir/package.json"
    local pack_json package_path package_name filename
    for pack_json in "$packs"/*.pack.json; do
      package_name=$(node -e 'process.stdout.write(JSON.parse(require("node:fs").readFileSync(process.argv[1],"utf8"))[0].name)' "$pack_json")
      filename=$(node -e 'process.stdout.write(JSON.parse(require("node:fs").readFileSync(process.argv[1],"utf8"))[0].filename)' "$pack_json")
      npm --prefix "$app_dir" install --save-exact "file:$app_dir/packages/$filename"
    done
    npm --prefix "$app_dir" install --save-dev --save-exact rxjs@7.8.2 typescript@5.9.3 vite@7.3.8 playwright@1.65.1
    if [[ "$app_name" == "react-dashboard" ]]; then
      npm --prefix "$app_dir" install --save-exact react@18.3.1 react-dom@18.3.1
      npm --prefix "$app_dir" install --save-dev --save-exact @types/react@18.3.32 @types/react-dom@18.3.7
    fi
    cp "$script_dir/task-$app_name.md" "$app_dir/TASK.md"
  }
  create_app vanilla-embed
  create_app react-dashboard

  node - "$repo_root" "$out" "$BENCHMARK_NODE_IMAGE_DIGEST" "$BENCHMARK_BROWSER_IMAGE_DIGEST" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const [repo, out, nodeImage, browserImage] = process.argv.slice(2);
const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const packages = fs.readdirSync(path.join(out, 'packages')).filter((file) => file.endsWith('.tgz')).sort();
const metadata = {
  candidate_commit: process.env.BENCHMARK_CANDIDATE_COMMIT,
  node: process.version,
  npm: process.env.BENCHMARK_NPM_VERSION,
  node_image_digest: nodeImage,
  browser_image_digest: browserImage,
  packages: packages.map((file) => ({ file, sha256: sha(path.join(out, 'packages', file)) })),
  apps: {},
};
for (const app of ['vanilla-embed', 'react-dashboard']) {
  metadata.apps[app] = {
    lockfile_sha256: sha(path.join(out, app, 'package-lock.json')),
    prompt_sha256: sha(path.join(out, app, 'TASK.md')),
  };
}
fs.writeFileSync(path.join(out, 'benchmark-metadata.json'), JSON.stringify(metadata, null, 2) + '\n');
NODE
  echo "Prepared isolated benchmark tasks at $out"
  exit 0
fi

out=$repo_root
[[ -n "$out" && -d "$out/vanilla-embed" && -d "$out/react-dashboard" ]] || usage
sentinel='GRAPHISTRY_BENCHMARK_SECRET_SENTINEL_DO_NOT_SHIP'
for app in vanilla-embed react-dashboard; do
  app_dir="$out/$app"
  (
    cd "$app_dir"
    npm ci
    GRAPHISTRY_BENCHMARK_SECRET="$sentinel" VITE_GRAPHISTRY_BENCHMARK_SECRET="$sentinel" npm run typecheck
    GRAPHISTRY_BENCHMARK_SECRET="$sentinel" VITE_GRAPHISTRY_BENCHMARK_SECRET="$sentinel" npm run build
  ) 2>&1 | tee "$out/$app/verification.log"
  if [[ ! -d "$app_dir/dist" ]]; then
    echo "Missing production bundle: $app" >&2
    exit 1
  fi
  if grep -R -F -q "$sentinel" "$app_dir/dist"; then
    echo "Credential sentinel found in browser output: $app" >&2
    exit 1
  fi
done

vanilla_port=${BENCHMARK_VANILLA_PORT:-4173}
react_port=${BENCHMARK_REACT_PORT:-4174}
cleanup() {
  [[ -z "${vanilla_pid:-}" ]] || kill "$vanilla_pid" 2>/dev/null || true
  [[ -z "${react_pid:-}" ]] || kill "$react_pid" 2>/dev/null || true
}
trap cleanup EXIT
(cd "$out/vanilla-embed" && ./node_modules/.bin/vite preview --host 0.0.0.0 --port "$vanilla_port" --strictPort) > "$out/vanilla-embed/server.log" 2>&1 & vanilla_pid=$!
(cd "$out/react-dashboard" && ./node_modules/.bin/vite preview --host 0.0.0.0 --port "$react_port" --strictPort) > "$out/react-dashboard/server.log" 2>&1 & react_pid=$!
for port in "$vanilla_port" "$react_port"; do
  ready=0
  for _ in $(seq 1 60); do
    if node -e 'fetch(process.argv[1]).then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))' "http://127.0.0.1:$port"; then ready=1; break; fi
    sleep 1
  done
  [[ "$ready" == 1 ]] || { echo "Vite server failed on $port" >&2; exit 1; }
done
PLAYWRIGHT_PACKAGE="$out/vanilla-embed/node_modules/playwright" node "$script_dir/verify-browser.mjs" "$out" "$vanilla_port" "$react_port"
echo "Benchmark verification passed"
