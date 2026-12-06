"""Paper-cut caption cards for the Hattin film, and the ffmpeg graph that slides them in.

Each caption is a cream card with a thin dark cut edge, a pale highlight on the lit (upper-left) edges and a short
warm shadow, the year in terracotta and the line in dark ink, placed inside the all-platform safe box of a 1440x2560
frame (x 160-1184, y 384-1664; formats.md section 5). The cards slide down ~40 px and fade in like a sheet laid on the
page, and slide up out.

    python3 tools/captions.py <out_dir>            -> cap_XX.png + captions.json (timings)
    python3 tools/captions.py <out_dir> --compose <video.mp4> <audio.m4a|mp4> <final.mp4>
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W_FRAME, H_FRAME = 1440, 2560
TOP = 392                      # card top edge, inside the safe box
CARD_W = 880
TITLE_FONT = '/usr/share/fonts/opentype/inter/InterDisplay-ExtraBold.otf'
BODY_FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'

CAPTIONS = [
    (0.9, 10.4, '1099', 'Tentara Salib merebut Yerusalem.'),
    (11.4, 21.4, '88 tahun kemudian', 'Salahuddin al-Ayyubi menyatukan Mesir dan Suriah.'),
    (22.4, 30.3, '4 Juli 1187 · Hattin', 'Pasukan Salib terkepung di bukit kering, jauh dari air.'),
    (30.8, 38.0, 'Kalah telak', 'Kehausan dan terkepung, pasukan Salib hancur. Raja Yerusalem ditawan.'),
    (38.9, 45.2, '2 Oktober 1187', 'Yerusalem kembali ke tangan umat Islam.'),
    (45.6, 51.9, 'Tanpa pembantaian', 'Warga boleh menebus diri dan pergi dengan aman.'),
    (52.6, 59.5, '1291', 'Akka, benteng besar terakhir, jatuh. Perang Salib di Timur berakhir.'),
]


def wrap(draw, text, font, width):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if draw.textlength(t, font=font) <= width: cur = t
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines


def card(title, body, seed):
    rng = np.random.default_rng(seed)
    tf, bf = ImageFont.truetype(TITLE_FONT, 62), ImageFont.truetype(BODY_FONT, 39)
    probe = ImageDraw.Draw(Image.new('RGB', (10, 10)))
    pad = 40
    lines = wrap(probe, body, bf, CARD_W - 2 * pad)
    h = pad + 70 + 12 + len(lines) * 52 + pad - 10
    M = 40                                                    # margin for the shadow
    img = Image.new('RGBA', (CARD_W + 2 * M, h + 2 * M), (0, 0, 0, 0))
    box = (M, M, M + CARD_W, M + h)
    # shadow: short, soft, warm umber, offset away from the light (down-right)
    sh = Image.new('L', img.size, 0); ImageDraw.Draw(sh).rounded_rectangle((box[0] + 9, box[1] + 12, box[2] + 9, box[3] + 12), 14, fill=120)
    sh = sh.filter(ImageFilter.GaussianBlur(11))
    img.paste(Image.new('RGBA', img.size, (70, 36, 12, 255)), (0, 0), sh)
    # the sheet: cream, lighter toward the light, a quiet fibre
    yy, xx = np.mgrid[0:h, 0:CARD_W]
    base = np.array([243, 232, 207], float)
    light = 1.0 + 0.035 * (1 - (xx / CARD_W + yy / h) / 2)
    fib = rng.normal(0, 1, (h // 2 + 1, CARD_W // 2 + 1)); fib = np.kron(fib, np.ones((2, 2)))[:h, :CARD_W]
    fib = np.array(Image.fromarray(((fib * 18) + 128).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)), float) - 128
    sheet = (base[None, None, :] * light[..., None] + fib[..., None] * 0.35).clip(0, 255).astype(np.uint8)
    mask = Image.new('L', (CARD_W, h), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, CARD_W - 1, h - 1), 14, fill=255)
    img.paste(Image.fromarray(sheet, 'RGB'), (M, M), mask)
    d = ImageDraw.Draw(img)
    # a terracotta strip down the left: a glued second layer with its own lip and short shadow
    d.rounded_rectangle((M + 18, M + 22, M + 30, M + h - 22), 6, fill=(150, 70, 44, 255))
    d.line((M + 18, M + 24, M + 18, M + h - 24), fill=(214, 140, 104, 255), width=2)
    # the cut edge: a thin dark-brown line at the silhouette, a pale highlight inside it on the lit edges only
    d.rounded_rectangle(box, 14, outline=(74, 44, 24, 255), width=3)
    d.line((box[0] + 16, box[1] + 4, box[2] - 16, box[1] + 4), fill=(255, 248, 230, 255), width=3)
    d.line((box[0] + 4, box[1] + 16, box[0] + 4, box[3] - 16), fill=(255, 248, 230, 255), width=3)
    # ink: the title in terracotta, the line in dark ink
    x0 = M + pad + 8
    d.text((x0, M + pad - 8), title, font=tf, fill=(164, 64, 40, 255))
    for i, ln in enumerate(lines):
        d.text((x0, M + pad + 70 + 12 + i * 52 - 8), ln, font=bf, fill=(58, 36, 20, 255))
    return img


def build(out):
    os.makedirs(out, exist_ok=True)
    meta = []
    for i, (t0, t1, title, body) in enumerate(CAPTIONS):
        im = card(title, body, 100 + i)
        p = os.path.join(out, f'cap_{i:02d}.png'); im.save(p)
        meta.append({'t0': t0, 't1': t1, 'png': p, 'w': im.width, 'h': im.height})
    json.dump(meta, open(os.path.join(out, 'captions.json'), 'w'), indent=1)
    return meta


def compose(meta, video, audio, final):
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-i', video, '-i', audio]
    parts, last = [], '0:v'
    for i, m in enumerate(meta):
        dur = m['t1'] - m['t0'] + 0.4
        cmd += ['-loop', '1', '-framerate', '24', '-t', f'{dur:.3f}', '-i', m['png']]
        k = i + 2
        parts.append(f"[{k}:v]format=rgba,fade=t=in:st=0:d=0.35:alpha=1,fade=t=out:st={dur - 0.4:.3f}:d=0.35:alpha=1,setpts=PTS-STARTPTS+{m['t0']:.3f}/TB[c{i}]")
        x = (W_FRAME - m['w']) // 2
        y = f"{TOP - 40}-36*pow(max(0\\,1-(t-{m['t0']:.3f})/0.4)\\,2)-30*pow(max(0\\,(t-{m['t1'] - 0.4:.3f})/0.4)\\,2)"
        parts.append(f"[{last}][c{i}]overlay=x={x}:y='{y}':eval=frame:enable='between(t,{m['t0']:.3f},{m['t1']:.3f})'[v{i}]")
        last = f'v{i}'
    graph = ';'.join(parts)
    to709 = 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv'
    graph += f';[{last}]{to709}[vout]'
    cmd += ['-filter_complex', graph, '-map', '[vout]', '-map', '1:a:0', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '17',
            '-g', '12', '-bf', '2', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
            '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', final]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: print(r.stderr[-1500:]); raise SystemExit(1)
    print('->', final)


if __name__ == '__main__':
    out = sys.argv[1]
    meta = build(out)
    if len(sys.argv) > 2 and sys.argv[2] == '--compose':
        compose(meta, sys.argv[3], sys.argv[4], sys.argv[5])
    else:
        print('\n'.join(m['png'] for m in meta))
