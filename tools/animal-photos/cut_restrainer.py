"""Cut the rabbit restrainer photograph off its studio backdrop for the experiment bench.

The plate (static/assets/img/apparatus/rabbit-restrainer.jpg) is shot on a flat grey (43, 43, 43).
Everything that differs from the grey is kept. Inside the acrylic box the grey shows through the
clear panels, so there it is kept as dark glass instead of being cut away: otherwise the wall and
the bench edge behind would run straight through the box. The result keeps the plate's own
1050 x 600 frame, so the overlays drawn on it (thermometer LCD, ear vein) still line up.

    python tools/animal-photos/cut_restrainer.py
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'static/assets/img/apparatus/rabbit-restrainer.jpg'
OUT = ROOT / 'static/assets/img/apparatus/rabbit-restrainer-cut.webp'

BG = np.array([43.0, 43.0, 43.0])
GLASS = np.array([22.0, 30.0, 42.0])      # the dark of the bench room, seen through the panels


def main():
    rgb = np.asarray(Image.open(SRC).convert('RGB')).astype(float)
    h, w, _ = rgb.shape
    dist = np.sqrt(((rgb - BG) ** 2).sum(axis=2))

    # soft key: grey is clear, anything 30 levels away from it is solid
    key = np.clip((dist - 5) / 30, 0, 1)

    # the box: close the gaps between its frame members, fill the inside, and keep it to the
    # right of the neck plate so the space between the ears is not filled in
    solid = dist > 14
    closed = ndimage.binary_closing(solid, structure=np.ones((35, 35)), iterations=1)
    box = ndimage.binary_fill_holes(closed)
    box[:, :205] = False
    box[:92, :] = False
    box[:, 895:] = False                    # the thermometer and its lead stay as cut-outs
    box = ndimage.binary_opening(box, structure=np.ones((9, 9)))
    soft = ndimage.gaussian_filter(box.astype(float), 2.0)

    alpha = np.maximum(key, soft * 0.9)
    # the grey inside the glass becomes the room's own dark, so the box reads as clear acrylic
    glass = (soft * (1 - key))[..., None]
    out = rgb * (1 - glass) + GLASS * glass

    # a contact shadow under the base, so the box stands on the bench rather than floating
    yy, xx = np.mgrid[0:h, 0:w]
    sh = np.exp(-(((xx - 560) / 330) ** 2 + ((yy - 592) / 14) ** 2)) * 0.55
    sh_a = sh * (1 - alpha)                 # only where the object itself does not cover
    total = alpha + sh_a
    out = out * (alpha / np.maximum(total, 1e-6))[..., None]   # shadow is black: premix it in
    alpha = total

    rgba = np.dstack([np.clip(out, 0, 255), np.clip(alpha * 255, 0, 255)]).astype(np.uint8)
    Image.fromarray(rgba, 'RGBA').save(OUT, 'WEBP', quality=88, method=6)
    print(OUT, OUT.stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    main()
