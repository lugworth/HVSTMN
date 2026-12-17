// Pixel-art look: paints the map pane from the Glade 8×8 pack.
//
// The engine still lays out a text grid; this painter reads the same CellTags (and the map,
// read-only) and draws the world as square tiles onto its own layer, which GameScreen copies
// over the map cells exactly like the Classic look (HUD, menus and dialogs stay on top).
// Rows line up with the engine's rows; a tile is one row tall and as wide, so the pane shows
// fewer columns than the text grid, centred on the player.

import type { Cell, CellTag, RenderCtx, Screen } from '../screen';
import { PALETTE } from '../constants';
import { inAnyBox, stepOffset } from '../enhanced';
import { ZX_BRIGHT, ZX_NORMAL, toZx } from '../zx';
import {
  ALL_LIGHTS, ART, type Glow, bayerAt, type Light, type Mote,
  butterflies, chimneySmoke, doorGlow, fallingLeaves, fireflies, lanternGlow, lightAt, lightLadder, lightLevels, shadowMask, sunShadow,
  tileGlow, windowGlow, windowLit,
} from './light';
import {
  type AtlasData, type PixelWorld, type SheetName, type SpriteRef,
  buildingOf, buildingPiece, cellHash, entitySprite, facadeRect, FOREGROUND_SPRITES, groundLayers, LIGHTHOUSE, objectSprite, VALLEY_SPRITES,
} from './sprites';

export const PIXEL_ASSET_ROOT = '/assets/glade8';

type Img = CanvasImageSource & { width: number; height: number };

export type PixelAtlas = {
  data: AtlasData;
  /** Sheet images; world/valley hold the three seasons. */
  images: Partial<Record<string, Img>>;
  /** The same sheets recoloured for dusk and night (see lightAt), when a canvas could make them. */
  lit?: Partial<Record<Exclude<Light, 'day'>, Partial<Record<string, Img>>>>;
  /** building_pieces under each light with the window panes lit yellow (lamps on inside). */
  windows?: Partial<Record<Light, Img>>;
};

// ------------------------------------------------------------------------- Spectrum light

export { lightAt, type Light } from './light';

/** Sheets that are land, buildings and rooms (night turns them blue); the rest are sprites. */
const LAND_SHEETS = new Set(['world', 'world_autumn', 'world_winter', 'valley', 'valley_autumn', 'valley_winter',
  'routes', 'world_props', 'building_pieces', 'farm', 'interiors']);

/** Dark fills (blue water, red walls, magenta roofs) are dithered with black at night and in lamplight;
 * white walls and paving dither between the two blues. */
const DARK_NORMALS = new Set(['0000d8', 'd80000', 'd800d8']);


/**
 * A Spectrum colour ('rrggbb') under a light. Sprites only lose BRIGHT (under lamplight too);
 * land goes blue at night, with its dark fills dithered so shapes keep their value
 * (`odd` is the pixel's checkerboard parity) and only props that give light (`glow`: lamp posts,
 * torches) keep their yellow; lamplight ('warm') repaints land in reds and yellows by how light
 * each colour is.
 */
export function litColour(hex: string, light: Light, land: boolean, odd = false, glow = false): string {
  const bright = (ZX_BRIGHT as readonly string[]).indexOf(hex);
  const normal = bright > 0 ? ZX_NORMAL[bright] : hex;
  if (light === 'day') return hex;
  if (hex === '000000') return hex;

  if (light === 'warm') {
    if (!land) return normal;
    if (hex === 'ffffff' || hex === 'ffff00' || hex === '00ffff' || hex === 'd8d8d8') return 'ffff00';
    if (hex === 'd8d800' || hex === '00ff00' || hex === '00d8d8' || hex === 'ff00ff') return 'd8d800';
    return DARK_NORMALS.has(hex) && odd ? '000000' : 'd80000';
  }
  if (light === 'dusk' || !land) return normal;
  // lamps keep their glow; BRIGHT white catches the moon; the rest is blue ink
  if (glow && normal === 'd8d800') return 'ffff00';
  if (hex === 'ffffff' || hex === '00ffff' || hex === 'ffff00') return '00d8d8';
  if (hex === 'd8d8d8') return odd ? '0000d8' : '0000ff';
  if (bright > 0) return '0000ff';
  return DARK_NORMALS.has(hex) && odd ? '000000' : '0000d8';
}

function litSheet(img: Img, light: Exclude<Light, 'day'>, land: boolean, glow: boolean): Img | undefined {
  if (typeof document === 'undefined') return undefined;
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d');
  if (!g) return undefined;
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height);
  const px = d.data;
  const memo = new Map<number, number>();
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    const p = i >> 2;
    const odd = ((p % c.width) + Math.floor(p / c.width)) & 1;
    const key = ((px[i] << 16) | (px[i + 1] << 8) | px[i + 2]) * 2 + odd;
    let out = memo.get(key);
    if (out === undefined) {
      out = parseInt(litColour((key >> 1).toString(16).padStart(6, '0'), light, land, !!odd, glow), 16);
      memo.set(key, out);
    }
    px[i] = (out >> 16) & 255;
    px[i + 1] = (out >> 8) & 255;
    px[i + 2] = out & 255;
  }
  g.putImageData(d, 0, 0);
  return c;
}


const SHEET_FILES: Record<string, string> = {
  farm: 'farm', characters: 'characters', creatures: 'creatures', items: 'items', tools: 'tools',
  world_props: 'world_props', interiors: 'interiors', effects: 'effects', portraits: 'portraits',
  building_pieces: 'tiles/fronts', foreground: 'tiles/foreground', routes: 'tiles/routes',
  world: 'glade_world_8x8', world_autumn: 'glade_world_8x8_autumn', world_winter: 'glade_world_8x8_winter',
  valley: 'tiles/valley', valley_autumn: 'tiles/valley_autumn', valley_winter: 'tiles/valley_winter',
};

/** Fetch the atlas map and every ZX Spectrum sheet (browser only). */
export async function loadPixelAtlas(root = PIXEL_ASSET_ROOT): Promise<PixelAtlas> {
  const data: AtlasData = await fetch(`${root}/atlas.json`).then((r) => {
    if (!r.ok) throw new Error(`atlas.json: ${r.status}`);
    return r.json();
  });
  const images: PixelAtlas['images'] = {};
  await Promise.all(
    Object.entries(SHEET_FILES).map(
      ([k, file]) =>
        new Promise<void>((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            images[k] = img;
            resolve();
          };
          img.onerror = () => reject(new Error(`${file}.png`));
          img.src = `${root}/${file}.png`;
        }),
    ),
  );
  const lit: PixelAtlas['lit'] = { dusk: {}, night: {}, warm: {} };
  for (const light of ['dusk', 'night', 'warm'] as const) {
    for (const [k, img] of Object.entries(images)) {
      if (img) lit[light]![k] = litSheet(img, light, LAND_SHEETS.has(k), k === 'world_props');
    }
  }
  const windows: PixelAtlas['windows'] = {};
  for (const light of ALL_LIGHTS) {
    const src = light === 'day' ? images.building_pieces : lit[light]?.building_pieces;
    if (src && images.building_pieces) windows[light] = litWindows(src, images.building_pieces, data);
  }
  return { data, images, lit, windows };
}

/** Window panes (blue glass by day) that turn lamp-yellow when a room is lit. */
const PANE = new Set([0x0000d8, 0x0000ff, 0x00d8d8, 0x00ffff]);

function litWindows(src: Img, day: Img, data: AtlasData): Img | undefined {
  if (typeof document === 'undefined') return undefined;
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const g = c.getContext('2d');
  const dc = document.createElement('canvas');
  dc.width = day.width;
  dc.height = day.height;
  const dg = dc.getContext('2d');
  if (!g || !dg) return undefined;
  g.drawImage(src, 0, 0);
  dg.drawImage(day, 0, 0);
  const out = g.getImageData(0, 0, c.width, c.height);
  const ref = dg.getImageData(0, 0, dc.width, dc.height).data;
  const panes = Object.values(data.buildings).map(pieces => pieces.window);
  // Only glass uses Spectrum blues on the tower. Light its lantern room as one continuous pane.
  panes.push([LIGHTHOUSE.column * data.cell, 0, LIGHTHOUSE.width * data.cell, LIGHTHOUSE.height * data.cell]);
  for (const r of panes) {
    if (!r) continue;
    for (let y = r[1] + 1; y < r[1] + r[3] - 1; y++) {
      for (let x = r[0] + 1; x < r[0] + r[2] - 1; x++) {
        const i = (y * c.width + x) * 4;
        const rgb = (ref[i] << 16) | (ref[i + 1] << 8) | ref[i + 2];
        if (!ref[i + 3] || !PANE.has(rgb)) continue;
        out.data[i] = 255;
        out.data[i + 1] = 255;
        out.data[i + 2] = 0;
      }
    }
  }
  g.putImageData(out, 0, 0);
  return c;
}

/** Source rect (pixels) of a sprite, or null when the pack has no such sprite. */
export function spriteRect(data: AtlasData, ref: SpriteRef | { sheet: SheetName; tile: [number, number] }): [number, number, number, number] | null {
  const c = data.cell;
  if ('tile' in ref) return [ref.tile[0] * c, ref.tile[1] * c, c, c];
  if (ref.sheet === 'world') {
    const r = data.named[ref.name];
    return r ? [r[0] * c, r[1] * c, r[2] * c, r[3] * c] : null;
  }
  if (ref.sheet === 'valley' || ref.sheet === 'foreground') {
    const grid = ref.sheet === 'valley' ? VALLEY_SPRITES : FOREGROUND_SPRITES;
    const r = grid[ref.name];
    return r ? [r[0] * c, r[1] * c, c, c] : null;
  }
  return data.sheets[ref.sheet]?.[ref.name] ?? null;
}

// ------------------------------------------------------------------------- geometry

/** Where the pixel world sits on the canvas (CSS pixels) and which world cells it shows. */
export type PixelView = {
  /** Tile size in CSS pixels (one text row). */
  tile: number;
  /** Pane rectangle (CSS pixels). */
  px: number;
  py: number;
  pw: number;
  ph: number;
  /** Top-left world cell and its offset from the pane corner (CSS pixels). */
  wx0: number;
  wy0: number;
  ox: number;
  oy: number;
  cols: number;
  rows: number;
  /** World cell -> screen cell holding its tag. */
  cells: Map<string, [number, number]>;
};

const wkey = (x: number, y: number) => `${x},${y}`;

/** Lay the world out over the map pane: square tiles one row tall, centred on the player. */
export function pixelView(
  scr: Pick<Screen, 'tags' | 'ctx' | 'w' | 'h'>,
  cw: number,
  ch: number,
  /** The player's step slide in cells (stepOffset), so the camera glides with them. */
  shift?: [number, number] | null,
): PixelView | null {
  const ctx = scr.ctx;
  if (!ctx) return null;
  const top = Math.max(0, Math.min(1, ctx.view.y));
  const bottom = Math.min(scr.h, ctx.divY);
  const right = Math.min(scr.w, ctx.divX);
  const cells = new Map<string, [number, number]>();
  let player: [number, number] | null = null;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let y = top; y < bottom; y++) {
    const row = scr.tags[y];
    for (let x = 0; x < right; x++) {
      const t = row?.[x];
      if (!t || t.t === 'ui' || t.wx === undefined || t.wy === undefined) continue;
      cells.set(wkey(t.wx, t.wy), [x, y]);
      if (t.ent === 'player') player = [t.wx, t.wy];
      if (t.wx < minX) minX = t.wx;
      if (t.wx > maxX) maxX = t.wx;
      if (t.wy < minY) minY = t.wy;
      if (t.wy > maxY) maxY = t.wy;
    }
  }
  if (!cells.size) return null;
  const tile = ch;
  const px = 0;
  const py = top * ch;
  const pw = right * cw;
  const ph = (bottom - top) * ch;
  const cols = Math.ceil(pw / tile);
  const rows = Math.ceil(ph / tile);
  const cx = player ? player[0] : Math.round((minX + maxX) / 2);
  // Columns: centre on the player inside the columns the engine drew (so every tile has its tag),
  // filling the pane edge to edge; a small map sits in the middle.
  let wx0: number;
  let ox: number;
  const shownW = maxX - minX + 1;
  if (shownW * tile <= pw) {
    wx0 = minX;
    ox = (pw - shownW * tile) / 2;
  } else {
    const centre = (cx + 0.5 + (player && shift ? shift[0] : 0)) * tile;
    const left = Math.max(minX * tile, Math.min((maxX + 1) * tile - pw, centre - pw / 2));
    wx0 = Math.floor(left / tile);
    ox = wx0 * tile - left;
  }
  // The camera and tap targets share the same whole art-pixel offset.
  ox = Math.round(ox * ART / tile) * tile / ART;
  // Rows match the engine's rows one for one: the first tagged row is the top world row.
  let firstRow = top;
  for (let y = top; y < bottom; y++) {
    if (scr.tags[y]?.some((t) => t && t.wy !== undefined && t.t !== 'ui')) {
      firstRow = y;
      break;
    }
  }
  const wy0 = minY;
  const oy = (firstRow - top) * ch;
  return { tile, px, py, pw, ph, wx0, wy0, ox, oy, cols, rows, cells };
}

/**
 * 1 for each screen cell the pixel layer paints. The pixel world uses square tiles one row
 * tall, so a room is about twice as wide as its text version: the layer takes the whole map pane
 * (its own black margin hides the text room's frame) except the HUD, dialogs and menus, text on
 * the pane (room notes, signs) and labels.
 */
export function pixelMask(
  scr: Pick<Screen, 'tags' | 'buf' | 'ctx' | 'boxes' | 'w' | 'h'>,
  chrome: { ui?: boolean; ch?: string }[][],
): Uint8Array {
  const { w, h } = scr;
  const mask = new Uint8Array(w * h);
  const ctx = scr.ctx;
  if (!ctx) return mask;
  const boxes = scr.boxes ?? [];
  const x1 = Math.min(w, ctx.divX);
  const y1 = Math.min(h, ctx.divY);
  for (let y = Math.max(0, Math.min(1, ctx.view.y)); y < y1; y++) {
    const row = scr.tags[y];
    for (let x = 0; x < x1; x++) {
      const tag = row?.[x];
      if (tag && tag.t === 'ui') continue;
      // text written on the pane outside the map (a room's note, a hint) stays readable
      if (!tag && scr.buf[y]?.[x]?.[0] && scr.buf[y][x][0] !== ' ') continue;
      const c = chrome[y]?.[x];
      if (c?.ui && c.ch && /[\p{L}\p{N}]/u.test(c.ch)) continue;
      if (boxes.length && inAnyBox(boxes, x, y)) continue;
      mask[y * w + x] = 1;
    }
  }
  return mask;
}

/** The screen cell (engine grid) of the world tile under a canvas point, for taps. */
export function pixelPick(v: PixelView, cssX: number, cssY: number): [number, number] | null {
  if (cssX < v.px || cssY < v.py || cssX >= v.px + v.pw || cssY >= v.py + v.ph) return null;
  const wx = v.wx0 + Math.floor((cssX - v.px - v.ox) / v.tile);
  const wy = v.wy0 + Math.floor((cssY - v.py - v.oy) / v.tile);
  return v.cells.get(wkey(wx, wy)) ?? null;
}

// ------------------------------------------------------------------------- painting

export type PixelPaintOpts = {
  dpr: number;
  /** Seconds, for animation (0 with reduced motion). */
  t: number;
  /** Grid font for glyph fallbacks. */
  font: string;
};

const SEASON_SUFFIX = ['', '', '_autumn', '_winter'];

/** Water that moves (ripples, glints, rain rings); ice and bridges hold still. */
const WAVY = new Set(['water', 'pond', 'spring']);
const TREES = new Set(['tree', 'orchard_tree', 'shade_tree']);
/** Buildings with a hearth inside, so a chimney and smoke on the roof. */
const COLD_BUILDINGS = new Set(['Barn', 'Chicken coop', 'Tool shed', 'Library', 'Church', 'Brackenford Museum']);

/** Scratch canvases for the lit layers and their masks (browser only; reused frame to frame). */
const scratch: Record<string, HTMLCanvasElement> = {};
function scratchCanvas(key: string, w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  let c = scratch[key];
  if (!c) c = scratch[key] = document.createElement('canvas');
  if (c.width !== w) c.width = w;
  if (c.height !== h) c.height = h;
  return c;
}

// Rare symbols without a sprite still use the game's font. Cache their 8×8 masks so
// antialiasing cannot introduce intermediate colours, even under lamplight.
const glyphCache = new Map<string, number[]>();
function glyphPixels(ch: string, font: string): number[] {
  const key = `${font}:${ch}`;
  const cached = glyphCache.get(key);
  if (cached) return cached;
  const g = scratchCanvas('glyph', ART, ART)?.getContext('2d', { willReadFrequently: true });
  if (!g) return [];
  g.clearRect(0, 0, ART, ART);
  g.font = `bold ${ART}px ${font}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(ch, ART / 2, ART / 2, ART);
  const pixels: number[] = [];
  const data = g.getImageData(0, 0, ART, ART).data;
  for (let i = 0; i < ART * ART; i++) if (data[i * 4 + 3] >= 80) pixels.push(i);
  glyphCache.set(key, pixels);
  return pixels;
}

/** Bitmaps kept from frame to frame while what they depend on holds still. */
const cached: {
  shadeKey: string; shade: HTMLCanvasElement | null;
  dustKey: string; dustWarm: HTMLCanvasElement | null; dustCore: HTMLCanvasElement | null;
} = { shadeKey: '', shade: null, dustKey: '', dustWarm: null, dustCore: null };

/** A canvas W×H art pixels: `ink` where test(value) holds, clear elsewhere. */
function bitmap(key: string, vals: Uint8Array, W: number, H: number, test: (v: number) => boolean, ink = 0): HTMLCanvasElement | null {
  const c = scratchCanvas(key, W, H);
  const g = c?.getContext('2d');
  if (!c || !g) return null;
  const d = g.createImageData(W, H);
  const px = d.data;
  for (let i = 0; i < vals.length; i++) {
    if (!test(vals[i])) continue;
    px[i * 4] = (ink >> 16) & 255;
    px[i * 4 + 1] = (ink >> 8) & 255;
    px[i * 4 + 2] = ink & 255;
    px[i * 4 + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  return c;
}

type TileBox = { i0: number; i1: number; j0: number; j1: number };

/** The box round each separate pool of light: lit tiles (2 in `reach`) and their margins, 8-connected. */
function pools(reach: Uint8Array, cols: number, rows: number): TileBox[] {
  const seen = new Uint8Array(cols * rows);
  const out: TileBox[] = [];
  for (let start = 0; start < reach.length; start++) {
    if (reach[start] !== 2 || seen[start]) continue;
    const b = { i0: cols, i1: 0, j0: rows, j1: 0 };
    const stack = [start];
    seen[start] = 1;
    while (stack.length) {
      const c = stack.pop()!;
      const i = c % cols;
      const j = (c - i) / cols;
      if (reach[c] === 2) {
        b.i0 = Math.min(b.i0, i);
        b.i1 = Math.max(b.i1, i + 1);
        b.j0 = Math.min(b.j0, j);
        b.j1 = Math.max(b.j1, j + 1);
      }
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          const ii = i + di;
          const jj = j + dj;
          if (ii < 0 || jj < 0 || ii >= cols || jj >= rows) continue;
          const nb = jj * cols + ii;
          if (reach[nb] === 2 && !seen[nb]) {
            seen[nb] = 1;
            stack.push(nb);
          }
        }
      }
    }
    out.push(b);
  }
  return out;
}

/** What the painter learns in one sweep of the visible tiles before it paints. */
type Survey = {
  glows: Glow[];
  casters: [number, number][];
  chimneys: [number, number, number][];
  grass: [number, number][];
  flowers: [number, number][];
  trees: [number, number][];
};

/** Paint the map pane onto `g` (a layer the size of the visible canvas). */
export function drawPixelWorld(
  target: CanvasRenderingContext2D,
  scr: Pick<Screen, 'tags' | 'buf' | 'ctx' | 'w' | 'h'>,
  map: PixelWorld,
  atlas: PixelAtlas,
  v: PixelView,
  o: PixelPaintOpts,
): void {
  const ctx = scr.ctx as RenderCtx;
  const { data, images } = atlas;
  // Neighbour checks and lighting passes share tile reads. Drop them after this frame
  // so placing a path or repairing a bridge updates the adjoining cells immediately.
  const tiles = new Array<string>(map.w * map.h);
  const world: PixelWorld = {
    ...map,
    cacheKey: map.cacheKey ?? map,
    tile(x, y) {
      if (x < 0 || y < 0 || x >= map.w || y >= map.h) return map.tile(x, y);
      return tiles[y * map.w + x] ??= map.tile(x, y);
    },
  };
  // Compose everything at eight art pixels per cell. Enlarge the finished pane once, so
  // lighting, animations, signs and the targeting brackets share the same pixel grid.
  const units = ART / v.tile;
  const width = v.pw * units;
  const height = v.ph * units;
  const grid = scratchCanvas('world', Math.ceil(width), Math.ceil(height));
  const g = grid?.getContext('2d');
  if (!grid || !g) return;
  const season = SEASON_SUFFIX[ctx.season] ?? '';
  const mine = world.name === 'mine';
  const sky = lightAt(ctx.minutes);
  // The base light: the sky's, indoors too (a room after dark is lit by its lamps, its fire and
  // the candle you carry); the mine is always dark except where a lantern or the shaft's daylight reaches.
  // a typhoon's lightning lights the whole valley for a moment, the way a Spectrum flashed
  const flash = !world.indoor && ctx.weather === 'Typhoon' && !!o.t && cellHash(Math.floor(o.t * 3), 5, 77) < 0.035;
  const base: Light = mine ? 'night' : flash ? 'day' : sky;
  const lampsOn = mine || sky !== 'day';
  const beaconOn = lampsOn || ctx.weather === 'Typhoon' || ctx.weather === 'Blizzard';
  const outdoor = !world.indoor;
  const night = ctx.minutes >= 19 * 60 || ctx.minutes < 5 * 60;

  const ox = Math.round(v.ox * units);
  const oy = Math.round(v.oy * units);
  const colEdge = (i: number) => ox + Math.round(i * ART);
  const rowEdge = (j: number) => oy + Math.round(j * ART);
  const cols = Math.ceil((v.pw - v.ox) / v.tile) + 1;
  const rows = Math.ceil((v.ph - v.oy) / v.tile) + 1;
  const tagAt = (wx: number, wy: number): [CellTag, Cell] | null => {
    const at = v.cells.get(wkey(wx, wy));
    if (!at) return null;
    const tag = scr.tags[at[1]]?.[at[0]];
    return tag ? [tag, scr.buf[at[1]][at[0]]] : null;
  };
  const inWorld = (wx: number, wy: number) => wx >= 0 && wy >= 0 && wx < world.w && wy < world.h;
  const step = stepOffset(ctx.step, o.t);
  const dot = (gg: CanvasRenderingContext2D, ax: number, ay: number, hex: string) => {
    gg.fillStyle = `#${hex}`;
    gg.fillRect(ox + Math.round(ax), oy + Math.round(ay), 1, 1);
  };

  // ---- survey: lights, shadow casters, chimneys and homes for ambient life
  const sv: Survey = { glows: [], casters: [], chimneys: [], grass: [], flowers: [], trees: [] };
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const wx = v.wx0 + i;
      const wy = v.wy0 + j;
      if (!inWorld(wx, wy)) continue;
      const hit = tagAt(wx, wy);
      if (!hit) continue;
      const [tag] = hit;
      const tile = world.tile(wx, wy);
      const piece = buildingPiece(world, wx, wy);
      if (piece) {
        sv.casters.push([i, j]);
        if (piece.building === 'Lighthouse') {
          if (beaconOn && wx === LIGHTHOUSE.x + 1 && wy === LIGHTHOUSE.y + 1) {
            sv.glows.push({ x: wx + 1, y: wy + 1, r: 2.5, flicker: 0 });
          }
          continue;
        }
        if (outdoor && lampsOn && piece.piece === 'window' && windowLit(wx, wy, ctx.minutes)) sv.glows.push(windowGlow(wx, wy));
        if (outdoor && lampsOn && piece.piece === 'door' && windowLit(wx, wy, ctx.minutes)) sv.glows.push(doorGlow(wx, wy));
        if (outdoor && piece.piece === 'roofTop' && world.tile(wx + 1, wy) === 'roof' && world.tile(wx + 2, wy) !== 'roof'
          && !COLD_BUILDINGS.has(buildingOf(world, wx, wy))) {
          sv.chimneys.push([i, j, cellHash(wx, wy, 17)]);
        }
        continue;
      }
      if (lampsOn) {
        const glow = tileGlow(tag.t, wx, wy) ?? (tile !== tag.t ? tileGlow(tile, wx, wy) : null);
        // a ladder's daylight only shows underground
        const shaft = tag.t === 'up' || tag.t === 'exit' || tile === 'up' || tile === 'exit';
        if (glow && (mine || !shaft)) sv.glows.push(glow);
      }
      if (tag.ent === 'player' && base === 'night') {
        sv.glows.push(lanternGlow(wx + (step ? step[0] : 0), wy + (step ? step[1] : 0), mine ? 'mine' : outdoor ? 'outdoor' : 'indoor'));
      }
      if (!outdoor) continue;
      if (TREES.has(tag.t)) {
        sv.casters.push([i, j]);
        sv.trees.push([i, j]);
      } else if (tag.t === 'flower') sv.flowers.push([i, j]);
      else if (tag.t === 'grass' || tag.t === 'field') sv.grass.push([i, j]);
    }
  }

  // ---- shadows the sun throws (a checkerboard of black on the ground beside each caster)
  const W = cols * ART;
  const H = rows * ART;
  const sun = outdoor ? sunShadow(ctx.minutes, ctx.weather) : null;
  const solid = (i: number, j: number) => {
    const wx = v.wx0 + i;
    const wy = v.wy0 + j;
    return inWorld(wx, wy) && !!buildingPiece(world, wx, wy);
  };
  // (the shadows only change when the view, the map or the sun's step does)
  const shadeKey = sun ? `${world.name}:${v.wx0},${v.wy0},${cols}x${rows}:${sun}:${sv.casters.length}` : '';
  let shade: HTMLCanvasElement | null = null;
  if (sun && shadeKey === cached.shadeKey) shade = cached.shade;
  else if (sun) {
    const bits = shadowMask(sv.casters, cols, rows, sun, solid, v.wx0 * ART, v.wy0 * ART);
    shade = bits ? bitmap('shade', bits, W, H, (b) => b === 1, 0x000000) : null;
    cached.shadeKey = shadeKey;
    cached.shade = shade;
  }

  // the dither a lit pool lays on the ground: red in the warm ring, a little yellow in the core
  // (a tile is 8 art pixels, a multiple of the Bayer matrix, so the pattern is the same for any view)
  let dustWarm: HTMLCanvasElement | null = null;
  let dustCore: HTMLCanvasElement | null = null;
  if (base !== 'day') {
    const dustKey = `${W}x${H}`;
    if (cached.dustKey !== dustKey) {
      const pattern = new Uint8Array(W * H);
      for (let ay = 0; ay < H; ay++) {
        for (let ax = 0; ax < W; ax++) pattern[ay * W + ax] = Math.floor(bayerAt(ax, ay) * 16);
      }
      cached.dustWarm = bitmap('dustWarm', pattern, W, H, (b) => b < 2, 0xd80000);
      cached.dustCore = bitmap('dustCore', pattern, W, H, (b) => b === 0, 0xd8d800);
      cached.dustKey = dustKey;
    }
    dustWarm = cached.dustWarm;
    dustCore = cached.dustCore;
  }

  // ---- paint the scene under one light (called once per light step that shows)
  type Box = TileBox;
  const all: Box = { i0: 0, i1: cols, j0: 0, j1: rows };
  /** The art-pixel rect of a box of tiles, inside the pane. */
  const boxRect = (b: Box): [number, number, number, number] => {
    const x0 = Math.max(0, colEdge(b.i0));
    const y0 = Math.max(0, rowEdge(b.j0));
    return [x0, y0, Math.min(grid.width, colEdge(b.i1)) - x0, Math.min(grid.height, rowEdge(b.j1)) - y0];
  };
  const paintScene = (gg: CanvasRenderingContext2D, light: Light, box: Box = all, only?: Uint8Array, origin: [number, number] = [0, 0]) => {
    // Include the neighbouring cells for moving sprites, chimney smoke and fountain spray.
    const ri0 = Math.max(0, box.i0 - 1);
    const ri1 = Math.min(cols, box.i1 + 1);
    const rj0 = box.j0;
    const rj1 = Math.min(rows, box.j1 + 2);
    /** When a light step reaches only some tiles, the rest are skipped (its mask hides them anyway). */
    const skip = (i: number, j: number) => !!only && !only[j * cols + i];
    const set = (light !== 'day' && atlas.lit?.[light]) || images;
    const pick = (k: string) => set[k] ?? images[k];
    const sheetImg = (sheet: string): Img | undefined =>
      sheet === 'world' || sheet === 'valley' ? pick(sheet + season) ?? pick(sheet) : pick(sheet);
    const ink = (hex: string) => litColour(hex, light, true);

    gg.save();
    gg.setTransform(1, 0, 0, 1, -origin[0], -origin[1]);
    gg.globalCompositeOperation = 'source-over';
    gg.imageSmoothingEnabled = false;
    const [bx, by, bw, bh] = boxRect(box);
    if (bw <= 0 || bh <= 0) {
      gg.restore();
      return;
    }
    gg.fillStyle = '#000000';
    if (!only) gg.fillRect(bx, by, bw, bh);
    else {
      for (let j = rj0; j < rj1; j++) {
        for (let i = ri0; i < ri1; i++) if (!skip(i, j)) gg.fillRect(colEdge(i), rowEdge(j), colEdge(i + 1) - colEdge(i), rowEdge(j + 1) - rowEdge(j));
      }
    }
    gg.beginPath();
    gg.rect(bx, by, bw, bh);
    gg.clip();

    const blit = (img: Img | undefined, r: [number, number, number, number] | null, i: number, j: number) => {
      if (!img || !r) return false;
      gg.drawImage(img, ...r, colEdge(i), rowEdge(j), ART, ART);
      return true;
    };

    const glyphFallback = (cell: Cell | undefined, i: number, j: number) => {
      if (!cell || cell[0] === ' ') return;
      const colour = litColour(toZx(PALETTE[cell[1]] ?? 'ffffff'), light, false);
      gg.fillStyle = `#${colour}`;
      const x = colEdge(i), y = rowEdge(j);
      for (const p of glyphPixels(cell[0], o.font)) gg.fillRect(x + p % ART, y + Math.floor(p / ART), 1, 1);
    };

    // 1. ground, buildings and water
    const dust = light === 'warm' ? dustWarm : light === 'day' && base !== 'day' ? dustCore : null;
    const lampsLit = outdoor && lampsOn;
    for (let j = rj0; j < rj1; j++) {
      for (let i = ri0; i < ri1; i++) {
        if (skip(i, j)) continue;
        const wx = v.wx0 + i;
        const wy = v.wy0 + j;
        if (!inWorld(wx, wy) || !v.cells.has(wkey(wx, wy))) continue;
        for (const layer of groundLayers(world, data, wx, wy, o.t)) {
          const r = layer.tile ? spriteRect(data, { sheet: layer.sheet, tile: layer.tile }) : spriteRect(data, { sheet: layer.sheet, name: layer.name! });
          blit(sheetImg(layer.sheet), r, i, j);
        }
        const b = buildingPiece(world, wx, wy, night);
        if (b) {
          const r = facadeRect(world, data, wx, wy, b);
          const lit = b.building === 'Lighthouse' ? beaconOn : lampsLit && b.piece === 'window' && windowLit(wx, wy, ctx.minutes);
          blit((lit && atlas.windows?.[light]) || pick('building_pieces'), r, i, j);
        }
        // lamplight on black ground: a sparse ordered dither of warm pixels, so a pool reads as
        // light even where the ground has nothing to light (the layer's mask keeps it in the pool)
        if (dust) gg.drawImage(dust, i * ART, j * ART, ART, ART, colEdge(i), rowEdge(j), colEdge(i + 1) - colEdge(i), rowEdge(j + 1) - rowEdge(j));
        const tile = world.tile(wx, wy);
        if (WAVY.has(tile) && outdoor) water(gg, i, j, wx, wy, light, ink);
        else if (tile === 'ice' && o.t && cellHash(wx, wy, Math.floor(o.t * 1.5)) < 0.06) {
          dot(gg, i * ART + 1 + Math.floor(cellHash(wx, wy, 3) * 6), j * ART + 1 + Math.floor(cellHash(wx, wy, 4) * 6), ink('ffffff'));
        }
      }
    }
    if (shade) gg.drawImage(shade, colEdge(0), rowEdge(0), colEdge(cols) - colEdge(0), rowEdge(rows) - rowEdge(0));

    // 2. objects and creatures, row by row so lower rows overlap the ones above
    const sheetsIndex = data.sheets as Record<string, Record<string, unknown>>;
    for (let j = rj0; j < rj1; j++) {
      for (let i = ri0; i < ri1; i++) {
        if (skip(i, j)) continue;
        const wx = v.wx0 + i;
        const wy = v.wy0 + j;
        const hit = tagAt(wx, wy);
        if (!hit) continue;
        const [tag, cell] = hit;
        if (buildingPiece(world, wx, wy)) {
          // Hand-drawn 5×6 letters inside each 8×8 sign cell, including its margins.
          const letter = world.deco[wkey(wx, wy)]?.[0];
          if (letter && /^[A-Z]$/.test(letter) && world.tile(wx, wy) === 'wall') {
            const n = letter.charCodeAt(0) - 65;
            blit(pick('foreground'), spriteRect(data, { sheet: 'foreground', tile: [n % 16, Math.floor(n / 16)] }), i, j);
          }
          continue;
        }
        if (world.tile(wx, wy) === 'fountain') {
          // The nine fountain cells line up with the map, even at the edge of the camera.
          const part = (dx: number, dy: number) => world.tile(wx - dx, wy - dy) !== 'fountain' ? 0
            : world.tile(wx + dx, wy + dy) !== 'fountain' ? 2 : 1;
          const x = part(1, 0), y = part(0, 1);
          const frame = Math.floor(o.t * 2) % 2;
          blit(sheetImg('valley'), spriteRect(data, { sheet: 'valley', tile: [10 + frame * 3 + x, 24 + y] }), i, j);
          if (o.t && x === 1 && y === 1) {
            for (let k = 0; k < 3; k++) {
              const s = cellHash(wx, wy, Math.floor(o.t * 5) + k * 31);
              dot(gg, i * ART + 1 + Math.floor(s * 7), j * ART - 3 + Math.floor(cellHash(k, wy, Math.floor(o.t * 5)) * 8), ink('ffffff'));
            }
          }
          if (!tag.ent) continue;
        }
        const under = tag.ent ? baseTag(tag) : tag;
        const objs = objectSprite(world, under, tag.ent ? '' : cell[0], ctx.minutes);
        let drewObject = false;
        if (objs) {
          for (const ref of objs) {
            const r = spriteRect(data, ref);
            if (blit(sheetImg(ref.sheet), r, i, j)) drewObject = true;
          }
        }
        if (!drewObject && !tag.ent && needsGlyph(tag)) glyphFallback(cell, i, j);

        if (tag.ent) {
          const walking = tag.ent === 'player' && !!step;
          const ref = entitySprite(tag, cell[0], { walking, t: o.t, sheets: sheetsIndex });
          const r = ref && spriteRect(data, ref);
          let di = i;
          let dj = j;
          if (tag.ent === 'player' && step) {
            di = i + step[0];
            dj = j + step[1];
          }
          // The original villagers have no black edge and can disappear on pale floors.
          if (ref?.sheet === 'characters') {
            blit(pick('foreground'), spriteRect(data, { sheet: 'foreground', name: 'villager outline' }), di, dj);
          } else if (tag.ent !== 'wisp') {
            blit(pick('creatures'), spriteRect(data, { sheet: 'creatures', name: 'shadow small' }), di, dj);
          }
          if (!(ref && r && blit(sheetImg(ref.sheet), r, di, dj))) glyphFallback(cell, i, j);
        }
      }
    }

    // 3. chimneys and their smoke (over the roofs and whatever stands behind them)
    for (const [i, j, s] of sv.chimneys) {
      const ax = i * ART + 4;
      const ay = j * ART;
      for (let y = -3; y <= 0; y++) {
        for (let x = 0; x < 2; x++) dot(gg, ax + x, ay + y, ink(y === -3 ? 'd8d8d8' : (x + y) & 1 ? 'd80000' : 'ff0000'));
      }
      dot(gg, ax, ay - 3, ink('000000'));
      if (o.t) for (const m of chimneySmoke(ax, ay - 4, o.t, ink(light === 'night' ? 'd8d8d8' : 'ffffff'), s)) dot(gg, m.x, m.y, m.c);
    }
    gg.restore();
  };

  /** Ripples, sun glints and rain rings on a tile of open water. */
  const water = (gg: CanvasRenderingContext2D, i: number, j: number, wx: number, wy: number, light: Light, ink: (h: string) => string) => {
    // keep two art pixels clear of any bank, so a shore tile's edge stays clean
    const wet = (dx: number, dy: number) => !inWorld(wx + dx, wy + dy) || WAVY.has(world.tile(wx + dx, wy + dy));
    const xMin = wet(-1, 0) ? 0 : 2;
    const xMax = wet(1, 0) ? 7 : 5;
    const yMin = wet(0, -1) ? 0 : 2;
    const yMax = wet(0, 1) ? 7 : 5;
    const put = (x: number, y: number, hex: string) => {
      if (x >= xMin && x <= xMax && y >= yMin && y <= yMax) dot(gg, i * ART + x, j * ART + y, hex);
    };
    const t = o.t;
    for (let d = 0; d < 2; d++) {
      const h = cellHash(wx, wy, 60 + d);
      if (((t * 0.4 + h * 5) % 2) > 1.5) continue;
      const row = 1 + d * 4 + Math.floor(h * 2);
      const len = 2 + Math.floor(cellHash(wx, wy, 70 + d) * 2);
      const x0 = Math.floor(h * 8 + t * (d ? 1.1 : -0.8));
      for (let k = 0; k < len; k++) put((((x0 + k) % 8) + 8) % 8, row, ink(d ? '00d8d8' : '0000ff'));
    }
    if (!t) return;
    const tick = Math.floor(t * 2.5);
    const weather = ctx.weather;
    if ((weather === 'Sunny' || light !== 'day') && cellHash(wx, wy, tick) < 0.07) {
      put(1 + Math.floor(cellHash(wx, wy, tick + 1) * 6), 1 + Math.floor(cellHash(wx, wy, tick + 2) * 6), ink('ffffff'));
    }
    if ((weather === 'Rain' || weather === 'Typhoon') && cellHash(wx, wy, tick + 9) < 0.2) {
      const cx = 2 + Math.floor(cellHash(wx, wy, tick + 3) * 4);
      const cy = 2 + Math.floor(cellHash(wx, wy, tick + 4) * 4);
      const c = ink('00d8d8');
      put(cx - 1, cy, c);
      put(cx + 1, cy, c);
      put(cx, cy - 1, c);
      put(cx, cy + 1, c);
    }
  };

  // ---- the base light, then each brighter step through a dithered mask of its pool
  // (the whole pane goes black first: a small map sits in the middle, and the margins round it
  // would otherwise keep whatever the last, bigger map left on the layer)
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#000000';
  g.fillRect(0, 0, grid.width, grid.height);
  g.restore();
  paintScene(g, base);
  const ladder = lightLadder(base, mine);
  const levels = ladder.length ? lightLevels(sv.glows, v.wx0, v.wy0, cols, rows, ladder.length, o.t) : null;
  if (levels) {
    for (let k = 1; k <= ladder.length; k++) {
      // the tiles this step reaches, with a tile's margin for sprites that spill over (marked 1;
      // the lit tiles themselves are marked 2): only they are painted again
      const reach = new Uint8Array(cols * rows);
      let any = false;
      for (let p = 0; p < levels.length; p++) {
        if (levels[p] < k) continue;
        const i = Math.floor((p % W) / ART);
        const j = Math.floor(p / W / ART);
        if (reach[j * cols + i] === 2) continue;
        for (let dj = -1; dj <= 2; dj++) {
          for (let di = -1; di <= 1; di++) {
            const ii = i + di;
            const jj = j + dj;
            if (ii >= 0 && jj >= 0 && ii < cols && jj < rows && !reach[jj * cols + ii]) reach[jj * cols + ii] = 1;
          }
        }
        reach[j * cols + i] = 2;
        any = true;
      }
      if (!any) break;
      const mask = bitmap(`mask${k}`, levels, W, H, (l) => l >= k, 0xffffff);
      if (!mask) break;
      // Each pool is painted on a canvas just its size (copying a canvas can cost its whole size),
      // cut through its mask and laid over the base: the work follows the lit tiles.
      let n = 0;
      for (const box of pools(reach, cols, rows)) {
        const [bx, by, bw, bh] = boxRect(box);
        if (bw <= 0 || bh <= 0) continue;
        const lc = scratchCanvas(`lit${k}:${n++}`, bw, bh);
        const lg = lc?.getContext('2d');
        if (!lc || !lg) break;
        lg.setTransform(1, 0, 0, 1, 0, 0);
        lg.clearRect(0, 0, bw, bh);
        paintScene(lg, ladder[k - 1], box, reach, [bx, by]);
        lg.save();
        lg.setTransform(1, 0, 0, 1, 0, 0);
        lg.globalCompositeOperation = 'destination-in';
        lg.imageSmoothingEnabled = false;
        lg.drawImage(mask, box.i0 * ART, box.j0 * ART, (box.i1 - box.i0) * ART, (box.j1 - box.j0) * ART,
          colEdge(box.i0) - bx, rowEdge(box.j0) - by, colEdge(box.i1) - colEdge(box.i0), rowEdge(box.j1) - rowEdge(box.j0));
        lg.restore();
        g.save();
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.drawImage(lc, bx, by);
        g.restore();
      }
    }
  }

  // ---- on top: ambient life, weather, cursors and the room frame
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false;
  g.beginPath();
  g.rect(0, 0, grid.width, grid.height);
  g.clip();
  if (outdoor && o.t) {
    const weather = ctx.weather;
    const warm = ctx.season === 0 || ctx.season === 1;
    const motes: Mote[] = [];
    if (warm && sky !== 'day' && weather === 'Sunny') motes.push(...fireflies(sv.grass, o.t));
    if (warm && sky === 'day' && weather === 'Sunny') motes.push(...butterflies(sv.flowers, o.t));
    if (ctx.season === 2 && sky !== 'night') motes.push(...fallingLeaves(sv.trees, o.t));
    for (const m of motes) {
      // only over the map (a leaf falling past the last row is gone)
      if (!v.cells.has(wkey(v.wx0 + Math.floor(m.x / ART), v.wy0 + Math.floor(m.y / ART)))) continue;
      dot(g, m.x, m.y, sky === 'day' ? m.c : litColour(m.c, 'dusk', false));
    }
    if (ctx.season === 3 && sky === 'day' && weather === 'Sunny') {
      // frost catching the sun
      const tick = Math.floor(o.t * 2);
      for (const [i, j] of sv.grass) {
        if (cellHash(i + v.wx0, j + v.wy0, tick) < 0.03) dot(g, i * ART + Math.floor(cellHash(i, j, tick + 5) * 8), j * ART + Math.floor(cellHash(i, j, tick + 6) * 8), 'ffffff');
      }
    }
  }

  const fx = images.effects;
  if (outdoor && !mine) {
    const weather = ctx.weather;
    const flake = weather === 'Snow' || weather === 'Blizzard' ? 'snow' : weather === 'Rain' || weather === 'Typhoon' ? 'rain' : null;
    if (flake) {
      const fr = spriteRect(data, { sheet: 'effects', name: `${flake} ${1 + (Math.floor(o.t * 4) % 2)}` });
      const drift = Math.floor(o.t * 6);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          if (!v.cells.has(wkey(v.wx0 + i, v.wy0 + j))) continue;
          if ((((i + v.wx0) * 13 + (j + v.wy0 - drift) * 7) % 9 + 9) % 9 === 0 && fx && fr) {
            g.drawImage(fx, fr[0], fr[1], fr[2], fr[3], colEdge(i), rowEdge(j), colEdge(i + 1) - colEdge(i), rowEdge(j + 1) - rowEdge(j));
          }
        }
      }
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const hit = tagAt(v.wx0 + i, v.wy0 + j);
      if (hit && (hit[0].hl || hit[0].actionTarget)) outline(g, colEdge(i), rowEdge(j), !!hit[0].hlArea);
    }
  }
  g.restore();
  if (world.indoor && !mine) {
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    roomFrame(g, colEdge, rowEdge, world, v);
    g.restore();
  }

  const left = Math.round(v.px * o.dpr);
  const top = Math.round(v.py * o.dpr);
  const right = Math.round((v.px + v.pw) * o.dpr);
  const bottom = Math.round((v.py + v.ph) * o.dpr);
  target.save();
  target.setTransform(1, 0, 0, 1, 0, 0);
  target.imageSmoothingEnabled = false;
  target.drawImage(grid, 0, 0, width, height, left, top, right - left, bottom - top);
  target.restore();
}

/** The tag with its standing creature removed: what lies under it. */
function baseTag(tag: CellTag): CellTag {
  const { ent: _e, face: _f, riding: _r, ...rest } = tag;
  return rest;
}

const PLAIN_GROUND = new Set([
  'grass', 'field', 'path', 'sand', 'water', 'pond', 'spring', 'fountain', 'ice', 'floor', 'mfloor', 'iwall',
  'mwall', 'wall', 'roof', 'door', 'cliff', 'void', 'farm_path', 'farm_glass_path', 'bridge',
]);

/** Cells with something on them that the pack doesn't draw keep their ASCII glyph. */
function needsGlyph(tag: CellTag): boolean {
  if (tag.fixture || tag.piecePreview || tag.trap || tag.fishPocket) return true;
  if (tag.k === 'deco' && tag.dch && tag.dch !== ' ') return !['^', '/', '\\', '=', '#'].includes(tag.dch);
  return !PLAIN_GROUND.has(tag.t);
}

/**
 * A room sits on black like a Spectrum screen: a thin BRIGHT blue rule with a normal blue rule
 * inside it, a tile's half-width out from the walls (the text room's frame is hidden under it).
 */
function roomFrame(
  g: CanvasRenderingContext2D,
  colEdge: (i: number) => number,
  rowEdge: (j: number) => number,
  world: PixelWorld,
  v: PixelView,
) {
  let i0 = Infinity;
  let i1 = -Infinity;
  let j0 = Infinity;
  let j1 = -Infinity;
  for (let wy = 0; wy < world.h; wy++) {
    for (let wx = 0; wx < world.w; wx++) {
      if (!v.cells.has(wkey(wx, wy))) continue;
      i0 = Math.min(i0, wx - v.wx0);
      i1 = Math.max(i1, wx - v.wx0 + 1);
      j0 = Math.min(j0, wy - v.wy0);
      j1 = Math.max(j1, wy - v.wy0 + 1);
    }
  }
  if (!Number.isFinite(i0)) return;
  const x0 = colEdge(i0);
  const x1 = colEdge(i1);
  const y0 = rowEdge(j0);
  const y1 = rowEdge(j1);
  for (const [k, col] of [[5, '#0000ff'], [3, '#0000d8']] as const) {
    g.fillStyle = col;
    g.fillRect(x0 - k, y0 - k, x1 - x0 + 2 * k, 1);
    g.fillRect(x0 - k, y1 + k - 1, x1 - x0 + 2 * k, 1);
    g.fillRect(x0 - k, y0 - k, 1, y1 - y0 + 2 * k);
    g.fillRect(x1 + k - 1, y0 - k, 1, y1 - y0 + 2 * k);
  }
}

/** Two-pixel corner brackets leave the target legible even on a single tile. */
function outline(g: CanvasRenderingContext2D, x: number, y: number, area: boolean) {
  g.fillStyle = area ? '#00d8d8' : '#ffffff';
  for (const dx of [0, ART - 1]) {
    for (const dy of [0, ART - 1]) {
      g.fillRect(x + (dx ? dx - 1 : 0), y + dy, 2, 1);
      g.fillRect(x + dx, y + (dy ? dy - 1 : 0), 1, 2);
    }
  }
}
