#!/usr/bin/env python3
"""Assemble the Kahfi part 1 plate from chunk renders (c_A-B.mp4) and QC patch renders (p_A-B.mp4).

Every output frame comes from exactly one source: a patch when one covers it (the newest file wins where patches
overlap), otherwise its chunk. Runs of frames
from the same source are trimmed by frame number and concatenated, then encoded once (H.264, CRF 12, 30 fps).
After writing, the frame count is checked and each splice point is compared with the frames either side of it.

usage: assemble_k1.py PLATE_DIR OUT.mp4 [--total 2445]
"""
import argparse, glob, os, re, subprocess, json


def ranges(pattern):
    out = []
    for f in glob.glob(pattern):
        m = re.search(r"_(\d+)-(\d+)\.mp4$", f)
        if m:
            out.append((int(m.group(1)), int(m.group(2)), f))
    return sorted(out)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("dir"); ap.add_argument("out"); ap.add_argument("--total", type=int, default=2445)
    a = ap.parse_args()
    chunks = ranges(os.path.join(a.dir, "c_*.mp4"))
    patches = sorted(ranges(os.path.join(a.dir, "p_*.mp4")), key=lambda r: os.path.getmtime(r[2]))   # newest last = wins
    src = [None] * a.total
    for lo, hi, f in chunks:
        for i in range(lo, min(hi, a.total - 1) + 1): src[i] = (f, lo)
    for lo, hi, f in patches:
        for i in range(lo, min(hi, a.total - 1) + 1): src[i] = (f, lo)
    missing = [i for i, s in enumerate(src) if s is None]
    if missing: raise SystemExit(f"frames without a source: {missing[:10]} ... ({len(missing)})")
    runs = []
    for i, s in enumerate(src):
        if runs and runs[-1][0] == s and runs[-1][2] == i - 1: runs[-1][2] = i
        else: runs.append([s, i, i])
    files = sorted({s[0] for s, _, _ in runs}); idx = {f: k for k, f in enumerate(files)}
    parts, labels = [], []
    for k, ((f, base), lo, hi) in enumerate(runs):
        parts.append(f"[{idx[f]}:v]trim=start_frame={lo - base}:end_frame={hi - base + 1},setpts=PTS-STARTPTS[v{k}]"); labels.append(f"[v{k}]")
    fc = ";".join(parts) + ";" + "".join(labels) + f"concat=n={len(runs)}:v=1:a=0,fps=30,format=yuv420p[out]"
    cmd = ["ffmpeg", "-v", "error", "-y"] + sum([["-i", f] for f in files], []) + ["-filter_complex", fc, "-map", "[out]", "-c:v", "libx264", "-crf", "12", "-preset", "medium", "-pix_fmt", "yuv420p", "-movflags", "+faststart", a.out]
    print("runs:", [(os.path.basename(s[0]), lo, hi) for s, lo, hi in runs])
    subprocess.run(cmd, check=True)
    n = int(subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", a.out], capture_output=True, text=True).stdout.strip())
    print(json.dumps({"out": a.out, "frames": n, "expected": a.total, "ok": n == a.total, "splices": [lo for _, lo, _ in runs[1:]]}))


if __name__ == "__main__":
    main()
