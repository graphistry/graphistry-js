#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCANNER="$SCRIPT_DIR/../scripts/anti_pattern_scan.sh"
SUPPRESSIONS="$SCRIPT_DIR/../anti-pattern-suppressions.tsv"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

fail() { echo "[fail] $*" >&2; exit 1; }

cd "$TMP"
git init -q
git config user.name "Scanner Test"
git config user.email "scanner-test@example.invalid"
mkdir -p projects/js-upload-api/src tests .github/workflows src
echo 'const base = true;' > projects/js-upload-api/src/AbstractClient.ts
cat > src/changed-target.js <<'JS'
window.postMessage(
  payload,
  "https://example.invalid"
);
JS
printf '%s\n' 'describe("sentinel", () => {' '  debugger;' '});' > tests/probe.test.js
git add .
git commit -qm baseline

# Existing lines must not be reported merely because another line in the file changed.
echo 'const changed = true;' >> tests/probe.test.js
git add .
git commit -qm "add safe test change"
OUT="$(bash "$SCANNER" HEAD^...HEAD "$SUPPRESSIONS")"
[[ "$OUT" == *"[clean] no changed files"* ]] && fail "changed files were not discovered"
[[ "$OUT" != *"test focus, skip, debugger, or console output"* ]] || fail "pre-existing debugger line was reported"

cat >> projects/js-upload-api/src/AbstractClient.ts <<'JS'
try { throw error; } catch (error: any) { return null; }
const parsed = JSON.parse(payload);
const unchecked: any = parsed;
setTimeout(() => {}, 1);
window.addEventListener("message", onMessage);
window.addEventListener("message", onMessageWithoutOriginCheck);
window.postMessage(payload, "https://example.invalid");
const flag = process.env.FLAG || "default";
fetch(url);
new Function("return input");
window.postMessage(payload, "*");
window.postMessage(
  payload,
  "*"
);
window.postMessage({ payload: payload, mode: "safe" }, "*");
JS
printf 'const endpoint = "%s%s";\n' 'https://svc.' 'internal/' >> projects/js-upload-api/src/AbstractClient.ts
printf 'const privateIp = "%s%s";\n' 'http://10.2' '.3.4' >> projects/js-upload-api/src/AbstractClient.ts
printf 'const privateName = "%s%s";\n' 'http://service.' 'lan/' >> projects/js-upload-api/src/AbstractClient.ts
printf 'const publicName = "%s";\n' 'https://example.com' >> projects/js-upload-api/src/AbstractClient.ts
sed 's|"https://example.invalid"|"*"|' src/changed-target.js > src/changed-target.tmp
mv src/changed-target.tmp src/changed-target.js
printf 'const apiToken = "%s";\n' "$(printf 'ghp_%024d' 123)" >> projects/js-upload-api/src/AbstractClient.ts
printf 'describe.%s(temporary, fn);\n' only >> tests/probe.test.js
printf 'console.%s("temporary");\n' log >> tests/probe.test.js
printf 'run: curl https://example.invalid/tool | %s\n' bash > .github/workflows/check.yml
mkdir -p plans/task
echo 'local evidence' > plans/task/notes.md
git add .
git commit -qm "add scanner cases"
OUT="$(bash "$SCANNER" HEAD^...HEAD "$SUPPRESSIONS")"
for code in AP001 AP002 AP003 AP004 AP005 AP006 AP007 AP008 AP009 AP010 AP011 AP012 AP013 AP014; do
  [[ "$OUT" == *"$code"* ]] || fail "expected $code signal"
done
[[ "$OUT" == *"[suppressed AP003]"* ]] || fail "expected the path-scoped AP003 suppression"
[[ "$OUT" == *"plans/task/notes.md"* ]] || fail "expected the committed local-plan path signal"
[[ "$(grep -c '\[review AP012\]' <<< "$OUT")" -ge 4 ]] || fail "expected single-line, multiline, changed-argument, and object-payload wildcard signals"
[[ "$(grep -c 'private host reference' <<< "$OUT")" -ge 3 ]] || fail "expected private suffix and IP signals"
[[ "$OUT" != *"publicName"* ]] || fail "public hostname should not trigger a private-host signal"
[[ "$OUT" == *"message boundary: verify target origin"* ]] || fail "message listener lacked origin prompt"
[[ "$OUT" == *"signals="* && "$OUT" == *"suppressed=1"* ]] || fail "expected summary counts"

echo "[ok] anti-pattern scanner tests passed"
