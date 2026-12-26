"""Tách chiếc điện thoại thành hai lớp, để ống nghe nhấc lên được khi người chơi bắt máy.
Dùng: python tools/phone.py     đọc public/art/prop_phone.webp, ghi prop_phone_base.webp và prop_phone_handset.webp"""
from PIL import Image, ImageChops, ImageDraw, ImageFilter
ART = 'public/art/'
src = Image.open(ART + 'prop_phone.webp').convert('RGBA'); W, H = src.size
def mask(*polys):
    m = Image.new('L', (W * 4, H * 4), 0); d = ImageDraw.Draw(m)
    for fill, p in polys: d.polygon([(x * 4, y * 4) for x, y in p], fill=fill)
    return m.resize((W, H), Image.LANCZOS)
# Ống nghe: cả thanh cầm và hai đầu loa, trừ hai chạc đỡ đứng phía trước nó.
hand = mask(
    (255, [(80, 214), (84, 197), (94, 188), (92, 158), (80, 146), (100, 78), (170, 38), (330, -4), (450, -8), (570, -2), (650, 28), (680, 80), (690, 130), (680, 184), (640, 196), (604, 176), (566, 158), (530, 140), (520, 110), (516, 78), (470, 80), (414, 88), (340, 92), (330, 80), (286, 92), (272, 128), (262, 176), (246, 212), (206, 250), (150, 276), (98, 266), (78, 232)]),
    (0, [(281, 88), (292, 78), (322, 76), (332, 84), (346, 150), (342, 170), (300, 166)]),
    (0, [(464, 60), (474, 52), (502, 50), (512, 58), (524, 134), (480, 140)]))
r, g, b, a = src.split()
handset = Image.merge('RGBA', (r, g, b, ImageChops.multiply(a, hand)))
# Phần thân bị ống nghe che thì tô mực đặc theo dáng vai máy.
under = Image.new('RGBA', (W, H), (0, 0, 0, 0))
shoulder = mask((255, [(166, 268), (176, 236), (236, 156), (290, 112), (340, 104), (478, 96), (520, 106), (572, 150), (600, 196), (560, 190), (400, 150), (300, 180), (232, 300), (170, 300)]))
under.paste((23, 22, 20, 255), mask=shoulder)
rest = Image.merge('RGBA', (r, g, b, ImageChops.multiply(a, ImageChops.invert(hand.filter(ImageFilter.MaxFilter(3))))))
base = Image.alpha_composite(under, rest)
for im, n in ((base, 'base'), (handset, 'handset')): im.save(f'{ART}prop_phone_{n}.webp', quality=90, method=6)
