// Classic look: the world map comes from classic/render, composited under the current
// HUD, menus and dialogs, which stay exactly as the isotope pipeline draws them.
import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import { Screen } from './screen';
import { Game } from './engine';
import { computeFrame } from './enhanced';
import * as classic from './classic/render';
import { usesClassicWorld, classicMask, unionRect, blitClassic } from './classic/composite';

const store: Record<string, string> = {};
before(() => {
  (globalThis as any).localStorage = {
    getItem: (k: string) => store[k] ?? null,
    setItem: (k: string, v: string) => { store[k] = String(v); },
    removeItem: (k: string) => { delete store[k]; },
  };
});

function farm(cols = 100, rows = 34) {
  const s = new Screen(cols, rows);
  s.paletteMode = 'classic';
  const g = new Game(s, true) as any;
  g.new_game('Ash', 'Bramble');
  g.warp('farm', 23, 9);
  g.render();
  return { s, g };
}

describe('classic world', () => {
  test('only the map of a game scene uses the classic look', () => {
    const { s } = farm();
    assert.equal(usesClassicWorld(s), true);
    assert.equal(usesClassicWorld({ ...pick(s), paletteMode: 'isotope' }), false);
    assert.equal(usesClassicWorld({ ...pick(s), scene: 'title' }), false, 'the title page keeps its own look');
    assert.equal(usesClassicWorld({ ...pick(s), highContrast: true }), false, 'high contrast keeps the plain pipeline');
    assert.equal(usesClassicWorld({ ...pick(s), ctx: undefined }), false);
  });

  test('the HUD, menus and dialogs are drawn the same as the isotope palette', () => {
    const { s } = farm();
    const asClassic = computeFrame(s, 0);
    s.paletteMode = 'isotope';
    const asIsotope = computeFrame(s, 0);
    assert.deepEqual(asClassic, asIsotope);
  });

  test('the mask covers the map and leaves out the side panel, labels and boxes', () => {
    const { s } = farm();
    const ctx = s.ctx!;
    const chrome = computeFrame(s, 0);
    let mask = classicMask(s, chrome);
    const at = (x: number, y: number) => mask[y * s.w + x];

    let mapCells = 0;
    for (let y = 0; y < s.h; y++) {
      for (let x = 0; x < s.w; x++) {
        if (!at(x, y)) continue;
        mapCells++;
        assert.ok(x < ctx.divX && y < ctx.divY, `masked cell (${x},${y}) lies outside the map`);
        assert.notEqual(s.tags[y][x]?.t, 'ui', `masked cell (${x},${y}) is HUD`);
        assert.ok(!chrome[y][x].ui, `masked cell (${x},${y}) is chrome`);
      }
    }
    assert.ok(mapCells > ctx.divX * (ctx.divY - 2) * 0.8, `most of the map is classic (${mapCells} cells)`);

    s.box(4, 4, 20, 6, '09', '00', 'Menu', '07', { kind: 'hud', accent: '09' });
    mask = classicMask(s, computeFrame(s, 0));
    for (let y = 4; y < 10; y++) for (let x = 4; x < 24; x++) assert.equal(at(x, y), 0, `box cell (${x},${y}) is not classic`);
  });

  test('the classic renderer lays coloured ground, not black', () => {
    const { s } = farm();
    const ctx = s.ctx!;
    const frame = classic.computeFrame(s, 0);
    let cells = 0;
    let black = 0;
    for (let y = 1; y < ctx.divY; y++) {
      for (let x = 0; x < ctx.divX; x++) {
        cells++;
        if (/^#0{6}$/i.test(frame[y][x].bg)) black++;
      }
    }
    assert.ok(black / cells < 0.2, `farm ground should be tinted (${black}/${cells} black)`);
  });

  test('unionRect joins dirty rects and passes a lone one through', () => {
    const a = { x0: 2, y0: 3, x1: 5, y1: 6 };
    const b = { x0: 4, y0: 1, x1: 9, y1: 4 };
    assert.deepEqual(unionRect(a, b), { x0: 2, y0: 1, x1: 9, y1: 6 });
    assert.equal(unionRect(null, b), b);
    assert.equal(unionRect(a, null), a);
    assert.equal(unionRect(null, null), null);
  });

  test('blitClassic copies one run per row of masked cells on whole device pixels', () => {
    const w = 6;
    const mask = new Uint8Array(w * 3);
    // row 0: cells 1..3; row 1: cells 0 and 4..5; row 2: nothing
    for (const x of [1, 2, 3]) mask[x] = 1;
    for (const x of [0, 4, 5]) mask[w + x] = 1;
    const calls: number[][] = [];
    const g = {
      save() {},
      restore() {},
      setTransform() {},
      drawImage(_img: unknown, ...a: number[]) { calls.push(a); },
    } as any;
    blitClassic(g, {} as any, mask, w, { x0: 0, y0: 0, x1: w, y1: 3 }, 10, 20, 1.5);
    assert.deepEqual(calls, [
      [15, 0, 45, 30, 15, 0, 45, 30],
      [0, 30, 15, 30, 0, 30, 15, 30],
      [60, 30, 30, 30, 60, 30, 30, 30],
    ]);
    for (const c of calls) for (const v of c) assert.ok(Number.isInteger(v), 'whole device pixels');

    calls.length = 0;
    blitClassic(g, {} as any, mask, w, { x0: 2, y0: 0, x1: 4, y1: 1 }, 10, 20, 1);
    assert.deepEqual(calls, [[20, 0, 20, 20, 20, 0, 20, 20]], 'clipped to the dirty rect');
  });

  test('classic drawFrame never leaks player glow shadowBlur onto adjacent micro-detail tiles', () => {
    const frame: classic.OutCell[][] = [[
      {
        ch: '☻',
        fg: '#ffffff',
        bg: '#402818',
        bold: true,
        glow: '#ffffff',
        glowR: 5,
        token: '#1a2844',
        rim: '#ffffff',
      },
      {
        ch: ' ',
        fg: '#7a5232',
        bg: '#402818',
        bold: false,
        micro: { kind: 'floor', seed: 0.4, hi: '#6a4a2e', lo: '#2b1b0e' },
      },
    ]];
    const blursDuringRects: number[] = [];
    let blur = 0;
    const g = {
      get shadowBlur() { return blur; },
      set shadowBlur(v: number) { blur = v; },
      shadowColor: '',
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textBaseline: 'middle',
      globalAlpha: 1,
      save() {},
      restore() {},
      beginPath() {},
      ellipse() {},
      arc() {},
      moveTo() {},
      lineTo() {},
      closePath() {},
      fill() {},
      stroke() {},
      fillText() {},
      fillRect(x: number) {
        // Track shadowBlur on micro-detail rects drawn inside cell x=1 (px >= 10)
        if (x >= 10) blursDuringRects.push(blur);
      },
    } as any;
    classic.drawFrame(g, frame, { cw: 10, ch: 20, fontPx: 16, font: 'monospace', dpr: 1, hires: true });
    assert.ok(blursDuringRects.length > 0, 'expected micro-detail rects on the adjacent plank cell');
    assert.ok(blursDuringRects.every((b) => b === 0), `shadowBlur leaked into adjacent micro-detail tile: ${blursDuringRects.join(',')}`);
  });

  test('classic renderer attaches ZX woodcut micro-art to trees and bespoke sprite metadata to the player', () => {
    const { s } = farm();
    const frame = classic.computeFrame(s, 0);
    let treeMicro = 0;
    let playerSprites = 0;
    for (let y = 0; y < frame.length; y++) {
      for (let x = 0; x < frame[y].length; x++) {
        const o = frame[y][x];
        if (o.micro?.kind === 'tree') treeMicro++;
        if (o.entKind === 'player') playerSprites++;
      }
    }
    assert.ok(treeMicro > 0, 'expected farm trees to carry woodcut pixel-art micro-detail');
    assert.equal(playerSprites, 1, 'expected exactly one player pixel sprite on the farm');
  });

  test('broadleaf and conifer tree micro-art stay strictly positive and within cell bounds on lower rows', () => {
    const empty: classic.OutCell = { ch: ' ', fg: '#000000', bg: '#06160c', bold: false };
    const rows: classic.OutCell[][] = Array.from({ length: 12 }, () => [empty, empty]);
    rows[11] = [
      { ch: '♣', fg: '#00c830', bg: '#06160c', bold: true, micro: { kind: 'tree', seed: 0.3, hi: '#40ff60', lo: '#000000', v: 16 } },
      { ch: '♠', fg: '#00c830', bg: '#06160c', bold: true, micro: { kind: 'tree', seed: 0.7, hi: '#40ff60', lo: '#000000', v: 17 } },
    ];
    const cw = 12;
    const ch = 22;
    const badRects: string[] = [];
    const g = {
      shadowBlur: 0, shadowColor: '', fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textBaseline: 'middle', globalAlpha: 1,
      save() {}, restore() {}, beginPath() {}, ellipse() {}, arc() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, stroke() {}, fillText() {},
      fillRect(x: number, y: number, w: number, h: number) {
        if (w <= 0 || h <= 0) badRects.push(`non-positive (${x},${y},${w},${h})`);
        if (y >= 11 * ch && (y < 11 * ch - 1 || y + h > 12 * ch + 2)) {
          badRects.push(`out-of-row (${x},${y},${w},${h})`);
        }
      },
    } as any;
    classic.drawFrame(g, rows, { cw, ch, fontPx: 16, font: 'monospace', dpr: 1, hires: true });
    assert.deepEqual(badRects, [], `tree micro-art drew invalid rects: ${badRects.join('; ')}`);
  });
});

function pick(s: Screen) {
  return { paletteMode: s.paletteMode, scene: s.scene, ctx: s.ctx, highContrast: s.highContrast };
}
