// Enhanced ASCII renderer for GLADE.
//
// The engine writes plain (glyph, fg, bg) cells plus semantic CellTags (tile
// name, world position, deco, entity). This module turns that into a richer
// picture: textured ground, crafted buildings, seasonal palettes, time-of-day
// lighting with lanterns and lit windows, and animated weather. It never
// changes game state, so 'classic' and 'enhanced' are pure presentation.

import type { Cell, CellTag, EmoteKind, HudLabel, PaletteMode, RenderCtx, Screen } from './screen';
import { HIVE_SPOT, PALETTE } from './constants';
import { contourPattern, type ContourTexture } from './contour';
import { FENCE_PITCH, SEASON_GLYPHS } from './chrome';
import { FARM_SYMBOLS, FARM_SYMBOL_FALLBACK } from './farm-symbols';
import { mineBiomeFor } from './mining-depth';
import { TITLE_CHIMNEY_DX, TITLE_DIORAMA_WIDTH, TITLE_SPRING_DX } from './title-art';

export type OutCell = {
  ch: string;
  fg: string;
  bg: string;
  bold: boolean;
  glow?: string;
  glowR?: number;
  /** Soft radial light pool painted behind glyphs on canvas (`col` is always a strict Isotope hex). */
  bloom?: { col: string; r: number; a: number };
  /** A wide, faint light pool (lantern, window, hearth) painted under the blooms: the soft-light look's falloff. */
  pool?: { col: string; r: number; a: number };
  /** Background opacity over black (0..1): saturated fills (water, highlights) are laid down as a wash, not a slab. */
  wash?: number;
  /** In a light pool's reach but shaded from it by a wall: the pool's glow is kept off this cell. */
  dark?: boolean;
  /** A small second glyph in its own colour on the upper right of the cell (fruit on a tree): a two-tone tile. */
  detail?: { ch: string; fg: string };
  /** Lettering: always drawn as its own glyph, never swapped for a high-res texture. */
  plain?: boolean;
  /** Soft round backing disc behind a creature: fill and rim colours. */
  token?: string;
  rim?: string;
  /** Facing vector for directional rim indicator on the player token. */
  face?: [number, number];
  /** Mounted state on player token. */
  riding?: boolean;
  /** The player token is mid-step: drawn this many cells off its cell (see stepOffset). */
  shift?: [number, number];
  /** A neighbour the sliding token overlaps: changes with it so the cell repaints each frame. */
  ghost?: number;
  /** Keeps its colour in the monochrome pass: things of interest. */
  accent?: boolean;
  /** HUD / panel cell: left untouched by the scene passes. */
  ui?: boolean;
  /** Past the map's edge: the world cell this margin cell continues. */
  marginOf?: CellTag;
  /** Colour look: the palette ground this cell's wash lays down (lit, shaded and faded as a wash). */
  ground?: string;
  /** Per-world-cell noise for the high-resolution texture pass. */
  seed?: number;
  /** Shoreline foam on these sides (bitmask: 1 top, 2 right, 4 bottom, 8 left). */
  foam?: number;
  foamCol?: string;
  /** Soft look: the foam line's opacity, so the shore laps instead of being outlined. */
  foamA?: number;
  /** Connected tilled-soil / garden-bed outer border (bitmask: 1 top, 2 right, 4 bottom, 8 left). */
  plot?: number;
  plotCol?: string;
  /** Connected tool AoE perimeter outline (bitmask: 1 top, 2 right, 4 bottom, 8 left). */
  aoe?: number;
  aoeCol?: string;
  /** Primary aimed cell inside the AoE reticle (draws corner reticle ticks). */
  aoePrimary?: boolean;
  /** Faced concrete context action marker, using the existing primary corner bracket. */
  actionReticle?: boolean;
  texture?: ContourTexture;
  /** Later weather/particle passes can replace the glyph without inheriting its texture. */
  textureGlyph?: string;
  label?: HudLabel;
  /** Thin bottom-edge progress rule along a panel row (e.g. Tool XP). */
  subBar?: { frac: number; pos: number; len: number; col: string; track: string };
};

// ---------------------------------------------------------------- colour math

type RGB = [number, number, number];
/** '#rrggbb' -> [r, g, b]. A single parseInt is cheaper than caching: lighting makes thousands of unique colours. */
export function hexToRgb(h: string): RGB {
  const n = parseInt(h.charCodeAt(0) === 35 ? h.slice(1) : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
/** True when (x, y) lies inside any dialog box (allocation-free). */
export function inAnyBox(boxes: Screen['boxes'], x: number, y: number): boolean {
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return true;
  }
  return false;
}
const clamp255 = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));
export function rgbToHex(c: RGB): string {
  return '#' + ((1 << 24) | (clamp255(c[0]) << 16) | (clamp255(c[1]) << 8) | clamp255(c[2])).toString(16).slice(1);
}
const hexInt = (h: string) => parseInt(h.charCodeAt(0) === 35 ? h.slice(1) : h, 16);
export function mix(a: string, b: string, t: number): string {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const na = hexInt(a);
  const nb = hexInt(b);
  const ar = (na >> 16) & 255;
  const ag = (na >> 8) & 255;
  const ab = na & 255;
  const r = clamp255(ar + (((nb >> 16) & 255) - ar) * t);
  const g = clamp255(ag + (((nb >> 8) & 255) - ag) * t);
  const bl = clamp255(ab + ((nb & 255) - ab) * t);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}
// ---------------------------------------------------------------- Isotope ramps
//
// Every colour the Enhanced renderer outputs is snapped to a ramp built only from the
// 16 base16 Isotope Dark colours. Each chromatic hue (08-0F) gets a value ramp with
// hue shifting: shadows lean toward the palette's indigo (0F), highlights toward its
// orange (09) and white. Greys come from 00-07. Darks get extra steps so night scenes
// keep their shape instead of crushing to black.

const RAMP_STEPS = 24;
let rampSet: RGB[] | null = null;
const lerp3 = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export function isotopeRamps(): RGB[] {
  if (rampSet) return rampSet;
  const p = (c: string) => hexToRgb(`#${PALETTE[c]}`);
  const black = p('00');
  const white = p('07');
  const cool = p('0F');
  const warm = p('09');
  const set: RGB[] = Object.keys(PALETTE).map(p);
  for (const code of ['08', '09', '0A', '0B', '0C', '0D', '0E', '0F']) {
    const hue = p(code);
    for (let i = 1; i <= RAMP_STEPS; i++) {
      const v = (i / (RAMP_STEPS + 1)) ** 1.7; // denser in the darks
      if (v <= 0.5) {
        const t = v / 0.5;
        set.push(lerp3(black, lerp3(hue, cool, 0.3 * (1 - t)), t));
      } else {
        const t = (v - 0.5) / 0.5;
        set.push(lerp3(hue, lerp3(white, warm, 0.2), t * 0.75));
      }
    }
  }
  // neutral ramp between the palette greys, with slightly cool darks
  for (let i = 1; i < 24; i++) {
    const g = (i / 24) ** 1.4 * 255;
    set.push([g, g, g]);
  }
  searchSet = set.map((c) => c.map(Math.round) as RGB);
  // Warm (sepia) and cool (moonlit) neutrals for the time-of-day duotone. They are only ever
  // produced on purpose by toned(), so they are allowed but never picked by nearest-colour search.
  rampSet = [...searchSet, ...TONE_HEXES.map(hexToRgb)];
  return rampSet;
}
let searchSet: RGB[] = [];

const quantCache = new Map<string, string>();
/** Snap a colour to the nearest Isotope ramp colour (perceptually weighted RGB). */
export function toIsotope(hex: string): string {
  let q = quantCache.get(hex);
  if (q) return q;
  if (TONE_SET.has(hex)) return hex;
  const [r, g, b] = hexToRgb(hex);
  let best = 0;
  let bestD = Infinity;
  isotopeRamps();
  const set = searchSet;
  for (let i = 0; i < set.length; i++) {
    const c = set[i];
    const dr = r - c[0];
    const dg = g - c[1];
    const db = b - c[2];
    const rm = (r + c[0]) / 2;
    const d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  q = rgbToHex(set[best]);
  if (quantCache.size > 8192) quantCache.clear();
  quantCache.set(hex, q);
  return q;
}

/** Snap every colour in a frame to the Isotope ramps. */
function snapFrame(frame: OutCell[][]) {
  for (const row of frame) {
    for (const o of row) {
      o.fg = toIsotope(o.fg);
      o.bg = toIsotope(o.bg);
      if (o.glow) o.glow = toIsotope(o.glow);
      if (o.token) o.token = toIsotope(o.token);
      if (o.rim) o.rim = toIsotope(o.rim);
      if (o.foamCol) o.foamCol = toIsotope(o.foamCol);
      if (o.plotCol) o.plotCol = toIsotope(o.plotCol);
      if (o.aoeCol) o.aoeCol = toIsotope(o.aoeCol);
      if (o.detail) o.detail = { ch: o.detail.ch, fg: toIsotope(o.detail.fg) };
      if (o.subBar) o.subBar = { ...o.subBar, col: toIsotope(o.subBar.col), track: toIsotope(o.subBar.track) };
    }
  }
}

/** Exact 16-color Base16 Isotope Dark palette hexes (00..0F). */
export const STRICT_ISOTOPE_HEXES: readonly string[] = Object.keys(PALETTE).map(
  (k) => `#${PALETTE[k].toLowerCase()}`,
);
const STRICT_ISOTOPE_SET = new Set<string>(STRICT_ISOTOPE_HEXES);
const STRICT_ISOTOPE_RGBS: readonly RGB[] = STRICT_ISOTOPE_HEXES.map(hexToRgb);
const strictQuantCache = new Map<string, string>();

/** Snap any hex colour strictly to one of the 16 Base16 Isotope Dark palette hexes. */
export function toStrictIsotope(hex: string): string {
  const low = hex.toLowerCase();
  if (STRICT_ISOTOPE_SET.has(low)) return low;
  const cached = strictQuantCache.get(low);
  if (cached) return cached;
  const [r, g, b] = hexToRgb(low);
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < STRICT_ISOTOPE_RGBS.length; i++) {
    const c = STRICT_ISOTOPE_RGBS[i];
    const dr = r - c[0];
    const dg = g - c[1];
    const db = b - c[2];
    const rm = (r + c[0]) / 2;
    const d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  const out = STRICT_ISOTOPE_HEXES[best];
  if (strictQuantCache.size > 2048) strictQuantCache.clear();
  strictQuantCache.set(low, out);
  return out;
}

// ---------------------------------------------------------------- world palette
// The world (terrain, buildings, crops, creatures, weather and light) draws from its own
// 27-colour palette. Menus, dialogs, the HUD and the title screen stay strict Isotope.
// The palette keeps Isotope's eight neon hues and black, #404040, #808080 and white, and
// adds a lit top (cream, yellow, red-orange) and darker steps under most hues, so a colour
// dims along its own hue (orange -> brown -> umber) instead of fading to grey.

/** The world palette, as hue columns: greys, then each hue from its light top to its darkest step. */
export const WORLD_HEXES: readonly string[] = [
  '#000000', '#404040', '#808080', '#ffffff',
  '#cc00ff', '#780093',
  '#ff0099',
  '#ff4400', '#ff0000', '#750035', '#320238', '#1e061e',
  '#fdfdcf', '#ffff00', '#ff9900', '#793e00', '#4a1900',
  '#33ff00', '#267800',
  '#00ffff',
  '#0066ff', '#005956', '#00251f',
  '#3300ff', '#1c008e', '#110054', '#09002b',
];
const WORLD_SET = new Set<string>(WORLD_HEXES);
const WORLD_RGBS: readonly RGB[] = WORLD_HEXES.map(hexToRgb);
const worldQuantCache = new Map<string, string>();

/** Snap any hex colour to the nearest world-palette colour (redmean distance). */
export function toWorld(hex: string): string {
  const low = hex.toLowerCase();
  if (WORLD_SET.has(low)) return low;
  const cached = worldQuantCache.get(low);
  if (cached) return cached;
  const [r, g, b] = hexToRgb(low);
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < WORLD_RGBS.length; i++) {
    const c = WORLD_RGBS[i];
    const dr = r - c[0];
    const dg = g - c[1];
    const db = b - c[2];
    const rm = (r + c[0]) / 2;
    const d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  const out = WORLD_HEXES[best];
  if (worldQuantCache.size > 4096) worldQuantCache.clear();
  worldQuantCache.set(low, out);
  return out;
}

/** CIE L* (0..100) of a colour: how light it looks, not how much light it emits. */
function lightness([r, g, b]: RGB): number {
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : (24389 / 27) * y;
}

/**
 * What a world cell is made of. A grey glyph is a lightness with no hue of its own, so the
 * world palette gives it the hue of its material: grass greys become greens, soil and wood
 * greys become browns, water greys become teals and blues.
 */
export type WorldMaterial = 'green' | 'earth' | 'sand' | 'stone' | 'water' | 'bloom' | 'snow';
const MATERIAL_RAMPS: Record<WorldMaterial, readonly string[]> = {
  green: ['#00251f', '#267800', '#33ff00'],
  earth: ['#4a1900', '#793e00', '#fdfdcf'],
  sand: ['#4a1900', '#793e00', '#ff9900', '#ffff00', '#fdfdcf'],
  stone: ['#404040', '#808080', '#ffffff'],
  water: ['#00251f', '#005956', '#0066ff', '#00ffff'],
  bloom: ['#1e061e', '#320238', '#780093'],
  snow: ['#404040', '#808080', '#fdfdcf', '#ffffff'],
};
const RAMP_L: Record<WorldMaterial, number[]> = Object.fromEntries(
  Object.entries(MATERIAL_RAMPS).map(([m, ramp]) => [m, ramp.map((h) => lightness(hexToRgb(h)))]),
) as Record<WorldMaterial, number[]>;

const GREEN_TILES = new Set(['grass', 'tree', 'orchard_tree', 'shade_tree', 'pocket_moss', 'greenhouse_frame', 'crop']);
const EARTH_TILES = new Set([
  'field', 'cliff', 'bridge', 'door', 'exit', 'bench', 'farm_bench', 'table', 'counter', 'shelf', 'kitchen', 'cabinet',
  'floor', 'mfloor', 'sign', 'plotsign', 'bin', 'mill', 'stable', 'doghouse', 'incub', 'farm_scarecrow', 'farm_mlog',
  'farm_mlog_ready', 'perch', 'pantry', 'farm_feeder', 'bookcase', 'stall', 'farm_cask', 'farm_cask_work', 'farm_cask_ready',
]);
const WATER_TILES = new Set(['water', 'fountain', 'spring', 'pond', 'rain_barrel', 'bath', 'ice', 'ferry_boat']);
const BLOOM_TILES = new Set(['flower', 'town_flowerbox', 'vase', 'rug']);

/** The material a world cell's greys take their hue from. */
export function worldMaterial(tag: CellTag, snow = false): WorldMaterial {
  const k = tag.k ?? '';
  if (k === 'obj:weed') return snow ? 'snow' : 'green';
  if (k.startsWith('crop:')) return 'green';
  if (k === 'obj:stone' || k === 'obj:boulder' || k === 'obj:fossil') return 'stone';
  if (k === 'obj:branch' || k === 'obj:stump') return 'earth';
  if (k.startsWith('soil')) return 'earth';
  if (WATER_TILES.has(tag.t)) return 'water';
  if (snow && (GREEN_TILES.has(tag.t) || tag.t === 'field' || tag.t === 'path' || tag.t === 'farm_path')) return 'snow';
  if (GREEN_TILES.has(tag.t)) return 'green';
  if (tag.t === 'sand') return 'sand';
  if (EARTH_TILES.has(tag.t)) return 'earth';
  if (BLOOM_TILES.has(tag.t)) return 'bloom';
  return 'stone';
}

const NEUTRALS: readonly string[] = ['#000000', '#404040', '#808080', '#ffffff'];
const NEUTRAL_L = NEUTRALS.map((h) => lightness(hexToRgb(h)));
const nearestByL = (ramp: readonly string[], ls: readonly number[], l: number) => {
  let best = 0;
  for (let i = 1; i < ramp.length; i++) if (Math.abs(ls[i] - l) < Math.abs(ls[best] - l)) best = i;
  return ramp[best];
};
const inkCache = new Map<string, string>();

/**
 * A world glyph colour in the world palette. Greys (near-zero saturation) keep their
 * lightness and take the hue of their material; black and white stay as they are. A
 * coloured ink snaps to its nearest world colour, so a dimmed hue lands on its own darker step.
 */
export function worldInk(hex: string, mat: WorldMaterial): string {
  const key = mat + hex;
  const hit = inkCache.get(key);
  if (hit) return hit;
  const rgb = hexToRgb(hex.toLowerCase());
  const [, s, v] = hsv(rgb);
  let out: string;
  if (s < 0.14 || v < 0.06) {
    const l = lightness(rgb);
    out = l < 8 ? '#000000' : l > 97 ? '#ffffff' : nearestByL(MATERIAL_RAMPS[mat], RAMP_L[mat], l);
  } else {
    out = toWorld(hex);
  }
  if (inkCache.size > 8192) inkCache.clear();
  inkCache.set(key, out);
  return out;
}

/** A world background in the world palette: greys stay neutral, colours snap to their nearest step. */
export function worldGround(hex: string): string {
  const low = hex.toLowerCase();
  if (low === '#000000') return low;
  const rgb = hexToRgb(low);
  if (hsv(rgb)[1] < 0.14) return nearestByL(NEUTRALS, NEUTRAL_L, lightness(rgb));
  return toWorld(low);
}

function snapCell(o: OutCell, snap: (hex: string) => string) {
  if (o.glow) o.glow = snap(o.glow);
  if (o.bloom) o.bloom = { ...o.bloom, col: snap(o.bloom.col) };
  if (o.pool) o.pool = { ...o.pool, col: snap(o.pool.col) };
  if (o.token) o.token = snap(o.token);
  if (o.rim) o.rim = snap(o.rim);
  if (o.foamCol) o.foamCol = snap(o.foamCol);
  if (o.plotCol) o.plotCol = snap(o.plotCol);
  if (o.aoeCol) o.aoeCol = snap(o.aoeCol);
  if (o.subBar) o.subBar = { ...o.subBar, col: snap(o.subBar.col), track: snap(o.subBar.track) };
}

/** A map cell the world palette colours: anything not HUD, menu, dialog or label. */
export function isWorldCell(o: OutCell, tag: CellTag | null | undefined, boxes: Screen['boxes'], x: number, y: number): tag is CellTag {
  return !o.ui && !!tag && tag.t !== 'ui' && !inAnyBox(boxes, x, y);
}

// ---- ground: the colour look lays a palette colour under every open world cell instead of black.
// Terrain takes its own ground; props, furniture and creatures stand on the ground around them
// (outdoors grass or snow, indoors the floor). Walls, roofs and water keep their own backgrounds.
const NO_GROUND = new Set(['wall', 'mwall', 'void', 'cave', 'water', 'fountain', 'spring', 'pond', 'ice', 'bath', 'ferry_boat']);
const GROUND_OF: Record<string, string> = {
  grass: '#267800', flower: '#267800', town_flowerbox: '#267800',
  tree: '#267800', orchard_tree: '#267800', shade_tree: '#267800',
  field: '#4a1900', cliff: '#4a1900', door: '#4a1900', floor: '#4a1900', mfloor: '#4a1900', rug: '#4a1900',
  sand: '#793e00',
  path: '#404040', farm_path: '#404040', farm_glass_path: '#404040', bridge: '#4a1900',
};
/** The ground's own shadow: edge blocks drawn in black (field rims, contour steps) take this instead. */
/** Buildings stand on dark tones of their own: crimson roofs and indigo room walls (outside walls keep their stone grey). */
const BUILT_GROUND: Record<string, string> = { roof: '#750035', iwall: '#1c008e' };
const GROUND_SHADE: Record<string, string> = { '#267800': '#00251f', '#4a1900': '#1e061e', '#793e00': '#4a1900', '#808080': '#404040', '#404040': '#000000', '#750035': '#320238', '#1c008e': '#110054' };
const SHADE_BLOCKS = new Set('▀▄▌▐█▛▜▙▟▝▘▗▖▔▁');
/** A glyph the same colour as its ground steps to the neighbouring shade, so it never disappears. */
const GROUND_CLASH: Record<string, string> = {
  '#267800': '#00251f', '#00251f': '#267800', '#4a1900': '#793e00', '#793e00': '#4a1900', '#404040': '#808080', '#808080': '#404040',
  '#750035': '#ff0099', '#1c008e': '#3300ff',
};
/** How strongly the ground shows in full daylight (1 = the palette colour itself). */
export const GROUND_DAY = 0.85;
/** The least the ground ever shows, on the darkest night away from any light. */
export const GROUND_NIGHT = 0.22;

/** The ground colour under a world cell, or null where the cell keeps its own background. */
export function groundFor(tag: CellTag, snow: boolean, indoor: boolean): string | null {
  if (NO_GROUND.has(tag.t)) return null;
  const built = BUILT_GROUND[tag.t];
  // snow settles on roofs
  if (built && !(snow && !indoor && tag.t === 'roof')) return built;
  if (snow && !indoor) return '#808080';
  return GROUND_OF[tag.t] ?? (indoor ? '#4a1900' : '#267800');
}

/** A raised tone of each ground: the aimed tile and shafts of sun lift the ground instead of covering it. */
const GROUND_LIFT: Record<string, string> = { '#267800': '#33ff00', '#4a1900': '#793e00', '#793e00': '#ff9900', '#404040': '#808080', '#808080': '#fdfdcf', '#750035': '#ff0000', '#1c008e': '#3300ff' };

/**
 * Final snap for a map frame in the colour look: world cells into the world palette,
 * everything a person reads or clicks (HUD, menus, dialogs, labels) strictly into Isotope.
 * Glyphs that would vanish into their own ground take a darker or lighter tone of it.
 */
function snapWorldFrame(frame: OutCell[][], tags: (CellTag | null | undefined)[][], boxes: Screen['boxes'], snow: boolean) {
  for (let y = 0; y < frame.length; y++) {
    const row = frame[y];
    for (let x = 0; x < row.length; x++) {
      const o = row[x];
      const tag = tags[y]?.[x] ?? o.marginOf;
      if (!isWorldCell(o, tag, boxes, x, y)) {
        o.fg = toStrictIsotope(o.fg);
        o.bg = toStrictIsotope(o.bg);
        if (o.detail) o.detail = { ch: o.detail.ch, fg: toStrictIsotope(o.detail.fg) };
        snapCell(o, toStrictIsotope);
        continue;
      }
      const mat = worldMaterial(tag, snow);
      o.fg = worldInk(o.fg, mat);
      o.bg = worldGround(o.bg);
      if (o.detail) o.detail = { ch: o.detail.ch, fg: worldInk(o.detail.fg, mat) };
      snapCell(o, toWorld);
      const g = o.ground;
      if (g === undefined || o.bg !== g) continue;
      if (o.fg === '#000000' && SHADE_BLOCKS.has(o.ch)) o.fg = GROUND_SHADE[g] ?? o.fg;
      if (o.fg === g) o.fg = GROUND_CLASH[g] ?? o.fg;
      if (o.detail && o.detail.fg === g) o.detail = { ch: o.detail.ch, fg: GROUND_CLASH[g] ?? o.detail.fg };
    }
  }
}

/** Snap every colour in a title-screen frame strictly to the 16 Base16 Isotope Dark hexes. */
function snapStrictIsotopeFrame(frame: OutCell[][]) {
  for (const row of frame) {
    for (const o of row) {
      o.fg = toStrictIsotope(o.fg);
      o.bg = toStrictIsotope(o.bg);
      if (o.glow) o.glow = toStrictIsotope(o.glow);
      if (o.bloom) o.bloom = { ...o.bloom, col: toStrictIsotope(o.bloom.col) };
      if (o.pool) o.pool = { ...o.pool, col: toStrictIsotope(o.pool.col) };
      if (o.token) o.token = toStrictIsotope(o.token);
      if (o.rim) o.rim = toStrictIsotope(o.rim);
      if (o.foamCol) o.foamCol = toStrictIsotope(o.foamCol);
      if (o.plotCol) o.plotCol = toStrictIsotope(o.plotCol);
      if (o.aoeCol) o.aoeCol = toStrictIsotope(o.aoeCol);
      if (o.detail) o.detail = { ch: o.detail.ch, fg: toStrictIsotope(o.detail.fg) };
      if (o.subBar) o.subBar = { ...o.subBar, col: toStrictIsotope(o.subBar.col), track: toStrictIsotope(o.subBar.track) };
    }
  }
}

// Isotope Dark is pure black with saturated neon glyphs. These push map cells that way:
// backgrounds sink toward black, chromatic glyph colours move toward the nearest pure hue.
const NEON_HUES = ['08', '09', '0A', '0B', '0C', '0D', '0E', '0F'].map((c) => {
  const rgb = hexToRgb(`#${PALETTE[c]}`);
  return { hex: `#${PALETTE[c]}`, h: hsv(rgb)[0] };
});

export function hsv([r, g, b]: RGB): [number, number, number] {
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const d = mx - mn;
  let h = 0;
  if (d) {
    if (mx === r) h = ((g - b) / d) % 6;
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return [h, mx ? d / mx : 0, mx / 255];
}

/** Greyscale by perceived brightness. */
const greyCache = new Map<string, string>();
export function grey(hex: string): string {
  const hit = greyCache.get(hex);
  if (hit) return hit;
  const [r, g, b] = hexToRgb(hex);
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const out = rgbToHex([y, y, y]);
  if (greyCache.size > 8192) greyCache.clear();
  greyCache.set(hex, out);
  return out;
}

// A 32x32 blue-noise threshold tile (void-and-cluster, generated offline). Unlike white
// noise it has no clumps, so dithered gradients read as an even stipple.
const BLUE_NOISE = Uint8Array.from(atob('Qsh93zGOVu3MZqp8w4ia+XjHVYZB6nEvwAC0Rrs3BesosAlPbBi4KH0DTf8/EkvTMhrxBbEhooPlVncl+n/PjOBolLvlnthEl7vXIZ/LZrCCo23blFzUSByc2qgTYUulEkryHj17CmX0MolZcecsC+w/wU8v+wm17mgxj+fEIXbLMn/OXfunwlERrvEGqIzZXh+REbh+Y4s7yghObzqz+GGtmQW2NiWD4mzORn40U7V3y/Nv3kHNFal4/rXUmAOKJt1R6G6T2xWhLY4c4L74FEegNFajJJf1K1mIFilY7ETAEnchRchadUDrxl6bayeJ4wGA0Q7nc0y51j6c332vbZ/9jK/wCqX3uAJMrRA70KRjv/4ssmDDBJId7GrBNQ7aKTxb1S+ETiqUZ4X7ynjxUB8+bZNIhznwfFytB032klKCugGbab/kEcbfMyBJlgy3hd+nGu3NI5vYMMh7piJnzfNy3EkcqHNfQHyiuWLjL27JB1W6eA2ralAW/EGK4bISRiSP7ss4/ZjUGfUF0n+s6zqa9zNi4UL0vqBl2gtZNZu8YK4OWYYTK65TbJBBJFYUZNkdiNKXKoQAOI4mwvBt1QfiOXWe203lhb803sef/cSTd0eqCFKzcMrprHRPkyh8VIjF9yesx2QK7x55XwyDSim07l3D/R3kW0ca1bcUpv8xoRdKawM9eqZJlrPzMLvjAtM0FnWLN50NhfpkO+pIybRi7IC+6JD5LdFaEEOocVqYfmmi4EfXa8KnLJgEiXMbjgbPLpkbVLEYg7rgj9QV70DC9SS5CqwjUc92473RW+bXdkaqX8w52W7nNWsgUoEsrxBVO4Jc+JDmPBVXRSakOFS39w/kdooMmUkApfm/nthlj8zmnMYxcAKE9q2VcPoToB9okUIl/sBg8sd5WjoHS/8ieQZoG03No7xmIN0IxYDtyS7dvJ9PGqkqhxfQjeVyuqND1bPvleEqRNaNNrRhPJRzUIEDY9J7Qty3TvAjsDMXXusohzpjF35dDfJShugZvQvWpvQ2su6SDW43nWKB2ZLEf1GrEMX0sJrAcKQn0Epl/EAib4wTLluk+cEEzEQP7zkCz/tykUgw0x4/3AF6qx6NsVzO5lPD3oAmVXriqld0tmaXHFjbBHlX/5W4V/I15HTED5k9q3EGPa/pG40t/Jwi6D6yK6HB6YsLai2HxZ4IMlDzKYQZ/JHWaZY+vWkRzk6K13rtQ2cntkvK6RhDYdOp3Hu22mC8TCDJCfVM2II3vgleGMiJFKneNp10rvaBFpA8ZABFpS7hhli1cqIjsepsp/gzmlP6fV8d0g5UK71Y/h+hxvZ1D5046hkw4l0BRZYl0Wq5DNA/lfFni92gbw=='), (c) => c.charCodeAt(0));

/** Blue-noise threshold in [0, 1) for a cell, tiled every 32 cells. */
export function blueNoise(x: number, y: number): number {
  return BLUE_NOISE[((y & 31) << 5) | (x & 31)] / 256;
}

/** How far the black-and-white world leans warm (dawn, golden hour) or cool (night), 0..1. */
export function toneFor(minutes: number, weather: string, indoor: boolean, mapName: string): { warm: number; cool: number } {
  if (indoor || mapName === 'mine') return { warm: 0, cool: 0 };
  const h = (((minutes / 60) % 24) + 24) % 24;
  const bump = (c: number, w: number) => Math.max(0, 1 - Math.abs(h - c) / w);
  const fair = weather !== 'Rain' && weather !== 'Typhoon' && weather !== 'Blizzard';
  const warm = fair ? Math.min(1, Math.max(bump(6.25, 1.25), bump(17.6, 1.4)) * 1.4) : 0;
  const cool = h >= 19 ? Math.min(1, (h - 19) / 1.5) : h < 5 ? 1 : h < 6 ? 6 - h : 0;
  return { warm, cool };
}

// Strict 16-color Base16 Isotope Dark greys (00..07) and seasonal duotone ramps.
const STRICT_GREYS = ['#000000', '#404040', '#606060', '#808080', '#c0c0c0', '#d0d0d0', '#e0e0e0', '#ffffff'] as const;
const TONE_S = 0.28;
const toneHue = (code: string): RGB => {
  const c = hexToRgb(`#${PALETTE[code]}`);
  const m = Math.max(c[0], c[1], c[2]) || 1;
  return [c[0] / m, c[1] / m, c[2] / m];
};
const WARM_TONE = toneHue('09');
const COOL_TONE = toneHue('0D');
const SPRING_TONE = toneHue('0B');
const SUMMER_TONE = toneHue('0C');
const SEASON_TONES: RGB[] = [SPRING_TONE, SUMMER_TONE, WARM_TONE, COOL_TONE];
const tintGrey = (y: number, t: RGB): RGB => {
  const c: RGB = [1 - TONE_S + TONE_S * t[0], 1 - TONE_S + TONE_S * t[1], 1 - TONE_S + TONE_S * t[2]];
  const k = y / (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]);
  return [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)];
};
const TONE_LEVELS = [0, ...Array.from({ length: 23 }, (_, i) => ((i + 1) / 24) ** 1.4 * 255), 255];
const tintHex = (level: number, t: RGB) => rgbToHex(tintGrey(level, t).map(Math.round) as RGB);
const ALL_TONES: RGB[] = [WARM_TONE, COOL_TONE, SPRING_TONE, SUMMER_TONE];
const TONE_HEXES = ALL_TONES.flatMap((tone) => TONE_LEVELS.map((l) => tintHex(l, tone)));
const TONE_SET = new Set(TONE_HEXES);

/** Map luminance strictly onto the 8 Base16 Isotope Dark neutral greys (00..07). */
function strictGrey(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  if (y < 24) return STRICT_GREYS[0];
  if (y < 78) return STRICT_GREYS[1];
  if (y < 112) return STRICT_GREYS[2];
  if (y < 160) return STRICT_GREYS[3];
  if (y < 200) return STRICT_GREYS[4];
  if (y < 216) return STRICT_GREYS[5];
  if (y < 238) return STRICT_GREYS[6];
  return STRICT_GREYS[7];
}

/** Map luminance onto a strict 16-color Base16 Isotope Dark duotone ramp. */
function strictToned(hex: string, t: RGB | null, isBg = false): string {
  if (!t) return strictGrey(hex);
  const [r, g, b] = hexToRgb(hex);
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  if (isBg) {
    if (t === WARM_TONE) return y < 85 ? '#ff0099' : '#ff9900';
    if (t === SPRING_TONE) return y < 72 ? '#3300ff' : '#0066ff';
    if (t === SUMMER_TONE) return y < 72 ? '#0066ff' : '#00ffff';
    return y < 72 ? '#3300ff' : '#0066ff';
  }
  if (y < 20) return '#000000';
  if (t === WARM_TONE) return y < 90 ? '#ff0099' : y < 190 ? '#ff9900' : '#ffffff';
  if (t === SPRING_TONE) return y < 85 ? '#3300ff' : y < 185 ? '#33ff00' : '#00ffff';
  if (t === SUMMER_TONE) return y < 85 ? '#0066ff' : y < 185 ? '#00ffff' : '#ffffff';
  return y < 65 ? '#3300ff' : y < 210 ? '#00ffff' : '#ffffff';
}

type Tone = { warm: number; cool: number; light: Float32Array | null; tags: (CellTag | null)[][]; base?: RGB | null };

/**
 * Strict 16-color Contour Mono (`tone.base == null`) or Seasonal Duotone (`tone.base != null`) pass:
 * non-accents use strict Isotope greys or seasonal jewel duotones; accents keep pure Isotope neon hues.
 */
function monochrome(out: OutCell[][], boxes: Screen['boxes'], tone?: Tone) {
  const inBox = (x: number, y: number) => inAnyBox(boxes, x, y);
  const W = out[0]?.length ?? 0;
  for (let y = 0; y < out.length; y++) {
    for (let x = 0; x < out[y].length; x++) {
      const o = out[y][x];
      if (o.ui || inBox(x, y)) continue;
      let t: RGB | null = tone?.base ?? null;
      const watery = !!tone && WATERY.has(tone.tags[y]?.[x]?.t ?? '');
      if (!t && watery) t = COOL_TONE;
      if (tone) {
        const lit = tone.light ? Math.min(1, tone.light[y * W + x] * 3) : 0;
        const warm = Math.max(tone.warm, lit);
        const cool = tone.cool * (1 - lit);
        if (warm > 0 || cool > 0) {
          const tg = tone.tags[y]?.[x];
          const bn = blueNoise(tg?.wx ?? x, tg?.wy ?? y);
          if (warm > bn) t = WARM_TONE;
          else if (cool > bn) t = COOL_TONE;
        }
      }
      o.bg = strictToned(o.bg, t, true);
      if (o.detail) o.detail = { ch: o.detail.ch, fg: toStrictIsotope(neon(o.detail.fg, 0.5)) };
      if (o.token) o.token = strictToned(o.token, t, true);
      if (o.foamCol) o.foamCol = strictToned(o.foamCol, t, false);
      if (o.plotCol) o.plotCol = strictToned(o.plotCol, t, false);
      if (o.accent) {
        o.fg = toStrictIsotope(neon(o.fg, 0.5));
        continue;
      }
      o.fg = strictToned(o.fg, t, false);
      if (o.glow) o.glow = strictToned(o.glow, t, false);
      if (o.rim) o.rim = strictToned(o.rim, t, false);
    }
  }
}

/** Pull a glyph colour toward the nearest pure Isotope hue (greys are left alone). */
export function neon(hex: string, k = 0.5): string {
  const [h, sat, v] = hsv(hexToRgb(hex));
  if (sat < 0.25 || v < 0.06) return hex;
  let best = NEON_HUES[0];
  let bd = 999;
  for (const n of NEON_HUES) {
    const d = Math.min(Math.abs(n.h - h), 360 - Math.abs(n.h - h));
    if (d < bd) { bd = d; best = n; }
  }
  const pure = hexToRgb(best.hex);
  const pv = Math.max(pure[0], pure[1], pure[2]) / 255;
  const scale = Math.min(1, v * 1.25 + 0.04) / pv;
  return mix(hex, rgbToHex([pure[0] * scale, pure[1] * scale, pure[2] * scale]), k + 0.15);
}

const pal = (code: string, fallback = '#ffffff') => (PALETTE[code] ? `#${PALETTE[code]}` : fallback);

/** Stable per-cell noise in [0, 1). Seeded by world coordinates so textures don't shimmer when the camera scrolls. */
export function hash(x: number, y: number, s = 0): number {
  const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return v - Math.floor(v);
}
const pick = <T,>(arr: readonly T[], h: number): T => arr[Math.floor(h * arr.length) % arr.length];

// ---------------------------------------------------------------- themes (Strict 16-Color Base16 Isotope Dark)

type Theme = {
  grassBg: string;
  grassBg2: string;
  grassDetail: string;
  tuft: string;
  contourFg: string;
  trees: string[];
  evergreenTrees: string[];
  treeBg: string;
  soilBg: string;
  soilDot: string;
  weed: string;
  pathBg: string;
  pathBg2: string;
  pathFg: string;
  sandBg: string;
  sandBg2: string;
  sandFg: string;
  cliffFg: string;
  cliffBg: string;
  bridgeFg: string;
  bridgeBg: string;
  waterBg: string;
  waterBg2: string;
  waterFg: string;
  leaves?: string[];
  snow?: boolean;
  blossom?: string[];
  fruit?: string;
  wildflowers?: string[];
};

export const THEMES: Theme[] = [
  {
    // Spring — obsidian meadow (00), emerald sprouts & clover (0B), sakura rose (0A), royal-indigo/sapphire water (0F/0D/0C)
    grassBg: '#000000', grassBg2: '#000000', grassDetail: '#33ff00', tuft: '#33ff00', contourFg: '#404040',
    trees: ['#33ff00', '#33ff00', '#00ffff'], evergreenTrees: ['#33ff00', '#00ffff', '#33ff00'], treeBg: '#000000',
    soilBg: '#000000', soilDot: '#606060', weed: '#33ff00',
    pathBg: '#000000', pathBg2: '#000000', pathFg: '#c0c0c0',
    sandBg: '#000000', sandBg2: '#000000', sandFg: '#ff9900',
    cliffFg: '#c0c0c0', cliffBg: '#000000',
    bridgeFg: '#ff9900', bridgeBg: '#000000',
    waterBg: '#000000', waterBg2: '#3300ff', waterFg: '#0066ff',
    blossom: ['#ff0099', '#ffffff', '#ff0099'], wildflowers: ['#ff0099', '#ff9900', '#ffffff', '#cc00ff'],
  },
  {
    // Summer — obsidian sun-lit meadow (00), lush emerald & sea-cyan accents (0B/0C), amber flagstones & sand (09), scarlet fruit (08)
    grassBg: '#000000', grassBg2: '#000000', grassDetail: '#00ffff', tuft: '#33ff00', contourFg: '#3300ff',
    trees: ['#33ff00', '#33ff00', '#33ff00'], evergreenTrees: ['#00ffff', '#33ff00', '#00ffff'], treeBg: '#000000',
    soilBg: '#000000', soilDot: '#808080', weed: '#33ff00',
    pathBg: '#000000', pathBg2: '#000000', pathFg: '#ff9900',
    sandBg: '#000000', sandBg2: '#000000', sandFg: '#ff9900',
    cliffFg: '#ff9900', cliffBg: '#000000',
    bridgeFg: '#ff9900', bridgeBg: '#000000',
    waterBg: '#000000', waterBg2: '#3300ff', waterFg: '#00ffff',
    fruit: '#ff0000', wildflowers: ['#00ffff', '#ff0000', '#ff9900', '#ffffff'],
  },
  {
    // Fall — obsidian harvest meadow (00), blazing amber/crimson/rose/amethyst maples (09/08/0A/0E), deep indigo water (0F)
    grassBg: '#000000', grassBg2: '#000000', grassDetail: '#ff9900', tuft: '#ff9900', contourFg: '#606060',
    trees: ['#ff9900', '#ff0000', '#ff0099', '#cc00ff'], evergreenTrees: ['#33ff00', '#33ff00', '#00ffff'], treeBg: '#000000',
    soilBg: '#000000', soilDot: '#606060', weed: '#ff9900',
    pathBg: '#000000', pathBg2: '#000000', pathFg: '#ff0099',
    sandBg: '#000000', sandBg2: '#000000', sandFg: '#ff9900',
    cliffFg: '#ff0099', cliffBg: '#000000',
    bridgeFg: '#ff9900', bridgeBg: '#000000',
    waterBg: '#000000', waterBg2: '#3300ff', waterFg: '#cc00ff',
    leaves: ['#ff9900', '#ff0000', '#ff0099', '#cc00ff'], wildflowers: ['#cc00ff', '#ff9900', '#ff0000'],
  },
  {
    // Winter — frosted dark-slate snowpack (01) with pure white & cyan snowdrifts (07/0C), bare silver timber (04/07), icy indigo water
    grassBg: '#404040', grassBg2: '#404040', grassDetail: '#ffffff', tuft: '#00ffff', contourFg: '#c0c0c0',
    trees: ['#c0c0c0', '#ffffff', '#808080'], evergreenTrees: ['#00ffff', '#0066ff', '#00ffff'], treeBg: '#000000',
    soilBg: '#000000', soilDot: '#c0c0c0', weed: '#00ffff',
    pathBg: '#404040', pathBg2: '#404040', pathFg: '#ffffff',
    sandBg: '#404040', sandBg2: '#404040', sandFg: '#e0e0e0',
    cliffFg: '#ffffff', cliffBg: '#000000',
    bridgeFg: '#00ffff', bridgeBg: '#000000',
    waterBg: '#000000', waterBg2: '#3300ff', waterFg: '#ffffff',
    snow: true,
  },
];

/**
 * Seasonal palette theme, blending smoothly toward the next season during the final
 * three days of a season (days 28..30). Days 1..27 (and undefined day) return the exact
 * season theme.
 */
export function themeFor(season: number, day?: number): Theme {
  const s = ((season % 4) + 4) % 4;
  const cur = THEMES[s];
  if (!day || day < 28) return cur;
  const next = THEMES[(s + 1) % 4];
  const k = Math.min(0.6, Math.max(0, ((day - 27) / 4) * 0.72));
  const nextWild = next.wildflowers ?? [next.tuft];
  return {
    ...cur,
    grassBg: mix(cur.grassBg, next.grassBg, k),
    grassBg2: mix(cur.grassBg2, next.grassBg2, k),
    grassDetail: mix(cur.grassDetail, next.grassDetail, k),
    tuft: mix(cur.tuft, next.tuft, k),
    contourFg: mix(cur.contourFg, next.contourFg, k),
    trees: cur.trees.map((c, i) => mix(c, next.trees[i % next.trees.length], k)),
    evergreenTrees: cur.evergreenTrees.map((c, i) => mix(c, next.evergreenTrees[i % next.evergreenTrees.length], k)),
    treeBg: mix(cur.treeBg, next.treeBg, k),
    soilBg: mix(cur.soilBg, next.soilBg, k),
    soilDot: mix(cur.soilDot, next.soilDot, k),
    weed: mix(cur.weed, next.weed, k),
    pathBg: mix(cur.pathBg, next.pathBg, k),
    pathBg2: mix(cur.pathBg2, next.pathBg2, k),
    pathFg: mix(cur.pathFg, next.pathFg, k),
    sandBg: mix(cur.sandBg, next.sandBg, k),
    sandBg2: mix(cur.sandBg2, next.sandBg2, k),
    sandFg: mix(cur.sandFg, next.sandFg, k),
    cliffFg: mix(cur.cliffFg, next.cliffFg, k),
    cliffBg: mix(cur.cliffBg, next.cliffBg, k),
    bridgeFg: mix(cur.bridgeFg, next.bridgeFg, k),
    bridgeBg: mix(cur.bridgeBg, next.bridgeBg, k),
    waterBg: mix(cur.waterBg, next.waterBg, k),
    waterBg2: mix(cur.waterBg2, next.waterBg2, k),
    waterFg: mix(cur.waterFg, next.waterFg, k),
    wildflowers: cur.wildflowers?.map((c, i) => mix(c, nextWild[i % nextWild.length], k)),
  };
}

// ---------------------------------------------------------------- lighting

export type Sky = {
  /** Ambient brightness multiplier 0..1. */
  amb: number;
  /** Colour the darkness leans toward, and how strongly. */
  tint: string;
  tintAmt: number;
  /** Whether lanterns / windows / fireflies should show. */
  lanterns: boolean;
  windowsLit: boolean;
};

type SkyKey = { h: number; amb: number; tint: string; tintAmt: number };
const SKY_KEYS: SkyKey[] = [
  { h: 0, amb: 0.3, tint: '#16204a', tintAmt: 0.5 },
  { h: 4, amb: 0.3, tint: '#16204a', tintAmt: 0.5 },
  { h: 5, amb: 0.62, tint: '#5a2a5a', tintAmt: 0.3 },
  { h: 6, amb: 1, tint: '#000000', tintAmt: 0 },
  { h: 16.5, amb: 1, tint: '#000000', tintAmt: 0 },
  { h: 18, amb: 0.78, tint: '#ff7a30', tintAmt: 0.22 },
  { h: 19.5, amb: 0.3, tint: '#16204a', tintAmt: 0.5 },
  { h: 24, amb: 0.3, tint: '#16204a', tintAmt: 0.5 },
];

/** Ambient light for a scene, from the in-game clock, location and weather. */
export function skyFor(ctx: Pick<RenderCtx, 'minutes' | 'indoor' | 'mapName' | 'weather'>): Sky {
  // the mine counts as indoors in the engine, but it's dark down there
  if (ctx.mapName === 'mine') return { amb: 0.24, tint: '#1a1208', tintAmt: 0.35, lanterns: true, windowsLit: false };
  if (ctx.indoor) return { amb: 1, tint: '#000000', tintAmt: 0, lanterns: false, windowsLit: false };
  const h = (((ctx.minutes / 60) % 24) + 24) % 24;
  let i = 0;
  while (i < SKY_KEYS.length - 2 && SKY_KEYS[i + 1].h <= h) i++;
  const a = SKY_KEYS[i];
  const b = SKY_KEYS[i + 1];
  const t = b.h === a.h ? 0 : (h - a.h) / (b.h - a.h);
  let amb = a.amb + (b.amb - a.amb) * t;
  let tintAmt = a.tintAmt + (b.tintAmt - a.tintAmt) * t;
  let tint = a.tintAmt === 0 ? b.tint : b.tintAmt === 0 ? a.tint : mix(a.tint, b.tint, t);
  const w = ctx.weather;
  if (w === 'Rain' || w === 'Snow') {
    amb *= 0.86;
    tint = tintAmt > 0.05 ? mix(tint, '#506070', 0.4) : '#506070';
    tintAmt = Math.max(tintAmt, 0.16);
  } else if (w === 'Typhoon' || w === 'Blizzard') {
    amb *= 0.7;
    tint = tintAmt > 0.05 ? mix(tint, '#404c5c', 0.5) : '#404c5c';
    tintAmt = Math.max(tintAmt, 0.28);
  }
  return { amb, tint, tintAmt, lanterns: amb < 0.8, windowsLit: amb < 0.72 };
}

type Light = { x: number; y: number; r: number; col: RGB; k: number };

const LIGHT_BLOCKERS = new Set(['wall', 'mwall', 'iwall', 'cliff', 'roof']);

/**
 * Raycast visibility factor (0..1) from a point light at `(x0, y0)` to `(x1, y1)`.
 * Opaque walls, cliffs and roofs block light behind them while still receiving light on their
 * exposed front face (`(x1, y1)` itself is not treated as self-occluding). Three parallel sub-rays
 * produce a subtle penumbra around corners and doorways.
 */
export function lightReach(tags: (CellTag | null)[][], x0: number, y0: number, x1: number, y1: number): number {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(Math.abs(dx), Math.abs(dy));
  if (steps <= 1) return 1;
  const sourceOnWall = LIGHT_BLOCKERS.has(tags[y0]?.[x0]?.t ?? '');
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  let clear = 0;
  for (const off of [0, -0.26, 0.26]) {
    let blocked = false;
    for (let s = 1; s < steps; s++) {
      const u = s / steps;
      const rx = Math.round(x0 + dx * u + nx * off);
      const ry = Math.round(y0 + dy * u + ny * off);
      if ((rx === x0 && ry === y0) || (rx === x1 && ry === y1)) continue;
      if (sourceOnWall && Math.abs(rx - x0) <= 1 && Math.abs(ry - y0) <= 1) continue;
      const bt = tags[ry]?.[rx]?.t;
      if (bt && LIGHT_BLOCKERS.has(bt)) {
        blocked = true;
        break;
      }
    }
    if (!blocked) clear++;
  }
  return clear / 3;
}

// ---------------------------------------------------------------- tile styling

const WALKABLE_OPEN = new Set(['grass', 'field', 'path', 'sand', 'flower', 'bridge']);
const WATERY = new Set(['water', 'fountain', 'spring', 'pond']);
/** Maps whose water is open sea: surf rolls in and nothing grows on it. */
const SEA_MAPS = new Set(['beach', 'point']);
/** The lighthouse beam: seconds per turn, cone half-width (as a slope) and reach in rows. */
const BEAM_PERIOD = 10;
const BEAM_SPREAD = 0.16;
const BEAM_R = 24;
/** Water colour by distance to the shore: lighter shallows (> 0), darker deeps (< 0). */
const WATER_DEPTH = [0, 0.18, 0.02, -0.3, -0.55];
/**
 * Late at night households go to bed one by one: whether a window is still lit. Every
 * window is lit until 10 PM; by about 1 AM only one in eight is.
 */
export function windowLit(minutes: number, wx: number, wy: number): boolean {
  const h = (((minutes / 60) % 24) + 24) % 24;
  const late = h >= 22 ? h - 22 : h < 6 ? h + 2 : 0;
  return hash(wx, wy, 230) < Math.max(0.12, 1 - late * 0.3);
}

const FLOOR_INDOOR = new Set(['floor', 'mfloor', 'exit', 'up', 'down']);

type Frame = {
  buf: Cell[][];
  tags: (CellTag | null)[][];
  theme: Theme;
  t: number;
  indoor: boolean;
  weather: string;
  /** Ambient light (1 = full day). */
  amb: number;
  /** Minutes since midnight. */
  minutes: number;
  /** 0 = dry, 1 = fresh rain; used for lingering puddles. */
  wetness: number;
  /** The open sea, where nothing grows on the water. */
  sea: boolean;
  /** Which map is drawn (regions dress some tiles their own way). */
  map: string;
  /** Current season (0=Spring, 1=Summer, 2=Fall, 3=Winter). */
  season: number;
  mineFloor?: number;
  mineType?: 'spring' | 'lake';
  townRank?: string;
  moonPhase?: string;
  /** Soft-light look (default palette): saturated fills become washes and water deepens smoothly. */
  soft?: boolean;
};

const roofShades = (fgCode: string) => {
  const base = toStrictIsotope(pal(fgCode, '#ff0000'));
  return { lit: base, mid: base, dark: '#000000' };
};

function grassBg(F: Frame, _wx: number, _wy: number) {
  return F.theme.grassBg;
}

/** Background a cell's ground would have, used under entities, roof edges and generic objects. */
function groundBg(F: Frame, tag: CellTag): string {
  switch (tag.t) {
    case 'field':
      return F.theme.soilBg;
    case 'path':
      return F.theme.pathBg;
    case 'sand':
      return F.theme.sandBg;
    case 'floor':
    case 'mfloor':
      return '#000000';
    default:
      if (WATERY.has(tag.t)) return F.theme.waterBg;
      return F.indoor ? '#000000' : F.theme.grassBg;
  }
}

/** Smooth 2D value noise in [0, 1). */
export function valueNoise(x: number, y: number, s = 0): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0, s);
  const b = hash(x0 + 1, y0, s);
  const c = hash(x0, y0 + 1, s);
  const d = hash(x0 + 1, y0 + 1, s);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

const SHADOW_CASTERS = new Set(['wall', 'door', 'roof', 'tree', 'cliff', 'bookcase', 'shelf', 'counter', 'mwall', 'iwall']);
const SHADOW_RECEIVERS = new Set(['grass', 'field', 'path', 'sand', 'flower', 'floor', 'mfloor', 'bridge']);

/** A mine wall facing open floor gets a torch every so often. */
function isTorch(F: Frame, x: number, y: number, tag: CellTag): boolean {
  if (hash(tag.wx ?? x, tag.wy ?? y, 68) > 0.07) return false;
  const below = F.tags[y + 1]?.[x];
  return !!below && below.t === 'mfloor';
}

/** Fixtures worth noticing: they keep their colour in the monochrome look. */
const INTEREST = new Set([
  'bin', 'sign', 'doghouse', 'stable', 'mill', 'maker', 'incub', 'phone', 'vase', 'cave', 'bath', 'stall',
  'mantel', 'bench', 'plotsign', 'pocket_seam', 'pocket_geode', 'pocket_moss',
  'pantry', 'stamp_bench', 'perch', 'shade_tree', 'pet_bowl', 'scarf',
  'clock', 'mirror', 'fridge', 'cabinet', 'record_player', 'lamp',
]);

const isRainy = (F: Frame) => !F.indoor && (F.weather === 'Rain' || F.weather === 'Typhoon');
const isWet = (F: Frame) => isRainy(F) || (!F.indoor && F.wetness > 0.06);

function puddle(F: Frame, wx: number, wy: number, _ground: string, strength = 1): OutCell {
  const ripple = hash(wx * 2, wy, 71 + (Math.floor(F.t * 2) % 50)) < 0.3 * Math.min(1, strength);
  return { ch: ripple ? '◦' : ' ', fg: '#00ffff', bg: '#3300ff', bold: false };
}

/**
 * Skyline Ridge's cliff bands as rock faces lit from above: a bright brow along the top,
 * bedded strata across a face that darkens downward, and a base that dithers into shadow.
 * In winter snow caps the brow and lies on some of the ledges.
 */
function rockFace(F: Frame, x: number, y: number, wx: number, wy: number): OutCell {
  const cliff = (dy: number) => F.tags[y + dy]?.[x]?.t === 'cliff';
  let up = 0;
  while (up < 6 && cliff(-up - 1)) up++;
  let down = 0;
  while (down < 6 && cliff(down + 1)) down++;
  const snow = !!F.theme.snow;
  const depth = up + down ? up / (up + down) : 1; // 0 at the brow, 1 at the base
  const face = depth < 0.45 ? '#404040' : '#000000';
  if (!up) {
    const cap = snow && hash(wx * 2, wy, 160) < 0.85;
    const weathered = valueNoise(wx / 4, wy, 164) * 0.45;
    const rock = weathered > 0.24 ? '#808080' : '#c0c0c0';
    if (cap) return { ch: '▔', fg: '#ffffff', bg: '#404040', bold: false };
    return { ch: '▀', fg: rock, bg: down ? '#404040' : '#000000', bold: false };
  }
  const bed = valueNoise(wx / 6, wy, 161);
  let ch = bed < 0.36 ? '─' : bed < 0.7 ? '═' : '≡';
  let fg = depth < 0.5 ? '#808080' : '#606060';
  if (!down) {
    const bn = blueNoise(wx, wy);
    if (bn < 0.14) ch = '░';
    else if (bn < 0.27) ch = '▒';
  }
  if (hash(wx, wy, 162) < 0.06) {
    ch = '│';
    fg = '#404040';
  } else if (snow && hash(wx * 2, wy, 163) < 0.3) fg = '#ffffff';
  return { ch, fg, bg: face, bold: false };
}

/**
 * The current at a Willow Bend river cell. The river runs south; `lane` is the offset from
 * mid-channel, `u` the same as a share of the half-width (-1..1), `dc` how many columns the
 * channel shifts per row downstream, and `speed` rows per second: quickest mid-channel and
 * where the channel narrows, slowest along the banks.
 */
function riverFlow(F: Frame, x: number, y: number) {
  const span = (yy: number, xx: number): [number, number] | null => {
    const row = F.tags[yy];
    if (!row) return null;
    for (const d of [0, -1, 1, -2, 2, -3, 3]) {
      if (row[xx + d]?.t !== 'water') continue;
      let a = xx + d;
      let b = a;
      while (row[a - 1]?.t === 'water' && b - a < 16) a--;
      while (row[b + 1]?.t === 'water' && b - a < 16) b++;
      return [a, b];
    }
    return null;
  };
  const [a, b] = span(y, x) ?? [x, x];
  const c = (a + b) / 2;
  const w = b - a + 1;
  const up = span(y - 1, Math.round(c));
  const dn = span(y + 1, Math.round(c));
  const cu = up ? (up[0] + up[1]) / 2 : c;
  const cd = dn ? (dn[0] + dn[1]) / 2 : c;
  const dc = up && dn ? (cd - cu) / 2 : cd - cu;
  const u = w > 1 ? (x - c) / (w / 2) : 0;
  const speed = 2 * (1 - 0.8 * u * u) * Math.max(0.7, Math.min(1.4, 5 / w));
  return { lane: x - c, u, dc, speed };
}

/** Style one tagged map cell (terrain, objects, crops, structures). */
export function styleTile(F: Frame, x: number, y: number, tag: CellTag, cell: Cell): OutCell {
  const th = F.theme;
  const wx = tag.wx ?? x;
  const wy = tag.wy ?? y;
  const g = cell[0];
  const fg = cell[1];
  const bold = cell[3];
  const hs = hash(wx, wy);
  const k = tag.k || '';

  // ---- objects on the field
  if (k.startsWith('obj:')) {
    const soil = groundBg(F, tag);
    switch (k) {
      case 'obj:weed':
        return { ch: 'ψ', fg: toStrictIsotope(th.weed), bg: soil, bold: true };
      case 'obj:stone':
        return { ch: '●', fg: '#e0e0e0', bg: soil, bold: true };
      case 'obj:rock':
        return { ch: '◆', fg: '#c0c0c0', bg: '#404040', bold: true };
      case 'obj:boulder':
        return { ch: '●', fg: '#e0e0e0', bg: '#404040', bold: true, detail: { ch: '·', fg: '#ffffff' } };
      case 'obj:stump':
        return { ch: FARM_SYMBOLS.stump, fg: '#ff9900', bg: '#404040', bold: true };
      case 'obj:branch':
        return { ch: '╱', fg: '#ff9900', bg: soil, bold: true, detail: { ch: '·', fg: '#c0c0c0' } };
      case 'obj:dig': {
        const wriggle = F.t > 0 && Math.floor(F.t * 2 + hs * 8) % 5 === 0;
        return { ch: wriggle ? '∫' : '§', fg: '#ff9900', bg: '#404040', bold: true, accent: true };
      }
      case 'obj:starrock':
        return { ch: '✦', fg: '#ffffff', bg: soil, bold: true, glow: '#ff9900', glowR: 4, accent: true };
      case 'obj:bottle': {
        const glint = F.t > 0 && Math.floor(F.t * 1.5 + hs * 6) % 6 === 0;
        return { ch: glint ? '✦' : '◊', fg: '#00ffff', bg: soil, bold: true, glow: '#00ffff', glowR: 3, accent: true };
      }
    }
  }
  if (k === 'forage') {
    const col = toStrictIsotope(pal(fg));
    return { ch: g, fg: col, bg: groundBg(F, tag), bold: true, glow: col, glowR: 3, accent: true };
  }
  // ---- tilled soil and crops
  if (k.startsWith('soil') || k.startsWith('crop:')) {
    const wet = k.endsWith(':wet');
    const bg = wet ? '#3300ff' : '#000000';
    if (k.startsWith('soil')) {
      if (wet && hash(wx * 2, wy, 64) < 0.12) return { ch: '·', fg: '#ffffff', bg, bold: true };
      return { ch: wy % 2 ? '≡' : '═', fg: wet ? '#00ffff' : '#ff9900', bg, bold: false };
    }
    const fam = cropFamily(tag.cropName);
    const drop = wet ? { ch: '·', fg: '#00ffff' } : undefined;
    if (k.startsWith('crop:seed')) {
      if (fam === 'trellis') return { ch: '┼', fg: '#ff9900', bg, bold: false, plain: true, detail: drop };
      if (fam === 'grass') return { ch: '∴', fg: '#33ff00', bg, bold: false, detail: drop };
      return { ch: '∴', fg: '#ff9900', bg, bold: false, detail: drop };
    }
    if (k.startsWith('crop:sprout')) {
      if (fam === 'trellis') return { ch: '╽', fg: '#33ff00', bg, bold: true, plain: true, detail: drop };
      if (fam === 'stalk') return { ch: '╿', fg: '#33ff00', bg, bold: true, plain: true, detail: drop };
      if (fam === 'leafy') return { ch: 'ʷ', fg: '#33ff00', bg, bold: true, detail: drop };
      if (fam === 'flower') return { ch: ',', fg: '#33ff00', bg, bold: true, detail: drop ?? { ch: '·', fg: '#ff0099' } };
      if (fam === 'grass') return { ch: '`', fg: '#33ff00', bg, bold: false };
      return { ch: FARM_SYMBOLS.sprout, fg: '#33ff00', bg, bold: true, detail: drop };
    }
    if (k.startsWith('crop:young')) {
      if (fam === 'trellis') return { ch: '┼', fg: '#33ff00', bg, bold: true, plain: true, detail: drop ?? { ch: '·', fg: '#ff9900' } };
      if (fam === 'stalk') return { ch: '║', fg: '#33ff00', bg, bold: true, plain: true, detail: drop ?? { ch: '`', fg: '#00ffff' } };
      if (fam === 'leafy') return { ch: '❀', fg: '#33ff00', bg, bold: true, plain: true, detail: drop };
      if (fam === 'flower') return { ch: '╿', fg: '#33ff00', bg, bold: true, plain: true, detail: drop ?? { ch: '∘', fg: toStrictIsotope(pal(fg, '#ff0099')) } };
      if (fam === 'grass') return { ch: 'ʷ', fg: '#33ff00', bg, bold: false };
      return { ch: '"', fg: '#33ff00', bg, bold: true, detail: drop };
    }
    const col = toStrictIsotope(pal(fg));
    if (tag.cropName) {
      const ripeGlyph = ripeCropGlyph(tag.cropName, fam, g);
      return { ch: ripeGlyph.ch, fg: col, bg, bold: true, glow: col, glowR: 6, accent: true, plain: true, detail: ripeGlyph.detail };
    }
    return { ch: g, fg: col, bg, bold: true, glow: col, glowR: 6, accent: true };
  }

  switch (tag.t) {
    case 'void':
      return { ch: ' ', fg: '#000000', bg: '#000000', bold: false };
    case 'grass': {
      const gb = grassBg(F, wx, wy);
      const above = F.tags[y - 1]?.[x];
      if (above && above.t === 'tree' && hash(wx, wy, 72) < 0.6) {
        return { ch: '╿', fg: th.snow ? '#c0c0c0' : '#ff9900', bg: gb, bold: false };
      }
      if (th.snow) {
        if (hs < 0.045) return { ch: '▁', fg: '#ffffff', bg: gb, bold: false };
        if (hs < 0.085) return { ch: hs < 0.065 ? '❆' : '❄', fg: hs < 0.065 ? '#ffffff' : th.tuft, bg: gb, bold: false };
        if (hs < 0.22) return { ch: hs < 0.14 ? '∙' : '·', fg: th.grassDetail, bg: gb, bold: false };
        return { ch: ' ', fg: th.grassDetail, bg: gb, bold: false };
      }
      if (g === ',' || g === '"') {
        const sway = Math.floor(F.t * 0.8 + hash(wx, wy, 66) * 4) % 4 === 0;
        if (F.season === 2) {
          return { ch: g === '"' ? (sway ? 'ʸ' : ',') : (sway ? ',' : 'ʸ'), fg: th.tuft, bg: gb, bold: false };
        }
        return { ch: g === '"' ? (sway ? '"' : 'ʷ') : sway ? '`' : ',', fg: th.tuft, bg: gb, bold: false };
      }
      const nearTree = th.leaves && [[-1, 0], [1, 0], [0, 1], [0, -1], [-1, 1], [1, 1]].some(([dx, dy]) => F.tags[y + dy]?.[x + dx]?.t === 'tree');
      if (nearTree && hs < 0.34) return { ch: pick(['•', '❦', ','], hash(wx, wy, 9)), fg: pick(th.leaves!, hash(wx, wy, 4)), bg: gb, bold: false, accent: true };
      if (th.leaves && hs < 0.11) return { ch: pick(['❦', '❧', '•', ','], hash(wx, wy, 9)), fg: pick(th.leaves, hash(wx, wy, 4)), bg: gb, bold: false };
      if (F.season === 2 && hs > 0.89 && hs <= 0.945) return { ch: 'ʸ', fg: th.tuft, bg: gb, bold: false };
      if (F.season === 0) {
        if (hs > 0.91 && hs <= 0.955) return { ch: '☘', fg: th.tuft, bg: gb, bold: false };
        if (th.wildflowers && hs > 0.968) return { ch: hs > 0.984 ? '❀' : '✿', fg: pick(th.wildflowers, hash(wx, wy, 31)), bg: gb, bold: true };
      } else if (F.season === 1) {
        if (hs > 0.89 && hs <= 0.965) return { ch: hs > 0.945 ? '☘' : 'ʷ', fg: th.tuft, bg: gb, bold: false };
        if (th.wildflowers && hs > 0.972) return { ch: '✿', fg: pick(th.wildflowers, hash(wx, wy, 31)), bg: gb, bold: true };
      } else if (th.wildflowers && hs > 0.975) {
        return { ch: '❀', fg: pick(th.wildflowers, hash(wx, wy, 31)), bg: gb, bold: true };
      }
      const dewy = !th.snow && !F.indoor && F.weather === 'Sunny' && F.minutes >= 360 && F.minutes < 480;
      if (dewy && hs < 0.03 && hash(wx * 2, wy, 140 + (Math.floor(F.t * 2) % 20)) > 0.45) {
        return { ch: '✧', fg: '#ffffff', bg: gb, bold: true };
      }
      if (hs < 0.06) return { ch: '·', fg: '#404040', bg: gb, bold: false };
      if (hs > 0.72 && hs < 0.8) return { ch: '˙', fg: '#404040', bg: gb, bold: false };
      if (hs < 0.09) return { ch: '`', fg: '#404040', bg: gb, bold: false };
      return { ch: ' ', fg: '#404040', bg: gb, bold: false };
    }
    case 'flower': {
      const gb = grassBg(F, wx, wy);
      if (th.snow) return { ch: hs < 0.45 ? '❄' : '·', fg: hs < 0.45 ? th.tuft : th.grassDetail, bg: gb, bold: false };
      if (g === '.') return { ch: '·', fg: th.grassDetail, bg: gb, bold: false };
      if (F.season === 2) return { ch: pick(['❀', '❦'], hash(wx, wy, 2)), fg: pick(th.wildflowers ?? ['#cc00ff', '#ff9900'], hash(wx, wy, 3)), bg: gb, bold: true, accent: true };
      return { ch: pick(['✿', '❀'], hash(wx, wy, 2)), fg: toStrictIsotope(pal(fg)), bg: gb, bold: true, accent: true };
    }
    case 'tree': {
      const hive = F.map === 'farm' && wx === HIVE_SPOT[0] && wy === HIVE_SPOT[1];
      const deciduous = hive || hs >= (F.map === 'ridge' ? 0.82 : 0.54);
      const crownVar = hash(wx * 3, wy, 43);
      let ch: string;
      if (deciduous) {
        if (th.snow) ch = FARM_SYMBOLS.bareTree;
        else if (F.season === 1 && crownVar < 0.38) ch = '♣';
        else if (F.season === 2) ch = crownVar < 0.36 ? '❦' : crownVar < 0.56 ? FARM_SYMBOLS.bareTree : FARM_SYMBOLS.broadleaf;
        else ch = FARM_SYMBOLS.broadleaf;
      } else {
        ch = hs < 0.29 ? FARM_SYMBOLS.fir : FARM_SYMBOLS.pine;
      }
      const bg = th.treeBg;
      let fgc = pick(deciduous ? th.trees : th.evergreenTrees, hash(wx * 2, wy, 1));
      const up = F.tags[y - 1]?.[x];
      const dn = F.tags[y + 1]?.[x];
      if (!up || up.t !== 'tree') {
        fgc = th.snow ? '#ffffff' : F.season === 2 && deciduous ? '#ff9900' : '#00ffff';
      } else if (!dn || dn.t !== 'tree') {
        // the underside falls into shade: a grey (not a second, bluer hue) so the crown stays one colour
        fgc = th.snow ? '#808080' : F.season === 2 && deciduous ? '#ff0000' : F.soft ? '#606060' : '#0066ff';
      }
      const acc = hash(wx * 2, wy, 41);
      if (deciduous) {
        if (th.blossom && acc < 0.24) return { ch, fg: fgc, bg, bold: true, detail: { ch: '✿', fg: pick(th.blossom, hash(wx, wy, 42)) } };
        if (th.fruit && acc < 0.16) return { ch, fg: fgc, bg, bold: true, detail: { ch: '●', fg: th.fruit } };
        if (th.leaves && acc < 0.24) return { ch, fg: fgc, bg, bold: true, accent: true, detail: { ch: '❧', fg: pick(th.leaves, hash(wx, wy, 42)) } };
        if (th.leaves && acc < 0.42) return { ch, fg: fgc, bg, bold: true, accent: true };
      }
      if (th.snow && acc < 0.34) fgc = '#ffffff';
      return { ch, fg: fgc, bg, bold: true };
    }
    case 'field': {
      const soil = groundBg(F, tag);
      if (isWet(F) && hash(wx, wy, 70) < 0.06 * Math.max(0.25, F.wetness)) return puddle(F, wx, wy, soil, F.wetness || 1);
      if (th.snow) return { ch: hs < 0.05 ? '❄' : hs < 0.35 ? '·' : ' ', fg: hs < 0.05 ? th.tuft : th.soilDot, bg: soil, bold: false };
      if (F.season === 2 && th.leaves && hs < 0.07) return { ch: hs < 0.035 ? '❦' : ',', fg: pick(th.leaves, hash(wx, wy, 4)), bg: soil, bold: false };
      return { ch: hs < 0.45 ? '·' : ' ', fg: th.soilDot, bg: soil, bold: false };
    }
    case 'path': {
      const pb = groundBg(F, tag);
      if (th.snow) {
        if (hs < 0.14) return { ch: '▁', fg: '#ffffff', bg: pb, bold: false };
        if (hs < 0.2) return { ch: '❆', fg: th.tuft, bg: pb, bold: false };
      }
      if (isWet(F) && hash(wx, wy, 70) < 0.16 * Math.max(0.3, F.wetness)) return puddle(F, wx, wy, pb, F.wetness || 1);
      if (F.season === 0 && th.blossom && hs < 0.025) return { ch: '✿', fg: pick(th.blossom, hash(wx, wy, 42)), bg: pb, bold: false };
      if (F.season === 2 && th.leaves && hs < 0.085) return { ch: hs < 0.045 ? '❦' : ',', fg: pick(th.leaves, hash(wx, wy, 4)), bg: pb, bold: false };
      return { ch: hs < 0.25 ? '▪' : hs < 0.55 ? '·' : ' ', fg: th.pathFg, bg: pb, bold: false };
    }
    case 'sand':
      if (th.snow && hs < 0.12) return { ch: '▁', fg: '#ffffff', bg: groundBg(F, tag), bold: false };
      return { ch: hs < 0.4 ? '·' : hs < 0.5 ? '∙' : ' ', fg: th.sandFg, bg: groundBg(F, tag), bold: false };
    case 'bridge':
      return { ch: '═', fg: th.snow && hs < 0.25 ? '#ffffff' : th.bridgeFg, bg: th.bridgeBg, bold: false };
    case 'ice':
      return { ch: hs < 0.3 ? '╱' : ' ', fg: '#ffffff', bg: '#00ffff', bold: false };
    case 'cliff': {
      if (F.map === 'ridge') return rockFace(F, x, y, wx, wy);
      const above = F.tags[y - 1]?.[x];
      const exposed = !above || above.t !== 'cliff';
      return { ch: exposed ? '▔' : hs < 0.25 ? '▴' : '▲', fg: th.cliffFg, bg: th.cliffBg, bold: false };
    }
    case 'cave':
      return { ch: '●', fg: '#000000', bg: '#404040', bold: false };
    case 'roof': {
      const rc = roofShades(tag.dfg || fg);
      const dch = tag.dch || '^';
      const outside = F.indoor ? '#000000' : grassBg(F, wx, wy);
      if (dch === '/' || dch === '\\') {
        return { ch: dch === '/' ? '◢' : '◣', fg: rc.mid, bg: outside, bold: false };
      }
      const above = y > 0 ? F.tags[y - 1][x] : null;
      if (!(above && above.t === 'roof')) {
        return { ch: '▄', fg: rc.mid, bg: outside, bold: false };
      }
      const snowCap = th.snow && hash(wx * 2, wy, 12) < 0.62;
      const roofDetail = !th.snow && F.season === 0 && th.blossom && hash(wx * 2, wy, 13) < 0.05
        ? { ch: '✿', fg: pick(th.blossom, hash(wx, wy, 42)) }
        : !th.snow && F.season === 2 && th.leaves && hash(wx * 2, wy, 13) < 0.06
          ? { ch: '❦', fg: pick(th.leaves, hash(wx, wy, 4)) }
          : undefined;
      return { ch: wy % 2 ? '▒' : '░', fg: snowCap ? '#ffffff' : rc.lit, bg: '#000000', bold: false, detail: roofDetail };
    }
    case 'wall': {
      if (tag.k === 'deco' && tag.dch === '=') {
        return { ch: '▦', fg: '#00ffff', bg: '#000000', bold: true, glow: '#00ffff', glowR: 5, accent: true };
      }
      if (tag.k === 'deco' && tag.dch !== undefined) {
        return { ch: tag.dch, fg: '#ffffff', bg: '#3300ff', bold: true, plain: true };
      }
      const below = y + 1 < F.tags.length ? F.tags[y + 1][x] : null;
      const base = !below || (below.t !== 'wall' && below.t !== 'door');
      const walled = (n: CellTag | null | undefined) => !!n && (n.t === 'wall' || n.t === 'door');
      const above = y > 0 ? F.tags[y - 1][x] : null;
      let o: OutCell = base
        ? { ch: '▀', fg: '#808080', bg: '#404040', bold: false }
        : { ch: '─', fg: '#808080', bg: '#404040', bold: false };
      if (!base && !walled(F.tags[y][x - 1])) o = { ...o, ch: '║', fg: '#c0c0c0' };
      else if (!base && !walled(F.tags[y][x + 1])) o = { ...o, ch: '║', fg: '#c0c0c0' };
      if (above && above.t === 'roof') {
        o = { ...o, bg: '#000000', fg: '#606060' };
        if (th.snow && hash(wx * 2, wy, 74) < 0.55) o = { ...o, ch: '╷', fg: '#ffffff' };
      }
      return o;
    }
    case 'door': {
      const open = [[0, 1], [0, -1], [-1, 0], [1, 0]].some(([dx, dy]) => F.tags[y + dy]?.[x + dx]?.ent === 'player');
      if (open) return { ch: '▯', fg: '#ff9900', bg: '#000000', bold: true, glow: '#ff9900', glowR: 6, accent: true };
      return { ch: '▮', fg: '#ff9900', bg: '#000000', bold: true, accent: true };
    }
    case 'iwall': {
      if (tag.k === 'deco' && tag.dch === '=') {
        return { ch: '▦', fg: '#00ffff', bg: '#000000', bold: true, glow: '#00ffff', glowR: 4, accent: true };
      }
      const up = F.tags[y - 1]?.[x];
      const dn = F.tags[y + 1]?.[x];
      const lf = F.tags[y]?.[x - 1];
      const rt = F.tags[y]?.[x + 1];
      if ((dn && dn.t === 'floor') || (up && up.t === 'floor') || (lf && lf.t === 'floor') || (rt && rt.t === 'floor')) {
        // the room's inner face: a quiet grey weave (soft look) rather than an indigo dither
        return { ch: '░', fg: F.soft ? '#606060' : '#3300ff', bg: '#000000', bold: false };
      }
      return { ch: '░', fg: '#404040', bg: '#000000', bold: false };
    }
    case 'pocket_seam':
      return { ch: '≋', fg: '#ff9900', bg: '#000000', bold: true, glow: '#ff9900', glowR: 3, accent: true };
    case 'pocket_geode':
      return { ch: '◊', fg: '#00ffff', bg: '#000000', bold: true, glow: '#00ffff', glowR: 3, accent: true };
    case 'pocket_moss':
      return { ch: '♣', fg: '#33ff00', bg: '#000000', bold: true, accent: true };
    case 'mwall': {
      if (isTorch(F, x, y, tag)) return { ch: '†', fg: '#ff9900', bg: '#000000', bold: true, glow: '#ff9900', glowR: 9, accent: true };
      const biome = F.mineFloor && F.mineFloor >= 25 ? mineBiomeFor(F.mineFloor, F.mineType) : null;
      if (biome) return { ch: hs < 0.5 ? biome.wallGlyph : '▒', fg: toStrictIsotope(pal(biome.wallCol, '#606060')), bg: '#000000', bold: false };
      return { ch: hs < 0.5 ? '▓' : '▒', fg: '#606060', bg: '#000000', bold: false };
    }
    case 'floor': {
      // Cohesive woven hearth rug around the farmhouse table (calm charcoal weave + delicate corner tassels)
      const orthoTable = [[-2, 0], [2, 0], [0, -1], [0, 1], [-1, 0], [1, 0]].some(([dx, dy]) => F.tags[y + dy]?.[x + dx]?.t === 'table');
      const diagTable = !orthoTable && [[-2, 1], [2, 1], [-2, -1], [2, -1]].some(([dx, dy]) => F.tags[y + dy]?.[x + dx]?.t === 'table');
      if (diagTable) return { ch: '·', fg: '#ff0099', bg: '#000000', bold: false, detail: { ch: '·', fg: '#606060' } };
      if (orthoTable) return { ch: '░', fg: '#404040', bg: '#000000', bold: false };
      return { ch: hs < 0.08 ? '·' : wy % 2 && hs < 0.42 ? '─' : ' ', fg: '#404040', bg: '#000000', bold: false };
    }
    case 'mfloor': {
      const biome = F.mineFloor && F.mineFloor >= 25 ? mineBiomeFor(F.mineFloor, F.mineType) : null;
      if (hash(wx * 2, wy, 67) < 0.012) return { ch: '✦', fg: biome ? toStrictIsotope(pal(biome.floorCol, '#00ffff')) : '#00ffff', bg: '#000000', bold: false, glow: '#00ffff', glowR: 4, accent: true };
      return { ch: hs < 0.3 ? '·' : ' ', fg: biome ? toStrictIsotope(pal(biome.floorCol, '#606060')) : '#404040', bg: '#000000', bold: false };
    }
    case 'pitfall':
      return { ch: '○', fg: '#ff0000', bg: '#000000', bold: true, glow: '#ff0000', glowR: 4, accent: true };
    case 'town_lantern': {
      const gold = F.townRank === 'S';
      return { ch: '†', fg: gold ? '#ffffff' : '#ff9900', bg: groundBg(F, { ...tag, t: 'path' }), bold: true, glow: '#ff9900', glowR: 7, accent: true };
    }
    case 'town_flowerbox':
      return { ch: '❀', fg: F.season === 3 ? '#00ffff' : F.season === 2 ? '#ff9900' : '#ff0099', bg: groundBg(F, { ...tag, t: 'grass' }), bold: true, accent: true };
    case 'fireplace': {
      const flame = F.t > 0 ? pick(['▲', '∧', '^'], hash(Math.floor(F.t * 4), wx, 63)) : '^';
      return { ch: flame, fg: '#ff9900', bg: '#000000', bold: true, glow: '#ff0000', glowR: 8, accent: true };
    }
    // ---- furniture
    case 'bed': {
      const left = F.tags[y][x - 1];
      const head = !left || left.t !== 'bed';
      if (head) return { ch: '▄', fg: '#ffffff', bg: '#404040', bold: false, detail: { ch: '─', fg: '#c0c0c0' } };
      return { ch: '▒', fg: '#00ffff', bg: '#3300ff', wash: F.soft ? 0.32 : undefined, bold: false, detail: { ch: '✦', fg: '#cc00ff' } };
    }
    case 'tv':
      return { ch: '▣', fg: '#00ffff', bg: '#000000', bold: true, glow: '#00ffff', glowR: 6, accent: true };
    case 'cal':
      return { ch: '▤', fg: '#d0d0d0', bg: '#000000', bold: false, detail: { ch: '▪', fg: '#ff0099' }, accent: true };
    case 'table': {
      const left = F.tags[y]?.[x - 1];
      const above = F.tags[y - 1]?.[x];
      const candle = (!left || left.t !== 'table') && (!above || above.t !== 'table');
      return {
        ch: candle ? '╤' : '═',
        fg: '#ff9900',
        bg: '#000000',
        bold: candle,
        detail: candle ? { ch: '✦', fg: '#ffffff' } : undefined,
      };
    }
    case 'counter':
      return { ch: '▀', fg: '#ff9900', bg: '#404040', bold: false };
    case 'kitchen':
      return { ch: '◉', fg: '#ff9900', bg: '#404040', bold: true, glow: '#ff0000', glowR: 5, accent: true };
    case 'shelf':
      return { ch: '▤', fg: '#ff9900', bg: '#000000', bold: false };
    case 'bookcase':
      return { ch: hs < 0.5 ? '▌' : '▐', fg: pick(['#ff0000', '#0066ff', '#33ff00', '#ff9900', '#cc00ff'], hash(wx * 2, wy, 60)), bg: '#000000', bold: false };
    case 'bath':
      return { ch: hs < 0.5 ? '≈' : '∼', fg: '#00ffff', bg: '#000000', bold: false };
    case 'clock':
      return { ch: '◷', fg: '#00ffff', bg: '#000000', bold: true, accent: true };
    case 'mirror':
      return { ch: '▯', fg: '#d0d0d0', bg: '#404040', bold: true, accent: true };
    case 'fridge':
      return { ch: '▤', fg: '#d0d0d0', bg: '#404040', bold: true, accent: true };
    case 'cabinet':
      return { ch: '▤', fg: '#ff9900', bg: '#000000', bold: true, accent: true };
    case 'record_player':
      return { ch: '♪', fg: '#ff0099', bg: '#000000', bold: true, glow: '#cc00ff', glowR: 4, accent: true };
    case 'rug':
      return {
        ch: (wx + wy) % 2 === 0 ? '░' : '·',
        fg: wx % 3 === 0 && wy % 2 === 0 ? '#cc00ff' : '#606060',
        bg: '#000000',
        bold: false,
      };
    case 'lamp':
      return { ch: '✶', fg: '#ff9900', bg: '#000000', bold: true, glow: '#ff9900', glowR: 8, accent: true };
    case 'up':
    case 'down':
    case 'exit': {
      const col = toStrictIsotope(pal(fg));
      return { ch: g, fg: col, bg: groundBg(F, tag), bold: true, glow: col, glowR: 5, accent: true };
    }
    case 'pond':
    case 'spring':
    case 'fountain':
    case 'water': {
      if (tag.k === 'deco' && tag.dch) return { ch: tag.dch, fg: '#00ffff', bg: '#3300ff', bold: true, accent: true };
      const fgc = tag.t === 'spring' || tag.t === 'fountain' ? '#00ffff' : tag.t === 'pond' ? '#33ff00' : toStrictIsotope(th.waterFg);
      const T = Math.floor(F.t * 3) / 3;
      let depth = WATER_DEPTH.length - 1;
      for (let dy = -2; dy <= 2 && depth > 1; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const n = F.tags[y + dy]?.[x + dx];
          if (n && n.t !== 'ui' && !WATERY.has(n.t) && n.t !== 'bridge') depth = Math.min(depth, Math.max(Math.abs(dx), dy ? Math.abs(dy) * 2 - 1 : 0));
        }
      }
      // 3-band strict Isotope water depth (#3300ff shallows -> dithered #3300ff/#000000 middle -> #000000 deep)
      const bg = F.soft ? '#3300ff' : depth <= 1 ? '#3300ff' : depth <= 3 ? ((wx + wy) % 2 === 0 ? '#3300ff' : '#000000') : '#000000';
      // soft look: one indigo laid thinner with depth (shallows to open water), no checkerboard
      const wash = F.soft ? (depth <= 1 ? 0.5 : depth <= 2 ? 0.38 : depth <= 3 ? 0.28 : 0.18) : undefined;
      if (th.snow && depth <= 1 && !F.sea && tag.t !== 'spring' && tag.t !== 'fountain' && hash(wx, wy, 29) < 0.42) {
        return { ch: hs < 0.5 ? '╱' : '░', fg: '#ffffff', bg: '#3300ff', wash, bold: false };
      }
      const flow = F.map === 'river' && tag.t === 'water' ? riverFlow(F, x, y) : null;
      if (g === '-') return { ch: '∼', fg: '#00ffff', bg, wash, bold: false };
      const glint = hash(wx * 2, wy, 80 + (Math.floor(T * 3) % 97));
      if (!F.indoor && F.weather === 'Sunny' && F.amb > 0.85 && glint < 0.014) return { ch: '✦', fg: '#ffffff', bg, wash, bold: true, glow: '#00ffff', glowR: 5 };
      if (F.map === 'point' && tag.t === 'pond' && F.weather === 'Sunny' && F.amb > 0.6 && hash(wx, wy, 170 + (Math.floor(F.t * 1.5) % 53)) < 0.14) {
        return { ch: '✦', fg: '#ffffff', bg, wash, bold: true, glow: '#00ffff', glowR: 5 };
      }
      if (!F.indoor && F.weather === 'Sunny' && F.amb < 0.5 && hash(wx * 2, wy, 85 + (Math.floor(T * 1.5) % 61)) < 0.012) return { ch: '·', fg: '#ffffff', bg, wash, bold: true };
      if (tag.t === 'spring' && hash(wx * 2, wy, 20 + (Math.floor(T * 1.2) % 64)) < 0.12) return { ch: '°', fg: '#ffffff', bg, wash, bold: false };
      if (flow) {
        const s = wy - Math.floor(F.t * flow.speed);
        const r = valueNoise(flow.lane * 1.7, s / 1.6, 26);
        if (Math.abs(flow.u) < 0.5 && valueNoise(flow.lane * 1.7 + 9.3, s / 2.6, 27) > 0.74) {
          return { ch: flow.dc > 0.5 ? '╲' : flow.dc < -0.5 ? '╱' : '╎', fg: '#00ffff', bg, wash, bold: false };
        }
        if (F.weather === 'Typhoon' && depth >= 3 && r > 0.66) return { ch: '≋', fg: '#ffffff', bg, wash, bold: true };
        return { ch: r > 0.64 ? '≈' : r > 0.54 ? '∼' : ' ', fg: depth <= 1 ? '#00ffff' : fgc, bg, wash, bold: false };
      }
      if (F.sea && tag.t === 'water') {
        let rows = 6;
        for (let d = 1; d < rows; d++) {
          const up = F.tags[y - d]?.[x];
          const dn = F.tags[y + d]?.[x];
          if ((up && up.t !== 'ui' && !WATERY.has(up.t)) || (dn && dn.t !== 'ui' && !WATERY.has(dn.t))) rows = d;
        }
        const ph = (T * 0.4 + rows * 0.3 + valueNoise(wx / 7, 0, 24) * 0.3) % 1;
        if (rows <= 4 && ph < 0.12) return { ch: '≈', fg: '#ffffff', bg: '#3300ff', wash, bold: true };
      }
      const wind = F.indoor ? 1 : F.weather === 'Typhoon' ? 2.4 : F.weather === 'Rain' || F.weather === 'Blizzard' ? 1.5 : 1;
      const r = valueNoise(wx / 3 - T * 0.5 * wind, wy * 0.9, 21) * 0.8 + hash(wx, wy, 23) * 0.2;
      if (wind > 2 && depth >= 3 && r > 0.66) return { ch: '≋', fg: '#ffffff', bg, wash, bold: true };
      // Animated pond & spring surface ripples: gentle concentric ring pulses
      if ((tag.t === 'pond' || tag.t === 'spring' || tag.t === 'fountain') && depth >= 1) {
        const ring = hash(wx, wy, 151 + (Math.floor(T * 1.4) % 29));
        if (ring < 0.085) return { ch: '◦', fg: '#00ffff', bg, wash, bold: false };
      }
      const ch = r > 0.64 ? '≈' : r > 0.52 ? '∼' : ' ';
      return { ch, fg: depth <= 1 ? '#00ffff' : fgc, bg, wash, bold: false };
    }
  }
  const ch = tag.t === 'bin' && F.map === 'farm' ? FARM_SYMBOLS.shippingCrate : g;
  return { ch, fg: toStrictIsotope(pal(fg)), bg: F.indoor || (cell[2] === '01' && !tag.hl && !tag.hlArea) ? '#000000' : groundBg(F, tag), bold, accent: INTEREST.has(tag.t) };
}

export type CropFamily = 'root' | 'trellis' | 'stalk' | 'leafy' | 'flower' | 'grass';

const TRELLIS_CROPS = new Set(['Cucumber', 'Tomato', 'Eggplant', 'Green Pepper', 'Strawberry']);
const STALK_CROPS = new Set(['Corn', 'Pineapple']);
const LEAFY_CROPS = new Set(['Cabbage', 'Pumpkin', 'Spinach']);

/** Botanical family used to give growing & ripe crops distinct silhouettes on the field. */
export function cropFamily(cropName?: string): CropFamily {
  if (!cropName) return 'root';
  if (cropName === 'Grass') return 'grass';
  if (TRELLIS_CROPS.has(cropName)) return 'trellis';
  if (STALK_CROPS.has(cropName)) return 'stalk';
  if (LEAFY_CROPS.has(cropName)) return 'leafy';
  if (cropName.includes('Flower') || cropName === 'Duskbell' || cropName === 'Rosecap' || cropName === 'Emberbloom') return 'flower';
  return 'root';
}

function ripeCropGlyph(cropName: string, fam: CropFamily, fallback: string): { ch: string; detail?: { ch: string; fg: string } } {
  if (cropName === 'Carrot') return { ch: FARM_SYMBOLS.carrot, detail: { ch: 'ʷ', fg: '#33ff00' } };
  if (cropName === 'Corn') return { ch: FARM_SYMBOLS.corn, detail: { ch: 'ʷ', fg: '#33ff00' } };
  if (cropName === 'Pineapple') return { ch: '◉', detail: { ch: 'ʷ', fg: '#33ff00' } };
  if (cropName === 'Pumpkin') return { ch: '◉', detail: { ch: '`', fg: '#33ff00' } };
  if (cropName === 'Cabbage') return { ch: '❀' };
  if (cropName === 'Spinach') return { ch: 'w', detail: { ch: '`', fg: '#33ff00' } };
  if (fam === 'trellis') {
    if (cropName === 'Cucumber' || cropName === 'Green Pepper') return { ch: '╽', detail: { ch: '●', fg: '#33ff00' } };
    return { ch: '●', detail: { ch: '┼', fg: '#33ff00' } };
  }
  if (fam === 'flower') return { ch: '✿' };
  if (fam === 'grass') return { ch: '♣' };
  if (fam === 'root') return { ch: '◉', detail: { ch: 'ʷ', fg: '#33ff00' } };
  return { ch: fallback };
}

/** Contour Farm treatment: only scenery changes; sprites, crops and cues stay full size. */
// How the black-and-white palettes tell terrain apart using strict 16-color Base16 Isotope Dark greys.
const MONO_GROUND = {
  grass: { fg: '#808080', bg: '#404040', snowBg: '#808080' },
  field: { fg: '#606060', bg: '#000000', snowBg: '#404040' },
  sand: { fg: '#e0e0e0', bg: '#808080', snowBg: '#c0c0c0' },
} as const;

const SEASONAL_FLORA = new Set(['☘', '❀', '✿', 'ʷ', '"', 'ʸ', '❦', '❧', '•', ',', '▁', '❆', '❄']);

function contourTile(F: Frame, tag: CellTag, o: OutCell, palette: PaletteMode = 'isotope'): OutCell {
  const fullCol = palette === 'isotope';
  const x = tag.wx ?? 0;
  const y = tag.wy ?? 0;
  if (tag.k === 'tree:edge') {
    // a quiet charcoal silhouette in the soft look (the strict look keeps its indigo edge)
    return { ...o, fg: fullCol && !F.soft ? '#3300ff' : '#404040', bold: false, accent: false, detail: undefined };
  }
  // Without colour, things to clear off the field must outshine the ground they lie on.
  if (!fullCol && !F.indoor && !o.accent && tag.k?.startsWith('obj:')) return { ...o, fg: '#ffffff', bold: true };
  if (F.indoor || tag.ent || o.accent || o.glow || o.ch === '˙' || o.ch === '✧' || tag.k?.startsWith('obj:') || tag.k?.startsWith('crop:') || tag.k?.startsWith('soil')) return o;
  if (['grass', 'field', 'sand'].includes(tag.t) && o.ch !== '╿' && o.ch !== '◦') {
    const keepFlora = SEASONAL_FLORA.has(o.ch);
    if (fullCol) {
      if (F.theme.snow || keepFlora) return o;
      // Keep unworked farmable field earth calm so clearable debris, crops, and reticle stand out cleanly.
      if (tag.t === 'field') {
        const speck = hash(x * 2, y * 2, 137);
        return { ...o, ch: speck < 0.14 ? '·' : ' ', fg: '#404040', bold: false };
      }
      const texture: ContourTexture = { x, y, kind: tag.t === 'sand' ? 'sand' : 'ground' };
      const contourCol = tag.t === 'sand' ? toStrictIsotope(F.theme.sandFg) : '#404040';
      return { ...o, ch: contourPattern(texture, 1), fg: contourCol, bold: false, texture };
    }
    const g = MONO_GROUND[tag.t as 'grass' | 'field' | 'sand'];
    const bg = F.theme.snow ? g.snowBg : g.bg;
    if (F.theme.snow || keepFlora) return { ...o, bg };
    const texture: ContourTexture = { x, y, kind: tag.t === 'sand' ? 'sand' : 'ground' };
    return { ...o, ch: contourPattern(texture, 1), fg: g.fg, bg, bold: false, texture };
  }
  if (tag.t === 'roof') {
    const texture: ContourTexture = { x, y, kind: 'roof' };
    if ('▄◢◣'.includes(o.ch)) return { ...o, ch: o.ch === '◢' ? '╱' : o.ch === '◣' ? '╲' : '─', fg: fullCol ? o.fg : '#d0d0d0' };
    return { ...o, ch: contourPattern(texture, 1), fg: fullCol ? o.fg : '#d0d0d0', bg: '#000000', texture };
  }
  if (tag.t === 'tree') return fullCol ? o : { ...o, fg: o.fg === '#0066ff' || o.fg === '#ff0000' ? '#606060' : o.fg === '#00ffff' || o.fg === '#ffffff' ? '#e0e0e0' : '#c0c0c0' };
  if (tag.t === 'wall' && tag.k !== 'deco') return { ...o, ch: o.ch === '▀' ? '─' : o.ch, fg: fullCol ? o.fg : '#c0c0c0' };
  if (WATERY.has(tag.t)) {
    const texture: ContourTexture = { x: x + (Math.floor(F.t * 1.5) % 8) * 0.15, y, kind: 'water' };
    if (fullCol) return { ...o, texture };
    return { ...o, fg: '#ffffff', bg: '#0066ff', texture };
  }
  return o;
}

// ---------------------------------------------------------------- frame

const ICONS: Record<string, [string, string]> = {
  stamina: ['♥', '#ff0099'],
  fatigue: ['☾', '#0066ff'],
  gold: ['●', '#ff9900'],
  bin: ['▣', '#ff9900'],
  tool: ['⚒', '#00ffff'],
};
/** The crab pot's float: grey while up, orange while it soaks, green when there is a catch. */
const TRAP_UP = '#c0c0c0';
const TRAP_SET = '#ff9900';
const TRAP_READY = '#33ff00';
/** Compost-dressed soil: royal slate loam under the tile, and warm amber crumbs on bare soil. */
const COMPOST_SOIL = '#404040';
const COMPOST_CRUMB = '#ff9900';
/** The blossom that marks a companion pairing under a seed bag's aim. */
const COMPANION_MARK = '#ff0099';
// Comfort-tuned strict-16 Base16 Isotope Dark chrome: calm #606060 passive rails, pinpoint #00ffff jewel posts, #0066ff active sign board
const FENCE_RAIL = '#606060';
const FENCE_POST = '#00ffff';
const SIGN_BOARD = '#0066ff';
/** Pure obsidian interior backing for HUD-integrated dialogs and panels. */
export const HUD_PANEL_BG = '#000000';
/** The jewel cartouche colours as drawn; the toolbar's CSS variables in globals.css mirror them. */
export const FARM_CHROME = { rail: FENCE_RAIL, post: FENCE_POST, board: SIGN_BOARD } as const;
const NOTE_ICON: [string, string] = ['❧', FENCE_POST];
/** Season glyph colours follow SEASON_COL: pink blossom, green clover, orange leaf, cyan snowflake. */
const SEASON_ICON_COL = ['#ff0099', '#33ff00', '#ff9900', '#00ffff'];
const WEATHER_ICON: Record<string, [string, string]> = {
  Sunny: ['☀', '#ff9900'],
  Rain: ['☂', '#0066ff'],
  Snow: ['❄', '#ffffff'],
  Typhoon: ['☂', '#ff0000'],
  Blizzard: ['❄', '#00ffff'],
};
/** Creature glyphs for animals and pets (engine letters -> pictograms). */
const CREATURE_GLYPH: Record<string, string> = { H: '♞', C: '♉', S: '☁', s: '◦', c: FARM_SYMBOLS.hen, d: '▴' };
const EMOTE_STYLE: Record<EmoteKind, [string, string]> = {
  heart: ['♥', '#ff0099'],
  note: ['✦', '#ff9900'],
  alert: ['!', '#ff0000'],
  cross: ['×', '#0066ff'],
  sleep: ['☾', '#00ffff'],
};
const BOX: Record<string, string> = { 'box:h': '─', 'box:v': '│', 'box:tl': '╭', 'box:tr': '╮', 'box:bl': '╰', 'box:br': '╯' };

/** Effect colour by tool tier (7 distinct strict Base16 Isotope Dark jewel colours, Basic to Hallowed). */
export const TIER_COLOURS = ['#808080', '#ff9900', '#ffffff', '#33ff00', '#00ffff', '#cc00ff', '#ff0099'];
const SWING: Record<string, string> = { '1,0': '╲', '-1,0': '╱', '0,-1': '╱', '0,1': '╲' };
const DEBRIS: Record<string, string[]> = { stone: ['•', '·', '∙', ','], wood: ['╱', '`', '·', ','], plant: ['ʷ', ',', '`', '·'] };
const DEBRIS_COL: Record<string, string> = { stone: '#c0c0c0', wood: '#ff9900', plant: '#33ff00' };

function drawFx(
  out: OutCell[][],
  fx: NonNullable<RenderCtx['fx']>,
  v: { x: number; y: number; w: number; h: number },
  W: number,
  H: number,
  motion = true
) {
  const glyph: Record<string, string> = { dust: '·', sparkle: '*', splash: '≈', coin: '$' };
  const colour: Record<string, string> = { dust: '#c0c0c0', sparkle: '#ffffff', splash: '#00ffff', coin: '#ff9900' };
  const inView = (x: number, y: number) => x >= v.x && x < v.x + v.w && y >= v.y && y < v.y + v.h && x < W && y < H;
  const ordered = [...fx.filter((f) => f.kind === 'flash'), ...fx.filter((f) => f.kind !== 'flash')];
  for (const f of ordered) {
    const delay = f.delay ?? 0;
    const p = (f.age - delay) / Math.max(0.01, f.life - delay);
    if (p >= 1 || (p < 0 && f.kind !== 'flash')) continue;
    if (f.kind === 'flash') {
      if (!inView(f.x, f.y)) continue;
      const o = out[f.y][f.x];
      o.fg = '#ffffff';
      o.bg = '#606060';
      o.bold = true;
      o.accent = true;
      continue;
    }
    if (f.kind === 'swing') {
      if (!inView(f.x, f.y)) continue;
      const col = TIER_COLOURS[Math.max(0, Math.min(6, f.tier ?? 0))];
      const o = out[f.y][f.x];
      out[f.y][f.x] = { ...o, ch: SWING[`${f.dir?.[0] ?? 0},${f.dir?.[1] ?? 1}`] ?? '╲', fg: p > 0.72 ? '#404040' : col, bold: true, glow: col, glowR: 4, accent: true, plain: true };
      continue;
    }
    if (f.kind === 'debris') {
      if (!motion) continue;
      const pool = DEBRIS[f.stuff ?? 'stone'];
      const col = DEBRIS_COL[f.stuff ?? 'stone'];
      const n = f.stuff === 'plant' ? 4 : 8;
      for (let i = 0; i < n; i++) {
        const a = hash(i, f.seed ?? 0, 91) * Math.PI * 2;
        const sp = 0.8 + hash(i, f.seed ?? 0, 92) * 1.4;
        const r = 0.7 + sp * 2 * p;
        const x = Math.round(f.x + Math.cos(a) * r);
        const y = Math.round(f.y + Math.sin(a) * r * 0.6 - 0.8 * p + 2.2 * p * p);
        if (!inView(x, y) || out[y][x].token || (x === f.x && y === f.y)) continue;
        const o = out[y][x];
        out[y][x] = { ...o, ch: pool[i % pool.length], fg: p > 0.75 ? '#404040' : col, bold: true, glow: undefined, accent: true, plain: true };
      }
      continue;
    }
    if (f.kind === 'emote') {
      const [ech, ecol] = EMOTE_STYLE[f.emote ?? 'heart'] ?? EMOTE_STYLE.heart;
      const rise = motion && p > 0.35 && inView(f.x, f.y - 2) ? 2 : 1;
      const ey = inView(f.x, f.y - rise) ? f.y - rise : f.y;
      if (!inView(f.x, ey)) continue;
      const col = p > 0.82 ? '#404040' : ecol;
      const o = out[ey][f.x];
      out[ey][f.x] = {
        ...o,
        ch: ech,
        fg: col,
        bold: true,
        token: '#000000',
        rim: col,
        glow: col,
        glowR: 4,
        accent: true,
        plain: true,
        detail: undefined,
      };
      continue;
    }
    if (f.kind === 'text') {
      const txt = f.text ?? '';
      const y = f.y - 1 - (motion ? Math.floor(p * 1.6) : 0);
      const x0 = f.x - Math.floor(txt.length / 2);
      for (let i = 0; i < txt.length; i++) {
        const x = x0 + i;
        if (!inView(x, y)) continue;
        const o = out[y][x];
        out[y][x] = { ...o, ch: txt[i], fg: p > 0.78 ? '#808080' : '#ff9900', bold: true, glow: undefined, accent: true, plain: true };
      }
      continue;
    }
    const jitter = hash(f.x, f.y, 88);
    const x = f.x + (f.kind === 'dust' ? (jitter < 0.5 ? -1 : 1) : 0);
    const y = f.y - (p > 0.45 ? 1 : 0);
    if (!inView(x, y)) continue;
    const o = out[y][x];
    const col = colour[f.kind] || '#ffffff';
    o.ch = glyph[f.kind] || '·';
    o.fg = p > 0.8 ? '#404040' : col;
    o.bold = true;
    o.glow = col;
    o.glowR = 5;
    o.accent = true;
  }
}

/**
 * Screen-shake offset in CSS pixels for a heavy hit: a few pixels that die away within a
 * quarter second (1-2 px for a crack, up to 4 for a break). None with reduced motion.
 */
export function shakeOffset(shake: RenderCtx['shake'], reducedMotion = false): [number, number] {
  if (!shake || reducedMotion) return [0, 0];
  const life = shake.strength > 1 ? 0.25 : 0.12;
  if (shake.age >= life) return [0, 0];
  const amp = (shake.strength > 1 ? 4 : 2) * (1 - shake.age / life) ** 0.6;
  const k = Math.floor(shake.age * 60);
  return [Math.round(amp * (k % 2 ? 1 : -1)), Math.round(amp * 0.5 * ((k >> 1) % 2 ? 1 : -1))];
}

/**
 * Runs the map-change iris on the display clock. The engine stamps the wipe's age only when it
 * draws (every ~70 ms during a warp), so on its own the iris opened in a few coarse steps and read
 * as a flicker. `sync` re-ages the engine's wipe from the moment it was first seen, drops it once
 * it has played, and says whether another animation frame is wanted.
 */
export class WipeClock {
  private seen: RenderCtx['wipe'] | null = null;
  private born = 0;

  sync(ctx: Pick<RenderCtx, 'wipe'> | null | undefined, now: number, reducedMotion = false): boolean {
    const w = ctx?.wipe;
    if (!ctx || !w) return false;
    if (reducedMotion) {
      ctx.wipe = undefined;
      return false;
    }
    // a new wipe object means the engine drew: trust its age, then keep counting from there
    if (w !== this.seen) {
      this.seen = w;
      this.born = now - w.age;
    }
    w.age = now - this.born;
    if (w.age >= w.duration) {
      ctx.wipe = undefined;
      return false;
    }
    return true;
  }
}

function styleMinimapCell(k: string, ch: string, t: number): OutCell {
  switch (k) {
    case 'minimap:water':
      return { ch: '≈', fg: '#00ffff', bg: '#3300ff', bold: false, plain: true };
    case 'minimap:tree':
      return { ch: '♣', fg: '#33ff00', bg: '#000000', bold: false, plain: true };
    case 'minimap:field':
      return { ch: '░', fg: '#606060', bg: '#000000', bold: false, plain: true };
    case 'minimap:soil':
      return { ch: '≡', fg: '#ff9900', bg: '#000000', bold: false, plain: true };
    case 'minimap:crop':
      return { ch: '•', fg: '#33ff00', bg: '#000000', bold: true, plain: true };
    case 'minimap:crop_ripe':
      return { ch: '●', fg: '#ff9900', bg: '#000000', bold: true, glow: '#ff9900', glowR: 3, plain: true };
    case 'minimap:path':
      return { ch: '·', fg: '#c0c0c0', bg: '#404040', bold: true, plain: true };
    case 'minimap:cliff':
      return { ch: '▲', fg: '#808080', bg: '#000000', bold: false, plain: true };
    case 'minimap:roof':
      return { ch: '▀', fg: '#ff0000', bg: '#000000', bold: false, plain: true };
    case 'minimap:door':
      return { ch: '▯', fg: '#ff9900', bg: '#000000', bold: true, plain: true };
    case 'minimap:exit':
      return { ch, fg: '#00ffff', bg: '#000000', bold: true, plain: true };
    case 'minimap:pin':
      return { ch, fg: '#ff0099', bg: '#000000', bold: true, plain: true };
    case 'minimap:npc':
      return { ch: '●', fg: '#00ffff', bg: '#000000', bold: true, plain: true };
    case 'minimap:player': {
      const pulse = t > 0 && Math.floor(t * 4) % 2 === 1;
      return { ch: pulse ? '◉' : '☻', fg: '#ffffff', bg: '#0066ff', bold: true, glow: '#00ffff', glowR: 5, plain: true };
    }
    default:
      return { ch: '·', fg: '#404040', bg: '#000000', bold: false, plain: true };
  }
}

/**
 * Build the styled frame for the current screen contents.
 * @param t seconds, used for animation (water, rain, snow, fireflies)
 */
/** How long a step's slide and a wall bump last, in seconds (both shorter than one walking step). */
export const STEP_SLIDE_SECS = 0.09;
export const STEP_BUMP_SECS = 0.12;

/**
 * Where the player token is drawn, in cells off its own cell, `t` seconds into the performance
 * clock: a slide starts at the old spot and eases out onto the new one; a bump leans a fifth of
 * a cell toward the wall and back. Null once it has finished, or with motion off (t = 0).
 */
export function stepOffset(step: RenderCtx['step'], t: number): [number, number] | null {
  if (!step || t <= 0) return null;
  const age = t - step.born;
  const life = step.kind === 'slide' ? STEP_SLIDE_SECS : STEP_BUMP_SECS;
  // the epsilon: born + life - born can land a hair under life in floating point
  if (age < 0 || age >= life - 1e-9) return null;
  const p = age / life;
  const k = step.kind === 'slide' ? (1 - p) ** 2 : 0.2 * Math.sin(Math.PI * p);
  return [step.dx * k, step.dy * k];
}

/** Offset the player token for its step, and mark the cells it crosses so they repaint with it. */
function applyStep(out: OutCell[][], step: RenderCtx['step'], t: number, W: number, H: number): void {
  const off = stepOffset(step, t);
  if (!off || !step) return;
  const [x, y] = step.at;
  const o = out[y]?.[x];
  if (!o?.token) return;
  o.shift = off;
  const stamp = Math.round((Math.abs(off[0]) + Math.abs(off[1])) * 100) + 1;
  const reach = Math.ceil(Math.max(Math.abs(off[0]), Math.abs(off[1]))) + 1;
  for (let i = 1; i <= reach; i++) {
    const nx = x + Math.sign(off[0]) * i;
    const ny = y + Math.sign(off[1]) * i;
    if (nx >= 0 && ny >= 0 && nx < W && ny < H && (nx !== x || ny !== y)) out[ny][nx] = { ...out[ny][nx], ghost: stamp };
  }
}

export function computeFrame(
  scr: Pick<Screen, 'buf' | 'tags' | 'ctx' | 'w' | 'h'> & Partial<Pick<Screen, 'scene' | 'boxes' | 'paletteMode' | 'reducedMotion' | 'highContrast'>>,
  t: number,
): OutCell[][] {
  const { buf, tags, ctx } = scr;
  const boxes = scr.boxes ?? [];
  // the Classic look draws the world with classic/render; this frame supplies its chrome in the colour look
  const askedPalette: PaletteMode = ctx?.palette ?? scr.paletteMode ?? 'isotope';
  const palette: PaletteMode = askedPalette === 'classic' ? 'isotope' : askedPalette;
  const H = buf.length;
  const W = H ? buf[0].length : 0;
  const season = ctx ? ((ctx.season % 4) + 4) % 4 : 0;
  const motion = !(ctx?.reducedMotion ?? scr.reducedMotion);
  // Soft light: lamps, windows and hearths light the world with wide canvas pools (smooth falloff)
  // instead of stepping cell backgrounds through the greys. Off for the strict mono/duotone looks
  // and high contrast, which keep the crisp per-cell treatment.
  const softLight = palette === 'isotope' && !scr.highContrast;
  // the colour look lays map tiles on palette grounds instead of black (title and menus keep black)
  const groundLook = softLight && !!ctx && scr.scene !== 'title';
  const skyNow = ctx ? skyFor(ctx) : null;
  // with reduced motion every tile animation (sway, ripples, twinkles) holds its first frame
  const F: Frame = { buf, tags, theme: themeFor(season, ctx?.day), t: motion ? t : 0, indoor: !!ctx?.indoor, weather: ctx?.weather ?? 'Sunny', amb: skyNow?.amb ?? 1, minutes: ctx?.minutes ?? 720, wetness: ctx?.wetness ?? 0, sea: SEA_MAPS.has(ctx?.mapName ?? ''), map: ctx?.mapName ?? '', season, mineFloor: ctx?.mineFloor, mineType: ctx?.mineType, townRank: ctx?.townRank, moonPhase: ctx?.moonPhase, soft: softLight };
  const out: OutCell[][] = new Array(H);

  for (let y = 0; y < H; y++) {
    const row: OutCell[] = new Array(W);
    for (let x = 0; x < W; x++) {
      const cell = buf[y][x];
      const tag = tags[y][x];
      let o: OutCell;
      let uiCell = !tag;
      if (tag && tag.t !== 'ui') {
        if (tag.ent) {
          const under = styleTile(F, x, y, { ...tag, ent: undefined, k: tag.k?.startsWith('obj:') ? undefined : tag.k }, cell);
          const isPlayer = tag.ent === 'player';
          const isWisp = tag.ent === 'wisp';
          const creature = tag.ent === 'animal' || tag.ent === 'pet';
          const sprite = isPlayer ? '☻' : creature ? CREATURE_GLYPH[cell[0]] ?? cell[0] : cell[0];
          const entCol = toStrictIsotope(pal(cell[1]));
          if (isWisp) {
            o = {
              ch: sprite,
              fg: entCol,
              bg: under.bg,
              bold: true,
              plain: true,
              glow: entCol,
              glowR: 6,
              accent: true,
            };
          } else {
            const detail = isPlayer && tag.riding
              ? { ch: '♞', fg: '#ff9900' }
              : creature && cell[0] === 'c'
                ? { ch: '·', fg: '#ff0000' }
                : creature && cell[0] === 'd'
                  ? { ch: '·', fg: '#ff9900' }
                  : creature && cell[0] === 'H'
                    ? { ch: '`', fg: '#ffffff' }
                    : tag.winterCoat && tag.ent === 'npc'
                      ? { ch: '≈', fg: '#ff9900' }
                      : undefined;
            o = {
              ch: sprite,
              fg: entCol,
              bg: isPlayer && under.bg === '#000000' ? '#404040' : under.bg,
              bold: true,
              glow: isPlayer || tag.ent === 'npc' ? entCol : undefined,
              glowR: isPlayer ? 5 : tag.ent === 'npc' ? 3 : undefined,
              token: '#000000',
              rim: entCol,
              face: isPlayer ? tag.face : undefined,
              riding: isPlayer ? tag.riding : undefined,
              detail,
              accent: true,
            };
          }
        } else {
          o = contourTile(F, tag, styleTile(F, x, y, tag, cell), palette);
          if (o.texture) o.textureGlyph = o.ch;
        }
        // the colour look lays each open tile on its palette ground, a wash the light and shade act on
        if (groundLook && !o.ui && (o.bg === '#000000' || (F.theme.snow && o.bg === '#404040')) && !(scr.boxes.length && inAnyBox(scr.boxes, x, y))) {
          const g = groundFor(tag, !!F.theme.snow, !!ctx?.indoor);
          if (g) {
            o.bg = g;
            o.wash = GROUND_DAY;
            o.ground = g;
          }
        }
        if (o.ground) {
          // the aimed tile (and an area being aimed) lifts its ground a tone, held clear of night and shade
          if (tag.hl || tag.hlArea) o = { ...o, bg: GROUND_LIFT[o.ground] ?? o.bg, wash: tag.hl ? 0.62 : 0.5, ground: undefined };
        } else if (tag.hl) {
          o.bg = o.bg === '#404040' ? '#606060' : o.bg === '#606060' ? '#808080' : '#3300ff';
        } else if (tag.hlArea) {
          if (o.bg === '#000000') o.bg = '#3300ff';
          else if (o.bg === '#404040') o.bg = '#606060';
        }
        // A marked fishing pocket remains a full-size glyph in either detail mode.
        if (tag.fishPocket && !tag.ent) {
          o = { ...o, ch: tag.fishPocket, fg: '#00ffff', bold: true, plain: true, accent: true, textureGlyph: undefined, texture: undefined };
        }
        if (tag.greenhouse && o.bg === '#000000') o.bg = '#404040';
        if (tag.fixture && !tag.ent) {
          o = { ...o, ch: tag.fixture.ch, fg: toStrictIsotope(pal(tag.fixture.fg)), bold: true, plain: true, accent: true, textureGlyph: undefined, texture: undefined };
        }
        // Preview an equipped placeable farm detail with its one-cell glyph (task 41).
        if (tag.piecePreview && !tag.ent) {
          o = { ...o, ch: tag.piecePreview.ch, fg: toStrictIsotope(pal(tag.piecePreview.fg)), bg: '#3300ff', bold: true, plain: true, accent: true, textureGlyph: undefined, texture: undefined };
        }
        // a seed bag's aim marks the tiles in a companion pairing with a small blossom (task 17)
        if (tag.companion) o.detail = { ch: '✿', fg: COMPANION_MARK };
        // the crab pot's float bobs on the water, lit by its state (task 39)
        if (tag.trap) {
          const col = tag.trap === 'ready' ? TRAP_READY : tag.trap === 'set' ? TRAP_SET : TRAP_UP;
          o = { ...o, ch: '¤', fg: col, bold: true, accent: true, textureGlyph: undefined, texture: undefined, glow: tag.trap === 'up' ? undefined : col, glowR: 5 };
        }
        if (tag.compost) {
          o.bg = COMPOST_SOIL;
          if (!o.detail) o.detail = { ch: '∴', fg: COMPOST_CRUMB };
        }
        // Task 70: Toggleable Soil Moisture & Fertility overlay lens (colourblind-safe Isotope glyphs, zero state mutation)
        if (ctx?.soilLensOn && tag.soilLens && !tag.ent) {
          const lensCol = toStrictIsotope(pal(tag.soilLens.fg));
          o = {
            ...o,
            bg: '#3300ff',
            detail: { ch: tag.soilLens.glyph, fg: lensCol },
          };
        }
        // Task 73: Persistent winter snow accumulation caps on roofs and open ridges (reduced-motion safe)
        if (!ctx?.indoor && season === 3 && (ctx?.snowDepth ?? 0) > 0.25 && tag.t === 'roof' && !tag.ent) {
          if ((ctx?.snowDepth ?? 0) > 0.55 || hash((tag.wx ?? x) * 2, tag.wy ?? y, 273) < (ctx?.snowDepth ?? 0)) {
            o.fg = '#ffffff';
          }
        }
      } else if (tag && tag.t === 'ui') {
        const k = tag.k || '';
        uiCell = true;
        if (k in BOX) o = { ch: BOX[k], fg: toStrictIsotope(pal(cell[1])), bg: toStrictIsotope(pal(cell[2], '#000000')), bold: false };
        else if (k.startsWith('minimap:')) o = styleMinimapCell(k, cell[0], F.t);
        else if (k === 'bar') o = { ch: '█', fg: toStrictIsotope(pal(cell[1])), bg: '#000000', bold: false };
        else if (k === 'bar:empty') o = { ch: '░', fg: '#404040', bg: '#000000', bold: false };
        else if (k === 'hud:fence') o = { ch: cell[0], fg: cell[0] === '+' ? FENCE_POST : FENCE_RAIL, bg: '#000000', bold: false };
        else if (k === 'hud:almanac:tl') o = { ch: '╭', fg: FENCE_POST, bg: '#000000', bold: false };
        else if (k === 'hud:almanac:tr') o = { ch: '╮', fg: FENCE_POST, bg: '#000000', bold: false };
        else if (k === 'hud:almanac:bl') o = { ch: '╰', fg: FENCE_POST, bg: '#000000', bold: false };
        else if (k === 'hud:almanac:br') o = { ch: '╯', fg: FENCE_POST, bg: '#000000', bold: false };
        else if (k === 'hud:almanac:h' || k === 'hud:almanac:div') o = { ch: '═', fg: FENCE_RAIL, bg: '#000000', bold: false };
        else if (k === 'hud:almanac:post') o = { ch: '╪', fg: FENCE_POST, bg: '#000000', bold: false };
        else if (k === 'hud:almanac:gem' || k === 'hud:almanac:vgem') o = { ch: '◆', fg: FENCE_POST, bg: '#000000', bold: true };
        else if (k === 'hud:almanac:v') o = { ch: '│', fg: FENCE_RAIL, bg: '#000000', bold: false };
        else if (k === 'hud:meter:capl') o = { ch: '▏', fg: FENCE_RAIL, bg: '#000000', bold: false };
        else if (k === 'hud:meter:capr') o = { ch: '▕', fg: FENCE_RAIL, bg: '#000000', bold: false };
        else if (k === 'hud:meter:fill') o = { ch: '▰', fg: toStrictIsotope(pal(cell[1])), bg: '#000000', bold: true };
        else if (k === 'hud:meter:empty') o = { ch: '▱', fg: '#404040', bg: '#000000', bold: false };
        else if (k === 'hud:legend') o = { ch: cell[0], fg: '╭╮╰╯'.includes(cell[0]) ? FENCE_POST : '─│'.includes(cell[0]) ? FENCE_RAIL : toStrictIsotope(pal(cell[1])), bg: '#000000', bold: cell[3] };
        else if (k === 'valley:link') o = { ch: cell[0], fg: FENCE_RAIL, bg: '#000000', bold: false };
        else if (k === 'hud:sign') o = { ch: cell[0], fg: toStrictIsotope(pal(cell[1])), bg: SIGN_BOARD, bold: cell[3] };
        else o = { ch: cell[0], fg: toStrictIsotope(pal(cell[1])), bg: toStrictIsotope(pal(cell[2], '#000000')), bold: cell[3] };
        if (tag.label) {
          const label = tag.label;
          const covered = boxes.some((b) => x < b.x + b.w && x + label.w > b.x && y < b.y + b.h && y + label.h > b.y);
          if (covered) o.ch = ' ';
          else o.label = label;
        }
        if (tag.subBar) {
          o = {
            ...o,
            subBar: {
              frac: tag.subBar.frac,
              pos: tag.subBar.pos,
              len: tag.subBar.len,
              col: toStrictIsotope(pal(tag.subBar.col, '#00ffff')),
              track: toStrictIsotope(pal(tag.subBar.track, '#404040')),
            },
          };
        }
      } else {
        o = { ch: cell[0], fg: toStrictIsotope(pal(cell[1])), bg: toStrictIsotope(pal(cell[2], '#000000')), bold: cell[3] };
      }
      if (uiCell) o.ui = true;
      else if (tag) o.seed = hash((tag.wx ?? x) * 2, tag.wy ?? y, 200);
      row[x] = o;
    }
    out[y] = row;
  }

  // ---- colourblind-safe state cues: shape as well as colour
  if (ctx?.cues) {
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const tag = tags[y][x];
        const o = out[y][x];
        if (!tag || tag.t === 'ui') continue;
        if ((tag.k || '').startsWith('crop:ripe')) {
          o.ch = '!';
          o.plain = true;
          o.seed = undefined;
        } else if (tag.k === 'soil:wet') {
          o.ch = '≈';
          o.plain = true;
          o.seed = undefined;
        }
      }
    }
  }

  // ---- glyph snap (before lighting): world glyphs onto the world palette in the colour look,
  // pushed to the nearest neon hue in the strict mono/duotone/high-contrast looks
  if (ctx) {
    const worldLook = palette === 'isotope' && !scr.highContrast;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const tag = tags[y][x];
        if (!tag || tag.t === 'ui') continue;
        const o = out[y][x];
        o.fg = worldLook && !o.ui ? toWorld(o.fg) : toStrictIsotope(neon(o.fg));
      }
    }
  }

  // ---- ground edges: soften borders between different ground types
  if (ctx) blendGroundEdges(out, tags, ctx.view, W, H);

  if (!ctx) {
    if (scr.scene === 'title') {
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (inAnyBox(boxes, x, y)) {
            out[y][x].ui = true; // prompts stay plain text
          }
        }
      }
      titleScene(out, buf, tags, boxes, motion ? t : 0, W, H);
      if (palette !== 'isotope') {
        monochrome(out, boxes, palette === 'duotone' ? { warm: 0, cool: 1, light: null, tags, base: COOL_TONE } : undefined);
      }
      decorateBoxes(out, boxes, W, H, t, true);
      snapStrictIsotopeFrame(out);
      return out;
    }
    decorateBoxes(out, boxes, W, H, t);
    snapStrictIsotopeFrame(out);
    return out;
  }

  // ---- HUD chrome
  for (let x = 0; x < W; x++) {
    if (buf[0][x][2] === '01') out[0][x].bg = '#000000';
  }
  for (let y = 0; y < Math.min(ctx.divY, H); y++) {
    if (ctx.divX < W && buf[y][ctx.divX][0] === '|' && !tags[y][ctx.divX]) out[y][ctx.divX] = { ch: '│', fg: FENCE_RAIL, bg: '#000000', bold: false, ui: true };
    for (let x = ctx.divX + 1; x < W; x++) {
      if (!tags[y][x] && buf[y][x][2] === '00') out[y][x].bg = '#000000';
    }
  }
  if (ctx.divY < H) {
    // The divider is a post-and-rail jewel cartouche rule: a cyan jewel post every FENCE_PITCH
    // cells where the royal-indigo double rail runs clear on both sides.
    const rail = (x: number) => x >= 0 && x < W && buf[ctx.divY][x][0] === '-' && !tags[ctx.divY][x];
    for (let x = 0; x < W; x++) {
      if (!rail(x)) continue;
      const edge = x === ctx.divX && ctx.divY > 0 && out[ctx.divY - 1][x].ch === '│' && out[ctx.divY - 1][x].ui;
      const post = x % FENCE_PITCH === 3 && rail(x - 1) && rail(x + 1) && (ctx.divX >= W || Math.abs(x - ctx.divX) > 2);
      out[ctx.divY][x] = { ch: edge ? '╧' : post ? '╪' : '═', fg: edge || post ? FENCE_POST : FENCE_RAIL, bg: '#000000', bold: false, ui: true };
    }
  }
  const v = ctx.view;
  const sky = skyFor(ctx);
  for (const ic of ctx.icons) {
    if (ic.y < 0 || ic.y >= H || ic.x < 0 || ic.x >= W) continue;
    if (buf[ic.y][ic.x][0] !== ' ' || tags[ic.y][ic.x]) continue;
    if (inAnyBox(boxes, ic.x, ic.y)) continue; // under a dialog
    const clearNight = ctx.weather === 'Sunny' && sky.amb < 0.5 && !ctx.indoor;
    const [ch, col] =
      ic.icon === 'weather' ? (clearNight ? ['☾', '#00ffff'] : WEATHER_ICON[ctx.weather] || ['☀', '#ff9900'])
      : ic.icon === 'season' ? [SEASON_GLYPHS[season], SEASON_ICON_COL[season]]
      : ic.icon === 'note' ? NOTE_ICON
      : ICONS[ic.icon];
    out[ic.y][ic.x] = { ...out[ic.y][ic.x], ch, fg: col, bold: ic.icon !== 'note', ui: true };
    // an icon leading a painted sign sits on the same board
    if (ic.x + 1 < W && tags[ic.y][ic.x + 1]?.k === 'hud:sign') out[ic.y][ic.x].bg = SIGN_BOARD;
  }

  // ---- contact shadows: buildings and trees throw away from the sun.
  // Task 73 (V5): Morning sun casts west, afternoon casts east; dawn/dusk lengthens reach smoothly.
  const sunHour = (((ctx.minutes / 60) % 24) + 24) % 24;
  const veryLongShadow = sunHour < 7.5 || sunHour > 17.5;
  const longShadow = sunHour < 9 || sunHour > 16.5;
  const sunWest = sunHour >= 12;
  const sunny = sky.amb > 0.85 && ctx.weather === 'Sunny';
  const woods = ctx.mapName === 'woods';
  const shaftT = motion ? Math.floor(t * 2) / 2 : 0;
  const stepDownBg = (bg: string): string =>
    bg === '#808080' ? '#606060' : bg === '#606060' ? '#404040' : bg === '#404040' || bg === '#3300ff' ? '#000000' : bg;
  /** Soft look: water drawn as a translucent indigo wash over black. */
  const isWashedWater = (o: OutCell) => o.wash !== undefined && o.bg === '#3300ff';
  /** Dim a washed cell by a smooth factor (two decimals, so frames compare cheaply). */
  const scaleWash = (o: OutCell, f: number) => {
    o.wash = Math.round(o.wash! * Math.max(0, Math.min(1, f)) * 100) / 100;
  };
  /** Colour look: a cell still showing its palette ground, laid as a wash. */
  const isGroundWash = (o: OutCell) => o.ground !== undefined && o.wash !== undefined && o.bg === o.ground;
  /** Shade one step: a washed fill (soft look) thins its wash instead of dropping straight to black. */
  const shadeCell = (o: OutCell) => {
    if (isWashedWater(o) || isGroundWash(o)) scaleWash(o, 0.6);
    else o.bg = stepDownBg(o.bg);
  };
  const dimTerrainFg = (fg: string): string =>
    fg === '#000000' || fg === '#404040' || fg === '#3300ff'
      ? '#000000'
      : fg === '#606060' || fg === '#808080'
        ? '#404040'
        : fg === '#c0c0c0'
          ? '#808080'
          : fg === '#d0d0d0' || fg === '#e0e0e0'
            ? '#c0c0c0'
            : fg === '#ffffff'
              ? '#d0d0d0'
              : softLight ? '#404040' : '#3300ff'; // soft look: colour in shade turns charcoal, not indigo
  for (let y = v.y; y < v.y + v.h && y < H; y++) {
    for (let x = v.x; x < v.x + v.w && x < W; x++) {
      const tag = tags[y][x];
      if (!tag || tag.t === 'ui' || !SHADOW_RECEIVERS.has(tag.t) || (tag.k || '').startsWith('obj:boulder')) continue;
      const wx = tag.wx ?? x;
      const wy = tag.wy ?? y;
      const up = y > 0 ? tags[y - 1][x] : null;
      const up2 = longShadow && y > 1 ? tags[y - 2][x] : null;
      const side1 = tags[y]?.[x + (sunWest ? -1 : 1)];
      const side2 = longShadow ? tags[y]?.[x + (sunWest ? -2 : 2)] : null;
      const side3 = veryLongShadow ? tags[y]?.[x + (sunWest ? -3 : 3)] : null;
      let k = 0;
      if (up && up.t !== 'ui' && SHADOW_CASTERS.has(up.t)) k = up.t === 'tree' ? 0.22 : 0.34;
      else if (up2 && up2.t !== 'ui' && SHADOW_CASTERS.has(up2.t)) k = up2.t === 'tree' ? 0.1 : 0.16;
      else if (side1 && side1.t !== 'ui' && (side1.t === 'wall' || side1.t === 'door' || side1.t === 'tree')) {
        k = side1.t === 'tree' ? 0.12 : 0.16;
      } else if (side2 && side2.t !== 'ui' && (side2.t === 'wall' || side2.t === 'door' || side2.t === 'tree')) {
        k = side2.t === 'tree' ? 0.07 : 0.09;
      } else if (side3 && side3.t !== 'ui' && (side3.t === 'wall' || side3.t === 'door' || side3.t === 'tree')) {
        k = side3.t === 'tree' ? 0.05 : 0.06;
      }
      // Cedar Hollow: ground hemmed in by trees lies in the canopy's gloom, except where a
      // slanting shaft of sun breaks through on a fine day
      let gloom = 0;
      let shaft = 0;
      if (woods) {
        let n = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const row = tags[y + dy];
          if (row) for (let dx = -2; dx <= 2; dx++) if ((dx || dy) && row[x + dx]?.t === 'tree') n++;
        }
        const g0 = Math.min(1, Math.max(0, (n - 2) / 7));
        gloom = g0 ? Math.max(0, g0 * 0.55 + (blueNoise(wx, wy) - 0.5) * 0.18) : 0;
        if (gloom && sunny) {
          const beam = valueNoise((wx + (sunWest ? -1.6 : 1.6) * wy) / 3.2, wy / 9 + shaftT * 0.03, 155);
          shaft = Math.min(1, Math.max(0, (beam - 0.74) / 0.1));
        }
      }
      const kb = 1 - (1 - k) * (1 - gloom * (1 - shaft));
      if (kb || shaft) {
        const o = out[y][x];
        if (kb >= 0.12 && !tag.ent) {
          shadeCell(o);
          if (kb >= 0.36) shadeCell(o);
        }
        const fgDim = tag.ent || tag.k ? k : kb;
        if (fgDim >= 0.12 && !tag.ent) {
          o.fg = fgDim >= 0.36 ? dimTerrainFg(dimTerrainFg(o.fg)) : dimTerrainFg(o.fg);
        }
        if (shaft > 0.5 && !tag.ent) {
          // a shaft of sun lifts the ground a tone (the colour look) or a grey step (the strict looks)
          if (isGroundWash(o)) Object.assign(o, { bg: GROUND_LIFT[o.ground!] ?? o.bg, wash: 0.62, ground: undefined });
          else o.bg = o.bg === '#000000' ? '#404040' : o.bg === '#404040' ? '#606060' : o.bg;
        }
        // sunlight dapples through the leaves onto the shaded ground (in dense woods, only inside sun shafts)
        if (o.ch === ' ' && sunny && (((!woods || !gloom) && up?.t === 'tree' && hash(wx * 2, wy, 150) < 0.5) || (shaft > 0.4 && hash(wx * 2, wy, 151) < 0.4))) {
          o.ch = '˙';
          o.fg = '#ff9900';
        }
      }
    }
  }

  // ---- drifting cloud shadows on fair days
  const outdoor = !ctx.indoor && ctx.mapName !== 'mine';
  if (outdoor && ctx.weather === 'Sunny' && sky.amb > 0.85 && motion) {
    const tc = Math.floor(t * 2) / 2;
    for (let y = v.y; y < v.y + v.h && y < H; y++) {
      for (let x = v.x; x < v.x + v.w && x < W; x++) {
        const tag = tags[y][x];
        if (!tag || tag.t === 'ui' || tag.ent) continue;
        const n = valueNoise((tag.wx ?? x) / 9 + tc * 0.06, (tag.wy ?? y) / 5 + tc * 0.02, 51);
        if (n > 0.64) {
          const o = out[y][x];
          shadeCell(o);
          if (!o.accent && n > 0.68) o.fg = dimTerrainFg(o.fg);
        }
      }
    }
  }

  // ---- chimney smoke, butterflies, falling leaves, wildlife, water life, hot spring steam
  if (outdoor && motion) {
    chimneys(out, tags, v, t, W, H, ctx.weather);
    critters(out, tags, v, t, W, H, season, ctx.weather, sky.amb);
    wildlife(out, tags, v, t, season, ctx.weather, ctx.mapName, sky.amb);
  }
  if (motion && t > 0) hotSpringSteam(out, tags, v, t, W, H);
  if (outdoor) waterLife(out, tags, v, season, SEA_MAPS.has(ctx.mapName));
  if (outdoor && (ctx.weather === 'Rain' || ctx.weather === 'Typhoon')) {
    for (let y = v.y; y < v.y + v.h && y < H; y++) {
      for (let x = v.x; x < v.x + v.w && x < W; x++) {
        const tag = tags[y][x];
        if (tag && tag.t !== 'ui' && !tag.ent && SHADOW_RECEIVERS.has(tag.t)) {
          if (softLight && (isWashedWater(out[y][x]) || isGroundWash(out[y][x]))) scaleWash(out[y][x], 0.8); // rain dulls water and ground evenly
          else if (blueNoise(tag.wx ?? x, tag.wy ?? y) < 0.45) shadeCell(out[y][x]);
        }
      }
    }
  }

  // ---- weather (outdoor only)
  const outdoorFx = !ctx.indoor && ctx.mapName !== 'mine';
  const w = ctx.weather;
  if (outdoorFx && w !== 'Sunny' && motion) {
    const rain = w === 'Rain' || w === 'Typhoon';
    const dens = w === 'Typhoon' || w === 'Blizzard' ? 0.1 : 0.055;
    const f = Math.floor(t * (rain ? 10 : 4));
    for (let y = v.y; y < v.y + v.h && y < H; y++) {
      for (let x = v.x; x < v.x + v.w && x < W; x++) {
        const tag = tags[y][x];
        if (!tag || tag.t === 'ui' || tag.ent || tag.fishPocket || tag.fixture) continue;
        const open = WALKABLE_OPEN.has(tag.t) || WATERY.has(tag.t) || (tag.k || '').startsWith('soil') || (tag.k || '').startsWith('crop:');
        if (!open) continue;
        const wx = tag.wx ?? x;
        const wy = tag.wy ?? y;
        const o = out[y][x];
        if (rain) {
          const drift = w === 'Typhoon' ? 2 : 1;
          if (hash(wx - f * drift, wy - f, 11) < dens) {
            out[y][x] = { ...o, ch: w === 'Typhoon' ? '─' : '╲', fg: w === 'Typhoon' ? '#00ffff' : '#0066ff', bold: false, glow: undefined, texture: undefined, textureGlyph: undefined };
          } else if (WATERY.has(tag.t) && hash(wx, wy, 30 + (f % 50)) < 0.05) {
            out[y][x] = { ...o, ch: '◦', fg: '#00ffff', bold: false, texture: undefined, textureGlyph: undefined };
          }
        } else {
          const drift = w === 'Blizzard' ? 2 : 0;
          if (hash(wx + f * drift, wy - f, 13) < dens) {
            out[y][x] = { ...o, ch: pick(['·', '*', '∙'], hash(wx, wy, 14)), fg: '#ffffff', bold: w === 'Blizzard', glow: undefined, texture: undefined, textureGlyph: undefined };
          }
        }
      }
    }
  }

  // ---- footprints in snow and sand, birds on fine days
  if (outdoorFx) footprints(out, tags, v, ctx, season);
  if (outdoorFx && w === 'Sunny' && sky.amb > 0.85 && motion) birds(out, tags, v, t);

  // ---- lighting (with lightning flashes in a typhoon)
  let lightMap: Float32Array | null = null;
  const flash = motion && outdoor && ctx.weather === 'Typhoon' && lightning(t);
  if (flash) {
    sky.amb = Math.min(1.1, sky.amb + 0.65);
    sky.tint = '#00ffff';
    sky.tintAmt = 0.25;
  }
  const fireflies = motion && outdoorFx && sky.amb < 0.62 && (season === 0 || season === 1) && w === 'Sunny';
  const FIREFLY = '#ff9900';
  // Lighthouse Point: at night and in storms the lighthouse window turns a beam over the sea
  const beamOn = outdoor && ctx.mapName === 'point' && (sky.windowsLit || w === 'Typhoon' || w === 'Blizzard');
  let beacon: [number, number] | null = null;
  if (sky.amb < 0.999 || flash) {
    const lights: Light[] = [];
    for (let y = v.y; y < v.y + v.h && y < H; y++) {
      for (let x = v.x; x < v.x + v.w && x < W; x++) {
        const tag = tags[y][x];
        if (!tag || tag.t === 'ui') continue;
        if (tag.ent === 'player' && sky.lanterns) lights.push({ x, y, r: ctx.mapName === 'mine' ? 8 : 10, col: hexToRgb('#ff9900'), k: 1.15 });
        if (tag.ent === 'wisp') lights.push({ x, y, r: 5.5, col: hexToRgb(toStrictIsotope(pal(buf[y][x][1]))), k: 0.9 });
        const pane = tag.t === 'wall' && tag.k === 'deco' && tag.dch === '=';
        if (pane && beamOn && !beacon) {
          beacon = [x, y];
          lights.push({ x, y, r: 6, col: hexToRgb('#ffffff'), k: 1 });
        } else if (sky.windowsLit && pane && windowLit(ctx.minutes, tag.wx ?? x, tag.wy ?? y)) lights.push({ x, y, r: 3.4, col: hexToRgb('#ff9900'), k: 0.75 });
        if (sky.windowsLit && tag.t === 'door' && !tag.ent) lights.push({ x, y, r: 4, col: hexToRgb('#ff9900'), k: 0.8 });
        if (tag.t === 'fireplace') lights.push({ x, y, r: 5, col: hexToRgb('#ff9900'), k: 0.8 });
        if (sky.windowsLit && (tag.t === 'farm_lamp' || tag.t === 'farm_shell_lamp' || tag.t === 'town_lantern')) {
          const gold = tag.t === 'town_lantern' && ctx.townRank === 'S';
          const shell = tag.t === 'farm_shell_lamp';
          lights.push({ x, y, r: gold ? 7.5 : 6, col: hexToRgb(gold ? '#ffffff' : shell ? '#00ffff' : '#ff9900'), k: gold ? 1.05 : 0.9 });
        }
        if (tag.t === 'mwall' && isTorch(F, x, y, tag)) lights.push({ x, y: y + 1, r: 5, col: hexToRgb('#ff9900'), k: 0.85 });
      }
    }
    // Task 85: Lantern-chain dusk illumination — nearby lamps bridge warm light halos across dusk trails
    if (sky.windowsLit) {
      const lampLights = lights.filter((L) => L.r >= 6 && L.r <= 7.5);
      for (let i = 0; i < lampLights.length; i++) {
        for (let j = i + 1; j < lampLights.length; j++) {
          const a = lampLights[i];
          const b = lampLights[j];
          const d = Math.hypot((a.x - b.x) * 0.5, a.y - b.y);
          if (d > 1.5 && d <= 6.5) {
            lights.push({
              x: Math.round((a.x + b.x) / 2),
              y: Math.round((a.y + b.y) / 2),
              r: 4.5,
              col: a.col,
              k: 0.65,
            });
          }
        }
      }
    }
    lightMap = new Float32Array(W * H);
    const beamA = Math.PI / 4 + (motion ? (Math.floor(t * 12) / 12 / BEAM_PERIOD) * Math.PI * 2 : 0);
    const beamCos = Math.cos(beamA);
    const beamSin = Math.sin(beamA);
    const vignette = flash ? 0 : Math.max(0, 0.8 - sky.amb) * 0.6;
    const LS = new Float32Array(W * H);
    // cells a pool would reach but a wall shades (soft light keeps the pool's glow off them)
    const shaded = softLight ? new Uint8Array(W * H) : null;
    for (const L of lights) {
      // soft light holds the pool's reach steady (the blooms carry the flicker), so the feathered
      // edge of a pool never shimmers cell by cell
      const flick = softLight ? 1 : 0.9 + 0.1 * Math.sin(Math.floor(F.t * 8) * 0.9 + L.x * 1.7 + L.y * 2.3);
      const y0 = Math.max(v.y, Math.floor(L.y - L.r));
      const y1 = Math.min(v.y + v.h, H, Math.ceil(L.y + L.r) + 1);
      const x0 = Math.max(v.x, Math.floor(L.x - L.r * 2));
      const x1 = Math.min(v.x + v.w, W, Math.ceil(L.x + L.r * 2) + 1);
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const dx = (x - L.x) * 0.5;
          const dy = y - L.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d >= L.r) continue;
          const reach = lightReach(tags, L.x, L.y, x, y);
          if (reach <= 0) {
            if (shaded) shaded[y * W + x] = 1;
            continue;
          }
          const k = (1 - d / L.r) ** 1.1 * L.k * flick * reach;
          LS[y * W + x] += k;
        }
      }
    }
    if (softLight && !flash) {
      for (const L of lights) {
        if (L.x < v.x || L.y < v.y || L.x >= v.x + v.w || L.y >= v.y + v.h || L.y >= H || L.x >= W) continue;
        // small wall lights (windows, doors) sit close together on a facade: keep their pools fainter
        setPool(out[L.y][L.x], rgbToHex(L.col), L.r, (L.r < 5 ? 0.11 : 0.15) * L.k);
      }
    }
    for (let y = v.y; y < v.y + v.h && y < H; y++) {
      for (let x = v.x; x < v.x + v.w && x < W; x++) {
        const tag = tags[y][x];
        if (!tag || tag.t === 'ui') continue;
        const o = out[y][x];
        const li = y * W + x;
        let ls = LS[li];
        const bn = blueNoise(tag.wx ?? x, tag.wy ?? y);
        if (ls > 0) {
          const f = Math.max(0, 1 + (bn - 0.5) * 0.3);
          ls *= f;
        }
        lightMap[li] = ls;
        if (shaded && shaded[li] && LS[li] <= 0) o.dark = true;

        // soft light feathers the edge of a pool with blue noise, so the dim/bright boundary has no ring
        // water instead fades its dimming in with the light (below), so it needs no feathering
        const litHere = softLight && !isWashedWater(o) ? ls >= 0.12 + bn * 0.22 : ls >= 0.12;
        const waterLit = Math.min(1, ls / 0.12);
        if (flash) {
          if (o.bg === '#000000' && bn < 0.55) o.bg = '#3300ff';
          else if (o.bg === '#404040') o.bg = '#606060';
        } else if (softLight && litHere) {
          // the canvas pool carries the light; the cell keeps its own colours
        } else if (!softLight && ls >= 0.12) {
          // Strict-16 dithered lantern/window light pool (never emits #0066ff bg in isotope mode)
          const watery = WATERY.has(tag.t);
          if (!watery) {
            if (ls >= 0.68) {
              o.bg = o.bg === '#808080' ? '#808080' : '#606060';
            } else if (ls >= 0.28 || (ls - 0.10) * 4.2 > bn) {
              if (o.bg === '#000000' || o.bg === '#3300ff') o.bg = '#404040';
            }
          } else if (ls >= 0.35 && o.bg === '#000000') {
            o.bg = '#3300ff';
          }
        } else if (sky.amb < 0.78 && tag.ent !== 'player') {
          const ground = isGroundWash(o); // the ground is dimmed smoothly below, never stepped or dithered
          if (sky.amb < 0.45) {
            if (ground) { /* relit below */ } else if (o.bg === '#404040') o.bg = '#000000';
            else if (o.bg === '#606060' || o.bg === '#808080') o.bg = '#404040';
            else if (isWashedWater(o)) scaleWash(o, 0.55 + 0.45 * waterLit);
            else if (o.bg === '#3300ff' && bn < 0.65) o.bg = '#000000';
            if (!o.accent && !tag.ent) {
              if (o.fg === '#404040') o.fg = '#000000';
              else if (o.fg === '#606060' || o.fg === '#808080') o.fg = '#404040';
              else if (o.fg === '#c0c0c0' || o.fg === '#d0d0d0' || o.fg === '#e0e0e0' || o.fg === '#ffffff') o.fg = '#808080';
              else if (o.fg === '#00ffff') o.fg = '#0066ff';
              // soft light: one even night shade, not a speckle of indigo and charcoal
              else if (o.fg !== '#000000') o.fg = softLight ? '#404040' : bn < 0.5 ? '#3300ff' : '#404040';
            }
          } else if (ground) {
            // relit below
          } else if (softLight && isWashedWater(o)) {
            // dusk on water is one even dimming, not a dither of light and dark cells
            const f = 0.6 + 0.4 * (sky.amb - 0.45) / 0.33;
            scaleWash(o, f + (1 - f) * waterLit);
          } else if (bn > sky.amb) {
            shadeCell(o);
            if (!o.accent && !tag.ent && o.fg === '#404040') o.fg = '#000000';
          }
        }

        // the ground's wash follows the sky and the lamps: one smooth dimming, brightened near a light
        if (isGroundWash(o)) {
          const f = Math.min(1, Math.max(GROUND_NIGHT / GROUND_DAY, sky.amb + ls * 0.8));
          if (f < 1) scaleWash(o, f);
        }

        // the rim of each light pool fades out through ':' and '.' (an ASCII gradient)
        if (!softLight && ls > 0.04 && ls < 0.32 && o.ch === ' ' && SHADOW_RECEIVERS.has(tag.t) && !tag.ent && bn < 0.45) {
          o.ch = ls < 0.14 ? '.' : ':';
          o.fg = '#ff9900';
        }
        if (vignette > 0 && !litHere && ls < 0.18 && !tag.ent) {
          const nx = (x - (v.x + v.w / 2)) / (v.w / 2);
          const ny = (y - (v.y + v.h / 2)) / (v.h / 2);
          const d = Math.sqrt(nx * nx + ny * ny) / 1.25;
          const k = Math.max(0, Math.min(1, (d - 0.5) / 0.5 + (bn - 0.5) * 0.18)) * vignette;
          if (softLight && (isWashedWater(o) || isGroundWash(o))) {
            if (k > 0) scaleWash(o, 1 - 0.45 * k); // the vignette deepens water and ground smoothly toward the edges
          } else if (k > 0.25) {
            shadeCell(o);
            if (!o.accent && (o.fg === '#404040' || o.fg === '#3300ff')) o.fg = '#000000';
          }
        }
        if (beacon) {
          // a cone that widens away from the window, strongest on the water and the shore
          const bx = (x - beacon[0]) * 0.5;
          const by = y - beacon[1];
          const along = bx * beamCos + by * beamSin;
          const across = Math.abs(by * beamCos - bx * beamSin);
          const half = along * BEAM_SPREAD + 0.6;
          const surface = WATERY.has(tag.t) ? 1 : GROUND.has(tag.t) || tag.t === 'cliff' || tag.t === 'bridge' ? 0.55 : 0;
          if (surface && along > 1 && along < BEAM_R && across < half) {
            const kb = surface * (1 - across / half) ** 0.7 * (1 - along / BEAM_R) ** 0.6;
            if (kb > 0.18) {
              o.bg = kb > 0.52 ? '#606060' : '#404040';
              o.fg = '#ffffff';
            }
            if (tag.t === 'pond' && kb > 0.3) {
              o.ch = '✦'; // a tide pool flashes as the beam passes
              o.fg = '#ffffff';
              o.bold = true;
            }
          }
        }
        const beaconHere = !!beacon && beacon[0] === x && beacon[1] === y;
        if ((sky.windowsLit || beaconHere) && tag.t === 'wall' && tag.k === 'deco' && tag.dch === '=') {
          if (beaconHere || windowLit(ctx.minutes, tag.wx ?? x, tag.wy ?? y)) {
            o.fg = beaconHere ? '#ffffff' : '#ff9900';
            o.bg = '#000000';
            o.glow = '#ff9900';
            o.glowR = beaconHere ? 14 : 10;
            o.accent = true;
          } else {
            // that household has gone to bed: dark glass
            o.fg = '#404040';
            o.bg = '#000000';
            o.glow = undefined;
            o.accent = false;
          }
        }
        if (fireflies && tag.t === 'grass' && !tag.ent) {
          const wx = tag.wx ?? x;
          const wy = tag.wy ?? y;
          if (hash(wx, wy, 77) < 0.03 && hash(wx, wy, 78 + (Math.floor(t * 1.5) % 40)) > 0.35) {
            o.ch = '·';
            o.fg = FIREFLY;
            o.bold = true;
            o.glow = FIREFLY;
            o.glowR = 8;
            o.accent = true;
          }
        } else if (
          motion &&
          outdoorFx &&
          (sky.amb < 0.78 || ctx.minutes < 450) &&
          (tag.t === 'grass' || tag.t === 'field') &&
          !tag.ent &&
          !tag.k
        ) {
          const wx = tag.wx ?? x;
          const wy = tag.wy ?? y;
          const nearWaterOrTree = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => {
            const nt = tags[y + dy]?.[x + dx];
            return !!nt && (WATERY.has(nt.t) || nt.t === 'tree');
          });
          const spookyMoon = ctx.moonPhase === 'veil_moon' || ctx.moonPhase === 'harvest_moon';
          const chance = nearWaterOrTree ? (spookyMoon ? 0.036 : 0.022) : (spookyMoon && sky.amb < 0.72 ? 0.018 : 0);
          if (chance > 0 && hash(wx, wy, 191) < chance && hash(wx, wy, 193 + (Math.floor(t * 1.1) % 36)) > 0.45) {
            const mistCol = ctx.moonPhase === 'veil_moon' ? '#cc00ff' : nearWaterOrTree && ctx.minutes < 450 ? '#00ffff' : '#ff9900';
            o.ch = hash(wx, wy, 197) > 0.68 ? '∘' : '·';
            o.fg = mistCol;
            o.bold = false;
            o.glow = mistCol;
            o.glowR = 4;
            o.accent = true;
          }
        }
      }
    }
  }
  // ---- indoor atmosphere: daytime slanted sunbeams & cozy nighttime room lamps
  if (ctx.indoor && ctx.mapName !== 'mine') {
    const indoorLit = indoorAtmosphere(out, tags, v, W, H, ctx, motion ? t : 0, softLight);
    if (indoorLit) lightMap = indoorLit;
  }
  // ---- reflections in calm water (after lighting, so lit windows reflect too)
  if (outdoor && ctx.weather === 'Sunny') reflections(out, tags, v, t, W, H);
  shoreFoam(out, tags, v, W, H, motion ? t : 0, softLight);
  connectedBorders(out, tags, v, W, H, ctx.toolTier ?? 0);
  if (ctx.fx?.length) drawFx(out, ctx.fx, v, W, H, motion);
  // the soft look borrows the margin after the focus pool, so it continues the world as drawn
  // (a river thinned toward the edges stays thin past them, instead of brightening into end caps)
  if (!ctx.indoor) { if (!softLight) worldMargin(out, tags, buf, v, ctx.divX, ctx.divY, boxes); }
  else if (ctx.mapName !== 'mine') indoorFrame(out, tags, buf, v, ctx.divX, ctx.divY, boxes);
  if (palette === 'isotope' && !scr.highContrast) {
    applyFocusPool(out, tags, v, W, H, !!ctx.indoor, lightMap, boxes);
    if (!ctx.indoor) worldMargin(out, tags, buf, v, ctx.divX, ctx.divY, boxes, true);
    applyBreathingHalos(out, tags, v, W, H, boxes);
    applyLightBlooms(out, tags, v, W, H, ctx, sky, F, boxes, beacon, motion ? t : 0);
  }

  const tod = toneFor(ctx.minutes, ctx.weather, !!ctx.indoor, ctx.mapName);
  if (palette !== 'isotope') {
    const base = palette === 'duotone' ? (ctx.indoor ? WARM_TONE : SEASON_TONES[season]) : null;
    monochrome(out, boxes, { ...tod, light: lightMap, tags, base });
  }
  if (ctx.wipe && motion && t > 0) applyWipe(out, v, W, H, ctx.wipe);
  if (ctx.step && motion) applyStep(out, ctx.step, t, W, H);
  decorateBoxes(out, boxes, W, H, t);
  if (softLight) calmFills(out, tags, boxes);
  if (scr.highContrast) {
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const c = out[y][x];
        c.bloom = undefined;
        c.pool = undefined;
        c.wash = undefined;
        c.dark = undefined;
        const tg = tags[y]?.[x];
        const isUi = !tg || tg.t === 'ui';
        if (isUi && c.ch !== ' ') {
          c.bg = '#000000';
          c.fg = c.fg === '#000000' || c.fg === '#404040' || c.fg === '#606060' ? '#ffffff' : toStrictIsotope(c.fg);
          c.bold = true;
        } else if (tg?.ent || c.accent) {
          c.fg = c.fg === '#000000' || c.fg === '#404040' ? '#ffffff' : toStrictIsotope(c.fg);
          c.bold = true;
        }
      }
    }
  }
  if (palette === 'isotope' && !scr.highContrast) snapWorldFrame(out, tags, boxes, !!F.theme.snow);
  else snapStrictIsotopeFrame(out);
  return out;
}

// A short trail of where the player has been, per map (the renderer's only state).
const trail: { map: string; wx: number; wy: number }[] = [];
export function resetTrail() {
  trail.length = 0;
}

function footprints(out: OutCell[][], tags: (CellTag | null)[][], v: RenderCtx['view'], ctx: RenderCtx, season: number) {
  let p: [number, number, number, number] | null = null;
  for (let y = v.y; y < v.y + v.h && !p && y < tags.length; y++) {
    for (let x = v.x; x < v.x + v.w && x < tags[y].length; x++) {
      const tg = tags[y][x];
      if (tg?.ent === 'player') { p = [x, y, tg.wx ?? x, tg.wy ?? y]; break; }
    }
  }
  if (!p) return;
  const [px, py, pwx, pwy] = p;
  const last = trail[trail.length - 1];
  if (last && last.map !== ctx.mapName) trail.length = 0;
  if (!last || last.map !== ctx.mapName || last.wx !== pwx || last.wy !== pwy) {
    trail.push({ map: ctx.mapName, wx: pwx, wy: pwy });
    if (trail.length > 16) trail.shift();
  }
  for (let i = 0; i < trail.length - 1; i++) {
    const s = trail[i];
    const x = px + (s.wx - pwx);
    const y = py + (s.wy - pwy);
    if (y < v.y || y >= v.y + v.h || x < v.x || x >= v.x + v.w) continue;
    const tg = tags[y][x];
    if (!tg || tg.wx !== s.wx || tg.wy !== s.wy || tg.ent || tg.k) continue;
    if (!((season === 3 && GROUND.has(tg.t)) || tg.t === 'sand')) continue;
    const o = out[y][x];
    const fresh = (i + 1) / trail.length; // older prints fade
    const fg = o.bg === '#808080' ? '#e0e0e0' : fresh > 0.55 ? '#c0c0c0' : '#808080';
    out[y][x] = { ...o, ch: ':', fg, bold: true, glow: undefined };
  }
}

/** Now and then a small flock crosses the map in a V. */
function birds(out: OutCell[][], tags: (CellTag | null)[][], v: RenderCtx['view'], t: number) {
  const period = 40;
  const n = Math.floor(t / period);
  const p = (t - n * period) / 16; // a crossing takes 16 s
  if (p > 1 || hash(n, 3, 130) > 0.65) return;
  const count = 3 + Math.floor(hash(n, 4, 131) * 3);
  const y0 = v.y + 1 + Math.floor(hash(n, 5, 132) * v.h * 0.5);
  const dir = hash(n, 6, 133) < 0.5 ? 1 : -1;
  const lead = dir > 0 ? v.x - 8 + p * (v.w + 16) : v.x + v.w + 8 - p * (v.w + 16);
  for (let i = 0; i < count; i++) {
    const rank = Math.ceil(i / 2);
    const x = Math.round(lead - dir * rank * 2);
    const y = y0 + Math.round(p * 3) + (i === 0 ? 0 : i % 2 ? -rank : rank);
    const tg = tags[y]?.[x];
    if (!tg || tg.t === 'ui' || tg.ent) continue;
    const flap = Math.floor(t * 5 + i) % 2 === 0;
    out[y][x] = { ...out[y][x], ch: flap ? 'v' : 'ˇ', fg: '#e0e0e0', bold: true, glow: undefined };
  }
}

/** Mark water cells that touch land so the painter can draw a thin foam line on that side. */
function shoreFoam(out: OutCell[][], tags: (CellTag | null)[][], v: RenderCtx['view'], W: number, H: number, t: number, softLook = false) {
  const T = Math.floor(t * 3) / 3;
  const land = (n: CellTag | null | undefined) => !!n && n.t !== 'ui' && !WATERY.has(n.t) && n.t !== 'bridge' && n.t !== 'void';
  for (let y = v.y; y < v.y + v.h && y < H; y++) {
    for (let x = v.x; x < v.x + v.w && x < W; x++) {
      const tg = tags[y][x];
      if (!tg || !WATERY.has(tg.t)) continue;
      let m = 0;
      if (land(tags[y - 1]?.[x])) m |= 1;
      if (land(tags[y][x + 1])) m |= 2;
      if (land(tags[y + 1]?.[x])) m |= 4;
      if (land(tags[y][x - 1])) m |= 8;
      if (!m || m === 15) continue; // a lone tide pool gets no foam box
      const lap = 0.5 + 0.5 * Math.sin(T * 2.2 + (tg.wx ?? x) * 0.8 + (tg.wy ?? y) * 1.3);
      if (lap < 0.16) continue;
      const o = out[y][x];
      o.foam = m;
      if (softLook) {
        // one white line whose strength follows the lap: the shore breathes rather than being drawn round
        o.foamCol = '#ffffff';
        o.foamA = 0.12 + 0.4 * lap;
      } else {
        o.foamCol = lap > 0.72 ? '#ffffff' : lap > 0.42 ? '#00ffff' : '#0066ff';
      }
    }
  }
  // the same thin edge line, fainter, gives paths a stone kerb where they meet grass or soil
  const soft = (n: CellTag | null | undefined) => !!n && (n.t === 'grass' || n.t === 'flower' || n.t === 'field');
  for (let y = v.y; y < v.y + v.h && y < H; y++) {
    for (let x = v.x; x < v.x + v.w && x < W; x++) {
      const tg = tags[y][x];
      if (!tg || tg.t !== 'path') continue;
      let m = 0;
      if (soft(tags[y - 1]?.[x])) m |= 1;
      if (soft(tags[y][x + 1])) m |= 2;
      if (soft(tags[y + 1]?.[x])) m |= 4;
      if (soft(tags[y][x - 1])) m |= 8;
      if (!m) continue;
      const o = out[y][x];
      o.foam = m;
      o.foamCol = o.bg === '#404040' ? '#c0c0c0' : '#808080';
    }
  }
}

/**
 * A map narrower or shorter than its window leaves a margin. Instead of a hard black frame,
 * the world's edge carries on into the dark: each margin cell borrows a cell from the map's
 * outer band (so a treeline stays a forest and a road keeps going), dimmer and sparser with
 * distance. Dialogs over the margin are left alone.
 */
function worldMargin(out: OutCell[][], tags: (CellTag | null)[][], buf: Cell[][], v: RenderCtx['view'], divX: number, divY: number, boxes: Screen['boxes'], soft = false) {
  if (v.w < 2 || v.h < 2) return;
  const x1 = v.x + v.w - 1;
  const y1 = v.y + v.h - 1;
  const inBox = (x: number, y: number) => inAnyBox(boxes, x, y);
  for (let y = 1; y < Math.min(divY, out.length); y++) {
    for (let x = 0; x < Math.min(divX, out[y].length); x++) {
      if (x >= v.x && x <= x1 && y >= v.y && y <= y1) continue;
      if (tags[y][x] || buf[y][x][0] !== ' ' || inBox(x, y)) continue;
      const ex = x < v.x ? v.x - x : x > x1 ? x - x1 : 0;
      const ey = y < v.y ? v.y - y : y > y1 ? y - y1 : 0;
      const d = Math.max(ex, ey * 2); // rows are about twice as tall as columns are wide
      const fade = 0.4 + d * 0.07;
      if (fade >= 0.97) continue;
      const j = hash(x, y, 210) < 0.5 ? 0 : 1;
      const n = Math.floor(hash(x, y, 211) * 3) - 1;
      const sx = x < v.x ? v.x + j : x > x1 ? x1 - j : Math.max(v.x, Math.min(x1, x + n));
      const sy = y < v.y ? v.y + j : y > y1 ? y1 - j : Math.max(v.y, Math.min(y1, y + n));
      const src = out[sy][sx];
      const st = tags[sy][sx];
      const sparse = blueNoise(x, y) < (d - 1) * 0.15;
      const ch = !st || st.ent || sparse ? ' ' : src.ch;
      const fg = ch === ' '
        ? '#000000'
        : fade < 0.55
          ? toStrictIsotope(src.fg)
          : fade < 0.78
            ? soft ? '#606060' : '#3300ff'
            : '#404040';
      const bg = src.bg === '#000000' || sparse
        ? '#000000'
        : fade < 0.55
          ? src.bg
          : fade < 0.78 && src.bg !== '#404040'
            ? '#404040'
            : '#000000';
      // washed water and ground carry their wash into the margin and thin out, instead of turning solid
      const ground = soft && src.ground !== undefined && src.wash !== undefined && src.bg === src.ground;
      const wash = soft && src.wash !== undefined && (ground || (bg !== '#000000' && !sparse))
        ? Math.round(src.wash * Math.max(0, (0.97 - fade) / 0.57) * 100) / 100
        : undefined;
      const thin = wash !== undefined && wash > 0.02;
      out[y][x] = {
        ch,
        fg,
        bg: wash !== undefined ? (thin ? src.bg : '#000000') : bg,
        ...(thin ? { wash } : {}),
        ...(thin && ground ? { ground: src.ground } : {}),
        bold: false,
        seed: hash(x, y, 213),
        ...(st ? { marginOf: st } : {}),
      };
    }
  }
}

/**
 * Ornate royal-indigo & cyan-jewel diorama cartouche around compact indoor rooms,
 * echoing the opening title screen's jewel framing on wide desktop viewports.
 */
function indoorFrame(
  out: OutCell[][],
  tags: (CellTag | null)[][],
  buf: Cell[][],
  v: RenderCtx['view'],
  divX: number,
  divY: number,
  boxes: Screen['boxes'],
) {
  if (v.w < 2 || v.h < 2) return;
  const maxX = Math.min(divX, out[0]?.length ?? 0);
  const maxY = Math.min(divY, out.length);
  if (v.w >= maxX - 3 && v.h >= maxY - 2) return;
  const inBox = (x: number, y: number) => inAnyBox(boxes, x, y);
  const x0 = v.x;
  const y0 = v.y;
  const x1 = v.x + v.w - 1;
  const y1 = v.y + v.h - 1;

  const fx0 = x0 - 2;
  const fy0 = y0 - 1;
  const fx1 = x1 + 2;
  const fy1 = y1 + 1;
  if (fx0 < 0 || fy0 < 1 || fx1 >= maxX || fy1 >= maxY) return;

  const setFrame = (x: number, y: number, ch: string, fg: string, bold = false) => {
    if (x < 0 || y < 1 || x >= maxX || y >= maxY) return;
    if (tags[y][x] || buf[y][x][0] !== ' ' || inBox(x, y)) return;
    out[y][x] = { ch, fg, bg: '#000000', bold, ui: true };
  };

  const midX = Math.floor((fx0 + fx1) / 2);
  const midY = Math.floor((fy0 + fy1) / 2);
  const wide = fx1 - fx0 >= 16;
  const tall = fy1 - fy0 >= 8;

  const ROOM_RAIL = '#3300ff';
  for (let x = fx0 + 1; x < fx1; x++) {
    if (wide && x === midX) {
      setFrame(x, fy0, '❖', FENCE_POST, true);
      setFrame(x, fy1, '❖', FENCE_POST, true);
    } else if ((x - fx0) % FENCE_PITCH === 0 && x > fx0 + 2 && x < fx1 - 2 && (!wide || Math.abs(x - midX) > 2)) {
      setFrame(x, fy0, '╪', FENCE_POST);
      setFrame(x, fy1, '╪', FENCE_POST);
    } else {
      setFrame(x, fy0, '═', ROOM_RAIL);
      setFrame(x, fy1, '═', ROOM_RAIL);
    }
  }
  for (let y = fy0 + 1; y < fy1; y++) {
    if (tall && y === midY) {
      setFrame(fx0, y, '◈', FENCE_POST, true);
      setFrame(fx1, y, '◈', FENCE_POST, true);
    } else {
      setFrame(fx0, y, '║', ROOM_RAIL);
      setFrame(fx1, y, '║', ROOM_RAIL);
    }
  }
  setFrame(fx0, fy0, '╭', FENCE_POST);
  setFrame(fx1, fy0, '╮', FENCE_POST);
  setFrame(fx0, fy1, '╰', FENCE_POST);
  setFrame(fx1, fy1, '╯', FENCE_POST);
}

const FOCUS_EXEMPT_TILES = new Set(['door', 'tv', 'fireplace', 'lamp', 'farm_lamp', 'farm_shell_lamp', 'town_lantern', 'bed', 'cal', 'clock', 'record_player', 'kitchen', 'pocket_seam', 'pocket_geode', 'pocket_moss', 'up', 'down', 'exit']);
const HALO_SURFACES = new Set(['grass', 'floor', 'rug', 'field', 'path', 'sand']);

/**
 * Brogue-style focus-pool lighting falloff: keeps full Base16 Isotope vibrancy around
 * the player, villagers, doorways, and warm light fixtures while gently stepping distant
 * peripheral terrain and far walls down into calm Isotope greys (#808080 -> #606060 -> #404040).
 */
function applyFocusPool(
  out: OutCell[][],
  tags: (CellTag | null)[][],
  v: RenderCtx['view'],
  W: number,
  H: number,
  indoor: boolean,
  lightMap: Float32Array | null,
  boxes: Screen['boxes'],
) {
  const anchors: { x: number; y: number; rx: number; ry: number }[] = [];
  let hasPlayer = false;
  const rxP = indoor ? 9 : 19;
  const ryP = indoor ? 6 : 10;
  for (let y = v.y; y < v.y + v.h && y < H; y++) {
    for (let x = v.x; x < v.x + v.w && x < W; x++) {
      const tg = tags[y][x];
      if (!tg || tg.t === 'ui') continue;
      if (tg.ent === 'player') {
        hasPlayer = true;
        anchors.push({ x, y, rx: rxP, ry: ryP });
      } else if (
        tg.ent === 'npc' ||
        tg.t === 'door' ||
        tg.t === 'tv' ||
        tg.t === 'fireplace' ||
        tg.t === 'lamp' ||
        tg.t === 'farm_lamp' ||
        tg.t === 'farm_shell_lamp' ||
        tg.t === 'town_lantern' ||
        (tg.k === 'deco' && tg.dch === '=')
      ) {
        anchors.push({ x, y, rx: indoor ? 6 : 8, ry: indoor ? 4 : 5 });
      }
    }
  }
  if (!hasPlayer) return;

  const calmMid = (hex: string): string =>
    hex === '#000000' || hex === '#404040'
      ? hex
      : hex === '#606060'
        ? '#404040'
        : hex === '#808080'
          ? '#606060'
          : hex === '#3300ff' || hex === '#0066ff'
            ? '#606060'
            : '#808080';

  const calmFar = (hex: string): string =>
    hex === '#000000' || hex === '#404040'
      ? hex
      : hex === '#606060' || hex === '#3300ff'
        ? '#404040'
        : '#606060';

  const inBox = (x: number, y: number) => inAnyBox(boxes, x, y);
  const y0 = indoor ? Math.max(1, v.y - 1) : v.y;
  const y1 = indoor ? Math.min(H, v.y + v.h + 1) : Math.min(H, v.y + v.h);
  const x0 = indoor ? Math.max(0, v.x - 2) : v.x;
  const x1 = indoor ? Math.min(W, v.x + v.w + 2) : Math.min(W, v.x + v.w);

  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (inBox(x, y)) continue;
      const tg = tags[y]?.[x];
      const o = out[y][x];
      // Soften far indoor cartouche rails ('═' / '║') while preserving pinpoint cyan clasps & corners
      if (!tg) {
        if (indoor && o.ui && (o.ch === '═' || o.ch === '║')) {
          let dMin = 99;
          for (const a of anchors) {
            const d = Math.hypot((x - a.x) / a.rx, (y - a.y) / a.ry);
            if (d < dMin) dMin = d;
          }
          if (dMin > 1.25) o.fg = '#404040';
          else if (dMin > 0.92) o.fg = '#606060';
        }
        continue;
      }
      if (
        tg.t === 'ui' ||
        tg.ent ||
        tg.cropName ||
        tg.fishPocket ||
        tg.fixture ||
        tg.k?.startsWith('obj:forage') ||
        FOCUS_EXEMPT_TILES.has(tg.t) ||
        o.aoeCol
      ) {
        continue;
      }
      let dMin = 99;
      for (const a of anchors) {
        const d = Math.hypot((x - a.x) / a.rx, (y - a.y) / a.ry);
        if (d < dMin) dMin = d;
      }
      // washed water thins smoothly with distance (no noise, no ring, no lit islands), so a
      // river reads as one surface fading away from you instead of a patchwork of cells
      const washed = o.wash !== undefined && o.bg === '#3300ff';
      if (washed) {
        const k = Math.max(0, Math.min(1, (dMin - 1) / 0.6));
        const far = Math.min(o.wash!, 0.14);
        o.wash = Math.round((o.wash! + (far - o.wash!) * k) * 100) / 100;
      }
      if (lightMap && lightMap[y * W + x] >= 0.14) continue;

      const d = dMin + (blueNoise(tg.wx ?? x, tg.wy ?? y) - 0.5) * 0.24;
      if (d <= 1.0) continue;

      if (d > 1.48) {
        o.fg = calmFar(o.fg);
        if (!washed && o.bg !== '#000000') o.bg = o.bg === '#3300ff' ? '#000000' : '#404040';
        o.bold = false;
        o.glow = undefined;
        o.detail = undefined;
      } else {
        o.fg = calmMid(o.fg);
        if (o.bg === '#3300ff' && !WATERY.has(tg.t)) o.bg = '#000000';
        o.bold = false;
        o.glow = undefined;
        if (o.detail) o.detail = { ch: o.detail.ch, fg: '#606060' };
      }
    }
  }
}

/**
 * 1-cell dark breathing halos around focal entities and glowing fixtures so vivid
 * Base16 Isotope sprites never clash directly against neighboring saturated tiles.
 */
function applyBreathingHalos(
  out: OutCell[][],
  tags: (CellTag | null)[][],
  v: RenderCtx['view'],
  W: number,
  H: number,
  boxes: Screen['boxes'],
) {
  const inBox = (x: number, y: number) => inAnyBox(boxes, x, y);
  const foci: [number, number][] = [];
  for (let y = v.y; y < v.y + v.h && y < H; y++) {
    for (let x = v.x; x < v.x + v.w && x < W; x++) {
      const tg = tags[y][x];
      if (!tg || tg.t === 'ui') continue;
      if (tg.ent === 'player' || tg.ent === 'npc' || tg.t === 'door' || tg.t === 'tv' || tg.t === 'fireplace' || tg.t === 'lamp') {
        foci.push([x, y]);
      }
    }
  }
  if (!foci.length) return;

  for (const [fx, fy] of foci) {
    const center = out[fy][fx];
    const cTag = tags[fy][fx];
    if (cTag && !WATERY.has(cTag.t) && !center.aoeCol && !inBox(fx, fy) && (center.bg === '#3300ff' || center.bg === '#0066ff')) {
      center.bg = '#000000';
    }
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = fx + dx;
        const ny = fy + dy;
        if (nx < v.x || ny < v.y || nx >= v.x + v.w || ny >= v.y + v.h || nx >= W || ny >= H) continue;
        if (inBox(nx, ny)) continue;
        const nt = tags[ny][nx];
        if (!nt || nt.t === 'ui' || nt.ent || nt.cropName || nt.fixture || nt.fishPocket || nt.k?.startsWith('obj:forage')) continue;
        if (!HALO_SURFACES.has(nt.t)) continue;
        const no = out[ny][nx];
        if (no.aoeCol) continue;
        if (no.bg === '#3300ff' || no.bg === '#0066ff') no.bg = '#000000';
        if ((nt.t === 'rug' || nt.t === 'floor') && (no.fg === '#ff0099' || no.fg === '#3300ff')) {
          no.fg = '#404040';
        }
      }
    }
  }
}

/** Saturated Isotope hues that read as a slab when used as a whole cell's background. */
const CHROMA_BG = new Set(['#3300ff', '#0066ff', '#cc00ff', '#ff0099', '#ff0000', '#33ff00', '#00ffff', '#ff9900']);

/**
 * Soft look: any world cell still filled with a saturated hue (sign plaques, previews, highlights,
 * flashes) is laid down as a wash over black, so colour tints the ground instead of blocking it out.
 * The aimed tile keeps a stronger wash so it still reads at a glance. HUD and dialog cells are untouched.
 */
function calmFills(out: OutCell[][], tags: (CellTag | null)[][], boxes: Screen['boxes']) {
  for (let y = 0; y < out.length; y++) {
    for (let x = 0; x < out[y].length; x++) {
      const o = out[y][x];
      const tg = tags[y]?.[x];
      if (o.ui || !tg || tg.t === 'ui' || o.wash !== undefined || !CHROMA_BG.has(o.bg)) continue;
      if (inAnyBox(boxes, x, y)) continue;
      // Keep faced-tile highlight gentle so it reads as a soft reticle wash rather than a solid purple block
      o.wash = tg.hl ? 0.24 : 0.42;
    }
  }
}

/** Largest light pool radius in rows; drawFrame and frameDirtyRect size their margins from it. */
export const POOL_MAX_R = 10;

/**
 * Give a cell a wide, faint light pool (soft-light look). A cell keeps the strongest pool offered;
 * colour is snapped to the strict palette, radius and alpha are quantised so a pool only repaints
 * when it really changes.
 */
function setPool(o: OutCell, col: string, r: number, a: number) {
  if (o.ui) return;
  const qa = Math.round(Math.max(0.04, Math.min(0.26, a)) * 100) / 100;
  const qr = Math.round(Math.max(1.5, Math.min(POOL_MAX_R, r)) * 2) / 2;
  if (!o.pool || qa > o.pool.a) o.pool = { col: toStrictIsotope(col), r: qr, a: qa };
}

/**
 * Assign soft radial canvas light blooms to indoor fixtures, doorways, clerestory sunbeams,
 * outdoor windows, lanterns, water glints, fireflies, ripe crops, mine torches, and the player.
 * Every bloom color is strictly one of the 16 Base16 Isotope Dark hexes and alpha values stay
 * gentle (0.08–0.30) so pools look warm and luminous without causing glare or eye fatigue.
 */
function applyLightBlooms(
  out: OutCell[][],
  tags: (CellTag | null)[][],
  v: RenderCtx['view'],
  W: number,
  H: number,
  ctx: RenderCtx,
  sky: Sky,
  F: Frame,
  boxes: Screen['boxes'],
  beacon: [number, number] | null,
  t: number,
) {
  const inBox = (x: number, y: number) => inAnyBox(boxes, x, y);
  const h = (((ctx.minutes / 60) % 24) + 24) % 24;
  const fair = ctx.weather !== 'Rain' && ctx.weather !== 'Typhoon' && ctx.weather !== 'Blizzard';
  const goldenHour = fair && ((h >= 6 && h < 8) || (h >= 16.5 && h < 18.75));
  const daytime = h >= 6 && h < 18.5;
  const isMine = ctx.mapName === 'mine';
  // Quantized ~6Hz phase keeps organic fire/TV flicker smooth without thrashing dirty rects
  const qT = t > 0 ? Math.floor(t * 6) / 6 : 0;
  const flick = (x: number, y: number, speed: number, amp: number) =>
    qT > 0 ? Math.sin(qT * speed + x * 1.3 + y * 2.1) * amp : 0;
  const setBloom = (x: number, y: number, col: string, r: number, a: number) => {
    const o = out[y]?.[x];
    if (!o || o.ui || inBox(x, y)) return;
    const qa = Math.round(Math.max(0.06, Math.min(0.32, a)) * 100) / 100;
    const qr = Math.round(Math.max(1.0, Math.min(3.5, r)) * 10) / 10;
    if (!o.bloom || qa > o.bloom.a) o.bloom = { col, r: qr, a: qa };
  };

  for (let y = v.y; y < v.y + v.h && y < H; y++) {
    for (let x = v.x; x < v.x + v.w && x < W; x++) {
      const tg = tags[y][x];
      if (!tg || tg.t === 'ui' || inBox(x, y)) continue;
      const o = out[y][x];

      // ---- Player subtle personal focus / lantern aura & Lantern Wisps
      if (tg.ent === 'wisp') {
        const wispCol = toStrictIsotope(o.fg);
        setBloom(x, y, wispCol, 2.3, 0.22 + flick(x, y, 4.2, 0.03));
        continue;
      }
      if (tg.ent === 'player') {
        if (isMine || sky.lanterns) {
          setBloom(x, y, '#ff9900', 3.1, 0.23 + flick(x, y, 5.5, 0.02));
        } else if (ctx.indoor) {
          const nightIn = h >= 18.5 || h < 5.5;
          setBloom(x, y, nightIn ? '#ff9900' : '#ffffff', nightIn ? 2.6 : 2.1, nightIn ? 0.17 : 0.10);
        } else if (goldenHour) {
          setBloom(x, y, '#ff9900', 2.4, 0.13);
        } else {
          setBloom(x, y, '#ffffff', 2.0, 0.09);
        }
        continue;
      }

      // ---- Indoor fixtures & natural light openings
      if (ctx.indoor && !isMine) {
        if (tg.t === 'tv') {
          setBloom(x, y, '#00ffff', 2.4, 0.21 + flick(x, y, 4.8, 0.03));
        } else if (tg.t === 'fireplace') {
          setBloom(x, y, '#ff9900', 3.1, 0.26 + flick(x, y, 6.7, 0.04));
        } else if (tg.t === 'lamp') {
          setBloom(x, y, '#ff9900', 2.6, 0.22 + flick(x, y, 4.1, 0.02));
        } else if (tg.t === 'kitchen') {
          setBloom(x, y, '#ff9900', 2.0, 0.15 + flick(x, y, 5.2, 0.02));
        } else if (tg.t === 'record_player') {
          setBloom(x, y, '#cc00ff', 1.7, 0.14 + flick(x, y, 3.0, 0.02));
        } else if (tg.t === 'exit' || tg.t === 'door') {
          if (daytime && fair) {
            setBloom(x, y, '#ff9900', 2.8, goldenHour ? 0.26 : 0.23);
          } else {
            setBloom(x, y, fair ? '#0066ff' : '#00ffff', 2.1, 0.15);
          }
        } else if (tg.t === 'iwall' && tg.k === 'deco' && tg.dch === '=') {
          setBloom(x, y, daytime && fair ? '#00ffff' : '#0066ff', 2.1, daytime && fair ? 0.17 : 0.13);
        } else if (
          daytime &&
          fair &&
          tg.t === 'iwall' &&
          tags[y + 1]?.[x]?.t === 'floor' &&
          (tg.wx ?? x) % 6 === 2
        ) {
          // Clerestory daylight shaft spilling downward onto the oak floor
          setBloom(x, y + 1, '#ff9900', 2.1, goldenHour ? 0.16 : 0.13);
        } else if (tg.t === 'table' && o.detail?.ch === '✦') {
          // Soft warm brass-candle bloom on the farmhouse oak table
          setBloom(x, y, '#ff9900', 1.9, 0.14 + flick(x, y, 4.4, 0.02));
        } else if (tg.t === 'clock') {
          setBloom(x, y, '#00ffff', 1.4, 0.09);
        }
        continue;
      }

      // ---- Mine torches, mineral veins, geodes & exits
      if (isMine) {
        if (tg.t === 'mwall' && isTorch(F, x, y, tg)) {
          setBloom(x, y, '#ff9900', 3.1, 0.27 + flick(x, y, 6.9, 0.04));
        } else if (tg.t === 'pocket_geode') {
          setBloom(x, y, '#00ffff', 1.8, 0.16 + flick(x, y, 3.2, 0.02));
        } else if (tg.t === 'pocket_seam') {
          setBloom(x, y, '#ff9900', 1.8, 0.15 + flick(x, y, 3.8, 0.02));
        } else if (tg.t === 'up' || tg.t === 'down' || tg.t === 'exit') {
          setBloom(x, y, '#00ffff', 1.9, 0.15);
        } else if (tg.t === 'mfloor' && o.ch === '✦') {
          setBloom(x, y, '#00ffff', 1.3, 0.11);
        }
        continue;
      }

      // ---- Outdoor windows, doors, lanterns, fireplaces, glints, ripe crops & fireflies
      const pane = tg.t === 'wall' && tg.k === 'deco' && tg.dch === '=';
      if (pane) {
        const beaconHere = !!beacon && beacon[0] === x && beacon[1] === y;
        if (beaconHere) {
          setBloom(x, y, '#ffffff', 3.4, 0.30);
        } else if (sky.windowsLit && windowLit(ctx.minutes, tg.wx ?? x, tg.wy ?? y)) {
          setBloom(x, y, '#ff9900', 2.4, 0.22 + flick(x, y, 3.5, 0.02));
        } else if (fair && (goldenHour || sky.amb > 0.72)) {
          setBloom(x, y, goldenHour ? '#ff9900' : '#00ffff', goldenHour ? 1.9 : 1.5, goldenHour ? 0.14 : 0.11);
        }
      } else if (tg.t === 'door') {
        if (sky.windowsLit) {
          setBloom(x, y, '#ff9900', 2.4, 0.21 + flick(x, y, 3.3, 0.02));
        } else if (o.ch === '▯') {
          setBloom(x, y, '#ff9900', 2.2, 0.18);
        } else if (fair) {
          setBloom(x, y, '#ff9900', goldenHour ? 2.0 : 1.6, goldenHour ? 0.15 : 0.11);
        }
      } else if (tg.t === 'farm_lamp' || tg.t === 'farm_shell_lamp' || tg.t === 'town_lantern') {
        const gold = tg.t === 'town_lantern' && ctx.townRank === 'S';
        const shell = tg.t === 'farm_shell_lamp';
        const col = gold ? '#ffffff' : shell ? '#00ffff' : '#ff9900';
        if (sky.windowsLit || goldenHour) {
          setBloom(x, y, col, gold ? 3.2 : 2.8, (sky.windowsLit ? (gold ? 0.26 : 0.22) : 0.15) + flick(x, y, 5.1, 0.02));
        } else {
          setBloom(x, y, col, 1.5, 0.10);
        }
      } else if (tg.t === 'fireplace') {
        setBloom(x, y, '#ff9900', 3.0, 0.25 + flick(x, y, 6.7, 0.03));
      } else if (WATERY.has(tg.t)) {
        if (o.ch === '✦' || o.ch === '◦') {
          setBloom(x, y, '#00ffff', o.ch === '✦' ? 1.6 : 1.3, o.ch === '✦' ? 0.14 : 0.09);
        } else if ((tg.t === 'spring' || tg.t === 'fountain' || tg.t === 'pond') && (tg.wx ?? x) % 3 === 0 && (tg.wy ?? y) % 2 === 0) {
          setBloom(x, y, '#00ffff', 1.8, 0.09);
        }
      } else if ((tg.t === 'grass' || tg.t === 'field') && o.ch === '·' && o.glow === '#ff9900') {
        // Evening fireflies & warm twilight motes
        setBloom(x, y, '#ff9900', 1.5, 0.16);
      } else if ((tg.t === 'grass' || tg.t === 'field') && (o.glow === '#cc00ff' || o.glow === '#00ffff')) {
        // Cozy twilight / Veil Moon / pond-edge drifting wisps
        setBloom(x, y, o.glow, 1.5, 0.13);
      } else if ((tg.k || '').startsWith('crop:ripe') && !tg.ent) {
        // Dusk Jack-o'-Lantern warm glow on ripe Pumpkins, gentle shimmer on other ripe crops
        if (tg.cropName === 'Pumpkin' && !ctx.indoor && sky.amb < 0.72) {
          setBloom(x, y, '#ff9900', 1.7, 0.16 + flick(x, y, 5.0, 0.02));
        } else {
          const ripeCol = o.fg === '#ff9900' || o.fg === '#ff0099' ? '#ff9900' : '#33ff00';
          setBloom(x, y, ripeCol, 1.2, 0.08);
        }
      } else if (tg.trap === 'ready') {
        setBloom(x, y, '#ff9900', 1.6, 0.15);
      }
    }
  }
}

const MIRROR: Record<string, string> = { '▄': '▀', '▀': '▄', '◢': '◥', '◣': '◤', '▲': '▼' };
const TALL = new Set(['tree', 'wall', 'roof', 'door', 'cliff']);

/** Water mirrors what stands on its shore: dimmed, flipped, broken up by ripples. */
function reflections(out: OutCell[][], tags: (CellTag | null)[][], v: RenderCtx['view'], t: number, W: number, H: number) {
  const f = Math.floor(t * 2);
  for (let y = v.y + 1; y < v.y + v.h && y < H; y++) {
    for (let x = v.x; x < v.x + v.w && x < W; x++) {
      const tag = tags[y][x];
      if (!tag || !WATERY.has(tag.t) || tag.ent || tag.trap || tag.fishPocket) continue;
      let k = 0;
      for (let d = 1; d <= 4; d++) {
        const n = tags[y - d]?.[x];
        if (!n || n.t === 'ui') break;
        if (!WATERY.has(n.t)) {
          k = d;
          break;
        }
      }
      if (!k) continue;
      const sy = y - 2 * k + 1; // mirror line sits on the shore
      if (sy < v.y) continue;
      const st = tags[sy]?.[x];
      if (!st || st.t === 'ui') continue;
      const src = out[sy][x];
      if (!(TALL.has(st.t) || st.ent || src.accent)) continue;
      const o = out[y][x];
      if (src.ch === ' ') continue;
      if (hash((tag.wx ?? x) * 2, tag.wy ?? y, 120 + (f % 31)) < 0.22) continue; // ripple break-up
      const treeSrc = st.t === 'tree';
      const reflFg = treeSrc
        ? (k >= 3 ? '#3300ff' : '#0066ff')
        : src.accent
          ? toStrictIsotope(src.fg)
          : '#0066ff';
      out[y][x] = {
        ch: MIRROR[src.ch] ?? src.ch,
        fg: reflFg,
        bg: o.bg,
        bold: false,
        plain: true,
        accent: treeSrc ? false : src.accent,
        glow: !treeSrc && src.accent && src.glow ? toStrictIsotope(src.glow) : undefined,
        glowR: 4,
      };
    }
  }
}

// ---------------------------------------------------------------- scene extras

/** Lightning pattern for typhoons: a double flash every few seconds. */
export function lightning(t: number): boolean {
  const period = 7;
  const n = Math.floor(t / period);
  if (hash(n, 0, 90) > 0.7) return false;
  const p = t - n * period;
  return p < 0.12 || (p > 0.24 && p < 0.32);
}

const GROUND = new Set(['grass', 'field', 'path', 'sand', 'flower']);

// ---- shape-matched edge glyphs
const EDGE_SAMPLES: [number, number][] = [[0.27, 0.22], [0.73, 0.18], [0.27, 0.52], [0.73, 0.48], [0.27, 0.82], [0.73, 0.78]];
const EDGE_SHAPES: Record<string, (u: number, v: number) => boolean> = {
  '▀': (u, v) => v < 0.5, '▄': (u, v) => v >= 0.5, '▌': (u) => u < 0.5, '▐': (u) => u >= 0.5,
  '▘': (u, v) => u < 0.5 && v < 0.5, '▝': (u, v) => u >= 0.5 && v < 0.5, '▖': (u, v) => u < 0.5 && v >= 0.5, '▗': (u, v) => u >= 0.5 && v >= 0.5,
  '▛': (u, v) => !(u >= 0.5 && v >= 0.5), '▜': (u, v) => !(u < 0.5 && v >= 0.5), '▙': (u, v) => !(u >= 0.5 && v < 0.5), '▟': (u, v) => !(u < 0.5 && v < 0.5),
  '◤': (u, v) => u + v < 1, '◥': (u, v) => v < u, '◣': (u, v) => v > u, '◢': (u, v) => u + v > 1,
};
/** Shape vectors: the share of each sampling circle (radius 0.2) covered by the glyph's ink. */
const EDGE_VECTORS: [string, number[]][] = Object.entries(EDGE_SHAPES).map(([ch, inside]) => [
  ch,
  EDGE_SAMPLES.map(([cu, cv]) => {
    let hit = 0;
    let n = 0;
    for (let a = -1; a <= 1; a += 0.25) {
      for (let b = -1; b <= 1; b += 0.25) {
        if (a * a + b * b > 1) continue;
        n++;
        if (inside(cu + a * 0.2, cv + b * 0.2)) hit++;
      }
    }
    return hit / n;
  }),
]);
EDGE_VECTORS.push(['░', EDGE_SAMPLES.map(() => 0.25)], [' ', EDGE_SAMPLES.map(() => 0)]);

/**
 * Best glyph for an edge cell, given which of its eight neighbours ([dy+1][dx+1]) are the
 * other ground. Coverage falls off with distance from each neighbour; a contrast curve
 * sharpens it before the nearest-shape match.
 */
export function edgeGlyph(occ: boolean[][]): string {
  const want = EDGE_SAMPLES.map(([u, v]) => {
    let f = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if ((dx || dy) && occ[dy + 1][dx + 1]) {
          const d = Math.hypot(u - (0.5 + dx), v - (0.5 + dy));
          f = Math.max(f, Math.min(1, Math.max(0, (1.4 - d) / 0.6)));
        }
      }
    }
    return f;
  });
  const top = Math.max(...want);
  if (top <= 0) return ' ';
  const sharp = want.map((w) => (w / top) ** 1.6 * top);
  let best = ' ';
  let bestD = Infinity;
  for (const [ch, vec] of EDGE_VECTORS) {
    let d = 0;
    for (let k = 0; k < 6; k++) d += (vec[k] - sharp[k]) ** 2;
    if (d < bestD) {
      bestD = d;
      best = ch;
    }
  }
  return best;
}

const GROUND_RANK: Record<string, number> = { grass: 3, flower: 3, field: 2, sand: 1, path: 0 };
const EDGE_OCC: boolean[][] = [[false, false, false], [false, false, false], [false, false, false]];

function blendGroundEdges(out: OutCell[][], tags: (CellTag | null)[][], v: RenderCtx['view'], W: number, H: number) {
  const rank = GROUND_RANK;
  const occ = EDGE_OCC;
  for (let y = v.y; y < v.y + v.h && y < H; y++) {
    for (let x = v.x; x < v.x + v.w && x < W; x++) {
      const tag = tags[y][x];
      if (!tag || tag.t === 'ui' || !GROUND.has(tag.t) || tag.k || out[y][x].ch !== ' ') continue;
      if (hash((tag.wx ?? x) * 2, tag.wy ?? y, 61) > 0.7) continue;
      for (let i = 0; i < 3; i++) occ[i][0] = occ[i][1] = occ[i][2] = false;
      let fg = '';
      let fgGround: string | undefined;
      let fgRank = -1;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const n = (dx || dy) ? tags[y + dy]?.[x + dx] : null;
          if (!n || n.t === 'ui' || !GROUND.has(n.t) || n.k || rank[n.t] <= rank[tag.t]) continue;
          occ[dy + 1][dx + 1] = true;
          const r = rank[n.t] + (dx && dy ? 0 : 0.5);
          if (r > fgRank) {
            fgRank = r;
            fg = out[y + dy][x + dx].bg;
            fgGround = out[y + dy][x + dx].ground;
          }
        }
      }
      if (fgRank < 0) continue;
      const ch = edgeGlyph(occ);
      if (ch !== ' ') {
        const edgeFg = fgGround && fgGround === fg ? fgGround : fg === '#000000' ? '#404040' : fg === '#404040' ? '#606060' : fg === '#808080' ? '#c0c0c0' : toStrictIsotope(fg);
        out[y][x] = { ...out[y][x], ch, fg: edgeFg };
      }
    }
  }
}

/** Chimneys on the larger roofs, with hearth smoke curling up and gently downwind. */
function chimneys(out: OutCell[][], tags: (CellTag | null)[][], v: RenderCtx['view'], t: number, W: number, H: number, weather: string) {
  if (weather === 'Typhoon') return;
  for (let y = v.y + 1; y < v.y + v.h && y < H; y++) {
    let x = v.x;
    const rowTags = tags[y];
    const upTags = tags[y - 1];
    const top = (xx: number) => {
      const tg = rowTags[xx];
      const up = upTags?.[xx];
      return !!tg && tg.t === 'roof' && (!tg.dch || tg.dch === '^') && !(up && up.t === 'roof');
    };
    while (x < v.x + v.w && x < W) {
      if (!top(x)) {
        x++;
        continue;
      }
      const start = x;
      while (x < v.x + v.w && x < W && top(x)) x++;
      const len = x - start;
      if (len < 5) continue;
      const cx = start + Math.floor(len * 0.72);
      const c = out[y][cx];
      out[y][cx] = { ...c, ch: '▐', fg: '#ff9900', glow: undefined };
      const seed = hash(start, y, 33);
      for (let k = 1; k <= 3; k++) {
        const yy = Math.max(v.y, y - k);
        // When the roof sits right below the top viewport edge, curl higher smoke wisps sideways along v.y
        const capped = y - k < v.y;
        const drift = capped
          ? k - (y - v.y) + Math.round(Math.sin(t * 0.8 + k + seed * 6) * 0.6)
          : Math.round(Math.sin(t * 0.8 + k + seed * 6) * (k - 1) * 0.7 + (k - 1) * 0.45);
        const xx = cx + drift;
        const tg = tags[yy]?.[xx];
        if (!tg || tg.t === 'ui' || tg.ent || tg.t === 'roof') continue;
        const phase = (t * 0.85 + seed + k * 0.34) % 1;
        if (k === 3 && phase < 0.28) continue;
        const o = out[yy][xx];
        out[yy][xx] = {
          ...o,
          ch: k === 1 ? (phase < 0.5 ? '°' : '∘') : k === 2 ? '∘' : '·',
          fg: k === 1 ? '#d0d0d0' : k === 2 ? '#808080' : '#606060',
          bold: false,
          glow: undefined,
        };
      }
    }
  }
}

/** Butterflies on fair spring/summer days, falling leaves in autumn, snow flurries in winter. */
function critters(out: OutCell[][], tags: (CellTag | null)[][], v: RenderCtx['view'], t: number, W: number, H: number, season: number, weather: string, amb: number) {
  const day = amb > 0.85;
  const butterflies = day && weather === 'Sunny' && (season === 0 || season === 1);
  const leaves = season === 2 && weather !== 'Typhoon';
  const flurries = season === 3 && weather !== 'Blizzard' && weather !== 'Typhoon';
  if (!butterflies && !leaves && !flurries) return;
  const n = butterflies
    ? Math.max(3, Math.round((v.w * v.h) / 500))
    : flurries
      ? Math.max(4, Math.round((v.w * v.h) / 280))
      : Math.max(6, Math.round((v.w * v.h) / 160));
  const cols = butterflies
    ? ['#ff9900', '#ffffff', '#ff0099', '#00ffff']
    : flurries
      ? ['#ffffff', '#00ffff', '#e0e0e0']
      : ['#ff9900', '#ff0000', '#ff0099', '#cc00ff'];
  for (let i = 0; i < n; i++) {
    const a = hash(i, 1, 101);
    const b = hash(i, 2, 102);
    let fx: number;
    let fy: number;
    if (butterflies) {
      fx = a * v.w + Math.sin(t * 0.45 + i * 1.7) * 9 + Math.sin(t * 1.9 + i) * 1.5;
      fy = b * v.h + Math.sin(t * 0.6 + i * 2.3) * 3 + Math.cos(t * 2.3 + i) * 0.6;
    } else if (flurries) {
      fx = a * v.w + Math.sin(t * 0.6 + i * 1.3) * 2.2 + t * 0.5;
      fy = b * v.h + t * (0.65 + b * 0.4);
    } else {
      fx = a * v.w + Math.sin(t * 0.7 + i) * 3 + t * 1.2;
      fy = b * v.h + t * (0.9 + b * 0.6);
    }
    const x = v.x + (((Math.round(fx) % v.w) + v.w) % v.w);
    const y = v.y + (((Math.round(fy) % v.h) + v.h) % v.h);
    if (y >= H || x >= W) continue;
    const tg = tags[y][x];
    if (!tg || tg.t === 'ui' || tg.ent) continue;
    if (butterflies && !(GROUND.has(tg.t) || (tg.k || '').startsWith('soil') || (tg.k || '').startsWith('crop:'))) continue;
    if ((leaves || flurries) && !(GROUND.has(tg.t) || WATERY.has(tg.t) || (tg.k || '').startsWith('soil'))) continue;
    const o = out[y][x];
    const flap = Math.floor(t * 6 + i) % 2 === 0;
    out[y][x] = {
      ...o,
      ch: butterflies ? (flap ? 'ж' : '×') : flurries ? (i % 2 === 0 ? '❆' : '·') : (i % 3 === 0 ? '❧' : '❦'),
      fg: cols[i % cols.length],
      bold: !flurries || i % 2 === 0,
      glow: undefined,
      accent: !flurries,
    };
  }
  // Gentle drifting sakura petals on sunny Spring days
  if (season === 0 && day && weather === 'Sunny') {
    const petalCount = Math.max(3, Math.round((v.w * v.h) / 420));
    const pCols = ['#ff0099', '#ffffff', '#ff0099'];
    for (let i = 0; i < petalCount; i++) {
      const a = hash(i, 3, 109);
      const b = hash(i, 4, 110);
      const px = a * v.w + Math.sin(t * 0.8 + i * 1.4) * 2.5 + t * 0.9;
      const py = b * v.h + t * (0.55 + b * 0.35);
      const x = v.x + (((Math.round(px) % v.w) + v.w) % v.w);
      const y = v.y + (((Math.round(py) % v.h) + v.h) % v.h);
      if (y >= H || x >= W) continue;
      const tg = tags[y][x];
      if (!tg || tg.t === 'ui' || tg.ent) continue;
      if (!(GROUND.has(tg.t) || WATERY.has(tg.t) || (tg.k || '').startsWith('soil'))) continue;
      const o = out[y][x];
      out[y][x] = {
        ...o,
        ch: (i + Math.floor(t * 2)) % 2 === 0 ? '✿' : '·',
        fg: pCols[i % pCols.length],
        bold: false,
        glow: undefined,
        accent: true,
        plain: true,
      };
    }
  }
}

/** Reeds and lily pads: small signs that the water is alive, tinted by season. */
function waterLife(out: OutCell[][], tags: (CellTag | null)[][], v: RenderCtx['view'], season: number, sea: boolean) {
  if (sea || season === 3) return;
  const padCol = season === 2 ? '#ff9900' : '#33ff00';
  const reedCol = season === 2 ? '#ff9900' : season === 1 ? '#00ffff' : '#33ff00';
  for (let y = v.y; y < v.y + v.h && y < tags.length; y++) {
    for (let x = v.x; x < v.x + v.w && x < tags[y].length; x++) {
      const tg = tags[y][x];
      if (!tg || tg.t === 'ui' || tg.ent || tg.fishPocket) continue;
      const wx = tg.wx ?? x;
      const wy = tg.wy ?? y;
      if (WATERY.has(tg.t)) {
        if ((tg.t === 'water' || tg.t === 'pond') && hash(wx, wy, 190) < 0.035) {
          const o = out[y][x];
          o.ch = hash(wx, wy, 193) < 0.6 ? '◡' : '⌓';
          o.fg = padCol;
          o.bold = false;
          o.accent = true;
          o.plain = true;
          o.seed = undefined;
          if ((season === 0 || season === 1) && hash(wx, wy, 194) < 0.22) o.detail = { ch: '✿', fg: '#ff0099' };
        }
        continue;
      }
      if (!GROUND.has(tg.t)) continue;
      const nearWater = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => {
        const n = tags[y + dy]?.[x + dx];
        return !!n && WATERY.has(n.t);
      });
      if (nearWater && hash(wx, wy, 191) < 0.08) {
        const o = out[y][x];
        o.ch = pick(['¦', 'ʸ', '╽'], hash(wx, wy, 192));
        o.fg = reedCol;
        o.bold = false;
        o.accent = true;
        o.plain = true;
        o.seed = undefined;
      }
    }
  }
}

/** A little non-interactive wildlife: beach crabs, farm rabbits, town cats. */
function wildlife(
  out: OutCell[][],
  tags: (CellTag | null)[][],
  v: RenderCtx['view'],
  t: number,
  season: number,
  weather: string,
  mapName: string,
  amb: number
) {
  if (weather !== 'Sunny' && weather !== 'Cloudy' && weather !== 'Snow') return;
  if (!['beach', 'farm', 'mountain', 'town', 'woods', 'ridge', 'river', 'point', 'grove'].includes(mapName) || amb < 0.4) return;
  const count = SEA_MAPS.has(mapName) || mapName === 'woods' ? 2 : 1;
  for (let i = 0; i < count; i++) {
    const x = v.x + Math.floor(hash(i, mapName.length, 201) * v.w);
    const y = v.y + Math.floor(hash(i, mapName.length, 202) * v.h);
    const tg = tags[y]?.[x];
    if (!tg || tg.t === 'ui' || tg.ent) continue;
    const o = out[y][x];
    if (SEA_MAPS.has(mapName) && tg.t === 'sand') {
      const flip = Math.floor(t * 4 + i) % 2 === 0;
      out[y][x] = { ...o, ch: flip ? 'v' : 'w', fg: '#ff0000', bold: true, accent: true, plain: true, seed: undefined };
    } else if (['farm', 'mountain', 'woods', 'ridge', 'river', 'grove'].includes(mapName) && tg.t === 'grass') {
      const hop = Math.floor(t * 1.5 + i) % 3 === 0;
      out[y][x] = { ...o, ch: hop ? 'ᵣ' : 'r', fg: season === 3 ? '#ffffff' : '#c0c0c0', bold: true, accent: true, plain: true, seed: undefined };
    } else if (mapName === 'town' && (tg.t === 'path' || tg.t === 'grass')) {
      out[y][x] = { ...o, ch: 'c', fg: '#ff9900', bold: true, accent: true, plain: true, seed: undefined };
    }
  }
}

/** Rising vapour wisps over hot springs and indoor baths, plus warm embers above lit hearths. */
function hotSpringSteam(out: OutCell[][], tags: (CellTag | null)[][], v: RenderCtx['view'], t: number, W: number, H: number) {
  const step = Math.floor(t * 2.5);
  for (let y = v.y + 1; y < v.y + v.h && y < H; y++) {
    for (let x = v.x; x < v.x + v.w && x < W; x++) {
      const tg = tags[y][x];
      if (!tg) continue;
      const wx = tg.wx ?? x;
      const wy = tg.wy ?? y;
      if (tg.t === 'spring' || tg.t === 'bath') {
        for (let k = 1; k <= 2; k++) {
          const yy = y - k;
          if (yy < v.y) break;
          const drift = k === 2 ? Math.round(Math.sin(t * 1.4 + wx * 0.9) * 0.65) : 0;
          const xx = x + drift;
          if (xx < v.x || xx >= v.x + v.w || xx >= W) continue;
          const up = tags[yy]?.[xx];
          if (!up || up.t === 'ui' || up.ent) continue;
          if (hash(wx + k * 7, wy + step, 251) > (k === 1 ? 0.52 : 0.34)) continue;
          const o = out[yy][xx];
          out[yy][xx] = {
            ...o,
            ch: k === 1 ? '°' : '·',
            fg: k === 1 ? '#ffffff' : '#00ffff',
            bold: k === 1,
            glow: undefined,
            plain: true,
            seed: undefined,
          };
        }
      } else if (tg.t === 'fireplace') {
        const yy = y - 1;
        if (yy < v.y) continue;
        const up = tags[yy]?.[x];
        if (!up || up.t === 'ui' || up.ent) continue;
        if (hash(wx, wy + Math.floor(t * 3), 252) < 0.48) {
          const o = out[yy][x];
          out[yy][x] = {
            ...o,
            ch: '·',
            fg: '#ff9900',
            bold: true,
            glow: '#ff0000',
            glowR: 4,
            accent: true,
            plain: true,
            seed: undefined,
          };
        }
      }
    }
  }
}

/** Strict Base16 Isotope Dark (00..0F) ornate opening scene: starry obsidian sky, royal crest, sculpted GLADE wordmark, and pastoral diorama. */
function titleScene(out: OutCell[][], buf: Cell[][], tags: (CellTag | null)[][], boxes: Screen['boxes'], t: number, W: number, H: number) {
  const inBox = (x: number, y: number) => inAnyBox(boxes, x, y);
  const ft = Math.floor(t * 2);
  const near = (x: number) => 3.2 + 1.6 * Math.sin(x * 0.07 + 0.5) + 1.1 * Math.sin(x * 0.19 + 2);
  const far = (x: number) => 5.8 + 2.2 * Math.sin(x * 0.045 + 1.3) + 0.9 * Math.sin(x * 0.13);
  let lx0 = W;
  let lx1 = 0;
  let ly0 = H;
  let ly1 = 0;
  let crestX1 = 0;
  let hasDiorama = false;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const k = tags[y][x]?.k;
      if (k === 'logo') {
        lx0 = Math.min(lx0, x);
        lx1 = Math.max(lx1, x);
        ly0 = Math.min(ly0, y);
        ly1 = Math.max(ly1, y);
        crestX1 = Math.max(crestX1, x);
      } else if (k && k.startsWith('title:')) {
        if (y <= 7) crestX1 = Math.max(crestX1, x);
        if (y >= 9) hasDiorama = true;
      }
    }
  }
  const moonY = W >= 62 ? 1 : 8;
  const moonX = W >= 62
    ? Math.min(W - 4, Math.max(crestX1 + 4, Math.floor(W * 0.87)))
    : 3;

  const LOGO_ROW_BANDS = ['#ffffff', '#ff9900', '#ff9900', '#ff0099', '#cc00ff'] as const;
  const LOGO_HORIZ_BANDS = ['#ffffff', '#ff9900', '#ff0099', '#cc00ff', '#00ffff'] as const;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (inBox(x, y)) continue;
      const cell = buf[y][x];
      const o = out[y][x];
      const tagK = tags[y][x]?.k;
      const fromBottom = H - 1 - y;
      const hillNear = fromBottom < near(x);
      const hillFar = !hillNear && fromBottom < far(x);
      if (cell[2] === '00') o.bg = '#000000';

      // Ornate sculpted GLADE wordmark in strict Base16 Isotope jewel bands (07 -> 09 -> 0A -> 0E, plus 0C inline engraving)
      if (tagK === 'logo') {
        const kx = lx1 > lx0 ? (x - lx0) / (lx1 - lx0) : 0;
        const rowSpan = ly1 - ly0;
        if (cell[0] === '❖') {
          o.fg = '#ff0099';
          o.glow = '#ff0099';
          o.glowR = 6;
        } else if (cell[0] === '║' || cell[0] === '═') {
          o.fg = y - ly0 <= 1 ? '#ffffff' : y - ly0 === 2 ? '#00ffff' : '#ff9900';
          o.glow = o.fg;
          o.glowR = 4;
        } else if (rowSpan === 0) {
          const idx = Math.min(LOGO_HORIZ_BANDS.length - 1, Math.floor(kx * LOGO_HORIZ_BANDS.length));
          o.fg = LOGO_HORIZ_BANDS[idx];
          o.glow = o.fg;
          o.glowR = 4;
        } else {
          const rIdx = Math.min(LOGO_ROW_BANDS.length - 1, Math.max(0, y - ly0));
          o.fg = LOGO_ROW_BANDS[rIdx];
          o.glow = o.fg === '#ffffff' ? '#ff9900' : o.fg;
          o.glowR = 5;
        }
        o.bold = true;
        o.accent = true;
        o.ui = true;
        o.plain = true;
        continue;
      }

      // Ornate royal crest, double-line indigo cartouche, filigree scroll wings, and stepped subtitle banner
      if (tagK === 'title:crown') {
        o.fg = '#ff9900';
        o.bold = true;
        o.glow = '#ff9900';
        o.glowR = 7;
        o.accent = true;
        o.ui = true;
        o.plain = true;
        continue;
      }
      if (tagK === 'title:clasp') {
        o.fg = '#00ffff';
        o.bold = true;
        o.glow = '#00ffff';
        o.glowR = 4;
        o.accent = true;
        o.ui = true;
        o.plain = true;
        continue;
      }
      if (tagK === 'title:frame') {
        o.fg = cell[0] === '─' ? '#0066ff' : '#3300ff';
        o.bold = false;
        o.accent = true;
        o.ui = true;
        o.plain = true;
        continue;
      }
      if (tagK === 'title:filigree') {
        if (cell[0] === '❦' || cell[0] === '❧') {
          o.fg = '#ff0099';
          o.glow = '#ff0099';
          o.glowR = 4;
        } else if (cell[0] === '❖') {
          o.fg = '#cc00ff';
          o.glow = '#cc00ff';
          o.glowR = 4;
        } else if (cell[0] === '☘') {
          o.fg = '#33ff00';
          o.glow = '#33ff00';
          o.glowR = 4;
        } else if (cell[0] === '✦') {
          o.fg = '#ff9900';
          o.glow = '#ff9900';
          o.glowR = 4;
        } else {
          o.fg = '#ffffff';
        }
        o.bold = true;
        o.accent = true;
        o.ui = true;
        o.plain = true;
        continue;
      }
      if (tagK === 'title:sub') {
        if (cell[0] === '─' || cell[0] === '═') {
          o.fg = '#3300ff';
          o.bold = false;
        } else if (cell[0] === '✿') {
          o.fg = '#ff0099';
          o.bold = true;
          o.glow = '#ff0099';
          o.glowR = 4;
          o.accent = true;
        } else {
          o.fg = '#e0e0e0';
          o.bold = false;
        }
        o.ui = true;
        o.plain = true;
        continue;
      }

      // Pastoral farmstead diorama cells in strict Base16 Isotope Dark (00..0F)
      if (tagK && tagK.startsWith('title:')) {
        const kind = tagK.slice(6);
        const pulseOn = t <= 0 || Math.sin(t * 2.2 + x * 0.7) >= -0.25;
        if (kind === 'barn_roof') {
          o.fg = '#ff0000';
          o.bold = true;
          o.accent = true;
          o.ui = true;
        } else if (kind === 'barn_wall') {
          o.fg = '#ff9900';
          o.accent = true;
          o.ui = true;
        } else if (kind === 'cottage_roof') {
          o.fg = '#0066ff';
          o.bold = true;
          o.accent = true;
          o.ui = true;
        } else if (kind === 'cottage_wall') {
          o.fg = '#d0d0d0';
          o.ui = true;
        } else if (kind === 'window') {
          o.fg = x < W / 2 ? '#ffffff' : (pulseOn ? '#ff9900' : '#ffffff');
          o.bg = '#000000';
          o.bold = true;
          o.glow = '#ff9900';
          o.glowR = 7;
          o.accent = true;
          o.ui = true;
          o.plain = true;
        } else if (kind === 'door') {
          o.fg = '#404040';
          o.bg = '#000000';
          o.ui = true;
        } else if (kind === 'tree_pine' || kind === 'tree_fir' || kind === 'tree_leaf') {
          o.fg = '#33ff00';
          o.bold = true;
          o.accent = true;
          o.plain = true;
        } else if (kind === 'water') {
          const rip = t > 0 && ((Math.floor(t * 2.5) + x + y) % 4 === 0);
          o.ch = rip ? '~' : '≈';
          o.fg = rip ? '#00ffff' : '#0066ff';
          o.bg = '#000000';
          o.bold = rip;
          o.glow = rip ? '#00ffff' : undefined;
          o.glowR = rip ? 4 : undefined;
          o.accent = true;
          o.plain = true;
        } else if (kind === 'mist') {
          o.fg = pulseOn ? '#00ffff' : '#c0c0c0';
          o.accent = true;
          o.plain = true;
        } else if (kind === 'wheat') {
          o.fg = '#ff9900';
          o.bold = true;
          o.accent = true;
          o.plain = true;
        } else if (kind === 'flower_rose') {
          o.fg = '#ff0099';
          o.bold = true;
          o.accent = true;
          o.plain = true;
        } else if (kind === 'flower_gold') {
          o.fg = '#ff9900';
          o.bold = true;
          o.accent = true;
          o.plain = true;
        } else if (kind === 'fence') {
          o.fg = cell[0] === '╪' ? '#ff9900' : '#808080';
          o.accent = cell[0] === '╪';
          o.ui = true;
        }
        continue;
      }

      const clearAround =
        buf[y]?.[x - 1]?.[0] === ' ' &&
        buf[y]?.[x + 1]?.[0] === ' ' &&
        buf[y]?.[x - 2]?.[0] === ' ' &&
        buf[y]?.[x + 2]?.[0] === ' ';
      if (cell[0] !== ' ' || !clearAround) continue;

      if (x === moonX && y === moonY) {
        out[y][x] = { ch: '☾', fg: '#ffffff', bg: '#000000', bold: true, glow: '#ffffff', glowR: 10, accent: true, ui: true, plain: true };
        continue;
      }
      const nearCap = !hillNear && near(x) - fromBottom > -0.5;
      const farCap = !hillNear && !hillFar && !nearCap && far(x) - fromBottom > -0.5;
      if (nearCap || farCap) {
        out[y][x] = {
          ch: '▄',
          fg: nearCap ? '#404040' : '#3300ff',
          bg: '#000000',
          bold: false,
          accent: !nearCap,
          ui: true,
          plain: true,
        };
        continue;
      }
      if (!hillNear && !hillFar && y < Math.min(H * 0.7, hasDiorama ? 10 : H * 0.7)) {
        const h = hash(x, y, 5);
        if (h < 0.032) {
          const tw = hash(x, y, 6 + (ft % 9));
          const starCol = tw > 0.9 ? '#00ffff' : tw > 0.8 ? '#ffffff' : tw > 0.55 ? '#c0c0c0' : tw > 0.25 ? '#808080' : '#cc00ff';
          out[y][x] = {
            ch: tw > 0.82 ? '✦' : '·',
            fg: starCol,
            bg: '#000000',
            bold: tw > 0.82,
            accent: starCol === '#00ffff' || starCol === '#cc00ff',
            ui: true,
            plain: true,
          };
        }
      } else if (hillNear && fromBottom < near(x) - 0.9 && fromBottom >= 1 && hash(x, y, 8) < 0.024 && hash(x, y - 1, 8) >= 0.024) {
        out[y][x] = { ch: '▪', fg: '#ff9900', bg: '#000000', bold: true, glow: '#ff9900', glowR: 5, accent: true, ui: true, plain: true };
      } else if (hillFar && fromBottom < far(x) - 0.9 && fromBottom >= near(x) + 0.5 && hash(x, y, 18) < 0.016) {
        out[y][x] = { ch: '·', fg: '#ff9900', bg: '#000000', bold: true, glow: '#ff9900', glowR: 4, accent: true, ui: true, plain: true };
      }
    }
  }

  // Living diorama accents when motion is enabled: curling chimney smoke, spring steam, and dusk fireflies
  if (hasDiorama && t > 0) {
    const dx0 = Math.floor((W - TITLE_DIORAMA_WIDTH) / 2);
    const phase = Math.floor(t * 2);
    const cx = dx0 + TITLE_CHIMNEY_DX + (phase % 2);
    if (cx >= 0 && cx < W && !inBox(cx, 8) && buf[8]?.[cx]?.[0] === ' ') {
      out[8][cx] = { ...out[8][cx], ch: phase % 3 === 0 ? '·' : '~', fg: '#c0c0c0', bg: '#000000', bold: false, ui: true, plain: true };
    }
    for (let i = 0; i < TITLE_SPRING_DX.length; i++) {
      const sx = dx0 + TITLE_SPRING_DX[i];
      if ((phase + i) % 2 === 0 && sx >= 0 && sx < W && !inBox(sx, 8) && buf[8]?.[sx]?.[0] === ' ') {
        out[8][sx] = { ...out[8][sx], ch: (phase + i) % 4 === 0 ? '~' : '·', fg: '#00ffff', bg: '#000000', bold: false, accent: true, ui: true, plain: true };
      }
    }
    const fireflySlots: [number, number][] = [
      [dx0 - 2, 10],
      [dx0 + 15, 9],
      [dx0 + TITLE_DIORAMA_WIDTH + 1, 10],
    ];
    for (let i = 0; i < fireflySlots.length; i++) {
      const [bx, by] = fireflySlots[i];
      const fx = bx + Math.round(Math.sin(t * 1.1 + i * 2.1));
      const fy = by + ((Math.floor(t * 0.9 + i) % 2) === 0 ? 0 : 1);
      if (fx >= 0 && fx < W && fy >= 8 && fy <= 11 && !inBox(fx, fy) && buf[fy]?.[fx]?.[0] === ' ') {
        const pulse = 0.5 + 0.5 * Math.sin(t * 3.1 + i * 1.7);
        if (pulse > 0.35) {
          out[fy][fx] = {
            ...out[fy][fx],
            ch: '·',
            fg: pulse > 0.7 ? '#33ff00' : '#ff9900',
            bg: '#000000',
            bold: true,
            glow: '#ff9900',
            glowR: 5,
            accent: true,
            ui: true,
            plain: true,
          };
        }
      }
    }
  }

  // Periodic shooting star streaking across the upper night sky
  if (t > 0 && W >= 20 && H >= 8) {
    const period = 6;
    const p = (t % period) / 1.2;
    if (p < 1) {
      const cycle = Math.floor(t / period);
      const y0 = 1 + Math.floor(hash(cycle, 1, 260) * Math.max(1, Math.floor(H * 0.25)));
      const x0 = Math.floor(W * (0.18 + hash(cycle, 2, 261) * 0.42));
      const span = Math.max(6, Math.floor(W * 0.26));
      const hx = Math.round(x0 + p * span);
      const hy = y0 + Math.floor(p * 2);
      for (let s = 0; s < 3; s++) {
        const sx = hx - s;
        const sy = hy - (s === 2 ? 1 : 0);
        if (sx < 0 || sx >= W || sy < 0 || sy >= Math.floor(H * 0.5)) continue;
        const tagHere = tags[sy][sx]?.k;
        if (inBox(sx, sy) || tagHere === 'logo' || (tagHere && tagHere.startsWith('title:')) || buf[sy][sx][0] !== ' ' || (sx === moonX && sy === moonY)) continue;
        const o = out[sy][sx];
        out[sy][sx] = {
          ...o,
          ch: s === 0 ? '★' : s === 1 ? '─' : '·',
          fg: s === 0 ? '#ffffff' : s === 1 ? '#00ffff' : '#0066ff',
          bg: '#000000',
          bold: s === 0,
          glow: s === 0 ? '#00ffff' : undefined,
          glowR: s === 0 ? 6 : undefined,
          accent: true,
          plain: true,
        };
      }
    }
  }
}

const INDOOR_SURFACES = new Set([
  'floor', 'iwall', 'table', 'bed', 'counter', 'shelf', 'bookcase', 'cal', 'kitchen', 'tv', 'fireplace', 'bath', 'exit',
  'clock', 'mirror', 'fridge', 'cabinet', 'record_player', 'rug',
]);

/**
 * Indoor daytime sunbeams & nighttime warm lamp pools. Only touches real indoor room tiles
 * (`floor`, `iwall`, furniture), leaving synthetic outdoor tiles untouched.
 */
function indoorAtmosphere(
  out: OutCell[][],
  tags: (CellTag | null)[][],
  v: RenderCtx['view'],
  W: number,
  H: number,
  ctx: RenderCtx,
  t: number,
  softLight = false,
): Float32Array | null {
  let hasIndoorTile = false;
  for (let y = v.y; y < v.y + v.h && y < H && !hasIndoorTile; y++) {
    for (let x = v.x; x < v.x + v.w && x < W; x++) {
      if (INDOOR_SURFACES.has(tags[y][x]?.t ?? '')) {
        hasIndoorTile = true;
        break;
      }
    }
  }
  if (!hasIndoorTile) return null;

  const h = (((ctx.minutes / 60) % 24) + 24) % 24;
  const fair = ctx.weather !== 'Rain' && ctx.weather !== 'Typhoon' && ctx.weather !== 'Blizzard';
  const slant = h >= 12 ? 1 : -1;
  const moteTick = Math.floor(t * 1.5);

  // Fixture surface spill: TV casts a soft cyan reflection on the floor directly beneath it,
  // and doorways spill warm sunlit dust motes inward during fair daytime & twilight.
  for (let y = v.y; y < v.y + v.h && y < H; y++) {
    for (let x = v.x; x < v.x + v.w && x < W; x++) {
      const tg = tags[y][x];
      if (!tg) continue;
      if (tg.t === 'tv') {
        const below = tags[y + 1]?.[x];
        const bo = out[y + 1]?.[x];
        if (below && below.t === 'floor' && !below.ent && bo && (bo.ch === ' ' || bo.ch === '─')) {
          bo.ch = '·';
          bo.fg = '#00ffff';
          bo.plain = true;
        }
      } else if ((tg.t === 'exit' || tg.t === 'door') && h >= 6 && h < 18.5 && fair) {
        // Warm sunlit threshold dust motes on the floor immediately inside the doorway
        for (const [dx, dy] of [[0, -1], [-1, -1], [1, -1], [0, 1]]) {
          const nx = x + dx;
          const ny = y + dy;
          if (ny < v.y || ny >= v.y + v.h || nx < v.x || nx >= v.x + v.w || ny >= H || nx >= W) continue;
          const nt = tags[ny]?.[nx];
          const no = out[ny]?.[nx];
          if (!nt || nt.t !== 'floor' || nt.ent || !no) continue;
          if ((no.ch === ' ' || no.ch === '─') && hash((nt.wx ?? nx) + moteTick, nt.wy ?? ny, 243) < 0.34) {
            no.ch = '·';
            no.fg = '#ff9900';
            no.plain = true;
          }
        }
      }
    }
  }

  // Daytime & twilight (6:00 AM - 6:30 PM): angled warm sunbeams from north clerestory windows
  if (h >= 6 && h < 18.5 && fair) {
    const origins: [number, number, number][] = [];
    for (let y = v.y; y < v.y + v.h && y < H; y++) {
      for (let x = v.x; x < v.x + v.w && x < W; x++) {
        const tg = tags[y][x];
        if (!tg) continue;
        const wx = tg.wx ?? x;
        if (tg.dch === '=') origins.push([x, y, 1]);
        else if (tg.t === 'iwall' && tags[y + 1]?.[x]?.t === 'floor' && wx % 6 === 2) {
          origins.push([x, y, 1]);
        }
      }
    }
    for (const [ox, oy, dySign] of origins) {
      for (let step = 1; step <= 3; step++) {
        const bx = ox + (dySign > 0 ? slant * Math.floor(step / 2) : 0);
        const by = oy + dySign * step;
        if (by < v.y || by >= v.y + v.h || bx < v.x || bx >= v.x + v.w || by >= H || bx >= W) continue;
        const tg = tags[by][bx];
        if (!tg || tg.t !== 'floor') break;
        const o = out[by][bx];
        // Soft light lays the sun patch down as one warm pool; the strict looks use a charcoal patch
        if (softLight) {
          if (step === 2) setPool(o, '#ff9900', 2.5, 0.1);
        } else if (step <= 2) o.bg = '#404040';
        if (!tg.ent && o.ch === ' ' && hash((tg.wx ?? bx) + moteTick, tg.wy ?? by, 241) < 0.24) {
          o.ch = '˙';
          o.fg = '#ff9900';
          o.plain = true;
        }
      }
    }
    return null;
  }

  // Evening / Night (6:30 PM - 5:30 AM): cozy dimmed room + occluded hearth/TV/lamp pools
  if (h >= 18.5 || h < 5.5) {
    const lights: Light[] = [];
    for (let y = v.y; y < v.y + v.h && y < H; y++) {
      for (let x = v.x; x < v.x + v.w && x < W; x++) {
        const tg = tags[y][x];
        if (!tg || tg.t === 'ui') continue;
        if (tg.t === 'fireplace') lights.push({ x, y, r: 6.5, col: hexToRgb('#ff9900'), k: 0.95 });
        else if (tg.t === 'lamp') lights.push({ x, y, r: 5.5, col: hexToRgb('#ff9900'), k: 0.85 });
        else if (tg.t === 'tv') lights.push({ x, y, r: 4.2, col: hexToRgb('#00ffff'), k: 0.55 });
        else if (tg.t === 'kitchen') lights.push({ x, y, r: 4.0, col: hexToRgb('#ff9900'), k: 0.6 });
        else if (tg.t === 'exit') lights.push({ x, y, r: 3.5, col: hexToRgb('#ff9900'), k: 0.5 });
        if (tg.ent === 'player') lights.push({ x, y, r: 5.5, col: hexToRgb('#ff9900'), k: 0.75 });
      }
    }
    if (softLight) for (const L of lights) setPool(out[L.y][L.x], rgbToHex(L.col), L.r, 0.2 * L.k);
    const lightMap = new Float32Array(W * H);
    for (let y = v.y; y < v.y + v.h && y < H; y++) {
      for (let x = v.x; x < v.x + v.w && x < W; x++) {
        const tg = tags[y][x];
        if (!tg || !INDOOR_SURFACES.has(tg.t)) continue;
        let ls = 0;
        for (const L of lights) {
          const d = Math.hypot((x - L.x) * 0.5, y - L.y);
          if (d >= L.r) continue;
          const reach = lightReach(tags, L.x, L.y, x, y);
          if (reach <= 0) continue;
          const k = (1 - d / L.r) ** 1.15 * L.k * reach;
          ls += k;
        }
        lightMap[y * W + x] = ls;
        const o = out[y][x];
        if (softLight) {
          // the pools below carry the light; unlit floor beyond a feathered edge settles into the dark
          if (tg.t === 'floor' && !tg.ent && ls < 0.1 + blueNoise(tg.wx ?? x, tg.wy ?? y) * 0.2) {
            o.bg = '#000000';
            if (o.fg === '#404040') o.fg = '#000000';
          }
        } else if (tg.t === 'floor' && !tg.ent) {
          const bn = blueNoise(tg.wx ?? x, tg.wy ?? y);
          if (ls >= 0.62) {
            o.bg = '#606060';
          } else if (ls >= 0.22 || (ls > 0.10 && (ls - 0.10) * 5 > bn)) {
            o.bg = '#404040';
          } else {
            o.bg = '#000000';
            if (o.fg === '#404040') o.fg = '#000000';
          }
        }
      }
    }
    return lightMap;
  }
  return null;
}

/**
 * Connected outer borders for contiguous tilled-soil/crop beds (`plot`) and contiguous tool
 * area-of-effect highlights (`aoe`), painted as seamless vector rules in `drawFrame()`.
 */
function connectedBorders(
  out: OutCell[][],
  tags: (CellTag | null)[][],
  v: RenderCtx['view'],
  W: number,
  H: number,
  toolTier: number,
) {
  const isPlot = (tg: CellTag | null | undefined) => {
    const k = tg?.k || '';
    return k.startsWith('soil') || k.startsWith('crop:');
  };
  const isAoe = (tg: CellTag | null | undefined) => !!(tg && tg.t !== 'ui' && (tg.hl || tg.hlArea));
  const tierCol = TIER_COLOURS[Math.max(0, Math.min(TIER_COLOURS.length - 1, toolTier))];
  const aoeCol = toolTier === 0 ? '#00ffff' : tierCol;

  for (let y = v.y; y < v.y + v.h && y < H; y++) {
    for (let x = v.x; x < v.x + v.w && x < W; x++) {
      const tg = tags[y][x];
      if (!tg || tg.t === 'ui') continue;
      const o = out[y][x];
      if (isPlot(tg)) {
        let pm = 0;
        if (!isPlot(tags[y - 1]?.[x])) pm |= 1;
        if (!isPlot(tags[y]?.[x + 1])) pm |= 2;
        if (!isPlot(tags[y + 1]?.[x])) pm |= 4;
        if (!isPlot(tags[y]?.[x - 1])) pm |= 8;
        if (pm) {
          o.plot = pm;
          o.plotCol = (tg.k || '').endsWith(':wet') ? '#00ffff' : '#ff9900';
        }
      }
      if (isAoe(tg)) {
        let am = 0;
        if (!isAoe(tags[y - 1]?.[x])) am |= 1;
        if (!isAoe(tags[y]?.[x + 1])) am |= 2;
        if (!isAoe(tags[y + 1]?.[x])) am |= 4;
        if (!isAoe(tags[y]?.[x - 1])) am |= 8;
        if (am !== 15) {
          if (am) o.aoe = am;
          o.aoeCol = aoeCol;
        } else {
          o.aoeCol = toolTier === 0 ? '#808080' : aoeCol;
        }
        if (tg.hl) {
          o.aoePrimary = true;
          if (tg.actionTarget) o.actionReticle = true;
        }
      }
    }
  }
}

/** Fast radial lantern-iris reveal when stepping between maps. */
function applyWipe(out: OutCell[][], v: RenderCtx['view'], W: number, H: number, wipe: NonNullable<RenderCtx['wipe']>) {
  const p = wipe.age / Math.max(0.01, wipe.duration);
  if (p < 0 || p >= 1) return;
  const [fx, fy] = wipe.focus ?? [v.x + v.w / 2, v.y + v.h / 2];
  const maxR = Math.hypot(v.w * 0.5, v.h) * 0.65 + 2;
  const ease = 1 - (1 - p) * (1 - p);
  const r = maxR * (0.1 + 0.9 * ease);
  for (let y = v.y; y < v.y + v.h && y < H; y++) {
    for (let x = v.x; x < v.x + v.w && x < W; x++) {
      if (out[y][x].ui) continue;
      const d = Math.hypot((x - fx) * 0.5, y - fy) + (blueNoise(x, y) - 0.5) * 1.6;
      if (d > r + 1.3) {
        out[y][x] = { ch: ' ', fg: '#000000', bg: '#000000', bold: false };
      } else if (d > r) {
        out[y][x] = {
          ch: d > r + 0.65 ? '░' : '▒',
          fg: d > r + 0.65 ? '#3300ff' : '#00ffff',
          bg: '#000000',
          bold: false,
          plain: true,
        };
      }
    }
  }
}

/** Dialogs and menus: a raised panel, optional speaker/TV styling, and a soft drop shadow. */
function decorateBoxes(out: OutCell[][], boxes: Screen['boxes'], W: number, H: number, t = 0, strictTitle = false) {
  for (const b of boxes) {
    const p = t <= 0 || b.born === undefined || t < b.born ? 1 : Math.min(1, Math.max(0, (t - b.born) / 0.11));
    if (p < 1) {
      // a short top-down reveal: the panel wipes in instead of popping
      const reveal = b.y + Math.ceil(b.h * p);
      for (let y = reveal; y < b.y + b.h && y < H; y++) {
        for (let x = b.x; x < b.x + b.w && x < W; x++) {
          if (x < 0 || y < 0) continue;
          out[y][x] = { ch: ' ', fg: '#000000', bg: '#000000', bold: false };
        }
      }
    }
    if (strictTitle) {
      for (let y = b.y; y < b.y + b.h && y < H; y++) {
        for (let x = b.x; x < b.x + b.w && x < W; x++) {
          if (y < 0 || x < 0) continue;
          const o = out[y][x];
          const border = y === b.y || y === b.y + b.h - 1 || x === b.x || x === b.x + b.w - 1;
          if (border) {
            o.bg = '#000000';
            if ('─│╭╮╰╯┬┴├┤'.includes(o.ch)) {
              o.fg = '╭╮╰╯'.includes(o.ch) ? '#00ffff' : '#3300ff';
            } else if (y === b.y) {
              o.fg = '#ffffff';
              o.bold = true;
            }
          } else if (o.bg === '#0066ff') {
            o.bg = '#0066ff';
            if (o.ch === '>' || o.ch === '▸') {
              o.ch = '▸';
              o.fg = '#00ffff';
              o.bold = true;
              o.glow = '#00ffff';
              o.glowR = 4;
            } else if (o.fg === '#000000') {
              o.fg = '#ffffff';
              o.bold = true;
            }
          } else {
            o.bg = '#000000';
            if ('─├┤'.includes(o.ch)) o.fg = '#404040';
            else if (o.ch === '═') o.fg = '#3300ff';
            else if (o.ch === '╪') o.fg = '#00ffff';
          }
        }
      }
      const shadowStrict = (x: number, y: number) => {
        if (x < 0 || y < 0 || x >= W || y >= H) return;
        if (boxes.some((o) => o !== b && x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h)) return;
        const cell = out[y][x];
        cell.bg = '#000000';
        if (cell.ch !== ' ') cell.fg = '#404040';
      };
      for (let y = b.y + 1; y <= b.y + b.h; y++) shadowStrict(b.x + b.w, y);
      for (let x = b.x + 1; x < b.x + b.w; x++) shadowStrict(x, b.y + b.h);
      continue;
    }
    const accentHex = b.accent ? toStrictIsotope(pal(b.accent, '')) : '';
    const cardBg = b.fillBoard ? '#3300ff' : HUD_PANEL_BG;
    const modalRail = b.accent || b.w >= 40 ? '#3300ff' : FENCE_RAIL;
    const midX = b.x + Math.floor(b.w / 2);
    // Detect title span on top rail so jewelled '◈' finials flank any box title cleanly
    let titleL = -1;
    let titleR = -1;
    if (b.w >= 14 && b.y >= 0 && b.y < H) {
      for (let tx = b.x + 1; tx < b.x + b.w - 1 && tx < W; tx++) {
        if (!'─╭╮┬┴├┤'.includes(out[b.y][tx].ch)) {
          if (titleL < 0) titleL = tx;
          titleR = tx;
        }
      }
    }
    for (let y = b.y; y < b.y + b.h && y < H; y++) {
      for (let x = b.x; x < b.x + b.w && x < W; x++) {
        if (y < 0 || x < 0) continue;
        const o = out[y][x];
        o.bloom = undefined;
        const border = y === b.y || y === b.y + b.h - 1 || x === b.x || x === b.x + b.w - 1;
        if (border) {
          o.bg = cardBg;
          if ('─│╭╮╰╯┬┴├┤'.includes(o.ch)) {
            const isCorner = '╭╮╰╯'.includes(o.ch);
            if (isCorner) {
              o.fg = b.fillBoard ? '#ffffff' : FENCE_POST;
              if (b.fillBoard) o.bold = true;
            } else if (y === b.y && titleL > b.x + 1 && (x === titleL - 1 || (titleR < b.x + b.w - 2 && x === titleR + 1)) && o.ch === '─') {
              o.ch = '◈';
              o.fg = b.fillBoard ? '#ffffff' : accentHex || FENCE_POST;
              o.bold = true;
            } else if (y === b.y + b.h - 1 && b.w >= 22 && x === midX && o.ch === '─') {
              o.ch = '❖';
              o.fg = b.fillBoard ? '#ffffff' : FENCE_POST;
              o.bold = true;
            } else if (y === b.y && accentHex) {
              o.fg = accentHex;
            } else if (b.kind === 'tv' || b.fillBoard) {
              o.fg = FENCE_POST;
            } else {
              o.fg = modalRail;
            }
          } else if (y === b.y && x > b.x && x < b.x + b.w - 1) {
            o.bg = b.fillBoard ? '#3300ff' : '#000000';
            o.fg = o.fg === '#000000' || b.fillBoard ? '#ffffff' : accentHex || toStrictIsotope(o.fg);
            o.bold = true;
          }
        } else if (o.bg === '#0066ff') {
          o.bg = b.fillBoard ? '#00ffff' : SIGN_BOARD;
          if (o.ch === '>' || o.ch === '▸') {
            o.ch = '▸';
            o.fg = b.fillBoard ? '#000000' : '#00ffff';
            o.bold = true;
            o.glow = '#00ffff';
            o.glowR = 4;
          } else if (b.fillBoard) {
            o.fg = '#000000';
            o.bold = true;
          } else if (o.fg === '#000000') {
            o.fg = '#ffffff';
            o.bold = true;
          }
        } else if (b.kind === 'tv') {
          // Calm charcoal scanlines across interior TV broadcast panels for comfortable reading
          o.bg = (y - b.y) % 2 === 0 ? '#000000' : '#404040';
        } else {
          if (o.bg === '#000000') o.bg = cardBg;
          if ('─├┤'.includes(o.ch)) o.fg = b.fillBoard ? FENCE_POST : FENCE_RAIL;
        }
      }
    }
    const shadow = (x: number, y: number) => {
      if (x < 0 || y < 0 || x >= W || y >= H) return;
      if (boxes.some((o) => o !== b && x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h)) return;
      const cell = out[y][x];
      cell.bg = '#000000';
      if (cell.ch !== ' ') cell.fg = '#404040';
    };
    for (let y = b.y + 1; y <= b.y + b.h; y++) shadow(b.x + b.w, y);
    for (let x = b.x + 1; x < b.x + b.w; x++) shadow(x, b.y + b.h);
  }
}

// ---------------------------------------------------------------- drawing

export type Metrics = {
  cw: number;
  ch: number;
  fontPx: number;
  /** The grid font: every map cell and all body text. */
  font: string;
  /** The display face for the large HUD headings; the grid font when absent. */
  displayFont?: string;
  /** True after the bundled farm symbol font has loaded. */
  farmSymbols?: boolean;
  dpr?: number;
  crt?: boolean;
};

export type DirtyRect = { x0: number; y0: number; x1: number; y1: number };

/** Bounding box of cells that changed between two frames, including glyph overhang. */
export function frameDirtyRect(prev: OutCell[][] | null, next: OutCell[][]): DirtyRect | null {
  if (!prev || prev.length !== next.length) return { x0: 0, y0: 0, x1: next[0]?.length ?? 0, y1: next.length };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -1;
  let maxY = -1;
  const labels: DirtyRect[] = [];
  for (let y = 0; y < next.length; y++) {
    const a = prev[y];
    const b = next[y];
    if (!a || a.length !== b.length) return { x0: 0, y0: 0, x1: b.length, y1: next.length };
    for (let x = 0; x < b.length; x++) {
      const p = a[x];
      const n = b[x];
      if (p.label || n.label) {
        for (const label of [p.label, n.label]) {
          if (label) labels.push({ x0: x, y0: y, x1: x + label.w, y1: y + label.h });
        }
      }
      const bloomChanged =
        p.bloom?.col !== n.bloom?.col || p.bloom?.r !== n.bloom?.r || p.bloom?.a !== n.bloom?.a ||
        p.pool?.col !== n.pool?.col || p.pool?.r !== n.pool?.r || p.pool?.a !== n.pool?.a;
      if (
        p.ch !== n.ch || p.fg !== n.fg || p.bg !== n.bg || p.wash !== n.wash || p.dark !== n.dark || p.bold !== n.bold ||
        p.glow !== n.glow || p.glowR !== n.glowR || bloomChanged || p.token !== n.token || p.rim !== n.rim ||
        p.face?.[0] !== n.face?.[0] || p.face?.[1] !== n.face?.[1] || p.riding !== n.riding ||
        p.shift?.[0] !== n.shift?.[0] || p.shift?.[1] !== n.shift?.[1] || p.ghost !== n.ghost ||
        p.plain !== n.plain || p.ui !== n.ui || p.accent !== n.accent || p.seed !== n.seed ||
        p.foam !== n.foam || p.foamCol !== n.foamCol || p.foamA !== n.foamA ||
        p.plot !== n.plot || p.plotCol !== n.plotCol ||
        p.aoe !== n.aoe || p.aoeCol !== n.aoeCol || p.aoePrimary !== n.aoePrimary || p.actionReticle !== n.actionReticle ||
        p.detail?.ch !== n.detail?.ch || p.detail?.fg !== n.detail?.fg ||
        p.texture?.kind !== n.texture?.kind || p.texture?.x !== n.texture?.x || p.texture?.y !== n.texture?.y ||
        p.textureGlyph !== n.textureGlyph ||
        p.label?.text !== n.label?.text || p.label?.scale !== n.label?.scale ||
        p.label?.w !== n.label?.w || p.label?.h !== n.label?.h ||
        p.subBar?.frac !== n.subBar?.frac || p.subBar?.pos !== n.subBar?.pos ||
        p.subBar?.col !== n.subBar?.col || p.subBar?.track !== n.subBar?.track
      ) {
        if (bloomChanged) {
          const maxR = Math.max(p.bloom?.r ?? 0, n.bloom?.r ?? 0, p.pool?.r ?? 0, n.pool?.r ?? 0);
          const rx = Math.ceil(maxR * 2.4);
          const ry = Math.ceil(maxR);
          if (x - rx < minX) minX = x - rx;
          if (x + rx > maxX) maxX = x + rx;
          if (y - ry < minY) minY = y - ry;
          if (y + ry > maxY) maxY = y + ry;
        } else {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
  }
  if (maxX < 0) return null;
  const dirty = {
    x0: Math.max(0, minX - 1),
    y0: Math.max(0, minY - 1),
    x1: Math.min(next[0]?.length ?? 0, maxX + 2),
    y1: Math.min(next.length, maxY + 2),
  };
  // A heading paints beyond its anchor cell. Repaint its whole old/new rectangle whenever
  // it changes or a neighbouring update clears part of it (including dialog open/close).
  let expanded = true;
  while (expanded) {
    expanded = false;
    for (const label of labels) {
      if (dirty.x0 >= label.x1 || dirty.x1 <= label.x0 || dirty.y0 >= label.y1 || dirty.y1 <= label.y0) continue;
      const x0 = Math.min(dirty.x0, Math.max(0, label.x0 - 1));
      const y0 = Math.min(dirty.y0, Math.max(0, label.y0 - 1));
      const x1 = Math.max(dirty.x1, Math.min(next[0].length, label.x1 + 1));
      const y1 = Math.max(dirty.y1, Math.min(next.length, label.y1 + 1));
      if (x0 !== dirty.x0 || y0 !== dirty.y0 || x1 !== dirty.x1 || y1 !== dirty.y1) {
        Object.assign(dirty, { x0, y0, x1, y1 });
        expanded = true;
      }
    }
  }
  return dirty;
}

/** Paint a computed frame. Block shapes are drawn as rects/paths so they tile without seams. */
export function drawFrame(g: CanvasRenderingContext2D, frame: OutCell[][], m: Metrics, dirty?: DirtyRect) {
  const { cw, ch, fontPx, font } = m;
  const fallback = m.farmSymbols ? undefined : FARM_SYMBOL_FALLBACK;
  const X0 = Math.max(0, dirty?.x0 ?? 0);
  const Y0 = Math.max(0, dirty?.y0 ?? 0);
  const X1 = Math.min(frame[0]?.length ?? 0, dirty?.x1 ?? frame[0]?.length ?? 0);
  const Y1 = Math.min(frame.length, dirty?.y1 ?? frame.length);
  const dx: number[] = [];
  const dy: number[] = [];
  const ds: string[] = [];
  const df: string[] = [];
  const detail = (x: number, y: number, str: string, fg: string) => {
    dx.push(x); dy.push(y); ds.push(str); df.push(fg);
  };
  const sliding: [OutCell, number, number][] = [];
  /** A villager, animal or player token: crisp hooded/medallion silhouette, subtle shadow base, and directional chevron. */
  const drawToken = (o: OutCell, px: number, py: number) => {
    const cx = px + cw / 2;
    const cy = py + ch / 2;
    const isPlayer = !!o.face;
    // Soft ground shadow anchor beneath the token
    g.beginPath();
    g.ellipse(cx, cy + ch * 0.24, cw * 0.48, ch * 0.22, 0, 0, Math.PI * 2);
    g.fillStyle = '#000000';
    g.fill();
    // Main obsidian token body
    g.beginPath();
    g.ellipse(cx, cy, cw * (isPlayer ? 0.54 : 0.58), ch * (isPlayer ? 0.42 : 0.44), 0, 0, Math.PI * 2);
    g.fillStyle = o.token!;
    g.fill();
    if (isPlayer) {
      // Cozy hooded-cloak shoulder crescent at the base of the medallion
      g.beginPath();
      g.ellipse(cx, cy + ch * 0.2, cw * 0.44, ch * 0.22, 0, 0, Math.PI);
      g.fillStyle = o.riding ? '#ff9900' : '#0066ff';
      g.fill();
    }
    if (o.rim) {
      g.beginPath();
      g.ellipse(cx, cy, cw * (isPlayer ? 0.54 : 0.58), ch * (isPlayer ? 0.42 : 0.44), 0, 0, Math.PI * 2);
      g.strokeStyle = isPlayer ? (o.riding ? '#ff9900' : '#00ffff') : o.rim;
      g.lineWidth = o.riding ? 1.8 : 1.3;
      g.stroke();
    }
    if (o.face && (o.face[0] !== 0 || o.face[1] !== 0)) {
      const [fx, fy] = o.face;
      const tipX = cx + fx * cw * 0.68;
      const tipY = cy + fy * ch * 0.52;
      const sz = Math.max(2.2, cw * 0.18);
      g.beginPath();
      g.moveTo(tipX, tipY);
      g.lineTo(tipX - fx * sz - fy * sz * 0.65, tipY - fy * sz + fx * sz * 0.65);
      g.lineTo(tipX - fx * sz + fy * sz * 0.65, tipY - fy * sz - fx * sz * 0.65);
      g.closePath();
      g.fillStyle = '#00ffff';
      g.fill();
    }
  };
  g.save();
  g.textBaseline = 'middle';
  g.shadowBlur = 0;
  // backgrounds go down in runs of equal colour: one rectangle per run, not per cell
  for (let y = Y0; y < Y1; y++) {
    const row = frame[y];
    let x0 = X0;
    for (let x = X0 + 1; x <= X1; x++) {
      if (x < X1 && row[x].bg === row[x0].bg && row[x].wash === row[x0].wash) continue;
      // +1px overlap on both axes so scaled canvases show no seams between cells
      const rx = Math.floor(x0 * cw);
      const ry = Math.floor(y * ch);
      const rw = Math.ceil((x - x0) * cw) + 1;
      const rh = Math.ceil(ch) + 1;
      const wash = row[x0].wash;
      if (wash !== undefined && wash < 1) {
        // a wash: the fill laid thin over black, so a saturated colour reads as a tint, not a slab
        g.fillStyle = '#000000';
        g.fillRect(rx, ry, rw, rh);
        g.globalAlpha = wash;
        g.fillStyle = row[x0].bg;
        g.fillRect(rx, ry, rw, rh);
        g.globalAlpha = 1;
      } else {
        g.fillStyle = row[x0].bg;
        g.fillRect(rx, ry, rw, rh);
      }
      x0 = x;
    }
  }
  // Soft radial light blooms: painted in additive mode over obsidian/world backgrounds and clipped
  // to the dirty rect; UI cells are re-masked immediately after so HUD and modals never bleed light.
  if (typeof g.createRadialGradient === 'function' && X1 > X0 && Y1 > Y0) {
    const fW = frame[0]?.length ?? 0;
    const fH = frame.length;
    // reach far enough to catch any pool or bloom whose light falls inside the dirty rect
    const mx = Math.ceil((POOL_MAX_R * ch) / cw) + 1;
    const my = POOL_MAX_R + 1;
    const bx0 = Math.max(0, X0 - mx);
    const by0 = Math.max(0, Y0 - my);
    const bx1 = Math.min(fW, X1 + mx);
    const by1 = Math.min(fH, Y1 + my);
    const clipX = Math.floor(X0 * cw);
    const clipY = Math.floor(Y0 * ch);
    const clipW = Math.ceil((X1 - X0) * cw) + 1;
    const clipH = Math.ceil((Y1 - Y0) * ch) + 1;
    let hadBloom = false;
    const lights: { x: number; y: number; b: NonNullable<OutCell['bloom']>; pool: boolean }[] = [];
    for (let y = by0; y < by1; y++) {
      const row = frame[y];
      for (let x = bx0; x < bx1; x++) {
        if (row[x].ui) continue;
        // wide pools first, so the brighter blooms sit on top of them
        if (row[x].pool) lights.push({ x, y, b: row[x].pool!, pool: true });
      }
    }
    for (let y = by0; y < by1; y++) {
      const row = frame[y];
      for (let x = bx0; x < bx1; x++) {
        if (row[x].bloom && !row[x].ui) lights.push({ x, y, b: row[x].bloom!, pool: false });
      }
    }
    for (const { x, y, b, pool } of lights) {
      const cx = (x + 0.5) * cw;
      const cy = (y + 0.5) * ch;
      const rad = b.r * ch;
      if (cx + rad < clipX || cx - rad > clipX + clipW || cy + rad < clipY || cy - rad > clipY + clipH) continue;
      if (!hadBloom) {
        hadBloom = true;
        g.save();
        if (typeof g.rect === 'function' && typeof g.clip === 'function') {
          g.beginPath();
          g.rect(clipX, clipY, clipW, clipH);
          g.clip();
        }
        g.globalCompositeOperation = 'lighter';
      }
      const [r, gr, bl] = hexToRgb(b.col);
      const grad = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
      if (pool) {
        // a smooth, near-Gaussian falloff: no visible core or rim
        grad.addColorStop(0, `rgba(${r},${gr},${bl},${b.a})`);
        grad.addColorStop(0.3, `rgba(${r},${gr},${bl},${(b.a * 0.72).toFixed(3)})`);
        grad.addColorStop(0.6, `rgba(${r},${gr},${bl},${(b.a * 0.3).toFixed(3)})`);
        grad.addColorStop(0.85, `rgba(${r},${gr},${bl},${(b.a * 0.08).toFixed(3)})`);
      } else {
        grad.addColorStop(0, `rgba(${r},${gr},${bl},${b.a})`);
        grad.addColorStop(0.42, `rgba(${r},${gr},${bl},${(b.a * 0.42).toFixed(3)})`);
      }
      grad.addColorStop(1, `rgba(${r},${gr},${bl},0)`);
      g.fillStyle = grad;
      g.beginPath();
      g.arc(cx, cy, rad, 0, Math.PI * 2);
      g.fill();
    }
    if (hadBloom) {
      g.restore();
      // cells shaded from a pool by a wall get their own ground back, so walls still cast shadows
      for (let y = Y0; y < Y1; y++) {
        const row = frame[y];
        for (let x = X0; x < X1; x++) {
          const o = row[x];
          if (!o.dark || o.ui) continue;
          const rx = Math.floor(x * cw);
          const ry = Math.floor(y * ch);
          g.fillStyle = '#000000';
          g.fillRect(rx, ry, Math.ceil(cw) + 1, Math.ceil(ch) + 1);
          if (o.bg !== '#000000') {
            g.globalAlpha = o.wash ?? 1;
            g.fillStyle = o.bg;
            g.fillRect(rx, ry, Math.ceil(cw) + 1, Math.ceil(ch) + 1);
            g.globalAlpha = 1;
          }
        }
      }
      // Keep HUD rails, sidebars, room cartouche margin, and modal cards crisp and light-tight
      for (let y = Y0; y < Y1; y++) {
        const row = frame[y];
        let ux0 = -1;
        for (let x = X0; x <= X1; x++) {
          const isUi = x < X1 && !!row[x].ui;
          if (isUi && ux0 < 0) {
            ux0 = x;
          } else if (ux0 >= 0 && (!isUi || row[x].bg !== row[ux0].bg)) {
            g.fillStyle = row[ux0].bg;
            g.fillRect(Math.floor(ux0 * cw), Math.floor(y * ch), Math.ceil((x - ux0) * cw) + 1, Math.ceil(ch) + 1);
            ux0 = isUi ? x : -1;
          }
        }
      }
    }
  }
  let curFont = '';
  let glowOn = false;
  for (let y = Y0; y < Y1; y++) {
    const row = frame[y];
    for (let x = X0; x < X1; x++) {
      const o = row[x];
      const px = x * cw;
      const py = y * ch;
      // a token mid-step goes on top of everything else, once the cells it crosses are painted
      if (o.shift) {
        sliding.push([o, px + o.shift[0] * cw, py + o.shift[1] * ch]);
        continue;
      }
      // two-tone cells: the detail glyph sits small on the upper right, drawn in one batch
      if (o.detail) detail(px + cw * 0.48, py + ch * 0.3, o.detail.ch, o.detail.fg);
      if (o.ch === ' ') continue;
      if (o.label) {
        if (glowOn) { g.shadowBlur = 0; glowOn = false; }
        const label = o.label;
        g.font = `${o.bold ? 'bold ' : ''}${fontPx * label.scale}px ${m.displayFont ?? font}`;
        curFont = '';
        g.fillStyle = o.fg;
        g.fillText(label.text, px, py + label.h * ch / 2, label.w * cw);
        continue;
      }
      if (o.ch === '▄' || o.ch === '▀' || o.ch === '█' || o.ch === '▌' || o.ch === '▐' || o.ch === '▛' || o.ch === '▜' || o.ch === '▙' || o.ch === '▟') {
        if (glowOn) { g.shadowBlur = 0; glowOn = false; }
        g.fillStyle = o.fg;
        const x0 = Math.floor(px);
        const xm = Math.floor(px + cw / 2);
        const x1 = Math.ceil(px + cw) + 1;
        const y0 = Math.floor(py);
        const ym = Math.floor(py + ch / 2);
        const y1 = Math.ceil(py + ch) + 1;
        if (o.ch === '█') g.fillRect(x0, y0, x1 - x0, y1 - y0);
        else if (o.ch === '▀') g.fillRect(x0, y0, x1 - x0, ym - y0);
        else if (o.ch === '▄') g.fillRect(x0, ym, x1 - x0, y1 - ym);
        else if (o.ch === '▌') g.fillRect(x0, y0, xm - x0, y1 - y0);
        else if (o.ch === '▐') g.fillRect(xm, y0, x1 - xm, y1 - y0);
        else if (o.ch === '▛') { g.fillRect(x0, y0, x1 - x0, ym - y0); g.fillRect(x0, ym, xm - x0, y1 - ym); }
        else if (o.ch === '▜') { g.fillRect(x0, y0, x1 - x0, ym - y0); g.fillRect(xm, ym, x1 - xm, y1 - ym); }
        else if (o.ch === '▙') { g.fillRect(x0, ym, x1 - x0, y1 - ym); g.fillRect(x0, y0, xm - x0, ym - y0); }
        else { g.fillRect(x0, ym, x1 - x0, y1 - ym); g.fillRect(xm, y0, x1 - xm, ym - y0); }
        continue;
      }
      if (o.ch === '◢' || o.ch === '◣' || o.ch === '◤' || o.ch === '◥') {
        if (glowOn) { g.shadowBlur = 0; glowOn = false; }
        g.fillStyle = o.fg;
        g.beginPath();
        if (o.ch === '◢') {
          g.moveTo(px + cw + 1, py);
          g.lineTo(px + cw + 1, py + ch + 1);
          g.lineTo(px, py + ch + 1);
        } else if (o.ch === '◣') {
          g.moveTo(px, py);
          g.lineTo(px + cw + 1, py + ch + 1);
          g.lineTo(px, py + ch + 1);
        } else if (o.ch === '◤') {
          g.moveTo(px, py);
          g.lineTo(px + cw + 1, py);
          g.lineTo(px, py + ch + 1);
        } else {
          g.moveTo(px, py);
          g.lineTo(px + cw + 1, py);
          g.lineTo(px + cw + 1, py + ch + 1);
        }
        g.closePath();
        g.fill();
        continue;
      }
      // Seamless vector Almanac segmented visual stamina meters ('▰', '▱', '▏', '▕')
      if (o.ui && !o.label && '▰▱▏▕'.includes(o.ch)) {
        if (glowOn) { g.shadowBlur = 0; glowOn = false; }
        const segH = Math.max(4, Math.round(ch * 0.46));
        const segY = Math.round(py + (ch - segH) / 2);
        const padX = Math.max(1, Math.round(cw * 0.1));
        const segW = Math.max(2, Math.round(cw) - padX * 2);
        if (o.ch === '▰') {
          g.fillStyle = o.fg;
          g.fillRect(Math.round(px) + padX, segY, segW, segH);
        } else if (o.ch === '▱') {
          g.fillStyle = '#404040';
          g.fillRect(Math.round(px) + padX, segY + Math.max(1, Math.floor(segH * 0.35)), segW, Math.max(2, Math.round(segH * 0.3)));
        } else if (o.ch === '▏') {
          const capW = Math.max(1, Math.round(cw * 0.18));
          g.fillStyle = o.fg;
          g.fillRect(Math.round(px + cw - capW - 1), segY - 1, capW, segH + 2);
        } else {
          const capW = Math.max(1, Math.round(cw * 0.18));
          g.fillStyle = o.fg;
          g.fillRect(Math.round(px + 1), segY - 1, capW, segH + 2);
        }
        continue;
      }
      // Seamless vector box-drawing rules & rounded modal corners (no vertical/horizontal font gaps)
      if (o.ui && !o.label && '─│┬┴├┤╭╮╰╯═╪╧║'.includes(o.ch)) {
        if (glowOn) { g.shadowBlur = 0; glowOn = false; }
        const cx = px + cw / 2;
        const cy = py + ch / 2;
        const xL = Math.floor(px);
        const xR = Math.ceil(px + cw);
        const yT = Math.floor(py);
        const yB = Math.ceil(py + ch);
        const rad = Math.min(cw, ch) * 0.42;
        g.strokeStyle = o.fg;
        g.lineWidth = Math.max(1.25, Math.round(fontPx / 11));
        g.beginPath();
        if ('─│┬┴├┤'.includes(o.ch)) {
          if (o.ch !== '│') {
            g.moveTo(o.ch === '├' ? cx : xL, cy);
            g.lineTo(o.ch === '┤' ? cx : xR, cy);
          }
          if (o.ch !== '─') {
            g.moveTo(cx, o.ch === '┬' ? cy : yT);
            g.lineTo(cx, o.ch === '┴' ? cy : yB);
          }
        } else if (o.ch === '╭') {
          g.moveTo(cx, yB);
          g.arcTo(cx, cy, xR, cy, rad);
          g.lineTo(xR, cy);
        } else if (o.ch === '╮') {
          g.moveTo(xL, cy);
          g.arcTo(cx, cy, cx, yB, rad);
          g.lineTo(cx, yB);
        } else if (o.ch === '╰') {
          g.moveTo(cx, yT);
          g.arcTo(cx, cy, xR, cy, rad);
          g.lineTo(xR, cy);
        } else if (o.ch === '╯') {
          g.moveTo(xL, cy);
          g.arcTo(cx, cy, cx, yT, rad);
          g.lineTo(cx, yT);
        } else if (o.ch === '║') {
          const lw = Math.max(1, Math.round(fontPx / 11));
          const gap = Math.max(lw + 1, Math.round(cw * 0.16));
          const left = Math.round(cx) - gap - (lw >> 1);
          g.fillStyle = o.fg;
          g.fillRect(left, yT - 1, lw, yB - yT + 2);
          g.fillRect(left + gap * 2, yT - 1, lw, yB - yT + 2);
        } else {
          // fence: two rails ('═'), a post through them ('╪'), or the panel's edge post ending on them ('╧')
          // The rails are whole-pixel rectangles that lap 1px into the cells either side, so they
          // stay unbroken when a dirty-rect repaint lays its background over a neighbour's edge.
          const lw = Math.max(1, Math.round(fontPx / 11));
          const gap = Math.max(lw + 1, Math.round(ch * 0.11));
          const top = Math.round(cy) - gap - (lw >> 1);
          g.fillStyle = o.fg;
          g.fillRect(xL - 1, top, xR - xL + 2, lw);
          g.fillRect(xL - 1, top + gap * 2, xR - xL + 2, lw);
          if (o.ch === '╪') {
            g.moveTo(cx, top - gap);
            g.lineTo(cx, top + gap * 3 + lw);
          } else if (o.ch === '╧') {
            g.moveTo(cx, yT);
            g.lineTo(cx, top + lw);
          }
        }
        g.stroke();
        continue;
      }
      if (o.token) {
        if (glowOn) { g.shadowBlur = 0; glowOn = false; }
        drawToken(o, px, py);
      }
      const f = `${o.bold ? 'bold ' : ''}${fontPx}px ${font}`;
      if (f !== curFont) {
        g.font = f;
        curFont = f;
      }
      if (o.glow) {
        g.shadowColor = o.glow;
        g.shadowBlur = (o.glowR ?? 6) * (m.crt ? 1.4 : 1);
        glowOn = true;
      } else if (glowOn) {
        g.shadowBlur = 0;
        glowOn = false;
      }
      g.fillStyle = o.fg;
      g.fillText(fallback?.[o.ch] ?? o.ch, px, py + ch / 2 + 1);
    }
  }
  // a glyph's glow must not leak into the passes below (detail accents, overlays, CRT scanlines)
  g.shadowBlur = 0;
  glowOn = false;
  // batched two-tone detail accents (blossoms, fruit, companion marks, crop foliage)
  if (ds.length) {
    g.font = `bold ${fontPx / 2}px ${font}`;
    for (let i = 0; i < ds.length; i++) {
      g.fillStyle = df[i];
      g.fillText(ds[i], dx[i], dy[i]);
    }
  }
  // the player mid-step, over the cells it is crossing
  for (const [o, px, py] of sliding) {
    g.shadowBlur = 0;
    drawToken(o, px, py);
    g.font = `${o.bold ? 'bold ' : ''}${fontPx}px ${font}`;
    if (o.glow) {
      g.shadowColor = o.glow;
      g.shadowBlur = (o.glowR ?? 6) * (m.crt ? 1.4 : 1);
    }
    g.fillStyle = o.fg;
    g.fillText(o.ch, px, py + ch / 2 + 1);
    g.shadowBlur = 0;
    if (o.detail) {
      g.font = `bold ${fontPx / 2}px ${font}`;
      g.fillStyle = o.detail.fg;
      g.fillText(o.detail.ch, px + cw * 0.48, py + ch * 0.3);
    }
  }

  // shoreline foam, connected tilled-plot borders, and connected AoE tool reticles
  // at least two device pixels: single-pixel lines vanish on low-DPI screens and in recordings
  const fw = Math.max(2 / (m.dpr ?? 1), Math.round(ch / 12));
  const pw = Math.max(1.5 / (m.dpr ?? 1), Math.round(ch / 14));
  const aw = Math.max(1.5 / (m.dpr ?? 1), Math.round(ch / 13));
  const bh = Math.max(2 / (m.dpr ?? 1), Math.round(ch / 10));
  for (let y = Y0; y < Y1; y++) {
    const row = frame[y];
    for (let x = X0; x < X1; x++) {
      const o = row[x];
      if (!o.foam && !o.plot && !o.aoe && !o.aoePrimary && !o.subBar) continue;
      const X = Math.floor(x * cw);
      const Y = Math.floor(y * ch);
      const Wc = Math.ceil(cw);
      const Hc = Math.ceil(ch);
      if (o.subBar) {
        const { frac, pos, len, col, track } = o.subBar;
        const barY = Y + Hc - bh;
        g.fillStyle = track;
        g.fillRect(X, barY, Wc, bh);
        const fillW = Math.max(0, Math.min(Wc, Math.round(frac * len * cw - pos * cw)));
        if (fillW > 0) {
          g.fillStyle = col;
          g.fillRect(X, barY, fillW, bh);
        }
      }
      if (o.foam) {
        g.fillStyle = o.foamCol ?? '#c0c0c0';
        if (o.foamA !== undefined) g.globalAlpha = o.foamA;
        if (o.foam & 1) g.fillRect(X, Y, Wc, fw);
        if (o.foam & 4) g.fillRect(X, Y + Hc - fw, Wc, fw);
        if (o.foam & 8) g.fillRect(X, Y, fw, Hc);
        if (o.foam & 2) g.fillRect(X + Wc - fw, Y, fw, Hc);
        g.globalAlpha = 1;
      }
      if (o.plot) {
        g.fillStyle = o.plotCol ?? '#ff9900';
        if (o.plot & 1) g.fillRect(X, Y, Wc, pw);
        if (o.plot & 4) g.fillRect(X, Y + Hc - pw, Wc, pw);
        if (o.plot & 8) g.fillRect(X, Y, pw, Hc);
        if (o.plot & 2) g.fillRect(X + Wc - pw, Y, pw, Hc);
      }
      if (o.aoe) {
        g.globalAlpha = 0.65;
        g.fillStyle = o.aoeCol ?? '#00ffff';
        if (o.aoe & 1) g.fillRect(X, Y, Wc, aw);
        if (o.aoe & 4) g.fillRect(X, Y + Hc - aw, Wc, aw);
        if (o.aoe & 8) g.fillRect(X, Y, aw, Hc);
        if (o.aoe & 2) g.fillRect(X + Wc - aw, Y, aw, Hc);
        g.globalAlpha = 1;
      }
      if (o.aoePrimary) {
        g.globalAlpha = (o.aoe ? 0.8 : 0.62) + (o.actionReticle ? 0.18 : 0);
        g.fillStyle = o.aoe ? (o.aoeCol ?? '#00ffff') : (o.actionReticle ? '#00ffff' : '#c0c0c0');
        const tw = Math.max(1, Math.floor(aw));
        const tk = Math.max(3, Math.round(Math.min(cw, ch) * 0.24));
        g.fillRect(X, Y, tk, tw);
        g.fillRect(X, Y, tw, tk);
        g.fillRect(X + Wc - tk, Y, tk, tw);
        g.fillRect(X + Wc - tw, Y, tw, tk);
        g.fillRect(X, Y + Hc - tw, tk, tw);
        g.fillRect(X, Y + Hc - tk, tw, tk);
        g.fillRect(X + Wc - tk, Y + Hc - tw, tk, tw);
        g.fillRect(X + Wc - tw, Y + Hc - tk, tw, tk);
        g.globalAlpha = 1;
      }
    }
  }
  if (m.crt && X1 > X0 && Y1 > Y0) {
    g.shadowBlur = 0;
    // cover exactly the pixels the background pass just repainted, including its 1px overlap
    // past the rect's right and bottom edges, so partial repaints leave no unlined seams
    const pxX = Math.floor(X0 * cw);
    const pxW = Math.ceil((X1 - X0) * cw) + 1;
    const py0 = Math.floor(Y0 * ch);
    const py1 = Math.floor((Y1 - 1) * ch) + Math.ceil(ch) + 1;
    g.fillStyle = '#000000';
    g.globalAlpha = 0.22;
    for (let sy = py0 + (py0 & 1); sy < py1; sy += 2) {
      g.fillRect(pxX, sy, pxW, 1);
    }
    g.globalAlpha = 1;
  }
  g.restore();
}

/** Cheap change detection so we only repaint when something visible changed. */
export function frameSignature(frame: OutCell[][]): string {
  let s = '';
  for (const row of frame) for (const o of row) s += o.ch + o.fg + o.bg + (o.bold ? 1 : 0) + (o.glow ? 'g' : '') + (o.bloom ? `B${o.bloom.col}${o.bloom.r},${o.bloom.a}` : '') + (o.pool ? `L${o.pool.col}${o.pool.r},${o.pool.a}` : '') + (o.wash !== undefined ? `w${o.wash}` : '') + (o.dark ? 'D' : '') + (o.seed ? (o.seed * 97) | 0 : '') + (o.foam ? 'f' + o.foam + o.foamCol + (o.foamA ?? '') : '') + (o.plot ? 'p' + o.plot + o.plotCol : '') + (o.aoe ? 'a' + o.aoe + o.aoeCol : '') + (o.aoePrimary ? 'P' : '') + (o.actionReticle ? 'A' : '') + (o.face ? `F${o.face[0]},${o.face[1]}` : '') + (o.riding ? 'R' : '') + (o.shift ? `S${o.shift[0].toFixed(3)},${o.shift[1].toFixed(3)}` : '') + (o.ghost ? `G${o.ghost}` : '') + (o.detail ? 'd' + o.detail.ch + o.detail.fg : '') + (o.texture ? `t${o.texture.kind}:${o.texture.x}:${o.texture.y}:${o.textureGlyph}` : '') + (o.label ? `l${o.label.text}:${o.label.scale}:${o.label.w}:${o.label.h}` : '') + (o.subBar ? `b${Math.round(o.subBar.frac * 100)}:${o.subBar.pos}${o.subBar.col}${o.subBar.track}` : '');
  return s;
}
