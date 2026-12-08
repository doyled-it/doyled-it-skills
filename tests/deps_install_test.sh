#!/usr/bin/env bash
# Offline install proof under an isolated HOME. Copies this repository's real marketplace
# shellcheck disable=SC2016
# and plugin manifests, replaces each upstream source with a local stand-in plugin of the
# same name, installs every own plugin with the real claude CLI, and checks that Claude
# Code pulled in exactly the dependencies scripts/plugin-set.cjs predicts and that each
# upstream plugin is installed once. The real upstream sources are covered by
# tests/deps_smoke.sh (network). Skipped when the claude CLI is absent.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
if ! command -v claude >/dev/null 2>&1; then
  if [ -n "${CI:-}" ]; then echo "FAIL: claude CLI not found in CI; install proof cannot run" >&2; exit 1; fi
  echo "SKIP: claude CLI not found; install proof NOT run, so dependency installation is unproven here"
  exit 0
fi
scratch=$(mktemp -d)
case "$scratch" in "" | / | "$HOME") echo "no scratch directory" >&2; exit 1 ;; esac
trap 'rm -rf "$scratch"' EXIT
mkdir -p "$scratch/home" "$scratch/mkt"
cp -R "$ROOT/.claude-plugin" "$ROOT/plugins" "$scratch/mkt/"
node - "$scratch/mkt" <<'JS'
const fs = require('node:fs');
const path = require('node:path');
const dir = process.argv[2];
const file = path.join(dir, '.claude-plugin', 'marketplace.json');
const m = JSON.parse(fs.readFileSync(file, 'utf8'));
for (const p of m.plugins) {
  if (typeof p.source === 'string') continue;
  const rel = `./standins/${p.name}`;
  fs.mkdirSync(path.join(dir, rel, '.claude-plugin'), { recursive: true });
  fs.writeFileSync(path.join(dir, rel, '.claude-plugin', 'plugin.json'), JSON.stringify({
    name: p.name, version: '1.0.0', description: `stand-in for ${p.name}`,
    author: { name: 'stand-in' },
  }));
  p.source = rel;
}
fs.writeFileSync(file, JSON.stringify(m, null, 2));
JS
claude_run() {
  env -i HOME="$scratch/home" PATH="$PATH" sh -c '[ "$HOME" = "$1" ] || exit 1; shift; exec "$@"' \
    sandbox "$scratch/home" claude "$@"
}
echo "HOME=$scratch/home"
claude_run plugin marketplace add "$scratch/mkt" >/dev/null
expected=$(node "$ROOT/scripts/plugin-set.cjs" --json development-loop | node -e '
  const o = JSON.parse(require("fs").readFileSync(0, "utf8"));
  console.log(o.plugins.map((p) => p.name).filter((n) => n !== "development-loop").sort().join(", "));')
[ -n "$expected" ] || { echo "FAIL: plugin-set predicted no dependencies" >&2; exit 1; }
out=$(claude_run plugin install development-loop@doyled-it-skills 2>&1)
printf '%s\n' "$out" | tail -1
got=$(printf '%s' "$out" | sed -n 's/.*(+ [0-9]* dependenc[a-z]*: \(.*\)).*/\1/p' |
  tr ',' '\n' | sed 's/^ *//' | sort | paste -sd, - | sed 's/,/, /g')
if [ "$got" != "$expected" ]; then
  echo "FAIL: development-loop pulled [$got], plugin-set predicted [$expected]; install output:" >&2
  printf '%s\n' "$out" >&2
  exit 1
fi
for name in $(node "$ROOT/scripts/plugin-set.cjs" | sed 's/@.*//'); do
  claude_run plugin install "$name@doyled-it-skills" >/dev/null 2>&1 || {
    echo "FAIL: install $name" >&2; exit 1; }
done
list=$(claude_run plugin list 2>&1)
for name in $(node "$ROOT/scripts/plugin-set.cjs" | sed 's/@.*//'); do
  n=$(printf '%s\n' "$list" | grep -c "❯ $name@doyled-it-skills" || true)
  if [ "$n" -ne 1 ]; then
    echo "FAIL: $name is installed $n times, expected once" >&2; exit 1
  fi
done
echo "PASS: install pulled the predicted dependencies and each plugin is installed once"
