#!/usr/bin/env bash
# Runs the budget-guard checks: the Agent model guard hook (POSIX sh plus node)
# and the orchestrator handoff precheck (Python stdlib).
# Every run uses a temporary HOME; nothing calls the orca CLI or touches ~/.claude.
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT"

status=0

echo "budget-guard: PreToolUse hook behavior"
if command -v node >/dev/null 2>&1; then
  bash tests/budget-guard/hook_test.sh || status=1
else
  echo "  SKIP: node not found"
fi

echo
echo "budget-guard: handoff precheck"
if command -v python3 >/dev/null 2>&1; then
  python3 tests/budget-guard/precheck_test.py || status=1
else
  echo "  SKIP: python3 not found"
fi

exit "$status"
