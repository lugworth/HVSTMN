// Pure game rules and mechanics for GLADE
import { fmt_hour, SEASONS, FISH_POCKET_WEIGHT } from './constants';

import type { CatchEntry, CatchTable } from './constants';

export const TOOL_LEVEL_NAMES = [
  'Basic',
  'Copper',
  'Silver',
  'Gold',
  'Starsteel',
  'Fey',
  'Hallowed',
  'Heirloom',
] as const;

export const TOOL_LEVEL_COLORS = [
  '04', // Basic
  '09', // Copper
  '05', // Silver
  '0A', // Gold
  '0C', // Starsteel
  '0E', // Fey
  '07', // Hallowed
  '0B', // Heirloom
] as const;

export const WATERING_CAN_CAPACITIES = [30, 55, 85, 130, 200, 250, 250, 500] as const;

export const BASE_MAX_STAMINA = 150;
export const POWER_BERRY_BONUS = 10;
export const MAX_POWER_BERRIES = 10;
export const MAX_FATIGUE = 100;

export const FEY_TOOL_FLOORS: Record<number, string> = {
  29: 'Fishing Rod',
  39: 'Hoe',
  49: 'Axe',
  59: 'Hammer',
  69: 'Watering Can',
  79: 'Sickle',
};

export const GODDESS_JEWEL_FLOORS = [60, 102, 123, 152, 155, 171, 190, 202, 222] as const;
export const KAPPA_JEWEL_FLOORS = [0, 40, 60, 80, 120, 140, 160, 180, 255] as const;

export function getMaxStamina(powerBerries: number): number {
  const clamped = Math.max(0, Math.min(MAX_POWER_BERRIES, powerBerries));
  return BASE_MAX_STAMINA + clamped * POWER_BERRY_BONUS;
}

export function getToolArea(
  tool: string,
  level: number,
  px: number,
  py: number,
  face: [number, number]
): [number, number][] {
  const [fx, fy] = face;
  const rx = -fy;
  const ry = fx;
  const lvl = Math.max(0, Math.min(7, level));

  const forwardRect = (depth: number, halfWidth: number): [number, number][] => {
    const pts: [number, number][] = [];
    for (let d = 1; d <= depth; d++) {
      for (let s = -halfWidth; s <= halfWidth; s++) {
        pts.push([px + fx * d + rx * s, py + fy * d + ry * s]);
      }
    }
    return pts;
  };

  const centeredSquare = (radius: number): [number, number][] => {
    const pts: [number, number][] = [];
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        pts.push([px + dx, py + dy]);
      }
    }
    return pts;
  };

  if (tool === 'Hoe') {
    if (lvl === 0) return forwardRect(1, 0);
    if (lvl === 1) return forwardRect(2, 0);
    if (lvl === 2) return forwardRect(3, 0);
    if (lvl === 3) return forwardRect(4, 0);
    if (lvl === 4) return forwardRect(6, 0);
    if (lvl === 5 || lvl === 6) return forwardRect(12, 1); // 3x12
    return forwardRect(18, 2); // Heirloom: 5x18
  }

  if (tool === 'Watering Can') {
    if (lvl === 0) return forwardRect(1, 0);
    if (lvl === 1) return forwardRect(1, 1); // 1x3
    if (lvl === 2) return forwardRect(2, 1); // 2x3
    if (lvl === 3) return forwardRect(3, 1); // 3x3
    if (lvl === 4) return forwardRect(3, 2); // 3x5
    if (lvl === 5 || lvl === 6) return forwardRect(6, 3); // 6x7 (compact representation of 6x13)
    return forwardRect(9, 5); // Heirloom wide field
  }

  if (tool === 'Sickle') {
    if (lvl === 0) return forwardRect(1, 0);
    if (lvl === 1) return forwardRect(1, 1); // 1x3
    if (lvl === 2) return forwardRect(2, 1); // 2x3
    if (lvl === 3) return centeredSquare(1); // 3x3
    if (lvl === 4) return centeredSquare(2); // 5x5
    if (lvl === 5 || lvl === 6) return centeredSquare(4); // 9x9
    return centeredSquare(6); // Heirloom 13x13
  }

  if (tool === 'Hammer' || tool === 'Axe') {
    if (lvl <= 4) return forwardRect(1, 0);
    if (lvl === 5 || lvl === 6) return centeredSquare(2);
    return centeredSquare(4);
  }

  return forwardRect(1, 0);
}

export interface StaminaSpendResult {
  stamina: number;
  fatigue: number;
  fainted: boolean;
  warning: 'none' | 'tired' | 'exhausted' | 'fainted';
}

export function calculateStaminaSpend(
  currentStamina: number,
  currentFatigue: number,
  cost: number,
  options: {
    weather?: string;
    minutes?: number;
    hasMysticBerry?: boolean;
    isCursedTool?: boolean;
  } = {}
): StaminaSpendResult {
  const actualCost = options.isCursedTool ? cost * 3 : cost;
  let stamina = currentStamina;
  let fatigue = currentFatigue;

  const isHarshWeather =
    options.weather === 'Rain' ||
    options.weather === 'Snow' ||
    options.weather === 'Typhoon' ||
    options.weather === 'Blizzard';
  const isLateNight = (options.minutes ?? 360) >= 22 * 60 || (options.minutes ?? 360) < 6 * 60;
  // Reed Heron's Blue Berry (hasMysticBerry) negates rain/snow fatigue penalty completely
  const weatherPenalty = isHarshWeather && !options.hasMysticBerry ? 1 : 0;
  const nightPenalty = isLateNight ? 1 : 0;
  const envPenalty = weatherPenalty + nightPenalty;

  if (stamina >= actualCost) {
    stamina -= actualCost;
    if (envPenalty > 0) {
      fatigue = Math.min(MAX_FATIGUE, fatigue + envPenalty);
    }
  } else {
    const overflow = actualCost - stamina;
    stamina = 0;
    const rawFatigue = overflow + envPenalty;
    const fatGain = options.hasMysticBerry ? Math.max(1, Math.ceil(rawFatigue / 2)) : rawFatigue;
    fatigue = Math.min(MAX_FATIGUE, fatigue + fatGain);
  }

  const fainted = fatigue >= MAX_FATIGUE;
  let warning: 'none' | 'tired' | 'exhausted' | 'fainted' = 'none';
  if (fainted) warning = 'fainted';
  else if (fatigue >= 80 || stamina === 0) warning = 'exhausted';
  else if (fatigue >= 50 || stamina <= 25) warning = 'tired';

  return { stamina, fatigue, fainted, warning };
}

export function getHeartInfo(affection: number): { label: string; color: string; bar: string } {
  const clamped = Math.max(0, Math.min(100, affection));
  const hearts = Math.floor(clamped / 10);
  const bar = `[${'#'.repeat(hearts)}${'.'.repeat(10 - hearts)}]`;
  if (clamped < 15) return { label: 'Black', color: '03', bar };
  if (clamped < 30) return { label: 'Purple', color: '0E', bar };
  if (clamped < 45) return { label: 'Blue', color: '0D', bar };
  if (clamped < 60) return { label: 'Green', color: '0B', bar };
  if (clamped < 75) return { label: 'Yellow', color: '09', bar };
  if (clamped < 90) return { label: 'Orange', color: '0A', bar };
  return { label: 'Red', color: '08', bar };
}

export function calculateGiftPoints(
  preference: 'love' | 'like' | 'neutral' | 'dislike' | 'hate',
  isBirthday: boolean,
  isWrapped: boolean = false
): number {
  const baseMap = {
    love: 8,
    like: 4,
    neutral: 1,
    dislike: -3,
    hate: -6,
  };
  let pts = baseMap[preference];
  if (isBirthday) {
    pts *= 5;
  }
  if (isWrapped && pts > 0) {
    pts = Math.ceil(pts * 1.25);
  }
  return pts;
}

export function getEggQuality(affection: number, wonFestival: boolean, outdoorHours: number, rngVal = 0.5): string {
  if (wonFestival && affection >= 90 && outdoorHours >= 50) {
    return rngVal < 1 / 255 ? 'X Egg' : 'P Egg';
  }
  if (wonFestival && affection >= 80) return 'Golden Egg';
  if (affection >= 75) return 'High Egg';
  if (affection >= 40) return 'Good Egg';
  return 'Egg';
}

export function getMilkQuality(affection: number, wonFestival: boolean, outdoorHours: number, rngVal = 0.5): string {
  if (wonFestival && affection >= 90 && outdoorHours >= 50) {
    return rngVal < 1 / 255 ? 'X Milk' : 'P Milk';
  }
  if (wonFestival && affection >= 80) return 'Golden Milk';
  if (affection >= 75) return 'Large Milk';
  if (affection >= 40) return 'Medium Milk';
  return 'Small Milk';
}

export function getWoolQuality(affection: number, wonFestival: boolean, outdoorHours: number, rngVal = 0.5): string {
  if (wonFestival && affection >= 90 && outdoorHours >= 50) {
    return rngVal < 1 / 255 ? 'X Wool' : 'P Wool';
  }
  if (wonFestival && affection >= 80) return 'Golden Wool';
  if (affection >= 75) return 'Large Wool';
  if (affection >= 40) return 'Good Wool';
  return 'Wool';
}

export function convertWithMaker(inputItem: string): { output: string; maker: string } | null {
  const eggMap: Record<string, string> = {
    'Egg': 'Small Mayonnaise',
    'Good Egg': 'Medium Mayonnaise',
    'High Egg': 'Large Mayonnaise',
    'Golden Egg': 'Golden Mayonnaise',
    'P Egg': 'P Mayonnaise',
    'X Egg': 'X Mayonnaise',
  };
  if (eggMap[inputItem]) {
    return { output: eggMap[inputItem], maker: 'Mayonnaise Maker' };
  }

  const milkMap: Record<string, string> = {
    // Shop-bought 'Milk' (150G) is deliberately not accepted: Small Cheese sells for 300G.
    'Small Milk': 'Small Cheese',
    'Medium Milk': 'Medium Cheese',
    'Large Milk': 'Large Cheese',
    'Golden Milk': 'Golden Cheese',
    'P Milk': 'P Cheese',
    'X Milk': 'X Cheese',
  };
  if (milkMap[inputItem]) {
    return { output: milkMap[inputItem], maker: 'Cheese Maker' };
  }

  const woolMap: Record<string, string> = {
    'Wool': 'Small Yarn',
    'Good Wool': 'Medium Yarn',
    'Large Wool': 'Large Yarn',
    'Golden Wool': 'Golden Yarn',
    'P Wool': 'P Yarn',
    'X Wool': 'X Yarn',
  };
  if (woolMap[inputItem]) {
    return { output: woolMap[inputItem], maker: 'Yarn Maker' };
  }

  return null;
}

/** Inputs each Maker accepts, best quality first. */
export const MAKER_INPUTS: Record<string, string[]> = {
  'Mayonnaise Maker': ['X Egg', 'P Egg', 'Golden Egg', 'High Egg', 'Good Egg', 'Egg'],
  'Cheese Maker': ['X Milk', 'P Milk', 'Golden Milk', 'Large Milk', 'Medium Milk', 'Small Milk'],
  'Yarn Maker': ['X Wool', 'P Wool', 'Golden Wool', 'Large Wool', 'Good Wool', 'Wool'],
};

export interface MakerStep {
  input: string;
  output: string;
  qty: number;
}

/** Everything a Maker would process from the rucksack in one go, every quality tier at once. */
export function makerBatch(maker: string, inv: Record<string, number>): MakerStep[] {
  const steps: MakerStep[] = [];
  for (const input of MAKER_INPUTS[maker] || []) {
    const qty = inv[input] || 0;
    const res = convertWithMaker(input);
    if (qty > 0 && res && res.maker === maker) steps.push({ input, output: res.output, qty });
  }
  return steps;
}

export function rollSpringMineDrop(floor: number, allToolsBlessed: boolean, rngPct: number): string | null {
  if (allToolsBlessed && (floor === 60 || floor === 102 || floor === 123 || floor === 152 || floor >= 200)) {
    if (rngPct < 8) return 'Heirloom Stone';
  }
  const table: [string, number, number][] = [
    ['Deepiron', 6, 10],
    ['Sunbrass', 8, 10],
    ['Starsteel', 12, 5],
    ['Gold', 14, 3],
    ['Silver', 18, 1],
    ['Copper', 24, 1],
    ['Junk Ore', 15, 1],
  ];
  let acc = 0;
  for (const [name, chance, minFloor] of table) {
    if (floor >= minFloor) {
      acc += chance;
      if (rngPct < acc) return name;
    }
  }
  return null;
}

export function rollLakeMineDrop(floor: number, rngPct: number): string | null {
  if (floor >= 50 && (floor % 10 === 0 || floor === 255) && rngPct < 5) {
    return floor % 20 === 0 ? 'Alexandrite' : 'Pink Diamond';
  }
  const table: [string, number, number][] = [
    ['Diamond', 5, 10],
    ['Emerald', 7, 8],
    ['Ruby', 8, 6],
    ['Topaz', 9, 5],
    ['Peridot', 10, 4],
    ['Fluorite', 12, 3],
    ['Agate', 14, 2],
    ['Amethyst', 15, 1],
    ['Moon Stone', 6, 5],
    ['Sand Rose', 5, 9],
  ];
  let acc = 0;
  for (const [name, chance, minFloor] of table) {
    if (floor >= minFloor) {
      acc += chance;
      if (rngPct < acc) return name;
    }
  }
  return null;
}

export const SECRET_CROP_REQS: Record<string, string[]> = {
  Strawberry: ['Turnip', 'Potato', 'Cucumber'],
  Pumpkin: ['Tomato', 'Corn', 'Onion'],
  Spinach: ['Eggplant', 'Carrot', 'Sweet Potato'],
};

export const WON_EXCLUSIVE_CROPS = new Set([
  'Cabbage',
  'Pineapple',
  'Green Pepper',
  'Duskbell Flower',
  'Pinwheel Daisy',
  'Rosecap Flower',
  'Emberbloom Flower',
]);

export function checkSecretCropUnlock(
  crop: string,
  shippedCounts: Record<string, number>
): { unlocked: boolean; progressText: string } {
  const reqs = SECRET_CROP_REQS[crop];
  if (!reqs) {
    return { unlocked: true, progressText: '' };
  }
  const unlocked = reqs.every((r) => (shippedCounts[r] || 0) >= 100);
  const progressText = reqs
    .map((r) => `${r}: ${Math.min(100, shippedCounts[r] || 0)}/100`)
    .join(', ');
  return { unlocked, progressText };
}

export const BASKET_CAPACITY = 30;

export function getBasketTotal(basket: Record<string, number>): number {
  return Object.values(basket).reduce((sum, n) => sum + n, 0);
}

// ---------------------------------------------------------------- outer regions

type RegionFishingContext = { season: number; weather: string; rodLvl: number; favored?: string };
const regionalFishWeight = (fish: CatchEntry, ctx: RegionFishingContext) =>
  (fish.w + (fish.rod ?? 0) * ctx.rodLvl) * (fish.item === ctx.favored ? FISH_POCKET_WEIGHT : 1);

/** What bites in a region's waters: the rod-gated rare catch first, then a weighted draw of what is in season. */
export function rollRegionCatch(
  table: CatchTable,
  ctx: RegionFishingContext,
  rand: () => number
): string {
  if (ctx.rodLvl >= table.rareRod) {
    const stormy = ctx.weather === 'Rain' || ctx.weather === 'Typhoon';
    const chance = (table.rareChance + 0.01 * (ctx.rodLvl - table.rareRod)) * (stormy ? table.stormBoost ?? 1 : 1);
    if (rand() < chance) return table.rare;
  }
  const pool = table.fish.filter((f) => !f.seasons || f.seasons.includes(ctx.season));
  const weight = (f: CatchEntry) => regionalFishWeight(f, ctx);
  let r = rand() * pool.reduce((sum, f) => sum + weight(f), 0);
  for (const f of pool) {
    r -= weight(f);
    if (r < 0) return f.item;
  }
  return pool[pool.length - 1]?.item ?? 'Small Fish';
}

/** A catch and its chance per landed fish. One water's odds add up to 1. */
export type CatchOdds = [item: string, chance: number][];

/** The same draw as `rollRegionCatch`, written out as odds, so the game can say what bites where. */
export function regionCatchOdds(table: CatchTable, ctx: RegionFishingContext): CatchOdds {
  let rare = 0;
  if (ctx.rodLvl >= table.rareRod) {
    const stormy = ctx.weather === 'Rain' || ctx.weather === 'Typhoon';
    rare = Math.min(1, (table.rareChance + 0.01 * (ctx.rodLvl - table.rareRod)) * (stormy ? table.stormBoost ?? 1 : 1));
  }
  const pool = table.fish.filter((f) => !f.seasons || f.seasons.includes(ctx.season));
  const weight = (f: CatchEntry) => regionalFishWeight(f, ctx);
  const total = pool.reduce((sum, f) => sum + weight(f), 0);
  const odds: CatchOdds = rare > 0 ? [[table.rare, rare]] : [];
  for (const f of pool) odds.push([f.item, ((1 - rare) * weight(f)) / total]);
  return odds;
}

/**
 * Every water without its own table: the farm pond, the town river, Beacon Hill lake, the beach
 * and the smaller pools. A better rod finds the big fish; the best rods find something special.
 */
export function valleyCatchOdds(ctx: { map: string; season: number; rodLvl: number }): CatchOdds {
  const cuts: [string, number][] = [];
  if (ctx.map === 'beach' && ctx.rodLvl >= 4) {
    cuts.push([ctx.season === 1 ? 'Pirate Treasure' : ctx.season === 2 ? 'Fossil of Ancient Fish' : 'Squid', 0.12]);
  }
  if (ctx.rodLvl >= 3) cuts.push([ctx.map === 'mountain' ? 'Carp' : 'Catfish', 0.08]);
  cuts.push(['Boot', 0.03], ['Empty Can', 0.06], ['Large Fish', 0.25 + ctx.rodLvl * 0.08], ['Medium Fish', 0.6], ['Small Fish', 1]);
  const odds: CatchOdds = [];
  let at = 0;
  for (const [item, upTo] of cuts) {
    if (upTo <= at) continue;
    odds.push([item, upTo - at]);
    at = upTo;
  }
  return odds;
}

/** Pick from odds with one number in [0, 1). */
export function rollCatch(odds: CatchOdds, r: number): string {
  for (const [item, chance] of odds) {
    r -= chance;
    if (r < 0) return item;
  }
  return odds[odds.length - 1]?.[0] ?? 'Small Fish';
}

export const MAX_STONE_SKIPS = 12;

/** Skipping a stone at Willow Bend: each bounce has a fixed chance of another; rain chops the water up. */
export function rollStoneSkips(rand: () => number, calm: boolean = true): number {
  const keep = calm ? 0.72 : 0.55;
  let n = 1;
  while (n < MAX_STONE_SKIPS && rand() < keep) n++;
  return n;
}

/**
 * Which Friday scene the inn holds this week. Scenes you have not seen come first, starting
 * from this week's place in the rotation, so a missed evening comes round again; once all
 * have been seen the rotation simply repeats.
 */
export function innSceneFor(week: number, ids: string[], seen: string[]): string | null {
  const n = ids.length;
  if (!n) return null;
  const start = ((week % n) + n) % n;
  for (let i = 0; i < n; i++) {
    const id = ids[(start + i) % n];
    if (!seen.includes(id)) return id;
  }
  return ids[start];
}

/** Whether you win the inn's card game on a given day (deterministic, about two weeks in three). */
export function innCardsWin(absday: number): boolean {
  return ((absday * 2654435761) >>> 0) % 3 !== 0;
}

/** One watering-can step: the level it reaches, what Hilde charges, and what it waters. */
export interface CanStep {
  level: number;
  cost: number;
  ore: string;
  tiles: number;
  cap: number;
}

/**
 * Rowan's advice on the watering can (task 04). From the current level, `next` is the upgrade
 * to save for now and `big` is the later Hilde upgrade that adds the most tiles per pour.
 * Null once the can is Starsteel or beyond: Hilde's ore upgrades stop there.
 */
export function canUpgradeAdvice(
  level: number,
  upgrade: Record<number, [number, string]>,
  caps: number[]
): { now: CanStep; next: CanStep; big: CanStep | null } | null {
  const step = (lvl: number): CanStep => ({
    level: lvl,
    cost: upgrade[lvl]?.[0] ?? 0,
    ore: upgrade[lvl]?.[1] ?? '',
    tiles: getToolArea('Watering Can', lvl, 0, 0, [0, 1]).length,
    cap: caps[lvl] ?? 0,
  });
  const lvl = Math.max(0, Math.floor(level));
  if (lvl >= 4) return null;
  const next = step(lvl + 1);
  let big: CanStep | null = null;
  let bestGain = 0;
  for (let l = lvl + 2; l <= 4; l++) {
    const gain = step(l).tiles - step(l - 1).tiles;
    if (gain > bestGain) {
      bestGain = gain;
      big = step(l);
    }
  }
  return { now: step(lvl), next, big };
}

/**
 * Task 33: the next region on the shortest walk from `from` to `to` over the valley's region
 * links (breadth-first, neighbours in sorted order so the answer is stable). Null when you
 * are already there or no route exists.
 */
export function nextRegion(links: Record<string, string[]>, from: string, to: string): string | null {
  if (from === to) return null;
  const prev: Record<string, string> = {};
  const seen = new Set([from]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const n of [...(links[cur] || [])].sort()) {
      if (seen.has(n)) continue;
      seen.add(n);
      prev[n] = cur;
      if (n === to) {
        let step = n;
        while (prev[step] !== from) step = prev[step];
        return step;
      }
      queue.push(n);
    }
  }
  return null;
}

/**
 * Every neighbour of `from` that starts a shortest region walk to `to` (sorted). Ties are
 * common once shortcuts open; callers choose among them, e.g. by the nearest exit.
 */
export function nextRegions(links: Record<string, string[]>, from: string, to: string): string[] {
  if (from === to) return [];
  // distances to `to` over the (two-way) region links
  const dist: Record<string, number> = { [to]: 0 };
  const queue = [to];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const [a, bs] of Object.entries(links)) {
      for (const b of bs) {
        const [u, w] = a === cur ? [a, b] : b === cur ? [b, a] : [null, null];
        if (u === null || w === null || w in dist) continue;
        dist[w] = dist[cur] + 1;
        queue.push(w);
      }
    }
  }
  if (!(from in dist)) return [];
  return [...(links[from] || [])].filter((n) => dist[n] === dist[from] - 1).sort();
}

/** 'north', 'south-east', ... for a step of (dx, dy) on the map (y grows southward). */
export function compassWord(dx: number, dy: number): string {
  const ns = dy < 0 ? 'north' : dy > 0 ? 'south' : '';
  const ew = dx < 0 ? 'west' : dx > 0 ? 'east' : '';
  // Mostly-straight lines read as one direction.
  if (ns && ew && Math.abs(dx) > 2 * Math.abs(dy)) return ew;
  if (ns && ew && Math.abs(dy) > 2 * Math.abs(dx)) return ns;
  return ns && ew ? `${ns}-${ew}` : ns || ew || 'here';
}

/**
 * Whether a shop keeping `hours` ([open, close, closed weekdays]) is open, and when it next
 * opens. `festOn(d)` says whether the day `d` days from today is a festival (shops shut then).
 */
export function shopStatus(
  hours: [number, number, number[]],
  weekday: number,
  minutes: number,
  festOn: (offset: number) => boolean = () => false
): { open: boolean; text: string } {
  const [o, c, closed] = hours;
  const hr = fmt_hour;
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const nextOpen = (): string => {
    for (let d = 1; d <= 14; d++) {
      const wd = (weekday + d) % 7;
      if (closed.includes(wd) || festOn(d)) continue;
      return d === 1 ? `tomorrow ${hr(o)}` : d < 7 ? `${DAYS[wd]} ${hr(o)}` : `in ${d} days`;
    }
    return 'not soon';
  };
  if (festOn(0)) return { open: false, text: `closed for the festival; opens ${nextOpen()}` };
  if (closed.includes(weekday)) return { open: false, text: `closed today (${DAYS[weekday]}); opens ${nextOpen()}` };
  if (minutes < o * 60) return { open: false, text: `opens at ${hr(o)} today` };
  if (minutes >= c * 60) return { open: false, text: `closed for the day; opens ${nextOpen()}` };
  return { open: true, text: `open until ${hr(c)}` };
}

/** An absday() as 'Summer 3, Year 1' (or 'Summer 3' with year = false). */
export function absdayLabel(n: number, year: boolean = true): string {
  const d = `${SEASONS[Math.floor((n % 120) / 30)]} ${(n % 30) + 1}`;
  return year ? `${d}, Year ${Math.floor(n / 120) + 1}` : d;
}

/**
 * Task 12: a public project's materials, delivered against needed. The crop slot comes last;
 * its item is null until the player picks which crop to bring.
 */
export function worksNeeds(
  needs: Record<string, number>,
  cropQty: number,
  delivered: Record<string, number>,
  crop: string | null
): { item: string | null; got: number; need: number }[] {
  const rows = Object.entries(needs).map(([item, need]) => ({ item: item as string | null, got: Math.min(need, delivered[item] || 0), need }));
  rows.push({ item: crop, got: crop ? Math.min(cropQty, delivered[crop] || 0) : 0, need: cropQty });
  return rows;
}

/** 'Lumber 4/12, Copper 0/2, Turnip 3/3' style summary, or just what is still missing. */
export function worksSummary(rows: { item: string | null; got: number; need: number }[], missingOnly: boolean = false): string {
  return rows
    .filter((r) => !missingOnly || r.got < r.need)
    .map((r) => (missingOnly ? `${r.need - r.got} ${r.item ?? 'of one farm crop'}` : `${r.item ?? 'One farm crop'} ${r.got}/${r.need}`))
    .join(', ');
}

// ---------------------------------------------------------------- Saturday stall (mechanics task 09)
export type StallGood = { item: string; qty: number; sold: number };

/** A market regular's list for one Saturday (task 10). */
export type MarketWants = { pantry: string[]; flower: string | null };

/** A whole number from a market day, stable for that day: the same list all week, a new one next week. */
const marketSeed = (day: number, salt: number) => {
  const x = Math.sin(day * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * What the regulars want on the market held on absolute day `marketDay`, in `season`. Gideon wants
 * `count` different staples: eggs, or a crop in season (`inSeason` says which crops are). Rosalind
 * wants one of the season's unusual flowers, or nothing in winter. With `keeps` (the preserves, in
 * Fall and Winter), Gideon's first pick is always one of them and the rest are staples.
 */
export function marketWants(
  marketDay: number,
  season: number,
  staples: readonly string[],
  inSeason: (item: string) => boolean,
  flowers: readonly (readonly string[])[],
  count: number,
  keeps: readonly string[] = [],
): MarketWants {
  const pool = staples.filter((i) => (i === 'Egg' || inSeason(i)) && !keeps.includes(i));
  const pantry: string[] = [];
  // a preserve first when the season calls for one (task 31), then staples as before
  if (keeps.length && count > 0) pantry.push(keeps[Math.floor(marketSeed(marketDay, 7) * keeps.length)]);
  for (let k = 0; pantry.length < Math.min(count, pool.length + (keeps.length ? 1 : 0)); k++) {
    const pick = pool[Math.floor(marketSeed(marketDay, k + 1) * pool.length)];
    if (!pantry.includes(pick)) pantry.push(pick);
  }
  const choice = flowers[((season % 4) + 4) % 4] ?? [];
  const flower = choice.length ? choice[Math.floor(marketSeed(marketDay, 9) * choice.length)] : null;
  return { pantry, flower };
}

/**
 * A regular at the stall buys only from their list: up to `each` of every wanted good still in
 * stock, at `markup` over the shipping price. An empty result means nothing on the list was out.
 */
export function marketVisit(
  goods: StallGood[],
  wants: readonly string[],
  price: (item: string) => number,
  markup: number,
  each: number,
): { index: number; qty: number; gold: number }[] {
  const buys: { index: number; qty: number; gold: number }[] = [];
  goods.forEach((g, index) => {
    const left = g.qty - g.sold;
    if (left <= 0 || !wants.includes(g.item)) return;
    const qty = Math.min(left, each);
    buys.push({ index, qty, gold: Math.round(price(g.item) * markup) * qty });
  });
  return buys;
}
export type StallTastes = { loves: string[]; likes: string[]; hates: string[] };
export type StallVisit =
  | { kind: 'sale'; index: number; qty: number; gold: number; pref: 'love' | 'like' | 'neutral' }
  | { kind: 'pass'; reason: 'empty' | 'hate' | 'browse' };

/**
 * One shopper at the stall. They go for the good they like best that is still in stock: two of
 * something they love, one of something they like. Plain goods sell about six times in ten
 * (`roll` below 0.6), and nobody buys what they hate. `price` is the item's shipping price.
 */
export function stallVisit(
  goods: StallGood[],
  tastes: StallTastes,
  price: (item: string) => number,
  markup: Record<'love' | 'like' | 'neutral', number>,
  roll: number,
): StallVisit {
  const left = goods.map((g, index) => ({ g, index })).filter(({ g }) => g.qty - g.sold > 0);
  if (!left.length) return { kind: 'pass', reason: 'empty' };
  const rank = (item: string) => (tastes.loves.includes(item) ? 3 : tastes.likes.includes(item) ? 2 : tastes.hates.includes(item) ? 0 : 1);
  let best = left[0];
  for (const c of left) if (rank(c.g.item) > rank(best.g.item)) best = c;
  const r = rank(best.g.item);
  if (r === 0) return { kind: 'pass', reason: 'hate' };
  if (r === 1 && roll >= 0.6) return { kind: 'pass', reason: 'browse' };
  const pref = r === 3 ? 'love' : r === 2 ? 'like' : 'neutral';
  const qty = Math.min(best.g.qty - best.g.sold, pref === 'love' ? 2 : 1);
  return { kind: 'sale', index: best.index, qty, gold: Math.round(price(best.g.item) * markup[pref]) * qty, pref };
}

/**
 * When a crop sown on `day` ripens if watered every day (mechanics task 24): the first harvest day
 * and each regrowth picking after it, all within a `seasonDays`-day season. Crops wither when the
 * season turns, so a first harvest past the last day is `null` (too late to ripen).
 */
export function plantingForecast(day: number, grow: number, regrow: number, seasonDays: number = 30): { first: number | null; repeats: number[] } {
  const first = day + grow;
  if (first > seasonDays) return { first: null, repeats: [] };
  const repeats: number[] = [];
  if (regrow > 0) for (let d = first + regrow; d <= seasonDays; d += regrow) repeats.push(d);
  return { first, repeats };
}

// ---------------------------------------------------------------- Maker mastery tiers (mechanics task 61)
export const MAKER_MASTERY_THRESHOLDS = [50, 100, 200] as const;

export interface MakerMasteryInfo {
  tier: 0 | 1 | 2 | 3;
  title: 'Apprentice' | 'Journeyman' | 'Artisan' | 'Grandmaster';
  batches: number;
  nextAt: number | null;
  speedMult: number;
  bonusChance: number;
  upgradeGrade: boolean;
  perkText: string;
}

const MAKER_OUTPUT_LADDERS: readonly (readonly string[])[] = [
  ['Small Mayonnaise', 'Medium Mayonnaise', 'Large Mayonnaise', 'Golden Mayonnaise', 'P Mayonnaise', 'X Mayonnaise'],
  ['Small Cheese', 'Medium Cheese', 'Large Cheese', 'Golden Cheese', 'P Cheese', 'X Cheese'],
  ['Small Yarn', 'Medium Yarn', 'Large Yarn', 'Golden Yarn', 'P Yarn', 'X Yarn'],
];

/** Lifetime mastery tier & active perks for a walk-up Maker (thresholds: 50 / 100 / 200 batches). */
export function makerMasteryTier(batches: number): MakerMasteryInfo {
  const count = Math.max(0, Math.floor(Number.isFinite(batches) ? batches : 0));
  if (count >= 200) {
    return {
      tier: 3,
      title: 'Grandmaster',
      batches: count,
      nextAt: null,
      speedMult: 0.75,
      bonusChance: 0.2,
      upgradeGrade: true,
      perkText: '-25% cycle time, 20% bonus unit, +1 output grade',
    };
  }
  if (count >= 100) {
    return {
      tier: 2,
      title: 'Artisan',
      batches: count,
      nextAt: 200,
      speedMult: 0.75,
      bonusChance: 0.2,
      upgradeGrade: false,
      perkText: '-25% cycle time, 20% chance of +1 bonus unit',
    };
  }
  if (count >= 50) {
    return {
      tier: 1,
      title: 'Journeyman',
      batches: count,
      nextAt: 100,
      speedMult: 0.75,
      bonusChance: 0,
      upgradeGrade: false,
      perkText: '-25% cycle time',
    };
  }
  return {
    tier: 0,
    title: 'Apprentice',
    batches: count,
    nextAt: 50,
    speedMult: 1,
    bonusChance: 0,
    upgradeGrade: false,
    perkText: 'First perk unlocks at 50 batches',
  };
}

/** Effective processing duration in in-game minutes after Maker mastery speed perk. */
export function makerCycleMinutes(baseHours: number, batches: number): number {
  const info = makerMasteryTier(batches);
  return Math.max(30, Math.round(baseHours * 60 * info.speedMult));
}

/** Step a maker output item up by one quality grade (capped at X grade). */
export function upgradeMakerOutput(output: string): string {
  for (const ladder of MAKER_OUTPUT_LADDERS) {
    const idx = ladder.indexOf(output);
    if (idx >= 0) return ladder[Math.min(ladder.length - 1, idx + 1)];
  }
  return output;
}

/**
 * Apply Maker mastery collection perks (Tier 3 quality upgrade, Tier 2 bonus unit) to a batch
 * without mutating the input steps. `roll` is a number in [0, 1).
 */
export function applyMakerMastery(
  steps: MakerStep[],
  batches: number,
  roll: number = 0.5,
): { steps: MakerStep[]; bonusCount: number; upgraded: boolean } {
  const info = makerMasteryTier(batches);
  let upgraded = false;
  const out: MakerStep[] = steps.map((st) => {
    if (!info.upgradeGrade) return { ...st };
    const next = upgradeMakerOutput(st.output);
    if (next !== st.output) upgraded = true;
    return { ...st, output: next };
  });
  let bonusCount = 0;
  if (out.length > 0 && info.bonusChance > 0 && roll < info.bonusChance) {
    out[0] = { ...out[0], qty: out[0].qty + 1 };
    bonusCount = 1;
  }
  return { steps: out, bonusCount, upgraded };
}

/** Sanitize persisted maker batch counters; older or corrupt saves default safely to 0. */
export function sanitizeMakerBatches(raw: unknown, makerNames: readonly string[]): Record<string, number> {
  const out: Record<string, number> = {};
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  for (const name of makerNames) {
    const v = Number(src[name]);
    out[name] = Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  }
  return out;
}

// ---------------------------------------------------------------- Tomorrow's Outlook bedtime toast (mechanics task 72)
export interface TomorrowOutlookInput {
  tomorrowWeather: string;
  tomorrowSeason: number; // 0..3
  tomorrowDay: number;    // 1..30
  tomorrowWeekday: number; // 0=Mon..5=Sat,6=Sun
  festivalName: string | null;
  birthdays: string[];
  flushComing: boolean;
  reminderText: string | null;
  favorText: string | null;
  eveningCatch: boolean;
  cropsMaturing: number;
}

/**
 * Deterministic one-line preview of tomorrow's highest-priority consequence (no RNG calls).
 * Used at bedtime so the player gets a grounded heads-up matching next morning's state.
 */
export function buildTomorrowOutlook(input: TomorrowOutlookInput): string {
  const w = input.tomorrowWeather || 'Sunny';
  if (input.festivalName) {
    return `Tomorrow: ${input.festivalName} (${w}) — shops close for the festival!`;
  }
  if (w === 'Typhoon' || w === 'Blizzard') {
    return `Tomorrow: ${w} sweeping in — brace the fields and stay stocked.`;
  }
  if (input.flushComing) {
    return `Tomorrow: ${w} — rain-fed mushrooms flush in Cedar Hollow at dawn!`;
  }
  if (input.birthdays.length > 0) {
    const names = input.birthdays.length === 1 ? input.birthdays[0] : `${input.birthdays.slice(0, -1).join(', ')} & ${input.birthdays[input.birthdays.length - 1]}`;
    return `Tomorrow: ${names}'s birthday (${w}) — bring a gift for 5x friendship!`;
  }
  if (input.tomorrowWeekday === 5) {
    return `Tomorrow: Saturday Market Cross stall opens (${w}) — stock your best goods.`;
  }
  if (input.reminderText) {
    return `Tomorrow: ★ ${input.reminderText} (${w}).`;
  }
  if (input.favorText) {
    return `Tomorrow: ${input.favorText} (${w}).`;
  }
  if (input.eveningCatch) {
    return `Tomorrow: Evening Catch at Willow Bend, 6–8 PM (${w}).`;
  }
  if (w === 'Rain') {
    return 'Tomorrow: Rain at dawn — fields auto-watered, extra time to roam!';
  }
  if (input.cropsMaturing > 0) {
    return `Tomorrow: ${w} — ${input.cropsMaturing} crop${input.cropsMaturing > 1 ? 's' : ''} ripen at dawn!`;
  }
  if (input.tomorrowDay === 1) {
    const sName = SEASONS[((input.tomorrowSeason % 4) + 4) % 4] ?? 'Spring';
    return `Tomorrow: ${sName} begins at dawn (${w}).`;
  }
  return `Tomorrow: ${w} skies over Brackenford.`;
}

// ---------------------------------------------------------------- Shoreline message bottles (mechanics task 76)
export interface BottlePostcard {
  id: string;
  from: string;
  note: string;
}

export const BOTTLE_POSTCARDS: readonly BottlePostcard[] = [
  { id: 'ferry_bell', from: 'Old Ferryman Bramwell', note: 'Still hear the headland fog-bell from the outer shoals. Keep the shore lantern trimmed.' },
  { id: 'salt_baker', from: 'Mina of Saltwick Cove', note: 'Tossed this off the morning mail boat—try this from my harbor galley if it makes Brackenford.' },
  { id: 'keeper_niece', from: 'Lark (Keeper’s Niece)', note: 'Grandad always said the east tide carries letters straight to Lighthouse Point.' },
  { id: 'net_mender', from: 'Capt. Oswin, South Shoals', note: 'Glass floats and cedar shavings ride the swell all week. Put this sketch to good use ashore.' },
  { id: 'botanist', from: 'Dr. Fenwick, Tidewater Isles', note: 'Cataloguing coastal blooms across the sound—sharing a note from our camp kettle.' },
  { id: 'glassblower', from: 'Vespera of Greenwater', note: 'Sea-tumbled bottle glass catches twilight better than brass. May your farm glow warm.' },
  { id: 'sail_maker', from: 'Tamsin at Redcliff Pier', note: 'Remembering the old Brackenford ferry crossing—hot tea on the pier after autumn squalls.' },
  { id: 'shell_collector', from: 'Pebble & Pip, Gull Rock', note: 'We wrote this at low tide and dared the waves to carry it past the point!' },
];

export type BottleReward =
  | { kind: 'recipe'; postcard: BottlePostcard; recipe: string }
  | { kind: 'schematic'; postcard: BottlePostcard; schematic: string }
  | { kind: 'fallback'; postcard: BottlePostcard; item: string; qty: number; gold: number };

/**
 * Deterministic daily reward for opening a shoreline message bottle at Lighthouse Point.
 * Alternates between undiscovered recipes and undiscovered coastal DIY schematics when both
 * pools have items remaining; yields a friendly coastal keepsake + coin pouch once all are learned.
 */
export function rollShorelineBottleReward(
  absday: number,
  recipesDiscovered: readonly string[],
  allRecipes: readonly string[],
  schematicsUnlocked: readonly string[],
  allSchematics: readonly string[],
): BottleReward {
  const hash = Math.abs(Math.imul(absday + 41, 2654435761) ^ Math.imul(absday + 8, 1597334677));
  const postcard = BOTTLE_POSTCARDS[hash % BOTTLE_POSTCARDS.length];
  const missingRecipes = allRecipes.filter((r) => !recipesDiscovered.includes(r));
  const missingSchematics = allSchematics.filter((s) => !schematicsUnlocked.includes(s));

  const preferSchematic = ((absday % 2) + 2) % 2 === 0;
  if (missingSchematics.length > 0 && (preferSchematic || missingRecipes.length === 0)) {
    const schematic = missingSchematics[Math.floor(hash / 7) % missingSchematics.length];
    return { kind: 'schematic', postcard, schematic };
  }
  if (missingRecipes.length > 0) {
    const recipe = missingRecipes[Math.floor(hash / 11) % missingRecipes.length];
    return { kind: 'recipe', postcard, recipe };
  }
  // All recipes and schematics already known: friendly coastal fallback reward
  return { kind: 'fallback', postcard, item: 'Sea Urchin', qty: 1, gold: 120 };
}

