#!/usr/bin/env bash
# Behavioral test for the model-guard PreToolUse hook on the Agent tool.
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/../.." && pwd)
HOOK="$ROOT/plugins/model-guard/hooks/agent-model-guard.sh"

TMP=$(mktemp -d "${TMPDIR:-/tmp}/bg_hook.XXXXXX")
trap 'rm -rf "$TMP"' EXIT

fail=0
check() { # label expect(deny|allow) payload [env assignment]
  local label="$1" expect="$2" payload="$3" envs="${4:-}" out rc
  # shellcheck disable=SC2086
  out=$(printf '%s' "$payload" | env HOME="$TMP" $envs sh "$HOOK") && rc=0 || rc=$?
  if [ "$rc" -ne 0 ]; then
    echo "  FAIL $label (exit $rc)"; fail=1; return
  fi
  if [ "$expect" = deny ]; then
    if printf '%s' "$out" | grep -q '"permissionDecision":"deny"' \
      && printf '%s' "$out" | grep -q 'claude-opus-4-8'; then
      echo "  ok   $label (denied)"
    else
      echo "  FAIL $label (expected deny, got: ${out:-<empty>})"; fail=1
    fi
  elif [ -z "$out" ]; then
    echo "  ok   $label (allowed, silent)"
  else
    echo "  FAIL $label (expected silent allow, got: $out)"; fail=1
  fi
}

agent() { printf '{"tool_name":"Agent","tool_input":{"model":"%s","prompt":"x"}}' "$1"; }

echo "model-guard: Agent model guard"
check "opus alias" deny "$(agent opus)"
check "Opus mixed case" deny "$(agent Opus)"
check "fable alias" deny "$(agent fable)"
check "claude-opus-5-5" deny "$(agent claude-opus-5-5)"
check "claude-opus-5-5[1m]" deny "$(agent 'claude-opus-5-5[1m]')"
check "claude-fable-5-2" deny "$(agent claude-fable-5-2)"
check "sonnet" allow "$(agent sonnet)"
check "haiku" allow "$(agent haiku)"
check "claude-opus-4-8" allow "$(agent claude-opus-4-8)"
check "no model field" allow '{"tool_name":"Agent","tool_input":{"prompt":"x"}}'
check "override blocks sonnet" deny "$(agent sonnet)" "BUDGET_GUARD_BLOCKED_MODELS=sonnet"
check "override releases opus" allow "$(agent opus)" "BUDGET_GUARD_BLOCKED_MODELS=haiku"
check "override prefix entry" deny "$(agent claude-haiku-5-5)" "BUDGET_GUARD_BLOCKED_MODELS=claude-haiku*"
check "override prefix does not overmatch" allow "$(agent claude-opus-4-8)" "BUDGET_GUARD_BLOCKED_MODELS=claude-haiku*"
check "bad JSON fails open" allow 'not json at all'
check "empty stdin fails open" allow ''
check "model not a string fails open" allow '{"tool_input":{"model":5}}'

out=$(agent sonnet | env HOME="$TMP" BUDGET_GUARD_BLOCKED_MODELS='sonnet claude-opus-*' sh "$HOOK")
if printf '%s' "$out" | node -e '
const assert = require("node:assert/strict");
const {permissionDecision, permissionDecisionReason} =
  JSON.parse(require("node:fs").readFileSync(0, "utf8")).hookSpecificOutput;
assert.equal(permissionDecision, "deny");
assert.match(permissionDecisionReason, /Use haiku/);
assert.doesNotMatch(permissionDecisionReason, /Use sonnet|claude-opus-4-8|Opus 5.5/);
'; then
  echo "  ok   override suggests only unblocked models"
else
  echo "  FAIL override recommends a blocked or unrelated model"; fail=1
fi

# Missing node: fail open with no output.
mkdir -p "$TMP/empty"
if out=$(printf '%s' "$(agent opus)" | env PATH="$TMP/empty" /bin/sh "$HOOK") && [ -z "$out" ]; then
  echo "  ok   missing node fails open"
else
  echo "  FAIL missing node (got: ${out:-<empty>})"; fail=1
fi

exit "$fail"
