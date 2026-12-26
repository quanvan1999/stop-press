"""Vân giấy lặp liền mạch. Dựng sẵn thành ảnh vì feTurbulence bắt trình duyệt tính lại mỗi khung hình."""
import os
import numpy as np
from PIL import Image
N = 256; rng = np.random.default_rng(3); f = np.fft.fft2(rng.normal(size=(N, N)))
k = np.hypot(*np.meshgrid(np.fft.fftfreq(N), np.fft.fftfreq(N))); band = lambda lo, hi: np.real(np.fft.ifft2(f * np.exp(-(k / hi) ** 2) * (1 - np.exp(-(k / lo) ** 2))))
n = lambda x: x / x.std()
g = n(band(.12, .5)) * .6 + n(band(.02, .06)) * .5; a = np.clip(g * 7 + 7, 0, 34)
fib = np.zeros((N, N))
for _ in range(46):                                        # vài sợi bột giấy sẫm
    x, y, t = rng.uniform(0, N, 2).tolist() + [rng.uniform(0, 6.3)]
    for s in range(rng.integers(4, 11)): fib[int(y) % N, int(x) % N] = 26; x += np.cos(t); y += np.sin(t); t += rng.normal(0, .25)
im = np.zeros((N, N, 4), np.uint8); im[..., :3] = (40, 34, 24); im[..., 3] = np.clip(a + fib, 0, 60)
Image.fromarray(im).save(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'src/styles/grain.webp'), lossless=True)
