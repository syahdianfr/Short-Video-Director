"""Indonesian VO with an open-source VITS model (Wikidepia/indonesian-tts v1.2, Coqui TTS).

Usage (in the TTS venv):
  python tools/tts_id.py <segments.json> <model_dir> <out.wav> [--speaker SU-01899] [--fast 0.92] [--slow 1.05]

segments.json: [{"text": "...", "slow": false, "pause": 0.35, "ph": {"word": "phonemes"}}...]
  - slow: quotes of the Qur'an / hadith are read a little slower (length_scale)
  - pause: silence after the segment, seconds
  - ph: per-segment pronunciation overrides, applied to g2p output by whole word
Writes out.wav (22.05 kHz mono) and out.segments.json with each segment's start/end in seconds.

Licence note: the model weights are NON-COMMERCIAL ("DO NOT USE FOR COMMERCIAL PURPOSES", Wikidepia). Only the
OpenSLR speakers (JV-*/SU-*, crowdsourced volunteers, CC BY-SA 4.0 data) are used; "ardi"/"gadis" were trained on
Azure TTS output and "wibowo" on an audiobook of unclear origin, so they are excluded.
"""
import json, re, sys
import numpy as np
from TTS.utils.synthesizer import Synthesizer
from g2p_id import G2P

EXCLUDED = {"ardi", "gadis", "wibowo"}
# words g2p-id gets wrong in this series (applied to every segment)
GLOBAL_PH = {
    "shallallahu": "sallallahu", "terakhirnya": "təraxirɲa", "mereka": "mərɛka", "ˈmereka": "mərɛka",
    "ashabul": "ashabul", "kahfi": "kahfi", "allah": "allah", "katsir": "katsir",
}

def main():
    seg_path, model_dir, out = sys.argv[1:4]
    arg = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
    spk = arg("--speaker", "SU-01899")
    global FAST, SLOW
    FAST, SLOW = float(arg("--fast", 1.0)), float(arg("--slow", 1.12))  # VITS length_scale: <1 faster
    assert spk not in EXCLUDED, "speaker excluded on provenance grounds"
    syn = Synthesizer(tts_checkpoint=f"{model_dir}/checkpoint.pth", tts_config_path=f"{model_dir}/config.json",
                      tts_speakers_file=f"{model_dir}/speakers.pth", use_cuda=False)
    sr = syn.output_sample_rate
    g2p = G2P()
    segs = json.load(open(seg_path))
    audio, times, t = [], [], 0.0
    for i, s in enumerate(segs):
        ph = g2p(s["text"])
        over = {**GLOBAL_PH, **s.get("ph", {})}
        ph = " ".join(over.get(w.strip(",.?!"), w.strip(",.?!")) + w[len(w.strip(",.?!")):] if w.strip(",.?!") in over else w
                      for w in ph.split(" "))
        ph = ph.replace("g", "ɡ").replace("ʰ", "").replace(":", ",")
        syn.tts_model.length_scale = SLOW if s.get("slow") else FAST
        torch_seed = 1234 + i
        import torch; torch.manual_seed(torch_seed)
        wav = np.array(syn.tts(ph, speaker_name=spk), dtype=np.float32)
        # trim the model's own leading/trailing near-silence so pauses are ours
        nz = np.where(np.abs(wav) > 0.01)[0]
        if len(nz): wav = wav[max(0, nz[0] - int(0.02 * sr)): nz[-1] + int(0.05 * sr)]
        times.append({"i": i, "start": round(t, 3), "end": round(t + len(wav) / sr, 3), "text": s["text"], "ph": ph})
        audio.append(wav); t += len(wav) / sr
        gap = np.zeros(int(s.get("pause", 0.3) * sr), dtype=np.float32)
        audio.append(gap); t += len(gap) / sr
        print(f"{i:2d} {times[-1]['start']:6.2f}-{times[-1]['end']:6.2f} {ph[:70]}", flush=True)
    y = np.concatenate(audio)
    y = y / (np.abs(y).max() + 1e-9) * 0.89
    import scipy.io.wavfile as wf
    wf.write(out, sr, (y * 32767).astype(np.int16))
    json.dump({"sr": sr, "speaker": spk, "duration": round(len(y) / sr, 3), "segments": times},
              open(re.sub(r"\.wav$", "", out) + ".segments.json", "w"), ensure_ascii=False, indent=1)

if __name__ == "__main__":
    main()
