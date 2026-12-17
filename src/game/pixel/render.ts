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
  type AtlasData, type PixelWorld, type SheetName, type SpriteRef,
  buildingPiece, entitySprite, groundLayers, objectSprite,
} from './sprites';

export const PIXEL_ASSET_ROOT = '/assets/glade8';

type Img = CanvasImageSource & { width: number; height: number };

export type PixelAtlas = {
  data: AtlasData;
  /** Sheet images; world/farmtiles hold the three seasons. */
  images: Partial<Record<string, Img>>;
  /** The same sheets recoloured for dusk and night (see lightAt), when a canvas could make them. */
  lit?: Partial<Record<Exclude<Light, 'day'>, Partial<Record<string, Img>>>>;
};

// ------------------------------------------------------------------------- Spectrum light


/**
 * How the outdoors is lit. Spectrum games changed attributes rather than blending, so the
 * light steps: 'dusk' drops BRIGHT (the evening and the hour before dawn), 'night' repaints
 * the land in blue ink with lit windows and lamps still yellow.
 */
export type Light = 'day' | 'dusk' | 'night';

export function lightAt(minutes: number): Light {
  const h = minutes / 60;
  if (h >= 6 && h < 17.5) return 'day';
  if ((h >= 17.5 && h < 19.5) || (h >= 4.5 && h < 6)) return 'dusk';
  return 'night';
}

/** Sheets that are land and buildings (night turns them blue); the rest are sprites. */
const LAND_SHEETS = new Set(['world', 'world_autumn', 'world_winter', 'farmtiles', 'farmtiles_autumn', 'farmtiles_winter',
  'world_props', 'building_pieces', 'farm']);

/** A Spectrum colour ('rrggbb') under a light. Sprites only lose BRIGHT; land goes blue at night. */
export function litColour(hex: string, light: Light, land: boolean): string {
  const bright = (ZX_BRIGHT as readonly string[]).indexOf(hex);
  const normal = bright > 0 ? ZX_NORMAL[bright] : hex;
  if (light === 'day') return hex;
  if (light === 'dusk' || !land) return normal;
  if (hex === '000000') return hex;
  // lamps and lit windows keep their glow; BRIGHT white catches the moon; the rest is blue ink
  if (normal === 'd8d800') return 'ffff00';
  if (hex === 'ffffff') return '00d8d8';
  return bright > 0 || hex === 'd8d8d8' ? '0000ff' : '0000d8';
}

function litSheet(img: Img, light: Exclude<Light, 'day'>, land: boolean): Img | undefined {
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
    const key = (px[i] << 16) | (px[i + 1] << 8) | px[i + 2];
    let out = memo.get(key);
    if (out === undefined) {
      out = parseInt(litColour(key.toString(16).padStart(6, '0'), light, land), 16);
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
  building_pieces: 'building_pieces',
  world: 'glade_world_8x8', world_autumn: 'glade_world_8x8_autumn', world_winter: 'glade_world_8x8_winter',
  farmtiles: 'glade_tileset_8x8', farmtiles_autumn: 'glade_tileset_8x8_autumn', farmtiles_winter: 'glade_tileset_8x8_winter',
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
  const lit: PixelAtlas['lit'] = { dusk: {}, night: {} };
  for (const light of ['dusk', 'night'] as const) {
    for (const [k, img] of Object.entries(images)) {
      if (img) lit[light]![k] = litSheet(img, light, LAND_SHEETS.has(k));
    }
  }
  return { data, images, lit };
}

/** Source rect (pixels) of a sprite, or null when the pack has no such sprite. */
export function spriteRect(data: AtlasData, ref: SpriteRef | { sheet: SheetName; tile: [number, number] }): [number, number, number, number] | null {
  const c = data.cell;
  if ('tile' in ref) return [ref.tile[0] * c, ref.tile[1] * c, c, c];
  if (ref.sheet === 'world') {
    const r = data.named[ref.name];
    return r ? [r[0] * c, r[1] * c, r[2] * c, r[3] * c] : null;
  }
  if (ref.sheet === 'farmtiles') {
    const r = data.props[ref.name];
    return r ? [r[0] * c, r[1] * c, r[2] * c, r[3] * c] : null;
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
    ox = Math.floor((pw - shownW * tile) / 2);
  } else {
    const centre = (cx + 0.5 + (player && shift ? shift[0] : 0)) * tile;
    const left = Math.max(minX * tile, Math.min((maxX + 1) * tile - pw, centre - pw / 2));
    wx0 = Math.floor(left / tile);
    ox = Math.round(wx0 * tile - left);
  }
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

/** Paint the map pane onto `g` (a layer the size of the visible canvas). */
export function drawPixelWorld(
  g: CanvasRenderingContext2D,
  scr: Pick<Screen, 'tags' | 'buf' | 'ctx' | 'w' | 'h'>,
  world: PixelWorld,
  atlas: PixelAtlas,
  v: PixelView,
  o: PixelPaintOpts,
): void {
  const ctx = scr.ctx as RenderCtx;
  const { data, images } = atlas;
  const dpr = o.dpr;
  const season = SEASON_SUFFIX[ctx.season] ?? '';
  const light: Light = world.indoor || world.name === 'mine' ? 'day' : lightAt(ctx.minutes);
  const set = (light !== 'day' && atlas.lit?.[light]) || images;
  const pick = (k: string) => set[k] ?? images[k];
  const sheetImg = (sheet: string): Img | undefined =>
    sheet === 'world' || sheet === 'farmtiles' ? pick(sheet + season) ?? pick(sheet) : pick(sheet);

  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false;
  // pane background (outside the map) in the palette's black
  const pane = [Math.round(v.px * dpr), Math.round(v.py * dpr), Math.round((v.px + v.pw) * dpr), Math.round((v.py + v.ph) * dpr)];
  g.fillStyle = '#000000';
  g.fillRect(pane[0], pane[1], pane[2] - pane[0], pane[3] - pane[1]);
  g.beginPath();
  g.rect(pane[0], pane[1], pane[2] - pane[0], pane[3] - pane[1]);
  g.clip();

  // Device-pixel edges of each tile column/row, so tiles meet without seams.
  const colEdge = (i: number) => Math.round((v.px + v.ox + i * v.tile) * dpr);
  const rowEdge = (j: number) => Math.round((v.py + v.oy + j * v.tile) * dpr);
  const scale = (v.tile * dpr) / data.cell;

  const blit = (img: Img | undefined, r: [number, number, number, number] | null, i: number, j: number, anchor: 'cell' | 'foot' = 'cell', half?: 'top' | 'bottom') => {
    if (!img || !r) return false;
    let [sx, sy, sw, sh] = r;
    if (half) {
      sh = sh / 2;
      if (half === 'bottom') sy += sh;
    }
    const x0 = colEdge(i);
    const y0 = rowEdge(j);
    const x1 = colEdge(i + 1);
    const y1 = rowEdge(j + 1);
    if (anchor === 'cell' || (sw <= data.cell && sh <= data.cell)) {
      g.drawImage(img, sx, sy, sw, sh, x0, y0, x1 - x0, y1 - y0);
      return true;
    }
    // larger sprites stand on the cell: bottom-centred, spilling up and sideways
    const w = Math.round(sw * scale);
    const h = Math.round(sh * scale);
    const cx = (x0 + x1) / 2;
    g.drawImage(img, sx, sy, sw, sh, Math.round(cx - w / 2), y1 - h, w, h);
    return true;
  };

  const glyphFallback = (cell: Cell | undefined, i: number, j: number) => {
    if (!cell || cell[0] === ' ') return;
    const x0 = colEdge(i);
    const y0 = rowEdge(j);
    const s = rowEdge(j + 1) - y0;
    g.font = `bold ${Math.round(s * 0.8)}px ${o.font}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = `#${toZx(PALETTE[cell[1]] ?? 'ffffff')}`;
    g.fillText(cell[0], x0 + (colEdge(i + 1) - x0) / 2, y0 + s / 2 + 1);
  };

  const cols = Math.ceil((v.pw - v.ox) / v.tile) + 1;
  const span = (img: Img | undefined, r: [number, number, number, number] | null, i: number, j: number, n: number) => {
    if (!img || !r) return;
    const x0 = colEdge(i - (n - 1) / 2);
    const y0 = rowEdge(j - (n - 1) / 2);
    g.drawImage(img, r[0], r[1], r[2], r[3], x0, y0, colEdge(i + (n + 1) / 2) - x0, rowEdge(j + (n + 1) / 2) - y0);
  };
  const rows = Math.ceil((v.ph - v.oy) / v.tile) + 1;
  const night = ctx.minutes >= 19 * 60 || ctx.minutes < 5 * 60;
  const tagAt = (wx: number, wy: number): [CellTag, Cell] | null => {
    const at = v.cells.get(wkey(wx, wy));
    if (!at) return null;
    const tag = scr.tags[at[1]]?.[at[0]];
    return tag ? [tag, scr.buf[at[1]][at[0]]] : null;
  };

  // 1. ground
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const wx = v.wx0 + i;
      const wy = v.wy0 + j;
      if (wx < 0 || wy < 0 || wx >= world.w || wy >= world.h || !v.cells.has(wkey(wx, wy))) continue;
      for (const layer of groundLayers(world, data, wx, wy)) {
        const r = layer.tile ? spriteRect(data, { sheet: layer.sheet, tile: layer.tile }) : spriteRect(data, { sheet: layer.sheet, name: layer.name! });
        blit(sheetImg(layer.sheet), r, i, j, 'cell', layer.half);
      }
      const b = buildingPiece(world, wx, wy, night);
      if (b) {
        const pieces = data.buildings[b.building] ?? {};
        const r = pieces[b.piece] ?? data.buildings['Farmhouse']?.[b.piece] ?? pieces.wall ?? null;
        blit(pick('building_pieces'), r ?? null, i, j);
      }
      // a water cell's shimmer, a frame at a time
      if (o.t && world.tile(wx, wy) === 'water' && (wx * 7 + wy * 3 + Math.floor(o.t * 2)) % 11 === 0) {
        blit(sheetImg('world'), spriteRect(data, { sheet: 'world', name: `water shimmer ${1 + (Math.floor(o.t * 3) % 3)}` }), i, j);
      }
    }
  }

  // 2. objects and creatures, row by row so lower rows overlap the ones above
  const step = stepOffset(ctx.step, o.t);
  const sheetsIndex = data.sheets as Record<string, Record<string, unknown>>;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const wx = v.wx0 + i;
      const wy = v.wy0 + j;
      const hit = tagAt(wx, wy);
      if (!hit) continue;
      const [tag, cell] = hit;
      if (buildingPiece(world, wx, wy)) {
        // shop names on the wall stay readable as letters
        const d = world.deco[wkey(wx, wy)];
        if (d && /[A-Z]/.test(d[0]) && world.tile(wx, wy) === 'wall') glyphFallback([d[0], '07', '00', true], i, j);
        continue;
      }
      if (world.tile(wx, wy) === 'fountain') {
        // the plaza fountain: one sprite over its 3×3 basin, drawn from the middle cell
        const f = (dx: number, dy: number) => world.tile(wx + dx, wy + dy) === 'fountain';
        if (f(-1, 0) && f(1, 0) && f(0, -1) && f(0, 1)) {
          span(pick('world_props'), spriteRect(data, { sheet: 'world_props', name: Math.floor(o.t * 2) % 2 ? 'fountain B' : 'fountain A' }), i, j, 3);
        }
        if (!tag.ent) continue;
      }
      const under = tag.ent ? baseTag(tag) : tag;
      const objs = objectSprite(world, under, tag.ent ? '' : cell[0], ctx.minutes);
      let drewObject = false;
      if (objs) {
        for (const ref of objs) {
          const r = spriteRect(data, ref);
          if (blit(sheetImg(ref.sheet), r, i, j, 'foot')) drewObject = true;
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
        // a soft shadow under everyone who stands on the ground
        const shadow = spriteRect(data, { sheet: 'creatures', name: 'shadow small' });
        if (tag.ent !== 'wisp') blit(pick('creatures'), shadow, i, j);
        if (tag.ent === 'player' && tag.riding) blit(pick('creatures'), spriteRect(data, { sheet: 'creatures', name: 'horse right idle' }), di, dj, 'foot');
        if (!(ref && r && blitAt(blit, sheetImg(ref.sheet), r, di, dj))) glyphFallback(cell, i, j);
      }
      if (tag.hl || tag.actionTarget) outline(g, colEdge(i), rowEdge(j), colEdge(i + 1), rowEdge(j + 1), dpr, tag.hlArea ? 0.45 : 0.95);
    }
  }

  // 3. weather and night
  if (!world.indoor && world.name !== 'mine') {
    const weather = ctx.weather;
    const flake = weather === 'Snow' || weather === 'Blizzard' ? 'snow' : weather === 'Rain' || weather === 'Typhoon' ? 'rain' : null;
    if (flake) {
      const fr = spriteRect(data, { sheet: 'effects', name: `${flake} ${1 + (Math.floor(o.t * 4) % 2)}` });
      const fx = pick('effects');
      const drift = Math.floor(o.t * 6);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          if (!v.cells.has(wkey(v.wx0 + i, v.wy0 + j))) continue;
          if ((((i + v.wx0) * 13 + (j + v.wy0 - drift) * 7) % 9 + 9) % 9 === 0) blit(fx, fr, i, j);
        }
      }
    }
  }
  if (world.indoor && world.name !== 'mine') roomFrame(g, colEdge, rowEdge, world, v);
  g.restore();
}

function blitAt(
  blit: (img: Img | undefined, r: [number, number, number, number] | null, i: number, j: number, anchor?: 'cell' | 'foot') => boolean,
  img: Img | undefined,
  r: [number, number, number, number],
  i: number,
  j: number,
): boolean {
  // fractional cells (a sliding step) are fine: tile edges are computed from them
  return blit(img, r, i, j, 'foot');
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
  const unit = Math.max(1, Math.round((x1 - x0) / ((i1 - i0) * 8)));
  const gap = unit * 3;
  for (const [k, col] of [[gap + unit * 2, '#0000ff'], [gap, '#0000d8']] as const) {
    g.fillStyle = col;
    g.fillRect(x0 - k, y0 - k, x1 - x0 + 2 * k, unit);
    g.fillRect(x0 - k, y1 + k - unit, x1 - x0 + 2 * k, unit);
    g.fillRect(x0 - k, y0 - k, unit, y1 - y0 + 2 * k);
    g.fillRect(x1 + k - unit, y0 - k, unit, y1 - y0 + 2 * k);
  }
}

function outline(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, dpr: number, a: number) {
  const w = Math.max(1, Math.round(dpr));
  // solid Spectrum ink, no blending: BRIGHT white for the target, normal cyan for an area
  g.fillStyle = a > 0.5 ? '#ffffff' : '#00d8d8';
  const len = Math.max(w * 2, Math.round((x1 - x0) / 3));
  // corner brackets, like a cursor
  for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]] as const) {
    g.fillRect(sx > 0 ? cx : cx - len, sy > 0 ? cy : cy - w, len, w);
    g.fillRect(sx > 0 ? cx : cx - w, sy > 0 ? cy : cy - len, w, len);
  }
}
