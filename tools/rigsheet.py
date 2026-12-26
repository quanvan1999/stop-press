"""Ghép thử mọi thân của một nhân vật để soi chỗ nối cổ. Dùng: python tools/rigsheet.py <tên> <ảnh ra.jpg>"""
import json, sys
from PIL import Image
who, out = sys.argv[1:3]
r = json.load(open('src/content/rig.json'))[who]; ids = sorted(r['bodies']); W = Image.new('RGB', (len(ids) * 240, 560), '#e6e0d0')
for n, i in enumerate(ids):
    mood = ['neutral', 'up', 'down'][n % 3]; j, hj = r['bodies'][i], r['heads'][mood]
    b, k, h = (Image.open(f'public/art/{who}_{p}.webp') for p in (f'body_{i}', f'body_{i}_back', f'head_{mood}'))
    # Vẽ y như src/gfx/figure.ts: lòng cổ, đầu xoay quanh điểm nối, thân áo.
    c = Image.new('RGBA', b.size, '#e6e0d0'); c.alpha_composite(k)
    h = h.resize((round(h.width * j['scale']), round(h.height * j['scale']))); px, py = j['x'] * b.width, j['y'] * b.height
    L = Image.new('RGBA', b.size); L.paste(h, (round(px - hj['x'] * h.width), round(py - hj['y'] * h.height))); L = L.rotate(-j['tilt'], center=(px, py), resample=Image.BICUBIC)
    c.alpha_composite(L); c.alpha_composite(b)
    q = c.crop((int(px - 130), int(py - 190), int(px + 130), int(py + 70))).resize((240, 240), Image.LANCZOS); c.thumbnail((240, 320)); W.paste(c.convert('RGB'), (n * 240, 0)); W.paste(q.convert('RGB'), (n * 240, 320))
W.save(out, quality=92)
