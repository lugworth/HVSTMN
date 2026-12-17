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
  | 'effects' | 'portraits' | 'world' | 'valley' | 'routes' | 'foreground' | 'building_pieces';

export type SpriteRef = { sheet: SheetName; name: string };

/** Each entry is a single 8×8 tile, addressed by column and row in all three seasons. */
export const VALLEY_SPRITES: Record<string, [number, number]> = {
  oak: [0, 16], birch: [1, 16], cedar: [2, 16], fir: [3, 16], orchard: [4, 16], blossom: [5, 16],
  boulder: [6, 16], 'star rock': [7, 16], sapling: [8, 16], pine: [9, 16],
  weed: [10, 16], 'weed tall': [11, 16], stone: [12, 16],
  stump: [13, 16], branch: [14, 16], fossil: [15, 16],
  hedge: [0, 17], 'shipping bin': [1, 17], bench: [2, 17], 'market stall': [3, 17], 'sign post': [4, 17],
  'lamp post': [5, 17], 'lamp post unlit': [6, 17], 'request board': [7, 17], 'mine entrance': [8, 17],
  'canopy left': [9, 17], 'canopy right': [12, 17], 'canopy west': [13, 17], 'canopy east': [14, 17],
  bed: [0, 18], table: [1, 18], counter: [2, 18], bookcase: [3, 18], 'shop shelf': [4, 18], stove: [5, 18],
  'wall shelf': [6, 18], bath: [7, 18], 'grandfather clock': [8, 18], mirror: [9, 18], fridge: [10, 18],
  cabinet: [11, 18], rug: [12, 18], lamp: [13, 18], 'plant pot': [14, 18], 'cask rack': [15, 18],
  'soil dry': [0, 19], 'soil watered': [1, 19], 'soil fertilised': [2, 19],
  dig: [3, 19], 'bridge vertical': [4, 19], 'bridge middle': [5, 19],
  'soil fertilised wet': [6, 19], 'bridge north': [7, 19], 'bridge south': [8, 19],
  'bridge west': [9, 19], 'bridge east': [10, 19],
  daisies: [1, 20], buttercups: [2, 20], poppies: [3, 20], violets: [4, 20],
  ice: [9, 20], barrel: [1, 21], doghouse: [3, 21],
  'bed left': [0, 23], 'bed right': [1, 23], 'bed centre': [9, 24],
  tv: [2, 23], calendar: [3, 23], vase: [4, 23], 'stamp bench': [5, 23],
  'table left': [6, 23], 'table centre': [7, 23], 'table right': [8, 23],
  'table foot left': [6, 24], 'table foot centre': [7, 24], 'table foot right': [8, 24],
  'door mat': [15, 22], 'fireplace A': [14, 23], 'fireplace B': [15, 23], 'small crate': [2, 26],
  'Grass mature': [0, 27], 'Duskbell Flower mature': [1, 27],
  'Pinwheel Daisy mature': [2, 27], 'Rosecap Flower mature': [3, 27],
  'Emberbloom Flower mature': [4, 27], 'Rose Turnip mature': [5, 27],
  'Sunstripe mature': [6, 27], 'Amber Root mature': [7, 27], 'Snowheart mature': [8, 27],
  sprinkler: [9, 27], 'quality sprinkler': [10, 27], 'starsteel sprinkler': [11, 27],
  hive: [12, 27], honey: [13, 27], log: [14, 27], mushrooms: [15, 27],
  greenhouse: [0, 28], feeder: [1, 28], hay: [2, 28], mill: [4, 28],
  fingerpost: [7, 28], reeds: [13, 28], lilies: [14, 28], lotus: [15, 28],
  'stone flat': [0, 35], 'stone round': [1, 35], 'stone pair': [2, 35],
  'branch fork': [3, 35], 'branch split': [4, 35], 'branch low': [5, 35],
  'weed broad': [6, 35], 'weed bent': [7, 35],
};

// The northern half of a stand is all leaves. Trunks show along its exposed southern edge.
for (let i = 0; i < 8; i++) {
  VALLEY_SPRITES[`treeline ${i}`] = [i, 34];
  VALLEY_SPRITES[`crown ${i}`] = [8 + i, 34];
}

/** The first 26 cells are sign letters. Foreground sprites retain their hue under local lighting. */
export const FOREGROUND_SPRITES: Record<string, [number, number]> = {
  eddy: [10, 1], surf: [11, 1], 'trap up': [12, 1], 'trap set': [13, 1], 'trap ready': [14, 1],
  'cow right idle': [0, 2], 'cow left idle': [1, 2], 'cow right eat': [2, 2], 'cow left eat': [3, 2],
  'sheep right idle': [4, 2], 'sheep left idle': [5, 2], 'sheep right sheared': [6, 2], 'sheep left sheared': [7, 2],
  'horse right idle': [8, 2], 'horse left idle': [9, 2], 'rider right': [10, 2], 'rider left': [11, 2],
  'chicken left idle': [12, 2], 'chicken right idle': [13, 2], 'chicken left peck': [14, 2], 'chicken right peck': [15, 2],
  'dog right idle': [0, 3], 'dog sit': [1, 3], 'cat left idle': [2, 3],
  'Player down idle': [3, 3], 'Player down walkA': [4, 3], 'Player down walkB': [5, 3],
  'Player up idle': [6, 3], 'Player up walkA': [7, 3], 'Player up walkB': [8, 3],
  'Player right idle': [9, 3], 'Player right walkA': [10, 3], 'Player right walkB': [11, 3],
  'Player left idle': [12, 3], 'Player left walkA': [13, 3], 'Player left walkB': [14, 3],
  'villager outline': [15, 3],
  Wellkeeper: [0, 4], 'Reed Heron': [1, 4], Ferreira: [2, 4], Nico: [3, 4], Corin: [4, 4],
  Elspeth: [5, 4], Otto: [6, 4], Wes: [7, 4], Curator: [8, 4],
  '❖': [9, 4], '¤': [10, 4], '‡': [11, 4], '♦': [12, 4], '✦': [13, 4], '♣': [14, 4], '♪': [15, 4],
};

/** The atlas map written by scripts/build-pixel-assets.py (public/assets/glade8/atlas.json). */
export type AtlasData = {
  cell: number;
  sheets: Record<string, Record<string, [number, number, number, number]>>;
  /** Blob autotiles: set name -> 8-bit neighbour key (N NE E SE S SW W NW) -> tile [x, y]. */
  blobs: Record<string, Record<string, [number, number]>>;
  /** Farm tileset props, in tiles: [x, y, w, h]. */
  props: Record<string, [number, number, number, number]>;
  /** World tileset named tiles, in tiles: [x, y, w, h]. */
  named: Record<string, [number, number, number, number]>;
  /** Original piece coordinates in pixels. Fronts retain the same rows, windows and doors. */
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
  if (tile === 'field' || tile === 'plotsign' || tile === 'orchard_tree' || tile.startsWith('farm_')) return 'dirt';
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

// Interpolate between widely spaced seeds so a patch can cross a tile boundary in any direction.
function patchNoise(x: number, y: number, size: number, seed: number): number {
  const i = Math.floor(x / size), j = Math.floor(y / size);
  const u = x / size - i, v = y / size - j;
  const top = cellHash(i, j, seed) * (1 - u) + cellHash(i + 1, j, seed) * u;
  const bottom = cellHash(i, j + 1, seed) * (1 - u) + cellHash(i + 1, j + 1, seed) * u;
  return top * (1 - v) + bottom * v;
}

// Each surface is a strip of eight 8×6 blocks in the atlas's farm_grass order.
function pathSurface(map: string, tile: string): number {
  if (tile === 'farm_glass_path') return 3;
  if (tile === 'farm_path') return 0;
  switch (map) {
    case 'farm': case 'river': case 'woods': return 1; // cart track
    case 'mountain': case 'ridge': case 'grove': return 2; // slate
    case 'beach': case 'point': return 3; // seaglass
    default: return 0; // town cobbles
  }
}

/** Ground layers, bottom first. Variations are anchored to the map, even when the camera moves. */
export type GroundLayer = { sheet: 'world' | 'valley' | 'routes'; tile?: [number, number]; name?: string };

export function groundLayers(world: PixelWorld, atlas: Pick<AtlasData, 'blobs'>, x: number, y: number, t = 0): GroundLayer[] {
  const tileAt = (tx: number, ty: number) => (tx < 0 || ty < 0 || tx >= world.w || ty >= world.h ? null : world.tile(tx, ty));
  const groundAt = (tx: number, ty: number) => {
    const t = tileAt(tx, ty);
    return t === null ? null : groundOf(t, world);
  };
  const tile = tileAt(x, y);
  if (tile === null) return [];
  const g = groundOf(tile, world);
  const is = (...kinds: Ground[]) => (tx: number, ty: number) => {
    const n = groundAt(tx, ty);
    return n === null || kinds.includes(n);
  };
  const out: GroundLayer[] = [];
  const variant = (row: number, count = 16, start = 0) => {
    out.push({ sheet: 'valley', tile: [start + Math.floor(cellHash(x, y, row) * count), row] });
  };
  const sandMap = SAND_MAPS.has(world.name);
  switch (g) {
    case 'grass': {
      // Keep props clear. Tufts collect in sheltered ground and thin out at the roadside.
      if (tile !== 'grass') {
        variant(12);
        break;
      }
      let cover = 0.65 * patchNoise(x, y, 6, 37) + 0.35 * patchNoise(x, y, 2, 41);
      for (let i = 0; i < SIDES.length; i += 2) {
        const [dx, dy] = SIDES[i];
        const n = tileAt(x + dx, y + dy);
        if (n === 'tree' || n === 'shade_tree' || n === 'water' || n === 'pond') cover += 0.14;
        else if (n === 'door' || n === 'wall') cover -= 0.3;
        else if (n && PATH_TILES.has(n)) cover -= 0.12;
      }
      if (cover > 0.79) {
        // A passing breeze moves only the blade tips. Reduced motion holds the upright pose.
        const bent = t > 0 && Math.sin(t * 2.2 - x * 0.48 - y * 0.27) > 0.68;
        out.push({ sheet: 'valley', tile: [Math.floor(cellHash(x, y, 31) * 16), bent ? 32 : 31] });
      } else variant(cover > 0.57 ? 30 : 12);
      break;
    }
    case 'sand': {
      if (tileAt(x, y + 1) === 'water') variant(29, 8, 8);
      else if (patchNoise(x, y * 2, 5, 38) > 0.68) variant(29, 8);
      else variant(14);
      break;
    }
    case 'path': {
      // Let the surface run right up to a doorstep or bridge, even on a one-cell lane.
      const k = blobKey((tx, ty) => {
        const n = tileAt(tx, ty);
        return n === null || n === 'door' || n === 'bridge' || PATH_TILES.has(n);
      }, x, y);
      const pos = blobTile(atlas.blobs.farm_grass, k);
      if (k !== '11111111' || !pos) {
        if (world.name === 'farm' && tile.startsWith('farm_')) variant(13);
        else if (sandMap) variant(14);
        else variant(28, 4, 9);
      }
      if (pos) {
        const block = Math.floor(cellHash(x, y, 42) * 8);
        out.push({ sheet: 'routes', tile: [pos[0] + block * 8, pos[1] + pathSurface(world.name, tile) * 6] });
      }
      break;
    }
    case 'dirt':
    case 'water': {
      const k = blobKey(is(g), x, y);
      // The breaking wave is part of the sand tile on a straight south-facing beach.
      if (g === 'water' && sandMap && k === '00111110' && groundAt(x, y - 1) === 'sand') {
        variant(15);
      } else if (k === '11111111') {
        if (g === 'water') variant(15);
        else variant(patchNoise(x, y, 4, 39) > 0.64 ? 33 : 13);
      } else {
        const pos = blobTile(atlas.blobs.farm_grass, k);
        if (g === 'water') variant(sandMap ? 14 : 12);
        if (pos) {
          // Top pair of blocks: field margins and sea foam. Bottom pair: inland banks.
          const inland = g === 'water' && !sandMap;
          const col = g === 'water' && (sandMap || cellHash(x, y, 43) >= 0.5) ? 8 : 0;
          const row = inland ? 6 : 0;
          out.push({ sheet: 'valley', tile: [col + pos[0], row + pos[1]] });
        }
      }
      break;
    }
    case 'cliff': {
      if (groundAt(x, y - 1) === 'cliff') variant(22, 4, 4);
      else variant(35, 8, 8);
      break;
    }
    case 'floor':
      out.push({ sheet: 'world', name: cellHash(x, y, 7) < 0.2 ? 'floor-var' : 'floor' });
      break;
    case 'mwall': {
      out.push({ sheet: 'world', name: 'floor' });
      const wall = blobTile(atlas.blobs.wall_floor, blobKey(is('mwall', 'void'), x, y));
      if (wall) out.push({ sheet: 'world', tile: wall });
      if (groundAt(x, y + 1) === 'floor') out.push({ sheet: 'world', name: 'mine wall face' });
      break;
    }
    case 'ifloor': {
      const floor = INTERIOR_FLOORS[world.name.replace(/^in_/, '')];
      if (floor === undefined) variant(22, 4, 8); // golden planks
      else variant(21, 2, floor);
      break;
    }
    case 'iwall': {
      const wall = INTERIOR_WALLS[world.name.replace(/^in_/, '')];
      const side = x === 0 || x === world.w - 1 || (y > 0 && groundAt(x, y + 1) === 'iwall');
      const panel = side ? 0 : y === 0 ? 1 : 2;
      const window = !side && y === 0 && x % 6 === 4;
      if (window) out.push({ sheet: 'valley', tile: [9, 23] });
      else if (wall === undefined) out.push({ sheet: 'valley', tile: [12 + panel, 22] });
      else out.push({ sheet: 'valley', tile: [3 + panel, wall] });
      break;
    }
    default:
      break;
  }
  return out;
}

// The first column of each pair of floors in row 21, and rows of matching wall panels.
// Other rooms use the timber in row 22.
const INTERIOR_FLOORS: Record<string, number> = {
  supermarket: 6, clinic: 6, library: 6, museum: 6, // pale tile
  church: 8, blacksmith: 8, carpenter: 8, // slate
  inn: 10, mayor: 10, // carpet
  barn: 12, coop: 12, poultry: 12, yodel: 12, winery: 12, // dark timber
};
const INTERIOR_WALLS: Record<string, number> = {
  supermarket: 24, clinic: 24, library: 24, // plaster
  inn: 25, mayor: 25, // wallpaper
  church: 26, blacksmith: 26, museum: 26, // stone
};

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

/** The closed tower at Lighthouse Point has no door id. Its footprint matches build_point(). */
export const LIGHTHOUSE = { x: 46, y: 3, column: 24, width: 4, height: 8 };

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
        const tower = world.name === 'point' && sx === LIGHTHOUSE.x && sy === LIGHTHOUSE.y;
        const name = tower ? 'Lighthouse' : (door && DOOR_BUILDING[door]) || 'Tool shed';
        for (const c of cells) map.set(c, name);
      }
    }
    buildingCache.set(cacheKey, map);
  }
  return map.get(key(x, y)) ?? 'Tool shed';
}

type BuildingPart = { building: string; piece: BuildingPiece };

/** The building piece for a roof, wall or door cell. */
export function buildingPiece(world: PixelWorld, x: number, y: number, night = false): BuildingPart | null {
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

/** Additional columns of tiles/fronts.png, in the building order of the original atlas. */
const FRONT = {
  ridge: 0, shingles: 1, eaveLeft: 2, eaveRight: 3, siding: 4, window: 5, door: 6,
  rakeLeft: 7, rakeRight: 8, sign: 9, railLeft: 10, railRight: 11, braceLeft: 12,
  braceRight: 13, foundation: 14, postLeft: 15, postRight: 16, transom: 17, lintel: 18,
  dormerPeak: 19, dormer: 20, panel: 21, plinth: 22, straightEave: 23,
};

/** Fit the artwork to the actual walls, keeping the engine's doors, signs and lit windows aligned. */
export function facadeRect(
  world: PixelWorld, atlas: AtlasData, x: number, y: number, { building, piece }: BuildingPart,
): [number, number, number, number] {
  if (building === 'Lighthouse') {
    const { cell } = atlas;
    return [(LIGHTHOUSE.column + x - LIGHTHOUSE.x) * cell, (y - LIGHTHOUSE.y) * cell, cell, cell];
  }
  const row = atlas.buildings[building]?.wall?.[1] ?? 0;
  const left = world.tile(x - 1, y);
  const right = world.tile(x + 1, y);
  const above = world.tile(x, y - 1);
  const below = world.tile(x, y + 1);
  const letter = (wx: number) => /[A-Z]/.test(world.deco[key(wx, y)]?.[0] ?? '');
  let col: number;
  if (piece.startsWith('roof')) {
    const ridge = piece === 'roofTop';
    const lowerRoof = ridge ? y + 1 : y;
    const overDoor = world.tile(x, lowerRoof + 2) === 'door' || world.tile(x, lowerRoof + 3) === 'door';
    if (ridge && left !== 'roof') col = FRONT.rakeLeft;
    else if (ridge && right !== 'roof') col = FRONT.rakeRight;
    else if (piece === 'roofLeft') col = above === 'roof' ? FRONT.straightEave : FRONT.eaveLeft;
    else if (piece === 'roofRight') col = above === 'roof' ? FRONT.straightEave : FRONT.eaveRight;
    else if (overDoor) col = ridge ? FRONT.dormerPeak : FRONT.dormer;
    else col = ridge ? FRONT.ridge : FRONT.shingles;
  } else if (piece === 'door') col = FRONT.door;
  else if (piece === 'window') col = FRONT.window;
  else if (letter(x) || (letter(x - 1) && letter(x + 1))) col = FRONT.sign;
  else if (above === 'roof') {
    if (letter(x + 1)) col = FRONT.railLeft;
    else if (letter(x - 1)) col = FRONT.railRight;
    else col = FRONT.panel;
  } else if (below === 'door') col = FRONT.transom;
  else if (world.deco[key(x, y + 1)]?.[0] === '=') col = FRONT.lintel;
  else if (!BUILDING_TILES.has(below)) {
    if (!BUILDING_TILES.has(left)) col = FRONT.postLeft;
    else if (!BUILDING_TILES.has(right)) col = FRONT.postRight;
    else col = (x + y) % 3 === 0 ? FRONT.plinth : FRONT.foundation;
  } else if (!BUILDING_TILES.has(left)) col = FRONT.braceLeft;
  else if (!BUILDING_TILES.has(right)) col = FRONT.braceRight;
  else col = FRONT.siding;
  return [col * atlas.cell, row, atlas.cell, atlas.cell];
}

// ------------------------------------------------------------------------- objects

const FLOWERS = ['daisies', 'buttercups', 'poppies', 'violets'];

const CLUTTER = new Set(['stump', 'boulder', 'fossil', 'dig']);
const FIELD_VARIANTS: Record<string, string[]> = {
  weed: ['weed', 'weed tall', 'weed broad', 'weed bent'],
  stone: ['stone', 'stone flat', 'stone round', 'stone pair'],
  branch: ['branch', 'branch fork', 'branch split', 'branch low'],
};

const PROP_TILES: Record<string, SpriteRef> = {
  bin: { sheet: 'valley', name: 'shipping bin' },
  bench: { sheet: 'valley', name: 'bench' },
  farm_bench: { sheet: 'valley', name: 'bench' },
  farm_drift_bench: { sheet: 'valley', name: 'bench' },
  stall: { sheet: 'valley', name: 'market stall' },
  trash: { sheet: 'world_props', name: 'barrel' },
  pantry: { sheet: 'world_props', name: 'crate' },
  mill: { sheet: 'valley', name: 'mill' },
  stable: { sheet: 'valley', name: 'hay' },
  doghouse: { sheet: 'valley', name: 'doghouse' },
  cave: { sheet: 'valley', name: 'mine entrance' },
  up: { sheet: 'world_props', name: 'ladder up' },
  down: { sheet: 'world_props', name: 'ladder down' },
  farm_scarecrow: { sheet: 'farm', name: 'scarecrow' },
  plotsign: { sheet: 'farm', name: 'plot sign' },
  farm_harbor_post: { sheet: 'valley', name: 'sign post' },
  farm_cask: { sheet: 'valley', name: 'cask rack' },
  farm_cask_work: { sheet: 'valley', name: 'cask rack' },
  farm_cask_ready: { sheet: 'valley', name: 'cask rack' },
  rain_barrel: { sheet: 'valley', name: 'barrel' },
  greenhouse_frame: { sheet: 'valley', name: 'greenhouse' },
  farm_sprinkler: { sheet: 'valley', name: 'sprinkler' },
  farm_qsprinkler: { sheet: 'valley', name: 'quality sprinkler' },
  farm_msprinkler: { sheet: 'valley', name: 'starsteel sprinkler' },
  farm_bee: { sheet: 'valley', name: 'hive' },
  farm_bee_ready: { sheet: 'valley', name: 'honey' },
  farm_mlog: { sheet: 'valley', name: 'log' },
  farm_mlog_ready: { sheet: 'valley', name: 'mushrooms' },
  farm_feeder: { sheet: 'valley', name: 'feeder' },
  // indoors
  bed: { sheet: 'valley', name: 'bed' },
  table: { sheet: 'valley', name: 'table' },
  tv: { sheet: 'valley', name: 'tv' },
  cal: { sheet: 'valley', name: 'calendar' },
  stamp_bench: { sheet: 'valley', name: 'stamp bench' },
  counter: { sheet: 'valley', name: 'counter' },
  bookcase: { sheet: 'valley', name: 'bookcase' },
  kitchen: { sheet: 'valley', name: 'stove' },
  shelf: { sheet: 'valley', name: 'shop shelf' },
  mantel: { sheet: 'valley', name: 'wall shelf' },
  bath: { sheet: 'valley', name: 'bath' },
  clock: { sheet: 'valley', name: 'grandfather clock' },
  mirror: { sheet: 'valley', name: 'mirror' },
  fridge: { sheet: 'valley', name: 'fridge' },
  cabinet: { sheet: 'valley', name: 'cabinet' },
  rug: { sheet: 'valley', name: 'rug' },
  record_player: { sheet: 'interiors', name: 'record player' },
  vase: { sheet: 'valley', name: 'vase' },
  exit: { sheet: 'valley', name: 'door mat' },
};

const TABLE_TOPS = new Set(['table', 'vase', 'record_player']);

/** Furniture letters from interior layouts ('furn' tiles) by their glyph. */
const FURN_GLYPH: Record<string, SpriteRef> = {
  H: { sheet: 'valley', name: 'shop shelf' },
  '=': { sheet: 'valley', name: 'counter' },
  '&': { sheet: 'valley', name: 'stove' },
  h: { sheet: 'interiors', name: 'chair' },
  o: { sheet: 'interiors', name: 'stool' },
  '*': { sheet: 'valley', name: 'plant pot' },
  n: { sheet: 'valley', name: 'table' },
  '|': { sheet: 'valley', name: 'bookcase' },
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
    if (obj === 'starrock') return [{ sheet: 'valley', name: 'star rock' }];
    if (obj === 'rock') return [{ sheet: 'world_props', name: 'ore rock plain' }];
    const variants = FIELD_VARIANTS[obj];
    if (variants) return [{ sheet: 'valley', name: variants[Math.floor(cellHash(x, y, 9) * variants.length)] }];
    return CLUTTER.has(obj) ? [{ sheet: 'valley', name: obj }] : null;
  }
  if (k === 'forage') {
    const item = world.forageAt(x, y);
    return item ? [{ sheet: 'items', name: item }] : null;
  }
  if (k === 'soil' || k === 'soil:wet' || k.startsWith('crop:')) {
    const wet = k.endsWith(':wet');
    const soilName = tag.compost ? (wet ? 'soil fertilised wet' : 'soil fertilised') : (wet ? 'soil watered' : 'soil dry');
    const soil: SpriteRef = { sheet: 'valley', name: soilName };
    if (!k.startsWith('crop:')) return [soil];
    const stage = k.split(':')[1];
    const crop =
      stage === 'seed' ? 'crop seeded'
        : stage === 'sprout' ? 'crop sprout'
          : stage === 'young' ? 'crop young'
            : `${tag.cropName} mature`;
    return [soil, { sheet: VALLEY_SPRITES[crop] ? 'valley' : 'farm', name: crop }];
  }
  if (t === 'bed' && (world.name === 'house' || world.name === 'in_cottage')) {
    const side = world.tile(x - 1, y) !== 'bed' ? 'left' : world.tile(x + 1, y) === 'bed' ? 'centre' : 'right';
    return [{ sheet: 'valley', name: 'bed ' + side }];
  }
  if (world.name === 'house') {
    if (t === 'bin') return [{ sheet: 'valley', name: 'small crate' }];
    if (TABLE_TOPS.has(t)) {
      const left = TABLE_TOPS.has(world.tile(x - 1, y));
      const right = TABLE_TOPS.has(world.tile(x + 1, y));
      const side = !left ? 'left' : !right ? 'right' : 'centre';
      const bottom = TABLE_TOPS.has(world.tile(x, y - 1));
      const table: SpriteRef = { sheet: 'valley', name: (bottom ? 'table foot ' : 'table ') + side };
      return t === 'table' ? [table] : [table, PROP_TILES[t]];
    }
  }
  switch (t) {
    case 'tree':
    case 'orchard_tree':
    case 'shade_tree': {
      if (t === 'orchard_tree') {
        const ripe = tag.fixture?.fg === '09';
        return [{ sheet: 'valley', name: glyph === '!' ? 'sapling' : ripe ? 'orchard' : 'oak' }];
      }
      if (BUILDING_TILES.has(world.tile(x, y - 1))) return [{ sheet: 'valley', name: 'hedge' }];
      // A continuous crown on a row of trees. Every sprite stays inside its own collision cell.
      const west = world.tile(x - 1, y) === 'tree';
      const east = world.tile(x + 1, y) === 'tree';
      const north = world.tile(x, y - 1) === 'tree';
      const south = world.tile(x, y + 1) === 'tree';
      if (west && east) {
        const crown = south ? 'crown' : 'treeline';
        return [{ sheet: 'valley', name: `${crown} ${Math.floor(cellHash(x, y, 11) * 8)}` }];
      }
      if (west || east) return [{ sheet: 'valley', name: west ? 'canopy right' : 'canopy left' }];
      if (north && south) return [{ sheet: 'valley', name: x < world.w / 2 ? 'canopy west' : 'canopy east' }];
      const conifer = cellHash(x, y, 11) < (world.name === 'ridge' ? 0.8 : 0.3);
      const small = cellHash(x, y, 12) < 0.24;
      if (conifer) return [{ sheet: 'valley', name: small ? 'pine' : cellHash(x, y, 13) < 0.5 ? 'cedar' : 'fir' }];
      if (small) return [{ sheet: 'valley', name: 'sapling' }];
      const leaf = cellHash(x, y, 13);
      return [{ sheet: 'valley', name: leaf < 0.18 ? 'blossom' : leaf < 0.5 ? 'birch' : 'oak' }];
    }
    case 'flower':
      return [{ sheet: 'valley', name: FLOWERS[Math.floor(cellHash(x, y, 13) * FLOWERS.length)] }];
    case 'ice':
      return [{ sheet: 'valley', name: 'ice' }];
    case 'water':
    case 'pond': {
      if (tag.fishPocket) return [{ sheet: 'foreground', name: tag.fishPocket === '◎' ? 'eddy' : 'surf' }];
      if (tag.trap) return [{ sheet: 'foreground', name: 'trap ' + tag.trap }];
      if (tag.k === 'deco' || SAND_MAPS.has(world.name)) return null;
      const chance = cellHash(x, y, 35);
      if (chance < 0.18 && world.tile(x, y - 1) === 'grass') return [{ sheet: 'valley', name: 'reeds' }];
      if (chance < 0.035 && world.tile(x, y + 1) === 'grass') {
        return [{ sheet: 'valley', name: chance < 0.01 ? 'lotus' : 'lilies' }];
      }
      return null;
    }
    case 'sign': {
      const sign = world.signs[key(x, y)];
      if (sign === 'request_board') return [{ sheet: 'valley', name: 'request board' }];
      if (sign && sign.startsWith('Fingerpost')) return [{ sheet: 'valley', name: 'fingerpost' }];
      return [{ sheet: 'valley', name: 'sign post' }];
    }
    case 'lamp':
    case 'farm_lamp':
    case 'farm_shell_lamp':
    case 'town_lantern': {
      if (world.indoor) return [{ sheet: 'valley', name: 'lamp' }];
      const lit = minutes >= 17 * 60 || minutes < 6 * 60;
      return [{ sheet: 'valley', name: lit ? 'lamp post' : 'lamp post unlit' }];
    }
    case 'fireplace':
      return [{ sheet: 'valley', name: Math.floor(minutes) % 2 ? 'fireplace B' : 'fireplace A' }];
    case 'bridge': {
      // Both Willow Bend spans run east–west. The pier and the two southern crossings run north–south.
      const horizontal = world.name === 'river';
      const before = horizontal ? world.tile(x, y - 1) : world.tile(x - 1, y);
      const after = horizontal ? world.tile(x, y + 1) : world.tile(x + 1, y);
      let name = horizontal ? 'bridge middle' : 'bridge vertical';
      if (before !== 'bridge' && before !== 'path' && after === 'bridge') name = horizontal ? 'bridge north' : 'bridge west';
      if (after !== 'bridge' && after !== 'path' && before === 'bridge') name = horizontal ? 'bridge south' : 'bridge east';
      return [{ sheet: 'valley', name }];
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
 * Returns null for creatures the pack has no sprite for, such as festival guests.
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
      if (tag.riding) return { sheet: 'foreground', name: dir === 'left' ? 'rider left' : 'rider right' };
      const frame = opts.walking ? (beat ? 'walkA' : 'walkB') : 'idle';
      return { sheet: 'foreground', name: `Player ${dir} ${frame}` };
    }
    case 'npc': {
      const n = npcName(glyph);
      if (!n) return null;
      if (FOREGROUND_SPRITES[n]) return { sheet: 'foreground', name: n };
      const name = `${n} down idle`;
      return has('characters', name) ? { sheet: 'characters', name } : null;
    }
    case 'animal': {
      if (tag.t !== 'iwall' && FOREGROUND_SPRITES[glyph]) return { sheet: 'foreground', name: glyph };
      const side = cellHash(x, y, Math.floor(t / 3)) < 0.5 ? 'right' : 'left';
      if (glyph === 'c') return { sheet: 'foreground', name: `chicken ${side} ${beat ? 'idle' : 'peck'}` };
      if (glyph === 'C') return { sheet: 'foreground', name: `cow ${side} ${beat ? 'idle' : 'eat'}` };
      if (glyph === 'S') return { sheet: 'foreground', name: `sheep ${side} idle` };
      if (glyph === 's') return { sheet: 'foreground', name: `sheep ${side} sheared` };
      return null;
    }
    case 'pet': {
      if (glyph === 'd') return { sheet: 'foreground', name: beat ? 'dog sit' : 'dog right idle' };
      if (glyph === 'f') return { sheet: 'foreground', name: 'cat left idle' };
      if (glyph === 'H') return { sheet: 'foreground', name: 'horse left idle' };
      return null;
    }
    case 'wisp':
      return { sheet: 'effects', name: beat ? 'firefly 1' : 'firefly 2' };
    default:
      return null;
  }
}
