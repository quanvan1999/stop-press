"""Tranh gốc (art/raw) -> ảnh dùng trong game (public/art): khử nền xanh, chuẩn tông mực, cắt mép, nén WebP.
Lưới chấm in KHÔNG nằm ở đây mà do shader vẽ theo đúng độ phân giải màn hình.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW, OUT = f'{ROOT}/art/raw', f'{ROOT}/public/art'
os.makedirs(OUT, exist_ok=True)
PEOPLE = ('harriet', 'theo', 'nadia', 'hale', 'caller')
WIDE = {'bridge': 2048, 'skyline': 1600, 'scene_newsroom': 1600, 'scene_composing': 1600, 'scene_studio': 1600, 'press_frame': 1200}

def ink(rgb, red):
    """Đưa giấy về trắng, mực về đen; vùng ngoài màu đỏ thì khử sạch sắc màu."""
    lum = rgb @ np.array([.299, .587, .114])
    lo, hi = np.percentile(lum, .8), np.percentile(lum, 97)
    g = np.clip((lum - lo) / max(hi - lo, .2), 0, 1)
    out = np.repeat(g[..., None], 3, 2)
    shade = np.clip(rgb.max(2) / .80, 0, 1)[..., None]
    return np.where(red[..., None], np.array([.80, .20, .12]) * shade, out)

def process(file):
    name = file.removeprefix('tang_')                        # tranh thời Đường theo đúng luật của tranh cùng tên
    im = np.asarray(Image.open(f'{RAW}/{file}.png').convert('RGB')).astype(np.float32) / 255
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    keyed = name.startswith(PEOPLE + ('prop_', 'press_frame', 'bridge', 'skyline'))
    alpha = np.ones_like(r)
    if keyed:
        spill = g - np.maximum(r, b)
        alpha = 1 - np.clip((spill - .08) / .42, 0, 1)
        alpha = np.where(alpha < .04, 0, alpha)
        lab, n = nd.label(alpha > .5)
        if n > 1 and not name.startswith(('bridge', 'skyline', 'press_frame')):
            sizes = nd.sum(alpha > .5, lab, range(1, n + 1)); small = np.isin(lab, 1 + np.where(sizes < 60)[0]); alpha[small] = 0
        im[..., 1] = np.minimum(g, np.maximum(r, b))
        edge = (alpha > 0) & (alpha < 1)
        im[edge] *= .35                                     # viền luôn là mực, không bao giờ xám xanh
    if name.startswith(PEOPLE):                              # khe giữa tay và người: tô mực đặc, để viền giấy không vẽ thành cái lỗ
        solid = np.vstack([alpha > .5, np.ones((1, alpha.shape[1]), bool)]); solid[-1] = alpha[-1] > .5
        xs = np.where(alpha[int(alpha.shape[0] * .965)] > .5)[0]; solid[-1, xs[0]:xs[-1] + 1] = True
        cut = int(alpha.shape[0] * .965); solid[cut, xs[0]:xs[-1] + 1] = True
        hole = nd.binary_fill_holes(solid[:-1]) & (alpha <= .5); im[hole] = .02; alpha[hole] = 1
    red = (im[..., 0] - np.maximum(im[..., 1], im[..., 2]) > .20)
    red = nd.binary_opening(red, iterations=1) if not keyed else red
    vis = alpha > .5
    body = im.copy()
    if keyed: body[~vis] = 0
    if keyed:
        lum = im[vis] @ np.array([.299, .587, .114]); lo, hi = np.percentile(lum, 1), np.percentile(lum, 98)
        gg = np.clip((im @ np.array([.299, .587, .114]) - lo) / max(hi - lo, .2), 0, 1)
        shade = np.clip(im.max(2) / .80, 0, 1)[..., None]
        body = np.where(red[..., None], np.array([.80, .20, .12]) * shade, np.repeat(gg[..., None], 3, 2))
    else:
        body = ink(im, red)
    rgba = (np.dstack([body, alpha]).clip(0, 1) * 255 + .5).astype(np.uint8)
    pic = Image.fromarray(rgba, 'RGBA')
    if name.startswith(PEOPLE):                              # bỏ 3% đáy, chỗ cọ kéo hết giấy
        pic = pic.crop((0, 0, pic.width, int(pic.height * .97)))
    if name.startswith('photo_'):                            # bỏ mép cọ lem quanh ảnh
        m = .035; pic = pic.crop((int(pic.width * m), int(pic.height * m), int(pic.width * (1 - m)), int(pic.height * (1 - m))))
    if name in ('bridge', 'skyline'):
        a = np.asarray(pic)[..., 3] > 128; ys = np.where(a.mean(1) > .004)[0]; pic = pic.crop((0, max(0, ys[0] - 6), pic.width, ys[-1] + 1))
    elif name.startswith('prop_'):
        pic = pic.crop(pic.getchannel('A').point(lambda v: 255 * (v > 128)).getbbox())
    w = WIDE.get(name, 760 if name.startswith(PEOPLE) else 720 if keyed else 1000)
    if pic.width > w: pic = pic.resize((w, round(pic.height * w / pic.width)), Image.LANCZOS)
    pic = pic if keyed else pic.convert('RGB')
    pic.save(f'{OUT}/{file}.webp', quality=86, method=6, alpha_quality=95)
    print(f'{file:22} {pic.size} {os.path.getsize(f"{OUT}/{file}.webp") // 1024} KB  đỏ {red[vis].mean() * 100:.2f}%')

names = sys.argv[1:] or sorted(f[:-4] for f in os.listdir(RAW) if f.endswith('.png'))
if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(min(6, len(names))) as pool: pool.map(process, names)
    # Game chỉ dùng tranh thời Đường có tên ở đây, nên thiếu tranh nào thì tranh cũ tự thay vào.
    tang = sorted(f[5:-5] for f in os.listdir(OUT) if f.startswith('tang_') and '_head_' not in f and '_body_' not in f)
    json.dump(tang, open(f'{ROOT}/src/content/tang.json', 'w'), indent=1)
