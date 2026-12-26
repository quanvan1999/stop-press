"""Các lớp nhân vật (art/rig) -> đầu và thân ghép được trong game (public/art + src/content/rig.json).
Mỗi nhân vật có 3 đầu (biểu cảm) và 8 thân (dáng cùng trang phục). Game ghép: lòng cổ áo, đầu, thân áo.
Dùng: python tools/rig.py [tên nhân vật...]
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, OUT, DATA = f'{ROOT}/art/rig', f'{ROOT}/public/art', f'{ROOT}/src/content/rig.json'
W = 760
LUM = np.array([.299, .587, .114])
# Bảng mực in. Màu trong tranh được đưa về đúng một trong các màu này.
INKS = {'vermilion': '#C23721', 'burgundy': '#7A1F2E', 'sapphire': '#1F4E8C', 'petrol': '#1C5F78', 'mustard': '#CF941F', 'camel': '#B98A52', 'plum': '#5E3A6E', 'rose': '#C77F86'}
RGB = {n: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255 for n, h in INKS.items()}

def keyed(path):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32) / 255
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    a = 1 - np.clip((g - np.maximum(r, b) - .08) / .42, 0, 1)
    a[a < .04] = 0
    im[..., 1] = np.minimum(g, np.maximum(r, b))
    im[(a > 0) & (a < 1)] *= .35                             # viền là mực, không xám xanh
    lab, n = nd.label(a > .5)
    if n > 1:
        size = nd.sum(a > .5, lab, range(1, n + 1)); a[np.isin(lab, 1 + np.where(size < 400)[0])] = 0
    return im, a

def hsv(p):
    hi, lo = p.max(-1), p.min(-1); d = np.maximum(hi - lo, 1e-4); r, g, b = p[..., 0], p[..., 1], p[..., 2]
    h = np.where(hi == r, (g - b) / d % 6, np.where(hi == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return h, d / np.maximum(hi, .1), hi

def nearest(p, names):
    """Mực gần nhất, xét sắc trước rồi mới tới độ đậm. Khoảng cách RGB thường sẽ nhầm xanh navy tối với tím."""
    h, s, v = hsv(p); far = []
    for n in names:
        nh, ns, nv = hsv(RGB[n]); far.append(np.abs((h - nh + 180) % 360 - 180) / 30 + np.abs(s - ns) * .9 + np.abs(v - nv) * 2)
    return np.stack(far, -1).argmin(-1)

def skin(im, deep=False):
    """Da người: cam nhạt và sáng. Da in bằng giấy và mực đen như mọi thứ khác, không phải một màu in."""
    h, s, v = hsv(im); core = (h > 14) & (h < 30) & (s > .1) & (s < .46) & (v > .74)
    core = nd.binary_opening(core, iterations=2)
    if deep:                                                 # bóng tối trên cánh tay; không dùng khi áo màu mận, vì da thuộc sáng cùng sắc với bóng này
        return nd.binary_dilation(core, iterations=60, mask=(h > 9) & (h < 30) & (s < .55) & (v > .3)) | core
    return nd.binary_dilation(core, iterations=22, mask=(h > 8) & (h < 28) & (s < .5) & (v > .46)) | core

def plates(im, a, names, face=False, dye=None, lips=.55):
    """Tách thành mực đen và tối đa hai màu phẳng; mọi vùng không phải màu đều khử sạch sắc."""
    hi, lo = im.max(2), im.min(2)
    sat = (hi - lo) / np.maximum(hi, .1)
    colour = nd.binary_opening((sat > .24) & (hi > .13) & (a > .5) & ~skin(im, 'burgundy' not in names), iterations=1)
    if face:                                                 # trên mặt chỉ môi được có màu; bóng má mà in đỏ thì trông như vết thương
        h, s, _ = hsv(im); colour &= ((h < 12) | (h > 335)) & (s > lips - .13)
        colour = nd.binary_opening(colour, iterations=2)
    lum = im @ LUM
    solid = lum[a > .5]; dark, light = np.percentile(solid, 1), np.percentile(solid, 98)
    grey = np.clip((lum - dark) / max(light - dark, .2), 0, 1)
    flesh = skin(im, 'burgundy' not in names) & (a > .5)     # da luôn sáng bằng giấy: tóc bạc hay áo trắng đứng cạnh thì da không bị kéo thành xám
    flesh = nd.binary_closing(flesh, iterations=3) & (a > .5) & (hsv(im)[2] > .6) | flesh   # lấp những hạt sót li ti giữa mảng da
    if flesh.sum() > 400: grey[flesh] = np.clip((lum[flesh] - dark) / max(np.percentile(lum[flesh], 60) - dark, .2), 0, 1)
    out = np.repeat(grey[..., None], 3, 2)
    near = nearest(im, names)
    for i, n in enumerate(names):
        if n == 'vermilion': near[(near == i) & (hsv(im)[1] < (lips - .13 if face and lips < .55 else .55))] = -1                    # đỏ son luôn rất gắt; đỏ nhạt hơn là da
        m = colour & (near == i) & (np.abs((hsv(im)[0] - hsv(RGB[n])[0] + 180) % 360 - 180) < 32)   # khác sắc hẳn thì để mực đen, không ép vào màu áo
        if m.sum() < 60: continue
        flat = np.percentile(lum[m], 70)                     # sắc độ phẳng của màu này trong tranh gốc
        shade = np.clip(lum / max(flat, .05), 0, 1); shade = np.where(shade > .8, 1, shade / .8)
        out[m] = (RGB[dye if dye and i == 0 else n] * shade[..., None])[m]
    return out

def save(rgb, a, name):
    pic = Image.fromarray((np.dstack([rgb, a]).clip(0, 1) * 255 + .5).astype(np.uint8), 'RGBA')
    pic = pic.resize((W, round(pic.height * W / pic.width)), Image.LANCZOS)
    pic.save(f'{OUT}/{name}.webp', quality=88, method=6, alpha_quality=95)
    return os.path.getsize(f'{OUT}/{name}.webp') // 1024

def inks_of(im, a):
    """Tối đa hai màu in của một bộ đồ, đo trên những vùng màu sáng nhất (chỗ không bị bóng mực phủ)."""
    hi, lo = im.max(2), im.min(2); sat = (hi - lo) / np.maximum(hi, .1)
    m = nd.binary_opening((sat > .24) & (hi > .13) & (a > .5) & ~skin(im), iterations=2)
    if m.sum() < .004 * (a > .5).sum(): return []
    names = list(RGB); near = np.full(m.shape, -1); near[m] = nearest(im[m], names); size = {}
    for i, n in enumerate(names):                            # chỉ tính mảng liền đủ lớn: một cái khăn thì đếm, đốm lấm tấm trên da thuộc thì không
        lab, k = nd.label(nd.binary_opening(nd.binary_closing(near == i, iterations=2), iterations=3))
        big = nd.sum(lab > 0, lab, range(1, k + 1)).max() if k else 0
        if big > 1800: size[n] = big
    return sorted(size, key=size.get, reverse=True)[:2]

def red_too(im, a, names):
    """Bút chì, cán bút hay sáp son đỏ trên tay thì vẫn in đỏ, dù bộ đồ đã đủ hai màu. Áo đỏ mận thì bỏ qua, vì chỗ sáng của nó dễ nhầm."""
    if {'vermilion', 'burgundy'} & set(names): return names
    h, s, v = hsv(im); red = nd.binary_opening(((h < 16) | (h > 350)) & (s > .62) & (v > .45) & (a > .5), iterations=1)
    return names + ['vermilion'] if red.sum() > 200 else names

def collar(a, x, y, width, rim=(.38, .2, .02)):
    """Phần cổ áo nằm sau cổ: mọi thứ phía trên mép trước của cổ áo. Mép trước là một đường võng qua điểm nối.
    rim = (nửa bề ngang miệng cổ, độ võng, xê dịch xuống), tính theo bề ngang cổ áo; sửa riêng từng thân ở art/rig/rim.json."""
    half, sag, down = rim; h, w = a.shape; yy, xx = np.mgrid[:h, :w]; d = (xx - x) / (half * width)
    return (np.abs(d) < 1) & (yy < y + (down - sag * d ** 2) * width) & (a > 0)

def plain(src):
    """Đổi tên trường trong art/rig/rig.json sang tên ngắn dùng ở đây."""
    return {'heads': {m: dict(zip('xy', j['neck_base'])) for m, j in src['heads'].items()},
            'bodies': {i: {**dict(zip('xy', j['collar'])), 'width': j['collar_width'], 'tilt': j['tilt'], 'scale': j['head_scale'], 'outfit': j.get('outfit', '')} for i, j in src['bodies'].items()}}

def person(who, src):
    heads, bodies = {}, {}
    rims = json.load(open(f'{SRC}/rim.json')).get(who, {}) if os.path.exists(f'{SRC}/rim.json') else {}
    # inks.json: màu in chọn tay cho một thân, khi máy đo nhầm (ánh sa tanh đen thành xanh).
    own = json.load(open(f'{SRC}/inks.json')).get(who, {}) if os.path.exists(f'{SRC}/inks.json') else {}
    widths = set()
    for mood in [m for m in ('neutral', 'up', 'down') if m in src['heads']]:
        im, a = keyed(f'{SRC}/{who}_head_{mood}.png'); h, w = a.shape; widths.add(w); j = src['heads'][mood]
        kb = save(plates(im, a, ['vermilion'], face=True, lips=.49 if who.startswith('tang_') else .55), a, f'{who}_head_{mood}')
        heads[mood] = {'x': round(j['x'] / w, 4), 'y': round(j['y'] / h, 4)}; print(f'{who}_head_{mood:8} {kb} KB')
    if len(widths) > 1: raise SystemExit(f'{who}: các đầu phải cùng bề ngang, đang là {sorted(widths)}')
    hw = widths.pop()
    # dye.json: đêm chưa có bộ đồ riêng thì in lại một bộ đã có bằng màu mực khác. Có tranh thật thì tranh thật được dùng.
    dyes = {i: v for i, v in (json.load(open(f'{SRC}/dye.json')).get(who, {}) if os.path.exists(f'{SRC}/dye.json') else {}).items() if i not in src['bodies']}
    jobs = [(i, i, None) for i in src['bodies']] + [(i, base, ink) for i, (base, ink) in dyes.items()]
    for id, base, dye in sorted(jobs):
        j = src['bodies'][base]
        im, a = keyed(f'{SRC}/{who}_body_{base}.png'); keep = int(a.shape[0] * .97); im, a = im[:keep], a[:keep]  # bỏ 3% đáy, chỗ cọ hết giấy
        h, w = a.shape; names = own[base] if base in own else inks_of(im, a); rgb = plates(im, a, red_too(im, a, names) or ['vermilion'], dye=dye)
        inner = collar(a, j['x'], j['y'], j['width'], *([rims[base]] if base in rims else []))
        kb = save(rgb, np.where(inner, 0, a), f'{who}_body_{id}') + save(rgb, np.where(inner, a, 0), f'{who}_body_{id}_back')
        spots = [INKS[n] for n in dict.fromkeys([dye or n if k == 0 else n for k, n in enumerate(names)] + ['vermilion'])]
        bodies[id] = {'x': round(j['x'] / w, 4), 'y': round(j['y'] / h, 4), 'scale': round(j['scale'] * hw / w, 4), 'tilt': j['tilt'], 'outfit': (j['outfit'] or f'{who} {base}') + (f' ({dye})' if dye else ''), 'spots': spots}
        print(f'{who}_body_{id} {kb} KB  mực {names}  lòng cổ {int(inner.sum())} px')
    return who, {'heads': heads, 'bodies': bodies}

if __name__ == '__main__':
    from multiprocessing import Pool
    src = json.load(open(f'{SRC}/rig.json')); who = sys.argv[1:] or sorted(src)
    with Pool(min(4, len(who))) as pool: done = dict(pool.starmap(person, [(n, plain(src[n])) for n in who]))
    data = {**json.load(open(DATA)), **done}
    json.dump(data, open(DATA, 'w'), ensure_ascii=False, indent=1); print('Đã ghi', DATA)
