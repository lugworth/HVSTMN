// Classic look compositing: the map is drawn by classic/render into its own layer, and the
// enhanced frame (HUD, menus, dialogs, labels) is drawn on top everywhere else. These helpers
// decide which cells take the classic layer and copy it across.

import type { Screen } from '../screen';
import { inAnyBox, type DirtyRect, type OutCell } from '../enhanced';

/** Does this screen draw its map with the classic renderer? (Never the title screen.) */
export function usesClassicWorld(scr: Pick<Screen, 'paletteMode' | 'scene' | 'ctx' | 'highContrast'>): boolean {
  return scr.paletteMode === 'classic' && scr.scene !== 'title' && !!scr.ctx && !scr.highContrast;
}

/**
 * 1 for each cell the classic layer paints: map cells (and the map's margin) that are not
 * HUD, a label, or under a dialog or menu. Everything else comes from the enhanced frame.
 */
export function classicMask(
  scr: Pick<Screen, 'tags' | 'ctx' | 'boxes' | 'w' | 'h'>,
  chrome: OutCell[][],
): Uint8Array {
  const { w, h } = scr;
  const mask = new Uint8Array(w * h);
  const ctx = scr.ctx;
  if (!ctx) return mask;
  const boxes = scr.boxes ?? [];
  const x1 = Math.min(w, ctx.divX);
  const y1 = Math.min(h, ctx.divY);
  // the map starts at its view's top row (row 0 only when the view reaches it)
  for (let y = Math.max(0, Math.min(1, ctx.view.y)); y < y1; y++) {
    const row = scr.tags[y];
    for (let x = 0; x < x1; x++) {
      const tag = row?.[x];
      if (tag && tag.t === 'ui') continue;
      if (chrome[y]?.[x]?.ui || (boxes.length && inAnyBox(boxes, x, y))) continue;
      mask[y * w + x] = 1;
    }
  }
  return mask;
}

/** The smallest rect holding both (null = nothing changed). */
export function unionRect(a: DirtyRect | null, b: DirtyRect | null): DirtyRect | null {
  if (!a) return b;
  if (!b) return a;
  return { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) };
}

type Blitter = Pick<CanvasRenderingContext2D, 'drawImage' | 'save' | 'restore' | 'setTransform'>;

/**
 * Copy the classic layer onto the visible canvas for every masked cell inside `rect`, one run
 * of neighbouring cells per call. Both canvases are the same size in device pixels; runs are
 * copied on whole device pixels, so partial updates never leave a soft seam.
 */
export function blitClassic(g: Blitter, layer: CanvasImageSource, mask: Uint8Array, w: number, rect: DirtyRect, cw: number, ch: number, dpr: number) {
  const h = mask.length / w;
  const px = (cells: number, size: number) => Math.round(cells * size * dpr);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  const X0 = Math.max(0, rect.x0);
  const X1 = Math.min(w, rect.x1);
  for (let y = Math.max(0, rect.y0); y < Math.min(h, rect.y1); y++) {
    let x = X0;
    while (x < X1) {
      if (!mask[y * w + x]) {
        x++;
        continue;
      }
      const s = x;
      while (x < X1 && mask[y * w + x]) x++;
      const sx = px(s, cw);
      const sy = px(y, ch);
      const sw = px(x, cw) - sx;
      const sh = px(y + 1, ch) - sy;
      if (sw > 0 && sh > 0) g.drawImage(layer, sx, sy, sw, sh, sx, sy, sw, sh);
    }
  }
  g.restore();
}
