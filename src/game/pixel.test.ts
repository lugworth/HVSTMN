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
import { pixelPick, pixelView, spriteRect, nightShade } from './pixel/render';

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
  test('both palettes ship every sheet the painter loads', () => {
    const files = ['farm', 'characters', 'creatures', 'items', 'tools', 'world_props', 'interiors', 'effects', 'portraits',
      'building_pieces', 'glade_world_8x8', 'glade_world_8x8_autumn', 'glade_world_8x8_winter',
      'glade_tileset_8x8', 'glade_tileset_8x8_autumn', 'glade_tileset_8x8_winter'];
    for (const pal of ['isotope', 'zx']) {
      for (const f of files) assert.ok(readFileSync(join(process.cwd(), `public/assets/glade8/${pal}/${f}.png`)).length > 0, `${pal}/${f}`);
    }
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

  test('night falls after five and lifts at six', () => {
    assert.equal(nightShade(12 * 60), 0);
    assert.ok(nightShade(18 * 60) > 0);
    assert.equal(nightShade(22 * 60), 0.5);
    assert.equal(nightShade(7 * 60), 0);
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
