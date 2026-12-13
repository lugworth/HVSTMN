// Ranching systems for GLADE:
// Task 25 (Animal personalities), Task 26 + G8 (Coat colors, genetics & family records),
// Task 27 (Rotating pasture), Task 28 (Animal enrichment), G15 (Multiple pets: Farm Cat & pet gifts).

// ---------------------------------------------------------------- Task 25: Animal personalities
export type AnimalPersonality = 'timid' | 'curious' | 'calm' | 'playful';

export const PERSONALITIES: readonly AnimalPersonality[] = ['timid', 'curious', 'calm', 'playful'];

export const PERSONALITY_NOTES: Record<AnimalPersonality, { chicken: string; livestock: string; talk: string }> = {
  timid: {
    chicken: 'tucks beneath the warm coop lantern',
    livestock: 'stays gently near the candlelit barn wall',
    talk: 'blinks shyly at the mist, then leans into your hand.',
  },
  curious: {
    chicken: 'pecks right up to the misty fence line',
    livestock: 'trots over to sniff your lantern by the barn gate',
    talk: 'noses your cloak sleeves eagerly for treats!',
  },
  calm: {
    chicken: 'preens calmly beneath the cool autumn eaves',
    livestock: 'chews clover peacefully in the misty meadow',
    talk: 'lets out a long, cozy, contented sigh.',
  },
  playful: {
    chicken: 'flutters in lively hops chasing drifting moths',
    livestock: 'kicks up its heels in a spirited twilight trot',
    talk: 'bounces excitedly and nudges your shoulder!',
  },
};

export function pickPersonality(seed: number): AnimalPersonality {
  return PERSONALITIES[Math.abs(seed) % PERSONALITIES.length];
}

// ---------------------------------------------------------------- Task 26 & G8: Coat colors & family records
export interface CoatVariant {
  id: string;
  label: string;
  col: string; // base16 Isotope code
  rare: boolean;
  festBonus: number;
}

export const COW_COATS: readonly CoatVariant[] = [
  { id: 'classic', label: 'Classic Pied', col: '07', rare: false, festBonus: 0 },
  { id: 'spotted', label: 'Dappled Meadow', col: '05', rare: false, festBonus: 0 },
  { id: 'honey', label: 'Honey Jersey', col: '09', rare: false, festBonus: 4 },
  { id: 'midnight', label: 'Midnight Belted', col: '0D', rare: true, festBonus: 10 },
  { id: 'starlight', label: 'Starlight Roan', col: '0C', rare: true, festBonus: 15 },
];

export const SHEEP_COATS: readonly CoatVariant[] = [
  { id: 'ivory', label: 'Ivory Fleece', col: '07', rare: false, festBonus: 0 },
  { id: 'speckled', label: 'Speckled Downs', col: '05', rare: false, festBonus: 0 },
  { id: 'cinnamon', label: 'Cinnamon Wool', col: '09', rare: false, festBonus: 4 },
  { id: 'charcoal', label: 'Charcoal Heather', col: '04', rare: true, festBonus: 10 },
  { id: 'moonfleece', label: 'Moonfleece', col: '0E', rare: true, festBonus: 15 },
];

export function coatListFor(kind: string): readonly CoatVariant[] {
  return kind === 'sheep' ? SHEEP_COATS : COW_COATS;
}

export function coatInfo(kind: string, coatId?: string): CoatVariant {
  const list = coatListFor(kind);
  return list.find((c) => c.id === coatId) || list[0];
}

/** Deterministic coat inheritance with a chance to mutate into a rare coat variant. */
export function breedCoat(kind: string, parentCoat: string | undefined, sireCoat: string | undefined, roll: number): string {
  const list = coatListFor(kind);
  const p1 = coatInfo(kind, parentCoat);
  const p2 = sireCoat ? coatInfo(kind, sireCoat) : list[Math.floor(roll * 3) % 3];
  const rares = list.filter((c) => c.rare);
  const rareChance = p1.rare || p2.rare ? 0.45 : p1.id !== p2.id ? 0.25 : 0.12;
  if (roll < rareChance && rares.length) {
    return rares[Math.floor((roll / rareChance) * rares.length) % rares.length].id;
  }
  return roll < 0.65 ? p1.id : p2.id;
}

export function ensureAnimalRecord(a: any, idx: number, fallbackDay: number): any {
  const kind = a.kind === 'sheep' ? 'sheep' : 'cow';
  const list = coatListFor(kind);
  if (!a.personality || !PERSONALITIES.includes(a.personality)) {
    a.personality = pickPersonality(idx + (a.name ? a.name.charCodeAt(0) : 0));
  }
  if (!a.coat || !list.some((c) => c.id === a.coat)) {
    a.coat = list[idx % 3].id;
  }
  if (!Number.isInteger(a.bornDay) || a.bornDay < 0) {
    a.bornDay = Math.max(0, fallbackDay);
  }
  if (!Array.isArray(a.parents)) {
    a.parents = ['Highmeadow Herd', null];
  }
  if (!Number.isInteger(a.generation) || a.generation < 1) {
    a.generation = a.parents[0] && a.parents[0] !== 'Highmeadow Herd' ? 2 : 1;
  }
  if (typeof a.champion !== 'boolean') {
    a.champion = false;
  }
  return a;
}

/** Task 66: Deterministic offspring personality inheritance from both parents. */
export function inheritPersonality(
  damPersonality: AnimalPersonality | undefined,
  sirePersonality: AnimalPersonality | undefined,
  roll: number,
): AnimalPersonality {
  const r = Math.max(0, Math.min(0.9999, roll));
  if (damPersonality && r < 0.45) return damPersonality;
  if (sirePersonality && r < 0.8) return sirePersonality;
  return PERSONALITIES[Math.floor(r * 100) % PERSONALITIES.length];
}

/** Task 66: Champion bloodline check — emerges from Gen 2+ rare-coated or champion-parented livestock. */
export function rollChampionBloodline(
  dam: { coat?: string; champion?: boolean; generation?: number; kind?: string },
  sire: { coat?: string; champion?: boolean; generation?: number; kind?: string } | null | undefined,
  roll: number,
): boolean {
  const kind = dam.kind === 'sheep' ? 'sheep' : 'cow';
  const damRare = coatInfo(kind, dam.coat).rare;
  const sireRare = sire ? coatInfo(kind, sire.coat).rare : false;
  const gen = Math.max(dam.generation ?? 1, sire?.generation ?? 1) + 1;
  let chance = 0;
  if (dam.champion || sire?.champion) chance += 0.45;
  if (damRare && sireRare) chance += 0.35;
  else if (damRare || sireRare) chance += 0.15;
  if (gen >= 3) chance += 0.2;
  return chance > 0 && roll < Math.min(0.85, chance);
}

/** Task 66: Golden product name for champion bloodline livestock. */
export function championProductFor(kind: string): 'Golden Milk' | 'Golden Wool' {
  return kind === 'sheep' ? 'Golden Wool' : 'Golden Milk';
}

export interface LineageAnimal {
  name: string;
  kind: string;
  coat?: string;
  personality?: AnimalPersonality;
  parents?: [string | null, string | null];
  bornDay?: number;
  generation?: number;
  champion?: boolean;
}

/** Task 66: Render a compact multi-generation barn family tree fitting both 80x24 and phone widths. */
export function formatBarnFamilyTree(animal: LineageAnimal, herd: readonly LineageAnimal[], maxWidth = 44): string[] {
  const clip = (s: string) => (s.length > maxWidth ? `${s.slice(0, Math.max(4, maxWidth - 1))}…` : s);
  const byName = new Map(herd.map((h) => [h.name, h]));
  const coat = coatInfo(animal.kind, animal.coat).label;
  const badge = animal.champion ? ' ★Champion' : '';
  const gen = animal.generation ?? 1;
  const lines: string[] = [
    clip(`${animal.name} (Gen ${gen}${badge})`),
    clip(`  Coat: ${coat} · Trait: ${animal.personality ?? 'calm'}`),
  ];
  const damName = animal.parents?.[0] ?? 'Highmeadow Herd';
  const sireName = animal.parents?.[1] ?? 'Valley Sire';
  const dam = byName.get(damName);
  const sire = byName.get(sireName);
  lines.push(clip(`  ├─ Dam: ${damName}${dam ? ` [${coatInfo(dam.kind, dam.coat).label}]` : ''}`));
  if (dam?.parents && dam.parents[0] && dam.parents[0] !== 'Highmeadow Herd') {
    lines.push(clip(`  │   └─ Granddam: ${dam.parents[0]}`));
  }
  lines.push(clip(`  └─ Sire: ${sireName}${sire ? ` [${coatInfo(sire.kind, sire.coat).label}]` : ''}`));
  if (sire?.parents && sire.parents[0] && sire.parents[0] !== 'Highmeadow Herd') {
    lines.push(clip(`      └─ Grandsire: ${sire.parents[0]}`));
  }
  return lines;
}

/** Observable grazing position on the farm yard based on personality & enrichment. */
export function animalYardSpot(
  kind: 'chicken' | 'cow' | 'sheep',
  personality: AnimalPersonality,
  index: number,
  tick: number,
  enrichment: { perch: boolean; shadeTree: boolean },
  playerPos?: [number, number],
): [number, number] {
  if (kind === 'chicken') {
    if (enrichment.perch && index === 0) return [17, 7]; // right by the cedar perch (17, 8)
    if (personality === 'timid') return [18 + (index % 2), 7]; // hugs coop door
    if (personality === 'curious') return [20 + ((index + tick) % 3), 8]; // near gate/path
    if (personality === 'playful') return [17 + ((index * 2 + tick) % 6), 7 + (tick % 2)];
    return [18 + (index % 4), 8];
  }
  if (enrichment.shadeTree && (index === 0 || personality === 'calm')) {
    return [33 + (index % 2), 7]; // shaded beside the shade tree (34, 8)
  }
  if (personality === 'curious') {
    // Curious cows/sheep wander toward the barn yard or the player
    const nearGateX = playerPos && Math.abs(playerPos[0] - 28) <= 4 ? 28 : 28 + (tick % 2);
    return [nearGateX, 7];
  }
  if (personality === 'timid') return [30 + (index % 3), 7];
  if (personality === 'playful') return [28 + ((index * 3 + tick) % 8), 7 + ((index + tick) % 2)];
  return [29 + (index % 5), 8];
}

// ---------------------------------------------------------------- Task 27: Rotating pasture
export const PASTURE_GATE_SPOT: readonly [number, number] = [27, 8];
export const PASTURE_GRAZE_COST = 20;
export const PASTURE_REGROW_WARM = 30;
export const PASTURE_REGROW_WINTER = 10;

export interface PastureState {
  active: 'west' | 'east';
  west: number;
  east: number;
  grazedDay: number;
}

export const emptyPastureState = (): PastureState => ({
  active: 'west',
  west: 100,
  east: 100,
  grazedDay: -1,
});

export function sanitizePastureState(raw: unknown): PastureState {
  const base = emptyPastureState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<PastureState>;
  base.active = r.active === 'east' ? 'east' : 'west';
  if (typeof r.west === 'number' && Number.isFinite(r.west)) base.west = Math.max(0, Math.min(100, Math.round(r.west)));
  if (typeof r.east === 'number' && Number.isFinite(r.east)) base.east = Math.max(0, Math.min(100, Math.round(r.east)));
  if (Number.isInteger(r.grazedDay)) base.grazedDay = r.grazedDay as number;
  return base;
}

export function pastureMorning(state: PastureState, season: number): string | null {
  const resting = state.active === 'west' ? 'east' : 'west';
  const gain = season === 3 ? PASTURE_REGROW_WINTER : PASTURE_REGROW_WARM;
  const before = state[resting];
  state[resting] = Math.min(100, state[resting] + gain);
  if (before < 100 && state[resting] === 100) {
    return `The resting ${resting === 'west' ? 'West' : 'East'} Meadow has regrown to 100% grass.`;
  }
  return null;
}

// ---------------------------------------------------------------- Task 28: Animal enrichment
export const PERCH_SPOT: readonly [number, number] = [17, 8];
export const SHADE_TREE_SPOT: readonly [number, number] = [34, 8];
export const PERCH_COST = { gold: 200, lumber: 4 };
export const SHADE_TREE_COST = { gold: 300, lumber: 6 };

export interface EnrichmentState {
  perch: boolean;
  shadeTree: boolean;
}

export const emptyEnrichmentState = (): EnrichmentState => ({ perch: false, shadeTree: false });

export function sanitizeEnrichmentState(raw: unknown): EnrichmentState {
  if (!raw || typeof raw !== 'object') return emptyEnrichmentState();
  const r = raw as Partial<EnrichmentState>;
  return { perch: r.perch === true, shadeTree: r.shadeTree === true };
}

// ---------------------------------------------------------------- G15 & Task 58: Multiple pets, quirks & weekly porch gifts
export const CAT_SPOT: readonly [number, number] = [20, 6];
export const CAT_UNLOCK_DOG_AFF = 60;

export interface PetExtrasState {
  cat: boolean;
  catName: string;
  catAff: number;
  bowlGift: string | null;
  catClue: string | null;
  porchGift: string | null;
  porchGiftWeek: number;
}

export const emptyPetExtras = (): PetExtrasState => ({
  cat: false,
  catName: 'Mallow',
  catAff: 25,
  bowlGift: null,
  catClue: null,
  porchGift: null,
  porchGiftWeek: -1,
});

export function sanitizePetExtras(raw: unknown): PetExtrasState {
  const base = emptyPetExtras();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<PetExtrasState>;
  base.cat = r.cat === true;
  if (typeof r.catName === 'string' && r.catName.trim()) base.catName = r.catName.trim().slice(0, 12);
  if (typeof r.catAff === 'number' && Number.isFinite(r.catAff)) base.catAff = Math.max(0, Math.min(100, Math.round(r.catAff)));
  if (typeof r.bowlGift === 'string' && r.bowlGift.trim()) base.bowlGift = r.bowlGift;
  if (typeof r.catClue === 'string' && r.catClue.trim()) base.catClue = r.catClue.slice(0, 120);
  if (typeof r.porchGift === 'string' && r.porchGift.trim()) base.porchGift = r.porchGift;
  if (Number.isInteger(r.porchGiftWeek) && (r.porchGiftWeek as number) >= -1) base.porchGiftWeek = r.porchGiftWeek as number;
  return base;
}

export const PET_GIFT_POOLS: Record<number, readonly string[]> = {
  0: ['Bamboo Shoot', 'Medicinal Herb', 'Duskbell Flower', 'Honey'],
  1: ['Wild Grape', 'Bluewort', 'Rosecap Flower', 'Small Fish'],
  2: ['Mushroom', 'Chestnut', 'Truffle', 'Apple'],
  3: ['Frostwort', 'Small Fish', 'Copper', 'Honey'],
};

export function rollPetGift(season: number, absday: number): string {
  const pool = PET_GIFT_POOLS[season] || PET_GIFT_POOLS[0];
  return pool[absday % pool.length];
}
