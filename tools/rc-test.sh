#!/usr/bin/env bash
set -euo pipefail

ref="${1:?usage: tools/rc-test.sh <ref> <server>}"
server="${2:?usage: tools/rc-test.sh <ref> <server> <candidate-version>}"
version="${3:?usage: tools/rc-test.sh <ref> <server> <candidate-version>}"
case "$server" in
  https://hub.graphistry.com) ;;
  *) echo "This A5 harness is restricted to https://hub.graphistry.com" >&2; exit 2 ;;
esac

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo_root="$(cd "$script_dir/.." && pwd)"
image="node@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb"
work="$(mktemp -d "${TMPDIR:-/tmp}/graphistry-rc-test.XXXXXX")"
evidence="${A5_EVIDENCE_DIR:-${TMPDIR:-/tmp}/graphistry-rc-evidence-$(date -u +%Y%m%dT%H%M%SZ)}"
mkdir -p "$evidence"
cleanup() {
  if [[ "${A5_KEEP_WORK:-0}" != 1 ]]; then rm -rf "$work"; fi
}
trap cleanup EXIT

git clone --quiet --filter=blob:none https://github.com/graphistry/graphistry-js.git "$work/repo"
git -C "$work/repo" fetch --quiet --depth=1 origin "$ref"
git -C "$work/repo" checkout --quiet --detach FETCH_HEAD
source_sha="$(git -C "$work/repo" rev-parse HEAD)"
mkdir -p "$work/packages"
printf 'requested_ref=%s\nresolved_commit=%s\ncandidate_version=%s\nimage=%s\nserver=%s\nhost=%s\narchitecture=%s\n' \
  "$ref" "$source_sha" "$version" "$image" "$server" "$(hostname)" "$(uname -m)" \
  > "$evidence/provenance.txt"
echo "host=$(hostname) arch=$(uname -m) image=$image ref=$ref resolved_commit=$source_sha server=$server candidate=$version"
docker run --rm \
  -v "$work/repo:/work" \
  -v "$work/packages:/packages" \
  -v "$evidence:/evidence" \
  -e A5_VERSION="$version" \
  -e CANDIDATE_VERSION="$version" \
  -e A5_PACK_DIR=/packages \
  -e A5_SERVER="$server" \
  -e A5_EVIDENCE_DIR=/evidence \
  -w /work \
  "$image" bash -lc '
    set -euo pipefail
    cleanup_permissions() { chmod -R a+rwX /work /packages /evidence; }
    trap cleanup_permissions EXIT
    apt-get update -qq && apt-get install -y -qq ca-certificates python3 make g++ jq >/dev/null
    npm install --global npm@11.6.2 >/dev/null
    tools/pack-public-packages.sh /packages
    A5_REPORT_PATH=/evidence/offline-differential.json projects/compat-tests/run-packed-differential.sh /packages
    A5_PACK_DIR=/packages node projects/compat-tests/consumer-smoke.mjs
    cd projects/rc-tests
    npm ci
    npm install --no-save --package-lock=false --no-audit --no-fund /packages/*.tgz
    BASELINE_VERSION="$(npm view @graphistry/client-api version)" CANDIDATE_VERSION="$CANDIDATE_VERSION" A5_PACK_DIR=/packages A5_REACT_EVIDENCE_DIR=/evidence/react-live node run-react-live.mjs
    for browser in chromium firefox webkit; do
      ./node_modules/.bin/playwright install --with-deps "$browser" >"/evidence/$browser-install.log" 2>&1 || { cat "/evidence/$browser-install.log" >&2; exit 1; }
      A5_BROWSER="$browser" A5_EVIDENCE_DIR="/evidence/$browser" A5_CLIENT_API_IIFE=/work/projects/rc-tests/node_modules/@graphistry/client-api/dist/index.full.iife.js A5_CONSUMERS_VERIFIED=1 A5_DIFFERENTIAL_REPORT=/evidence/offline-differential.json node run-live.mjs
    done
  '

if compgen -G "$work/packages/*.tgz" >/dev/null; then
  sha256sum "$work/packages"/*.tgz | sed "s|$work/packages/||" > "$evidence/package-sha256.txt"
fi

echo "Evidence written under $evidence"
if [[ "${A5_KEEP_WORK:-0}" == 1 ]]; then echo "Scratch clone retained at $work/repo"; fi
