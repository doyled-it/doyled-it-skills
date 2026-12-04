#!/usr/bin/env bash
# Runs the presentation-superpowers deterministic checks: the deck linter and
# the render script (fixture decks are built with python-pptx at test time).
# Needs uv. The real-render smoke test skips cleanly when soffice or pdftoppm
# is absent; everything else must pass.
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
cd "$ROOT"

if ! command -v uv >/dev/null 2>&1; then
  echo "presentation tests need uv (https://docs.astral.sh/uv/)" >&2
  exit 1
fi

echo "presentation-superpowers: lint_deck.py and render_deck.sh"
uv run --with python-pptx python tests/presentation/lint_test.py
