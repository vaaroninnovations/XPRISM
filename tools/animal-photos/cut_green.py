"""Cut the animal off a green surgical drape: flood-fill the greenish pixels touching the border."""
import sys
from collections import deque
from PIL import Image, ImageFilter

src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGBA')
if len(sys.argv) > 3: im = im.crop(tuple(int(v) for v in sys.argv[3].split(',')))   # crop away the tray first
w, h = im.size; px = im.load()
green = [[1 if (px[x, y][1] - px[x, y][0]) > 12 else 0 for x in range(w)] for y in range(h)]
bg = bytearray(w * h); q = deque()
for x in range(w):
    for y in (0, h - 1):
        if green[y][x] and not bg[y * w + x]: bg[y * w + x] = 1; q.append((x, y))
for y in range(h):
    for x in (0, w - 1):
        if green[y][x] and not bg[y * w + x]: bg[y * w + x] = 1; q.append((x, y))
while q:
    x, y = q.popleft()
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nx, ny = x + dx, y + dy
        if 0 <= nx < w and 0 <= ny < h and not bg[ny * w + nx] and green[ny][nx]:
            bg[ny * w + nx] = 1; q.append((nx, ny))
mask = Image.frombytes('L', (w, h), bytes(255 if not b else 0 for b in bg)).filter(ImageFilter.GaussianBlur(1.6))
im.putalpha(mask)
im = im.crop(mask.point(lambda v: 255 if v > 24 else 0).getbbox())
im.save(out, quality=92, method=6)
print(out, im.size)
