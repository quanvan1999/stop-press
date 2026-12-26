"""Tổng hợp tiếng động và nhạc nền. Không dùng mẫu âm thanh của bên thứ ba."""
import os, subprocess, tempfile
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public/audio/fx')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(1954)
T = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: rng.normal(size=int(d * SR))
def bp(x, lo, hi, n=2): return sosfilt(butter(n, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, n=2): return sosfilt(butter(n, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, n=2): return sosfilt(butter(n, f, 'high', fs=SR, output='sos'), x)
def modes(d, parts):
    """Vật cứng bị gõ: tổng các dao động riêng tắt dần. parts = (tần số, biên độ, thời gian tắt)."""
    t = T(d); return sum(a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t / k) for f, a, k in parts)
def put(buf, x, at, g=1.0):
    i = int(at * SR); n = min(len(x), len(buf) - i)
    if n > 0: buf[i:i + n] += x[:n] * g
def room(x, d=.35, wet=.18, dark=3500):
    ir = lp(noise(d) * np.exp(-T(d) / (d / 5)), dark); ir /= np.sqrt((ir ** 2).sum())
    tail = fftconvolve(x, ir) * wet; tail[:len(x)] += x; return tail
LOOPS = {'harbour', 'night'}  # lặp liền mạch nên không được tắt dần ở cuối
def save(name, x, peak=.8, br='96k'):
    x = x / (np.abs(x).max() + 1e-9) * peak
    if name not in LOOPS:
        f = min(int(.004 * SR), len(x) // 4); x[-f:] *= np.linspace(1, 0, f)
    else:
        x = np.concatenate([x, x[:int(.4 * SR)]])  # nối thêm đoạn đầu để điểm lặp không rơi vào phần đệm của AAC
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        sf.write(t.name, x, SR)
        subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-i', t.name, '-c:a', 'aac', '-b:a', br, f'{OUT}/{name}.m4a'])
    print(name, round(len(x) / SR, 2))

def click(d, lo, hi, k): return bp(noise(d), lo, hi) * np.exp(-T(d) / k)

# Phím máy chữ: cần gạt, đầu chữ đập vào trục cao su, khung thép ngân
for i in range(4):
    p = rng.uniform(.93, 1.07); b = np.zeros(int(.13 * SR))
    put(b, click(.02, 1800, 6500, .003), 0, .35)
    put(b, click(.05, 900 * p, 5200, .006), .016, 1.0)
    put(b, modes(.1, [(310 * p, .5, .012), (1240 * p, .28, .018), (2790 * p, .16, .014)]), .016, .6)
    save(f'key{i}', room(b, .16, .12), peak=.55)
b = np.zeros(int(.9 * SR)); put(b, modes(.9, [(2093, 1, .28), (4240, .35, .16), (6310, .15, .08)]), 0); save('ding', room(b, .4, .2), peak=.4)
# Nhấc thẻ giấy và đặt thẻ xuống
b = np.zeros(int(.16 * SR)); put(b, hp(noise(.1), 2600) * np.sin(np.pi * T(.1) / .1) ** 2, 0, .5); save('lift', b, peak=.22)
b = np.zeros(int(.14 * SR)); put(b, click(.05, 500, 4200, .007), .0, 1); put(b, modes(.08, [(180, .8, .015)]), 0, .7); save('place', room(b, .12, .1), peak=.45)
# Lật giấy
d = .42; t = T(d); env = np.exp(-((t - .13) / .07) ** 2) + .7 * np.exp(-((t - .28) / .05) ** 2)
crk = np.zeros(len(t))
for _ in range(60): put(crk, click(.012, 1500, 9000, .002), rng.uniform(.05, .35), rng.uniform(.2, 1))
save('paper', hp(noise(d), 1500) * env * .35 + crk * env * .5, peak=.4)
# Con dấu: cú đập nặng xuống gỗ, rồi tiếng cao su nhả ra
b = np.zeros(int(.5 * SR)); put(b, click(.04, 300, 3000, .006), 0, 1.1); put(b, modes(.35, [(68, 1.6, .07), (118, 1.0, .05), (236, .5, .03), (512, .2, .02)]), 0, 1)
put(b, click(.05, 900, 3600, .012), .15, .16); save('stamp', room(b, .3, .16, 1800), peak=.92)
# Độc giả phản đối: hai tiếng gác máy khô
b = np.zeros(int(.5 * SR))
for at, g in ((0, 1), (.07, .6)): put(b, click(.05, 500, 3200, .008), at, g); put(b, modes(.15, [(420, .7, .02), (910, .4, .015)]), at, g)
save('hangup', room(b, .2, .14), peak=.6)
# Chuông điện thoại quay số: búa gõ hai chuông 25 lần mỗi giây
def ring(d):
    b = np.zeros(int((d + .7) * SR))
    for n in range(int(d * 25)):
        f = 1318 if n % 2 else 1046
        put(b, modes(.5, [(f, 1, .13), (f * 2.41, .5, .07), (f * 4.1, .22, .035)]), n / 25, rng.uniform(.8, 1))
    return b
b = np.zeros(int(1.9 * SR)); r = ring(.42); put(b, r, 0); put(b, r, .62); save('ring', room(b, .4, .16), peak=.42)
# Chuông đồng treo cửa: khách kéo dây ba cái, tiếng ngân dài và lệch nhẹ nên nghe như đồng đúc tay
b = np.zeros(int(2.6 * SR))
for at, f, g in ((0, 659, 1), (.34, 663, .72), (.74, 657, .9)): put(b, modes(1.8, [(f, 1, .55), (f * 1.006, .6, .5), (f * 2.02, .42, .28), (f * 2.76, .34, .2), (f * 5.4, .14, .06)]), at, g); put(b, click(.03, 1200, 5200, .005), at, .25 * g)
save('chime', room(b, .6, .2), peak=.42)
b = np.zeros(int(.25 * SR)); put(b, click(.03, 700, 4500, .005), 0); put(b, modes(.12, [(640, .5, .02), (1500, .3, .012)]), .01); put(b, bp(noise(.2), 400, 3000) * .06, .04); save('pickup', b, peak=.5)
# Máy in quay: nhịp trục, bánh răng, giấy chạy, tăng tốc rồi giữ đều
d = 4.6; b = np.zeros(int(d * SR)); at = 0; step = .34; n = 0
while at < d - .35:
    put(b, modes(.22, [(62, 1.3, .06), (131, .7, .04), (333, .25, .02)]), at, .9); put(b, click(.07, 700, 3800, .012), at + step * .5, .45)
    for g in range(4): put(b, click(.02, 2400, 7200, .003), at + step * g / 4, .12)
    at += step; step = max(.125, step * .87); n += 1
t = T(d); swell = np.clip(t / 1.6, 0, 1); b += bp(noise(d), 180, 900) * .10 * swell + hp(noise(d), 3000) * .025 * swell
b *= np.clip((d - t) / .5, 0, 1); save('press', room(b, .5, .15, 2400), peak=.7)
# Đúng: hai nốt chuông gỗ. Hoàn thành: hợp âm ngắn kiểu nhạc hiệu bản tin
def vibes(f, d, k): return modes(d, [(f, 1, k), (f * 4, .22, k * .35), (f * 10, .05, k * .1)])
b = np.zeros(int(.9 * SR)); put(b, vibes(587.3, .8, .22), 0); put(b, vibes(880, .8, .26), .09); save('right', room(b, .5, .2), peak=.34)
b = np.zeros(int(2.4 * SR))
for i, f in enumerate((293.7, 440, 587.3, 698.5, 880)): put(b, vibes(f, 2, .6), i * .075, .7)
save('fanfare', room(b, .8, .28), peak=.5)
b = np.zeros(int(.09 * SR)); put(b, click(.03, 1600, 5200, .004), 0); put(b, modes(.05, [(900, .4, .008)]), 0); save('tick', b, peak=.16)
# Bến cảng đêm: sóng vỗ kè đá, đôi khi có còi tàu rất xa. Lặp liền mạch 20 giây
d = 20.0; x = 3.0; n = int((d + x) * SR); t = np.arange(n) / SR
r = bp(rng.normal(size=n), 120, 700, 1) * .30
for at in np.arange(0, d + x, 3.3):
    c = at + rng.uniform(-.5, .5); w = np.where(t < c, np.exp(-((t - c) / .8) ** 2), np.exp(-(t - c) / 1.1)); r += bp(rng.normal(size=n), 300, 2600, 1) * w * rng.uniform(.35, .6)
horn = lp(sum(a * np.sin(2 * np.pi * 98 * h * T(3.2)) for h, a in ((1, 1), (2, .5), (3, .22))) * np.sin(np.pi * T(3.2) / 3.2) ** .5, 420); put(r, room(horn, 1.6, .9, 700), 8.2, .16)
f = int(x * SR); w = np.linspace(0, np.pi / 2, f); loop = r[:int(d * SR)].copy(); loop[:f] = r[:f] * np.sin(w) + r[-f:] * np.cos(w); save('harbour', loop, peak=.4)

# --- Nhạc: tam tấu đêm khuya, Rê thứ, 72 nhịp/phút, 16 ô nhịp ---
BPM = 72; beat = 60 / BPM; bars = 16; total = bars * 4 * beat; tail = 3.0
buf = np.zeros((int((total + tail) * SR), 2)); hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def put2(x, at, g, pan):
    i = int(at * SR); n = min(len(x), len(buf) - i)
    if n > 0: buf[i:i + n, 0] += x[:n] * g * np.cos(pan * np.pi / 2); buf[i:i + n, 1] += x[:n] * g * np.sin(pan * np.pi / 2)
def bass(m, d):
    t = T(d); f = hz(m); y = sum(a * np.sin(2 * np.pi * f * h * t * (1 + .0004 * np.exp(-t * 20))) * np.exp(-t * (1.7 + h * 1.15)) for h, a in ((1, 1), (2, .55), (3, .28), (4, .12), (5, .06)))
    y += click(d, 700, 2400, .006) * .16; e = np.ones(len(t)); r = int(.05 * SR); e[-r:] = np.linspace(1, 0, r); e[:90] = np.linspace(0, 1, 90); return y * e
def ep(m, d):
    t = T(d); f = hz(m); y = np.sin(2 * np.pi * f * t + 1.1 * np.exp(-t * 3.2) * np.sin(2 * np.pi * f * t)) * np.exp(-t * .95) + .10 * np.sin(2 * np.pi * f * 7 * t) * np.exp(-t * 16)
    e = np.ones(len(t)); r = int(.25 * SR); e[-r:] = np.linspace(1, 0, r) ** 2; e[:130] = np.linspace(0, 1, 130); return lp(y * e, 2600)
def brush(d, k): return bp(noise(d), 1800, 8500, 1) * np.sin(np.pi * np.clip(T(d) / d, 0, 1)) ** k
# Dm9 | G13 | Em7b5 | A7b9 ... hợp âm không gốc để nhường chỗ cho bass
CH = {'Dm': ([53, 57, 60, 64], 38), 'Gm': ([53, 58, 62, 69], 43), 'E0': ([55, 58, 62, 64], 40), 'A7': ([55, 58, 61, 65], 33), 'Bb': ([57, 60, 62, 65], 34), 'F': ([57, 60, 64, 67], 41)}
SEQ = ['Dm', 'Dm', 'Gm', 'Gm', 'E0', 'A7', 'Dm', 'A7', 'Bb', 'Bb', 'F', 'Gm', 'E0', 'A7', 'Dm', 'A7']
WALK = {'Dm': (0, 3, 7, 5), 'Gm': (0, 3, 7, 10), 'E0': (0, 3, 6, 3), 'A7': (0, 4, 7, 10), 'Bb': (0, 4, 7, 4), 'F': (0, 4, 7, 5)}
sw = lambda b: b * beat
for i, c in enumerate(SEQ):
    notes, root = CH[c]; at = i * 4 * beat
    for q, iv in enumerate(WALK[c]):
        nxt = CH[SEQ[(i + 1) % bars]][1]; m = root + iv if q < 3 or i % 2 == 0 else nxt + (1 if rng.random() < .5 else -1)
        put2(bass(m, beat * .96), at + sw(q) + rng.normal(0, .006), .42 * (1 if q % 2 == 0 else .86), .47)
    for hit, ln in (((0, 2.6), (2.66, 1.2)) if i % 2 == 0 else ((.66, 3.0),)):
        for j, m in enumerate(notes): put2(ep(m, ln * beat + .3), at + sw(hit) + j * .011, .075, .36 + j * .07)
    for q in range(4): put2(brush(beat * .9, 1.4), at + sw(q), .020, .62); 
    for q in (1, 3): put2(click(.09, 2200, 7500, .018), at + sw(q), .085, .6); put2(click(.05, 3500, 9000, .008), at + sw(q + .66), .035, .64)
MEL = [(1, 1.66, 69, 1.2), (1, 3, 72, .9), (2, 0, 70, 2.6), (3, 2.66, 67, 1.2), (4, 1, 64, 1.5), (5, 0, 61, 1), (5, 1.66, 64, 1), (6, 0, 65, 3), (8, 1.66, 74, 1), (8, 3, 72, 1), (9, 0, 70, 2.4), (10, 1, 69, 1), (10, 2.66, 72, 1.2), (11, 1, 70, 2.5), (12, 1.66, 67, 1), (13, 0, 64, 1), (13, 1.66, 61, 1.4), (14, 0, 62, 3.4)]
for bar, q, m, ln in MEL: put2(vibes(hz(m), ln * beat + 1.0, .55), (bar * 4 + q) * beat + rng.normal(0, .008), .085, .66)
irL, irR = [lp(noise(1.6) * np.exp(-T(1.6) / .38), 3200) for _ in 'LR']; wet = np.stack([fftconvolve(buf[:, j], ir / np.sqrt((ir ** 2).sum()))[:len(buf)] for j, ir in enumerate((irL, irR))], 1)
mix = np.tanh((buf + wet * .16) * 1.1); n = int(total * SR); mix[:len(mix) - n] += mix[n:]; mix = mix[:n]
save('night', mix, peak=.7, br='112k')
