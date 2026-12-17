#!/usr/bin/env python3
"""Retune the ZX Spectrum Glade sheets the way Spectrum games were drawn.

Run by build-pixel-assets.py on its copies (or alone: python3 scripts/zx_tune.py).

Why: the straight recolour filled the ground with solid green (red in autumn, white in winter)
and walls and floors with BRIGHT red, so every 8x8 cell was loud and sprites got lost. Spectrum
artists kept the play area mostly black (PAPER 0) with sparse ink detail, kept colour for the
things that matter, and used BRIGHT for highlights rather than for big fills. So:

1. Ground: in the grass blob tiles (town grass, farm grass, the grass side of paths and sand),
   the season's fill colour becomes black and its texture becomes normal-brightness ink
   (green in spring and summer, red in autumn, white in winter).
2. Floors and walls: indoor floor tiles get black paper, their board and tile lines keep
   their hue at normal brightness; indoor wall tiles lose BRIGHT.
3. Big BRIGHT fills: in buildings, interiors and the world sheets, a BRIGHT colour covering
   most of an 8x8 tile drops to its normal level; small BRIGHT details stay.

Sprites (characters, creatures, items, tools, effects) are untouched, so they stand out.
Every output pixel is still one of the 15 Spectrum colours. Needs Pillow.
"""
import json
import os
import sys

from PIL import Image

BLACK = (0, 0, 0)
N = 0xD8
F = 0xFF
NORMAL = {
    (0, 0, F): (0, 0, N), (F, 0, 0): (N, 0, 0), (F, 0, F): (N, 0, N), (0, F, 0): (0, N, 0),
    (0, F, F): (0, N, N), (F, F, 0): (N, N, 0), (F, F, F): (N, N, N),
}
SPECTRUM = {BLACK} | set(NORMAL) | set(NORMAL.values())
GREEN = {(0, N, 0), (0, F, 0)}
# the ink a season's grass texture takes once its fill turns black
SEASON_INK = {'': (0, N, 0), '_autumn': (N, 0, 0), '_winter': (N, N, N)}
# blob sets whose tiles are (partly) grass
GRASS_BLOBS = {'glade_world_8x8': ['grass_sand', 'path_grass'], 'glade_tileset_8x8': ['farm_grass']}


def rgb(p):
    return p[:3]


def grass_mask(spring, tiles, cell=8):
    """Pixels of the spring sheet that are grass: green, or a speck mostly ringed by green."""
    px = spring.load()
    mask = set()
    for tx, ty in tiles:
        for y in range(ty * cell, ty * cell + cell):
            for x in range(tx * cell, tx * cell + cell):
                c = px[x, y]
                if not c[3]:
                    continue
                if rgb(c) in GREEN:
                    mask.add((x, y))
                    continue
                ring = [px[x + dx, y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
                        if 0 <= x + dx < spring.width and 0 <= y + dy < spring.height]
                if rgb(c) != (N, N, 0) and sum(1 for r in ring if r[3] and rgb(r) in GREEN) >= 3:
                    mask.add((x, y))
    return mask


def tune_grass(out, atlas):
    for sheet, sets in GRASS_BLOBS.items():
        spring = Image.open(os.path.join(out, sheet + '.png')).convert('RGBA')
        tiles = {tuple(t) for name in sets for t in atlas['blobs'].get(name, {}).values()}
        mask = grass_mask(spring, tiles)
        for season, ink in SEASON_INK.items():
            path = os.path.join(out, sheet + season + '.png')
            im = Image.open(path).convert('RGBA')
            px = im.load()
            counts = {}
            for x, y in mask:
                counts[rgb(px[x, y])] = counts.get(rgb(px[x, y]), 0) + 1
            fill = max(counts, key=counts.get)
            for x, y in mask:
                c = rgb(px[x, y])
                px[x, y] = (*(BLACK if c == fill else ink), 255)
            im.save(path)


def is_floor(name):
    return name.startswith('floor')


def tune_floors(out, atlas):
    path = os.path.join(out, 'interiors.png')
    im = Image.open(path).convert('RGBA')
    px = im.load()
    for name, (x0, y0, w, h) in atlas['sheets']['interiors'].items():
        if name.startswith('wall ') and name != 'wall shelf':
            for y in range(y0, y0 + h):
                for x in range(x0, x0 + w):
                    if px[x, y][3]:
                        px[x, y] = (*NORMAL.get(rgb(px[x, y]), rgb(px[x, y])), 255)
            continue
        if not is_floor(name):
            continue
        counts = {}
        for y in range(y0, y0 + h):
            for x in range(x0, x0 + w):
                if px[x, y][3]:
                    counts[rgb(px[x, y])] = counts.get(rgb(px[x, y]), 0) + 1
        if not counts:
            continue
        fill = max(counts, key=counts.get)
        for y in range(y0, y0 + h):
            for x in range(x0, x0 + w):
                c = rgb(px[x, y])
                if not px[x, y][3]:
                    continue
                px[x, y] = (*(BLACK if c == fill else NORMAL.get(c, c)), 255)
    im.save(path)


def calm_bright_fills(path, share=0.4, cell=8):
    """A BRIGHT colour covering more than `share` of an 8x8 tile drops to normal in that tile."""
    im = Image.open(path).convert('RGBA')
    px = im.load()
    for ty in range(0, im.height, cell):
        for tx in range(0, im.width, cell):
            counts = {}
            for y in range(ty, min(ty + cell, im.height)):
                for x in range(tx, min(tx + cell, im.width)):
                    if px[x, y][3]:
                        counts[rgb(px[x, y])] = counts.get(rgb(px[x, y]), 0) + 1
            loud = {c for c, n in counts.items() if c in NORMAL and n > cell * cell * share}
            if not loud:
                continue
            for y in range(ty, min(ty + cell, im.height)):
                for x in range(tx, min(tx + cell, im.width)):
                    if px[x, y][3] and rgb(px[x, y]) in loud:
                        px[x, y] = (*NORMAL[rgb(px[x, y])], 255)
    im.save(path)


def check(out):
    for f in sorted(os.listdir(out)):
        if not f.endswith('.png'):
            continue
        im = Image.open(os.path.join(out, f)).convert('RGBA')
        bad = {rgb(p) for p in im.get_flattened_data() if p[3] and rgb(p) not in SPECTRUM}
        if bad:
            raise SystemExit(f'{f}: off-palette colours {sorted(bad)[:5]}')


def tune(out, atlas):
    tune_grass(out, atlas)
    tune_floors(out, atlas)
    for f in ['building_pieces', 'buildings', 'interiors']:
        calm_bright_fills(os.path.join(out, f + '.png'))
    for base in ['glade_world_8x8', 'glade_tileset_8x8']:
        for season in SEASON_INK:
            calm_bright_fills(os.path.join(out, base + season + '.png'))
    check(out)


if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, 'public', 'assets', 'glade8')
    with open(os.path.join(out, 'atlas.json')) as f:
        tune(out, json.load(f))
    print('tuned', out)
