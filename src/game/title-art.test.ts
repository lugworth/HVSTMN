import test from 'node:test';
import assert from 'node:assert/strict';

import { LOGO, PALETTE } from './constants';
import { buildTitleCrest, buildTitleDiorama, TITLE_CREST_WIDTH, TITLE_DIORAMA_WIDTH } from './title-art';
import { Game } from './engine';
import { Screen } from './screen';
import { computeFrame, STRICT_ISOTOPE_HEXES } from './enhanced';

test('ornate sculpted GLADE LOGO has uniform width, serif/inline carving, and fits narrow mobile viewports', () => {
  assert.equal(LOGO.length, 5);
  const w = LOGO[0].length;
  assert.ok(w >= 40 && w <= 45, `Expected ornate sculpted logo width in 40..45, got ${w}`);
  for (const row of LOGO) assert.equal(Array.from(row).length, w);
  const joined = LOGO.join('');
  for (const glyph of ['◢', '◣', '◤', '◥', '▛', '▜', '▙', '║', '═', '❖']) {
    assert.ok(joined.includes(glyph), `Expected ornate LOGO to include ${glyph}`);
  }
  // Ensure the leading 'G' keeps an open upper-right gap between its top serif and middle crossbar
  const gRow1 = Array.from(LOGO[1]).slice(0, 7);
  const gRow2 = Array.from(LOGO[2]).slice(0, 7);
  assert.notEqual(gRow1[6], '█', 'G upper-right row 1 must not be a full-height solid wall');
  assert.notEqual(gRow2[6], '█', 'G upper-right row 2 must leave the top half open above the crossbar');
  assert.equal(gRow2[3], ' ', 'G interior counter left of the crossbar must stay open');
});

test('ornate title crest builds royal crown arch, cartouche pillars, and desktop filigree wings in strict PALETTE codes', () => {
  const validCodes = new Set(Object.keys(PALETTE));
  const mobile = buildTitleCrest(50, LOGO[0].length);
  const desktop = buildTitleCrest(100, LOGO[0].length);
  assert.ok(mobile.some((c) => c.ch === '♕' && c.kind === 'crown'), 'Royal crown centerpiece present on mobile');
  assert.ok(mobile.some((c) => c.ch === '◈' && c.kind === 'clasp'), 'Jewelled corner bosses present on mobile');
  assert.ok(desktop.length > mobile.length, 'Desktop viewport adds flanking filigree scroll wings');
  for (const cell of [...mobile, ...desktop]) {
    assert.ok(validCodes.has(cell.col), `Crest palette code ${cell.col} must be in strict Base16 Isotope PALETTE`);
    assert.ok(cell.x >= 0, 'No negative x placements');
  }
  assert.ok(TITLE_CREST_WIDTH <= 48, 'Core ornate cartouche fits 50-col mobile screens cleanly');
});

test('title diorama builds 3x42 pastoral farmstead cells in strict PALETTE codes without legacy bracket labels', () => {
  const validCodes = new Set(Object.keys(PALETTE));
  const rows = buildTitleDiorama();
  assert.equal(rows.length, 3);
  for (const r of rows) assert.equal(r.length, TITLE_DIORAMA_WIDTH);
  const kinds = new Set(rows.flat().filter(Boolean).map((c) => c!.kind));
  for (const required of ['barn_roof', 'cottage_roof', 'window', 'water', 'tree_pine', 'wheat', 'fence'] as const) {
    assert.ok(kinds.has(required), `Expected diorama to contain ${required}`);
  }
  for (const cell of rows.flat()) {
    if (cell) assert.ok(validCodes.has(cell.col), `Diorama code ${cell.col} must be in strict PALETTE`);
  }
});

test('opening page (draw_title + Menu box) strictly uses the 16 Base16 Isotope Dark hexes on mobile (50x28) and desktop (100x34)', () => {
  const strictAllowed = new Set<string>(STRICT_ISOTOPE_HEXES);
  assert.equal(strictAllowed.size, 16);

  for (const [W, H] of [[50, 28], [100, 34]] as const) {
    const s = new Screen(W, H);
    const g = new Game(s, false);
    g.draw_title();
    // Simulate the opening-page Menu box at row 13 alongside the ornate title & diorama
    const bx = Math.floor((W - 32) / 2);
    s.box(bx, 13, 32, 6, '09', '00', 'Menu', '07', { kind: 'hud', accent: '09' });
    s.put(bx + 1, 14, ' > New Game'.padEnd(30, ' '), '00', '0D', true);
    s.put(bx + 1, 16, '   Start your new life.', '04', '00', false);

    const lines = s.buf.map((r) => r.map((c) => c[0]).join(''));
    assert.ok(lines.some((l) => l.includes('a farming tale')), `Subtitle missing at ${W}x${H}`);
    assert.ok(lines[0].includes('♕'), `Ornate crown crest missing on row 0 at ${W}x${H}`);
    assert.ok(!lines.some((l) => l.includes('[Hot Spring]')), 'Legacy [Hot Spring] text removed');
    // Row 12 stays clean breathing room between diorama (rows 9..11) and Menu box (row 13)
    assert.equal(lines[12].trim(), '', 'Row 12 should remain clear breathing room above Menu');

    for (const t of [0, 1.5, 6.4]) {
      const out = computeFrame(s, t);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const o = out[y][x];
          assert.ok(
            strictAllowed.has(o.fg) && strictAllowed.has(o.bg),
            `Off-palette title cell at (${x},${y}) t=${t}: fg=${o.fg} bg=${o.bg}`,
          );
          if (o.glow) {
            assert.ok(strictAllowed.has(o.glow), `Off-palette title glow at (${x},${y}): ${o.glow}`);
          }
        }
      }
    }
  }
});
