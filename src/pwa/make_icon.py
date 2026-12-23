"""하루 15분 앱 아이콘: 남색 바탕 + 시계 고리(12시→3시 = 15분, 주황) + 흰 「15」"""
import sys
from PIL import Image, ImageDraw, ImageFont

out = sys.argv[1]
FONT = '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'
BG1, BG2 = (36, 54, 84), (28, 41, 66)
ARC, TRACK, TXT = (240, 140, 60), (255, 255, 255, 46), (255, 255, 255)


def draw(size, safe):
    S = 4 * size   # 크게 그린 뒤 줄여 매끈하게
    im = Image.new('RGBA', (S, S))
    g = ImageDraw.Draw(im)
    for y in range(S):   # 위→아래 살짝 어두워지는 남색
        t = y / S
        g.line([(0, y), (S, y)], fill=tuple(int(BG1[i] + (BG2[i] - BG1[i]) * t) for i in range(3)) + (255,))
    c = S / 2
    r = S * 0.5 * safe * 0.80       # 고리 반지름
    w = S * 0.5 * safe * 0.16       # 고리 두께
    box = [c - r, c - r, c + r, c + r]
    ov = Image.new('RGBA', (S, S)); go = ImageDraw.Draw(ov)
    go.ellipse(box, outline=TRACK, width=int(w))
    im = Image.alpha_composite(im, ov); g = ImageDraw.Draw(im)
    g.arc(box, start=-90, end=0, fill=ARC, width=int(w))
    import math
    for a in (-90, 0):   # 둥근 끝
        x, y = c + (r - w / 2) * math.cos(math.radians(a)), c + (r - w / 2) * math.sin(math.radians(a))
        g.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=ARC)
    f = ImageFont.truetype(FONT, int(S * 0.5 * safe * 0.78))
    bb = g.textbbox((0, 0), '15', font=f)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    g.text((c - tw / 2 - bb[0], c - th / 2 - bb[1]), '15', font=f, fill=TXT)
    return im.resize((size, size), Image.LANCZOS).convert('RGB')


draw(192, 1.0).save(f'{out}/icon-192.png', optimize=True)
draw(512, 1.0).save(f'{out}/icon-512.png', optimize=True)
draw(512, 0.80).save(f'{out}/icon-maskable-512.png', optimize=True)   # 안드로이드 둥근 마스크 안전 영역
draw(180, 1.0).save(f'{out}/apple-touch-icon.png', optimize=True)
print('ok')
