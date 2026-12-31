"""Make the web sprites of the albino mouse and rat from the photographs in src/ (already cut out on transparency).

    python tools/animal-photos/make.py

Writes the mouse and rat views and the handling holds (hold-*) to static/assets/img/animals/ at reduced resolution. animal-art.js
draws each image at the photo's original pixel size, so its maps and masks stay in the photo's pixel coordinates.
"""
from pathlib import Path
from PIL import Image

HERE = Path(__file__).parent
OUT = HERE.parent.parent / 'static' / 'assets' / 'img' / 'animals'
# hold-rat-dip-swollen-cut is hold-rat-dip-swollen cut out of its white background (near-white connected to the border)
# actophotometer-empty is actophotometer with its mouse removed (the floor rebuilt from the rows above and below it)
JOBS = {'mouse-side-r': ('mouse-side', .7), 'mouse-top': ('mouse-top-photo', .6), 'rat-top': ('rat-top-photo', .6), 'mouse-front': ('mouse-front-photo', .5), 'hold-rat-dip': ('hold-rat-dip', .7), 'actophotometer-empty': ('actophotometer', .6), 'hold-rat-dip-swollen-cut': ('hold-rat-dip-swollen', .7),
        # photographs of the handling holds, for the restraint and handling scenes (hold-scruff-upright-b is a spare)
        'hold-scruff-sc': ('hold-scruff-sc', .55), 'hold-scruff-im': ('hold-scruff-im', .5), 'hold-scruff-tilt': ('hold-scruff-tilt', .55),
        'hold-scruff-upright': ('hold-scruff-upright', .6), 'hold-restrainer': ('hold-restrainer', .5), 'hold-tail': ('hold-tail', .35),
        # the supine rat on the dissection board, and the petri dish of cut pieces (tools/animal-photos/cut_dark.py)
        'rat-supine': ('rat-supine', .45), 'rat-open': ('rat-open', .55), 'rat-open-uterus': ('rat-open-uterus', .38), 'dish-uterus': ('dish-uterus', .5), 'dish-pieces': ('dish-pieces', .4),
        # the staged rat dissection on the board, one plate per stage, all in the same frame (no cut-out: the tray is the board)
        # the closed and skin plates of the rabbit are composed first (tools/animal-photos/compose_rabbit.py)
        'bd-rabbit-closed': ('bd-rabbit-closed', .42), 'bd-rabbit-skin': ('bd-rabbit-skin', .42),
        'bd-rabbit-open': ('bd-rabbit-open', .42), 'bd-rabbit-deep': ('bd-rabbit-deep', .42),
        # the guinea pig with a shaved back (exp 30), mirrored and turned level to face right
        'guineaPig': ('guineaPig', .6511),
        'bd-gp-open': ('bd-gp-open', .42), 'bd-gp-closed': ('bd-gp-closed', .5716), 'bd-gp-gut': ('bd-gp-gut', .5716), 'bd-gp-skin': ('bd-gp-skin', .5716), 'bd-frog-closed': ('bd-frog-closed', .42), 'bd-frog-open': ('bd-frog-open', .42),
        'dish-jejunum': ('dish-jejunum', .40), 'bd-closed': ('bd-closed', .42), 'bd-skin': ('bd-skin', .42), 'bd-open': ('bd-open', .42), 'bd-deep': ('bd-deep', .42),
        # MES seizure poses (exp 03), top and side views: flexion, hind-limb extension, clonus, resting
        **{f'mes-{v}-{k}': (f'mes-{v}-{k}', .8 if v == 'top' else .55) for v in ('top', 'side') for k in ('flex', 'ext', 'clon', 'rest')}}
for src, (name, k) in JOBS.items():
    im = Image.open(HERE / 'src' / f'{src}.webp').convert('RGBA')
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(OUT / f'{name}.webp', quality=88, method=6)
    print(name, im.size, (OUT / f'{name}.webp').stat().st_size)
