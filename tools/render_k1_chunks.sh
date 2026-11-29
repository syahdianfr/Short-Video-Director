#!/usr/bin/env bash
# Render the Ashabul Kahfi part 1 plate at 2K (1440x2560) in chunks, each in a fresh browser.
# Why chunks: one long SwiftShader tab grew until the browser crashed (~1700 frames), and a crash lost the whole file.
# Why concurrency 2: SwiftShader already uses every core; 2 tabs only hide the per-frame JS/IO gaps (bench: 1 tab 176 s,
# 2 tabs 163 s, 4 tabs 165 s for 40 frames at 2K).
# Usage: tools/render_k1_chunks.sh [bundle_dir] [out_dir]   (re-run to resume: finished chunks are skipped)
set -u
cd "$(dirname "$0")/.."
BUNDLE=${1:-out/kahfi01/bundle}
OUT=${2:-out/kahfi01/plate}
CHROME=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
mkdir -p "$OUT"
if [ ! -f "$BUNDLE/index.html" ]; then npx remotion bundle src/sandboxes/kahfi01/index.tsx --out-dir "$BUNDLE" > "$OUT/bundle.log" 2>&1 || exit 1; fi
CHUNKS="0-349 350-699 700-1049 1050-1399 1400-1749 1750-2099 2100-2444"
for r in $CHUNKS; do
  f="$OUT/c_${r}.mp4"
  [ -s "$f" ] && { echo "skip $r"; continue; }
  for attempt in 1 2; do
    echo "render $r (attempt $attempt) $(date -u +%H:%M:%S)"
    npx remotion render "$BUNDLE" K1-2K "$OUT/tmp_${r}.mp4" --frames="$r" --concurrency=2 --muted --codec=h264 --crf=14 \
      --jpeg-quality=95 --browser-executable="$CHROME" --gl=swangle --timeout=900000 > "$OUT/log_${r}.txt" 2>&1 \
      && mv "$OUT/tmp_${r}.mp4" "$f" && break
    echo "failed $r: $(tail -c 300 "$OUT/log_${r}.txt")"
  done
done
echo "done $(date -u +%H:%M:%S)"
ls -la "$OUT"/c_*.mp4
