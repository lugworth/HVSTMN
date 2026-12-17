import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MOON_PHASES,
  moonPhaseFor,
  shouldLunarBoostCrop,
  rollMapWisps,
  wispCommuneOutcome,
  isFreeWardMoon,
  hearthWardPrice,
  HEARTH_WARD_COST,
  midnightBroadcastFor,
  sanitizeWispsCommuned,
  WISP_START_MINUTE,
} from './spooky';
import { Screen } from './screen';
import { Game } from './engine';
import { computeFrame, STRICT_ISOTOPE_HEXES } from './enhanced';

describe('Spooky folklore mechanics (spooky.ts)', () => {
  it('cycles deterministically through 8 lunar phases with Veil Moon (day 0) and Harvest Moon (day 4)', () => {
    assert.equal(MOON_PHASES.length, 8);
    assert.equal(moonPhaseFor(0).id, 'veil_moon');
    assert.equal(moonPhaseFor(4).id, 'harvest_moon');
    assert.equal(moonPhaseFor(8).id, 'veil_moon');
    assert.equal(moonPhaseFor(12).id, 'harvest_moon');
    assert.equal(moonPhaseFor(-1).id, 'waning_crescent');
  });

  it('only grants lunar crop boost on Harvest Moon nights and is deterministic per tile', () => {
    for (let i = 0; i < 40; i++) {
      assert.equal(shouldLunarBoostCrop(0, `${i},10`), false);
      assert.equal(shouldLunarBoostCrop(2, `${i},10`), false);
    }
    let hits = 0;
    for (let i = 0; i < 60; i++) {
      const a = shouldLunarBoostCrop(4, `${i},10`);
      const b = shouldLunarBoostCrop(4, `${i},10`);
      assert.equal(a, b);
      if (a) hits++;
    }
    assert.ok(hits >= 10 && hits <= 38, `expected ~35% Harvest Moon boosts, got ${hits}/60`);
  });

  it('spawns dusk/night Lantern Wisps only after 6:00 PM on outdoor maps, with more on Veil/Harvest Moons', () => {
    assert.equal(rollMapWisps('farm', 0, WISP_START_MINUTE - 1, 'Sunny').length, 0);
    assert.equal(rollMapWisps('house', 0, WISP_START_MINUTE + 60, 'Sunny').length, 0);

    const normal = rollMapWisps('farm', 1, WISP_START_MINUTE, 'Sunny');
    const harvest = rollMapWisps('farm', 4, WISP_START_MINUTE, 'Sunny');
    const veil = rollMapWisps('farm', 0, WISP_START_MINUTE, 'Sunny');
    const rainy = rollMapWisps('farm', 1, WISP_START_MINUTE, 'Rain');

    assert.equal(normal.length, 1);
    assert.equal(harvest.length, 2);
    assert.equal(veil.length, 3);
    assert.equal(rainy.length, 2);
    assert.deepEqual(veil, rollMapWisps('farm', 0, WISP_START_MINUTE, 'Sunny'));
    assert.equal(new Set(veil.map((w) => w.id)).size, 3);
  });

  it('rewards wisp communion with stamina/fatigue recovery, whisper, and enhanced ward bonuses', () => {
    const plain = wispCommuneOutcome(1, 'wisp:farm:1:0', 0, false);
    const warded = wispCommuneOutcome(4, 'wisp:farm:4:0', 2, true);
    assert.equal(plain.staminaGain, 12);
    assert.equal(plain.fatigueDrop, 6);
    assert.ok(plain.whisper.length > 20);
    assert.equal(warded.staminaGain, 16);
    assert.equal(warded.fatigueDrop, 10);
  });

  it('makes Hollow Chapel Hearth Ward free on Veil and Harvest Moons and 200G otherwise', () => {
    assert.equal(isFreeWardMoon(0), true);
    assert.equal(hearthWardPrice(0), 0);
    assert.equal(isFreeWardMoon(4), true);
    assert.equal(hearthWardPrice(4), 0);
    assert.equal(isFreeWardMoon(2), false);
    assert.equal(hearthWardPrice(2), HEARTH_WARD_COST);
  });

  it('cycles Midnight Spirit Radio folklore broadcasts and sanitizes persisted wisp lists', () => {
    const b0 = midnightBroadcastFor(0);
    const b1 = midnightBroadcastFor(1);
    assert.notEqual(b0.title, b1.title);
    assert.ok(b0.lines.length >= 2);

    assert.deepEqual(sanitizeWispsCommuned(['wisp:farm:0:0', 42, 'wisp:farm:0:0', null]), ['wisp:farm:0:0']);
    assert.deepEqual(sanitizeWispsCommuned('bad'), []);
  });
});

describe('Spooky engine & lighting integration', () => {
  it('spawns outdoor dusk wisps, applies Hearth Ward luck, and persists both across save/load', () => {
    const scr = new Screen(100, 32);
    const g = new Game(scr, false);
    g.new_game('Rowan', 'Hollow');
    g.mapname = 'farm';
    g.minutes = 19 * 60;
    const baseLuck = g.effective_luck();
    assert.equal(g.moon_phase().id, 'veil_moon');

    const wisps = g.active_wisps();
    assert.ok(wisps.length >= 1, 'expected at least 1 dusk wisp on farm');
    g.wisps_communed.push(wisps[0].id);
    assert.equal(g.active_wisps().some((w) => w.id === wisps[0].id), false);

    g.hearth_ward_day = g.absday();
    assert.equal(g.has_hearth_ward(), true);
    assert.equal(g.effective_luck(), baseLuck + 1);

    const snap = g.snapshot();
    const g2 = new Game(new Screen(100, 32), false);
    g2.applySaveData(snap);
    assert.deepEqual(g2.wisps_communed, [wisps[0].id]);
    assert.equal(g2.has_hearth_ward(), true);
  });

});
