"""Make the two rabbit dissection plates that were never photographed, from the plates that were.

    python tools/animal-photos/compose_rabbit.py      (then run make.py)

bd-rabbit-skin:   bd-rabbit-open with the intact muscle wall of bd-skin laid over the opening.
bd-rabbit-closed: bd-rabbit-open with the unopened trunk of bd-gp-closed laid over the opening and the
                  pinned skin flaps, in the rabbit's own fur colour.
Coordinates are in a 320 x 569 frame, the size of the plates on a contact sheet. Replace either file in
src/ with a real photograph in the same frame and the bench uses it as it is.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

SRC = Path(__file__).parent / 'src'
W, H = 1530, 2720
K = W / 320


def load(name):
    im = Image.open(SRC / f'{name}.webp').convert('RGB').resize((W, H), Image.LANCZOS)
    return np.asarray(im).astype(np.float32)


def warp(img, sx, sy, cx, tx, ty):
    """scale by sx, sy (x about cx), then move by tx, ty; frame units"""
    M = np.float32([[sx, 0, (cx - sx * cx + tx) * K], [0, sy, ty * K]])
    return cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)


def poly(points, blur):
    m = np.zeros((H, W), np.float32)
    cv2.fillPoly(m, [np.int32(np.float32(points) * K)], 1.0)
    return cv2.GaussianBlur(m, (0, 0), blur * K)


def lab_stats(img, mask):
    lab = cv2.cvtColor(np.clip(img, 0, 255).astype(np.uint8), cv2.COLOR_RGB2LAB).astype(np.float32)
    px = lab[mask > .5]
    return lab, px.mean(0), px.std(0)


def save(img, name):
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(SRC / f'{name}.webp', quality=92, method=4)


def blend(a, b, m):
    return a * (1 - m[..., None]) + b * m[..., None]


rabbit = load('bd-rabbit-open')

# ---- skin reflected, muscle wall intact
muscle = warp(load('bd-skin'), 1.0, .991, 158, 0, 18.4)
SKIN = [(153, 178), (170, 188), (196, 194), (203, 215), (206, 250), (209, 290), (209, 330), (204, 362), (216, 385), (212, 404),
        (184, 414), (160, 412), (136, 414), (106, 404), (104, 385), (115, 362), (109, 330), (109, 290), (113, 250), (112, 215), (118, 194), (140, 186)]
save(blend(rabbit, muscle, poly(SKIN, 1.6)), 'bd-rabbit-skin')

# ---- closed
gp = warp(load('bd-gp-closed'), .98, 1.08, 160, 0, -30)
# the outline of the trunk: smooth, with a ragged fur edge, tucked under the forelegs and into the thighs
TRUNK = [(140, 160), (178, 160), (196, 176), (207, 200), (213, 222), (224, 240), (235, 262), (241, 290), (243, 320), (241, 348), (236, 372),
         (230, 392), (214, 412), (186, 424), (160, 421), (134, 424), (106, 412), (88, 392), (81, 372), (76, 348), (74, 320), (76, 290),
         (82, 262), (93, 240), (103, 222), (108, 200), (120, 176)]
rng = np.random.default_rng(1)
n1 = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), sigmaX=2.5, sigmaY=9)
n1 /= n1.std()
soft = poly(TRUNK, 2.6)
edge = np.clip((cv2.GaussianBlur(poly(TRUNK, 4), (0, 0), 4) + n1 * .07 - .5) * 5 + .5, 0, 1)
edge = cv2.GaussianBlur(edge, (0, 0), 1.5)
# over the rabbit's own fur (neck, shoulders, thighs) the join is a wide soft fade; against the cloth it is the fur edge
wide = poly(TRUNK, 6)
yy = np.arange(H, dtype=np.float32)[:, None] / K
side = np.clip((yy - 236) / 10, 0, 1) * np.clip((388 - yy) / 14, 0, 1)
# the wide fade must still cover the opening itself
cover = poly([(146, 172), (172, 172), (198, 190), (206, 215), (212, 240), (212, 380), (218, 400), (206, 414), (160, 420), (112, 414), (101, 400),
              (106, 380), (104, 240), (109, 215), (118, 190)], 2.2)
trunk = np.maximum(edge * side + np.minimum(wide * 1.15, 1) * (1 - side), cover)
# the rabbit's fur colour: keep the hair, flatten the guinea pig's grey patches, then shade the flanks
lab = cv2.cvtColor(np.clip(gp, 0, 255).astype(np.uint8), cv2.COLOR_RGB2LAB).astype(np.float32)
_, m1, _ = lab_stats(rabbit, poly([(88, 420), (112, 420), (104, 470), (84, 470)], .5))
low = cv2.resize(cv2.GaussianBlur(cv2.resize(lab, (W // 6, H // 6), interpolation=cv2.INTER_AREA), (0, 0), 9), (W, H), interpolation=cv2.INTER_LINEAR)
hair = lab - low
hair[..., 0] = np.where(hair[..., 0] < 0, hair[..., 0] * .5, hair[..., 0] * .8)     # white fur: soften the dark roots
out = hair * np.float32([1, .3, .3]) + m1 + (low - low[int(320 * K), int(160 * K)]) * np.float32([.08, .05, .05])
depth = np.clip(cv2.distanceTransform((soft > .5).astype(np.uint8), cv2.DIST_L2, 5) / (26 * K), 0, 1)
out[..., 0] += (14 - 26 * (1 - depth) ** 2) * side + 13 * (1 - side)
trunkRGB = cv2.cvtColor(np.clip(out, 0, 255).astype(np.uint8), cv2.COLOR_LAB2RGB).astype(np.float32)
# cloth where a flap or a pin shows outside the trunk: rows blended from the clean cloth beside it to the trunk
left = np.zeros((H, W), np.uint8)
for x0, x1 in ((50, 112), (206, 274)):
    left[int(238 * K):int(372 * K), int(x0 * K):int(x1 * K)] = 255
cloth = rabbit.copy()
y0, y1 = int(230 * K), int(380 * K)
for x0, x1, d in ((50, 112, -1), (206, 274, 1)):              # mirror the clean strip next to the flaps inwards
    a, b = int(x0 * K), int(x1 * K)
    if d < 0:
        strip = rabbit[y0:y1, a - int(18 * K):a]
        tile = np.concatenate([strip[:, ::-1], strip] * 3, 1)[:, :b - a]
    else:
        strip = rabbit[y0:y1, b:b + int(16 * K)]
        tile = np.concatenate([strip, strip[:, ::-1]] * 4, 1)[:, :]
        tile = tile[:, :(b - a)] if tile.shape[1] >= b - a else tile
        tile = tile[:, ::-1]
    cloth[y0:y1, a:b] = tile
# keep the rabbit's own thigh and shoulder where they are white fur
white = ((rabbit.min(2) > 150) & (rabbit[..., 1] - rabbit[..., 0] < 4)).astype(np.float32)
yk = np.clip((yy - 362) / 8, 0, 1) + np.clip((246 - yy) / 8, 0, 1)
holeA = cv2.GaussianBlur((left / 255).astype(np.float32), (0, 0), 5) * (1 - np.clip(cv2.GaussianBlur(white, (0, 0), 3) * yk, 0, 1))
base = blend(rabbit, cloth, holeA)
shadow = cv2.GaussianBlur(np.roll(trunk, int(2 * K), 0), (0, 0), 16) * .45
base = base * (1 - shadow * holeA)[..., None]
save(blend(base, trunkRGB, trunk), 'bd-rabbit-closed')
