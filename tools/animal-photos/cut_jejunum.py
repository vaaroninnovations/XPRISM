"""Cut the rabbit jejunum out of its dish photograph and turn it level, on transparency.

    python tools/animal-photos/cut_jejunum.py

Reads src/dish-jejunum.webp and writes static/assets/img/animals/organ-rb-jejunum.webp, the piece the
Exp 17 dissection lays beside the tray, in the small dish and in the bath-sized cut.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

HERE = Path(__file__).parent
OUT = HERE.parent.parent / 'static' / 'assets' / 'img' / 'animals' / 'organ-rb-jejunum.webp'
im = Image.open(HERE / 'src' / 'dish-jejunum.webp').convert('RGB')
k = 1000 / im.width
im = im.resize((1000, round(im.height * k)), Image.LANCZOS)
rgb = np.asarray(im).copy()
lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.int16)
warm = ((lab[..., 1] - 128) + (lab[..., 2] - 128) > 13).astype(np.uint8)          # tissue is pink, glass and dish are grey
warm = cv2.morphologyEx(warm, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
n, lb, st, _ = cv2.connectedComponentsWithStats(warm)
big = (lb == 1 + st[1:, cv2.CC_STAT_AREA].argmax()).astype(np.uint8)
big = cv2.morphologyEx(big, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))
gc = np.full(big.shape, cv2.GC_BGD, np.uint8)
gc[cv2.dilate(big, np.ones((15, 15), np.uint8)) > 0] = cv2.GC_PR_BGD
gc[big > 0] = cv2.GC_PR_FGD
gc[cv2.erode(big, np.ones((25, 25), np.uint8)) > 0] = cv2.GC_FGD
cv2.grabCut(cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), gc, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
m = np.isin(gc, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
c = max(cs, key=cv2.contourArea)
# the wet highlights along the upper wall are as grey as the dish: take the tube's outline as convex, less stray specks
body = cv2.morphologyEx(cv2.drawContours(np.zeros_like(m), [c], -1, 1, -1), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61)))
cs, _ = cv2.findContours(body, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
c = cv2.convexHull(max(cs, key=cv2.contourArea))
m = np.zeros_like(m)
cv2.drawContours(m, [c], -1, 1, -1)
a = np.clip((cv2.GaussianBlur(cv2.erode(m, np.ones((7, 7), np.uint8)).astype(np.float32), (0, 0), 1.6)), 0, 1)
pts = np.argwhere(m)[:, ::-1].astype(np.float32)
mean, vec, _ = cv2.PCACompute2(pts, None)
ang = np.degrees(np.arctan2(vec[0, 1], vec[0, 0]))
ang = ang - 180 if ang > 90 else ang + 180 if ang < -90 else ang
S = 1100
M = cv2.getRotationMatrix2D(tuple(map(float, mean[0])), ang, 1)
M[:, 2] += S / 2 - mean[0]
rgba = np.dstack([rgb, (a * 255).astype(np.uint8)])
rot = cv2.warpAffine(rgba, M, (S, S), flags=cv2.INTER_CUBIC)
ys, xs = np.where(rot[..., 3] > 8)
rot = rot[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
out = Image.fromarray(rot)
out.save(OUT, quality=90, method=6)
print(out.size, 'angle', round(float(ang), 1), 'bytes', OUT.stat().st_size)
