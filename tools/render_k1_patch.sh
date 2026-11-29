#!/usr/bin/env bash
# Re-render frame ranges of the part 1 plate after QC fixes (fresh bundle), for splicing by tools/assemble_k1.py.
# Usage: tools/render_k1_patch.sh "280-569 1176-1760" [bundle_dir] [out_dir]
set -u
cd "$(dirname "$0")/.."
RANGES=$1; BUNDLE=${2:-out/kahfi01/bundle_patch}; OUT=${3:-out/kahfi01/plate}
CHROME=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
rm -rf "$BUNDLE"; npx remotion bundle src/sandboxes/kahfi01/index.tsx --out-dir "$BUNDLE" > "$OUT/bundle_patch.log" 2>&1 || exit 1
for r in $RANGES; do
  f="$OUT/p_${r}.mp4"
  for attempt in 1 2; do
    echo "patch $r (attempt $attempt) $(date -u +%H:%M:%S)"
    npx remotion render "$BUNDLE" K1-2K "$OUT/tmp_p_${r}.mp4" --frames="$r" --concurrency=2 --muted --codec=h264 --crf=14 \
      --jpeg-quality=95 --browser-executable="$CHROME" --gl=swangle --timeout=900000 > "$OUT/log_p_${r}.txt" 2>&1 \
      && mv "$OUT/tmp_p_${r}.mp4" "$f" && break
    echo "failed $r: $(tail -c 300 "$OUT/log_p_${r}.txt")"
  done
done
echo "patch done $(date -u +%H:%M:%S)"
