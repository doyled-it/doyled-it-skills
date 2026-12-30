#!/usr/bin/env bash
# Render a .pptx to one PNG per slide so every slide can be inspected.
#
# Usage: render_deck.sh deck.pptx [output-folder]
#
# Needs LibreOffice (soffice) and poppler (pdftoppm). The output folder
# defaults to ./<deck name>-render and must be a dedicated, normal directory
# (not the current directory, not a symbolic link) that is new or empty: the script refuses
# a folder that already holds files and never deletes anything. Images are
# rendered into a staging folder created beside the output folder (same
# filesystem) and published with one directory rename, so the output folder
# appears complete or not at all, and a folder that became non-empty while
# rendering is never overwritten: the rename fails and nothing is touched. The
# published folder is private (mode 0700), for a new or an empty existing output
# folder alike; loosen it afterwards if others need access. PNG names follow
# poppler's page numbering with zero padding for the page count (for example
# slide-1.png for a 9-slide deck, slide-01.png for 10 to 99 slides).
# Hidden slides are exported, so the image count equals the PowerPoint slide
# count and the page number equals the PowerPoint slide number. Set SOFFICE to
# the soffice binary when it is not on PATH (set it to an empty string to skip
# the PATH and app-bundle search). Publishing needs perl or python3.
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
# Lexically strip trailing slash and dot components ("dest/", "dest/.", "dest//")
# before any check, and use this one spelling for the symlink check, the staging
# folder and the final rename. A trailing separator would otherwise make the
# symlink test and the rename follow a symbolic link to its target. Root and the
# current-directory spellings ("/", ".", "./") are kept so they are still caught.
while :; do
  case "$out" in
    /) break ;;
    */)
      out=${out%/}
      [ -n "$out" ] || out=/
      ;;
    */.)
      out=${out%/.}
      [ -n "$out" ] || out=/
      ;;
    *) break ;;
  esac
done
if [ -L "$out" ]; then
  echo "render_deck: output folder $out is a symbolic link." >&2
  echo "  Choose a dedicated, normal directory." >&2
  exit 2
fi
if [ -d "$out" ] && [ "$(cd "$out" && pwd -P)" = "$(pwd -P)" ]; then
  echo "render_deck: output folder $out is the current directory." >&2
  echo "  Choose a dedicated directory for the images." >&2
  exit 2
fi
if [ -e "$out" ] && { [ ! -d "$out" ] || [ -n "$(ls -A "$out")" ]; }; then
  echo "render_deck: output folder $out already exists and is not empty." >&2
  echo "  Give a fresh path so no earlier images are overwritten or mixed in." >&2
  exit 2
fi

if command -v perl >/dev/null 2>&1; then
  publish() { perl -e 'rename($ARGV[0], $ARGV[1]) or do { print STDERR "$!\n"; exit 1 }' "$1" "$2"; }
elif command -v python3 >/dev/null 2>&1; then
  publish() { python3 -c 'import os, sys; os.rename(sys.argv[1], sys.argv[2])' "$1" "$2" 2>&1; }
else
  echo "render_deck: perl or python3 is needed to publish the images." >&2
  exit 3
fi

work=$(mktemp -d)
stage=""
trap 'rm -rf "$work" ${stage:+"$stage"}' EXIT

# A private profile keeps a running LibreOffice from blocking the conversion.
# ExportHiddenSlides keeps hidden slides in the PDF; the default export drops
# them, which would shorten the image set and shift every later slide number.
filter='pdf:impress_pdf_Export:{"ExportHiddenSlides":{"type":"boolean","value":"true"}}'
"$soffice_bin" -env:UserInstallation="file://$work/profile" \
  --headless --convert-to "$filter" --outdir "$work" "$deck" >/dev/null 2>&1 || {
  echo "render_deck: soffice failed to convert $deck" >&2
  exit 4
}
pdf=$(find "$work" -maxdepth 1 -name '*.pdf' | head -n 1)
[ -n "$pdf" ] || {
  echo "render_deck: soffice produced no PDF for $deck" >&2
  exit 4
}

# The staging folder sits beside the output folder so one rename publishes it.
parent=$(dirname "$out")
mkdir -p "$parent"
stage=$(mktemp -d "$parent/.render-stage.XXXXXX")
# The staging folder keeps mktemp's private mode (0700) through rasterization and
# publication, so the published folder is private (0700) whether the output folder
# was absent or existing and empty. Loosen it afterwards if others need access.
pdftoppm -r 110 -png "$pdf" "$stage/slide" || {
  echo "render_deck: pdftoppm failed on $pdf" >&2
  exit 4
}

count=0
for f in "$stage"/slide-*.png; do
  [ -e "$f" ] || continue
  count=$((count + 1))
done
[ "$count" -gt 0 ] || {
  echo "render_deck: pdftoppm produced no images" >&2
  exit 4
}
if command -v pdfinfo >/dev/null 2>&1; then
  pages=$(pdfinfo "$pdf" 2>/dev/null | awk '/^Pages:/ {print $2}')
  if [ -n "$pages" ] && [ "$pages" != "$count" ]; then
    echo "render_deck: expected $pages images but pdftoppm wrote $count" >&2
    exit 4
  fi
fi

# One rename: it succeeds for a missing or empty output folder and fails, without
# touching anything, if the folder became non-empty after the early check.
if ! publish "$stage" "$out" >/dev/null 2>&1; then
  echo "render_deck: could not publish images to $out (it may have been created" >&2
  echo "  or filled while rendering). Nothing was overwritten; use a fresh path." >&2
  exit 4
fi
for f in "$out"/slide-*.png; do
  echo "$f"
done
echo "render_deck: wrote $count slide image(s) to $out" >&2
