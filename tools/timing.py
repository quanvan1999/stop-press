"""Đo từng đoạn giọng: lúc nào mỗi từ bắt đầu, và tiếng to nhỏ ra sao. Ghi src/content/<khóa>/voices.ts.
Game dùng để chữ sáng lên đúng lúc được đọc, và để người nói, đèn, micro nhúc nhích theo tiếng thật.
Dùng: python tools/timing.py en|zh [mã đoạn...]   (cần faster-whisper và ffmpeg; chạy sau tools/voices.py)
"""
import difflib, json, os, re, subprocess, sys
import numpy as np
from faster_whisper import WhisperModel

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
lang, only = sys.argv[1], set(sys.argv[2:])
DATA = f'{ROOT}/src/content/{lang}/voices.ts'
HEAD = "import type { Timing } from '../types'\n\n/** Do tools/timing.py ghi, đừng sửa tay. */\nexport const VOICES: Record<string, Timing | undefined> = "
SR, HOP = 16000, 0.05                                        # độ to: 20 mẫu mỗi giây, mỗi mẫu một chữ số hex
lines = json.loads(subprocess.check_output(['node', '--experimental-strip-types', '--no-warnings', f'{ROOT}/tools/lines.ts', lang]))
lines = [l for l in lines if l['path'].startswith('voice/')]
norm = lambda s: re.sub(r"[^\w]", '', s.lower())
model = WhisperModel('small.en' if lang == 'en' else 'small', compute_type='int8', cpu_threads=4)

def measure(l):
    raw = subprocess.check_output(['ffmpeg', '-loglevel', 'error', '-i', f"{ROOT}/public/audio/{l['path']}.m4a", '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'])
    x = np.frombuffer(raw, np.float32); n = int(SR * HOP)
    rms = np.sqrt((x[: len(x) // n * n].reshape(-1, n) ** 2).mean(1)); loud = np.clip(rms / np.percentile(rms, 95), 0, 1)
    env = ''.join(f'{int(v * 15 + .5):x}' for v in loud)
    words = l['units']; segs, _ = model.transcribe(x, language=lang, beam_size=3, word_timestamps=True, initial_prompt=l['text'] if lang == 'en' else '以下是普通话的句子。')
    heard = [w for s in segs for w in s.words]
    if lang == 'zh': return measure_han(l, x, rms, env, heard)
    at = [None] * len(words)
    m = difflib.SequenceMatcher(None, [norm(w) for w in words], [norm(w.word) for w in heard], autojunk=False)
    for a, b, k in m.get_matching_blocks():
        for i in range(k): at[a + i] = heard[b + i].start
    hit = sum(t is not None for t in at)
    first = np.argmax(rms > .15 * rms.max()) * HOP
    if at[0] is None: at[0] = float(first)
    known = [i for i, t in enumerate(at) if t is not None] + [len(words)]; at.append(len(x) / SR)
    for p, q in zip(known, known[1:]):                       # từ máy nghe không ra thì chia theo độ dài chữ
        span = np.cumsum([0] + [len(words[i]) + 1 for i in range(p, q)]); 
        for i in range(p + 1, q): at[i] = at[p] + (at[q] - at[p]) * span[i - p] / span[-1]
    at = np.maximum.accumulate(at[:-1])
    return {'e': env, 'w': [round(float(t) * 100) for t in at]}, hit, len(words)

def han(n):
    """Máy nghe viết số bằng chữ số, còn lời thoại viết bằng chữ Hán."""
    n = int(n); d = '零一二三四五六七八九'
    if n > 99: return str(n)
    return d[n] if n < 10 else (d[n // 10] if n >= 20 else '') + '十' + (d[n % 10] if n % 10 else '')

def measure_han(l, x, rms, env, heard):
    """Máy nghe tách tiếng Trung khác với game, nên khớp theo từng chữ rồi mới gom về từ của game."""
    voiced = np.flatnonzero(rms > .15 * rms.max()); first, last = voiced[0] * HOP, (voiced[-1] + 1) * HOP
    got = [(c, w['a'] + (w['b'] - w['a']) * i / len(w['t'])) for w in ({'t': re.sub(r'\d+', lambda m: han(m[0]), h.word), 'a': h.start, 'b': h.end} for h in heard) for i, c in enumerate(w['t'])]
    chars = [c for u in l['units'] for c in norm(u)]; at = [None] * len(chars)
    m = difflib.SequenceMatcher(None, chars, [c for c, _ in got], autojunk=False)
    for a, b, k in m.get_matching_blocks():
        for i in range(k): at[a + i] = got[b + i][1]
    hit = sum(t is not None for t in at); at[0] = float(first)
    known = [i for i, t in enumerate(at) if t is not None] + [len(chars)]; at.append(float(last))
    for p, q in zip(known, known[1:]):
        for i in range(p + 1, q): at[i] = at[p] + (at[q] - at[p]) * (i - p) / (q - p)
    at = np.maximum.accumulate(at[:-1]); n = np.cumsum([0] + [len(norm(u)) for u in l['units']])[:-1]
    return {'e': env, 'w': [round(float(at[min(i, len(at) - 1)]) * 100) for i in n]}, hit, len(chars)

old = open(DATA).read() if os.path.exists(DATA) else ''
data = json.loads(old[old.index('= {') + 2:]) if '= {' in old else {}
for l in lines:
    if only and l['id'] not in only: continue
    data[l['id']], hit, n = measure(l); print(l['id'], f'{hit}/{n}', '' if hit == n else l['text'])
open(DATA, 'w').write(HEAD + json.dumps({k: data[k] for k in (l['id'] for l in lines) if k in data}, separators=(',', ':')) + '\n')
print('Đã ghi', os.path.getsize(DATA) // 1024, 'KB')
