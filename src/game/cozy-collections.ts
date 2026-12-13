// Cozy life-sim collections & daily discoveries for GLADE:
// Task 74: Bug catching & seasonal insect net
// Task 75: Daily buried fossils & museum appraisal
// Task 77: Sunday Root Market (Golden Turnips & Mon–Sat price curves)
// Task 78: Buried wind-chime shards & musical curios

// ---------------------------------------------------------------- Task 74: Bug Catching & Seasonal Insects
export interface InsectDef {
  name: string;
  seasons: readonly number[]; // 0..3
  hours: readonly [number, number]; // inclusive start..exclusive end
  weather: 'any' | 'clear' | 'rain';
  perch: 'flower' | 'tree' | 'lamp' | 'water';
  glyph: string;
  col: string;
  price: number;
  desc: string;
}

export const INSECTS: readonly InsectDef[] = [
  // Spring
  { name: 'Monarch Butterfly', seasons: [0], hours: [7, 18], weather: 'clear', perch: 'flower', glyph: '❖', col: '09', price: 85, desc: 'Bright orange wings drifting above spring blossoms.' },
  { name: 'Meadow Ladybug', seasons: [0, 1], hours: [8, 17], weather: 'any', perch: 'flower', glyph: '¤', col: '08', price: 65, desc: 'Polka-dotted garden helper resting on tender stems.' },
  { name: 'Pond Damselfly', seasons: [0, 1], hours: [9, 19], weather: 'clear', perch: 'water', glyph: '‡', col: '0C', price: 95, desc: 'Iridescent blue wings skimming calm water reeds.' },
  // Summer
  { name: 'Amber Cicada', seasons: [1], hours: [8, 17], weather: 'clear', perch: 'tree', glyph: '♦', col: '0A', price: 110, desc: 'Sings in warm sunlit bursts from cedar trunks.' },
  { name: 'Dusk Firefly', seasons: [1], hours: [18, 24], weather: 'clear', perch: 'lamp', glyph: '✦', col: '0A', price: 130, desc: 'Pulses with soft gold light near evening lanterns.' },
  { name: 'Emerald Beetle', seasons: [1], hours: [10, 22], weather: 'any', perch: 'tree', glyph: '♣', col: '0B', price: 145, desc: 'Polished jewel-green beetle clinging to orchard bark.' },
  // Fall
  { name: 'Hearth Cricket', seasons: [2], hours: [16, 24], weather: 'any', perch: 'flower', glyph: '♪', col: '09', price: 90, desc: 'Steady autumn chirper hiding among drying meadow grass.' },
  { name: 'Maple Moth', seasons: [2], hours: [17, 24], weather: 'clear', perch: 'lamp', glyph: '❖', col: '08', price: 125, desc: 'Velvet rust-red wings drawn to warm porch lamps.' },
  { name: 'Acorn Weevil', seasons: [2], hours: [7, 19], weather: 'any', perch: 'tree', glyph: '¤', col: '0F', price: 105, desc: 'Tiny snouted beetle tumbling from autumn oak branches.' },
  // Winter
  { name: 'Snow Beetle', seasons: [3], hours: [8, 18], weather: 'any', perch: 'tree', glyph: '✦', col: '0C', price: 135, desc: 'Frost-dusted beetle active even on crisp snow days.' },
  { name: 'Frost Moth', seasons: [3], hours: [17, 24], weather: 'clear', perch: 'lamp', glyph: '❖', col: '0D', price: 155, desc: 'Silvery winter moth fluttering near bright town lanterns.' },
  { name: 'Pine Mantis', seasons: [3], hours: [9, 17], weather: 'clear', perch: 'tree', glyph: '‡', col: '0B', price: 165, desc: 'Evergreen hunter perched quietly among pine needles.' },
];

export const INSECT_BY_NAME: Record<string, InsectDef> = Object.fromEntries(INSECTS.map((i) => [i.name, i]));

export interface SpawnedInsect {
  species: string;
  x: number;
  y: number;
  spooked: boolean;
}

/** Return eligible insects for a given season, hour, and weather. */
export function eligibleInsects(season: number, hour: number, weather: string): InsectDef[] {
  const isClear = weather === 'Sunny' || weather === 'Cloudy';
  const isRain = weather === 'Rainy' || weather === 'Rain' || weather === 'Snowy' || weather === 'Snow';
  return INSECTS.filter((bug) => {
    if (!bug.seasons.includes(season)) return false;
    if (hour < bug.hours[0] || hour >= bug.hours[1]) return false;
    if (bug.weather === 'clear' && !isClear) return false;
    if (bug.weather === 'rain' && !isRain) return false;
    return true;
  });
}

/** Deterministic insect spawns for a map (farm, woods, town, river). */
export function rollMapInsects(
  mapName: string,
  season: number,
  hour: number,
  weather: string,
  absday: number,
): SpawnedInsect[] {
  const pool = eligibleInsects(season, hour, weather);
  if (pool.length === 0) return [];
  const slotsByMap: Record<string, readonly [number, number][]> = {
    farm: [
      [15, 11],
      [25, 13],
      [37, 10],
    ],
    woods: [
      [16, 7],
      [28, 9],
      [39, 8],
    ],
    town: [
      [20, 14],
      [35, 15],
    ],
    river: [
      [19, 11],
      [28, 12],
    ],
  };
  const slots = slotsByMap[mapName];
  if (!slots) return [];
  const count = Math.min(slots.length, 2);
  const out: SpawnedInsect[] = [];
  for (let i = 0; i < count; i++) {
    const slot = slots[(absday + i) % slots.length];
    const bug = pool[(absday * 3 + Math.floor(hour / 2) + i) % pool.length];
    out.push({ species: bug.name, x: slot[0], y: slot[1], spooked: false });
  }
  return out;
}

/** Flutter cadence in ms — reducedMotion slows insect flutter gently for readability. */
export function insectFlutterMs(reducedMotion: boolean): number {
  return reducedMotion ? 1600 : 450;
}

/** Pure catch evaluation: slow approach (distance <= 1, not sprinting/riding) catches cleanly. */
export function evaluateBugCatch(opts: {
  distance: number;
  riding: boolean;
  spooked: boolean;
  hasBugNet: boolean;
}): { caught: boolean; reason: string } {
  if (!opts.hasBugNet) return { caught: false, reason: 'Equip the Bug Net first!' };
  if (opts.riding) return { caught: false, reason: 'Dismount your horse so you do not startle it!' };
  if (opts.spooked) return { caught: false, reason: 'It darted away before the net landed.' };
  if (opts.distance > 1) return { caught: false, reason: 'Step right beside it before swinging the Bug Net.' };
  return { caught: true, reason: 'Clean catch!' };
}

// ---------------------------------------------------------------- Task 75: Daily Buried Fossils & Museum Appraisal
export const UNIDENTIFIED_FOSSIL = 'Unidentified Fossil';

export interface FossilDef {
  name: string;
  price: number;
  desc: string;
}

export const FOSSIL_SPECIES: readonly FossilDef[] = [
  { name: 'Trilobite', price: 210, desc: 'Segmented sea-floor arthropod preserved in Brackenford shale.' },
  { name: 'Ammonite', price: 230, desc: 'Tightly coiled spiral shell from an ancient inland sea.' },
  { name: 'Fern Imprint', price: 185, desc: 'Delicate carbon-etched frond pressed into river slate.' },
  { name: 'Amber Beetle', price: 260, desc: 'Prehistoric beetle suspended inside clear golden tree resin.' },
  { name: 'Ancient Fang', price: 245, desc: 'Curved ridge-stone tooth polished smooth by meltwater.' },
  { name: 'River Nautilus', price: 225, desc: 'Chambered shell fossilized along Willow Bend limestone.' },
  { name: 'Wing Bone', price: 255, desc: 'Hollow soaring-bird bone from the Skyline Ridge cliffs.' },
  { name: 'Stone Egg', price: 290, desc: 'Mineralized clutch egg — prized centerpiece of the Valley Fossils wing.' },
];

export interface FossilSpot {
  map: 'farm' | 'woods' | 'river' | 'ridge';
  x: number;
  y: number;
  key: string; // "map:x,y"
}

const FOSSIL_CANDIDATES: readonly { map: 'farm' | 'woods' | 'river' | 'ridge'; x: number; y: number }[] = [
  { map: 'farm', x: 18, y: 16 },
  { map: 'farm', x: 34, y: 18 },
  { map: 'woods', x: 20, y: 9 },
  { map: 'woods', x: 33, y: 11 },
  { map: 'river', x: 18, y: 12 },
  { map: 'river', x: 27, y: 13 },
  { map: 'ridge', x: 24, y: 7 },
  { map: 'ridge', x: 32, y: 8 },
];

/** Deterministic 2–3 daily buried fossil star-marks across valley trails & clearings. */
export function dailyFossilSpots(absday: number): FossilSpot[] {
  const count = 2 + (absday % 2); // 2 or 3 daily spots
  const start = Math.abs(absday * 3 + 1) % FOSSIL_CANDIDATES.length;
  const out: FossilSpot[] = [];
  for (let i = 0; i < count; i++) {
    const c = FOSSIL_CANDIDATES[(start + i * 3) % FOSSIL_CANDIDATES.length];
    out.push({ ...c, key: `${c.map}:${c.x},${c.y}` });
  }
  return out;
}

/** Deterministic curator appraisal: strongly favors un-donated fossils on first passes while allowing duplicates. */
export function appraiseFossil(
  seed: number,
  donated: ReadonlySet<string>,
): { species: FossilDef; isDuplicate: boolean } {
  const missing = FOSSIL_SPECIES.filter((f) => !donated.has(f.name));
  // 70% chance to uncover a missing fossil when any remain; otherwise pick from full pool (allows duplicates)
  const roll = Math.abs(seed * 17 + 5) % 10;
  const species =
    missing.length > 0 && roll < 7
      ? missing[Math.abs(seed) % missing.length]
      : FOSSIL_SPECIES[Math.abs(seed * 7 + 3) % FOSSIL_SPECIES.length];
  return { species, isDuplicate: donated.has(species.name) };
}

export interface FossilDayState {
  day: number;
  dug: string[]; // "map:x,y" keys already dug today
  appraisedCount: number;
}

export const emptyFossilState = (): FossilDayState => ({ day: -1, dug: [], appraisedCount: 0 });

export function sanitizeFossilState(raw: unknown, today: number): FossilDayState {
  const base = emptyFossilState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<FossilDayState>;
  if (Number.isInteger(r.appraisedCount) && (r.appraisedCount as number) >= 0) {
    base.appraisedCount = r.appraisedCount as number;
  }
  if (r.day === today) {
    base.day = today;
    if (Array.isArray(r.dug)) {
      base.dug = r.dug.filter((x): x is string => typeof x === 'string').slice(0, 12);
    }
  } else {
    base.day = today;
  }
  return base;
}

// ---------------------------------------------------------------- Task 77: Sunday Root Market (Golden Turnip Bundles)
export type TurnipPattern = 'steady' | 'small_spike' | 'large_spike' | 'decreasing';

export const GOLDEN_TURNIP_ITEM = 'Golden Turnip Bundle';
export const SPOILED_TURNIP_ITEM = 'Spoiled Turnips';

export interface TurnipMarketState {
  week: number;
  pattern: TurnipPattern;
  buyPrice: number; // Sunday morning price per bundle (90..110)
  quotes: number[]; // 12 Mon..Sat AM/PM buyback quotes (index 0=Mon AM .. 11=Sat PM)
  boughtWeek: number; // week when player's current bundles were purchased (-1 if none)
  qty: number; // bundles currently tracked for spoil check
}

export const emptyTurnipMarket = (): TurnipMarketState => ({
  week: -1,
  pattern: 'steady',
  buyPrice: 100,
  quotes: [],
  boughtWeek: -1,
  qty: 0,
});

/** Deterministic weekly Mon–Sat AM/PM price-curve generator across all 4 classic root-market patterns. */
export function generateTurnipWeek(week: number, forcedPattern?: TurnipPattern): TurnipMarketState {
  const h = (n: number) => Math.abs(Math.imul(week * 1103515245 + n * 12345 + 97, 2654435761)) >>> 0;
  const patterns: readonly TurnipPattern[] = ['steady', 'small_spike', 'large_spike', 'decreasing'];
  const pattern = forcedPattern ?? patterns[h(1) % patterns.length];
  const buyPrice = 90 + (h(2) % 21); // 90..110G
  const quotes: number[] = [];

  if (pattern === 'steady') {
    for (let i = 0; i < 12; i++) {
      const mult = 0.85 + ((h(10 + i) % 45) / 100); // 0.85..1.29x
      quotes.push(Math.round(buyPrice * mult));
    }
  } else if (pattern === 'decreasing') {
    let mult = 0.9;
    for (let i = 0; i < 12; i++) {
      quotes.push(Math.max(35, Math.round(buyPrice * mult)));
      mult -= 0.04 + ((h(20 + i) % 3) * 0.01);
    }
  } else if (pattern === 'small_spike') {
    const peak = 4 + (h(3) % 6); // Wed AM .. Fri PM
    for (let i = 0; i < 12; i++) {
      let mult = 0.86 - i * 0.02;
      if (i === peak - 1) mult = 1.15;
      else if (i === peak) mult = 1.65 + ((h(30 + i) % 30) / 100); // 1.65..1.94x
      else if (i === peak + 1) mult = 1.35;
      quotes.push(Math.max(40, Math.round(buyPrice * mult)));
    }
  } else {
    // large_spike
    const peak = 3 + (h(4) % 6); // Tue PM .. Fri AM
    for (let i = 0; i < 12; i++) {
      let mult = 0.84 - i * 0.03;
      if (i === peak - 1) mult = 1.3;
      else if (i === peak) mult = 2.4 + ((h(40 + i) % 120) / 100); // 2.40..3.59x
      else if (i === peak + 1) mult = 1.55;
      quotes.push(Math.max(35, Math.round(buyPrice * mult)));
    }
  }

  return { week, pattern, buyPrice, quotes, boughtWeek: -1, qty: 0 };
}

/** Return the active buyback quote for weekday (0=Mon..5=Sat) and minutes (AM < 12:00, PM >= 12:00). Null on Sunday. */
export function currentTurnipQuote(market: TurnipMarketState, weekday: number, minutes: number): number | null {
  if (weekday === 6 || market.quotes.length < 12) return null; // Sunday is buying day only
  const slot = Math.max(0, Math.min(11, weekday * 2 + (minutes >= 12 * 60 ? 1 : 0)));
  return market.quotes[slot] ?? null;
}

/** Check if purchased Golden Turnip bundles spoil on Sunday dawn (week > boughtWeek). */
export function shouldTurnipsSpoil(boughtWeek: number, currentWeek: number, weekday: number): boolean {
  return boughtWeek >= 0 && weekday === 6 && currentWeek > boughtWeek;
}

export function sanitizeTurnipMarket(raw: unknown, currentWeek: number): TurnipMarketState {
  if (!raw || typeof raw !== 'object') return generateTurnipWeek(currentWeek);
  const r = raw as Partial<TurnipMarketState>;
  const validPatterns = new Set<string>(['steady', 'small_spike', 'large_spike', 'decreasing']);
  const base =
    r.week === currentWeek && Array.isArray(r.quotes) && r.quotes.length === 12
      ? {
          week: currentWeek,
          pattern: (typeof r.pattern === 'string' && validPatterns.has(r.pattern) ? r.pattern : 'steady') as TurnipPattern,
          buyPrice: Number.isInteger(r.buyPrice) && (r.buyPrice as number) >= 50 ? (r.buyPrice as number) : 100,
          quotes: r.quotes.map((q) => (Number.isFinite(q) ? Math.max(25, Math.round(q)) : 90)),
          boughtWeek: Number.isInteger(r.boughtWeek) ? (r.boughtWeek as number) : -1,
          qty: Number.isInteger(r.qty) && (r.qty as number) >= 0 ? (r.qty as number) : 0,
        }
      : {
          ...generateTurnipWeek(currentWeek),
          boughtWeek: Number.isInteger(r.boughtWeek) ? (r.boughtWeek as number) : -1,
          qty: Number.isInteger(r.qty) && (r.qty as number) >= 0 ? (r.qty as number) : 0,
        };
  return base;
}

// ---------------------------------------------------------------- Task 78: Buried Wind-Chime Shards & Musical Curios
export const CHIME_SHARDS = ['Clay Chime Shard', 'Copper Chime Shard'] as const;
export type ChimeShardItem = (typeof CHIME_SHARDS)[number];

export const WIND_CHIME_PIECES = ['Clay Wind-Chime', 'Copper Wind-Chime', 'Sea-Glass Wind-Chime'] as const;
export type WindChimePiece = (typeof WIND_CHIME_PIECES)[number];

export interface BuriedChimeSprout {
  shard: ChimeShardItem;
  plantedDay: number;
  watered: boolean;
}

export function windChimeForShard(shard: ChimeShardItem, seaGlass = false): WindChimePiece {
  if (seaGlass) return 'Sea-Glass Wind-Chime';
  return shard === 'Copper Chime Shard' ? 'Copper Wind-Chime' : 'Clay Wind-Chime';
}

export function rollChimeShardAfterRain(absday: number, wasRainy: boolean): ChimeShardItem | null {
  if (!wasRainy) return null;
  return CHIME_SHARDS[Math.abs(absday) % CHIME_SHARDS.length];
}

export function sanitizeChimeSprouts(raw: unknown): Record<string, BuriedChimeSprout> {
  const out: Record<string, BuriedChimeSprout> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^\d+,\d+$/.test(k) || !v || typeof v !== 'object') continue;
    const s = v as Partial<BuriedChimeSprout>;
    if (s.shard !== 'Clay Chime Shard' && s.shard !== 'Copper Chime Shard') continue;
    if (!Number.isInteger(s.plantedDay) || (s.plantedDay as number) < 0) continue;
    out[k] = {
      shard: s.shard,
      plantedDay: s.plantedDay as number,
      watered: s.watered === true,
    };
  }
  return out;
}
