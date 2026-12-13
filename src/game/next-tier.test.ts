import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from './engine';
import { Screen } from './screen';
import { computeFrame } from './enhanced';
import { MAKER_SPOTS, RECIPES } from './constants';
import { BOTTLE_SCHEMATICS, FARM_PIECES } from './farm-works';
import {
  makerMasteryTier,
  makerCycleMinutes,
  upgradeMakerOutput,
  applyMakerMastery,
  sanitizeMakerBatches,
  buildTomorrowOutlook,
  rollShorelineBottleReward,
  type MakerStep,
} from './rules';

function fresh(): Game {
  const scr = new Screen(100, 32);
  const g = new Game(scr, true);
  g.new_game('Rowan', 'Glade');
  g.first_steps = null;
  g.say = async () => {};
  return g;
}

describe('Task 61: Maker mastery tiers', () => {
  test('pure tier thresholds, cycle speed reduction, grade upgrade, and bonus output math', () => {
    assert.equal(makerMasteryTier(0).tier, 0);
    assert.equal(makerMasteryTier(49).tier, 0);
    assert.equal(makerMasteryTier(50).tier, 1);
    assert.equal(makerMasteryTier(50).title, 'Journeyman');
    assert.equal(makerMasteryTier(50).speedMult, 0.75);
    assert.equal(makerMasteryTier(99).tier, 1);
    assert.equal(makerMasteryTier(100).tier, 2);
    assert.equal(makerMasteryTier(100).bonusChance, 0.2);
    assert.equal(makerMasteryTier(199).tier, 2);
    assert.equal(makerMasteryTier(200).tier, 3);
    assert.equal(makerMasteryTier(200).upgradeGrade, true);
    assert.equal(makerMasteryTier(200).nextAt, null);
    assert.equal(makerMasteryTier(-5).tier, 0);

    // Cycle times: 4h -> 3h, 8h -> 6h, 6h -> 4h 30m at tier 1+
    assert.equal(makerCycleMinutes(4, 0), 240);
    assert.equal(makerCycleMinutes(4, 50), 180);
    assert.equal(makerCycleMinutes(8, 50), 360);
    assert.equal(makerCycleMinutes(6, 50), 270);

    // Grade ladder upgrades cleanly and caps at X grade
    assert.equal(upgradeMakerOutput('Small Mayonnaise'), 'Medium Mayonnaise');
    assert.equal(upgradeMakerOutput('Large Cheese'), 'Golden Cheese');
    assert.equal(upgradeMakerOutput('Golden Yarn'), 'P Yarn');
    assert.equal(upgradeMakerOutput('X Mayonnaise'), 'X Mayonnaise');

    // applyMakerMastery does not mutate input steps
    const baseSteps: MakerStep[] = [{ input: 'Egg', output: 'Small Mayonnaise', qty: 2 }];
    const tier0 = applyMakerMastery(baseSteps, 10, 0.05);
    assert.equal(tier0.bonusCount, 0);
    assert.equal(tier0.upgraded, false);
    assert.equal(tier0.steps[0].output, 'Small Mayonnaise');

    const tier2Hit = applyMakerMastery(baseSteps, 100, 0.05);
    assert.equal(tier2Hit.bonusCount, 1);
    assert.equal(tier2Hit.steps[0].qty, 3);
    assert.equal(baseSteps[0].qty, 2, 'input steps stay immutable');

    const tier2Miss = applyMakerMastery(baseSteps, 100, 0.5);
    assert.equal(tier2Miss.bonusCount, 0);
    assert.equal(tier2Miss.steps[0].qty, 2);

    const tier3 = applyMakerMastery(baseSteps, 200, 0.1);
    assert.equal(tier3.upgraded, true);
    assert.equal(tier3.bonusCount, 1);
    assert.equal(tier3.steps[0].output, 'Medium Mayonnaise');
    assert.equal(tier3.steps[0].qty, 3);

    // Sanitizer defaults missing/corrupt data to 0
    const clean = sanitizeMakerBatches({ 'Mayonnaise Maker': 52.9, 'Cheese Maker': -4, 'Yarn Maker': 'bad' }, Object.keys(MAKER_SPOTS));
    assert.deepEqual(clean, { 'Mayonnaise Maker': 52, 'Cheese Maker': 0, 'Yarn Maker': 0 });
  });

  test('engine tracks maker batches, applies speed & grade perks, shows mastery in menu, and survives save/load', async () => {
    const g = fresh();
    g.makers = ['Mayonnaise Maker', 'Cheese Maker'];
    g.place_makers();
    g.maker_batches['Mayonnaise Maker'] = 49;
    g.inv['Egg'] = 2;

    // 49 batches = Apprentice -> full 4h (240m)
    const startMin = g.now_abs();
    assert.ok(g.load_maker('Mayonnaise Maker'));
    assert.equal(g.maker_jobs['Mayonnaise Maker'].ready, startMin + 240);

    // Collect 50th batch -> unlocks Journeyman
    g.minutes += 240;
    assert.ok(g.collect_maker('Mayonnaise Maker'));
    assert.equal(g.maker_batches['Mayonnaise Maker'], 50);
    assert.equal(g.inv['Small Mayonnaise'], 2);
    assert.ok(g.msgs.some((m) => m[0].includes('Journeyman unlocked')));

    // Next batch runs 25% faster (180m)
    g.inv['Egg'] = 1;
    const t2 = g.now_abs();
    assert.ok(g.load_maker('Mayonnaise Maker'));
    assert.equal(g.maker_jobs['Mayonnaise Maker'].ready, t2 + 180);

    // Inspect working maker surfaces mastery progress line
    let seenInfo: string[] = [];
    g.menu = async (_title, _opts, _sel, info) => {
      seenInfo = Array.isArray(info) ? info : [];
      return 0;
    };
    await g.maker_menu('Mayonnaise Maker');
    assert.ok(seenInfo.some((line) => line.includes('Mastery: Journeyman (50/100 batches)')));

    // Grandmaster (200 batches) upgrades output quality grade on collection
    g.maker_batches['Mayonnaise Maker'] = 200;
    g.minutes += 180;
    assert.ok(g.collect_maker('Mayonnaise Maker'));
    assert.equal(g.maker_batches['Mayonnaise Maker'], 201);
    assert.ok((g.inv['Medium Mayonnaise'] || 0) >= 1, 'Small Mayonnaise upgraded to Medium Mayonnaise');

    // Save/load preserves batch counters; older save without maker_batches defaults cleanly to 0
    const snap = JSON.parse(JSON.stringify(g.snapshot()));
    const restored = fresh();
    restored.applySaveData(snap);
    assert.equal(restored.maker_batches['Mayonnaise Maker'], 201);
    assert.equal(restored.maker_batches['Cheese Maker'], 0);

    delete snap.maker_batches;
    const legacy = fresh();
    legacy.applySaveData(snap);
    assert.equal(legacy.maker_batches['Mayonnaise Maker'], 0);
    assert.equal(legacy.maker_batches['Cheese Maker'], 0);
    assert.equal(legacy.maker_batches['Yarn Maker'], 0);
  });
});

describe('Task 72: Tomorrow\'s Outlook bedtime toast', () => {
  test('pure buildTomorrowOutlook prioritizes key next-day consequences deterministically', () => {
    const base = {
      tomorrowWeather: 'Sunny',
      tomorrowSeason: 0,
      tomorrowDay: 4,
      tomorrowWeekday: 3,
      festivalName: null,
      birthdays: [],
      flushComing: false,
      reminderText: null,
      favorText: null,
      eveningCatch: false,
      cropsMaturing: 0,
    };

    assert.match(buildTomorrowOutlook({ ...base, festivalName: 'Spring Dance', flushComing: true }), /Spring Dance.*shops close/);
    assert.match(buildTomorrowOutlook({ ...base, tomorrowWeather: 'Typhoon', flushComing: true }), /Typhoon sweeping in/);
    assert.match(buildTomorrowOutlook({ ...base, flushComing: true, birthdays: ['Clara'] }), /mushrooms flush in Cedar Hollow/);
    assert.match(buildTomorrowOutlook({ ...base, birthdays: ['Clara'] }), /Clara's birthday.*5x friendship/);
    assert.match(buildTomorrowOutlook({ ...base, tomorrowWeekday: 5 }), /Saturday Market Cross stall/);
    assert.match(buildTomorrowOutlook({ ...base, reminderText: 'Turnip ready' }), /★ Turnip ready/);
    assert.match(buildTomorrowOutlook({ ...base, favorText: 'Felix visits to help (water dry crops)' }), /Felix visits/);
    assert.match(buildTomorrowOutlook({ ...base, eveningCatch: true }), /Evening Catch at Willow Bend/);
    assert.match(buildTomorrowOutlook({ ...base, tomorrowWeather: 'Rain' }), /Rain at dawn.*auto-watered/);
    assert.match(buildTomorrowOutlook({ ...base, cropsMaturing: 4 }), /4 crops ripen at dawn/);
    assert.match(buildTomorrowOutlook({ ...base, tomorrowSeason: 1, tomorrowDay: 1 }), /Summer begins at dawn/);
    assert.match(buildTomorrowOutlook(base), /Sunny skies over Brackenford/);
  });

  test('engine outlook matches next-day state without RNG desync and dismisses immediately on keypress', async () => {
    const g = fresh();
    g.season = 0;
    g.day = 3; // Spring 3 -> Spring 4 (Thursday)
    g.weather = 'Rain';
    g.tomorrow = 'Sunny';

    // Rain today in Spring guarantees Cedar Hollow mushroom flush tomorrow
    const outlook = g.tomorrow_outlook();
    assert.match(outlook, /Cedar Hollow/);
    const expectedNextWeather = g.tomorrow;

    // Bedtime toast dismisses immediately when a key is queued (both normal & reducedMotion)
    g.scr.reducedMotion = true;
    g.scr.pushKey(' ');
    const t0 = Date.now();
    await g.show_bedtime_outlook(outlook, 5);
    assert.ok(Date.now() - t0 < 500, 'toast dismissed immediately on keypress');
    const screenText = g.scr.buf.map((row) => row.map((c) => c[0]).join('')).join('\n');
    assert.ok(screenText.includes("Tomorrow's Outlook"), 'renders Tomorrow\'s Outlook toast title');

    // Advancing to next day matches the exact forecast & triggers the mushroom flush
    await g.new_day('sleep');
    assert.equal(g.weather, expectedNextWeather);
    assert.ok(g.flush_left() > 0, 'Cedar Hollow mushroom flush occurred as predicted');

    // Ripening crops outlook accuracy
    g.weather = 'Sunny';
    g.tomorrow = 'Sunny';
    g.day = 4; // Spring 4 -> Spring 5 (Friday, non-festival, non-birthday)
    g.tilled.add('10,12');
    g.wet.add('10,12');
    g.crops['10,12'] = ['Turnip', 3]; // Turnip grows in 4 days -> ripens tomorrow!
    assert.match(g.tomorrow_outlook(), /1 crop ripen at dawn/);
  });
});

describe('Task 76: Shoreline message bottles & DIY schematics', () => {
  test('pure rollShorelineBottleReward alternates recipes/schematics and falls back cleanly when complete', () => {
    const allRecipes = Object.keys(RECIPES);
    const seenKinds = new Set<string>();
    for (let d = 0; d < 12; d++) {
      const r = rollShorelineBottleReward(d, ['Salad'], allRecipes, [], BOTTLE_SCHEMATICS);
      seenKinds.add(r.kind);
      assert.ok(r.postcard.from.length > 0);
      assert.ok(r.postcard.note.length > 0);
      if (r.kind === 'recipe') assert.notEqual(r.recipe, 'Salad');
      if (r.kind === 'schematic') assert.ok((BOTTLE_SCHEMATICS as readonly string[]).includes(r.schematic));
    }
    assert.ok(seenKinds.has('recipe'), 'can award undiscovered recipes');
    assert.ok(seenKinds.has('schematic'), 'can award undiscovered DIY schematics');

    // Fallback once all recipes and schematics are known
    const fallback = rollShorelineBottleReward(5, allRecipes, allRecipes, BOTTLE_SCHEMATICS, BOTTLE_SCHEMATICS);
    assert.equal(fallback.kind, 'fallback');
    if (fallback.kind === 'fallback') {
      assert.ok(fallback.gold > 0);
      assert.ok(fallback.qty >= 1);
    }
  });

  test('engine spawns one reachable bottle per day, persists unopened bottles, unlocks schematics/recipes, and saves cleanly', async () => {
    const g = fresh();
    assert.equal(g.has_shoreline_bottle(), true, 'new game washes up a bottle at Lighthouse Point');

    const pointObjs = g.objs['point'] || {};
    const bottleEntries = Object.entries(pointObjs).filter(([, kind]) => kind === 'bottle');
    assert.equal(bottleEntries.length, 1, 'exactly one bottle spawns');
    const [bKey] = bottleEntries[0];
    const [bx, by] = bKey.split(',').map(Number);

    // Does not collide with forage or tide-pool ponds
    assert.equal(g.maps['point'].tile(bx, by), 'sand');
    assert.equal(g.forage['point']?.[bKey], undefined);

    // Today's Plan notices the shoreline bottle
    assert.ok(g.today_lines().some((l) => l.includes('Lighthouse Point')));

    // Facing the bottle reports OPEN action
    g.mapname = 'point';
    g.px = bx;
    g.py = by - 1;
    g.face = [0, 1];
    assert.equal(g.facing_action().label, 'OPEN');
    assert.equal(g.context_action().label, 'OPEN');

    // Unopened bottle persists across new_day without spawning a duplicate
    await g.new_day('sleep');
    const nextEntries = Object.entries(g.objs['point'] || {}).filter(([, kind]) => kind === 'bottle');
    assert.equal(nextEntries.length, 1);
    assert.equal(nextEntries[0][0], bKey, 'unopened bottle persists in place until picked up');

    // Carpenter does not sell locked coastal DIY schematics before discovery
    const beforeShop = (await g.shop_options('carpenter')).map((a) => a[0]);
    for (const s of BOTTLE_SCHEMATICS) {
      assert.equal(beforeShop.some((label) => label.includes(s)), false, `${s} stays locked before discovery`);
    }

    // Open the bottle! Force schematic discovery first, then test recipe discovery next day
    const origRecipes = [...g.recipes_discovered];
    g.recipes_discovered = Object.keys(RECIPES); // forces schematic reward
    g.mapname = 'point';
    await g.open_bottle(bx, by);
    assert.equal(g.has_shoreline_bottle(), false, 'bottle cleared after opening');
    assert.equal(g.bottle_schematics.length, 1, 'unlocked one coastal DIY schematic');
    const unlocked = g.bottle_schematics[0];
    assert.equal(g.inv[unlocked], 1, 'received 1 free ready-to-place piece');
    assert.ok((await g.shop_options('carpenter')).some((a) => a[0].includes(unlocked)), 'unlocked schematic appears at Carpenter');

    // Placed Shell Lantern emits dusk light in Enhanced renderer
    g.mapname = 'farm';
    delete g.objs['farm']?.['12,12'];
    g.inv['Shell Lantern'] = 1;
    assert.equal(g.place_farm_piece(12, 12, 'Shell Lantern'), true);
    assert.equal(g.farm_tile(12, 12, 'field'), FARM_PIECES['Shell Lantern'].tile);
    g.minutes = 20 * 60;
    g.px = 12;
    g.py = 13;
    g.render();
    const frame = computeFrame(g.scr, 0);
    assert.ok(frame.flat().some((c) => c.ch === FARM_PIECES['Shell Lantern'].glyph));

    // Next morning spawns a fresh bottle and teaches an undiscovered recipe
    g.recipes_discovered = origRecipes;
    await g.new_day('sleep');
    assert.equal(g.has_shoreline_bottle(), true, 'fresh bottle spawns next morning after opening');

    // Save/load round-trip preserves unlocked schematics & bottle_day; legacy saves load cleanly
    const snap = JSON.parse(JSON.stringify(g.snapshot()));
    const restored = fresh();
    restored.applySaveData(snap);
    assert.deepEqual(restored.bottle_schematics, [unlocked]);
    assert.equal(restored.bottle_day, g.bottle_day);

    delete snap.bottle_schematics;
    delete snap.bottle_day;
    const legacy = fresh();
    legacy.applySaveData(snap);
    assert.deepEqual(legacy.bottle_schematics, []);
    assert.equal(legacy.bottle_day, -1);
  });
});
