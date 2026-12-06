#!/usr/bin/env bash
set -euo pipefail

# Signal catalog: heuristic prompts, not findings.
# AP001 broad catch or swallowed failure in JS/TS
# AP002 JSON.parse at a boundary; check runtime schema validation
# AP003 unchecked `any` type surface
# AP004 timer setup; check cancellation, cleanup, and deterministic tests
# AP005 event listener registration; check matching cleanup
# AP006 postMessage; check target origin and received source/origin/schema
# AP007 environment fallback; check safe default and override semantics
# AP008 network call; check timeout, error classification, and payload validation
# AP009 credential-shaped value in an added line
# AP010 unsafe dynamic evaluation or HTML injection sink
# AP011 focused/skipped test or debugger/console output left in a test
# AP012 wildcard postMessage target origin
# AP013 private host/IP reference or committed local plan path
# AP014 unsafe workflow or shell download/evaluation pattern
#
# Usage: anti_pattern_scan.sh [RANGE] [SUPPRESSIONS_FILE]
# Suppressions TSV: CODE<TAB>path_regex<TAB>owner<TAB>expiry_yyyy-mm-dd<TAB>note

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  cat <<'HELP'
Usage: anti_pattern_scan.sh [RANGE] [SUPPRESSIONS_FILE]
Default range: origin/master...HEAD
Signals prompt manual review; they do not prove a defect or its absence.
Set ADDED_ONLY=1 to scan only added lines (the default also checks file paths).
Suppressions TSV: CODE<TAB>path_regex<TAB>owner<TAB>expiry_yyyy-mm-dd<TAB>note
HELP
  exit 0
fi

RANGE="${1:-origin/master...HEAD}"
SUPPRESSIONS_FILE="${2:-.agents/skills/review/anti-pattern-suppressions.tsv}"

git rev-parse --is-inside-work-tree >/dev/null 2>&1 || { echo "[error] must run inside a git repo" >&2; exit 1; }

CHANGED="$(git diff --name-only --diff-filter=ACMR "$RANGE")"
if [ -z "$CHANGED" ]; then
  echo "[clean] no changed files for range: $RANGE"
  exit 0
fi

signals=0
suppressed=0

is_suppressed() {
  local code="$1" file="$2" sc path_regex owner expiry note
  [ -f "$SUPPRESSIONS_FILE" ] || return 1
  while IFS=$'\t' read -r sc path_regex owner expiry note || [ -n "${sc:-}" ]; do
    [ -z "${sc:-}" ] && continue
    [[ "$sc" =~ ^# ]] && continue
    if { [ "$sc" = "$code" ] || [ "$sc" = "*" ]; } && [[ "$file" =~ ${path_regex:-a^} ]]; then
      printf '%s/%s: %s' "${owner:-unknown}" "${expiry:-unknown}" "${note:-no reason}"
      return 0
    fi
  done < "$SUPPRESSIONS_FILE"
  return 1
}

emit() {
  local code="$1" file="$2" line="$3" message="$4" suppression
  if suppression="$(is_suppressed "$code" "$file")"; then
    suppressed=$((suppressed + 1))
    printf '[suppressed %s] %s:%s %s (%s)\n' "$code" "$file" "$line" "$message" "$suppression"
  else
    printf '[review %s] %s:%s %s\n' "$code" "$file" "$line" "$message"
    signals=$((signals + 1))
  fi
}

# Emit added source lines as `new-line<TAB>text`. Unified zero-context diffs avoid
# attributing pre-existing lines to this change and work with filenames containing spaces.
added_lines() {
  git diff --unified=0 "$RANGE" -- "$1" | awk '
    /^\+\+\+ / { next }
    /^@@ / {
      start=$3
      sub(/^\+/, "", start)
      sub(/,.*/, "", start)
      line=start
      next
    }
    /^\+/ { print line "\t" substr($0, 2); line++; next }
    /^ / { line++ }
  '
}

has() {
  local pattern="$1" text="$2"
  printf '%s\n' "$text" | grep -Eiq -- "$pattern"
}

wildcard_postmessage_lines() {
  git diff --unified=20 "$RANGE" -- "$1" | awk '
    function wildcard_target(call, i, c, quote, escaped, paren, brace, bracket, rest, tail) {
      i = index(call, "(")
      if (!i) return 0
      call = substr(call, i + 1)
      paren = brace = bracket = 0
      quote = escaped = ""
      for (i = 1; i <= length(call); i++) {
        c = substr(call, i, 1)
        if (quote != "") {
          if (escaped) escaped = ""
          else if (c == "\\") escaped = 1
          else if (c == quote) quote = ""
          continue
        }
        if (c == "\"" || c == "\047" || c == "`") { quote = c; continue }
        if (c == "(") paren++
        else if (c == ")") {
          if (paren == 0) return 0
          paren--
        } else if (c == "{") brace++
        else if (c == "}") brace--
        else if (c == "[") bracket++
        else if (c == "]") bracket--
        else if (c == "," && paren == 0 && brace == 0 && bracket == 0) {
          rest = substr(call, i + 1)
          sub(/^[[:space:]]*/, "", rest)
          if (substr(rest, 1, 3) == "\"*\"" || substr(rest, 1, 3) == "\047*\047") {
            tail = substr(rest, 4)
            sub(/^[[:space:]]*/, "", tail)
            return substr(tail, 1, 1) == "," || substr(tail, 1, 1) == ")"
          }
          return 0
        }
      }
      return 0
    }
    /^\+\+\+ / { next }
    /^--- / { next }
    /^@@ / {
      start=$3
      sub(/^\+/, "", start)
      sub(/,.*/, "", start)
      current_line=start
      next
    }
    /^-/ { next }
    /^\+/ {
      added=1
      current=substr($0, 2)
    }
    /^ / {
      added=0
      current=substr($0, 2)
    }
    !/^\+/ && !/^ / { next }
    {
      if (!inside && current ~ /postMessage[[:space:]]*\(/) {
        inside=1
        call=current
        call_start=current_line
        call_changed=added
        depth=0
      } else if (inside) {
        call=call " " current
        if (added) call_changed=1
      }
      if (inside) {
        count_text=current
        depth += gsub(/\(/, "", count_text)
        count_text=current
        depth -= gsub(/\)/, "", count_text)
        if (depth <= 0) {
          if (call_changed && wildcard_target(call)) print call_start
          inside=0
        }
      }
      current_line++
    }
  '
}

is_js_ts() { [[ "$1" =~ \.(c|m)?(j|t)sx?$ ]]; }
is_test_path() { [[ "$1" =~ (^|/)(__tests__|tests?)(/|$)|(^|/)[^/]*(\.test|\.spec)\.(c|m)?(j|t)sx?$ ]]; }
is_workflow_or_shell() { [[ "$1" =~ ^\.github/workflows/.*\.ya?ml$|\.sh$ ]]; }

# File-path gate catches local planning artifacts before reading their contents.
while IFS= read -r path; do
  if [[ "$path" == plans/* ]]; then emit AP013 "$path" 1 "local planning artifacts must not be committed"; fi
done <<< "$CHANGED"

while IFS= read -r file; do
  [ -f "$file" ] || continue
  while IFS=$'\t' read -r line text; do
    [ -n "${line:-}" ] || continue
    if has 'gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,}|Bearer[[:space:]]+[A-Za-z0-9._~+/-]{20,}' "$text"; then
      emit AP009 "$file" "$line" "credential-shaped value in added content"
    fi
    if has '([.]internal|[.]ts[.]net|[.]local|[.]lan|[.]corp)([:/]|$)|(^|[^0-9])(10|127)[.]([0-9]{1,3}[.]){2}[0-9]{1,3}([^0-9]|$)|(^|[^0-9])169[.]254[.]([0-9]{1,3}[.])?[0-9]{1,3}([^0-9]|$)|(^|[^0-9])172[.](1[6-9]|2[0-9]|3[01])[.]([0-9]{1,3}[.])?[0-9]{1,3}([^0-9]|$)|(^|[^0-9])192[.]168[.]([0-9]{1,3}[.])?[0-9]{1,3}([^0-9]|$)' "$text"; then
      emit AP013 "$file" "$line" "private host reference in added content"
    fi

    if is_js_ts "$file"; then
      if has 'catch[[:space:]]*\([^)]*:[[:space:]]*any|catch[[:space:]]*\([^)]*\)[[:space:]]*\{[[:space:]]*return[[:space:]]*null' "$text"; then
        emit AP001 "$file" "$line" "broad catch or swallowed failure"
      fi
      if has 'JSON[.]parse[[:space:]]*\(' "$text"; then
        emit AP002 "$file" "$line" "JSON parsing: verify runtime schema validation at boundary"
      fi
      if has 'as[[:space:]]+any|:[[:space:]]*any([;,)=]|$)' "$text"; then
        emit AP003 "$file" "$line" "unchecked any type surface"
      fi
      if has 'setTimeout[[:space:]]*\(' "$text"; then
        emit AP004 "$file" "$line" "timer setup: check cancellation, cleanup, and deterministic tests"
      fi
      if has 'addEventListener[[:space:]]*\(' "$text"; then
        emit AP005 "$file" "$line" "listener registration: check matching cleanup"
      fi
      if has 'postMessage[[:space:]]*\(|addEventListener[^;]*message|onmessage[[:space:]]*=' "$text"; then
        emit AP006 "$file" "$line" "message boundary: verify target origin and received source/origin/schema"
      fi
      if has 'process[.]env[.][A-Z0-9_]+[[:space:]]*\|\|' "$text"; then
        emit AP007 "$file" "$line" "environment fallback: verify safe default and override semantics"
      fi
      if has 'axios[.](get|post|put|delete)|fetch[[:space:]]*\(' "$text"; then
        emit AP008 "$file" "$line" "network boundary: check timeout, error classification, and payload validation"
      fi
      if has '(^|[^[:alnum:]_])(eval|new[[:space:]]+Function)[[:space:]]*\(|dangerouslySetInnerHTML|innerHTML[[:space:]]*=|insertAdjacentHTML[[:space:]]*\(' "$text"; then
        emit AP010 "$file" "$line" "dynamic evaluation or HTML sink: verify trusted, escaped input"
      fi
      if is_test_path "$file" && has '([.](only|skip)[[:space:]]*\(|debugger[;[:space:]]|console[.](log|debug)[[:space:]]*\()' "$text"; then
        emit AP011 "$file" "$line" "test focus, skip, debugger, or console output needs review"
      fi
    fi

    if is_workflow_or_shell "$file" && has '(curl|wget)[^|]*[|][[:space:]]*(sh|bash)|eval[[:space:]]+.*[$][(]' "$text"; then
      emit AP014 "$file" "$line" "workflow/shell downloads or evaluates remote content"
    fi
  done < <(added_lines "$file")
  if is_js_ts "$file"; then
    while IFS= read -r wildcard_line; do
      [ -n "$wildcard_line" ] || continue
      emit AP012 "$file" "$wildcard_line" "wildcard target origin exposes a cross-window message"
    done < <(wildcard_postmessage_lines "$file")
  fi
done <<< "$CHANGED"

echo "[summary] signals=$signals suppressed=$suppressed range=$RANGE"
echo "[note] signals are heuristics; inspect each hit and record its disposition"
