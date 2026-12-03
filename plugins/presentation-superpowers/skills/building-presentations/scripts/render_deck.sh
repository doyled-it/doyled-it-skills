#!/usr/bin/env bash
# Render a .pptx to one PNG per slide so every slide can be inspected.
#
# Usage: render_deck.sh deck.pptx [output-folder]
#
# Needs LibreOffice (soffice) and poppler (pdftoppm). The output folder
# defaults to ./<deck name>-render. PNGs are named slide-01.png, slide-02.png,
# and so on. Set SOFFICE to the soffice binary when it is not on PATH (set it
# to an empty string to skip the PATH and app-bundle search).
#
# LibreOffice substitutes fonts it does not have, so text fit is only
# trustworthy for Arial, Calibri, Cambria, Times New Roman and Courier New.
set -euo pipefail

usage() {
  echo "usage: render_deck.sh deck.pptx [output-folder]" >&2
  exit 2
}

[ "$#" -ge 1 ] && [ "$#" -le 2 ] || usage
deck=$1
[ -f "$deck" ] || {
  echo "render_deck: deck not found: $deck" >&2
  exit 2
}

# SOFFICE unset: search PATH, then the macOS app bundle. SOFFICE set (even to
# an empty string): use exactly that, so a caller can pin or disable the search.
soffice_bin=${SOFFICE-}
if [ -z "${SOFFICE+x}" ]; then
  if command -v soffice >/dev/null 2>&1; then
    soffice_bin=soffice
  elif [ -x /Applications/LibreOffice.app/Contents/MacOS/soffice ]; then
    soffice_bin=/Applications/LibreOffice.app/Contents/MacOS/soffice
  fi
fi
if [ -z "$soffice_bin" ]; then
  {
    echo "render_deck: soffice (LibreOffice) is not installed or not on PATH."
    echo "  macOS:  brew install --cask libreoffice"
    echo "  Debian: sudo apt-get install libreoffice-impress"
    echo "  Or set SOFFICE to the soffice binary."
  } >&2
  exit 3
fi
if ! command -v pdftoppm >/dev/null 2>&1; then
  {
    echo "render_deck: pdftoppm (poppler) is not installed or not on PATH."
    echo "  macOS:  brew install poppler"
    echo "  Debian: sudo apt-get install poppler-utils"
  } >&2
  exit 3
fi

name=$(basename "$deck")
name=${name%.*}
out=${2:-./${name}-render}
mkdir -p "$out"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

# A private profile keeps a running LibreOffice from blocking the conversion.
"$soffice_bin" -env:UserInstallation="file://$work/profile" \
  --headless --convert-to pdf --outdir "$work" "$deck" >/dev/null 2>&1 || {
  echo "render_deck: soffice failed to convert $deck" >&2
  exit 4
}
pdf=$(find "$work" -maxdepth 1 -name '*.pdf' | head -n 1)
[ -n "$pdf" ] || {
  echo "render_deck: soffice produced no PDF for $deck" >&2
  exit 4
}

rm -f "$out"/slide-*.png
pdftoppm -r 110 -png "$pdf" "$out/slide"

count=0
for f in "$out"/slide-*.png; do
  [ -e "$f" ] || continue
  echo "$f"
  count=$((count + 1))
done
[ "$count" -gt 0 ] || {
  echo "render_deck: pdftoppm produced no images" >&2
  exit 4
}
echo "render_deck: wrote $count slide image(s) to $out" >&2
