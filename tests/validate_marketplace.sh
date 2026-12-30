#!/usr/bin/env bash
# Run `claude plugin validate --strict` on the marketplace and on every own plugin.
# shellcheck disable=SC2016
# Claude Code reserves names that start with "claude-" for Anthropic, so the validator
# rejects the re-export entries for Anthropic's own plugins (claude-md-management,
# claude-security) although installing them works. Those exact errors are allowed and
# listed here; any other error fails. Skipped when the claude CLI is absent.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT"
ALLOWED_RESERVED="claude-md-management claude-security"
if ! command -v claude >/dev/null 2>&1; then
  if [ -n "${CI:-}" ]; then echo "FAIL: claude CLI not found in CI; validation cannot run" >&2; exit 1; fi
  echo "SKIP: claude CLI not found; marketplace validation NOT run"
  exit 0
fi
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
run_validate() {
  env -i HOME="$scratch" PATH="$PATH" sh -c '[ "$HOME" = "$1" ] || exit 1; shift; exec "$@"' sandbox "$scratch" claude plugin validate "$@"
}
out=$(run_validate . --strict 2>&1 || true)
errors=$(printf '%s\n' "$out" | grep '❯' || true)
unexpected=0
while IFS= read -r line; do
  [ -n "$line" ] || continue
  name=$(printf '%s' "$line" | sed -n 's/.*Plugin name "\([^"]*\)" is reserved.*/\1/p')
  case " $ALLOWED_RESERVED " in
    *" $name "*) [ -n "$name" ] && continue ;;
  esac
  printf 'unexpected validation error: %s\n' "$line" >&2
  unexpected=1
done <<<"$errors"
[ "$unexpected" -eq 0 ] || exit 1
for dir in plugins/*/; do
  if ! run_validate "$dir" --strict >/dev/null 2>&1; then
    echo "plugin failed claude plugin validate --strict: $dir" >&2
    exit 1
  fi
done
echo "PASS: marketplace and plugins validate (reserved-name exceptions: $ALLOWED_RESERVED)"
