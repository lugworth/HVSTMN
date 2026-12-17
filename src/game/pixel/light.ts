// Spectrum-style light for the pixel world.
//
// A Spectrum can't blend, so light here is never a translucent wash. The land is drawn in a few
// whole colour sets (night blue, dusk without BRIGHT, full day) and a light source swaps a pool of
// pixels up to a brighter set. The pool's edge is an ordered (Bayer) dither in art pixels, anchored
// to the world so the pattern holds still while the camera moves. Shadows are the same idea in
// reverse: a checkerboard of black pixels. Everything here is pure (no canvas) so it can be tested.

import { cellHash } from './sprites';

/**
 * How the outdoors is lit. Spectrum games changed attributes rather than blending, so the
 * light steps: 'dusk' drops BRIGHT (the evening and the hour before dawn), 'night' repaints
 * the land in blue ink with lit windows and lamps still yellow.
 */
export type Light = 'day' | 'dusk' | 'night' | 'warm';

/** The sky's lights from darkest to brightest. ('warm' is lamplight: see litColour.) */
export const LIGHT_STEPS: readonly Light[] = ['night', 'dusk', 'day'];

/** Every colour set the painter draws with. */
export const ALL_LIGHTS: readonly Light[] = ['night', 'dusk', 'day', 'warm'];

/**
 * The colour sets a light source lifts pixels through, from the base light up: lamplight at
 * night (and always underground) is a warm ring of reds and yellows round a core that shows
 * true colours.
 */
export function lightLadder(base: Light, mine: boolean): Light[] {
  if (base === 'night' || mine) return ['warm', 'day'];
  if (base === 'dusk') return ['day'];
  return [];
}

export function lightAt(minutes: number): Light {
  const h = minutes / 60;
  if (h >= 6 && h < 17.5) return 'day';
  if ((h >= 17.5 && h < 19.5) || (h >= 4.5 && h < 6)) return 'dusk';
  return 'night';
}

/** Art pixels per tile (the pack is 8×8). */
export const ART = 8;

/** 4×4 Bayer matrix, 0..15. */
export const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const;

/** The ordered-dither threshold (0..1) of a world art pixel. */
export function bayerAt(ax: number, ay: number): number {
  return (BAYER4[(ay & 3) * 4 + (ax & 3)] + 0.5) / 16;
}

/** A pool of light: centre and radius in world tiles (x + 0.5 is a tile's middle). */
export type Glow = { x: number; y: number; r: number; flicker: number };

/** Light-giving tiles: [radius in tiles, flicker]. Lamps hold steady, fires breathe. */
const GLOW_TILES: Record<string, [number, number]> = {
  lamp: [3.4, 0.03],
  farm_lamp: [3.4, 0.03],
  farm_shell_lamp: [2.8, 0.03],
  town_lantern: [3.6, 0.03],
  fireplace: [4.6, 0.09],
  kitchen: [1.6, 0.05],
  // the market stall hangs a lantern after dark
  stall: [2.4, 0.03],
  // a television's blue flicker in a dark room
  tv: [2.4, 0.12],
  // daylight down the shaft of the ladder you came in by
  up: [2.8, 0],
  exit: [2.8, 0],
  pocket_geode: [1.5, 0.06],
};

/** The glow a tile gives off (when lamps are lit), or null. */
export function tileGlow(tile: string, x: number, y: number): Glow | null {
  const g = GLOW_TILES[tile];
  return g ? { x: x + 0.5, y: y + 0.5, r: g[0], flicker: g[1] } : null;
}

/** A lit window spills a little light down the wall and onto the ground in front of it. */
export function windowGlow(x: number, y: number): Glow {
  return { x: x + 0.5, y: y + 1.1, r: 1.9, flicker: 0.02 };
}

/** An open door of a lit house throws a short fan of light onto the step. */
export function doorGlow(x: number, y: number): Glow {
  return { x: x + 0.5, y: y + 1, r: 1.6, flicker: 0.02 };
}

/** The lantern the player carries: small outdoors at night, a candle's reach indoors, wide in the mine. */
export function lanternGlow(x: number, y: number, where: 'mine' | 'indoor' | 'outdoor'): Glow {
  const r = where === 'mine' ? 6.2 : where === 'indoor' ? 4.4 : 3.1;
  return { x: x + 0.5, y: y + 0.5, r, flicker: where === 'outdoor' ? 0.02 : 0.05 };
}

/**
 * Whether a window is lit at this time of evening. Most of the valley's windows light at dusk and
 * go dark one by one as the night gets late; a few stay up until morning.
 */
export function windowLit(x: number, y: number, minutes: number): boolean {
  const h = minutes / 60;
  const lamps = h >= 17.5 || h < 6;
  if (!lamps) return false;
  const late = h >= 24 || h < 6 ? 1 : Math.max(0, (h - 21) / 3);
  return cellHash(x, y, 41) >= 0.15 + late * 0.6;
}

/** A stepped flicker (-1..1) that changes six times a second, so a flame jumps like a sprite frame. */
function flickerAt(g: Glow, t: number): number {
  if (!g.flicker || !t) return 0;
  return cellHash(Math.floor(g.x * 8), Math.floor(g.y * 8), Math.floor(t * 6)) * 2 - 1;
}

/**
 * The light level of each art pixel over a block of tiles: 0 is the base light, 1 and up are steps
 * brighter (capped at `steps`). Pixels are row-major, `cols * ART` wide; (wx0, wy0) is the block's
 * top-left world tile. Null when nothing is lit.
 */
export function lightLevels(glows: Glow[], wx0: number, wy0: number, cols: number, rows: number, steps: number, t = 0): Uint8Array | null {
  if (!glows.length || steps < 1 || cols <= 0 || rows <= 0) return null;
  const W = cols * ART;
  const H = rows * ART;
  const val = new Float32Array(W * H);
  let any = false;
  for (const g of glows) {
    const r = g.r * (1 + g.flicker * flickerAt(g, t)) * ART;
    if (r <= 0) continue;
    const cx = (g.x - wx0) * ART;
    const cy = (g.y - wy0) * ART;
    const y0 = Math.max(0, Math.floor(cy - r));
    const y1 = Math.min(H - 1, Math.ceil(cy + r));
    const x0 = Math.max(0, Math.floor(cx - r));
    const x1 = Math.min(W - 1, Math.ceil(cx + r));
    for (let py = y0; py <= y1; py++) {
      const dy = py + 0.5 - cy;
      for (let px = x0; px <= x1; px++) {
        const dx = px + 0.5 - cx;
        const d = Math.sqrt(dx * dx + dy * dy) / r;
        if (d >= 1) continue;
        // a bright core and a long dithered fall-off
        const v = Math.min(steps, (1 - d) * steps * 1.6);
        const i = py * W + px;
        if (v > val[i]) {
          val[i] = v;
          any = true;
        }
      }
    }
  }
  if (!any) return null;
  const out = new Uint8Array(W * H);
  const ax0 = wx0 * ART;
  const ay0 = wy0 * ART;
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const i = py * W + px;
      const v = val[i];
      if (!v) continue;
      out[i] = Math.min(steps, Math.floor(v + bayerAt(ax0 + px, ay0 + py)));
    }
  }
  return out;
}

/**
 * Where the sun throws shadows, in art pixels: [dx, dy], or null when it is down or behind
 * cloud. Morning shadows fall west, evening shadows east, and they lengthen towards dusk.
 */
export function sunShadow(minutes: number, weather: string): [number, number] | null {
  if (weather && weather !== 'Sunny') return null;
  const h = minutes / 60;
  if (h < 6 || h >= 19) return null;
  const s = Math.max(-1, Math.min(1, (h - 12.5) / 6));
  return [Math.round(s * 6), 2 + Math.round(Math.abs(s) * 2)];
}

/**
 * Which art pixels lie in shadow: each caster tile (column, row in the block) throws its own
 * square `shift` art pixels away, as a checkerboard so it darkens without hiding the ground.
 * `solid(i, j)` marks tiles that are themselves tall (a wall can't be shaded by its own roof).
 */
export function shadowMask(
  casters: [number, number][],
  cols: number,
  rows: number,
  shift: [number, number],
  solid: (i: number, j: number) => boolean,
  ax0 = 0,
  ay0 = 0,
): Uint8Array | null {
  if (!casters.length) return null;
  const W = cols * ART;
  const H = rows * ART;
  const out = new Uint8Array(W * H);
  let any = false;
  for (const [i, j] of casters) {
    const x0 = i * ART + shift[0];
    const y0 = j * ART + shift[1];
    for (let py = Math.max(0, y0); py < Math.min(H, y0 + ART); py++) {
      for (let px = Math.max(0, x0); px < Math.min(W, x0 + ART); px++) {
        if (((ax0 + px + ay0 + py) & 1) !== 0) continue;
        if (solid(Math.floor(px / ART), Math.floor(py / ART))) continue;
        out[py * W + px] = 1;
        any = true;
      }
    }
  }
  return any ? out : null;
}

// ------------------------------------------------------------------------- ambient motes

/** One lit art pixel of ambient life: view art-pixel coords and a Spectrum colour ('rrggbb'). */
export type Mote = { x: number; y: number; c: string };

/** Fireflies over the grass on warm nights, each wandering round its own tile and blinking. */
export function fireflies(homes: [number, number][], t: number, max = 24): Mote[] {
  const out: Mote[] = [];
  const n = Math.min(max, Math.floor(homes.length / 14));
  for (let k = 0; k < n; k++) {
    const [i, j] = homes[Math.floor(cellHash(k, 7, 3) * homes.length)];
    const s = cellHash(i, j, k);
    const blink = (t * 0.9 + s * 7) % 3;
    if (blink > 1.7) continue;
    const x = i * ART + 4 + Math.round(5 * Math.sin(t * 0.6 + s * 20));
    const y = j * ART + 4 + Math.round(4 * Math.cos(t * 0.8 + s * 31));
    out.push({ x, y, c: blink < 0.35 || blink > 1.35 ? '00d800' : 'ffff00' });
  }
  return out;
}

/** Butterflies over flowers on bright days: two wing pixels that open and close. */
export function butterflies(homes: [number, number][], t: number, max = 6): Mote[] {
  const out: Mote[] = [];
  const n = Math.min(max, Math.ceil(homes.length / 5));
  const colours = ['ffffff', 'ffff00', 'ff00ff', '00ffff'];
  for (let k = 0; k < n; k++) {
    const [i, j] = homes[Math.floor(cellHash(k, 11, 5) * homes.length)];
    const s = cellHash(i, j, k + 50);
    const x = i * ART + 4 + Math.round(9 * Math.sin(t * 0.45 + s * 17));
    const y = j * ART + 2 + Math.round(6 * Math.sin(t * 0.7 + s * 9) * Math.cos(t * 0.3 + s));
    const c = colours[Math.floor(s * colours.length)];
    if (Math.floor(t * 7 + s * 10) % 2) {
      out.push({ x: x - 1, y, c }, { x: x + 1, y, c });
    } else {
      out.push({ x, y, c }, { x, y: y - 1, c });
    }
  }
  return out;
}

/** Leaves drifting down out of the trees in autumn. */
export function fallingLeaves(trees: [number, number][], t: number, max = 14): Mote[] {
  const out: Mote[] = [];
  const n = Math.min(max, Math.ceil(trees.length / 3));
  const colours = ['d80000', 'd8d800', 'ff0000'];
  for (let k = 0; k < n; k++) {
    const [i, j] = trees[Math.floor(cellHash(k, 13, 7) * trees.length)];
    const s = cellHash(i, j, k + 90);
    const p = (t * 0.18 + s) % 1;
    const x = i * ART + 2 + Math.round(s * 4 + p * 7 + 2 * Math.sin(p * 9 + s * 6));
    const y = j * ART - 6 + Math.round(p * 18);
    out.push({ x, y, c: colours[Math.floor(s * 7) % colours.length] });
  }
  return out;
}

/**
 * Smoke from a chimney at art pixel (x, y): puffs rise, drift with the breeze and thin out.
 * `ink` is the smoke's colour for the light (white by day, blue at night).
 */
export function chimneySmoke(x: number, y: number, t: number, ink: string, seed = 0): Mote[] {
  const out: Mote[] = [];
  for (let n = 0; n < 4; n++) {
    const p = (t * 0.35 + n / 4 + seed) % 1;
    const px = x + Math.round(p * 5 + Math.sin(p * 6 + seed * 9) * 1.5);
    const py = y - 1 - Math.round(p * 15);
    out.push({ x: px, y: py, c: ink });
    if (p < 0.55) out.push({ x: px + 1, y: py, c: ink }, { x: px, y: py - 1, c: ink });
    if (p < 0.25) out.push({ x: px + 1, y: py - 1, c: ink });
  }
  return out;
}
