// Spectrum-style light for the pixel world: dithered pools, sun shadows and ambient motes.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  ART, BAYER4, bayerAt, butterflies, chimneySmoke, fallingLeaves, fireflies, lanternGlow, lightLadder, lightLevels,
  shadowMask, sunShadow, tileGlow, windowGlow, windowLit,
} from './pixel/light';
import { ZX_COLOURS } from './zx';

describe('light pools', () => {
  test('the Bayer matrix holds each threshold once', () => {
    assert.deepEqual([...BAYER4].sort((a, b) => a - b), Array.from({ length: 16 }, (_, i) => i));
    assert.ok(bayerAt(0, 0) > 0 && bayerAt(3, 3) < 1);
    // anchored to the world: the same art pixel always gets the same threshold
    assert.equal(bayerAt(4, 8), bayerAt(0, 0));
  });

  test('a glow is brightest at its centre and dithers out to nothing at its edge', () => {
    const glow = { x: 5.5, y: 5.5, r: 3, flicker: 0 };
    const lv = lightLevels([glow], 0, 0, 11, 11, 2)!;
    const W = 11 * ART;
    const at = (tx: number, ty: number) => lv[(ty * ART + 4) * W + tx * ART + 4];
    assert.equal(at(5, 5), 2, 'the core is fully lit');
    assert.equal(at(0, 0), 0, 'far corners stay in the base light');
    assert.equal(at(5, 9), 0, 'beyond the radius');
    // the ring between holds both levels side by side (an ordered dither, not a blend)
    const ring = new Set<number>();
    for (let px = 0; px < W; px++) ring.add(lv[(5 * ART + 4) * W + px]);
    assert.deepEqual([...ring].sort(), [0, 1, 2]);
  });

  test('no light sources, no pool', () => {
    assert.equal(lightLevels([], 0, 0, 10, 10, 2), null);
    assert.equal(lightLevels([{ x: 1, y: 1, r: 2, flicker: 0 }], 0, 0, 10, 10, 0), null);
  });

  test('the pool holds still as the camera scrolls (world-anchored dither)', () => {
    const glow = { x: 12.5, y: 8.5, r: 3, flicker: 0 };
    const a = lightLevels([glow], 4, 2, 16, 12, 2)!;
    const b = lightLevels([glow], 6, 3, 16, 12, 2)!;
    const W = 16 * ART;
    // the same world art pixel, read through both views
    for (const [ax, ay] of [[100, 60], [96, 66], [104, 70]]) {
      assert.equal(a[(ay - 2 * ART) * W + ax - 4 * ART], b[(ay - 3 * ART) * W + ax - 6 * ART]);
    }
  });

  test('lamps, fires and the lantern glow; plain tiles do not', () => {
    assert.ok(tileGlow('lamp', 3, 4));
    assert.ok(tileGlow('fireplace', 3, 4)!.flicker > tileGlow('lamp', 3, 4)!.flicker, 'a fire breathes more than a lamp');
    assert.equal(tileGlow('grass', 3, 4), null);
    assert.ok(lanternGlow(0, 0, 'mine').r > lanternGlow(0, 0, 'indoor').r, 'the mine lantern reaches furthest');
    assert.ok(lanternGlow(0, 0, 'indoor').r > lanternGlow(0, 0, 'outdoor').r, 'a candle fills a room');
    assert.ok(windowGlow(2, 2).y > 2.5, 'a window spills light below it');
  });

  test('windows light at dusk and go dark one by one as the night gets late', () => {
    const cells = Array.from({ length: 200 }, (_, i) => [i % 20, Math.floor(i / 20)] as const);
    const lit = (min: number) => cells.filter(([x, y]) => windowLit(x, y, min)).length;
    assert.equal(lit(12 * 60), 0);
    assert.ok(lit(19 * 60) > 150);
    assert.ok(lit(23 * 60) < lit(20 * 60));
    assert.ok(lit(2 * 60) > 0 && lit(2 * 60) < 100, 'a few stay up');
  });

  test('lamplight climbs from a warm ring to true colour', () => {
    assert.deepEqual(lightLadder('night', false), ['warm', 'day']);
    assert.deepEqual(lightLadder('dusk', false), ['day']);
    assert.deepEqual(lightLadder('day', false), []);
    assert.deepEqual(lightLadder('night', true), ['warm', 'day']);
  });
});

describe('sun shadows', () => {
  test('shadows fall west in the morning, east in the evening, none at night or under cloud', () => {
    assert.ok(sunShadow(8 * 60, 'Sunny')![0] < 0);
    assert.ok(sunShadow(17 * 60, 'Sunny')![0] > 0);
    assert.equal(sunShadow(12 * 60 + 30, 'Sunny')![0], 0);
    assert.ok(sunShadow(18 * 60, 'Sunny')![1] > sunShadow(12 * 60, 'Sunny')![1], 'longer towards dusk');
    assert.equal(sunShadow(22 * 60, 'Sunny'), null);
    assert.equal(sunShadow(12 * 60, 'Rain'), null);
  });

  test('a shadow is a checkerboard beside its caster, never on the caster itself', () => {
    const mask = shadowMask([[1, 1]], 4, 4, [3, 2], (i, j) => i === 1 && j === 1)!;
    const W = 4 * ART;
    let on = 0;
    for (let y = 0; y < 4 * ART; y++) {
      for (let x = 0; x < W; x++) {
        if (!mask[y * W + x]) continue;
        on++;
        assert.ok(Math.floor(x / ART) !== 1 || Math.floor(y / ART) !== 1, 'not on the solid caster');
        assert.equal((x + y) & 1, 0, 'checkerboard');
      }
    }
    assert.ok(on > 0);
    assert.equal(shadowMask([], 4, 4, [1, 1], () => false), null);
  });
});

describe('ambient motes', () => {
  const homes = Array.from({ length: 60 }, (_, i) => [i % 10, Math.floor(i / 10)] as [number, number]);
  test('every mote is a Spectrum colour inside the view', () => {
    for (const t of [0.5, 3.2, 17.9]) {
      const all = [
        ...fireflies(homes, t), ...butterflies(homes, t), ...fallingLeaves(homes, t),
        ...chimneySmoke(40, 40, t, 'ffffff', 0.3),
      ];
      assert.ok(all.length > 0);
      for (const m of all) assert.ok(ZX_COLOURS.includes(m.c), m.c);
    }
  });

  test('fireflies blink: not all of them are lit at once', () => {
    const counts = [0.5, 1.5, 2.5, 3.5].map((t) => fireflies(homes, t).length);
    assert.ok(Math.max(...counts) <= 4);
    assert.ok(new Set(counts).size > 1 || counts[0] < 4);
  });

  test('smoke rises from the chimney', () => {
    const puffs = chimneySmoke(40, 40, 1.234, 'ffffff', 0.1);
    assert.ok(puffs.every((m) => m.y < 40));
  });
});
