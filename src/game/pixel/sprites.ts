// Pixel-art look: which sprite of the Glade 8×8 pack stands for each map cell.
//
// Pure lookups, no canvas: the engine's CellTags (what a cell is) and the map's tiles (what is
// around it) go in; sheet + sprite names come out. Anything without a sprite returns null and
// the painter falls back to the cell's ASCII glyph, so a new tile never disappears.

import type { CellTag } from '../screen';
import { NPCS } from '../constants';

/** Where a sprite lives: a named sheet (pixel rects) or a tileset (tile-grid rects). */
export type SheetName =
  | 'farm' | 'characters' | 'creatures' | 'items' | 'tools' | 'world_props' | 'buildings' | 'interiors'
  | 'effects' | 'portraits' | 'world' | 'farmtiles' | 'building_pieces';

export type SpriteRef = { sheet: SheetName; name: string };

/** The atlas map written by scripts/build-pixel-assets.py (public/assets/glade8/atlas.json). */
export type AtlasData = {
  cell: number;
  palettes: string[];
  sheets: Record<string, Record<string, [number, number, number, number]>>;
  /** Blob autotiles: set name -> 8-bit neighbour key (N NE E SE S SW W NW) -> tile [x, y]. */
  blobs: Record<string, Record<string, [number, number]>>;
  /** Farm tileset props, in tiles: [x, y, w, h]. */
  props: Record<string, [number, number, number, number]>;
  /** World tileset named tiles, in tiles: [x, y, w, h]. */
  named: Record<string, [number, number, number, number]>;
  /** Building pieces on building_pieces.png, in pixels. */
  buildings: Record<string, Partial<Record<BuildingPiece, [number, number, number, number]>>>;
};

export type BuildingPiece = 'roofTop' | 'roof' | 'roofLeft' | 'roofRight' | 'wall' | 'window' | 'door';

/** Read-only view of the current map, for neighbours and the things tags don't carry. */
export type PixelWorld = {
  name: string;
  w: number;
  h: number;
  indoor: boolean;
  tile(x: number, y: number): string;
  doors: Record<string, string>;
  deco: Record<string, [string, string]>;
  signs: Record<string, string>;
  /** Forage item lying on a cell, if any. */
  forageAt(x: number, y: number): string | undefined;
  /** A stable object for the map (its building layout is worked out once per key). */
  cacheKey?: object;
};

const key = (x: number, y: number) => `${x},${y}`;

/** A stable 0..1 hash per world cell (variants that don't flicker). */
export function cellHash(x: number, y: number, s = 0): number {
  let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ------------------------------------------------------------------------- terrain

export type Ground = 'grass' | 'dirt' | 'sand' | 'path' | 'water' | 'floor' | 'mwall' | 'cliff' | 'ifloor' | 'iwall' | 'void';

const SAND_MAPS = new Set(['beach', 'point']);
const WATER_TILES = new Set(['water', 'pond', 'spring', 'ice', 'ferry_boat']);
const PATH_TILES = new Set(['path', 'farm_path', 'farm_glass_path', 'fountain']);
const MINE_FLOOR = new Set(['mfloor', 'up', 'down', 'exit', 'pocket_seam', 'pocket_geode', 'pocket_moss']);

/** The ground a tile sits on (what is drawn under any object). */
export function groundOf(tile: string, w: Pick<PixelWorld, 'name' | 'indoor'>): Ground {
  if (tile === 'void') return 'void';
  if (w.name === 'mine') return tile === 'mwall' || tile === 'wall' ? 'mwall' : 'floor';
  if (w.indoor) return tile === 'iwall' || tile === 'wall' ? 'iwall' : 'ifloor';
  if (WATER_TILES.has(tile)) return 'water';
  if (tile === 'bridge') return 'water';
  if (PATH_TILES.has(tile)) return 'path';
  if (tile === 'sand') return 'sand';
  if (tile === 'field') return 'dirt';
  if (tile === 'cliff') return 'cliff';
  if (MINE_FLOOR.has(tile)) return 'floor';
  return SAND_MAPS.has(w.name) ? 'sand' : 'grass';
}

const SIDES: [number, number][] = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];

/**
 * The 8-bit blob key (N NE E SE S SW W NW; 1 = same terrain) for a cell. Corners only count when
 * both sides next to them do, as in a 47-tile blob set. Off-map neighbours count as the same.
 */
export function blobKey(same: (x: number, y: number) => boolean, x: number, y: number): string {
  const b = SIDES.map(([dx, dy]) => same(x + dx, y + dy));
  for (const c of [1, 3, 5, 7]) b[c] = b[c] && b[c - 1] && b[(c + 1) % 8];
  return b.map((v) => (v ? '1' : '0')).join('');
}

/** Look a blob up, falling back to the same key without corners, then to a full tile. */
export function blobTile(set: Record<string, [number, number]> | undefined, k: string): [number, number] | null {
  if (!set) return null;
  if (set[k]) return set[k];
  const noCorners = k.split('').map((c, i) => (i % 2 ? '0' : c)).join('');
  return set[noCorners] ?? set['11111111'] ?? null;
}

/**
 * Ground tiles for a cell, bottom first: a tileset name plus a tile position or named sprite.
 * The world tileset holds grass-over-sand, sea-in-sand, path-in-grass and mine walls; the farm
 * tileset holds grass-over-dirt and water-in-grass.
 */
export type GroundLayer = { sheet: 'world' | 'farmtiles' | 'interiors'; tile?: [number, number]; name?: string; half?: 'top' | 'bottom' };

export function groundLayers(world: PixelWorld, atlas: Pick<AtlasData, 'blobs'>, x: number, y: number): GroundLayer[] {
  const tileAt = (tx: number, ty: number) => (tx < 0 || ty < 0 || tx >= world.w || ty >= world.h ? null : world.tile(tx, ty));
  const groundAt = (tx: number, ty: number) => {
    const t = tileAt(tx, ty);
    return t === null ? null : groundOf(t, world);
  };
  const g = groundAt(x, y);
  const is = (...kinds: Ground[]) => (tx: number, ty: number) => {
    const n = groundAt(tx, ty);
    return n === null || kinds.includes(n);
  };
  const out: GroundLayer[] = [];
  const blob = (sheet: 'world' | 'farmtiles', set: string, same: (tx: number, ty: number) => boolean) => {
    const t = blobTile(atlas.blobs[set], blobKey(same, x, y));
    if (t) out.push({ sheet, tile: t });
  };
  const sandMap = SAND_MAPS.has(world.name);
  switch (g) {
    case 'grass': {
      const nearDirt = SIDES.some(([dx, dy]) => groundAt(x + dx, y + dy) === 'dirt');
      const nearSand = SIDES.some(([dx, dy]) => groundAt(x + dx, y + dy) === 'sand');
      if (nearSand) {
        out.push({ sheet: 'world', name: 'sand' });
        blob('world', 'grass_sand', (tx, ty) => groundAt(tx, ty) !== 'sand');
      } else if (nearDirt) {
        out.push({ sheet: 'farmtiles', name: 'dirt' });
        blob('farmtiles', 'farm_grass', (tx, ty) => groundAt(tx, ty) !== 'dirt');
      } else {
        blob('farmtiles', 'farm_grass', () => true);
      }
      break;
    }
    case 'dirt':
      out.push({ sheet: 'farmtiles', name: cellHash(x, y, 3) < 0.15 ? 'dirt-var1' : 'dirt' });
      break;
    case 'sand': {
      const r = cellHash(x, y, 5);
      out.push({ sheet: 'world', name: r < 0.06 ? 'sand-shell' : r < 0.16 ? 'sand-pebble' : 'sand' });
      break;
    }
    case 'path':
      blob('world', 'path_grass', is('path'));
      break;
    case 'water':
      if (sandMap) {
        out.push({ sheet: 'world', name: 'sand' });
        blob('world', 'sea_sand', is('water'));
      } else {
        blob('farmtiles', 'farm_water', is('water'));
      }
      break;
    case 'cliff': {
      out.push({ sheet: 'world', name: 'floor' });
      const l = groundAt(x - 1, y) === 'cliff';
      const r = groundAt(x + 1, y) === 'cliff';
      out.push({ sheet: 'world', name: l && r ? 'cliff face' : !l && r ? 'cliff face left' : l && !r ? 'cliff face right' : 'cliff face' });
      break;
    }
    case 'floor':
      out.push({ sheet: 'world', name: cellHash(x, y, 7) < 0.2 ? 'floor-var' : 'floor' });
      break;
    case 'mwall': {
      out.push({ sheet: 'world', name: 'floor' });
      blob('world', 'wall_floor', is('mwall', 'void'));
      if (groundAt(x, y + 1) === 'floor') out.push({ sheet: 'world', name: 'mine wall face' });
      break;
    }
    case 'ifloor':
      out.push({ sheet: 'interiors', name: interiorFloor(world.name) });
      break;
    case 'iwall': {
      const below = groundAt(x, y + 1);
      out.push({ sheet: 'interiors', name: interiorWall(world.name), half: below === 'iwall' ? 'top' : 'bottom' });
      break;
    }
    default:
      break;
  }
  return out;
}

function interiorFloor(map: string): string {
  if (['supermarket', 'clinic', 'library', 'museum'].includes(map)) return 'floor tile';
  if (['church', 'blacksmith', 'carpenter'].includes(map)) return 'floor stone';
  if (['inn', 'mayor'].includes(map)) return 'floor carpet';
  if (['barn', 'coop', 'poultry', 'yodel', 'winery'].includes(map)) return 'floor wood dark';
  return 'floor wood';
}

function interiorWall(map: string): string {
  if (['church', 'blacksmith', 'museum'].includes(map)) return 'wall stone';
  if (['supermarket', 'clinic', 'library'].includes(map)) return 'wall plaster';
  if (['inn', 'mayor'].includes(map)) return 'wall paper';
  return 'wall wood';
}

// ------------------------------------------------------------------------- buildings

/** Engine door ids -> building fronts in the pack (unlisted doors use the tool shed). */
export const DOOR_BUILDING: Record<string, string> = {
  house_in: 'Farmhouse',
  coop: 'Chicken coop',
  barn: 'Barn',
  supermarket: 'Supermarket',
  mayor: "Mayor's house",
  church: 'Church',
  clinic: 'Clinic',
  inn: 'Inn',
  library: 'Library',
  museum: 'Brackenford Museum',
  carpenter: "Ingrid's Workshop",
  poultry: 'Feathercote',
  yodel: 'Highmeadow Dairy',
  winery: 'Thornvale Vineyard',
  sprites: 'Hearthfolk hut',
  blacksmith: "Hilde's Forge",
  kai_shack: 'Tool shed',
  zack: 'Inn',
};

const BUILDING_TILES = new Set(['roof', 'wall', 'door']);
const buildingCache = new WeakMap<object, Map<string, string>>();

/** Which building front each roof/wall/door cell of a map belongs to (flood fill from its door). */
export function buildingOf(world: PixelWorld, x: number, y: number, cacheKey: object = world.cacheKey ?? world): string {
  let map = buildingCache.get(cacheKey);
  if (!map) {
    map = new Map();
    const seen = new Set<string>();
    for (let sy = 0; sy < world.h; sy++) {
      for (let sx = 0; sx < world.w; sx++) {
        if (seen.has(key(sx, sy)) || !BUILDING_TILES.has(world.tile(sx, sy))) continue;
        const cells: string[] = [];
        let door: string | undefined;
        const stack: [number, number][] = [[sx, sy]];
        seen.add(key(sx, sy));
        while (stack.length) {
          const [cx, cy] = stack.pop()!;
          const k = key(cx, cy);
          cells.push(k);
          if (world.doors[k]) door = world.doors[k];
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = cx + dx;
            const ny = cy + dy;
            const nk = key(nx, ny);
            if (nx < 0 || ny < 0 || nx >= world.w || ny >= world.h || seen.has(nk)) continue;
            if (!BUILDING_TILES.has(world.tile(nx, ny))) continue;
            seen.add(nk);
            stack.push([nx, ny]);
          }
        }
        const name = (door && DOOR_BUILDING[door]) || 'Tool shed';
        for (const c of cells) map.set(c, name);
      }
    }
    buildingCache.set(cacheKey, map);
  }
  return map.get(key(x, y)) ?? 'Tool shed';
}

/** The building piece for a roof, wall or door cell. */
export function buildingPiece(world: PixelWorld, x: number, y: number, night = false): { building: string; piece: BuildingPiece } | null {
  const t = world.tile(x, y);
  if (!BUILDING_TILES.has(t)) return null;
  let building = buildingOf(world, x, y);
  if (building === 'Farmhouse' && night) building = 'Farmhouse night';
  if (t === 'door') return { building, piece: 'door' };
  if (t === 'wall') {
    const d = world.deco[key(x, y)];
    return { building, piece: d && d[0] === '=' ? 'window' : 'wall' };
  }
  const roofAt = (tx: number, ty: number) => tx >= 0 && ty >= 0 && tx < world.w && ty < world.h && world.tile(tx, ty) === 'roof';
  if (!roofAt(x, y - 1)) return { building, piece: 'roofTop' };
  if (!roofAt(x - 1, y)) return { building, piece: 'roofLeft' };
  if (!roofAt(x + 1, y)) return { building, piece: 'roofRight' };
  return { building, piece: 'roof' };
}

// ------------------------------------------------------------------------- objects

const FLOWERS = ['daisies', 'buttercups', 'poppies', 'violets'];

const OBJ_SPRITES: Record<string, string> = {
  weed: 'weed',
  stone: 'small stone',
  rock: 'small stone',
  fossil: 'small stone',
  branch: 'branch',
  stump: 'stump small',
  boulder: 'boulder',
  starrock: 'star rock',
  dig: 'soil dig spot wriggle',
};

const PROP_TILES: Record<string, SpriteRef> = {
  bin: { sheet: 'farm', name: 'shipping bin' },
  bench: { sheet: 'world_props', name: 'bench' },
  farm_bench: { sheet: 'world_props', name: 'bench' },
  farm_drift_bench: { sheet: 'world_props', name: 'bench' },
  stall: { sheet: 'world_props', name: 'market stall' },
  trash: { sheet: 'world_props', name: 'barrel' },
  pantry: { sheet: 'world_props', name: 'crate' },
  mill: { sheet: 'world_props', name: 'haystack' },
  stable: { sheet: 'world_props', name: 'haystack' },
  doghouse: { sheet: 'world_props', name: 'crate' },
  cave: { sheet: 'world_props', name: 'mine entrance' },
  up: { sheet: 'world_props', name: 'ladder up' },
  down: { sheet: 'world_props', name: 'ladder down' },
  farm_scarecrow: { sheet: 'farm', name: 'scarecrow' },
  plotsign: { sheet: 'farm', name: 'plot sign' },
  farm_harbor_post: { sheet: 'world_props', name: 'sign post' },
  farm_cask: { sheet: 'interiors', name: 'cask rack' },
  farm_cask_work: { sheet: 'interiors', name: 'cask rack' },
  farm_cask_ready: { sheet: 'interiors', name: 'cask rack' },
  rain_barrel: { sheet: 'world_props', name: 'barrel' },
  // indoors
  bed: { sheet: 'interiors', name: 'bed' },
  table: { sheet: 'interiors', name: 'table' },
  tv: { sheet: 'interiors', name: 'tv' },
  cal: { sheet: 'interiors', name: 'calendar' },
  counter: { sheet: 'interiors', name: 'counter' },
  bookcase: { sheet: 'interiors', name: 'bookcase' },
  kitchen: { sheet: 'interiors', name: 'stove' },
  shelf: { sheet: 'interiors', name: 'shop shelf' },
  mantel: { sheet: 'interiors', name: 'wall shelf' },
  bath: { sheet: 'interiors', name: 'bath' },
  clock: { sheet: 'interiors', name: 'grandfather clock' },
  mirror: { sheet: 'interiors', name: 'mirror' },
  fridge: { sheet: 'interiors', name: 'fridge' },
  cabinet: { sheet: 'interiors', name: 'cabinet' },
  rug: { sheet: 'interiors', name: 'rug' },
  record_player: { sheet: 'interiors', name: 'record player' },
  vase: { sheet: 'interiors', name: 'plant pot' },
  exit: { sheet: 'interiors', name: 'door mat' },
};

/** Furniture letters from interior layouts ('furn' tiles) by their glyph. */
const FURN_GLYPH: Record<string, SpriteRef> = {
  H: { sheet: 'interiors', name: 'shop shelf' },
  '=': { sheet: 'interiors', name: 'counter' },
  '&': { sheet: 'interiors', name: 'stove' },
  h: { sheet: 'interiors', name: 'chair' },
  o: { sheet: 'interiors', name: 'stool' },
  '*': { sheet: 'interiors', name: 'plant pot' },
  n: { sheet: 'interiors', name: 'table' },
  '|': { sheet: 'interiors', name: 'bookcase' },
};

/**
 * The object drawn over a cell's ground (crop, weed, tree, sign, furniture...), or null when the
 * cell is bare ground. `glyph` is the engine's character for the cell, used for furniture.
 */
export function objectSprite(
  world: PixelWorld,
  tag: CellTag,
  glyph: string,
  minutes = 720,
): SpriteRef[] | null {
  const t = tag.t;
  const x = tag.wx ?? 0;
  const y = tag.wy ?? 0;
  const k = tag.k ?? '';
  if (k.startsWith('obj:')) {
    const obj = k.slice(4);
    if (obj === 'weed') return [{ sheet: 'farm', name: cellHash(x, y, 9) < 0.4 ? 'weed tall' : 'weed' }];
    const name = OBJ_SPRITES[obj];
    return name ? [{ sheet: 'farm', name }] : null;
  }
  if (k === 'forage') {
    const item = world.forageAt(x, y);
    return item ? [{ sheet: 'items', name: item }] : null;
  }
  if (k === 'soil' || k === 'soil:wet' || k.startsWith('crop:')) {
    const wet = k.endsWith(':wet') || k === 'soil:wet';
    const soil: SpriteRef = { sheet: 'farm', name: tag.compost ? 'soil fertilised' : wet ? 'soil watered' : 'soil dry' };
    if (!k.startsWith('crop:')) return [soil];
    const stage = k.split(':')[1];
    const crop =
      stage === 'seed' ? 'crop seeded'
        : stage === 'sprout' ? 'crop sprout'
          : stage === 'young' ? 'crop young'
            : `${tag.cropName} mature`;
    return [soil, { sheet: 'farm', name: crop }];
  }
  switch (t) {
    case 'tree':
    case 'orchard_tree':
    case 'shade_tree':
      return [{ sheet: 'farmtiles', name: t === 'orchard_tree' ? 'berry bush' : cellHash(x, y, 11) < 0.7 ? 'tree' : 'small tree' }];
    case 'flower':
      return [{ sheet: 'farmtiles', name: FLOWERS[Math.floor(cellHash(x, y, 13) * FLOWERS.length)] }];
    case 'sign': {
      const sign = world.signs[key(x, y)];
      if (sign === 'request_board') return [{ sheet: 'world_props', name: 'request board' }];
      if (sign && sign.startsWith('Fingerpost')) return [{ sheet: 'world_props', name: 'fingerpost' }];
      return [{ sheet: 'world_props', name: 'sign post' }];
    }
    case 'lamp':
    case 'farm_lamp':
    case 'farm_shell_lamp':
    case 'town_lantern': {
      if (world.indoor) return [{ sheet: 'interiors', name: 'lamp' }];
      const lit = minutes >= 17 * 60 || minutes < 6 * 60;
      return [{ sheet: 'world_props', name: lit ? 'lamp post' : 'lamp post unlit' }];
    }
    case 'fireplace':
      return [{ sheet: 'interiors', name: Math.floor(minutes) % 2 ? 'fireplace B' : 'fireplace A' }];
    case 'bridge': {
      const v = ['bridge', 'path'].includes(world.tile(x, y - 1)) || ['bridge', 'path'].includes(world.tile(x, y + 1));
      return [{ sheet: 'world_props', name: v ? 'bridge vertical' : 'bridge middle' }];
    }
    case 'farm_fence':
      return [{ sheet: 'world', name: fenceName(world, x, y) }];
    case 'furn':
      return FURN_GLYPH[glyph] ? [FURN_GLYPH[glyph]] : null;
    default:
      break;
  }
  const prop = PROP_TILES[t];
  return prop ? [prop] : null;
}

function fenceName(world: PixelWorld, x: number, y: number): string {
  const f = (tx: number, ty: number) => world.tile(tx, ty) === 'farm_fence';
  const m = (f(x, y - 1) ? 1 : 0) + (f(x + 1, y) ? 2 : 0) + (f(x, y + 1) ? 4 : 0) + (f(x - 1, y) ? 8 : 0);
  const sides = ['N', 'E', 'S', 'W'].filter((_, i) => m & (1 << i)).join('');
  return `wood fence ${String(m).padStart(2, '0')}${sides ? ' ' + sides : ''}`;
}

// ------------------------------------------------------------------------- creatures

/** Villager name for an NPC glyph. */
const NPC_BY_GLYPH: Record<string, string> = Object.fromEntries(
  Object.entries(NPCS as Record<string, { g: string }>).map(([name, d]) => [d.g, name]),
);

export function npcName(glyph: string): string | undefined {
  return NPC_BY_GLYPH[glyph];
}

export type Facing = 'down' | 'up' | 'left' | 'right';

export function facingOf(face?: [number, number]): Facing {
  if (!face) return 'down';
  const [fx, fy] = face;
  if (Math.abs(fx) > Math.abs(fy)) return fx > 0 ? 'right' : 'left';
  return fy < 0 ? 'up' : 'down';
}

/**
 * The sprite for whoever stands on a cell. `walking` picks a walk frame; `t` animates idles.
 * Returns null for creatures the pack has no sprite for (insects, festival guests, etc.).
 */
export function entitySprite(
  tag: CellTag,
  glyph: string,
  opts: { walking?: boolean; t?: number; sheets?: Record<string, Record<string, unknown>> } = {},
): SpriteRef | null {
  const t = opts.t ?? 0;
  const has = (sheet: string, name: string) => !opts.sheets || !!opts.sheets[sheet]?.[name];
  const beat = Math.floor(t * 4) % 2 === 0;
  const x = tag.wx ?? 0;
  const y = tag.wy ?? 0;
  switch (tag.ent) {
    case 'player': {
      const dir = facingOf(tag.face);
      const frame = opts.walking ? (beat ? 'walkA' : 'walkB') : 'idle';
      return { sheet: 'characters', name: `Player ${dir} ${frame}` };
    }
    case 'npc': {
      const n = npcName(glyph);
      if (!n) return null;
      const name = `${n} down idle`;
      return has('characters', name) ? { sheet: 'characters', name } : null;
    }
    case 'animal': {
      const side = cellHash(x, y, Math.floor(t / 3)) < 0.5 ? 'right' : 'left';
      if (glyph === 'c') return { sheet: 'creatures', name: `chicken ${side} ${beat ? 'idle' : 'peck'}` };
      if (glyph === 'C') return { sheet: 'creatures', name: `cow ${side} ${beat ? 'idle' : 'eat'}` };
      if (glyph === 'S') return { sheet: 'creatures', name: `sheep ${side} idle` };
      if (glyph === 's') return { sheet: 'creatures', name: `sheep ${side} sheared` };
      return null;
    }
    case 'pet': {
      if (glyph === 'd') return { sheet: 'creatures', name: beat ? 'dog sit' : 'dog right idle' };
      if (glyph === 'f') return { sheet: 'creatures', name: 'cat left idle' };
      if (glyph === 'H') return { sheet: 'creatures', name: 'horse left idle' };
      return null;
    }
    case 'wisp':
      return { sheet: 'effects', name: beat ? 'firefly 1' : 'firefly 2' };
    default:
      return null;
  }
}
