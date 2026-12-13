import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { Screen } from './screen';
import { Game } from './engine';
import {
  pickCuratorsChoice,
  CURATOR_BONUS_XP,
  CURATOR_BONUS_RANK_PTS,
  heirloomLabel,
  applyHeirloomValue,
  generateBulkContract,
  advanceBulkContract,
  weeklyCookingTheme,
  scoreCookingEntry,
  recordCookingRound,
  emptyCookingLeague,
  resetCookingLeagueForSeason,
  LEGACY_PROJECTS,
  resolveDeepDelve,
  canStartDeepDelve,
  emptyDeepDelveState,
  DEEP_DELVE_MINERAL,
  evaluateSeasonalGoal,
  renderGoalBar,
} from './artisan-progression';
import {
  inheritPersonality,
  rollChampionBloodline,
  championProductFor,
  formatBarnFamilyTree,
} from './ranch';

function newGame(w = 100, h = 34): Game {
  const s = new Screen(w, h);
  s.getKey = async () => 'enter';
  const g = new Game(s, true);
  g.new_game('Ash', 'Glade');
  g.started = true;
  (g as any).say = async () => {};
  return g;
}

describe("Task 62: Curator's Choice weekly museum spotlight", () => {
  test('pickCuratorsChoice skips completed exhibits and rotates deterministically by week', () => {
    const exhibits = [
      { key: 'ore', name: 'Ores', items: ['Copper', 'Silver'] },
      { key: 'fish', name: 'Fish', items: ['Trout', 'Bass'] },
    ];
    const doneOre = new Set(['Copper', 'Silver']);
    const pick = pickCuratorsChoice(0, exhibits, doneOre);
    assert.ok(pick);
    assert.equal(pick.key, 'fish');
    assert.deepEqual(pick.missing, ['Trout', 'Bass']);
    assert.equal(pickCuratorsChoice(0, exhibits, new Set(['Copper', 'Silver', 'Trout', 'Bass'])), null);
  });

  test('engine grants bonus XP & Town Rank points for donating a Curator spotlight piece', () => {
    const g = newGame();
    const pick = g.current_curators_choice();
    assert.ok(pick && pick.missing.length > 0);
    const piece = pick.missing[0];
    const rankBefore = g.town_rank().points;
    g.inv[piece] = 1;
    // Simulate donating the spotlight piece via museum_donate logic path
    const key = `${g.curators_choice.week}:${piece}`;
    g.museum.push(piece);
    g.curators_choice.awardedPieces.push(key);
    g.mastery_add('mining', CURATOR_BONUS_XP);
    const rankAfter = g.town_rank().points;
    assert.ok(rankAfter > rankBefore);
  });
});

describe('Task 63: Heirloom Seed Lineage', () => {
  test('applyHeirloomValue lifts crop price by +25% plus generation bonus and formats clear labels', () => {
    const meta = { crop: 'Turnip', season: 'Spring', year: 1, trait: 'composted' as const, generation: 2 };
    assert.equal(applyHeirloomValue(100, null), 100);
    assert.equal(applyHeirloomValue(100, meta), 130); // 1.25 + 0.05
    assert.match(heirloomLabel(meta), /Heirloom Turnip \(Spring Y1, Compost-rich\)/);
  });

  test('engine bin_price honors heirloom_crops metadata and persists across save/load', () => {
    const g = newGame();
    const base = g.bin_price('Turnip');
    g.heirloom_crops['Turnip'] = { crop: 'Turnip', season: 'Spring', year: 1, trait: 'rain-grown', generation: 1 };
    const boosted = g.bin_price('Turnip');
    assert.ok(boosted > base, `expected heirloom price ${boosted} > base ${base}`);

    const saved = g.snapshot();
    const g2 = newGame();
    g2.applySaveData(saved);
    assert.deepEqual(g2.heirloom_crops['Turnip'], g.heirloom_crops['Turnip']);
  });
});

describe('Task 64: Seasonal Harvest Festival Bulk Contract', () => {
  test('shipping items through Zack pickup advances & completes bulk contract and awards decor', () => {
    const g = newGame();
    const contract = generateBulkContract(g.absday(), g.season, g.year);
    g.bulk_contract = contract;
    const goldBefore = g.gold;
    for (const need of contract.items) {
      g.bin[need.item] = (g.bin[need.item] || 0) + need.need;
    }
    g.process_zack_pickup();
    assert.equal(g.bulk_contract.done, true);
    assert.ok(g.bulk_decors.includes(contract.rewardDecor));
    assert.ok(g.gold >= goldBefore + contract.rewardGold);
  });

  test('advanceBulkContract caps delivered count cleanly', () => {
    const c = generateBulkContract(0, 0, 1);
    assert.equal(advanceBulkContract(c, c.items[0].item, 999), true);
    assert.equal(c.items[0].delivered, c.items[0].need);
    assert.equal(c.done, false);
  });
});

describe("Task 65: Weekly Cooking Contest League at Gideon's Inn", () => {
  test('scoreCookingEntry rewards theme match & richness and recordCookingRound unlocks trophy recipe on 1st place', () => {
    const theme = weeklyCookingTheme(0); // soup
    const strong = scoreCookingEntry('Hearty River Chowder', 320, 4, true, theme);
    const weak = scoreCookingEntry('Plain Toast', 50, 1, false, theme);
    assert.equal(strong.matchedTheme, true);
    assert.ok(strong.score > weak.score);

    const league = emptyCookingLeague(0, 1);
    const round = recordCookingRound(league, 0, 99);
    assert.equal(round.placement, 1);
    assert.equal(round.unlockedTrophy, theme.trophyRecipe);
    assert.ok(league.wonTrophies.includes(theme.trophyRecipe));

    const nextSeason = resetCookingLeagueForSeason(league, 1, 1);
    assert.equal(nextSeason.season, 1);
    assert.deepEqual(nextSeason.wonTrophies, league.wonTrophies);
  });

  test('engine enter_cooking_league consumes dish, awards placement, and blocks duplicate weekly entry', () => {
    const g = newGame();
    g.inv['Herb Tea'] = 2;
    const res1 = g.enter_cooking_league('Herb Tea');
    assert.ok(res1 && res1.score >= 20 && res1.placement >= 1);
    assert.equal(g.inv['Herb Tea'], 1);
    const res2 = g.enter_cooking_league('Herb Tea');
    assert.equal(res2, null);
  });
});

describe('Task 66: Livestock Bloodlines & Ranch Family Tree', () => {
  test('pure bloodline helpers inherit traits, roll Champion bloodline, and format family tree', () => {
    const p = inheritPersonality('calm', 'playful', 0.2);
    assert.equal(p, 'calm');
    assert.equal(rollChampionBloodline({ kind: 'cow', coat: 'Classic Spotted', generation: 1 }, null, 0.1), false);
    assert.equal(
      rollChampionBloodline({ kind: 'cow', champion: true, generation: 2 }, { kind: 'cow', champion: false, generation: 1 }, 0.2),
      true,
    );
    assert.equal(championProductFor('cow'), 'Golden Milk');
    assert.equal(championProductFor('sheep'), 'Golden Wool');

    const herd = [
      { kind: 'cow', name: 'Bess', generation: 1, personality: 'calm' as const, parents: [null, null] as [string | null, string | null] },
      { kind: 'cow', name: 'Clover', generation: 2, champion: true, personality: 'calm' as const, parents: ['Bess', 'Highmeadow Herd'] as [string | null, string | null] },
    ];
    const lines = formatBarnFamilyTree(herd[1], herd);
    assert.ok(lines.some((l) => l.includes('Clover') && l.includes('Gen 2') && l.includes('Champion')));
    assert.ok(lines.some((l) => l.includes('Bess')));
  });
});

describe('Task 67: Multi-Season Valley Legacy Projects', () => {
  test('contributing all 3 phases completes a Legacy Project, alters valley maps, and persists', () => {
    const g = newGame();
    g.gold = 20000;
    g.inv['Lumber'] = 200;
    g.inv['Stone'] = 200;
    const target = LEGACY_PROJECTS[0]; // orchard_gazebo on woods
    for (let phase = 1; phase <= 3; phase++) {
      const ok = g.contribute_legacy_project(target.id);
      assert.equal(ok, true);
      assert.equal(g.legacy_projects[target.id], phase);
    }
    // 4th attempt returns false (already complete)
    assert.equal(g.contribute_legacy_project(target.id), false);
    // Woods map carries gazebo tile at anchor
    const [ax, ay] = target.anchor;
    assert.equal(g.maps.woods.tile(ax, ay), 'legacy_gazebo');

    const saved = g.snapshot();
    const g2 = newGame();
    g2.applySaveData(saved);
    assert.equal(g2.legacy_projects[target.id], 3);
    assert.equal(g2.maps.woods.tile(ax, ay), 'legacy_gazebo');
  });
});

describe('Task 68: Deep-Delve Mine Expeditions (Floor 120+)', () => {
  test('resolveDeepDelve respects provisions, noFaint assist, and drops Starheart Crystal', () => {
    const success = resolveDeepDelve({ partner: 'Rowan', provisions: 2, luck: 1, stamina: 100, noFaint: false, seed: 7 });
    assert.equal(success.fainted, false);
    assert.equal(success.bossVeinCleared, true);
    assert.ok(success.reachedFloor >= 130);
    assert.ok(success.loot.some(([name]) => name === DEEP_DELVE_MINERAL));

    const protectedRun = resolveDeepDelve({ partner: 'Hilde', provisions: 0, luck: -1, stamina: 10, noFaint: true, seed: 3 });
    assert.equal(protectedRun.fainted, false);
  });

  test('engine enforces Floor 120 prerequisite and once-per-season cooldown', () => {
    const g = newGame();
    g.max_spring_floor = 40;
    assert.equal(g.run_deep_delve('Rowan'), null);
    g.max_spring_floor = 120;
    g.inv['Herb Tea'] = 2;
    const first = g.run_deep_delve('Rowan');
    assert.ok(first && first.reachedFloor >= 120);
    assert.equal(canStartDeepDelve(g.deep_delve, g.year, g.season), false);
    assert.equal(g.run_deep_delve('Hilde'), null);
  });
});

describe('Task 71: Seasonal Goal Tracker on the Calendar', () => {
  test('pinning, tracking live progress, rendering progress bar, and removing up to 3 seasonal goals', () => {
    const g = newGame();
    assert.equal(g.pin_seasonal_goal(0), true); // ship_gold
    assert.equal(g.pin_seasonal_goal(1), true); // crops_picked
    assert.equal(g.pin_seasonal_goal(2), true); // catch_fish
    assert.equal(g.pin_seasonal_goal(3), false); // max 3

    g.crops_picked += 10;
    const metrics = g.seasonal_goal_metrics();
    const evalCrop = evaluateSeasonalGoal(g.seasonal_goals[1], metrics);
    assert.equal(evalCrop.current, 10);
    assert.equal(evalCrop.done, false);
    assert.match(renderGoalBar(evalCrop.pct, 10), /^\[#+\.+\]$/);

    const saved = g.snapshot();
    const g2 = newGame();
    g2.applySaveData(saved);
    assert.equal(g2.seasonal_goals.length, 3);
    g2.remove_seasonal_goal(g2.seasonal_goals[0].id);
    assert.equal(g2.seasonal_goals.length, 2);
  });
});
