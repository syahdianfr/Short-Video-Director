#!/usr/bin/env python3
"""Per-frame QC of a rendered Kahfi part 1 plate (or a chunk of it).

For every frame: mean luma, frame-to-frame change, share of clipped pixels. Flags
  - near-black frames (mean luma < 8) outside the closing fade,
  - jumps: a change > 3x its local median and > 6 that is not on a known cut,
  - frozen runs: >= 12 identical frames where the camera should move,
  - clipped frames: > 25 % of pixels at 250+.
Also writes contact sheets (one thumbnail every `--every` frames, frame numbers burnt in).

usage: qc_k1.py video.mp4 --start FIRST_FRAME --out DIR [--every 15]
"""
import argparse, json, subprocess, os
import numpy as np
from PIL import Image, ImageDraw

CUTS = [117, 290, 449, 557, 683, 767, 968, 1180, 1440, 1680, 1756, 2000, 2103, 2318]
TOTAL = 2445


def frames(path, w, h):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    n = w * h * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n:
            break
        yield np.frombuffer(b, np.uint8).reshape(h, w, 3)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video"); ap.add_argument("--start", type=int, default=0); ap.add_argument("--out", required=True)
    ap.add_argument("--every", type=int, default=15)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    W, H, TW, TH = 144, 256, 162, 288
    means, clip, thumbs, prev, diffs = [], [], [], None, []
    for i, fr in enumerate(frames(a.video, W, H)):
        f = a.start + i
        lum = (fr.astype(np.float32) * [0.2126, 0.7152, 0.0722]).sum(-1)
        means.append(float(lum.mean())); clip.append(float((lum > 250).mean()))
        diffs.append(0.0 if prev is None else float(np.abs(lum - prev).mean()))
        prev = lum
        if f % a.every == 0:
            im = Image.fromarray(fr).resize((TW, TH)); d = ImageDraw.Draw(im)
            d.rectangle([0, 0, 52, 14], fill=(0, 0, 0)); d.text((3, 2), str(f), fill=(255, 255, 0))
            thumbs.append(im)
    n = len(means); d = np.array(diffs)
    med = np.array([np.median(d[max(1, i - 15):i + 16]) if i else 0 for i in range(n)])
    near_cut = lambda f: any(abs(f - c) <= 7 for c in CUTS)
    issues = []
    for i in range(n):
        f = a.start + i
        if means[i] < 8 and f < TOTAL - 18: issues.append({"frame": f, "kind": "black", "mean": round(means[i], 1)})
        if i and d[i] > max(3 * med[i], 6) and not near_cut(f): issues.append({"frame": f, "kind": "jump", "diff": round(float(d[i]), 1), "local": round(float(med[i]), 2)})
        if clip[i] > 0.25: issues.append({"frame": f, "kind": "clipped", "share": round(clip[i], 2)})
    run = 0
    for i in range(1, n):
        run = run + 1 if d[i] < 0.02 else 0
        if run == 12: issues.append({"frame": a.start + i - 11, "kind": "frozen12"})
    rep = {"video": a.video, "start": a.start, "frames": n, "mean_luma": [round(m, 1) for m in means], "diff": [round(x, 2) for x in diffs], "issues": issues}
    json.dump(rep, open(os.path.join(a.out, f"qc_{a.start}.json"), "w"))
    per = 10
    for s in range(0, len(thumbs), per * 4):
        chunk = thumbs[s:s + per * 4]; rows = (len(chunk) + per - 1) // per
        sheet = Image.new("RGB", (TW * per, TH * rows))
        for k, im in enumerate(chunk): sheet.paste(im, ((k % per) * TW, (k // per) * TH))
        sheet.save(os.path.join(a.out, f"sheet_{a.start + s * a.every:04d}.jpg"), quality=86)
    print(json.dumps({"frames": n, "issues": issues[:80], "n_issues": len(issues), "luma_min": round(min(means), 1), "luma_max": round(max(means), 1)}))


if __name__ == "__main__":
    main()
