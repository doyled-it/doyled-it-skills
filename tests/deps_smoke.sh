#!/usr/bin/env bash
# Network smoke for the marketplace's real upstream sources. Not part of scripts/check.sh.
# shellcheck disable=SC2016
# Runs the real claude and codex CLIs under an isolated HOME (printed first), never the
# real one. Usage: tests/deps_smoke.sh [--check-upstream] [--bad-path]
#   default          install every own plugin on Claude Code, `codex plugin add` every id
#                    from scripts/plugin-set.cjs on Codex, report one line per plugin
#   --check-upstream clone each upstream repo and assert path, plugin.json name, and the
#                    skill lists in tests/fixtures/dependency-policy.json
#   --bad-path       point one dependency at a missing path and record what happens
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
mode=${1:-install}
scratch=$(mktemp -d)
case "$scratch" in "" | / | "$HOME") echo "no scratch directory" >&2; exit 1 ;; esac
trap 'rm -rf "$scratch"' EXIT
mkdir -p "$scratch/home"
sandbox() {
  env -i HOME="$scratch/home" PATH="$PATH" sh -c '[ "$HOME" = "$1" ] || exit 1; shift; exec "$@"' \
    sandbox "$scratch/home" "$@"
}
echo "HOME=$scratch/home"
case "$mode" in
install)
  sandbox claude plugin marketplace add "$ROOT" >/dev/null
  sandbox codex plugin marketplace add "$ROOT" >/dev/null 2>&1 || { echo "codex marketplace add failed" >&2; exit 1; }
  claude_fail=0; codex_fail=0
  for name in $(node "$ROOT/scripts/plugin-set.cjs" | sed 's/@.*//'); do
    if sandbox claude plugin install "$name@doyled-it-skills" >/dev/null 2>&1; then c=ok; else c=FAIL; claude_fail=1; fi
    if sandbox codex plugin add "$name@doyled-it-skills" >/dev/null 2>&1; then x=ok; else x=FAIL; codex_fail=1; fi
    printf '%-28s claude=%-4s codex=%s\n' "$name" "$c" "$x"
  done
  sandbox claude plugin list 2>&1 | grep -c '❯ .*@doyled-it-skills' | sed 's/^/claude installed: /'
  [ "$claude_fail" -eq 0 ] || exit 1
  [ "$codex_fail" -eq 0 ] || echo "NOTE: some ids failed on Codex (see above); the installer must tolerate them"
  ;;
--check-upstream)
  node - "$ROOT" "$scratch" <<'JS'
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const [root, scratch] = process.argv.slice(2);
const m = JSON.parse(fs.readFileSync(path.join(root, '.claude-plugin/marketplace.json'), 'utf8'));
const pol = JSON.parse(fs.readFileSync(path.join(root, 'tests/fixtures/dependency-policy.json'), 'utf8'));
const clones = new Map();
let bad = 0;
for (const e of m.plugins.filter((p) => typeof p.source !== 'string')) {
  const url = e.source.url;
  if (!clones.has(url)) {
    const dir = path.join(scratch, `clone-${clones.size}`);
    execFileSync('git', ['clone', '--depth', '1', '--quiet', url, dir]);
    clones.set(url, dir);
  }
  const base = path.join(clones.get(url), e.source.path ?? '.');
  const manifestFile = ['.claude-plugin', '.codex-plugin']
    .map((d) => path.join(base, d, 'plugin.json')).find(fs.existsSync);
  const name = manifestFile && JSON.parse(fs.readFileSync(manifestFile, 'utf8')).name;
  const skillsDir = path.join(base, 'skills');
  const skills = fs.existsSync(skillsDir) ? fs.readdirSync(skillsDir).sort() : [];
  const want = (pol.upstream[e.name] ?? []).slice().sort();
  const missing = want.filter((s) => !skills.includes(s));
  const ok = name === e.name && missing.length === 0;
  if (!ok) bad += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${e.name}: manifest name=${name}, skills=${skills.length}` +
    (missing.length ? `, fixture skills missing upstream: ${missing.join(', ')}` : ''));
}
process.exit(bad ? 1 : 0);
JS
  ;;
--bad-path)
  mkdir -p "$scratch/mkt"
  cp -R "$ROOT/.claude-plugin" "$ROOT/plugins" "$scratch/mkt/"
  node - "$scratch/mkt/.claude-plugin/marketplace.json" <<'JS'
const fs = require('node:fs');
const f = process.argv[2];
const m = JSON.parse(fs.readFileSync(f, 'utf8'));
m.plugins.find((p) => p.name === 'text-to-cad').source =
  { source: 'git-subdir', url: 'https://github.com/earthtojake/text-to-cad.git', path: 'no/such/dir' };
fs.writeFileSync(f, JSON.stringify(m, null, 2));
JS
  sandbox claude plugin marketplace add "$scratch/mkt" >/dev/null
  sandbox claude plugin install printable-parts@doyled-it-skills 2>&1 | tail -3 | cut -c1-300 || true
  sandbox claude plugin list 2>&1 | grep -A3 '@doyled-it-skills' | cut -c1-200 || true
  ;;
*) echo "usage: $0 [--check-upstream|--bad-path]" >&2; exit 2 ;;
esac
