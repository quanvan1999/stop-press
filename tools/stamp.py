"""Vẽ con dấu gỗ nhìn từ trên xuống (public/art/prop_stamp.webp): đế gỗ có vân, tay cầm tròn tiện. Chỉ là sắc độ xám,
lưới chấm in do shader thêm vào như mọi tranh khác. Dùng: python tools/stamp.py"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
W, H = 760, 420; rng = np.random.default_rng(4)
y, x = np.mgrid[:H, :W].astype(float)
def box(x0, y0, x1, y1, r):
    dx = np.maximum(np.maximum(x0 + r - x, x - (x1 - r)), 0); dy = np.maximum(np.maximum(y0 + r - y, y - (y1 - r)), 0)
    return r - np.hypot(dx, dy)                                # dương là ở trong
noise = nd.gaussian_filter(rng.normal(size=(H, W)), (2.2, 60)); noise /= noise.std()
wav = nd.gaussian_filter(rng.normal(size=(H, W)), (40, 160)); wav /= wav.std()
grain = np.sin((y + wav * 16) * .19 + noise * 1.3) * .5 + .5
base = box(14, 14, W - 14, H - 14, 26)
g = .70 - .30 * grain ** 3 + .06 * noise
g -= .34 * np.clip((x / W - .30) + (y / H - .42), 0, 1)       # đèn bàn chiếu từ trên bên trái
bev = np.clip(1 - base / 26, 0, 1); side = ((x - W / 2) / W + (y - H / 2) / H * 1.3)
g += bev * np.where(side < 0, .30, -.42)
g = np.where((base > 26) & (base < 31), g * .45, g)
cx, cy = W * .5, H * .49
for rad, tone, sharp in ((150, .60, 2.2), (112, .52, 1.7), (92, .80, 1.35)):  # cổ dưới, rãnh, núm cầm
    if rad == 150:
        sh = np.hypot(x - cx - 46, y - cy - 40); g = np.where((sh < 156) & (base > 0), np.minimum(g, .07), g)  # bóng đổ gọn, một mép
    d = np.hypot(x - cx, y - cy) / rad; n = np.sqrt(np.clip(1 - d ** 2, 0, 1)); lit = np.clip(n * .62 - (x - cx) / rad * .46 - (y - cy) / rad * .52, 0, 1)
    v = tone * lit ** (1 / sharp) + .05; v = np.where(d > .955, .03, v)
    if rad == 92: v += .55 * np.exp(-(((x - cx + 36) / 24) ** 2 + ((y - cy + 38) / 17) ** 2))
    g = np.where(d < 1, v, g)
g = np.where((base > 0) & (base < 7), .03, g)
a = np.clip(base + .5, 0, 1)
im = np.dstack([np.clip(g, 0, 1)] * 3 + [a]); out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public/art/prop_stamp.webp')
Image.fromarray((im * 255).astype(np.uint8), 'RGBA').save(out, quality=88, method=6); print(os.path.getsize(out) // 1024, 'KB')
