"""Tạo giọng đọc từ nội dung game bằng Kokoro-82M (Apache-2.0), chạy hoàn toàn trên máy.
Dùng: python tools/voices.py <thư mục model> en|zh [voice|word|mã đoạn...]
  en cần kokoro-v1.0.onnx và voices-v1.0.bin; zh cần kokoro-v1.1-zh.onnx, voices-v1.1-zh.bin, config.json và gói misaki[zh].
Không ghi gì thêm thì chỉ tạo những file còn thiếu.
"""
import json, os, re, subprocess, sys, tempfile
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
from kokoro_onnx import Kokoro

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
model_dir, lang, only = sys.argv[1], sys.argv[2], set(sys.argv[3:])
lines = json.loads(subprocess.check_output(['node', '--experimental-strip-types', '--no-warnings', f'{ROOT}/tools/lines.ts', lang]))
at = lambda f: os.path.join(model_dir, f)

# Một mình thì chữ này đọc khác với cách nó được dùng trong bài.
ALONE = {'a': 'ɐ', 'an': 'ˈan', 'close': 'klˈəʊz', 'live': 'lˈɪv', 'read': 'ɹˈɛd', 'use': 'jˈuːz', 'used': 'jˈuːst', 'increase': 'ɪŋkɹˈiːs', 'typed': 'tˈaɪpt', 'than': 'ðˈan', 'one': 'wˈʌn'}

if lang == 'zh':
    from misaki import zh
    from misaki.zh_frontend import ZH_MAP
    from pypinyin.constants import PINYIN_DICT
    from pypinyin.contrib.tone_convert import to_finals_tone3, to_initials, to_normal
    SYLLABLES = {to_normal(s) for v in PINYIN_DICT.values() for s in v.split(',') if re.search('[aeiouv\u00fc]', to_normal(s))}
    k = Kokoro(at('kokoro-v1.1-zh.onnx'), at('voices-v1.1-zh.bin'), vocab_config=at('config.json'))
    g2p = zh.ZHG2P(version='1.1')

    def split(word, first=True):
        """Tách pinyin viết liền thành âm tiết; ưu tiên âm tiết dài. Giữa từ mà âm tiết mở đầu bằng a, o, e thì phải có dấu ’ ngăn trước."""
        if not word: return []
        if not first and to_normal(word[0]) in 'aoe': return None
        for n in range(min(6, len(word)), 0, -1):
            if to_normal(word[:n]) in SYLLABLES:
                rest = split(word[n:], False)
                if rest is not None: return [word[:n]] + rest
        return None

    def phonemes(say):
        """Pinyin trong từ điển của game ra đúng ký hiệu mà giọng đọc cần, để tiếng nghe được khớp với chữ nhìn thấy."""
        out = []
        for word in say.lower().replace('-', ' ').split():
            er = word.endswith('r') and to_normal(word) != 'er'
            syl = [s for part in (word[:-1] if er else word).split("'") for s in split(part)]
            parts = [[to_initials(s), to_finals_tone3(s, neutral_tone_with_five=True)] for s in syl]
            for i, (c, f) in enumerate(parts[:-1]):          # hai thanh 3 liền nhau thì chữ trước đọc thành thanh 2
                if f[-1] == '3' and parts[i + 1][1][-1] == '3': parts[i][1] = f[:-1] + '2'
            text = ''
            for i, (c, f) in enumerate(parts):
                v, tone = f[:-1], f[-1]
                if v == 'i' and c in ('z', 'c', 's'): v = 'ii'
                if v == 'i' and c in ('zh', 'ch', 'sh', 'r'): v = 'iii'
                text += ZH_MAP.get(c, '') + ZH_MAP[v] + ('R' if er and i == len(parts) - 1 else '') + tone
            out.append(text)
        return '/'.join(out)
else:
    k = Kokoro(at('kokoro-v1.0.onnx'), at('voices-v1.0.bin'))

def say(l):
    o = dict(voice=l['voice'], speed=l['speed'])
    if lang == 'zh': return k.create(phonemes(l['say']) if 'say' in l else g2p(l['text'])[0], is_phonemes=True, **o)
    if 'say' in l and l['id'] in ALONE: return k.create(ALONE[l['id']], is_phonemes=True, **o)
    return k.create(l['text'].replace('’', "'"), lang='en-gb', **o)

def phone(x, sr):
    """Dải tần điện thoại cũ, nén nhẹ, thêm nền xì rất nhỏ."""
    y = sosfilt(butter(4, [280, 3600], 'band', fs=sr, output='sos'), x)
    y = np.tanh(y / (np.abs(y).max() + 1e-9) * 1.9)
    rng = np.random.default_rng(7)
    hiss = sosfilt(butter(2, [600, 3000], 'band', fs=sr, output='sos'), rng.normal(size=len(y)))
    return y + hiss * 0.006

for l in lines:
    out = f"{ROOT}/public/audio/{l['path']}.m4a"; word = 'say' in l
    if only and not only & {l['id'], l['path'].split('/')[0]}: continue
    if not (only - {'voice', 'word'}) and os.path.exists(out): continue
    x, sr = say(l)
    idx = np.where(np.abs(x) > 0.01)[0]
    x = x[max(0, idx[0] - int(.04 * sr)): idx[-1] + int(.12 * sr)]
    if l['phone']: x = phone(x, sr)
    fade = int(.012 * sr); x[:fade] *= np.linspace(0, 1, fade); x[-fade:] *= np.linspace(1, 0, fade)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    x = x / np.abs(x).max() * .9
    # Từ lẻ quá ngắn để đo độ to theo chuẩn phát thanh, nên cân theo độ to trung bình của phần có tiếng.
    if word: x = np.clip(x * (.13 / np.sqrt((x[np.abs(x) > .03] ** 2).mean())), -.95, .95)
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        sf.write(t.name, x, sr)
        shape = ['-ar', '24000', '-b:a', '32k'] if word else ['-af', 'loudnorm=I=-17:TP=-1.5', '-ar', '44100', '-b:a', '64k']
        subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-i', t.name, *shape, '-ac', '1', '-c:a', 'aac', '-movflags', '+faststart', out])
    print(l['path'], round(len(x) / sr, 2), l['text'], flush=True)
