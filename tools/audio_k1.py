"""Ashabul Kahfi part 1 sound: a wordless vocal hum bed (no instruments), recorded SFX from GitHub (CC0 sfx-kit, CC BY
Oculus Audio Pack 1), synthesised wind / cave tone / far town, and the stems for the HyperFrames edit.

Rules (cartoon-3d-short SKILL.md): no musical instruments; the hum sits ~12 dB under the voice and dips almost to
silence under every Qur'an / hadith quote; SFX sit under the voice with capped peaks; one stretch of near-silence
("Maka Kami tutup telinga mereka"); the voice is never edited. Times come from voice.segments.json and shots_k1.ts.

usage: python audio_k1.py <voice.wav> <voice.segments.json> <sfx_dir> <out_dir>
  -> out_dir/{voice,bed,sfx}.wav (already levelled together to -14 LUFS: place them at volume 1) + mix.wav
"""
import json
import os
import subprocess
import sys

import numpy as np
from scipy.io import wavfile
from scipy.signal import fftconvolve

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", ".claude", "skills", "cartoon-3d-short", "templates", "audio"))
from dsp import SR, ns, rng, lp, hp, bp, fades, pan, st, place, smooth_noise  # noqa: E402
from sfx_gen import breeze, crickets, vox  # noqa: E402

voice_path, seg_path, sfx_dir, out = sys.argv[1:5]
SEG = json.load(open(seg_path))["segments"]
DUR = 2445 / 30
N = ns(DUR)
os.makedirs(out, exist_ok=True)


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).T.astype(float)


def env(points, n=N):
    t = np.arange(n) / SR
    ts, gs = zip(*points)
    g = np.interp(t, ts, gs)
    k = int(0.25 * SR)
    return np.convolve(g, np.ones(k) / k, mode="same")


def reverb(x, rt=2.2, wet=0.35, seed=5):
    rr = rng(seed)
    n = ns(rt)
    ir = lp(rr.standard_normal(n) * np.exp(-6.9 * np.arange(n) / n), 4500)
    ir /= np.sqrt(np.sum(ir ** 2))
    y = np.stack([fftconvolve(x[c], np.roll(ir, 37 * c), mode="full")[: x.shape[1]] for c in range(2)])
    return x * (1 - wet) + y * wet


def rms(x):
    return float(np.sqrt(np.mean(np.square(x)) + 1e-12))


S = lambda i: SEG[i]["start"]  # noqa: E731
E = lambda i: SEG[i]["end"]  # noqa: E731
QUOTES = [(S(i), E(i)) for i in (1, 10, 12, 15, 18)]   # 18:9, 18:10, 18:11, 18:12, the hadith

# ------------------------------------------------------------------ voice
voice = load(voice_path)
vbuf = np.zeros((2, N)); vbuf[:, : min(N, voice.shape[1])] = voice[:, :N]
blk = ns(0.05)
vm = vbuf.mean(0)[: (N // blk) * blk].reshape(-1, blk)
vr = np.sqrt((vm ** 2).mean(1))
V_RMS = float(np.sqrt(np.mean(vr[vr > 10 ** (-40 / 20)] ** 2)))
print(f"voice gated RMS {20 * np.log10(V_RMS):.1f} dBFS")

# ------------------------------------------------------------------ vocal hum bed (closed-mouth "mmm", open fifths)
FORMS = np.array([260.0, 1150.0, 2400.0, 3300.0])


def hum_voice(f0_track, amp, seed):
    n = len(f0_track)
    rr = rng(seed)
    vib = 1 + 0.004 * np.sin(2 * np.pi * (4.6 + rr.uniform(-0.3, 0.3)) * np.arange(n) / SR + rr.uniform(0, 6.28))
    return vox(f0_track * vib, np.tile(FORMS, (n, 1)) * (1 + 0.02 * rr.uniform(-1, 1)), amp, rr, tilt=2.2, breath=0.04, fmax=3000)


C3, G2, A2, F2, D3 = 130.81, 98.0, 110.0, 87.31, 146.83
plan = [(0.0, C3), (9.7, A2), (18.6, F2 * 1.5), (25.6, C3), (39.3, G2), (48.0, A2), (58.5, C3), (70.1, F2 * 1.5), (77.3, C3)]
roots = np.array([next(f for t0, f in reversed(plan) if t >= t0) for t in np.arange(0, DUR, 0.01)])
tt_all = np.arange(N) / SR
root = np.interp(tt_all, np.arange(len(roots)) * 0.01, roots)
k = int(0.8 * SR)
root = np.exp(np.convolve(np.log(root), np.ones(k) / k, mode="same"))
hum = np.zeros((2, N))
for i, (mult, p, seed) in enumerate([(1.0, -0.35, 21), (1.5, 0.35, 22), (2.0, -0.1, 23), (1.0, 0.25, 24)]):
    a = 0.6 + 0.4 * (0.5 + 0.5 * smooth_noise(N, rng(seed + 50), 0.1))
    hum += pan(hum_voice(root * mult * (1 + 0.0015 * i), a, seed), p)
hum = reverb(hp(hum, 70), rt=3.2, wet=0.5)
pts = [(0, 0.0), (1.0, 0.75)]
for a, b in QUOTES:
    pts += [(a - 0.4, 0.75), (a + 0.3, 0.05), (b - 0.2, 0.05), (b + 0.6, 0.75)]
pts += [(39.4, 0.75), (40.6, 0.0), (47.9, 0.0), (49.5, 0.75)]       # the silence of the sleep, then back
pts += [(DUR - 1.4, 0.7), (DUR, 0.0)]
pts.sort()
hum *= env(pts)
hum *= (V_RMS * 10 ** (-12 / 20)) / rms(hum[:, ns(1): ns(QUOTES[0][0])])

# ------------------------------------------------------------------ SFX
sfx = {n: np.zeros((2, N)) for n in ["wind", "night", "steps", "cave", "air", "town"]}
F = lambda name: load(os.path.join(sfx_dir, name))  # noqa: E731


def span(stem, a, b, x, gain=1.0, fin=0.4, fout=0.6):
    x = st(x)
    if x.shape[1] < ns(b - a):
        x = np.tile(x, (1, int(np.ceil(ns(b - a) / x.shape[1]))))
    x = x[:, : ns(b - a)]
    ramp = np.concatenate([np.linspace(0, 1, ns(fin)), np.ones(max(0, x.shape[1] - ns(fin) - ns(fout))), np.linspace(1, 0, ns(fout))])[: x.shape[1]]
    place(sfx[stem], x * ramp, a, gain)


# wind over the range (synthesised): night, the time-lapses, the climb, the crane shots, the closing
for a, b, lvl, cut in [(0, 9.8, 0.8, 600), (9.6, 15.1, 1.0, 900), (14.9, 18.7, 0.8, 700), (18.5, 22.9, 0.5, 400), (22.7, 32.4, 0.9, 800),
                       (39.3, 44.0, 0.45, 500), (47.8, 56.1, 1.0, 1000), (56.0, 66.8, 0.8, 1100), (77.2, DUR, 0.8, 700)]:
    span("wind", a, b, breeze(b - a, rng(int(a * 10) + 3), 1.0, 0.3, cut), lvl, 0.5, 0.8)
# night insects (Oculus night ambience): the opening, the sleep falling into night, the town at night
night = F("AMBForst_Night_LOOP_01.ogg")
for a, b, lvl in [(0, 9.9, 0.9), (43.0, 47.9, 0.6), (70.1, 77.4, 1.0)]:
    span("night", a, b, night[:, ns(a % 30):], lvl, 0.8, 1.0)
# footsteps on dirt (Oculus): three walkers out of step, a little louder on the climb; they stop inside the cave
steps = [F(f"FEETHmn_ShoeDirtWalk_OS_0{i}.ogg") for i in range(1, 6)]
r = rng(9)
for a, b, base in [(15.0, 18.6, 0.6), (25.6, 31.2, 0.9)]:
    for w, (off, cad, p) in enumerate([(0.0, 0.56, -0.25), (0.21, 0.6, 0.3), (0.37, 0.58, 0.05)]):
        t = a + off
        while t < b - 0.3:
            s = steps[int(r.integers(0, 5))] * r.uniform(0.7, 1.0) * base * (0.8 if w else 1.0)
            place(sfx["steps"], pan(s.mean(0), p), t, 1.0)
            t += cad * r.uniform(0.95, 1.05)
cloth = [F("CLOTHMvmt_ClothingMovement_OS_01.ogg"), F("CLOTHMvmt_ClothingMovement_OS_02.ogg")]
for t, i, g in [(31.5, 0, 0.6), (32.0, 1, 0.45), (66.9, 1, 0.35)]:
    place(sfx["steps"], cloth[i], t, g)
# inside the cave: a low room tone and a few drips (CC0)
drip = F("props-drip.wav")
nr = ns(1.0)
for a, b in [(32.3, 40.0), (66.7, 70.2)]:
    tone = lp(rng(int(a)).standard_normal(ns(b - a)), 180) * 3.0
    span("cave", a, b, reverb(st(tone), 2.6, 0.5), 1.0, 0.6, 0.8)
for t, g, p in [(8.6, 0.35, 0.2), (34.1, 0.8, -0.3), (37.4, 0.55, 0.35), (67.8, 0.7, -0.2), (79.9, 0.45, 0.1)]:
    place(sfx["cave"], reverb(pan(drip.mean(0), p), 1.8, 0.45), t, g)
# camera moves: soft whooshes on the big glides (CC0), a reverse whoosh into the years, a low rumble under time-lapses
wslow, wmed, rev, rum = F("whoosh-slow-soft.wav"), F("whoosh-medium-soft.wav"), F("reverse-whoosh-long-soft.wav"), F("bass-rumble-long.wav")
for t, x, g in [(9.55, wslow, 0.7), (22.75, wslow, 0.8), (56.0, wmed, 0.6), (77.25, wslow, 0.5)]:
    place(sfx["air"], x, t, g)
place(sfx["air"], rev, 48.0 - rev.shape[1] / SR + 0.05, 0.8)
place(sfx["air"], fades(rum, 0.5, 1.5), 10.0, 0.5)
place(sfx["air"], fades(rum, 0.5, 1.5), 49.0, 0.6)
place(sfx["air"], fades(rev, 0.05, 0.3), DUR - 1.6, 0.5)
# the town at night: a far traffic hum (synthesised)
nc = ns(77.4 - 70.0)
tw = hp(lp(np.cumsum(rng(76).standard_normal(nc)) / 300, 380), 40)
span("town", 70.0, 77.4, np.stack([tw, np.roll(tw, 400)]), 1.0, 0.7, 0.9)

# ------------------------------------------------------------------ levels and stems
target = {"wind": -22, "night": -23, "steps": -13, "cave": -24, "air": -16, "town": -24}
qd = [(0, 1.0)]
for a, b in QUOTES:
    qd += [(a - 0.2, 1.0), (a + 0.3, 0.5), (b - 0.2, 0.5), (b + 0.4, 1.0)]
qd += [(40.4, 1.0), (41.4, 0.15), (47.6, 0.15), (48.2, 1.0), (DUR, 1.0)]   # the silence of "Kami tutup telinga mereka"
qd.sort()
quote_duck = env(qd)
sfx_sum = np.zeros((2, N))
for name, x in sfx.items():
    act = np.abs(x).max(0) > 1e-4
    if not act.any():
        continue
    if name in ("steps", "air"):
        g = (V_RMS * 10 ** (target[name] / 20) * 4) / (np.max(np.abs(x)) + 1e-9)
    else:
        g = (V_RMS * 10 ** (target[name] / 20)) / rms(x[:, act])
    y = np.clip(x * g * quote_duck, -V_RMS * 2.1, V_RMS * 2.1)
    sfx_sum += y
mix = vbuf + hum + sfx_sum
tmp = os.path.join(out, "mix_pre.wav")
wavfile.write(tmp, SR, mix.T.astype(np.float32))
m = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", tmp, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
lufs = float([ln for ln in m.splitlines() if ln.strip().startswith("I:")][-1].split()[1])
gain = 10 ** ((-14 - lufs) / 20)
os.remove(tmp)
lim = 10 ** (-1.5 / 20)
soft = lambda x: np.where(np.abs(x) > lim * 0.9, np.sign(x) * (lim * 0.9 + (lim * 0.1) * np.tanh((np.abs(x) - lim * 0.9) / (lim * 0.1))), x)  # noqa: E731
for name, x in [("voice", vbuf), ("bed", hum), ("sfx", sfx_sum)]:
    wavfile.write(os.path.join(out, f"{name}.wav"), SR, (np.clip(x * gain, -1, 1).T * 32767).astype(np.int16))
mixed = soft(mix * gain)
wavfile.write(os.path.join(out, "mix.wav"), SR, (np.clip(mixed, -1, 1).T * 32767).astype(np.int16))
print(f"mix: pre {lufs:.1f} LUFS -> -14 (gain {20 * np.log10(gain):+.1f} dB), {DUR:.2f} s, peak {20 * np.log10(np.max(np.abs(mixed))):.1f} dBFS")
