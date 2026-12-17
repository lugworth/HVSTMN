// Paint-time Spectrum colours. The text renderer (HUD, menus, dialogs, title, and the text world
// shown in high contrast) thinks in its 16-colour logical palette; the canvas it paints through
// is wrapped here, so every fill, stroke and gradient stop lands on one of the 15 ZX Spectrum
// colours, and text glow (shadowBlur) is off, since a Spectrum showed solid ink on solid paper.

import { toZx } from './zx';

/** A CSS colour string in Spectrum colours; non-colour values (gradients, 'transparent') pass through. */
export function spectrumColour(css: string): string {
  const s = css.trim().toLowerCase();
  if (s.startsWith('#')) {
    let h = s.slice(1);
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join('');
    if (h.length !== 6 && h.length !== 8) return css;
    const zx = toZx(h.slice(0, 6));
    return h.length === 8 ? `#${zx}${h.slice(6)}` : `#${zx}`;
  }
  const m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/.exec(s);
  if (!m) return css;
  const hex = [m[1], m[2], m[3]].map((v) => Math.max(0, Math.min(255, Math.round(+v))).toString(16).padStart(2, '0')).join('');
  const zx = toZx(hex);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(zx.slice(i, i + 2), 16));
  return m[4] === undefined ? `#${zx}` : `rgba(${r}, ${g}, ${b}, ${m[4]})`;
}

const COLOUR_PROPS = new Set(['fillStyle', 'strokeStyle', 'shadowColor']);

/** Wrap a 2D context so everything painted through it is in Spectrum colours. */
export function spectrumContext<T extends CanvasRenderingContext2D>(g: T): T {
  const wrapGradient = (grad: CanvasGradient): CanvasGradient => {
    const add = grad.addColorStop.bind(grad);
    grad.addColorStop = (offset: number, colour: string) => add(offset, spectrumColour(colour));
    return grad;
  };
  return new Proxy(g, {
    get(target, prop) {
      const v = Reflect.get(target, prop, target);
      if (typeof v !== 'function') return v;
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient' || prop === 'createConicGradient') {
        return (...args: number[]) => wrapGradient((v as (...a: number[]) => CanvasGradient).apply(target, args));
      }
      return v.bind(target);
    },
    set(target, prop, value) {
      if (prop === 'shadowBlur') return Reflect.set(target, prop, 0, target);
      if (typeof prop === 'string' && COLOUR_PROPS.has(prop) && typeof value === 'string') {
        return Reflect.set(target, prop, spectrumColour(value), target);
      }
      return Reflect.set(target, prop, value, target);
    },
  });
}
