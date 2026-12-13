// Artisan progression, ranching lineage, valley legacy projects, deep-delve expeditions,
// and seasonal goal tracking for GLADE:
// Task 62: Curator's Choice weekly museum spotlight
// Task 63: Heirloom seed lineage
// Task 64: Seasonal Harvest Festival bulk contract
// Task 65: Weekly Cooking Contest League at Gideon's Inn
// Task 67: Multi-season Valley Legacy Projects
// Task 68: Deep-Delve Mine Expeditions (Floor 120+)
// Task 71: Seasonal goal tracker on the Calendar

// ---------------------------------------------------------------- Task 62: Curator's Choice Museum Spotlight
export interface CuratorsChoiceState {
  week: number;
  exhibitKey: string | null;
  awardedPieces: string[]; // "week:item" keys already rewarded
}

export const emptyCuratorsChoice = (): CuratorsChoiceState => ({
  week: -1,
  exhibitKey: null,
  awardedPieces: [],
});

export const CURATOR_BONUS_XP = 35;
export const CURATOR_BONUS_RANK_PTS = 20;

/** Deterministically pick an incomplete museum exhibit for the week, skipping completed ones. */
export function pickCuratorsChoice(
  week: number,
  exhibits: readonly { key: string; name: string; items: readonly string[] }[],
  donated: ReadonlySet<string>,
): { key: string; name: string; missing: string[] } | null {
  const incomplete = exhibits
    .map((ex) => ({ key: ex.key, name: ex.name, missing: ex.items.filter((i) => !donated.has(i)) }))
    .filter((ex) => ex.missing.length > 0);
  if (incomplete.length === 0) return null;
  return incomplete[Math.abs(week) % incomplete.length];
}

export function sanitizeCuratorsChoice(raw: unknown): CuratorsChoiceState {
  const base = emptyCuratorsChoice();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<CuratorsChoiceState>;
  if (Number.isInteger(r.week)) base.week = r.week as number;
  if (typeof r.exhibitKey === 'string' && r.exhibitKey) base.exhibitKey = r.exhibitKey;
  if (Array.isArray(r.awardedPieces)) {
    base.awardedPieces = r.awardedPieces.filter((x): x is string => typeof x === 'string').slice(-60);
  }
  return base;
}

// ---------------------------------------------------------------- Task 63: Heirloom Seed Lineage
export type HeirloomTrait = 'rain-grown' | 'composted' | 'companion' | 'valley-saved';

export interface HeirloomMeta {
  crop: string;
  season: string;
  year: number;
  trait: HeirloomTrait;
  generation: number;
}

export const HEIRLOOM_VALUE_MULT = 1.25;

export function heirloomLabel(meta: HeirloomMeta): string {
  const traitTag: Record<HeirloomTrait, string> = {
    'rain-grown': 'Rain-grown',
    composted: 'Compost-rich',
    companion: 'Companion-tended',
    'valley-saved': 'Valley-saved',
  };
  return `Heirloom ${meta.crop} (${meta.season} Y${meta.year}, ${traitTag[meta.trait]})`;
}

export function heirloomFlavorText(meta: HeirloomMeta): string {
  const gen = meta.generation > 1 ? ` · Gen ${meta.generation}` : '';
  return `Saved in ${meta.season} of Year ${meta.year} (${meta.trait}${gen}). Yields +25% value & crisp heirloom grade.`;
}

export function applyHeirloomValue(basePrice: number, meta: HeirloomMeta | null | undefined): number {
  if (!meta) return basePrice;
  const genBonus = Math.min(0.15, Math.max(0, meta.generation - 1) * 0.05);
  return Math.round(basePrice * (HEIRLOOM_VALUE_MULT + genBonus));
}

export function sanitizeHeirloomMap(raw: unknown): Record<string, HeirloomMeta> {
  const out: Record<string, HeirloomMeta> = {};
  if (!raw || typeof raw !== 'object') return out;
  const traits: ReadonlySet<string> = new Set(['rain-grown', 'composted', 'companion', 'valley-saved']);
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== 'object') continue;
    const m = v as Partial<HeirloomMeta>;
    if (typeof m.crop !== 'string' || !m.crop || typeof m.season !== 'string') continue;
    const year = Number.isInteger(m.year) && (m.year as number) >= 1 ? (m.year as number) : 1;
    const trait: HeirloomTrait = typeof m.trait === 'string' && traits.has(m.trait) ? (m.trait as HeirloomTrait) : 'valley-saved';
    const generation = Number.isInteger(m.generation) && (m.generation as number) >= 1 ? Math.min(20, m.generation as number) : 1;
    out[k] = { crop: m.crop, season: m.season, year, trait, generation };
  }
  return out;
}

// ---------------------------------------------------------------- Task 64: Seasonal Harvest Festival Bulk Contract
export interface BulkContractNeed {
  item: string;
  need: number;
  delivered: number;
}

export interface BulkContractState {
  id: string;
  season: number;
  year: number;
  title: string;
  sponsor: string;
  items: BulkContractNeed[];
  deadline: number; // absday (end of 7-day order window)
  rewardGold: number;
  rewardDecor: string;
  done: boolean;
}

export const BULK_CONTRACT_DECORS: readonly string[] = [
  'Harvest Wallpaper',
  'Copper Hearth Trim',
  'Sunlit Kitchen Shelf',
  'Winter Pine Trim',
];

const SEASONAL_BULK_SPECS: Record<
  number,
  { title: string; sponsor: string; items: readonly [string, number][]; gold: number; decor: string }
> = {
  0: {
    title: 'Spring Market Pantry Order',
    sponsor: 'Gideon',
    items: [
      ['Turnip', 8],
      ['Potato', 6],
      ['Egg', 6],
    ],
    gold: 680,
    decor: 'Sunlit Kitchen Shelf',
  },
  1: {
    title: 'Midsummer Inn Provision Order',
    sponsor: 'Gideon',
    items: [
      ['Tomato', 8],
      ['Corn', 6],
      ['Small Milk', 5],
    ],
    gold: 840,
    decor: 'Copper Hearth Trim',
  },
  2: {
    title: 'Harvest Festival Grand Crate',
    sponsor: 'Brackenford Guild',
    items: [
      ['Sweet Potato', 8],
      ['Carrot', 6],
      ['Apple', 4],
    ],
    gold: 960,
    decor: 'Harvest Wallpaper',
  },
  3: {
    title: 'Midwinter Hearth Supply Order',
    sponsor: 'Brackenford Guild',
    items: [
      ['Copper', 6],
      ['Silver', 4],
      ['Medium Fish', 5],
    ],
    gold: 820,
    decor: 'Winter Pine Trim',
  },
};

export function generateBulkContract(absday: number, season: number, year: number): BulkContractState {
  const spec = SEASONAL_BULK_SPECS[season] || SEASONAL_BULK_SPECS[0];
  return {
    id: `bulk:${year}:${season}:${Math.floor(absday / 7)}`,
    season,
    year,
    title: spec.title,
    sponsor: spec.sponsor,
    items: spec.items.map(([item, need]) => ({ item, need, delivered: 0 })),
    deadline: absday + 6,
    rewardGold: spec.gold,
    rewardDecor: spec.decor,
    done: false,
  };
}

export function advanceBulkContract(contract: BulkContractState | null, item: string, qty: number): boolean {
  if (!contract || contract.done || qty <= 0) return false;
  let changed = false;
  for (const row of contract.items) {
    if (row.item === item && row.delivered < row.need) {
      row.delivered = Math.min(row.need, row.delivered + qty);
      changed = true;
    }
  }
  if (changed && contract.items.every((r) => r.delivered >= r.need)) {
    contract.done = true;
  }
  return changed;
}

export function sanitizeBulkContract(raw: unknown, today: number): BulkContractState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<BulkContractState>;
  if (typeof r.id !== 'string' || typeof r.title !== 'string' || !Array.isArray(r.items)) return null;
  if (!Number.isInteger(r.deadline) || (r.deadline as number) < today) return null;
  const items: BulkContractNeed[] = r.items
    .filter((x): x is BulkContractNeed => Boolean(x && typeof x.item === 'string' && Number.isInteger(x.need) && x.need > 0))
    .map((x) => ({
      item: x.item,
      need: x.need,
      delivered: Number.isInteger(x.delivered) ? Math.max(0, Math.min(x.need, x.delivered)) : 0,
    }));
  if (!items.length) return null;
  return {
    id: r.id,
    season: Number.isInteger(r.season) ? (r.season as number) : 0,
    year: Number.isInteger(r.year) ? (r.year as number) : 1,
    title: r.title.slice(0, 60),
    sponsor: typeof r.sponsor === 'string' ? r.sponsor : 'Gideon',
    items,
    deadline: r.deadline as number,
    rewardGold: Number.isInteger(r.rewardGold) && (r.rewardGold as number) > 0 ? (r.rewardGold as number) : 650,
    rewardDecor: typeof r.rewardDecor === 'string' && r.rewardDecor ? r.rewardDecor : 'Harvest Wallpaper',
    done: r.done === true || items.every((i) => i.delivered >= i.need),
  };
}

// ---------------------------------------------------------------- Task 65: Weekly Cooking Contest League at Gideon's Inn
export type TastingThemeId = 'soup' | 'sweets' | 'harvest' | 'seafood';

export interface CookingTheme {
  id: TastingThemeId;
  label: string;
  keywords: readonly string[];
  trophyRecipe: string;
}

export const COOKING_THEMES: readonly CookingTheme[] = [
  { id: 'soup', label: 'Warm Hearth Soups & Stews', keywords: ['soup', 'stew', 'chowder', 'broth', 'curry', 'ramen'], trophyRecipe: "Gideon's Reserve Chowder" },
  { id: 'sweets', label: 'Bakery & Sweet Treats', keywords: ['cake', 'pie', 'tart', 'pudding', 'cookie', 'jam', 'honey', 'tea', 'sweet'], trophyRecipe: 'Golden Honey Tart' },
  { id: 'harvest', label: 'Garden & Harvest Plates', keywords: ['salad', 'slaw', 'mash', 'relish', 'baked', 'roast', 'gratin', 'stir', 'pickle'], trophyRecipe: 'Golden Valley Feast' },
  { id: 'seafood', label: 'River & Tide-Pool Specialties', keywords: ['fish', 'sashimi', 'sushi', 'grilled', 'eel', 'crab', 'chowder'], trophyRecipe: 'Tidewater Bisque' },
];

export interface CookingLeagueEntry {
  cook: string;
  points: number;
}

export interface CookingLeagueState {
  season: number;
  year: number;
  lastEnteredWeek: number;
  standings: CookingLeagueEntry[];
  wonTrophies: string[];
}

export function emptyCookingLeague(season = 0, year = 1): CookingLeagueState {
  return {
    season,
    year,
    lastEnteredWeek: -1,
    standings: [
      { cook: 'Player', points: 0 },
      { cook: 'Tess', points: 14 },
      { cook: 'Rosalind', points: 12 },
      { cook: 'Gideon', points: 10 },
    ],
    wonTrophies: [],
  };
}

export function weeklyCookingTheme(week: number): CookingTheme {
  return COOKING_THEMES[Math.abs(week) % COOKING_THEMES.length];
}

/** Pure deterministic dish scorer (0..100) based on recipe rarity, freshness, price, and weekly theme match. */
export function scoreCookingEntry(
  dishName: string,
  dishPrice: number,
  ingredientCount: number,
  freshBonus: boolean,
  theme: CookingTheme,
): { score: number; matchedTheme: boolean; comment: string } {
  const low = dishName.toLowerCase();
  const matchedTheme = theme.keywords.some((kw) => low.includes(kw));
  const rarityPts = Math.min(30, Math.max(8, ingredientCount * 7));
  const valuePts = Math.min(32, Math.floor(Math.max(40, dishPrice) / 14));
  const freshPts = freshBonus ? 14 : 6;
  const themePts = matchedTheme ? 24 : 8;
  const score = Math.max(20, Math.min(100, rarityPts + valuePts + freshPts + themePts));
  const comment =
    score >= 85
      ? 'Spellbinding aroma and warmth — the candlelit inn erupted in cheers!'
      : score >= 68
        ? 'Hearty, hearth-warmed, and well-suited to the midnight tasting table.'
        : 'Honest cauldron fare — matching the weekly theme will weave an even brighter charm.';
  return { score, matchedTheme, comment };
}

export function recordCookingRound(
  state: CookingLeagueState,
  week: number,
  playerScore: number,
): { placement: number; pointsEarned: number; unlockedTrophy: string | null } {
  const theme = weeklyCookingTheme(week);
  const rivals = [
    { cook: 'Tess', score: 66 + ((week * 7) % 18) },
    { cook: 'Rosalind', score: 60 + ((week * 11) % 20) },
    { cook: 'Gideon', score: 64 + ((week * 5) % 16) },
  ];
  const board = [{ cook: 'Player', score: playerScore }, ...rivals].sort((a, b) => b.score - a.score);
  const placement = board.findIndex((b) => b.cook === 'Player') + 1;
  const ptsByPlace = [12, 8, 5, 3];
  board.forEach((b, idx) => {
    const row = state.standings.find((s) => s.cook === b.cook);
    if (row) row.points += ptsByPlace[idx] ?? 2;
  });
  state.standings.sort((a, b) => b.points - a.points);
  state.lastEnteredWeek = week;
  let unlockedTrophy: string | null = null;
  if (placement === 1 && !state.wonTrophies.includes(theme.trophyRecipe)) {
    state.wonTrophies.push(theme.trophyRecipe);
    unlockedTrophy = theme.trophyRecipe;
  }
  return { placement, pointsEarned: ptsByPlace[placement - 1] ?? 3, unlockedTrophy };
}

export function resetCookingLeagueForSeason(state: CookingLeagueState, season: number, year: number): CookingLeagueState {
  if (state.season === season && state.year === year) return state;
  return {
    season,
    year,
    lastEnteredWeek: -1,
    standings: [
      { cook: 'Player', points: 0 },
      { cook: 'Tess', points: 10 },
      { cook: 'Rosalind', points: 8 },
      { cook: 'Gideon', points: 8 },
    ],
    wonTrophies: [...state.wonTrophies],
  };
}

export function sanitizeCookingLeague(raw: unknown, season: number, year: number): CookingLeagueState {
  const base = emptyCookingLeague(season, year);
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<CookingLeagueState>;
  if (Number.isInteger(r.season)) base.season = r.season as number;
  if (Number.isInteger(r.year)) base.year = r.year as number;
  if (Number.isInteger(r.lastEnteredWeek)) base.lastEnteredWeek = r.lastEnteredWeek as number;
  if (Array.isArray(r.standings) && r.standings.length >= 2) {
    base.standings = r.standings
      .filter((x): x is CookingLeagueEntry => Boolean(x && typeof x.cook === 'string' && Number.isFinite(x.points)))
      .slice(0, 6)
      .map((x) => ({ cook: x.cook, points: Math.max(0, Math.round(x.points)) }));
  }
  if (Array.isArray(r.wonTrophies)) {
    base.wonTrophies = Array.from(new Set(r.wonTrophies.filter((x): x is string => typeof x === 'string'))).slice(0, 12);
  }
  return base;
}

// ---------------------------------------------------------------- Task 67: Multi-Season Valley Legacy Projects
export type LegacyProjectId = 'orchard_gazebo' | 'riverside_boathouse' | 'ridge_observatory';

export interface LegacyPhaseSpec {
  label: string;
  gold: number;
  lumber: number;
  stone: number;
}

export interface LegacyProjectDef {
  id: LegacyProjectId;
  name: string;
  map: 'woods' | 'river' | 'ridge';
  anchor: readonly [number, number];
  phases: readonly [LegacyPhaseSpec, LegacyPhaseSpec, LegacyPhaseSpec];
  villagerRoutine: string;
  villagerQuote: string;
}

export const LEGACY_PROJECTS: readonly LegacyProjectDef[] = [
  {
    id: 'orchard_gazebo',
    name: 'Orchard Gazebo',
    map: 'woods',
    anchor: [30, 8],
    phases: [
      { label: 'Cedar Stone Footings', gold: 500, lumber: 10, stone: 10 },
      { label: 'Timber Pillars & Lattice', gold: 900, lumber: 18, stone: 8 },
      { label: 'Copper Roof & Tea Bench', gold: 1400, lumber: 20, stone: 12 },
    ],
    villagerRoutine: 'Hollis and Rosalind share spiced tea beneath the lantern-hung Orchard Gazebo on mist-soft afternoons.',
    villagerQuote: 'The Orchard Gazebo smells of damp cedar and hearth-spice — sweetest shelter in Cedar Hollow!',
  },
  {
    id: 'riverside_boathouse',
    name: 'Riverside Boathouse',
    map: 'river',
    anchor: [24, 10],
    phases: [
      { label: 'Piling & Dock Timbers', gold: 600, lumber: 14, stone: 10 },
      { label: 'Boat Slip & Tackle Rack', gold: 1000, lumber: 18, stone: 10 },
      { label: 'Lantern Gable & Skiff', gold: 1500, lumber: 22, stone: 14 },
    ],
    villagerRoutine: 'Nico mends nets and trades ghost-ferryman lore beneath the Riverside Boathouse lantern.',
    villagerQuote: 'With the Riverside Boathouse lit at dusk, Willow Bend feels like a storied river hollow again.',
  },
  {
    id: 'ridge_observatory',
    name: 'Ridge Observatory',
    map: 'ridge',
    anchor: [28, 5],
    phases: [
      { label: 'Stone Terrace Ring', gold: 750, lumber: 8, stone: 18 },
      { label: 'Timber Drum & Shutters', gold: 1200, lumber: 20, stone: 14 },
      { label: 'Brass Dome & Star Glass', gold: 1800, lumber: 16, stone: 20 },
    ],
    villagerRoutine: 'Silas and Odessa chart Harvest Moons and wandering comets from the Ridge Observatory at twilight.',
    villagerQuote: 'Every moon-phase and falling star shines clear through the Observatory dome — thank you for raising it!',
  },
];

export type LegacyProjectsState = Record<LegacyProjectId, number>; // 0..3 completed phases

export const emptyLegacyProjects = (): LegacyProjectsState => ({
  orchard_gazebo: 0,
  riverside_boathouse: 0,
  ridge_observatory: 0,
});

export function sanitizeLegacyProjects(raw: unknown): LegacyProjectsState {
  const base = emptyLegacyProjects();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<Record<LegacyProjectId, unknown>>;
  for (const p of LEGACY_PROJECTS) {
    const v = r[p.id];
    if (Number.isInteger(v)) base[p.id] = Math.max(0, Math.min(3, v as number));
  }
  return base;
}

// ---------------------------------------------------------------- Task 68: Deep-Delve Mine Expeditions (Floor 120+)
export type DelvePartner = 'Rowan' | 'Hilde';

export interface DeepDelveState {
  lastSeasonKey: string; // "year:season" cooldown
  completedCount: number;
  deepestFloor: number;
}

export const DEEP_DELVE_MINERAL = 'Starheart Crystal';

export const emptyDeepDelveState = (): DeepDelveState => ({
  lastSeasonKey: '',
  completedCount: 0,
  deepestFloor: 0,
});

export function canStartDeepDelve(state: DeepDelveState, year: number, season: number): boolean {
  return state.lastSeasonKey !== `${year}:${season}`;
}

export interface DeepDelveOutcome {
  partner: DelvePartner;
  reachedFloor: number;
  hazardCleared: boolean;
  bossVeinCleared: boolean;
  loot: [string, number][];
  staminaSpent: number;
  fainted: boolean;
  summary: string;
}

/** Deterministic deep-delve expedition simulator for Floor 120+ with hazard room & boss vein chamber. */
export function resolveDeepDelve(opts: {
  partner: DelvePartner;
  provisions: number; // food/tonic items stocked (0..3)
  luck: number;
  stamina: number;
  noFaint: boolean;
  seed: number;
}): DeepDelveOutcome {
  const partnerBonus = opts.partner === 'Rowan' ? 10 : 6;
  const provBonus = Math.min(3, Math.max(0, opts.provisions)) * 12;
  const baseCost = Math.max(12, 48 - provBonus - partnerBonus);
  const staminaSpent = opts.noFaint ? Math.min(Math.max(0, opts.stamina - 5), Math.round(baseCost * 0.6)) : baseCost;
  const fainted = !opts.noFaint && opts.stamina - staminaSpent <= 0;
  const hazardCleared = !fainted && opts.provisions >= 1;
  const bossVeinCleared = !fainted && (opts.provisions >= 2 || opts.luck >= 0 || opts.partner === 'Rowan');
  const reachedFloor = fainted ? 120 : bossVeinCleared ? 130 + (Math.abs(opts.seed) % 15) : 124;
  const loot: [string, number][] = [];
  if (!fainted) {
    loot.push(['Starsteel', 2 + (opts.partner === 'Rowan' ? 1 : 0)]);
    if (hazardCleared) loot.push(['Magma Geode', 1]);
    if (bossVeinCleared) loot.push([DEEP_DELVE_MINERAL, 1]);
  }
  const summary = fainted
    ? `Ghostly steam vents on Floor 120 forced ${opts.partner} to haul you back to the lantern-cage.`
    : bossVeinCleared
      ? `Delved to Floor ${reachedFloor} with ${opts.partner}, braved the ember-shadow chamber, and cracked the sanctum vein for ${DEEP_DELVE_MINERAL}!`
      : `Delved to Floor ${reachedFloor} with ${opts.partner} through whispering shafts and hauled back deep Starsteel ore.`;
  return {
    partner: opts.partner,
    reachedFloor,
    hazardCleared,
    bossVeinCleared,
    loot,
    staminaSpent,
    fainted,
    summary,
  };
}

export function sanitizeDeepDelveState(raw: unknown): DeepDelveState {
  const base = emptyDeepDelveState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<DeepDelveState>;
  if (typeof r.lastSeasonKey === 'string') base.lastSeasonKey = r.lastSeasonKey.slice(0, 16);
  if (Number.isInteger(r.completedCount) && (r.completedCount as number) >= 0) base.completedCount = r.completedCount as number;
  if (Number.isInteger(r.deepestFloor) && (r.deepestFloor as number) >= 0) base.deepestFloor = r.deepestFloor as number;
  return base;
}

// ---------------------------------------------------------------- Task 71: Seasonal Goal Tracker on Calendar
export type SeasonalGoalKind = 'ship_gold' | 'catch_fish' | 'hearts' | 'mine_floor' | 'crops_picked' | 'museum_items';

export interface SeasonalGoal {
  id: string;
  kind: SeasonalGoalKind;
  label: string;
  target: number;
  baseline: number;
  season: number;
  year: number;
}

export const SEASONAL_GOAL_PRESETS: readonly { kind: SeasonalGoalKind; label: string; delta: number }[] = [
  { kind: 'ship_gold', label: 'Ship 2,500G of farm goods', delta: 2500 },
  { kind: 'crops_picked', label: 'Harvest 25 crops this season', delta: 25 },
  { kind: 'catch_fish', label: 'Catch 10 fish this season', delta: 10 },
  { kind: 'hearts', label: 'Reach 5+ hearts with 3 neighbors', delta: 3 },
  { kind: 'mine_floor', label: 'Reach Mine Floor 25+', delta: 25 },
  { kind: 'museum_items', label: 'Donate 3 new museum pieces', delta: 3 },
];

export const MAX_SEASONAL_GOALS = 3;

export interface SeasonalGoalMetrics {
  shippedGold: number;
  fishCaught: number;
  closeFriends: number; // villagers with aff >= 50
  bestMineFloor: number;
  cropsPicked: number;
  museumCount: number;
}

export function currentMetricForGoal(kind: SeasonalGoalKind, m: SeasonalGoalMetrics): number {
  switch (kind) {
    case 'ship_gold':
      return m.shippedGold;
    case 'catch_fish':
      return m.fishCaught;
    case 'hearts':
      return m.closeFriends;
    case 'mine_floor':
      return m.bestMineFloor;
    case 'crops_picked':
      return m.cropsPicked;
    case 'museum_items':
      return m.museumCount;
  }
}

export function evaluateSeasonalGoal(goal: SeasonalGoal, m: SeasonalGoalMetrics): { current: number; target: number; pct: number; done: boolean } {
  const raw = currentMetricForGoal(goal.kind, m);
  // Absolute metrics ('hearts', 'mine_floor') track absolute target; cumulative ones track delta from baseline
  const isAbsolute = goal.kind === 'hearts' || goal.kind === 'mine_floor';
  const current = isAbsolute ? raw : Math.max(0, raw - goal.baseline);
  const target = Math.max(1, goal.target);
  const pct = Math.min(1, current / target);
  return { current, target, pct, done: current >= target };
}

export function renderGoalBar(pct: number, width = 10): string {
  const filled = Math.max(0, Math.min(width, Math.round(pct * width)));
  return '[' + '#'.repeat(filled) + '.'.repeat(width - filled) + ']';
}

export function sanitizeSeasonalGoals(raw: unknown): SeasonalGoal[] {
  if (!Array.isArray(raw)) return [];
  const validKinds = new Set<string>(SEASONAL_GOAL_PRESETS.map((p) => p.kind));
  return raw
    .filter(
      (g): g is SeasonalGoal =>
        Boolean(
          g &&
            typeof g === 'object' &&
            typeof g.id === 'string' &&
            typeof g.kind === 'string' &&
            validKinds.has(g.kind) &&
            typeof g.label === 'string' &&
            Number.isFinite(g.target) &&
            g.target > 0,
        ),
    )
    .slice(0, MAX_SEASONAL_GOALS)
    .map((g) => ({
      id: g.id,
      kind: g.kind,
      label: g.label.slice(0, 48),
      target: Math.max(1, Math.round(g.target)),
      baseline: Number.isFinite(g.baseline) ? Math.max(0, Math.round(g.baseline)) : 0,
      season: Number.isInteger(g.season) ? g.season : 0,
      year: Number.isInteger(g.year) ? g.year : 1,
    }));
}
