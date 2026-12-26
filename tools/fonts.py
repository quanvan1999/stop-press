"""Cắt phông chữ Hán xuống đúng những chữ có trong game: từ vài chục MB còn vài trăm KB.
Dùng: python tools/fonts.py <thư mục có serif.ttf và mashan.ttf>      cần fonttools, brotli
  serif.ttf   Noto Serif SC, bản nhiều độ đậm   (OFL, github.com/google/fonts/tree/main/ofl/notoserifsc)
  mashan.ttf  Ma Shan Zheng, chữ viết tay        (OFL, github.com/google/fonts/tree/main/ofl/mashanzheng)
Chữ người chơi tự gõ mà không có trong đây thì trình duyệt lấy phông của máy. Thêm nội dung tiếng Trung thì chạy lại.
"""
import glob, os, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
text = ''.join(open(f).read() for f in glob.glob(f'{ROOT}/src/**/*.ts*', recursive=True))
chars = sorted(set(re.findall(r'[\u2014\u2018-\u201d\u2026\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]', text)))
for src, axes, out in [('serif', {'wght': 900}, 'han-head'), ('serif', {'wght': 500}, 'han-text'), ('mashan', None, 'han-hand')]:
    f = TTFont(f'{sys.argv[1]}/{src}.ttf')
    if axes: f = instantiateVariableFont(f, axes)
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['palt', 'locl', 'ccmp']; o.hinting = False
    s = subset.Subsetter(o); s.populate(text=''.join(chars)); s.subset(f); f.flavor = 'woff2'
    path = f'{ROOT}/src/styles/{out}.woff2'; f.save(path)
    lost = [c for c in chars if ord(c) not in f.getBestCmap()]
    print(out, len(chars), 'chữ', os.path.getsize(path) // 1024, 'KB', 'thiếu: ' + ''.join(lost) if lost else '')
