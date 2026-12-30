#!/usr/bin/env bash
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT"
node --test tests/policy.test.cjs tests/deps.test.cjs tests/workspace_skills.test.cjs tests/dungeon_master_test.cjs tests/skill_craft_check_test.cjs tests/nonfiction_evidence_test.cjs
bash tests/validate_marketplace.sh
bash tests/deps_install_test.sh
bash tests/install_test.sh
bash tests/printable_parts_test.sh
bash tests/roadmap_test.sh
bash tests/model-guard/hook_test.sh
node --test tests/orca-housekeeping/policy.test.cjs
bash plugins/roadmap/skills/roadmap/scripts/python.sh tests/orca-housekeeping/precheck_test.py
bash tests/presentation_test.sh
for script in scripts/check.sh scripts/install-skills.sh tests/install_test.sh \
  tests/validate_marketplace.sh tests/deps_install_test.sh tests/deps_smoke.sh \
  tests/codegraph_smoke.sh tests/printable_parts_test.sh tests/roadmap_test.sh \
  tests/printable-parts/hook_test.sh tests/model-guard/hook_test.sh \
  tests/presentation_test.sh \
  plugins/presentation-superpowers/skills/building-presentations/scripts/render_deck.sh \
  plugins/development-loop/skills/development-loop/scripts/install.sh \
  plugins/roadmap/skills/roadmap/scripts/python.sh; do
  bash -n "$script"
  shellcheck "$script"
done
node --check tests/policy.test.cjs
node --check tests/deps.test.cjs
node --check tests/workspace_skills.test.cjs
node --check scripts/plugin-set.cjs
node --check tests/dungeon_master_test.cjs
node --check tests/skill_craft_check_test.cjs
node --check plugins/skill-craft/skills/skill-testing/scripts/check-skill.cjs
node --check tests/nonfiction_evidence_test.cjs
node --check plugins/nonfiction-superpowers/skills/gathering-evidence/scripts/evidence.cjs
node --check plugins/printable-parts/hooks/guard-printable-mesh.js
git diff --check
printf 'PASS: policy, installer, roadmap, syntax, ShellCheck and whitespace checks\n'
