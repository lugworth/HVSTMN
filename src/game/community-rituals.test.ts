import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { Screen } from './screen';
import { Game } from './engine';
import { computeFrame } from './enhanced';
import {
  buildTodayAtAGlance,
  classifySoilLens,
  buildNeighborReply,
  canUnlockPortrait,
  createVillagerPortrait,
  rollDailyLostItem,
  rolloverLostItemMidnight,
  canEnactOrdinance,
  adjustedShopHours,
  applyOrdinanceMorning,
  rollMysteryIslet,
  canBoardFerry,
  PIER_RETURN_SPOT,
  evaluateFarmhouseCoziness,
  computeLanternChains,
  evaluateCottageVisitor,
  emptyGuestCottages,
} from './community-rituals';
import { build_mystery_islet } from './map';

function newGame(w = 100, h = 34): Game {
  const s = new Screen(w, h);
  s.getKey = async () => 'enter';
  const g = new Game(s, true);
  g.new_game('Ash', 'Glade');
  g.started = true;
  (g as any).say = async () => {};
  return g;
}

describe('Task 69: "Today at a Glance" compact HUD strip', () => {
  test('buildTodayAtAGlance fits desktop and compact widths cleanly without clipping noise', () => {
    const desktop = buildTodayAtAGlance(
      { weather: 'Sunny', marketOpen: true, skyNote: '✦ Star Rocks!', turnipNote: 'Turnips 145G' },
      100,
    );
    assert.ok(desktop.text.includes('Sunny'));
    assert.ok(desktop.text.includes('Sat Market'));
    assert.ok(desktop.text.length <= 96);

    const compact = buildTodayAtAGlance(
      { weather: 'Rainy', festivalName: 'Spring Dance', contractNote: 'Spring Market', petClue: 'woods' },
      52,
    );
    assert.ok(compact.text.length <= 50, `compact strip too wide: ${compact.text.length}`);
    assert.equal(compact.target, 'today');
  });

  test('engine today_glance_strip reflects live weather & events', () => {
    const g = newGame();
    g.weather = 'Sunny';
    const strip = g.today_glance_strip(80);
    assert.ok(strip.text.includes('Sunny'));
  });
});

describe('Task 70: Soil Moisture & Fertility Overlay', () => {
  test('classifySoilLens distinguishes dry, watered, rain-soaked, composted, and irrigated cells', () => {
    assert.equal(classifySoilLens({ tilled: false, watered: false, rainSoaked: false, composted: false, irrigated: false }), null);
    assert.equal(classifySoilLens({ tilled: true, watered: false, rainSoaked: false, composted: false, irrigated: false })?.kind, 'dry');
    assert.equal(classifySoilLens({ tilled: true, watered: true, rainSoaked: false, composted: false, irrigated: false })?.kind, 'wet');
    assert.equal(classifySoilLens({ tilled: true, watered: false, rainSoaked: true, composted: false, irrigated: false })?.kind, 'rain');
    assert.equal(classifySoilLens({ tilled: true, watered: true, rainSoaked: false, composted: true, irrigated: false })?.kind, 'compost');
    assert.equal(classifySoilLens({ tilled: false, watered: false, rainSoaked: false, composted: false, irrigated: true })?.kind, 'irrigated');
  });

  test('toggling soil_lens renders overlay via computeFrame without mutating gameplay state', () => {
    const g = newGame();
    g.mapname = 'farm';
    g.px = 20;
    g.py = 14;
    g.tilled.add('20,15');
    g.wet.add('20,15');
    const stateBefore = JSON.stringify({ tilled: [...g.tilled], wet: [...g.wet], gold: g.gold });
    g.toggle_soil_lens();
    assert.equal(g.soil_lens, true);
    g.render();
    assert.equal(g.scr.ctx.soilLensOn, true);
    const frame = computeFrame(g.scr, 0);
    assert.equal(frame.length, g.scr.h);
    const stateAfter = JSON.stringify({ tilled: [...g.tilled], wet: [...g.wet], gold: g.gold });
    assert.equal(stateAfter, stateBefore);
  });
});

describe('Task 73: Weather depth & light shifts', () => {
  test('snow_depth builds on consecutive snowy winter days, melts on clear days, and feeds computeFrame', async () => {
    const g = newGame();
    g.season = 3; // Winter
    g.tomorrow = 'Snow';
    await g.new_day('sleep');
    assert.equal(g.snow_depth, 1);
    g.tomorrow = 'Snow';
    await g.new_day('sleep');
    assert.equal(g.snow_depth, 2);
    g.tomorrow = 'Sunny';
    await g.new_day('sleep');
    assert.equal(g.snow_depth, 1);

    g.mapname = 'farm';
    g.render();
    assert.equal(g.scr.ctx.snowDepth, 1);
    const frame = computeFrame(g.scr, 0);
    assert.equal(frame.length, g.scr.h);
  });
});

describe('Task 79: Valley Postbox & Neighbor Letters', () => {
  test('sending a letter queues next-morning reply with unique attachment and claimable item', async () => {
    const g = newGame();
    g.inv['Copper'] = 1;
    assert.equal(g.send_neighbor_letter('Rowan', 'Hope the forge burns bright!', 'Copper'), true);
    assert.equal(g.inv['Copper'] || 0, 0);
    await g.new_day('sleep');
    assert.ok(g.postbox.inbox.length >= 1);
    const reply = g.postbox.inbox.find((m) => m.from === 'Rowan');
    assert.ok(reply);
    if (reply.attachment && !reply.claimed) {
      const before = g.inv[reply.attachment] || 0;
      assert.equal(g.claim_letter_attachment(reply.id), reply.attachment);
      assert.equal(g.inv[reply.attachment], before + 1);
      // Duplicate claim rejected
      assert.equal(g.claim_letter_attachment(reply.id), null);
    }

    // Pure reply avoids duplicate attachments
    const r2 = buildNeighborReply({ to: 'Rowan', body: 'Hi', gift: 'Copper', sentDay: 5 }, 6, true, ['Copper', 'Silver']);
    assert.notEqual(r2.attachment, 'Copper');
    assert.notEqual(r2.attachment, 'Silver');
  });
});

describe('Task 80: Framed Villager Portraits & Heartfelt Keepsakes', () => {
  test('unlocks portrait once at max affection (100) and persists across save/load', async () => {
    assert.equal(canUnlockPortrait(90, false), false);
    assert.equal(canUnlockPortrait(100, false), true);
    assert.equal(canUnlockPortrait(100, true), false);
    const p = createVillagerPortrait('Rowan', 'Spring 12, Year 1');
    assert.ok(p.motto.length > 0);

    const g = newGame();
    g.friend['Rowan'] = 100;
    const unlocked = await g.check_portrait_unlock('Rowan');
    assert.equal(unlocked, true);
    assert.equal(await g.check_portrait_unlock('Rowan'), false); // one-time unlock
    const saved = g.snapshot();
    const g2 = newGame();
    g2.applySaveData(saved);
    assert.equal(g2.portraits['Rowan']?.npc, 'Rowan');
  });
});

describe('Task 81: Lost-and-Found Neighbor Items', () => {
  test('rollDailyLostItem & midnight rollover moves unreturned items to Gideon Inn box cleanly', () => {
    const def = rollDailyLostItem(2);
    assert.ok(def);
    const next = rolloverLostItemMidnight({ day: 2, defId: def.id, pickedUp: false, returned: false, innBox: [] }, 3);
    assert.ok(next.innBox.includes(def.item));
  });

  test('engine pickup & return to correct owner awards friendship & reward item', async () => {
    const g = newGame();
    const def = rollDailyLostItem(2)!;
    g.mapname = def.map;
    g.lost_item = { day: g.absday(), defId: def.id, pickedUp: false, returned: false, innBox: [] };
    assert.equal(await g.pickup_lost_item(def.pos[0], def.pos[1]), true);
    assert.equal(g.lost_item.pickedUp, true);
    const wrongOwner = def.owner === 'Rowan' ? 'Hollis' : 'Rowan';
    assert.equal(await g.try_return_lost_item(wrongOwner), false);
    const affBefore = g.friend[def.owner] || 0;
    assert.equal(await g.try_return_lost_item(def.owner), true);
    assert.equal(g.lost_item.returned, true);
    assert.ok((g.friend[def.owner] || 0) > affBefore);
  });
});

describe('Task 82: Brackenford Town Ordinances', () => {
  test('early_bird & night_owl shift shop hours and bustling_market shifts prices next morning', async () => {
    assert.equal(canEnactOrdinance('D'), false);
    assert.equal(canEnactOrdinance('C'), true);
    assert.deepEqual(adjustedShopHours(9, 17, 'early_bird'), [7, 16]);
    assert.deepEqual(adjustedShopHours(9, 17, 'night_owl'), [10, 19]);
    const st = { active: 'none' as const, pending: 'night_owl' as const };
    assert.equal(applyOrdinanceMorning(st), 'night_owl');
    assert.equal(st.active, 'night_owl');

    const g = newGame();
    // Boost rank to C+ via museum donations, public works & requests so ordinance is unlocked
    g.museum.push('Copper', 'Silver', 'Gold', 'Quartz', 'Topaz', 'Ruby', 'Emerald', 'Diamond', 'Amethyst', 'Iron');
    g.public_works.built = true;
    g.requests_done = 8;
    const baseSell = g.bin_price('Turnip');
    assert.equal(g.set_ordinance('bustling_market'), true);
    assert.equal(g.ordinance.pending, 'bustling_market');
    await g.new_day('sleep');
    assert.equal(g.ordinance.active, 'bustling_market');
    assert.ok(g.bin_price('Turnip') > baseSell);
  });
});

describe("Task 83: Old Ferryman's Mystery Islet Crossings", () => {
  test('repairing pier enables one daily crossing with safe return and legacy-safe save recovery', () => {
    const islet = rollMysteryIslet(14, 2);
    const gm = build_mystery_islet(islet.theme, 14, PIER_RETURN_SPOT);
    assert.equal(gm.name, 'islet');
    assert.ok(Object.keys(gm.warps).length >= 1);

    const g = newGame();
    g.gold = 1000;
    g.inv['Lumber'] = 20;
    g.inv['Stone'] = 20;
    assert.equal(g.repair_ferry_pier(), true);
    assert.equal(canBoardFerry(g.ferry, g.absday()), true);
    const sailed = g.board_ferry();
    assert.ok(sailed);
    assert.equal(g.mapname, 'mystery_islet');
    assert.equal(g.board_ferry(), null); // once per day

    // Saving while on mystery_islet safely returns player to Lighthouse Point pier on load
    const saved = g.snapshot();
    const g2 = newGame();
    g2.applySaveData(saved);
    assert.equal(g2.mapname, 'point');
    assert.deepEqual([g2.px, g2.py], PIER_RETURN_SPOT);
  });
});

describe('Task 84: Sunday Farmhouse Coziness Review', () => {
  test('evaluateFarmhouseCoziness scales cleanly across C/B/A/S ranks without penalizing utility gear', () => {
    const low = evaluateFarmhouseCoziness({
      houseLevel: 1,
      souvenirs: 0,
      wallPrints: 0,
      portraitsDisplayed: 0,
      bulkDecors: 0,
      windChimesPlaced: 0,
      farmLampsPlaced: 0,
      seasonalHarmony: false,
    });
    assert.equal(low.rank, 'C');
    const high = evaluateFarmhouseCoziness({
      houseLevel: 3,
      souvenirs: 3,
      wallPrints: 2,
      portraitsDisplayed: 2,
      bulkDecors: 2,
      windChimesPlaced: 2,
      farmLampsPlaced: 2,
      seasonalHarmony: true,
    });
    assert.equal(high.rank, 'S');

    const g = newGame();
    g.house_flags.push('House Upgrade 1');
    g.bulk_decors.push('Harvest Wallpaper');
    const res = g.evaluate_coziness();
    assert.ok(['C', 'B', 'A', 'S'].includes(res.rank));
  });
});

describe('Task 85: Lantern-Lit Dusk Trails & Guest Cottages', () => {
  test('computeLanternChains links nearby lamps and illuminates midpoint steps', () => {
    const res = computeLanternChains([
      [10, 10],
      [14, 10],
    ]);
    assert.equal(res.chainLinks.length, 1);
    assert.ok(res.litTiles.has('12,10'));
  });

  test('furnishing Guest Cottages attracts matching travelling visitors on morning rollover', async () => {
    const slots = emptyGuestCottages();
    slots.meadow_cottage.furnishings = ['Farm Lamp', 'Duskbell Flower'];
    const visitor = evaluateCottageVisitor(slots.meadow_cottage, 5);
    assert.ok(visitor && visitor.id === 'vespera');

    const g = newGame();
    g.inv['Farm Lamp'] = 1;
    g.inv['Duskbell Flower'] = 1;
    assert.equal(g.furnish_guest_cottage('meadow_cottage', 'Farm Lamp'), true);
    assert.equal(g.furnish_guest_cottage('meadow_cottage', 'Duskbell Flower'), true);
    await g.new_day('sleep');
    assert.equal(g.guest_cottages.meadow_cottage.guestId, 'vespera');

    // Legacy save hydration preserves defaults cleanly
    const gLegacy = newGame();
    gLegacy.applySaveData({ gold: 777, day: 3, season: 0, year: 1 });
    assert.equal(gLegacy.gold, 777);
    assert.equal(gLegacy.ordinance.active, 'none');
    assert.equal(gLegacy.ferry.pierRepaired, false);
    assert.deepEqual(gLegacy.seasonal_goals, []);
  });
});
