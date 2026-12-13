"""Cut the animal views into turntable frames: same canvas, body the same size, feet on one floor line."""
import sys, numpy as np
from pathlib import Path
from PIL import Image
DL, ANI, IMG, OUT = map(Path, sys.argv[1:5])
OUT.mkdir(parents=True, exist_ok=True)
CW, CH, FLOOR, MAXW = 900, 540, 492, 860

def trim(im):
    im = im.convert('RGBA'); a = np.asarray(im.getchannel('A')); a = np.where(a > 24, a, 0)
    im.putalpha(Image.fromarray(a.astype('uint8'))); return im.crop(im.getbbox())

def runs(mask):
    out, start = [], None
    for i, v in enumerate(list(mask) + [False]):
        if v and start is None: start = i
        if not v and start is not None: out.append((start, i)); start = None
    return out

def biggest(im):
    """Largest blob by rows then columns: drops the labels and the corner sparkle of the view sheets."""
    a = np.asarray(im.getchannel('A')) > 24
    r = max(runs(a.any(1)), key=lambda t: a[t[0]:t[1]].sum())
    sub = a[r[0]:r[1]]
    c = max(runs(sub.any(0)), key=lambda t: sub[:, t[0]:t[1]].sum())
    return trim(im.crop((c[0], r[0], c[1], r[1])))

def body(im):
    """Rows and centre of the body, ignoring the thin tail."""
    a = np.asarray(im.getchannel('A')) > 24; w = a.sum(1)
    rows = np.where(w > 0.22 * w.max())[0]
    y0, y1 = rows.min(), rows.max() + 1
    cols = np.where(a[y0:y1].any(0))[0]
    xs = np.nonzero(a[y0:y1])[1]
    return y0, y1, float(xs.mean())

def place(im, s, name, lift=0, full=False):
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    y0, y1, cx = body(im)
    if full: y1 = im.height       # stand on the lowest part (splayed feet), not the widest rows
    cv = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    x = round(CW / 2 - (cx if im.width < MAXW else im.width / 2)); x = min(max(x, 0), CW - im.width)
    y = FLOOR - y1 - lift; y = min(y, CH - im.height) if im.height < CH else CH - im.height
    cv.alpha_composite(im, (x, max(y, 0)) if y >= 0 else (x, 0))
    cv.save(OUT / f'{name}.webp', quality=86, method=6)
    print(f'{name:16} {im.size}  body {y1 - y0}px')

def span(im):
    a = np.asarray(im.getchannel('A')) > 24
    return int(a.sum(1).max())          # widest row: shoulders or hips

def rodent(prefix, files, body_h, fix, rear_h):
    ims = [trim(Image.open(ANI / f)) for f in files]
    sc = []
    for i, im in enumerate(ims):
        y0, y1, _ = body(im); sc.append(body_h / (y1 - y0))
    sc[4] = rear_h / ims[4].height                      # from behind and above: the back looks long, so set its height
    sc = [v * f for v, f in zip(sc, fix)]               # by eye: views whose tail or top-down angle fools the measure
    k = min(1, min(MAXW / (im.width * s) for im, s in zip(ims, sc)))
    for i, (im, s) in enumerate(zip(ims, sc)):
        place(im, s * k, f'{prefix}-{i}')

# 0 front, 1 three-quarter (head right), 2 side (head right), 3 rear three-quarter (head right), 4 rear,
# 5 rear three-quarter (head left), 6 side (head left), 7 three-quarter (head left)
rodent('mouse', ['Front-Facing Albino Laboratory Mouse-2.png', 'Albino Laboratory Mouse, Isolated Three-Quarter View-3.png',
                 'Albino Lab Mouse Side Profile-6.png', 'Albino laboratory mouse, rear three-quarter view-8.png',
                 'Albino laboratory mouse, rear view-11.png', 'Albino mouse, rear three-quarter view-12.png',
                 'Albino Lab Mouse Side Profile-14.png', 'Albino lab mouse, three-quarter view-16.png'], 230, [1, 0.95, 1, 1.15, 1, 1.15, 1, 0.95], 340)
rodent('rat', ['Front-facing albino laboratory rat-1.png', 'Albino laboratory rat, three-quarter view-4.png',
               'Albino laboratory rat side profile-5.png', 'Rear three-quarter albino laboratory rat-7.png',
               'Rear view of an albino rat-9.png', 'Rear Three-Quarter Albino Laboratory Rat-10.png',
               'Albino rat side profile cutout-13.png', 'Albino rat in three-quarter profile-15.png'], 250, [1, 0.95, 1, 1.05, 1, 1.05, 1, 0.95], 360)

def sheet(path, cells):
    im = Image.open(path).convert('RGBA'); W, H = im.size; out = {}
    for name, (c, r, nc, nr) in cells.items():
        out[name] = biggest(im.crop((W * c // nc, H * r // nr, W * (c + 1) // nc, H * (r + 1) // nr)))
    return out

rb = sheet(DL / 'Gemini_Generated_Image_69ux8469ux8469ux.png', {'front': (0, 1, 2, 2), 'right': (1, 0, 2, 2), 'rear': (1, 1, 2, 2), 'left': (0, 0, 2, 2)})
s = min(440 / max(i.height for i in rb.values()), MAXW / max(i.width for i in rb.values()))
for i, k in enumerate(['front', 'right', 'rear', 'left']): place(rb[k], s, f'rabbit-{i}')

zf = sheet(DL / 'Gemini_Generated_Image_ugnx6uugnx6uugnx.png', {'front': (0, 2, 2, 3), 'right': (1, 0, 2, 3), 'rear': (1, 2, 2, 3), 'left': (0, 0, 2, 3),
                                                                'dorsal': (0, 1, 2, 3), 'ventral': (1, 1, 2, 3)})
zf['dorsal'] = zf['dorsal'].rotate(-90, expand=True); zf['ventral'] = zf['ventral'].rotate(-90, expand=True)   # head to the right, like the lateral view
s = min(MAXW / max(i.width for i in zf.values()), 300 / max(zf[k].height for k in ('front', 'rear')))
for i, k in enumerate(['front', 'right', 'rear', 'left', 'dorsal', 'ventral']):
    place(zf[k], s, f'zebrafish-{i}', lift=70 if k in ('right', 'left', 'dorsal', 'ventral') else 40)

SIX = {'front': (0, 2, 2, 3), 'right': (1, 0, 2, 3), 'rear': (1, 2, 2, 3), 'left': (0, 0, 2, 3), 'dorsal': (0, 1, 2, 3), 'ventral': (1, 1, 2, 3)}

def rows_sheet(path, cuts):
    """A 2-column sheet whose rows are not even: cuts are the row edges as shares of the height."""
    im = Image.open(path).convert('RGBA'); W, H = im.size; out = {}
    for name, (c, r, _, _) in SIX.items():
        out[name] = biggest(im.crop((W * c // 2, round(H * cuts[r]), W * (c + 1) // 2, round(H * cuts[r + 1]))))
    return out

def six(prefix, path, side_w, end_h, top_w, pitch_lift, cuts=(0, 1 / 3, 2 / 3, 1), top_h=400):
    """A six-view sheet (laterals, dorsal/ventral, anterior/posterior) as 4 turntable frames plus top and underside.
    The sheet draws each view at its own size, so each is scaled to the side view: the front and rear to a share of
    its height, the top and underside to a share of its length."""
    v = rows_sheet(path, cuts)
    v['dorsal'] = v['dorsal'].rotate(-90, expand=True); v['ventral'] = v['ventral'].rotate(-90, expand=True)   # head to the right
    k = side_w / v['right'].width; side_h = v['right'].height * k
    sc = {'right': k, 'left': side_w / v['left'].width,
          'front': end_h * side_h / v['front'].height, 'rear': end_h * side_h / v['rear'].height,
          'dorsal': min(min(top_w * side_w, MAXW) / v['dorsal'].width, top_h / v['dorsal'].height),
          'ventral': min(min(top_w * side_w, MAXW) / v['ventral'].width, top_h / v['ventral'].height)}
    for i, n in enumerate(['front', 'right', 'rear', 'left', 'dorsal', 'ventral']):
        place(v[n], sc[n], f'{prefix}-{i}', lift=pitch_lift if n in ('dorsal', 'ventral') else 0, full=n in ('dorsal', 'ventral'))

six('guineapig', DL / 'Gemini_Generated_Image_2z13k2z13k2z13k2.png', 620, 1.0, 0.92, 40, cuts=(0, .253, .693, 1))     # its top view starts above the one-third line
six('frog', DL / 'Gemini_Generated_Image_j0xf14j0xf14j0xf.png', 560, 0.92, 1.0, 20, top_h=380)   # legs splay wide from above
