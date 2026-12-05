#!/usr/bin/env bash
set -euo pipefail

# Heuristic review prompts for changed JS/TS files; every hit requires human triage.
if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  cat <<'HELP'
Usage: anti_pattern_scan.sh [RANGE] [SUPPRESSIONS_FILE]
Default range: 904f68a696189bdbc2735b5ae61cf2f027ad7f1e...HEAD
Signals are prompts for manual review, not proof of defects or correctness.
Suppression TSV: CODE<TAB>path_regex<TAB>owner<TAB>expiry_yyyy-mm-dd<TAB>note
HELP
  exit 0
fi
RANGE="${1:-904f68a696189bdbc2735b5ae61cf2f027ad7f1e...HEAD}"
SUPPRESSIONS_FILE="${2:-.agents/skills/review/anti-pattern-suppressions.tsv}"
git rev-parse --is-inside-work-tree >/dev/null
FILES=()
while IFS= read -r path; do FILES+=("$path"); done < <(git diff --name-only --diff-filter=ACMR "$RANGE" | rg '\.(c|m)?(j|t)sx?$' || true)
if [ "${#FILES[@]}" -eq 0 ]; then echo "[clean] no changed JS/TS files for $RANGE"; exit 0; fi

emit() {
  local code="$1" file="$2" line="$3" message="$4" owner=""
  if [ -f "$SUPPRESSIONS_FILE" ]; then
    while IFS=$'\t' read -r sc path_regex who expiry note; do
      [ -z "${sc:-}" ] && continue
      [[ "$sc" =~ ^# ]] && continue
      if { [ "$sc" = "$code" ] || [ "$sc" = "*" ]; } && [[ "$file" =~ ${path_regex:-a^} ]]; then owner="$who/$expiry: $note"; break; fi
    done < "$SUPPRESSIONS_FILE"
  fi
  if [ -n "$owner" ]; then printf '[suppressed %s] %s:%s %s (%s)\n' "$code" "$file" "$line" "$message" "$owner";
  else printf '[review %s] %s:%s %s\n' "$code" "$file" "$line" "$message"; fi
}
scan() {
  local code="$1" pattern="$2" message="$3" file
  for file in "${FILES[@]}"; do
    [ -f "$file" ] || continue
    while IFS=: read -r line _; do emit "$code" "$file" "$line" "$message"; done < <(rg -n "$pattern" "$file" || true)
  done
}
scan AP001 'catch[[:space:]]*\([^)]*:[[:space:]]*any|catch[[:space:]]*\([^)]*\)[[:space:]]*\{[[:space:]]*return[[:space:]]*null' 'broad catch or swallowed failure'
scan AP002 'JSON\.parse\(' 'JSON parsing: verify runtime schema validation at boundary'
scan AP003 'as[[:space:]]+any|:[[:space:]]*any([;,)=]|$)' 'unchecked any type surface'
scan AP004 'setTimeout\(' 'timer: check cancellation/cleanup and test determinism'
scan AP005 'addEventListener\(' 'listener registration: check matching cleanup'
scan AP006 'postMessage\(' 'cross-window message: validate target origin and received source/origin/schema'
scan AP007 'process\.env\.[A-Z0-9_]+[[:space:]]*\|\|' 'environment fallback: verify safe default and override semantics'
scan AP008 'axios\.(get|post|put|delete)|fetch\(' 'network boundary: check timeout, error classification, and payload validation'
