import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import { Screen } from './screen';
import { Game } from './engine';
import { computeFrame, stepOffset, STEP_SLIDE_SECS, STEP_BUMP_SECS } from './enhanced';

before(() => {
  const store: Record<string, string> = {};
  (globalThis as any).localStorage = {
    getItem: (k: string) => store[k] ?? null,
    setItem: (k: string, v: string) => { store[k] = String(v); },
    removeItem: (k: string) => { delete store[k]; },
  };
});

const fresh = () => {
  const g = new Game(new Screen(132, 30), true) as any;
  g.new_game('Ash', 'Bramble');
  return g;
};

/** A farm tile with open ground to its right and a wall (something unwalkable) above. */
function openSpot(g: any): [number, number] {
  const m = g.maps.farm;
  for (let y = 2; y < m.h - 2; y++) {
    for (let x = 2; x < m.w - 3; x++) {
      const k = (dx: number, dy: number) => `${x + dx},${y + dy}`;
      if (
        g.walkable('farm', x, y) && g.walkable('farm', x + 1, y) && g.walkable('farm', x + 2, y) &&
        !g.walkable('farm', x, y - 1) && !(k(0, -1) in m.doors) && !(k(0, -1) in m.warps) &&
        !(k(1, 0) in m.doors) && !(k(1, 0) in m.warps) && !(k(2, 0) in m.warps)
      ) return [x, y];
    }
  }
  throw new Error('no open spot on the farm');
}

const place = (g: any) => {
  g.mapname = 'farm';
  g.map = g.maps.farm;
  [g.px, g.py] = openSpot(g);
  g.npc_pos = {};
  g.face = [0, 1];
};

describe('turning, stepping and bumping', () => {
  test('a turn key faces that way without moving', async () => {
    const g = fresh();
    place(g);
    const at = [g.px, g.py];
    await g.handle('turn-right');
    assert.deepEqual(g.face, [1, 0]);
    assert.deepEqual([g.px, g.py], at);
    assert.equal(g.step_fx, null);
  });

  test('a step records a slide from the old tile; a wall records a bump toward it', async () => {
    const g = fresh();
    place(g);
    await g.handle('right');
    assert.equal(g.step_fx.kind, 'slide');
    assert.deepEqual([g.step_fx.dx, g.step_fx.dy], [1, 0]);
    await g.handle('up');
    assert.equal(g.step_fx.kind, 'bump');
    assert.deepEqual([g.step_fx.dx, g.step_fx.dy], [0, -1]);
  });

  test('the slide starts where the token was drawn last frame, so a scrolling camera cannot throw it off', async () => {
    const g = fresh();
    place(g);
    g.render();
    const before = { ...g.player_screen };
    await g.handle('right');
    g.render();
    const step = g.scr.ctx.step;
    assert.equal(step.kind, 'slide');
    assert.deepEqual(step.at, [g.player_screen.x, g.player_screen.y]);
    assert.deepEqual([step.dx, step.dy], [before.x - g.player_screen.x, before.y - g.player_screen.y]);
  });

  test('with reduced motion there is no step animation at all', async () => {
    const g = fresh();
    place(g);
    g.scr.reducedMotion = true;
    g.render();
    await g.handle('right');
    g.render();
    assert.equal(g.scr.ctx.step, undefined);
  });
});

describe('the step animation', () => {
  const slide = { kind: 'slide' as const, at: [5, 5] as [number, number], dx: -1, dy: 0, born: 10 };
  const bump = { kind: 'bump' as const, at: [5, 5] as [number, number], dx: 0, dy: -1, born: 10 };

  test('a slide starts on the old tile, eases out, and finishes inside one walking step', () => {
    assert.deepEqual(stepOffset(slide, 10), [-1, 0]);
    const mid = stepOffset(slide, 10 + STEP_SLIDE_SECS / 2)!;
    assert.ok(mid[0] > -0.5 && mid[0] < 0, 'past halfway by half time (ease-out)');
    assert.equal(stepOffset(slide, 10 + STEP_SLIDE_SECS), null);
    assert.ok(STEP_SLIDE_SECS < 0.1, 'done before the next step at 10 steps a second');
  });

  test('a bump leans a fifth of a cell toward the wall and comes back', () => {
    const peak = stepOffset(bump, 10 + STEP_BUMP_SECS / 2)!;
    assert.ok(Math.abs(peak[1] + 0.2) < 1e-9);
    assert.equal(stepOffset(bump, 10 + STEP_BUMP_SECS), null);
  });

  test('motion off (t = 0) or no step: nothing moves', () => {
    assert.equal(stepOffset(slide, 0), null);
    assert.equal(stepOffset(undefined, 10), null);
  });

  test('mid-slide the player cell carries the offset and the cell it is leaving repaints with it', async () => {
    const g = fresh();
    place(g);
    g.render();
    await g.handle('right');
    g.render();
    const step = g.scr.ctx.step;
    const [x, y] = step.at;
    const out = computeFrame(g.scr, step.born + STEP_SLIDE_SECS / 3);
    assert.ok(out[y][x].shift, 'the token is offset');
    assert.ok(out[y][x + Math.sign(step.dx)].ghost, 'the old cell is marked');
    const done = computeFrame(g.scr, step.born + STEP_SLIDE_SECS);
    assert.equal(done[y][x].shift, undefined);
  });
});

describe('wayfinding signs', () => {
  test('every way into a region (the farm excepted) has a sign beside the path', async () => {
    const { build_valley } = await import('./map');
    const maps = build_valley();
    for (const [name, m] of Object.entries(maps)) {
      if (name === 'farm') continue;
      const ways = new Set(Object.values(m.warps).map((w) => w[0]));
      const signs = Object.entries(m.signs).filter(([, v]) => v.includes('Paths:'));
      assert.equal(signs.length, ways.size, `${name}: ${signs.length} signs for ${ways.size} entrances`);
      for (const [k, text] of signs) {
        assert.equal(m.tile(...(k.split(',').map(Number) as [number, number])), 'sign');
        assert.ok(text.startsWith(`${m.title} — `), text);
        for (const w of ways) assert.ok(text.includes(maps[w].title), `${name} sign names the way to ${w}`);
      }
    }
  });

  test('no sign walls anything off: every door is still reachable from every entrance', async () => {
    const { build_valley } = await import('./map');
    const { TILES } = await import('./constants');
    const maps = build_valley();
    for (const [name, m] of Object.entries(maps)) {
      const open = (x: number, y: number) => m.inside(x, y) && !!TILES[m.tile(x, y)]?.[3];
      for (const start of Object.keys(m.warps)) {
        const seen = new Set([start]);
        const queue = [start.split(',').map(Number)];
        while (queue.length) {
          const [x, y] = queue.pop()!;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const k = `${x + dx},${y + dy}`;
            if (seen.has(k)) continue;
            seen.add(k);
            if (open(x + dx, y + dy) && !(k in m.doors)) queue.push([x + dx, y + dy]);
          }
        }
        for (const [door, id] of Object.entries(m.doors)) {
          if (id === 'lakemine') continue; // across the lake: the ice bridge only forms in Winter
          assert.ok(seen.has(door), `${name}: ${id} reachable from the entrance at ${start}`);
        }
      }
    }
  });
});

describe('the camera glides to rest', () => {
  // a small screen so the farm (64x28) is wider and taller than the view
  const small = () => {
    const g = new Game(new Screen(40, 20), true) as any;
    g.new_game('Ash', 'Bramble');
    g.mapname = 'farm';
    g.map = g.maps.farm;
    return g;
  };

  test('after a jump of a few cells the camera eases over several draws, then lands exactly', () => {
    const g = small();
    g.px = 25;
    g.py = 9;
    g.render();
    assert.equal(g.camera_settling(), false, 'settled where it started');
    // five cells: inside the glide range (a jump over six cells snaps on purpose)
    g.px += 5;
    g.py += 5;
    g.render();
    assert.notDeepEqual([g.cam_x, g.cam_y], g.cam_target, 'moved part of the way');
    assert.equal(g.camera_settling(), true, 'still on its way after one draw');
    let draws = 1;
    while (g.camera_settling() && draws < 40) { g.render(); draws++; }
    assert.ok(draws > 2 && draws < 20, `lands in a handful of draws (${draws})`);
    assert.deepEqual([g.cam_x, g.cam_y], g.cam_target, 'lands on the target, not near it');
  });

  test('reduced motion snaps the camera, and dialogs stop the glide', () => {
    const g = small();
    g.px = 25;
    g.py = 9;
    g.scr.reducedMotion = true;
    g.render();
    g.px += 5;
    g.render();
    assert.equal(g.camera_settling(), false, 'reduced motion: no glide');
    g.scr.reducedMotion = false;
    g.px += 5;
    g.render();
    g.modal_depth = 1;
    assert.equal(g.camera_settling(), false, 'a dialog holds the view still');
    const frozenCam = [g.cam_x, g.cam_y];
    g.render();
    assert.deepEqual([g.cam_x, g.cam_y], frozenCam, 'rendering during a dialog does not creep the camera');
  });
});

describe('organic curved pathways', () => {
  test('all non-farm outdoor regions curve their roads organically while the farm stays straight', async () => {
    const { build_valley, GameMap } = await import('./map');
    const maps = build_valley();

    // Farm paths must stay completely straight (exact match to prebuilt + straight south gate mouth)
    const preFarm = GameMap.fromPrebuilt('farm');
    for (let y = 0; y < preFarm.h; y++) {
      for (let x = 0; x < preFarm.w; x++) {
        if (x >= 30 && x < 33 && y >= 22) {
          assert.equal(maps.farm.tile(x, y), 'path', 'farm south gate stays a straight 3-wide track');
        } else if ((x === 0 || x === 1) && y >= 6 && y <= 8) {
          assert.equal(maps.farm.tile(x, y), 'path', 'farm west gate stays straight');
        } else {
          assert.equal(
            maps.farm.tile(x, y) === 'path',
            preFarm.tile(x, y) === 'path',
            `farm path layout unchanged at (${x},${y})`,
          );
        }
      }
    }

    // Helper: average y of path tiles per x column across a horizontal span has >= 2 distinct rounded centers
    const distinctColCenters = (m: any, x0: number, x1: number, y0: number, y1: number) => {
      const centers = new Set<number>();
      for (let x = x0; x <= x1; x++) {
        const ys: number[] = [];
        for (let y = y0; y <= y1; y++) if (m.tile(x, y) === 'path') ys.push(y);
        if (ys.length) centers.add(Math.round((ys.reduce((a, b) => a + b, 0) / ys.length) * 2) / 2);
      }
      return centers.size;
    };
    const distinctRowCenters = (m: any, y0: number, y1: number, x0: number, x1: number) => {
      const centers = new Set<number>();
      for (let y = y0; y <= y1; y++) {
        const xs: number[] = [];
        for (let x = x0; x <= x1; x++) if (m.tile(x, y) === 'path') xs.push(x);
        if (xs.length) centers.add(Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 2) / 2);
      }
      return centers.size;
    };

    assert.ok(distinctColCenters(maps.town, 45, 69, 9, 14) >= 3, 'town East Road curves organically');
    assert.ok(distinctRowCenters(maps.town, 21, 27, 33, 39) >= 3, 'town South Road curves organically');
    assert.ok(distinctRowCenters(maps.mountain, 8, 24, 30, 40) >= 3, 'mountain spine trail curves organically');
    assert.ok(distinctColCenters(maps.beach, 35, 61, 10, 15) >= 3, 'beach shore road curves organically');
    assert.ok(distinctColCenters(maps.woods, 37, 61, 6, 10) >= 2, 'woods Ranch Lane curves organically');
    assert.ok(distinctColCenters(maps.ridge, 24, 48, 18, 23) >= 3, 'ridge switchbacks curve organically');
    assert.ok(distinctColCenters(maps.river, 3, 33, 9, 15) >= 3, 'river valley road curves organically');
    assert.ok(distinctColCenters(maps.point, 3, 50, 9, 15) >= 3, 'lighthouse headland road curves organically');
    assert.ok(distinctColCenters(maps.grove, 23, 61, 5, 10) >= 3, 'grove forest road curves organically');
  });
});

