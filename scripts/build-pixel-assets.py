#!/usr/bin/env python3
"""Copy the Glade 8x8 art pack into public/assets/glade8 and write its atlas map.

Usage:
    python3 scripts/build-pixel-assets.py ISOTOPE_ART_DIR [ZX_ART_DIR]

Each ART_DIR is the `art/` folder of a Glade Godot pack (Glade_Assets_Godot4.zip for the
Isotope Glade colours, Glade_Assets_ZX_Godot4.zip for the ZX Spectrum recolour). Both packs share
one layout, so one atlas.json serves both palettes. The script also finds the roof, wall,
window and door pieces of every building front, so the game can dress its tile-built houses.
Needs Pillow.
"""
import json
import os
import shutil
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'assets', 'glade8')

SHEETS = ['farm', 'characters', 'creatures', 'items', 'tools', 'world_props', 'buildings', 'interiors', 'effects', 'portraits']
TILES = ['glade_world_8x8', 'glade_tileset_8x8']
SEASONS = ['', '_autumn', '_winter']


def blobs(tile_json, key_of):
    """{set name: {NNEESE... bits: [x, y]}} for every terrain blob in a tileset."""
    out = {}
    for t in tile_json['tiles']:
        if t['kind'] != 'terrain':
            continue
        name = key_of(t)
        if name is None:
            continue
        # the key's last 8 digits: 1 where the neighbour (N NE E SE S SW W NW) is the same terrain
        mask = t['key'].split(':')[-1]
        if len(mask) == 8 and set(mask) <= {'0', '1'}:
            out.setdefault(name, {})[mask] = [t['x'], t['y']]
    return out


def building_pieces(im, rect):
    """Roof, wall, window and door 8x8 crops (sheet coordinates) of one building front."""
    x0, y0, w, h = rect
    px = lambda x, y: im.getpixel((x0 + x, y0 + y))
    # the roof ends at the first full-width outline row
    split = next(
        (y for y in range(6, h - 8) if px(0, y)[3] and len({px(x, y) for x in range(w)}) == 1),
        h // 2,
    )
    pieces = {
        'roofTop': [x0 + 8, y0, 8, 8],
        'roof': [x0 + 8, y0 + 8, 8, 8],
        'roofLeft': [x0, y0 + 8, 8, 8],
        'roofRight': [x0 + w - 8, y0 + 8, 8, 8],
    }
    # the plainest 8x8 block of wall: fewest pixels outside the wall's own main colours
    hist = {}
    for y in range(split + 1, h - 1):
        for x in range(1, w - 1):
            hist[px(x, y)] = hist.get(px(x, y), 0) + 1
    total = sum(hist.values())
    main, seen = set(), 0
    for c, n in sorted(hist.items(), key=lambda kv: -kv[1]):
        if seen >= total * 0.6:
            break
        main.add(c)
        seen += n
    # wall: 8 plain columns (main colours only) from the 8-row band that has the most of them,
    # copied side by side; a recipe of (x, y) column tops, so both palettes get the same tile
    plain_at = lambda x, y: all(px(x, y + j) in main for j in range(8))
    best = None
    for y in range(split + 1, h - 9):
        cols = [x for x in range(1, w - 1) if plain_at(x, y)]
        if len(cols) >= 4 and (best is None or len(cols) > len(best[1])):
            best = (y, cols)
    if best:
        y, cols = best
        run = next((cols[i:i + 8] for i in range(len(cols) - 7) if cols[i + 7] - cols[i] == 7), None)
        pick = run or [cols[i % len(cols)] for i in range(8)]
        pieces['wall'] = {'columns': [[x0 + x, y0 + y] for x in pick]}
    # the door: an 8-wide frame of one colour standing on the bottom rows, nearest the middle
    doors = []
    for x in range(1, w - 8):
        c = px(x, h - 2)
        if not c[3] or any(px(x + i, h - 2) == c for i in range(1, 7)):
            continue
        if all(px(x, y) == c and px(x + 7, y) == c for y in range(h - 7, h - 1)):
            doors.append((abs(x + 4 - w / 2), x))
    if doors:
        pieces['door'] = [x0 + min(doors)[1], y0 + h - 8, 8, 8]
    # a window: a 6x6 box whose border is one colour and whose inside holds two or more
    for y in range(split + 1, h - 6):
        found = False
        for x in range(1, w - 6):
            c = px(x, y)
            if not c[3]:
                continue
            border = [px(x + i, y) for i in range(6)] + [px(x + i, y + 5) for i in range(6)]
            border += [px(x, y + j) for j in range(6)] + [px(x + 5, y + j) for j in range(6)]
            if any(b != c for b in border):
                continue
            inside = {px(x + i, y + j) for i in range(1, 5) for j in range(1, 5)}
            if len(inside - {c}) >= 2:
                pieces['window'] = [x0 + x - 1, y0 + y - 1, 8, 8]
                found = True
                break
        if found:
            break
    return pieces


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    packs = {'isotope': sys.argv[1]}
    if len(sys.argv) > 2:
        packs['zx'] = sys.argv[2]
    first = packs['isotope']
    atlas = {'cell': 8, 'palettes': list(packs), 'sheets': {}, 'blobs': {}, 'props': {}, 'named': {}, 'buildings': {}}
    for sheet in SHEETS:
        with open(os.path.join(first, sheet + '.json')) as f:
            atlas['sheets'][sheet] = json.load(f)['sprites']
    with open(os.path.join(first, 'tiles', 'glade_world_8x8.json')) as f:
        world = json.load(f)
    atlas['blobs'].update(blobs(world, lambda t: t['key'].split(':')[0] if ':' in t['key'] else None))
    atlas['named'] = world['named']
    for t in world['tiles']:
        if ':' not in t['key']:
            atlas['named'][t['key']] = [t['x'], t['y'], 1, 1]
    with open(os.path.join(first, 'tiles', 'glade_tileset_8x8.json')) as f:
        farm = json.load(f)
    names = {0: 'farm_grass', 2: 'farm_water'}
    atlas['blobs'].update(blobs(farm, lambda t: names.get(t['terrain'])))
    atlas['props'] = farm['props']
    for t in farm['tiles']:
        if t['kind'] == 'terrain' and t['terrain'] == 1:
            atlas['props'][t['key']] = [t['x'], t['y'], 1, 1]
    bim = Image.open(os.path.join(first, 'buildings.png')).convert('RGBA')
    for name, rect in atlas['sheets']['buildings'].items():
        atlas['buildings'][name] = building_pieces(bim, rect)

    os.makedirs(OUT, exist_ok=True)
    for pal, art in packs.items():
        dest = os.path.join(OUT, pal)
        os.makedirs(dest, exist_ok=True)
        for sheet in SHEETS:
            shutil.copyfile(os.path.join(art, sheet + '.png'), os.path.join(dest, sheet + '.png'))
        for tiles in TILES:
            for season in SEASONS:
                shutil.copyfile(os.path.join(art, 'tiles', tiles + season + '.png'), os.path.join(dest, tiles + season + '.png'))
    # building pieces go on their own small sheet, one row per building
    order = ['roofTop', 'roof', 'roofLeft', 'roofRight', 'wall', 'window', 'door']
    recipes = atlas['buildings']
    atlas['buildings'] = {}
    for i, (name, pieces) in enumerate(recipes.items()):
        atlas['buildings'][name] = {k: [order.index(k) * 8, i * 8, 8, 8] for k in order if k in pieces}
    for pal, art in packs.items():
        src = Image.open(os.path.join(art, 'buildings.png')).convert('RGBA')
        sheet = Image.new('RGBA', (8 * len(order), 8 * len(recipes)), (0, 0, 0, 0))
        for i, pieces in enumerate(recipes.values()):
            for k, r in pieces.items():
                dx, dy = order.index(k) * 8, i * 8
                if isinstance(r, dict):
                    for c, (sx, sy) in enumerate(r['columns']):
                        sheet.paste(src.crop((sx, sy, sx + 1, sy + 8)), (dx + c, dy))
                else:
                    sheet.paste(src.crop((r[0], r[1], r[0] + 8, r[1] + 8)), (dx, dy))
        sheet.save(os.path.join(OUT, pal, 'building_pieces.png'))
    with open(os.path.join(OUT, 'atlas.json'), 'w') as f:
        json.dump(atlas, f, separators=(',', ':'))
    print('wrote', OUT)


if __name__ == '__main__':
    main()
