// Pixel-art look: the Glade 8×8 pack laid over the engine's map cells.
import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Screen } from './screen';
import { Game } from './engine';
import { build_valley, build_house, type GameMap } from './map';
import { NPCS } from './constants';
import {
  type AtlasData, type PixelWorld,
  blobKey, blobTile, buildingOf, buildingPiece, entitySprite, groundLayers, groundOf, objectSprite, npcName, facingOf,
} from './pixel/sprites';
import { pixelPick, pixelView, spriteRect, lightAt, litColour } from './pixel/render';
import { toZx, ZX_COLOURS } from './zx';

const atlas: AtlasData = JSON.parse(readFileSync(join(process.cwd(), 'public/assets/glade8/atlas.json'), 'utf8'));

const store: Record<string, string> = {};
before(() => {
  (globalThis as any).localStorage = {
    getItem: (k: string) => store[k] ?? null,
    setItem: (k: string, v: string) => { store[k] = String(v); },
    removeItem: (k: string) => { delete store[k]; },
  };
});

function worldOf(m: GameMap, name = m.name, forage: Record<string, string> = {}): PixelWorld {
  return {
    name, w: m.w, h: m.h, indoor: !!m.indoor,
    tile: (x, y) => m.tile(x, y), doors: m.doors, deco: m.deco, signs: m.signs,
    forageAt: (x, y) => forage[`${x},${y}`], cacheKey: m,
  };
}

describe('pixel look: pack files', () => {
  test('the ZX Spectrum pack ships every sheet the painter loads', () => {
    const files = ['farm', 'characters', 'creatures', 'items', 'tools', 'world_props', 'interiors', 'effects', 'portraits',
      'building_pieces', 'glade_world_8x8', 'glade_world_8x8_autumn', 'glade_world_8x8_winter',
      'glade_tileset_8x8', 'glade_tileset_8x8_autumn', 'glade_tileset_8x8_winter'];
    for (const f of files) assert.ok(readFileSync(join(process.cwd(), `public/assets/glade8/${f}.png`)).length > 0, f);
  });

  test('every blob set has its full tile and its 47 shapes', () => {
    for (const [name, set] of Object.entries(atlas.blobs)) {
      assert.equal(Object.keys(set).length, 47, name);
      assert.ok(set['11111111'], `${name} full`);
    }
  });
});

describe('pixel look: terrain', () => {
  test('blob keys drop corners unless both sides match', () => {
    const same = (x: number, y: number) => !(x === 1 && y === -1); // only the NE corner differs
    assert.equal(blobKey(same, 0, 0), '10111111');
    const onlyNE = (x: number, y: number) => x === 1 && y === -1;
    assert.equal(blobKey(onlyNE, 0, 0), '00000000');
    assert.deepEqual(blobTile(atlas.blobs.farm_grass, '11111111'), atlas.blobs.farm_grass['11111111']);
  });

  test('ground kinds follow the tile and the map', () => {
    assert.equal(groundOf('grass', { name: 'farm', indoor: false }), 'grass');
    assert.equal(groundOf('tree', { name: 'beach', indoor: false }), 'sand');
    assert.equal(groundOf('field', { name: 'farm', indoor: false }), 'dirt');
    assert.equal(groundOf('bridge', { name: 'town', indoor: false }), 'water');
    assert.equal(groundOf('mwall', { name: 'mine', indoor: true }), 'mwall');
    assert.equal(groundOf('iwall', { name: 'house', indoor: true }), 'iwall');
  });

  test('every cell of every map has ground art, and every object it names is in the pack', () => {
    const maps: Record<string, GameMap> = { ...build_valley(), house: build_house() };
    for (const [name, m] of Object.entries(maps)) {
      const w = worldOf(m, name);
      for (let y = 0; y < m.h; y++) {
        for (let x = 0; x < m.w; x++) {
          const layers = groundLayers(w, atlas, x, y);
          assert.ok(layers.length > 0 || m.tile(x, y) === 'void', `${name} ${x},${y} ${m.tile(x, y)}`);
          for (const l of layers) {
            const r = l.tile ? spriteRect(atlas, { sheet: l.sheet, tile: l.tile }) : spriteRect(atlas, { sheet: l.sheet, name: l.name! });
            assert.ok(r, `${name} ${x},${y}: ${l.sheet} ${l.name}`);
          }
          const objs = objectSprite(w, { t: m.tile(x, y), wx: x, wy: y }, '') ?? [];
          for (const ref of objs) assert.ok(spriteRect(atlas, ref), `${name} ${x},${y}: ${ref.sheet} ${ref.name}`);
        }
      }
    }
  });
});

describe('pixel look: buildings', () => {
  test('farm buildings take their own fronts', () => {
    const m = build_valley().farm;
    const w = worldOf(m);
    assert.equal(buildingOf(w, 8, 4), 'Farmhouse');
    assert.equal(buildingOf(w, 20, 4), 'Chicken coop');
    assert.equal(buildingOf(w, 32, 4), 'Barn');
    assert.deepEqual(buildingPiece(w, 8, 5), { building: 'Farmhouse', piece: 'door' });
    assert.equal(buildingPiece(w, 8, 1)?.piece, 'roofTop');
    assert.equal(buildingPiece(w, 8, 5, true)?.building, 'Farmhouse night');
    assert.equal(buildingPiece(w, 2, 9), null);
  });

  test('town buildings map to the pack, and every piece exists', () => {
    const m = build_valley().town;
    const w = worldOf(m);
    assert.equal(buildingOf(w, 8, 5), 'Supermarket');
    assert.equal(buildingOf(w, 22, 18), 'Inn');
    for (const [name, pieces] of Object.entries(atlas.buildings)) {
      for (const p of ['roofTop', 'roof', 'roofLeft', 'roofRight', 'wall'] as const) assert.ok(pieces[p], `${name} ${p}`);
    }
  });
});

describe('pixel look: objects and creatures', () => {
  const w = worldOf(build_valley().farm, 'farm', { '5,5': 'Wild Grape' });

  test('soil and crops by stage', () => {
    assert.deepEqual(objectSprite(w, { t: 'field', k: 'soil:wet', wx: 3, wy: 9 }, '.'), [{ sheet: 'farm', name: 'soil watered' }]);
    const ripe = objectSprite(w, { t: 'field', k: 'crop:ripe', cropName: 'Turnip', wx: 3, wy: 9 }, '');
    assert.deepEqual(ripe?.map((r) => r.name), ['soil dry', 'Turnip mature']);
    const sprout = objectSprite(w, { t: 'field', k: 'crop:sprout:wet', cropName: 'Corn', wx: 3, wy: 9 }, '');
    assert.deepEqual(sprout?.map((r) => r.name), ['soil watered', 'crop sprout']);
    for (const ref of [...ripe!, ...sprout!]) assert.ok(spriteRect(atlas, ref), ref.name);
  });

  test('field clutter and forage', () => {
    for (const k of ['obj:weed', 'obj:stone', 'obj:branch', 'obj:stump', 'obj:boulder', 'obj:dig', 'obj:starrock']) {
      const refs = objectSprite(w, { t: 'field', k, wx: 4, wy: 12 }, '');
      assert.ok(refs && spriteRect(atlas, refs[0]), k);
    }
    const grape = objectSprite(w, { t: 'grass', k: 'forage', wx: 5, wy: 5 }, '%');
    assert.deepEqual(grape, [{ sheet: 'items', name: 'Wild Grape' }]);
    assert.ok(spriteRect(atlas, grape![0]));
  });

  test('the player faces and walks; villagers and animals have sprites', () => {
    assert.equal(facingOf([0, -1]), 'up');
    assert.equal(facingOf([-1, 0]), 'left');
    assert.equal(entitySprite({ t: 'grass', ent: 'player', face: [1, 0] }, '@')?.name, 'Player right idle');
    assert.match(entitySprite({ t: 'grass', ent: 'player', face: [0, 1] }, '@', { walking: true })!.name, /^Player down walk[AB]$/);
    assert.equal(npcName('O'), 'Odessa');
    const npc = entitySprite({ t: 'grass', ent: 'npc' }, 'O', { sheets: atlas.sheets });
    assert.equal(npc?.name, 'Odessa down idle');
    assert.equal(entitySprite({ t: 'grass', ent: 'npc' }, 'Ω', { sheets: atlas.sheets }), null, 'no sprite: the glyph stays');
    for (const [ent, g] of [['animal', 'c'], ['animal', 'C'], ['animal', 'S'], ['animal', 's'], ['pet', 'd'], ['pet', 'f'], ['pet', 'H'], ['wisp', '✦']]) {
      const ref = entitySprite({ t: 'grass', ent, wx: 1, wy: 1 }, g);
      assert.ok(ref && spriteRect(atlas, ref), `${ent} ${g}`);
    }
    // every villager drawn in the pack is one the game knows, and is found again by its glyph
    for (const n of Object.keys(atlas.sheets.characters).filter((k) => k.endsWith(' down idle') && !k.startsWith('Player'))) {
      const name = n.replace(' down idle', '');
      const g = (NPCS as Record<string, { g: string }>)[name]?.g;
      assert.ok(g, `${name} is a villager`);
      assert.equal(npcName(g), name);
    }
  });

  test('the light steps like Spectrum attributes: day, dusk, night', () => {
    assert.equal(lightAt(12 * 60), 'day');
    assert.equal(lightAt(18 * 60), 'dusk');
    assert.equal(lightAt(22 * 60), 'night');
    assert.equal(lightAt(5 * 60), 'dusk');
    assert.equal(lightAt(7 * 60), 'day');
  });

  test('dusk drops BRIGHT; night paints land blue but keeps lamps yellow', () => {
    assert.equal(litColour('00ff00', 'dusk', true), '00d800');
    assert.equal(litColour('00ff00', 'night', true), '0000ff');
    assert.equal(litColour('d80000', 'night', true), '0000d8');
    // a lamp post keeps its glow; yellow land (sand, a roof's trim) does not
    assert.equal(litColour('ffff00', 'night', true, false, true), 'ffff00');
    assert.equal(litColour('d8d800', 'night', true), '0000d8');
    assert.equal(litColour('d8d8d8', 'night', true), '0000ff');
    assert.equal(litColour('ffffff', 'night', true), '00d8d8');
    assert.equal(litColour('ff0000', 'night', false), 'd80000');
    assert.equal(litColour('000000', 'night', true), '000000');
    for (const c of ZX_COLOURS) {
      for (const l of ['day', 'dusk', 'night', 'warm'] as const) {
        for (const odd of [false, true]) {
          assert.ok(ZX_COLOURS.includes(litColour(c, l, true, odd)), `${c} ${l}`);
          assert.ok(ZX_COLOURS.includes(litColour(c, l, false, odd)), `${c} ${l}`);
        }
      }
    }
  });

  test('night dithers big dark fills with black so shapes keep their weight', () => {
    // blue water, red walls and magenta roofs: a blue-and-black checkerboard
    for (const c of ['0000d8', 'd80000', 'd800d8']) {
      assert.equal(litColour(c, 'night', true, false), '0000d8');
      assert.equal(litColour(c, 'night', true, true), '000000');
    }
    // white walls and paving: the two blues
    assert.equal(litColour('d8d8d8', 'night', true, true), '0000d8');
    // sprites are never dithered
    assert.equal(litColour('d80000', 'night', false, true), 'd80000');
  });

  test('lamplight repaints land warm: light colours yellow, dark ones red', () => {
    assert.equal(litColour('ffffff', 'warm', true), 'ffff00');
    assert.equal(litColour('d8d8d8', 'warm', true), 'ffff00');
    assert.equal(litColour('00d800', 'warm', true), 'd80000');
    assert.equal(litColour('00ff00', 'warm', true), 'd8d800');
    assert.equal(litColour('0000d8', 'warm', true, true), '000000');
    assert.equal(litColour('ff00ff', 'warm', false), 'd800d8');
  });

  test('glyph colours snap to the 15 Spectrum colours', () => {
    assert.equal(toZx('#ffffff'), 'ffffff');
    assert.equal(toZx('ff9900'), 'ffff00');
    assert.equal(toZx('33ff00'), '00ff00');
    assert.equal(toZx('0066ff'), '0000ff');
    assert.equal(toZx('606060'), '0000d8');
    assert.equal(toZx('101010'), '000000');
    for (const h of ['ff0099', 'cc00ff', '3300ff', 'c0c0c0', '808080', '7a3b10']) assert.ok(ZX_COLOURS.includes(toZx(h)), h);
  });
});

describe('pixel look: layout and taps', () => {
  test('the view centres on the player and taps land on the tile drawn there', () => {
    const s = new Screen(100, 34);
    const g = new Game(s, true) as any;
    g.new_game('Ash', 'Bramble');
    g.warp('farm', 30, 15);
    g.render();
    const cw = 10;
    const ch = 20;
    const v = pixelView(s, cw, ch)!;
    assert.ok(v, 'a view');
    assert.equal(v.tile, ch);
    // the player's tile sits in the middle of the pane
    const midX = v.px + v.ox + (30 - v.wx0 + 0.5) * v.tile;
    assert.ok(Math.abs(midX - v.pw / 2) <= v.tile, `player near the middle (${midX} of ${v.pw})`);
    // tap the middle of the tile two right of the player: the engine cell for (32, 15)
    const tapX = v.px + v.ox + (32 - v.wx0 + 0.5) * v.tile;
    const tapY = v.py + v.oy + (15 - v.wy0 + 0.5) * v.tile;
    const cell = pixelPick(v, tapX, tapY)!;
    assert.ok(cell);
    const tag = s.tags[cell[1]][cell[0]]!;
    assert.deepEqual([tag.wx, tag.wy], [32, 15]);
    assert.equal(pixelPick(v, -5, tapY), null);
  });
});

describe('pixel look: compositing', () => {
  test('the layer takes the whole map pane except the HUD, dialogs and text on the pane', async () => {
    const { pixelMask } = await import('./pixel/render');
    const s = new Screen(60, 24);
    s.ctx = { view: { x: 10, y: 3, w: 8, h: 4 }, divX: 30, divY: 10 } as any;
    for (let y = 3; y < 7; y++) for (let x = 10; x < 18; x++) s.tag(x, y, { t: 'floor', wx: x - 10, wy: y - 3 });
    s.put(2, 8, 'R', '07', '00');
    s.boxes = [{ x: 20, y: 1, w: 5, h: 3 }];
    const chrome = Array.from({ length: s.h }, () => Array.from({ length: s.w }, () => ({ ui: false, ch: ' ' })));
    chrome[9][4] = { ui: true, ch: 'A' };
    const m = pixelMask(s, chrome);
    const at = (x: number, y: number) => m[y * s.w + x];
    assert.equal(at(12, 4), 1, 'a room cell');
    assert.equal(at(4, 4), 1, 'the margin beside the room (a square-tile room is wider than its text)');
    assert.equal(at(2, 8), 0, 'text on the pane');
    assert.equal(at(4, 9), 0, 'a label');
    assert.equal(at(21, 2), 0, 'a dialog');
    assert.equal(at(32, 4), 0, 'the HUD column');
    assert.equal(at(5, 11), 0, 'below the map pane');
  });
});
