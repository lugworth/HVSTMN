// The ZX Spectrum palette: Glade's only look. Eight colours at two levels: normal (0xD8, about
// 85% of full, as Spectrum TVs showed them) and BRIGHT (0xFF). Black has no BRIGHT version, so
// there are 15 colours in all. See https://lospec.com/palette-list/zx-spectrum.

/** Normal colours in Spectrum order: black, blue, red, magenta, green, cyan, yellow, white. */
export const ZX_NORMAL = ['000000', '0000d8', 'd80000', 'd800d8', '00d800', '00d8d8', 'd8d800', 'd8d8d8'] as const;
/** BRIGHT colours in the same order (BRIGHT black is still black). */
export const ZX_BRIGHT = ['000000', '0000ff', 'ff0000', 'ff00ff', '00ff00', '00ffff', 'ffff00', 'ffffff'] as const;
/** All 15 Spectrum colours as 'rrggbb'. */
export const ZX_COLOURS: readonly string[] = [...ZX_NORMAL, ...ZX_BRIGHT.slice(1)];

const cache = new Map<string, string>();

/**
 * The Spectrum colour ('rrggbb', no '#') nearest a colour in hue and level. The Spectrum has no
 * greys: dim greys become blue ink (how Spectrum menus showed secondary text), light greys
 * normal white, near-white BRIGHT white.
 */
export function toZx(hex: string): string {
  const h = hex.replace('#', '').toLowerCase().slice(0, 6);
  const hit = cache.get(h);
  if (hit) return hit;
  const r = parseInt(h.slice(0, 2), 16) || 0;
  const g = parseInt(h.slice(2, 4), 16) || 0;
  const b = parseInt(h.slice(4, 6), 16) || 0;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let out: string;
  if (max - min < 40) {
    if (max < 0x30) out = '000000';
    else if (max < 0x90) out = '0000d8';
    else out = max < 0xe8 ? 'd8d8d8' : 'ffffff';
  } else {
    const bit = (v: number) => (v >= max * 0.55 ? 1 : 0);
    const idx = bit(b) | (bit(r) << 1) | (bit(g) << 2);
    out = (max >= 0xec ? ZX_BRIGHT : ZX_NORMAL)[idx];
  }
  if (cache.size > 4096) cache.clear();
  cache.set(h, out);
  return out;
}

/** toZx with a leading '#', for canvas styles. */
export const zxHex = (hex: string): string => `#${toZx(hex)}`;
