// Compositing: the pixel world is painted on its own layer, and the text frame (HUD, menus,
// dialogs, labels) is drawn on the visible canvas everywhere else. blitLayer copies the layer
// across for the cells pixelMask chooses.

import type { DirtyRect } from '../enhanced';

type Blitter = Pick<CanvasRenderingContext2D, 'drawImage' | 'save' | 'restore' | 'setTransform'>;

/**
 * Copy the pixel layer onto the visible canvas for every masked cell inside `rect` (see
 * pixelMask), one run of neighbouring cells per call. Both canvases are the same size in device pixels; runs are
 * copied on whole device pixels, so partial updates never leave a soft seam.
 */
export function blitLayer(g: Blitter, layer: CanvasImageSource, mask: Uint8Array, w: number, rect: DirtyRect, cw: number, ch: number, dpr: number) {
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
