// The ZX Spectrum look: the palette, and the canvas wrapper that paints the text frame in it.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ZX_COLOURS, ZX_BRIGHT, ZX_NORMAL, toZx } from './zx';
import { spectrumColour, spectrumContext } from './zx-canvas';
import { PALETTE } from './constants';

describe('ZX Spectrum palette', () => {
  test('15 colours: eight at normal level (0xD8) and seven BRIGHT (0xFF), black once', () => {
    assert.equal(new Set(ZX_COLOURS).size, 15);
    for (const c of ZX_NORMAL) assert.match(c, /^(00|d8){3}$/);
    for (const c of ZX_BRIGHT) assert.match(c, /^(00|ff){3}$/);
  });

  test('every logical colour has a Spectrum colour, and the hues survive', () => {
    for (const hex of Object.values(PALETTE)) assert.ok(ZX_COLOURS.includes(toZx(hex)), hex);
    assert.equal(toZx(PALETTE['08']), 'ff0000');
    assert.equal(toZx(PALETTE['0B']), '00ff00');
    assert.equal(toZx(PALETTE['0C']), '00ffff');
    assert.equal(toZx(PALETTE['09']), 'ffff00', 'gold reads as yellow');
    assert.equal(toZx(PALETTE['02']), '0000d8', 'dim grey text reads as blue ink');
    assert.equal(toZx(PALETTE['05']), 'd8d8d8', 'body text is normal white');
    assert.equal(toZx(PALETTE['07']), 'ffffff', 'headings stay BRIGHT white');
  });
});

describe('Spectrum canvas', () => {
  test('CSS colours snap; alpha and non-colours pass through', () => {
    assert.equal(spectrumColour('#ff9900'), '#ffff00');
    assert.equal(spectrumColour('#f90'), '#ffff00');
    assert.equal(spectrumColour('rgb(51, 255, 0)'), '#00ff00');
    assert.equal(spectrumColour('rgba(0, 102, 255, 0.5)'), 'rgba(0, 0, 255, 0.5)');
    assert.equal(spectrumColour('#3300ff80'), '#0000ff80');
    assert.equal(spectrumColour('transparent'), 'transparent');
  });

  test('fills, strokes and gradient stops are Spectrum colours; glow is off', () => {
    const stops: string[] = [];
    const raw: any = {
      fillStyle: '#000000',
      strokeStyle: '#000000',
      shadowColor: '#000000',
      shadowBlur: 0,
      fillRect() { return 'drawn'; },
      createRadialGradient: () => ({ addColorStop: (_o: number, c: string) => stops.push(c) }),
    };
    const g = spectrumContext(raw);
    g.fillStyle = '#cc00ff';
    g.strokeStyle = '#606060';
    g.shadowColor = '#ff0099';
    g.shadowBlur = 12;
    assert.equal(raw.fillStyle, '#ff00ff');
    assert.equal(raw.strokeStyle, '#0000d8');
    assert.equal(raw.shadowColor, '#ff00ff');
    assert.equal(raw.shadowBlur, 0);
    assert.equal((g as any).fillRect(), 'drawn', 'methods still reach the real context');
    g.createRadialGradient(0, 0, 0, 0, 0, 1).addColorStop(0, '#33ff00');
    assert.deepEqual(stops, ['#00ff00']);
  });

  test('the page chrome uses only Spectrum colours', () => {
    const css = readFileSync(new URL('../../app/globals.css', import.meta.url), 'utf8');
    for (const m of css.matchAll(/#([0-9a-f]{6})\b/gi)) assert.ok(ZX_COLOURS.includes(m[1].toLowerCase()), m[0]);
  });
});
