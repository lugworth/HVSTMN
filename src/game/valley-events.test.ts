import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { Screen } from './screen';
import { Game } from './engine';
import {
  STAR_FRAGMENT_ITEMS,
  shouldMeteorShower,
  rollStarRocks,
  sanitizeMeteorState,
  dailyPetQuirk,
  rollWeeklyPorchGift,
  rollEveningTroupe,
  isTroupeActiveNow,
  sanitizeEveningTroupe,
  rollPostStormEvent,
  sanitizeWeatherEvent,
} from './valley-events';
import { SPECIAL_EXHIBITS } from './constants';

function newGame(w = 100, h = 34): Game {
  const s = new Screen(w, h);
  s.getKey = async () => 'enter';
  const g = new Game(s, true);
  g.new_game('Ash', 'Glade');
  g.started = true;
  (g as any).say = async () => {};
  return g;
}

describe('Task 57: Seasonal meteor showers & Celestial museum exhibit', () => {
  test('shouldMeteorShower gates to clear Summer nights deterministically', () => {
    assert.equal(shouldMeteorShower(0, 6, 'Sunny', 1), false);
    assert.equal(shouldMeteorShower(1, 6, 'Rainy', 1), false);
    assert.equal(shouldMeteorShower(1, 6, 'Sunny', 1), true);
    assert.equal(shouldMeteorShower(1, 17, 'Sunny', 1), true);
    assert.equal(shouldMeteorShower(1, 26, 'Sunny', 1), true);
    assert.equal(shouldMeteorShower(1, 7, 'Sunny', 2), true);
  });

  test('rollStarRocks yields 3–5 deterministic spawns with valid Star Fragment items', () => {
    for (let d = 1; d <= 30; d++) {
      const rocks = rollStarRocks(d);
      assert.ok(rocks.length >= 3 && rocks.length <= 5, `expected 3..5 rocks, got ${rocks.length}`);
      for (const r of rocks) {
        assert.ok(['farm', 'woods', 'ridge'].includes(r.map));
        assert.ok((STAR_FRAGMENT_ITEMS as readonly string[]).includes(r.drop));
      }
    }
    assert.deepEqual(rollStarRocks(42), rollStarRocks(42));
  });

  test('Celestial exhibit exists in SPECIAL_EXHIBITS and engine spawns Star Rocks after a clear Summer shower', async () => {
    const celestial = SPECIAL_EXHIBITS.find((e) => e.id === 'celestial');
    assert.ok(celestial);
    assert.deepEqual(celestial.pieces, ['Starlight Shard', 'Comet Dust', 'Meteorite Ore']);

    const g = newGame();
    g.season = 1;
    g.day = 5; // new_day() advances to Summer Day 6 (meteor shower window)
    g.year = 1;
    g.weather = 'Sunny';
    g.next_weather = 'Sunny';
    await g.new_day('sleep');
    const rockEntries = Object.entries(g.meteor_shower.rocks);
    assert.ok(rockEntries.length >= 3, 'Star Rocks should spawn on dawn after a Summer meteor shower');
    assert.equal(g.meteor_shower.activeDay, g.absday());

    // Sanitizer rejects malformed rock keys & preserves valid ones
    const clean = sanitizeMeteorState({
      lastNightDay: 35,
      activeDay: 36,
      dawnNoteShown: true,
      rocks: { 'farm:14,15': 'Starlight Shard', 'bad:1,2': 'Dirt', 'farm:9,9': 'Unknown' },
    });
    assert.deepEqual(clean.rocks, { 'farm:14,15': 'Starlight Shard' });
  });
});

describe('Task 58: Pet personality quirks & weekly porch gifts', () => {
  test('dailyPetQuirk respects reducedMotion and differs between dog & cat', () => {
    const normalDog = dailyPetQuirk('dog', 12, 0, false);
    const reducedDog = dailyPetQuirk('dog', 12, 0, true);
    assert.notEqual(normalDog.text, reducedDog.text);
    assert.equal(reducedDog.text, reducedDog.reducedMotionText);
    const cat = dailyPetQuirk('cat', 12, 0, false);
    assert.equal(cat.pet, 'cat');
    assert.ok(cat.label.length > 0);
  });

  test('rollWeeklyPorchGift grants one curiosity per week when eligible', () => {
    assert.equal(rollWeeklyPorchGift(0, -1, false, 10), null);
    assert.equal(rollWeeklyPorchGift(3, -1, false, 10), null);
    const first = rollWeeklyPorchGift(3, -1, true, 10);
    assert.ok(first);
    assert.equal(first.week, 0);
    // Same week returns null
    assert.equal(rollWeeklyPorchGift(5, first.week, true, 40), null);
    // Next week grants a new gift
    const second = rollWeeklyPorchGift(9, first.week, false, 30);
    assert.ok(second);
    assert.equal(second.week, 1);
  });

  test('engine rolls weekly porch gift on new_day when pet qualifies and preserves across save/load', async () => {
    const g = newGame();
    g.dog_aff = 40;
    g.day = 4;
    await g.new_day('sleep');
    assert.ok(g.pet_extras.porchGift !== null, 'expected weekly porch gift to be placed on porch');
    const saved = g.snapshot();
    const g2 = newGame();
    g2.applySaveData(saved);
    assert.equal(g2.pet_extras.porchGift, g.pet_extras.porchGift);
    assert.equal(g2.pet_extras.porchGiftWeek, g.pet_extras.porchGiftWeek);
  });
});

describe('Task 59: Pop-up evening micro-festivals (Travelling Troupe)', () => {
  test('rollEveningTroupe skips fixed festivals, storms, and early days, and activates 6 PM–10 PM', () => {
    assert.equal(rollEveningTroupe(2, 'Sunny', false), null);
    assert.equal(rollEveningTroupe(10, 'Rainy', false), null);
    assert.equal(rollEveningTroupe(10, 'Sunny', true), null);

    let foundDay = -1;
    let foundEv = null;
    for (let d = 3; d < 120; d++) {
      const ev = rollEveningTroupe(d, 'Sunny', false);
      if (ev) {
        foundDay = d;
        foundEv = ev;
        break;
      }
    }
    assert.ok(foundEv && foundDay >= 3, 'should deterministically schedule a troupe evening');
    assert.equal(isTroupeActiveNow(foundEv, foundDay, 17 * 60 + 59), false);
    assert.equal(isTroupeActiveNow(foundEv, foundDay, 18 * 60), true);
    assert.equal(isTroupeActiveNow(foundEv, foundDay, 21 * 60 + 30), true);
    assert.equal(isTroupeActiveNow(foundEv, foundDay, 22 * 60), false);
    assert.ok(sanitizeEveningTroupe({ day: foundDay, act: foundEv.act, attended: false }, foundDay));
    assert.equal(sanitizeEveningTroupe({ day: foundDay, act: foundEv.act, attended: false }, foundDay + 1), null);
  });

  test('engine attend_evening_troupe awards souvenir and boosts villager friendship', async () => {
    const g = newGame();
    const today = g.absday();
    let sample = null;
    for (let d = 3; d < 120; d++) {
      sample = rollEveningTroupe(d, 'Sunny', false);
      if (sample) break;
    }
    assert.ok(sample);
    g.evening_troupe = { ...sample, day: today, attended: false };
    g.minutes = 19 * 60;
    const npc = sample.banter[0][0];
    const beforeAff = g.friend[npc] || 0;
    const ok = await g.attend_evening_troupe();
    assert.equal(ok, true);
    assert.equal(g.evening_troupe.attended, true);
    assert.ok(g.souvenirs.some((s) => s.key === sample!.souvenir.key));
    assert.ok((g.friend[npc] || 0) > beforeAff);
  });
});

describe('Task 60: Dynamic valley weather events', () => {
  test('rollPostStormEvent generates multi-day events after severe storms and sanitizes expiry', () => {
    assert.equal(rollPostStormEvent('Sunny', 'Sunny', 10, 0), null);
    assert.equal(rollPostStormEvent('Typhoon', 'Typhoon', 10, 1), null);
    const ev = rollPostStormEvent('Typhoon', 'Sunny', 10, 1);
    assert.ok(ev);
    assert.ok(ev.expiresDay >= 11);
    assert.ok(sanitizeWeatherEvent(ev, 10));
    assert.equal(sanitizeWeatherEvent(ev, ev.expiresDay + 1), null);
  });

  test('engine resolve_weather_event pays reward gold & item and persists state', () => {
    const g = newGame();
    const ev = rollPostStormEvent('Typhoon', 'Sunny', g.absday(), g.season);
    assert.ok(ev);
    g.weather_event = ev;
    if (ev.needLumber) g.inv['Lumber'] = ev.needLumber + 5;
    if (ev.needStone) g.inv['Stone'] = ev.needStone + 5;
    const goldBefore = g.gold;
    const ok = g.resolve_weather_event();
    assert.equal(ok, true);
    assert.equal(g.weather_event.resolved, true);
    assert.equal(g.gold, goldBefore + ev.rewardGold);
    assert.ok((g.inv[ev.rewardItem] || 0) >= 1);
  });
});
