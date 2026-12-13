"""Modules-page card for Exp 02: the six atlas animals on a blue stage."""
import sys, numpy as np
from PIL import Image, ImageFilter
A, OUT = sys.argv[1], sys.argv[2]
W, H = 800, 500
yy, xx = np.mgrid[0:H, 0:W]
d = np.sqrt(((xx - 400) / 520) ** 2 + ((yy - 170) / 420) ** 2).clip(0, 1)[..., None]
bg = (np.array([38, 76, 160]) * (1 - d) + np.array([8, 16, 48]) * d).astype('uint8')
cv = Image.fromarray(bg).convert('RGBA')
def cut(name):
    im = Image.open(f'{A}/{name}.webp').convert('RGBA'); return im.crop(im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
def put(name, h, cx, floor, shadow=True, flip=False):
    im = cut(name); im = im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if shadow:
        sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); el = Image.new('L', (W, H), 0)
        from PIL import ImageDraw
        ImageDraw.Draw(el).ellipse((cx - im.width * .45, floor - 10, cx + im.width * .45, floor + 10), fill=150)
        el = el.filter(ImageFilter.GaussianBlur(9)); sh.putalpha(el); cv.alpha_composite(sh)
    cv.alpha_composite(im, (round(cx - im.width / 2), floor - im.height))
put('zebrafish-1', 62, 400, 112, shadow=False)
put('guineapig-3', 104, 165, 248)
put('frog-1', 112, 640, 250)
put('rat-1', 135, 165, 425)
put('mouse-7', 96, 650, 415)
put('rabbit-1', 225, 410, 440)
cv.convert('RGB').save(OUT, quality=88)
