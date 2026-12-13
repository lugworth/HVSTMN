// Community rituals, neighbor letters, portraits, town ordinances, mystery islets,
// coziness reviews, guest cottages, and HUD/soil-overlay pure helpers for GLADE:
// Task 69: "Today at a Glance" compact HUD strip summary builder
// Task 70: Soil moisture & fertility overlay classifier (colourblind-safe Isotope glyphs)
// Task 79: Valley Postbox & neighbor letters
// Task 80: Framed villager portraits & heartfelt keepsakes
// Task 81: Lost-and-found neighbor items
// Task 82: Brackenford Town Ordinances
// Task 83: Old Ferryman's Mystery Islet crossings
// Task 84: Sunday Farmhouse Coziness Review
// Task 85: Lantern-lit dusk trails & Guest Cottages

import { isCompact } from './compact';

// ---------------------------------------------------------------- Task 69: "Today at a Glance" Compact HUD Strip
export interface GlanceInput {
  weather: string;
  festivalName?: string | null;
  marketOpen?: boolean;
  troupeTonight?: boolean;
  turnipNote?: string | null;
  contractNote?: string | null;
  petClue?: string | null;
  skyNote?: string | null; // Aurora or Meteor Shower
  weatherEventNote?: string | null;
}

export interface GlanceStrip {
  text: string;
  target: 'today' | 'almanac';
  accent: string; // Base16 Isotope code
}

const WEATHER_ICON: Record<string, string> = {
  Sunny: '☀',
  Cloudy: '☁',
  Rain: '☂',
  Rainy: '☂',
  Snow: '❆',
  Snowy: '❆',
  Typhoon: '⚡',
  Blizzard: '❆',
};

/** Build a concise, single-line "Today at a Glance" strip fitting desktop (80+) and compact phone widths. */
export function buildTodayAtAGlance(input: GlanceInput, maxCols: number): GlanceStrip {
  const icon = WEATHER_ICON[input.weather] || '·';
  const bits: string[] = [`${icon} ${input.weather}`];
  let accent = '0C';
  if (input.festivalName) {
    bits.push(`★ ${input.festivalName}`);
    accent = '0A';
  } else if (input.marketOpen) {
    bits.push('⚑ Sat Market');
    accent = '0A';
  } else if (input.troupeTonight) {
    bits.push('♪ Troupe 6P');
    accent = '0E';
  }
  if (input.skyNote) {
    bits.push(input.skyNote);
    accent = '0D';
  }
  if (input.weatherEventNote) bits.push(input.weatherEventNote);
  if (input.turnipNote) bits.push(input.turnipNote);
  if (input.contractNote) bits.push(input.contractNote);
  if (input.petClue) bits.push(`Clue: ${input.petClue}`);

  const compact = isCompact(maxCols);
  const limit = Math.max(20, maxCols - (compact ? 2 : 4));
  let joined = bits.join(' · ');
  if (joined.length > limit) {
    // Prefer keeping highest-priority prefix tags cleanly without mid-word clutter
    joined = bits[0];
    for (let i = 1; i < bits.length; i++) {
      const candidate = `${joined} · ${bits[i]}`;
      if (candidate.length <= limit) joined = candidate;
      else break;
    }
    if (joined.length > limit) joined = `${joined.slice(0, limit - 1)}…`;
  }
  return { text: joined, target: 'today', accent };
}

// ---------------------------------------------------------------- Task 70: Soil Moisture & Fertility Overlay
export type SoilLensKind = 'dry' | 'wet' | 'rain' | 'compost' | 'irrigated';

export interface SoilLensMarker {
  kind: SoilLensKind;
  glyph: string; // Colourblind-safe DejaVuSansMono glyph
  fg: string; // Base16 Isotope code
  bg: string; // Base16 Isotope code
}

/** Pure classifier for the toggleable Soil Moisture & Fertility lens (zero gameplay state mutation). */
export function classifySoilLens(opts: {
  tilled: boolean;
  watered: boolean;
  rainSoaked: boolean;
  composted: boolean;
  irrigated: boolean;
}): SoilLensMarker | null {
  if (!opts.tilled && !opts.irrigated) return null;
  if (opts.composted && (opts.watered || opts.rainSoaked)) {
    return { kind: 'compost', glyph: '✦', fg: '0B', bg: '01' };
  }
  if (opts.composted) {
    return { kind: 'compost', glyph: '∴', fg: '0A', bg: '01' };
  }
  if (opts.rainSoaked) {
    return { kind: 'rain', glyph: '≈', fg: '0D', bg: '01' };
  }
  if (opts.watered) {
    return { kind: 'wet', glyph: '≈', fg: '0C', bg: '01' };
  }
  if (opts.irrigated) {
    return { kind: 'irrigated', glyph: '¤', fg: '0C', bg: '00' };
  }
  return { kind: 'dry', glyph: '·', fg: '09', bg: '01' };
}

// ---------------------------------------------------------------- Task 79: Valley Postbox & Neighbor Letters
export const POSTBOX_GREETINGS: readonly string[] = [
  'Thinking of you across the misty hollow — may your lantern burn bright!',
  'Sealed a quiet dusk-moment from the farm to share with you.',
  'Follow the lantern path to the fields whenever the night wind softens!',
  'Grateful to share Brackenford Hollow with a neighbor like you.',
];

export interface OutgoingLetter {
  to: string;
  body: string;
  gift: string | null;
  sentDay: number;
}

export interface InboxLetter {
  id: string;
  from: string;
  day: number;
  subject: string;
  body: string;
  attachment: string | null;
  claimed: boolean;
}

export interface PostboxState {
  outbox: OutgoingLetter[];
  inbox: InboxLetter[];
  giftedHistory: string[]; // attachments already received to avoid duplicates
}

export const MAX_INBOX_LETTERS = 20;

export const emptyPostboxState = (): PostboxState => ({
  outbox: [],
  inbox: [],
  giftedHistory: [],
});

const REPLY_ATTACHMENTS: Record<string, readonly string[]> = {
  Rowan: ['Copper', 'Silver', 'Ironwood Wedge'],
  Hollis: ['Turnip Seeds', 'Duskbell Flower Seeds', 'Herb Tea'],
  Gideon: ['Herb Tea', 'Mending Tonic', 'Honey'],
  Odessa: ['Rosecap Flower Seeds', 'Wild Grape', 'Bluewort'],
  Nico: ['Small Fish', 'Medium Fish', 'Seaweed'],
  Ingrid: ['Lumber', 'Farm Path', 'Farm Lamp'],
  Silas: ['Compost', 'Medicinal Herb', 'Cabbage Seeds'],
};

/** Generate a personality-flavored next-morning villager reply avoiding duplicate attachments. */
export function buildNeighborReply(
  letter: OutgoingLetter,
  deliveryDay: number,
  likedGift: boolean,
  alreadyReceived: readonly string[],
): InboxLetter {
  const pool = REPLY_ATTACHMENTS[letter.to] ?? ['Herb Tea', 'Turnip Seeds', 'Compost'];
  const fresh = pool.filter((item) => !alreadyReceived.includes(item));
  const shouldAttach = likedGift || letter.gift !== null || deliveryDay % 2 === 0;
  const attachment = shouldAttach && fresh.length > 0 ? fresh[deliveryDay % fresh.length] : null;
  const giftNote = letter.gift
    ? likedGift
      ? ` The ${letter.gift} you tucked inside made my whole morning!`
      : ` Thank you kindly for sending along the ${letter.gift}.`
    : '';
  const attachNote = attachment ? ` I enclosed a ${attachment} for the farm.` : '';
  return {
    id: `reply:${letter.to}:${deliveryDay}:${letter.sentDay}`,
    from: letter.to,
    day: deliveryDay,
    subject: `Note from ${letter.to}`,
    body: `Dear friend, your stationery brightened my desk.${giftNote}${attachNote} — ${letter.to}`,
    attachment,
    claimed: !attachment,
  };
}

export function sanitizePostboxState(raw: unknown): PostboxState {
  const base = emptyPostboxState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<PostboxState>;
  if (Array.isArray(r.outbox)) {
    base.outbox = r.outbox
      .filter((x): x is OutgoingLetter => Boolean(x && typeof x.to === 'string' && typeof x.body === 'string' && Number.isInteger(x.sentDay)))
      .slice(-10)
      .map((x) => ({
        to: x.to.slice(0, 20),
        body: x.body.slice(0, 140),
        gift: typeof x.gift === 'string' && x.gift ? x.gift : null,
        sentDay: x.sentDay,
      }));
  }
  if (Array.isArray(r.inbox)) {
    base.inbox = r.inbox
      .filter((x): x is InboxLetter => Boolean(x && typeof x.id === 'string' && typeof x.from === 'string' && typeof x.body === 'string'))
      .slice(-MAX_INBOX_LETTERS)
      .map((x) => ({
        id: x.id,
        from: x.from.slice(0, 24),
        day: Number.isInteger(x.day) ? x.day : 0,
        subject: typeof x.subject === 'string' ? x.subject.slice(0, 48) : `Note from ${x.from}`,
        body: x.body.slice(0, 220),
        attachment: typeof x.attachment === 'string' && x.attachment ? x.attachment : null,
        claimed: x.claimed === true || !x.attachment,
      }));
  }
  if (Array.isArray(r.giftedHistory)) {
    base.giftedHistory = Array.from(new Set(r.giftedHistory.filter((x): x is string => typeof x === 'string'))).slice(-40);
  }
  return base;
}

// ---------------------------------------------------------------- Task 80: Framed Villager Portraits
export interface VillagerPortrait {
  npc: string;
  motto: string;
  date: string;
  displayed: boolean;
}

const PORTRAIT_MOTTOS: Record<string, string> = {
  Rowan: 'Good steel remembers the ember long after night falls.',
  Hollis: 'Every root listens beneath the autumn mist.',
  Gideon: 'A lit lantern and a warm cauldron keep the hollow whole.',
  Odessa: 'Watch the twilight edge before you dip the quill.',
  Nico: 'Read the dark ripple, never the hurry.',
  Ingrid: 'True cedar beams outlast every howling gale.',
  Silas: 'Quiet almanac notes hold the hollow’s secrets.',
  Rosalind: 'Hearth-bread rises sweetest in kind company.',
  Tess: 'Keep the brightest preserves for moonlit evenings.',
  Ambrose: 'Small lantern-kindnesses guard a lasting town.',
  Margit: 'Walk softly at dusk and the pines will answer.',
};

export const PORTRAIT_MAX_HEARTS = 100;

export function canUnlockPortrait(affection: number, alreadyOwned: boolean): boolean {
  return affection >= PORTRAIT_MAX_HEARTS && !alreadyOwned;
}

export function createVillagerPortrait(npc: string, date: string): VillagerPortrait {
  return {
    npc,
    motto: PORTRAIT_MOTTOS[npc] ?? 'A true friend in every season of Brackenford.',
    date,
    displayed: true,
  };
}

export function sanitizePortraits(raw: unknown): Record<string, VillagerPortrait> {
  const out: Record<string, VillagerPortrait> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== 'object') continue;
    const p = v as Partial<VillagerPortrait>;
    if (typeof p.npc !== 'string' || !p.npc) continue;
    out[k] = {
      npc: p.npc.slice(0, 24),
      motto: typeof p.motto === 'string' && p.motto ? p.motto.slice(0, 90) : (PORTRAIT_MOTTOS[p.npc] ?? 'Dear valley friend.'),
      date: typeof p.date === 'string' && p.date ? p.date.slice(0, 24) : 'Year 1',
      displayed: p.displayed !== false,
    };
  }
  return out;
}

// ---------------------------------------------------------------- Task 81: Lost-and-Found Neighbor Items
export interface LostItemDef {
  id: string;
  item: string;
  owner: string;
  hint: string;
  map: 'woods' | 'river' | 'town' | 'point';
  pos: readonly [number, number];
  rewardItem: string;
}

export const LOST_ITEMS_POOL: readonly LostItemDef[] = [
  { id: 'rowan_caliper', item: "Rowan's Brass Caliper", owner: 'Rowan', hint: 'Smells of forge-smoke and bears a crescent-and-anvil smith’s mark.', map: 'woods', pos: [26, 9], rewardItem: 'Copper' },
  { id: 'odessa_sketch', item: "Odessa's Pocket Sketchbook", owner: 'Odessa', hint: 'Charcoal studies of lantern-wisps and Skyline Ridge fog banks.', map: 'point', pos: [35, 11], rewardItem: 'Rosecap Flower Seeds' },
  { id: 'rosalind_tin', item: "Rosalind's Recipe Tin", owner: 'Rosalind', hint: 'Dusted with spiced flour and crammed with autumn cauldron-pie cards.', map: 'town', pos: [25, 15], rewardItem: 'Honey' },
  { id: 'nico_compass', item: "Nico's Brass Compass", owner: 'Nico', hint: 'Salt-tarnished dial engraved with a moon-leaping trout.', map: 'river', pos: [22, 11], rewardItem: 'Medium Fish' },
  { id: 'silas_specs', item: "Silas's Reading Spectacles", owner: 'Silas', hint: 'Round wire frames tucked inside a moth-embroidered herbarium cloth.', map: 'woods', pos: [35, 10], rewardItem: 'Compost' },
];

export interface LostItemState {
  day: number;
  defId: string;
  pickedUp: boolean;
  returned: boolean;
  innBox: string[]; // unreturned item names moved to Gideon's Inn lost-and-found next morning
}

export const emptyLostItemState = (): LostItemState => ({
  day: -1,
  defId: '',
  pickedUp: false,
  returned: false,
  innBox: [],
});

export function rollDailyLostItem(absday: number): LostItemDef | null {
  if (absday < 2 || absday % 4 !== 2) return null;
  return LOST_ITEMS_POOL[Math.floor(absday / 4) % LOST_ITEMS_POOL.length];
}

export function rolloverLostItemMidnight(prev: LostItemState, newDay: number): LostItemState {
  const innBox = [...prev.innBox];
  if (prev.defId && !prev.returned) {
    const def = LOST_ITEMS_POOL.find((d) => d.id === prev.defId);
    if (def && !innBox.includes(def.item)) {
      innBox.push(def.item);
    }
  }
  const rolled = rollDailyLostItem(newDay);
  return {
    day: newDay,
    defId: rolled ? rolled.id : '',
    pickedUp: false,
    returned: false,
    innBox: innBox.slice(-6),
  };
}

export function sanitizeLostItemState(raw: unknown, today: number): LostItemState {
  const base = emptyLostItemState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<LostItemState>;
  if (Array.isArray(r.innBox)) {
    base.innBox = r.innBox.filter((x): x is string => typeof x === 'string').slice(-6);
  }
  if (r.day === today && typeof r.defId === 'string' && LOST_ITEMS_POOL.some((d) => d.id === r.defId)) {
    base.day = today;
    base.defId = r.defId;
    base.pickedUp = r.pickedUp === true;
    base.returned = r.returned === true;
  } else {
    base.day = today;
  }
  return base;
}

// ---------------------------------------------------------------- Task 82: Brackenford Town Ordinances
export type OrdinanceId = 'none' | 'early_bird' | 'night_owl' | 'wildflower_bloom' | 'bustling_market';

export interface OrdinanceDef {
  id: OrdinanceId;
  name: string;
  summary: string;
  openDeltaHours: number;
  closeDeltaHours: number;
  saleMultiplier: number;
  upgradeMultiplier: number;
}

export const ORDINANCES: Record<OrdinanceId, OrdinanceDef> = {
  none: {
    id: 'none',
    name: 'Standard Charter',
    summary: 'Default Brackenford shop hours and standard valley prices.',
    openDeltaHours: 0,
    closeDeltaHours: 0,
    saleMultiplier: 1,
    upgradeMultiplier: 1,
  },
  early_bird: {
    id: 'early_bird',
    name: 'Early Bird Ordinance',
    summary: 'Shops open 2 hours earlier (7:00 AM) and close 1 hour earlier.',
    openDeltaHours: -2,
    closeDeltaHours: -1,
    saleMultiplier: 1,
    upgradeMultiplier: 1,
  },
  night_owl: {
    id: 'night_owl',
    name: 'Night Owl Ordinance',
    summary: 'Shops & Gideon’s Inn stay open 2 hours later into the evening.',
    openDeltaHours: 1,
    closeDeltaHours: 2,
    saleMultiplier: 1,
    upgradeMultiplier: 1,
  },
  wildflower_bloom: {
    id: 'wildflower_bloom',
    name: 'Wildflower Bloom Ordinance',
    summary: 'Fewer morning weeds sprout, and neighbors water nearby flower beds.',
    openDeltaHours: 0,
    closeDeltaHours: 0,
    saleMultiplier: 1,
    upgradeMultiplier: 1,
  },
  bustling_market: {
    id: 'bustling_market',
    name: 'Bustling Market Ordinance',
    summary: 'Shipped & sold goods earn +15% gold, while upgrades & shop prices rise +15%.',
    openDeltaHours: 0,
    closeDeltaHours: 0,
    saleMultiplier: 1.15,
    upgradeMultiplier: 1.15,
  },
};

export interface OrdinanceState {
  active: OrdinanceId;
  pending: OrdinanceId | null;
}

export const emptyOrdinanceState = (): OrdinanceState => ({ active: 'none', pending: null });

export function canEnactOrdinance(townRankGrade: string): boolean {
  return ['C', 'B', 'A', 'S'].includes(townRankGrade);
}

export function adjustedShopHours(openHour: number, closeHour: number, ordinance: OrdinanceId): [number, number] {
  const def = ORDINANCES[ordinance] ?? ORDINANCES.none;
  return [
    Math.max(6, Math.min(12, openHour + def.openDeltaHours)),
    Math.max(15, Math.min(23, closeHour + def.closeDeltaHours)),
  ];
}

export function applyOrdinanceMorning(state: OrdinanceState): OrdinanceId | null {
  if (!state.pending) return null;
  state.active = state.pending;
  state.pending = null;
  return state.active;
}

export function sanitizeOrdinanceState(raw: unknown): OrdinanceState {
  const base = emptyOrdinanceState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<OrdinanceState>;
  if (typeof r.active === 'string' && r.active in ORDINANCES) base.active = r.active as OrdinanceId;
  if (typeof r.pending === 'string' && r.pending in ORDINANCES) base.pending = r.pending as OrdinanceId;
  return base;
}

// ---------------------------------------------------------------- Task 83: Old Ferryman's Mystery Islet Crossings
export type MysteryIsletTheme = 'bloom_isle' | 'moss_hollow' | 'tide_reef' | 'star_shore';

export interface MysteryIsletDef {
  theme: MysteryIsletTheme;
  name: string;
  shanty: string;
  foragePool: readonly string[];
  rareDrop: string;
  fishBonus: string;
}

export const MYSTERY_ISLETS: Record<MysteryIsletTheme, MysteryIsletDef> = {
  bloom_isle: {
    theme: 'bloom_isle',
    name: 'Moon-Bloom Phantom Isle',
    shanty: '♪ Row past the headland where warm currents sleep, where night-blossoms wake and wild honey keeps! ♪',
    foragePool: ['Duskbell Flower', 'Rosecap Flower', 'Wild Grape', 'Honey'],
    rareDrop: 'Clay Chime Shard',
    fishBonus: 'Coral Snapper',
  },
  moss_hollow: {
    theme: 'moss_hollow',
    name: 'Foxfire-Moss Hollow',
    shanty: '♪ Lantern-green lichen and cedar-root spray, drift with the ferryman out through the gray! ♪',
    foragePool: ['Morel', 'Truffle', 'Medicinal Herb', 'Mushroom'],
    rareDrop: 'Copper Chime Shard',
    fishBonus: 'Cave Eel',
  },
  tide_reef: {
    theme: 'tide_reef',
    name: 'Whispering Tide-Pool Reef',
    shanty: '♪ Low water glitters on amethyst stone, sea-ghosts keep shells till the fog-horn is blown! ♪',
    foragePool: ['Seaweed', 'Clam', 'Coral', 'Large Fish'],
    rareDrop: 'Clay Chime Shard',
    fishBonus: 'Storm Marlin',
  },
  star_shore: {
    theme: 'star_shore',
    name: 'Star-Wisp Shore',
    shanty: '♪ Where fallen stars cool in the indigo foam, fill up your rucksack before we row home! ♪',
    foragePool: ['Starlight Shard', 'Quartz', 'Moonstone', 'Sunstone'],
    rareDrop: 'Copper Chime Shard',
    fishBonus: 'Rockfish',
  },
};

export interface FerryState {
  pierRepaired: boolean;
  lastTripDay: number;
  tripsTaken: number;
  returnPoint: [number, number]; // safe Lighthouse Point pier return coordinate
}

export const PIER_RETURN_SPOT: [number, number] = [44, 15];
export const PIER_REPAIR_COST = { gold: 450, lumber: 12, stone: 8 };

export const emptyFerryState = (): FerryState => ({
  pierRepaired: false,
  lastTripDay: -1,
  tripsTaken: 0,
  returnPoint: [...PIER_RETURN_SPOT],
});

export function rollMysteryIslet(absday: number, luck: number): MysteryIsletDef {
  const themes: readonly MysteryIsletTheme[] = ['bloom_isle', 'moss_hollow', 'tide_reef', 'star_shore'];
  // Higher daily luck biases toward tide_reef / star_shore
  const idx = Math.abs(absday * 3 + Math.max(0, luck)) % themes.length;
  return MYSTERY_ISLETS[themes[idx]];
}

export function canBoardFerry(state: FerryState, absday: number): boolean {
  return state.pierRepaired && state.lastTripDay !== absday;
}

export function sanitizeFerryState(raw: unknown): FerryState {
  const base = emptyFerryState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<FerryState>;
  base.pierRepaired = r.pierRepaired === true;
  if (Number.isInteger(r.lastTripDay)) base.lastTripDay = r.lastTripDay as number;
  if (Number.isInteger(r.tripsTaken) && (r.tripsTaken as number) >= 0) base.tripsTaken = r.tripsTaken as number;
  if (Array.isArray(r.returnPoint) && r.returnPoint.length === 2 && Number.isInteger(r.returnPoint[0]) && Number.isInteger(r.returnPoint[1])) {
    base.returnPoint = [r.returnPoint[0], r.returnPoint[1]];
  }
  return base;
}

// ---------------------------------------------------------------- Task 84: Sunday Farmhouse Coziness Review
export type CozinessRank = 'C' | 'B' | 'A' | 'S';

export interface CozinessInput {
  houseLevel: number;
  souvenirs: number;
  wallPrints: number;
  portraitsDisplayed: number;
  bulkDecors: number;
  windChimesPlaced: number;
  farmLampsPlaced: number;
  seasonalHarmony: boolean;
  // Practical items (tools/chests) are intentionally excluded from any penalty!
}

export interface CozinessEvaluation {
  score: number;
  rank: CozinessRank;
  hint: string;
  milestonePrize: string;
}

export const COZINESS_PRIZES: Record<CozinessRank, string> = {
  C: 'Woven Hearth Mat',
  B: 'Pressed-Flower Wall Frame',
  A: 'Brass Mantel Lantern',
  S: 'Heirloom Sunburst Quilt',
};

/** Pure deterministic farmhouse coziness scorer (never penalizes practical tools or storage chests). */
export function evaluateFarmhouseCoziness(input: CozinessInput): CozinessEvaluation {
  const score =
    input.houseLevel * 15 +
    input.souvenirs * 14 +
    input.wallPrints * 12 +
    input.portraitsDisplayed * 22 +
    input.bulkDecors * 20 +
    Math.min(4, input.windChimesPlaced) * 10 +
    Math.min(4, input.farmLampsPlaced) * 6 +
    (input.seasonalHarmony ? 18 : 0);

  const rank: CozinessRank = score >= 140 ? 'S' : score >= 95 ? 'A' : score >= 55 ? 'B' : 'C';
  const hint =
    rank === 'S'
      ? 'Warmth, craft, and valley memories shine in every corner of your farmhouse!'
      : input.portraitsDisplayed === 0
        ? 'Hanging a close neighbor’s framed portrait adds heartfelt charm.'
        : input.wallPrints === 0
          ? 'Try pressing a geometric wall print at your winter hobby bench.'
          : input.bulkDecors === 0
            ? 'Finishing a seasonal Harvest bulk order unlocks custom hearth trim.'
            : 'Pairing a wind-chime with seasonal mantel keepsakes will lift your rank even higher.';

  return { score, rank, hint, milestonePrize: COZINESS_PRIZES[rank] };
}

export interface CozinessHistoryState {
  lastReviewWeek: number;
  claimedRanks: CozinessRank[];
  recentScores: { week: number; score: number; rank: CozinessRank }[];
}

export const emptyCozinessState = (): CozinessHistoryState => ({
  lastReviewWeek: -1,
  claimedRanks: [],
  recentScores: [],
});

export function sanitizeCozinessState(raw: unknown): CozinessHistoryState {
  const base = emptyCozinessState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<CozinessHistoryState>;
  const validRanks = new Set<string>(['C', 'B', 'A', 'S']);
  if (Number.isInteger(r.lastReviewWeek)) base.lastReviewWeek = r.lastReviewWeek as number;
  if (Array.isArray(r.claimedRanks)) {
    base.claimedRanks = Array.from(new Set(r.claimedRanks.filter((x): x is CozinessRank => typeof x === 'string' && validRanks.has(x))));
  }
  if (Array.isArray(r.recentScores)) {
    base.recentScores = r.recentScores
      .filter((x) => x && Number.isInteger(x.week) && Number.isFinite(x.score) && validRanks.has(x.rank))
      .slice(-8)
      .map((x) => ({ week: x.week, score: Math.max(0, Math.round(x.score)), rank: x.rank }));
  }
  return base;
}

// ---------------------------------------------------------------- Task 85: Lantern-Lit Dusk Trails & Guest Cottages
export interface LanternChainResult {
  litTiles: Set<string>; // "x,y" cells illuminated by placed lamps / lamp chains
  chainLinks: [string, string][]; // pairs of lamps linked within radius 5
}

/** Pure helper computing warm dusk lamp-chain illumination without heavy per-frame allocation. */
export function computeLanternChains(lamps: readonly [number, number][], radius = 3, linkDist = 6): LanternChainResult {
  const litTiles = new Set<string>();
  const chainLinks: [string, string][] = [];
  for (let i = 0; i < lamps.length; i++) {
    const [lx, ly] = lamps[i];
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy <= radius * radius + 1) {
          litTiles.add(`${lx + dx},${ly + dy}`);
        }
      }
    }
    for (let j = i + 1; j < lamps.length; j++) {
      const [ox, oy] = lamps[j];
      const dist = Math.hypot(lx - ox, ly - oy);
      if (dist <= linkDist) {
        chainLinks.push([`${lx},${ly}`, `${ox},${oy}`]);
        // Also softly light the midpoint step between chained lamps
        const steps = Math.max(1, Math.round(dist));
        for (let s = 1; s < steps; s++) {
          const mx = Math.round(lx + ((ox - lx) * s) / steps);
          const my = Math.round(ly + ((oy - ly) * s) / steps);
          litTiles.add(`${mx},${my}`);
        }
      }
    }
  }
  return { litTiles, chainLinks };
}

export type CottageId = 'meadow_cottage' | 'harbor_cottage';

export interface CottageVisitorDef {
  id: string;
  name: string;
  role: string;
  requiredTags: readonly string[]; // e.g., ['lamp', 'bench', 'chime']
  stayDays: number;
  dailyGift: string;
  quote: string;
}

export const COTTAGE_VISITORS: readonly CottageVisitorDef[] = [
  {
    id: 'vespera',
    name: 'Vespera',
    role: 'Moonlight Botanist',
    requiredTags: ['lamp', 'flower'],
    stayDays: 3,
    dailyGift: 'Duskbell Flower Seeds',
    quote: 'Your lantern-lit cottage feels like a twilight conservatory — I could press moon-petals here for ages!',
  },
  {
    id: 'pip',
    name: 'Pip',
    role: 'Wandering Harp-Tuner',
    requiredTags: ['bench', 'chime'],
    stayDays: 3,
    dailyGift: 'Herb Tea',
    quote: 'That gentle wind-chime by the bench hums in tune with the dusk wisps. Thank you for hosting me!',
  },
  {
    id: 'bram_stay',
    name: 'Bram',
    role: 'Midnight Seed Trader',
    requiredTags: ['lamp', 'bench'],
    stayDays: 2,
    dailyGift: 'Compost',
    quote: 'A warm wrought-iron lamp and cedar bench beat sleeping beneath my creaking seed wagon any moon!',
  },
  {
    id: 'maren_stay',
    name: 'Maren',
    role: 'Master Woodwright',
    requiredTags: ['lamp', 'coastal'],
    stayDays: 3,
    dailyGift: 'Lumber',
    quote: 'Salt-bleached driftwood and sea-glass lanterns — this cottage has proper coastal ghost-ship craft!',
  },
];

export interface GuestCottageSlot {
  id: CottageId;
  name: string;
  furnishings: string[]; // item names placed inside the cottage
  guestId: string | null;
  stayUntilDay: number;
}

export type GuestCottagesState = Record<CottageId, GuestCottageSlot>;

export const emptyGuestCottages = (): GuestCottagesState => ({
  meadow_cottage: { id: 'meadow_cottage', name: 'Meadow Guest Cottage', furnishings: [], guestId: null, stayUntilDay: -1 },
  harbor_cottage: { id: 'harbor_cottage', name: 'Harbor Guest Cottage', furnishings: [], guestId: null, stayUntilDay: -1 },
});

export function cottageTagsForItems(items: readonly string[]): Set<string> {
  const tags = new Set<string>();
  for (const item of items) {
    const low = item.toLowerCase();
    if (low.includes('lamp') || low.includes('lantern')) tags.add('lamp');
    if (low.includes('bench') || low.includes('quilt') || low.includes('mat')) tags.add('bench');
    if (low.includes('chime')) tags.add('chime');
    if (low.includes('flower') || low.includes('blossom') || low.includes('frame')) tags.add('flower');
    if (low.includes('shell') || low.includes('driftwood') || low.includes('harbor') || low.includes('seaglass')) tags.add('coastal');
  }
  return tags;
}

/** Pure criteria evaluator: match furnished cottage tags to a rotating travelling guest. */
export function evaluateCottageVisitor(
  slot: GuestCottageSlot,
  absday: number,
  excludeGuestIds: readonly string[] = [],
): CottageVisitorDef | null {
  const tags = cottageTagsForItems(slot.furnishings);
  const eligible = COTTAGE_VISITORS.filter(
    (v) => !excludeGuestIds.includes(v.id) && v.requiredTags.every((t) => tags.has(t)),
  );
  if (eligible.length === 0) return null;
  return eligible[Math.abs(absday + (slot.id === 'harbor_cottage' ? 1 : 0)) % eligible.length];
}

export function sanitizeGuestCottages(raw: unknown): GuestCottagesState {
  const base = emptyGuestCottages();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<Record<CottageId, Partial<GuestCottageSlot>>>;
  for (const id of ['meadow_cottage', 'harbor_cottage'] as const) {
    const src = r[id];
    if (!src || typeof src !== 'object') continue;
    base[id].furnishings = Array.isArray(src.furnishings)
      ? src.furnishings.filter((x): x is string => typeof x === 'string').slice(0, 8)
      : [];
    base[id].guestId = typeof src.guestId === 'string' && COTTAGE_VISITORS.some((v) => v.id === src.guestId) ? src.guestId : null;
    base[id].stayUntilDay = Number.isInteger(src.stayUntilDay) ? (src.stayUntilDay as number) : -1;
  }
  return base;
}
