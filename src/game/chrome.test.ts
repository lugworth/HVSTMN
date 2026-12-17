// Farm HUD chrome: fence rails, the painted tool sign, the ledger, season glyphs and the
// message bullet, on the desktop panel and in the compact phone layout.
import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Screen, VisualStyle } from './screen';
import { Game } from './engine';
import { computeFrame, drawFrame, isWorldCell, STRICT_ISOTOPE_HEXES, WORLD_HEXES, FARM_CHROME, type OutCell } from './enhanced';
import { FENCE_PITCH, SEASON_GLYPHS, fencePost } from './chrome';

const store: Record<string, string> = {};
before(() => {
  (globalThis as any).localStorage = {
    getItem: (k: string) => store[k] ?? null,
    setItem: (k: string, v: string) => { store[k] = String(v); },
    removeItem: (k: string) => { delete store[k]; },
  };
});

function farm(cols: number, rows: number, setup?: (g: any) => void, style?: VisualStyle) {
  const s = new Screen(cols, rows);
  if (style) s.style = style;
  const g = new Game(s, true) as any;
  g.new_game('Ash', 'Bramble');
  g.warp('farm', 23, 9);
  setup?.(g);
  g.render();
  return { s, g, out: computeFrame(s, 0) };
}
const text = (cells: { ch: string }[]) => cells.map((o) => o.ch).join('');
const bufRow = (s: Screen, y: number) => s.buf[y].map((c) => c[0]).join('');
const FENCE = '═╪╧';

describe('fence rails', () => {
  test('a rail has a post at both ends, one per pitch, and none crowding the end post', () => {
    const posts = (w: number) => Array.from({ length: w }, (_, i) => (fencePost(i, w) ? '╪' : '═')).join('');
    assert.equal(posts(19), '╪═════╪═════╪═════╪');
    assert.equal(posts(21), '╪═════╪═════╪═══════╪', 'the post 2 cells from the end is dropped');
    assert.equal(posts(1), '╪');
    for (let w = 2; w <= 40; w++) {
      const row = posts(w);
      assert.ok(row.startsWith('╪') && row.endsWith('╪'), `width ${w}`);
      assert.ok(!/╪═{0,1}╪$/.test(row) || w <= 3, `width ${w}: ${row}`);
    }
  });

  test('desktop: the map fence meets the ornate closed almanac frame', () => {
    for (const [w, h] of [[80, 24], [110, 24], [132, 30], [160, 50]]) {
      const { s, out } = farm(w, h);
      const { divX, divY } = s.ctx!;
      const row = out[divY];
      assert.ok(row.slice(0, divX).every((o) => '═╪'.includes(o.ch) && o.ui), `${w}x${h}: ${text(row)}`);
      assert.equal(out[0][divX].ch, '╭');
      assert.equal(out[0][w - 1].ch, '╮');
      assert.equal(out[divY][divX].ch, '╰');
      assert.equal(out[divY][w - 1].ch, '╯');
      assert.ok(text(out[0].slice(divX + 1, w - 1)).includes('◆'), 'top almanac rail has center jewel');
      assert.ok(text(out[divY].slice(divX + 1, w - 1)).includes('◆'), 'bottom almanac rail has center jewel');
      for (let x = 0; x < divX; x++) {
        const o = row[x];
        assert.equal(o.fg, o.ch === '═' ? FARM_CHROME.rail : FARM_CHROME.post);
        assert.equal(o.bg, '#000000');
        if (o.ch === '╪') {
          assert.equal(x % FENCE_PITCH, 3);
          assert.ok(Math.abs(x - divX) > 2, 'no post crowds the panel edge');
        }
      }
      for (let y = 1; y < divY; y++) {
        for (const x of [divX, w - 1]) {
          assert.ok(out[y][x].ch === '│' || out[y][x].ch === '◆');
          assert.equal(out[y][x].fg, out[y][x].ch === '◆' ? FARM_CHROME.post : FARM_CHROME.rail);
        }
      }
    }
  });

  test('desktop: two ornate panel rails replace the blank row and the old cyan rule', () => {
    const { s, out } = farm(80, 24);
    const { divX, divY } = s.ctx!;
    const rails: string[] = [];
    for (let y = 1; y < divY; y++) {
      const cells = out[y].slice(divX + 1, -1).filter((_, i) => s.tags[y][divX + 1 + i]?.k?.startsWith('hud:almanac:'));
      if (!cells.length) continue;
      rails.push(text(cells));
      assert.ok(cells.every((o) => o.ui && o.bg === '#000000' && o.fg === (o.ch === '═' ? FARM_CHROME.rail : FARM_CHROME.post)));
    }
    assert.equal(rails.length, 2, 'two ornate dividers in the desktop almanac');
    assert.ok(rails.every((r) => r.includes('═') && r.includes('◆') && r.startsWith('╪') && r.endsWith('╪')), rails.join('\n'));
  });

  test('a dialog over the divider hides the fence beneath it', () => {
    const { s } = farm(80, 24);
    const { divY } = s.ctx!;
    s.box(20, divY - 3, 30, 5, '0C', '00', 'Note');
    const row = computeFrame(s, 0)[divY];
    assert.ok(row.slice(20, 50).every((o) => !'═╪'.includes(o.ch)), text(row));
    assert.equal(row[10].ch, '═');
  });

  test('Classic keeps its plain rules, top bar and message column', () => {
    const { s } = farm(80, 24, (g) => g.msg('You feel rested.', '05'), 'classic');
    const { divX, divY } = s.ctx!;
    assert.equal(bufRow(s, divY), '-'.repeat(80));
    assert.equal(s.buf[5][divX][0], '|');
    assert.ok(!s.tags.flat().some((t) => t?.k === 'hud:fence' || t?.k === 'hud:sign'));
    assert.ok(!s.ctx!.icons.some((i) => i.icon === 'season' || i.icon === 'note'));
    assert.match(bufRow(s, 0), /^ Spring 1 Mon/);
    assert.ok(s.buf.some((r) => r.map((c) => c[0]).join('').startsWith(' You feel rested.')));
  });

  test('fence glyphs are drawn as joined lines, never as font glyphs', () => {
    const cells: OutCell[] = [...'═╪╧'].map((ch) => ({ ch, fg: FARM_CHROME.rail, bg: '#000000', bold: false, ui: true }));
    const glyphs: string[] = [];
    const rects: number[][] = [];
    const canvas = new Proxy({
      fillText: (t: string) => glyphs.push(t),
      fillRect: (...a: number[]) => rects.push(a),
    }, { get: (target, key) => (key in target ? target[key as keyof typeof target] : () => {}) }) as unknown as CanvasRenderingContext2D;
    drawFrame(canvas, [cells], { cw: 10, ch: 20, fontPx: 16, font: 'monospace', dpr: 1 });
    assert.deepEqual(glyphs, []);
    const rails = rects.filter((r) => r[3] <= 2);
    assert.equal(rails.length, 6, 'two rails per cell');
    assert.ok(rails.every((r) => Number.isInteger(r[1]) && r[2] === 12), 'whole-pixel rails lapping 1px into each neighbour');
    // the same glyph outside the HUD (a barn wall, say) is left to the font
    drawFrame(canvas, [[{ ...cells[0], ui: false }]], { cw: 10, ch: 20, fontPx: 16, font: 'monospace', dpr: 1 });
    assert.ok(glyphs.length > 0 && glyphs.every((g) => g === '═'), glyphs.join());
  });
});

describe('painted tool sign', () => {
  test('desktop: one board the width of the panel, white lettering, cyan key', () => {
    const { s, out } = farm(80, 24);
    const { divX, divY } = s.ctx!;
    const rows = out.slice(0, divY).map((r, y) => ({ y, cells: r.slice(divX + 1).filter((o) => o.bg === FARM_CHROME.board) })).filter((r) => r.cells.length);
    assert.equal(rows.length, 1, 'exactly one sign row');
    const { y, cells } = rows[0];
    assert.equal(cells.length, 19);
    assert.match(text(cells), /^ \[2\] HOE +$/);
    assert.ok(cells.every((o) => o.ui));
    assert.equal(cells[1].fg, '#00ffff');
    assert.equal(cells[5].fg, '#ffffff');
    assert.ok(cells[5].bold);
    assert.match(text(out[y - 1].slice(divX + 1)), /EQUIPPED/);
    assert.ok(out[y - 1].concat(out[y + 1]).every((o) => o.bg !== FARM_CHROME.board), 'cost and level stay off the board');
  });

  test('a long tool name is clipped inside the board, never past it', () => {
    const { s, out } = farm(80, 24, (g) => { g.tool = 'Strawberry Seeds'; g.inv['Strawberry Seeds'] = 3; });
    const { divX, divY } = s.ctx!;
    const cells = out.slice(0, divY).flatMap((r) => r.slice(divX + 1)).filter((o) => o.bg === FARM_CHROME.board);
    assert.equal(cells.length, 19);
    assert.equal(cells[0].ch, ' ');
    assert.equal(cells[18].ch, ' ');
    assert.match(text(cells), /STRAWBERRY SEEDS/);
  });

  test('compact: the tool and its icon share a board hung on the status fence', () => {
    const { s, out } = farm(50, 24, (g) => { g.tool = 'Watering Can'; g.water = 12; });
    const y = s.h - 4;
    const board = out[y].map((o, x) => ({ o, x })).filter(({ o }) => o.bg === FARM_CHROME.board);
    assert.equal(text(board.map((b) => b.o)), '⚒[5] Watering Can ');
    assert.equal(board[0].x, 1);
    assert.equal(board[board.length - 1].x - board[0].x + 1, board.length, 'one unbroken board');
    assert.match(text(out[y]), /Watering Can 12\/30 -2st /, 'the hyphen in the cost stays a hyphen');
    assert.ok(out.every((r, yy) => yy === y || r.every((o) => o.bg !== FARM_CHROME.board)));
  });
});

describe('compact status fence', () => {
  test('rail fills the gaps, posts stand only on clear rail, and the bar is untouched', () => {
    for (const cols of [50, 53, 64, 79]) {
      const { s, out } = farm(cols, 28);
      const y = s.h - 4;
      const row = out[y];
      assert.equal(row[0].ch, '═');
      assert.ok(text(row).includes('╪'), `${cols}: ${text(row)}`);
      assert.ok(!text(row).includes('╧'), 'no panel edge on a phone');
      assert.ok(!text(row).includes('─') && text(row).includes('-2st'), 'the cost keeps its hyphen');
      row.forEach((o, x) => {
        if (o.ch !== '╪') return;
        assert.ok(row[x - 1]?.ch === '═' && row[x + 1]?.ch === '═', `${cols}: post beside text at ${x}`);
      });
      assert.ok(row.some((o) => o.ch === '█'), 'stamina bar still drawn');
      assert.ok(out[0].every((o) => !FENCE.includes(o.ch)), 'the top bar has no fence');
    }
  });
});

describe('ledger', () => {
  test('accounts get dot leaders one cell clear of the label and the value', () => {
    const { s, out } = farm(80, 24);
    const { divX, divY } = s.ctx!;
    const panel = out.slice(1, divY).map((r) => text(r.slice(divX + 3, -1)).trimEnd());
    assert.ok(panel.includes('GOLD ......... 500G'), panel.join('\n'));
    assert.ok(panel.includes('BIN ............ 0G'));
    assert.ok(panel.includes('HELD ............ -'));
    const y = panel.indexOf('GOLD ......... 500G') + 1;
    assert.equal(out[y][divX + 3 + 5].fg, '#404040', 'leaders are the dimmest grey');
  });

  test('gauges and tight rows take no leaders', () => {
    const { s, out } = farm(80, 24, (g) => { g.gold = 98765432109; g.chickens = 3; g.eggs = 2; });
    const { divX, divY } = s.ctx!;
    const panel = out.slice(1, divY).map((r) => text(r.slice(divX + 3, -1)).trimEnd());
    const gold = panel.find((l) => l.startsWith('GOLD'))!;
    assert.match(gold, /^GOLD +98765432109G$/);
    assert.ok(!gold.includes('.'), 'fewer than three leaders are dropped');
    for (const name of ['STAMINA', 'FATIGUE', 'EQUIPPED', 'COOP']) {
      const line = panel.find((l) => l.startsWith(name));
      assert.ok(line && !line.includes('.'), `${name}: ${line}`);
    }
  });
});

describe('season, weather, and status chrome', () => {
  test('desktop: the season heading keeps its cyan accent', () => {
    for (let season = 0; season < 4; season++) {
      const { s, out } = farm(80, 24, (g) => { g.season = season; });
      const { divX, divY } = s.ctx!;
      const hits = out.slice(0, divY).flatMap((r) => r.slice(divX + 1)).filter((o) => (SEASON_GLYPHS as readonly string[]).includes(o.ch));
      assert.equal(hits.length, 0);
      const y = out.slice(0, divY).findIndex((r) => text(r.slice(divX + 1)).includes('YEAR 1'));
      assert.ok(y >= 0);
      assert.ok(out[y].slice(divX + 1).some((o) => o.fg === '#00ffff'), 'season heading is cyan');
      assert.match(text(out[y].slice(divX + 1)).trimStart(), /^[A-Z]+ \/ YEAR 1/);
    }
  });

  test('desktop: one meaning per accent - facing hint and town rank are plain, the moon keeps its colour', () => {
    const GREYS = new Set(['#c0c0c0', '#d0d0d0', '#e0e0e0', '#ffffff']);
    const { s, out } = farm(120, 40);
    const { divX, divY } = s.ctx!;
    const panel = out.slice(0, divY).map((r) => r.slice(divX + 1));
    // the value after a label, skipping leaders and the frame; a long hint wraps to the next row
    const ink = (cells: OutCell[]) => cells.filter((o) => o.ch.trim() && !/^[.|+\-·◆─-╿]$/.test(o.ch));
    const valueAfter = (label: string) => {
      const y = panel.findIndex((r) => text(r).includes(label));
      assert.ok(y >= 0, `${label} row is shown`);
      const tail = ink(panel[y].slice(text(panel[y]).indexOf(label) + label.length));
      return tail.length ? tail : ink(panel[y + 1]);
    };
    const facing = valueAfter('FACING');
    assert.ok(facing.length > 0 && facing.every((o) => GREYS.has(o.fg)), `facing hint is plain text: ${[...new Set(facing.map((o) => o.fg))]}`);
    const rank = valueAfter('TOWN');
    assert.ok(rank.length > 0 && rank.every((o) => GREYS.has(o.fg)), 'town rank is a plain value, not a cyan heading');
    // control: the moon line still carries its accent, and the season heading its cyan
    const moonRow = panel.find((r) => text(r).includes('Moon'))!;
    assert.ok(ink(moonRow).some((o) => !GREYS.has(o.fg)), 'the moon keeps its colour');
    assert.ok(panel.some((r) => text(r).includes('YEAR') && r.some((o) => o.fg === '#00ffff')), 'headings stay cyan');
  });

  test('winter and snow display celestial icon in the ornate almanac', () => {
    const { s, out } = farm(80, 24, (g) => { g.season = 3; g.weather = 'Snow'; g.minutes = 12 * 60; });
    const panel = out.slice(0, s.ctx!.divY).map((r) => text(r.slice(s.ctx!.divX + 1))).join('\n');
    assert.match(panel, /WINTER \/ YEAR 1/);
    assert.match(panel, /❄ SNOW/);
  });

  test('compact top bar shows the season, date and weekday', () => {
    const { out } = farm(50, 24, (g) => { g.season = 2; g.day = 14; });
    assert.match(text(out[0]), /^ ❦Fall 14 Thu Y1 /);
    assert.equal(out[0][1].fg, '#ff9900');
  });

  test('INFO frame keeps ornate chrome, visual stamina meter, and accented player/item text intact', () => {
    const { s, g } = farm(50, 24, (game) => {
      game.name = 'János';
      game.tool = 'Éclair Seeds';
      game.inv['Éclair Seeds'] = 3;
    });
    g.show_panel = true;
    g.render();
    const rendered = computeFrame(s, 0);
    const lowerRail = rendered.findIndex((row, y) => y > 1 && row[17]?.ch === '╰' && row[48]?.ch === '╯');
    assert.ok(lowerRail > 1 && lowerRail < s.ctx!.divY, 'a closed ornate frame fits above the compact status row');
    const frame = rendered.slice(1, lowerRail + 1).map((row) => text(row.slice(17, 49))).join('\n');
    assert.match(frame, /╭═+.*◆.*═+╮/);
    assert.match(frame, /János/);
    assert.match(frame, /Éclair Seeds/);
    assert.match(frame, /▏▰+▕/);
    for (let y = 1; y <= lowerRail; y++) {
      for (let x = 17; x < 49; x++) {
        assert.equal(rendered[y][x].ui, true, `overlay cell ${x},${y}`);
      }
    }
  });

  test('50x24 INFO frame ends above the message rail without being overwritten', () => {
    const { s, g } = farm(50, 24, (game) => { game.msgs = []; game.msg('Message stays visible.', '05'); });
    g.show_panel = true;
    g.render();
    const bottom = s.buf.map((r) => r.map((c) => c[0]).join('')).findIndex((r) => r.includes('Message stays visible.'));
    assert.equal(bottom, 21, `message row ${bottom}`);
    const rail = '+' + '-'.repeat(30) + '+';
    assert.equal(s.buf.slice(1, 20).filter((_, y) => bufRow(s, y + 1).slice(17, 49) === rail).length, 2);
    assert.ok(!bufRow(s, 20).includes('Message'));
    assert.ok(bufRow(s, 21).includes('Message stays visible.'));
  });

  test('a dialog over the almanac covers the season heading', () => {
    const { s } = farm(80, 24);
    s.box(s.ctx!.divX + 1, 0, 80 - s.ctx!.divX - 1, 12, '0C', '00', 'Note');
    const out = computeFrame(s, 0);
    assert.ok(out.every((row) => !text(row).includes('SPRING / YEAR 1')));
  });

  test('desktop: the newest message gets a leaf bullet in fence-post brown', () => {
    const { s, out } = farm(80, 24, (g) => { g.msgs = []; g.msg('older', '05'); g.msg('You tilled the soil.', '0B'); });
    const row = out[s.h - 1];
    assert.match(text(row), /^ ❧ You tilled the soil\. *$/);
    assert.equal(row[1].fg, FARM_CHROME.post);
    assert.equal(row[3].fg, '#33ff00', 'the message keeps its own colour');
    assert.equal(out.flat().filter((o) => o.ch === '❧').length, 1);
  });

  test('a long desktop message is cut to the row, bullet included', () => {
    const { s, out } = farm(80, 24, (g) => g.msg('x'.repeat(200), '05'));
    const row = text(out[s.h - 1]);
    assert.equal(row.length, 80);
    assert.match(row, /^ ❧ x{76} $/);
  });

  test('compact: the bullet takes the left margin and wrapping keeps its full width', () => {
    const long = 'Wheeeet! Your horse gallops to your side! Riding at 2x speed! (Press Shift+H to dismount)';
    const { s, out } = farm(53, 28, (g) => { g.msgs = []; g.msg('~ Your Farm ~', '05'); g.msg(long, '09'); });
    const rows = [25, 26, 27].map((y) => text(out[y]));
    const first = rows.findIndex((r) => r.startsWith('❧'));
    assert.ok(first >= 0, rows.join('|'));
    assert.match(rows[first], /^❧Wheeeet!/);
    assert.equal(rows.filter((r) => r.includes('❧')).length, 1, 'continuation lines have no bullet');
    assert.equal(bufRow(s, 25 + first)[1], 'W', 'text still starts in column 1');
    assert.ok(rows.join(' ').replace(/\s+/g, ' ').includes('to dismount)'));
  });

  test('no messages, no bullet', () => {
    for (const cols of [80, 50]) {
      const { out } = farm(cols, 24, (g) => { g.msgs = []; });
      assert.ok(!out.flat().some((o) => o.ch === '❧'));
    }
  });
});

describe('chrome colours', () => {
  test('chrome comes strictly from the 16 Isotope colours and the world from the world palette, day and night', () => {
    const allowed = new Set(STRICT_ISOTOPE_HEXES);
    const world = new Set(WORLD_HEXES);
    for (const hex of Object.values(FARM_CHROME)) assert.ok(allowed.has(hex), hex);
    for (const cols of [80, 50]) {
      for (const minutes of [12 * 60, 23 * 60]) {
        const { s, out } = farm(cols, 24, (g) => { g.minutes = minutes; g.season = 3; g.weather = 'Snow'; });
        let chrome = 0;
        for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
          const o = out[y][x];
          const ok = isWorldCell(o, s.tags[y][x], s.boxes, x, y) ? world : allowed;
          if (ok === allowed) chrome++;
          assert.ok(ok.has(o.fg) && ok.has(o.bg), `${ok === world ? 'world' : 'chrome'} ${o.ch} ${o.fg} / ${o.bg}`);
        }
        assert.ok(chrome > 0, 'the HUD is checked against Isotope');
      }
    }
  });

  test('wood is used for chrome only: nothing else in the HUD takes the board colour', () => {
    const { s, out } = farm(80, 24);
    const { divX, divY } = s.ctx!;
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      const o = out[y][x];
      if (o.bg !== FARM_CHROME.board) continue;
      assert.equal(s.tags[y][x]?.k, 'hud:sign');
      assert.ok(x > divX && y < divY);
    }
  });

  test('the toolbar CSS variables mirror the colours the canvas draws', () => {
    const css = readFileSync(new URL('../../app/globals.css', import.meta.url), 'utf8');
    const v = (name: string) => new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`).exec(css)?.[1];
    assert.equal(v('fence-rail'), FARM_CHROME.rail);
    assert.equal(v('fence-post'), FARM_CHROME.post);
    assert.equal(v('sign-board'), FARM_CHROME.board);
    assert.match(css, /\.game-toolbar \{[^}]*border-top: 1px solid var\(--fence-rail\)/);
    assert.match(css, /\.game-sep::before \{ content: "╪"/);
  });

  test('hovers and title bands use the sign-board wash; only primary and selected states are solid', () => {
    const css = readFileSync(new URL('../../app/globals.css', import.meta.url), 'utf8');
    const rule = (sel: string) => new RegExp(`${sel} \\{([^}]*)\\}`).exec(css)?.[1] ?? '';
    assert.match(css, /--sign-wash: color-mix\(in srgb, var\(--sign-board\) \d+%, var\(--base00\)\)/);
    for (const sel of ['\\.game-control:hover', '\\.menu-header', '\\.cloud-header']) {
      assert.match(rule(sel), /background: var\(--sign-wash\)/, sel);
    }
    assert.match(rule('\\.game-control-primary'), /background: var\(--sign-board\)/, 'the primary action stays a solid sign');
    assert.doesNotMatch(rule('\\.game-toolbar'), /box-shadow/, 'one rail above the toolbar, not a rail and a blue line');
  });

  test('Pixelify Sans is the display face for the controls; the grid and body text stay in HRVSTMN Mono', () => {
    const css = readFileSync(new URL('../../app/globals.css', import.meta.url), 'utf8');
    const faces = [...css.matchAll(/@font-face \{[^}]*font-family: "HRVSTMN Display";[^}]*src: url\("([^"]+)"\)[^}]*font-weight: (\d+)/g)];
    assert.deepEqual(faces.map((f) => [f[1], f[2]]), [['/fonts/PixelifySans.woff2', '400'], ['/fonts/PixelifySans-Bold.woff2', '700']]);
    for (const [file] of faces.map((f) => [f[1]])) {
      assert.ok(readFileSync(new URL(`../../public${file}`, import.meta.url)).length > 1000, `${file} is bundled`);
    }
    assert.match(readFileSync(new URL('../../public/fonts/LICENSE-PixelifySans.txt', import.meta.url), 'utf8'), /SIL Open Font License/);
    assert.match(css, /--font-display: "HRVSTMN Display", "HRVSTMN Mono"/, 'falls back to the grid font');
    for (const sel of ['\\.game-toolbar \\{', '\\.game-menu \\{']) assert.match(css, new RegExp(`${sel}[^}]*font-family: var\\(--font-display\\)`), sel);
    assert.match(css, /\.pad-btn,\s*\.dpad-arm \{[^}]*font: 700 [^;]*var\(--font-display\)/);
    assert.match(css, /html, body \{[^}]*font-family: "HRVSTMN Mono"/, 'the page itself stays monospace');
  });
});

describe('tool XP and fatigue sub-bars', () => {
  test('desktop: upgradable tool level row and fatigue row carry snapped strict-Isotope subBars', () => {
    const allowed = new Set(STRICT_ISOTOPE_HEXES);
    const { s, out } = farm(80, 24, (g) => {
      g.tool = 'Hoe';
      g.tool_exp['Hoe'] = 45;
      g.fatigue = 30;
    });
    const { divX, divY } = s.ctx!;
    const subRows = out
      .slice(0, divY)
      .map((r) => r.slice(divX + 1).filter((o) => o.subBar))
      .filter((cells) => cells.length > 0);
    assert.equal(subRows.length, 2, 'tool XP row and fatigue row each carry a subBar');
    const [xpBar, fatBar] = subRows;
    assert.equal(xpBar.length, 19);
    assert.ok(xpBar.every((o, i) => o.subBar!.pos === i && o.subBar!.len === 19));
    assert.ok(Math.abs(xpBar[0].subBar!.frac - 0.45) < 1e-6);
    assert.ok(allowed.has(xpBar[0].subBar!.col) && allowed.has(xpBar[0].subBar!.track));
    assert.ok(xpBar.every((o) => o.bg !== FARM_CHROME.board), 'subBar sits below the sign, never on it');
    assert.equal(fatBar.length, 19);
    assert.ok(Math.abs(fatBar[0].subBar!.frac - 0.3) < 1e-6);
    assert.ok(allowed.has(fatBar[0].subBar!.col) && allowed.has(fatBar[0].subBar!.track));

    const seeds = farm(80, 24, (g) => {
      g.tool = 'Turnip Seeds';
      g.inv['Turnip Seeds'] = 2;
    });
    const seedSubRows = seeds.out
      .slice(0, seeds.s.ctx!.divY)
      .map((r) => r.slice(seeds.s.ctx!.divX + 1).filter((o) => o.subBar))
      .filter((cells) => cells.length > 0);
    assert.equal(seedSubRows.length, 1, 'seed bags have no XP bar (only fatigue subBar remains)');
  });
});

