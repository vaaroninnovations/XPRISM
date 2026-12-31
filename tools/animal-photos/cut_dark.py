"""Cut a subject off its dark studio background: flood-fill the dark pixels that touch the border.

    python tools/animal-photos/cut_dark.py src/rat-supine-raw.png src/rat-supine.webp 95
"""
import sys
from collections import deque
from PIL import Image, ImageFilter

src, out = sys.argv[1], sys.argv[2]
thr = int(sys.argv[3]) if len(sys.argv) > 3 else 95
im = Image.open(src).convert('RGBA')
w, h = im.size
px = im.load()
lum = [[(px[x, y][0] * 299 + px[x, y][1] * 587 + px[x, y][2] * 114) // 1000 for x in range(w)] for y in range(h)]

bg = bytearray(w * h)
q = deque()
for x in range(w):
    for y in (0, h - 1):
        if lum[y][x] <= thr and not bg[y * w + x]:
            bg[y * w + x] = 1; q.append((x, y))
for y in range(h):
    for x in (0, w - 1):
        if lum[y][x] <= thr and not bg[y * w + x]:
            bg[y * w + x] = 1; q.append((x, y))
while q:
    x, y = q.popleft()
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nx, ny = x + dx, y + dy
        if 0 <= nx < w and 0 <= ny < h and not bg[ny * w + nx] and lum[ny][nx] <= thr:
            bg[ny * w + nx] = 1; q.append((nx, ny))

mask = Image.frombytes('L', (w, h), bytes(255 if not b else 0 for b in bg))
mask = mask.filter(ImageFilter.GaussianBlur(1.4))
im.putalpha(mask)
bb = mask.point(lambda v: 255 if v > 24 else 0).getbbox()
im = im.crop(bb)
im.save(out, quality=92, method=6)
print(out, im.size, 'cropped from', (w, h))
