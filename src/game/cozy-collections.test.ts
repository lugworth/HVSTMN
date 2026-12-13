import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { Screen } from './screen';
import { Game } from './engine';
import {
  INSECTS,
  eligibleInsects,
  rollMapInsects,
  insectFlutterMs,
  evaluateBugCatch,
  FOSSIL_SPECIES,
  UNIDENTIFIED_FOSSIL,
  dailyFossilSpots,
  appraiseFossil,
  generateTurnipWeek,
  currentTurnipQuote,
  shouldTurnipsSpoil,
  GOLDEN_TURNIP_ITEM,
  SPOILED_TURNIP_ITEM,
  rollChimeShardAfterRain,
  windChimeForShard,
} from './cozy-collections';
import { TOOLS } from './constants';
import { windChimeNotes } from './audio';
import { WIND_CHIME_PIECE_SET } from './farm-works';

function newGame(w = 100, h = 34): Game {
  const s = new Screen(w, h);
  s.getKey = async () => 'enter';
  const g = new Game(s, true);
  g.new_game('Ash', 'Glade');
  g.started = true;
  (g as any).say = async () => {};
  return g;
}

describe('Task 74: Bug catching & seasonal insect net', () => {
  test('all 12 seasonal insects have valid seasons, hours, and reducedMotion flutter cadence', () => {
    assert.equal(INSECTS.length, 12);
    assert.ok(TOOLS.includes('Bug Net'));
    assert.ok(eligibleInsects(0, 10, 'Sunny').length >= 2);
    assert.ok(eligibleInsects(1, 20, 'Sunny').some((b) => b.name === 'Dusk Firefly'));
    assert.ok(eligibleInsects(3, 12, 'Snowy').some((b) => b.name === 'Snow Beetle'));
    assert.ok(insectFlutterMs(true) > insectFlutterMs(false));
  });

  test('evaluateBugCatch rejects riding/too far/spooked and engine catch_bug_at records inventory & discoveries', async () => {
    assert.equal(evaluateBugCatch({ distance: 1, riding: true, spooked: false, hasBugNet: true }).caught, false);
    assert.equal(evaluateBugCatch({ distance: 2, riding: false, spooked: false, hasBugNet: true }).caught, false);
    assert.equal(evaluateBugCatch({ distance: 1, riding: false, spooked: false, hasBugNet: true }).caught, true);

    const g = newGame();
    g.mapname = 'farm';
    g.season = 0;
    g.weather = 'Sunny';
    g.minutes = 10 * 60;
    g.tool = 'Bug Net';
    const bugs = rollMapInsects('farm', g.season, 10, g.weather, g.absday());
    assert.ok(bugs.length >= 1);
    const target = bugs[0];
    g.px = target.x - 1;
    g.py = target.y;
    const ok = await g.catch_bug_at(target.x, target.y);
    assert.equal(ok, true);
    assert.ok((g.inv[target.species] || 0) >= 1);
    assert.ok(g.notebook.some((n) => n.item === target.species));

    // Persists across save/load
    const saved = g.snapshot();
    const g2 = newGame();
    g2.applySaveData(saved);
    assert.ok(g2.notebook.some((n) => n.item === target.species));
  });
});

describe('Task 75: Daily buried fossils & museum appraisal', () => {
  test('dailyFossilSpots yields 2–3 deterministic spots and appraiseFossil favors missing species', () => {
    for (let d = 0; d < 12; d++) {
      const spots = dailyFossilSpots(d);
      assert.ok(spots.length >= 2 && spots.length <= 3);
    }
    const emptyDonated = new Set<string>();
    const first = appraiseFossil(1, emptyDonated);
    assert.equal(first.isDuplicate, false);
    assert.ok(FOSSIL_SPECIES.some((f) => f.name === first.species.name));

    const allDonated = new Set(FOSSIL_SPECIES.map((f) => f.name));
    const dup = appraiseFossil(1, allDonated);
    assert.equal(dup.isDuplicate, true);
  });

  test('engine spawns fossils and appraises Unidentified Fossil into inventory', () => {
    const g = newGame();
    g.spawn_fossils();
    const spots = dailyFossilSpots(g.absday());
    const first = spots[0];
    assert.equal(g.objs[first.map][`${first.x},${first.y}`], 'fossil');

    g.inv[UNIDENTIFIED_FOSSIL] = 1;
    const res = g.appraise_fossil_item();
    assert.ok(res);
    assert.equal(g.inv[UNIDENTIFIED_FOSSIL] || 0, 0);
    assert.equal(g.inv[res.species], 1);
    assert.equal(g.fossils.appraisedCount, 1);
  });
});

describe('Task 77: Sunday Root Market (Golden Turnips)', () => {
  test('generateTurnipWeek produces all 4 patterns with 12 Mon–Sat AM/PM quotes and Sunday spoil check', () => {
    for (const pattern of ['steady', 'small_spike', 'large_spike', 'decreasing'] as const) {
      const m = generateTurnipWeek(5, pattern);
      assert.equal(m.pattern, pattern);
      assert.ok(m.buyPrice >= 90 && m.buyPrice <= 110);
      assert.equal(m.quotes.length, 12);
      assert.equal(currentTurnipQuote(m, 6, 10 * 60), null); // Sunday has no sell quote
      assert.ok(typeof currentTurnipQuote(m, 0, 9 * 60) === 'number');
      assert.ok(typeof currentTurnipQuote(m, 2, 14 * 60) === 'number');
    }
    const spike = generateTurnipWeek(3, 'large_spike');
    assert.ok(Math.max(...spike.quotes) >= spike.buyPrice * 2);
    assert.equal(shouldTurnipsSpoil(1, 1, 6), false);
    assert.equal(shouldTurnipsSpoil(1, 2, 6), true);
  });

  test('engine buys Golden Turnips on Sunday AM, sells on Mon–Sat, and spoils unsold bundles next Sunday', async () => {
    const g = newGame();
    g.day = 7; // Sunday (weekday 6)
    g.minutes = 9 * 60;
    g.gold = 2000;
    assert.equal(g.buy_golden_turnips(5), true);
    assert.equal(g.inv[GOLDEN_TURNIP_ITEM], 5);

    // Move to Monday AM (day 8, weekday 0) and sell 2
    g.day = 8;
    g.minutes = 10 * 60;
    const goldBeforeSell = g.gold;
    assert.ok(g.sell_golden_turnips(2) > 0);
    assert.equal(g.inv[GOLDEN_TURNIP_ITEM], 3);
    assert.ok(g.gold > goldBeforeSell);

    // Advance to next Sunday dawn (day 14 -> weekday 6, new week)
    g.day = 13;
    await g.new_day('sleep');
    assert.equal(g.inv[GOLDEN_TURNIP_ITEM] || 0, 0);
    assert.equal(g.inv[SPOILED_TURNIP_ITEM], 3);
  });
});

describe('Task 78: Buried wind-chime shards & musical curios', () => {
  test('windChimeNotes produces distinct pentatonic chords and shards sprout into wind-chimes after watering', async () => {
    assert.equal(rollChimeShardAfterRain(4, false), null);
    assert.ok(rollChimeShardAfterRain(4, true));
    assert.equal(windChimeForShard('Clay Chime Shard', false), 'Clay Wind-Chime');
    assert.equal(windChimeForShard('Copper Chime Shard', false), 'Copper Wind-Chime');
    assert.equal(windChimeForShard('Clay Chime Shard', true), 'Sea-Glass Wind-Chime');
    assert.ok(WIND_CHIME_PIECE_SET.has('Clay Wind-Chime'));
    assert.ok(windChimeNotes('Clay Wind-Chime', 0).length >= 3);
    assert.notDeepEqual(windChimeNotes('Clay Wind-Chime', 0), windChimeNotes('Copper Wind-Chime', 0));

    const g = newGame();
    g.mapname = 'farm';
    g.inv['Clay Chime Shard'] = 1;
    assert.equal(g.plant_chime_shard('Clay Chime Shard', 20, 15), true);
    assert.ok(g.chime_sprouts['20,15']);
    g.chime_sprouts['20,15'].watered = true;
    await g.new_day('sleep');
    assert.equal(g.chime_sprouts['20,15'], undefined);
    assert.equal(g.inv['Clay Wind-Chime'], 1);
  });
});
