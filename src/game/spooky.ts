// Cozy-gothic folklore mechanics for Brackenford:
// 1. 8-day Lunar Cycle (Harvest Moon lunar crop surges & Veil Moon spirits)
// 2. Interactive dusk/night Lantern Wisps across outdoor valley maps
// 3. Midnight Folklore & Spirit Radio broadcasts
// 4. Hollow Chapel Hearth Ward blessing helpers

export type MoonPhaseId =
  | 'veil_moon'
  | 'waxing_crescent'
  | 'first_quarter'
  | 'waxing_gibbous'
  | 'harvest_moon'
  | 'waning_gibbous'
  | 'last_quarter'
  | 'waning_crescent';

export interface MoonPhaseInfo {
  id: MoonPhaseId;
  name: string;
  glyph: string;
  col: string; // Base16 Isotope code
  isSpooky: boolean;
  wispBonus: number;
  luckBonus: number;
  cropBoostChance: number;
  omen: string;
  shortHint: string;
}

export const MOON_PHASES: readonly MoonPhaseInfo[] = [
  {
    id: 'veil_moon',
    name: 'Veil Moon',
    glyph: '●',
    col: '0E',
    isSpooky: true,
    wispBonus: 2,
    luckBonus: 1,
    cropBoostChance: 0,
    omen: 'The Veil Moon hangs dark over the hollow — extra Lantern Wisps drift after 6:00 PM & luck rises.',
    shortHint: 'Extra Wisps after 6 PM · +1 Luck · Free Chapel Ward',
  },
  {
    id: 'waxing_crescent',
    name: 'Waxing Crescent',
    glyph: '☽',
    col: '0C',
    isSpooky: false,
    wispBonus: 0,
    luckBonus: 0,
    cropBoostChance: 0,
    omen: 'A thin silver crescent hooks above the cedar ridge.',
    shortHint: 'Quiet twilight · 1 Wisp after 6 PM',
  },
  {
    id: 'first_quarter',
    name: 'First Quarter',
    glyph: '◑',
    col: '07',
    isSpooky: false,
    wispBonus: 0,
    luckBonus: 0,
    cropBoostChance: 0,
    omen: 'Half-moon shadows stretch long across the bramble rows.',
    shortHint: 'Balanced night · 1 Wisp after 6 PM',
  },
  {
    id: 'waxing_gibbous',
    name: 'Waxing Gibbous',
    glyph: '◕',
    col: '0A',
    isSpooky: false,
    wispBonus: 1,
    luckBonus: 0,
    cropBoostChance: 0,
    omen: 'The swelling moon rims the valley mist in amber ahead of tomorrow’s Harvest Moon.',
    shortHint: 'Harvest Moon tomorrow · Extra dusk Wisp',
  },
  {
    id: 'harvest_moon',
    name: 'Harvest Moon',
    glyph: '◉',
    col: '0A',
    isSpooky: true,
    wispBonus: 1,
    luckBonus: 1,
    cropBoostChance: 0.35,
    omen: 'The Harvest Moon glows huge and amber — watered crops may surge overnight & wisps bear gifts!',
    shortHint: 'Watered crops surge overnight · Wisp gifts · Free Ward',
  },
  {
    id: 'waning_gibbous',
    name: 'Waning Gibbous',
    glyph: '◔',
    col: '09',
    isSpooky: false,
    wispBonus: 0,
    luckBonus: 0,
    cropBoostChance: 0,
    omen: 'Lantern-gold moonlight lingers softly along the garden walls.',
    shortHint: 'Warm twilight · 1 Wisp after 6 PM',
  },
  {
    id: 'last_quarter',
    name: 'Last Quarter',
    glyph: '◐',
    col: '0D',
    isSpooky: false,
    wispBonus: 0,
    luckBonus: 0,
    cropBoostChance: 0,
    omen: 'Barn owls call back and forth across Willow Bend under the half-dark sky.',
    shortHint: 'Cool dusk · 1 Wisp after 6 PM',
  },
  {
    id: 'waning_crescent',
    name: 'Waning Crescent',
    glyph: '☾',
    col: '0E',
    isSpooky: false,
    wispBonus: 1,
    luckBonus: 0,
    cropBoostChance: 0,
    omen: 'A pale sliver bows toward the ridge — tomorrow night belongs to the Veil Moon.',
    shortHint: 'Veil Moon tomorrow · Extra dusk Wisp',
  },
];

/** Deterministic 8-day lunar cycle indexed by absolute day (0-based). */
export function moonPhaseFor(absday: number): MoonPhaseInfo {
  const idx = ((Math.floor(absday) % MOON_PHASES.length) + MOON_PHASES.length) % MOON_PHASES.length;
  return MOON_PHASES[idx];
}

/** Deterministic unit hash [0, 1) from string seed. */
export function spookyHash(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h % 10000) / 10000;
}

/** True when a watered crop receives an extra overnight growth surge under the Harvest Moon. */
export function shouldLunarBoostCrop(absday: number, coordKey: string): boolean {
  const phase = moonPhaseFor(absday);
  if (phase.cropBoostChance <= 0) return false;
  return spookyHash(`lunar-crop:${absday}:${coordKey}`) < phase.cropBoostChance;
}

// ---------------------------------------------------------------- Lantern Wisps
export interface LanternWisp {
  id: string;
  map: string;
  x: number;
  y: number;
  name: string;
  col: '0E' | '0C' | '0B';
}

export const WISP_START_MINUTE = 18 * 60; // 6:00 PM

/** Verified walkable open-ground anchor spots per outdoor map for dusk/night Lantern Wisps. */
export const WISP_ANCHORS: Record<string, readonly (readonly [number, number])[]> = {
  farm: [
    [9, 7],
    [17, 7],
    [25, 7],
    [33, 7],
    [41, 7],
  ],
  town: [
    [10, 8],
    [58, 8],
    [10, 14],
    [58, 17],
    [58, 20],
  ],
  woods: [
    [33, 9],
    [9, 15],
    [25, 15],
    [9, 18],
    [25, 18],
  ],
  mountain: [
    [25, 6],
    [33, 9],
    [33, 12],
    [25, 15],
    [17, 18],
  ],
  river: [
    [17, 6],
    [9, 9],
    [17, 12],
    [9, 15],
    [17, 18],
  ],
  ridge: [
    [17, 6],
    [17, 12],
    [49, 12],
    [49, 15],
    [25, 18],
  ],
  beach: [
    [9, 6],
    [41, 6],
    [41, 9],
    [25, 12],
    [17, 15],
  ],
  point: [
    [9, 6],
    [41, 6],
    [41, 9],
    [33, 12],
    [25, 15],
  ],
  grove: [
    [9, 6],
    [41, 6],
    [41, 9],
    [25, 15],
    [17, 18],
  ],
};

const WISP_KINDS: readonly { name: string; col: '0E' | '0C' | '0B' }[] = [
  { name: 'Violet Lantern Wisp', col: '0E' },
  { name: 'Mistlight Wisp', col: '0C' },
  { name: 'Willow-Fen Wisp', col: '0B' },
];

/** Deterministically spawn 1–3 dusk/night Lantern Wisps on outdoor maps after 6:00 PM. */
export function rollMapWisps(
  mapName: string,
  absday: number,
  minutes: number,
  weather: string,
): LanternWisp[] {
  if (minutes < WISP_START_MINUTE) return [];
  const anchors = WISP_ANCHORS[mapName];
  if (!anchors || anchors.length === 0) return [];
  const phase = moonPhaseFor(absday);
  const rainBonus = weather === 'Rain' || weather === 'Snow' ? 1 : 0;
  const count = Math.min(anchors.length, Math.min(3, 1 + phase.wispBonus + rainBonus));
  const start = Math.floor(spookyHash(`wisp-rot:${mapName}:${absday}`) * anchors.length);
  const out: LanternWisp[] = [];
  for (let i = 0; i < count; i++) {
    const [x, y] = anchors[(start + i * 2) % anchors.length];
    const kind = WISP_KINDS[(absday + i + mapName.length) % WISP_KINDS.length];
    out.push({
      id: `wisp:${mapName}:${absday}:${i}`,
      map: mapName,
      x,
      y,
      name: kind.name,
      col: kind.col,
    });
  }
  return out;
}

export const WISP_WHISPERS: readonly string[] = [
  'The wisp hums a lullaby your grandfather used to whistle while locking the barn.',
  'Warm lantern-light brushes your palm: "Water the dark furrows before the Harvest Moon crests."',
  'It circles your shoulder twice — you smell cedar smoke, damp moss, and baked apples.',
  'A soft chime trembles in the mist: "Seven small lanterns still burn beneath Willow Bend."',
  'The little ghost bows politely and points toward the lighthouse — a green lantern answers far out at sea.',
  'Its violet flame flickers like an old hearth ember, easing the ache right out of your boots.',
  'You hear distant anvil sparks on the breeze, though Hilde closed the forge hours ago.',
  'The wisp spells an old harvest rune in the cool air, then curls up like a sleepy firefly.',
  '"Mind the hollow stones on Floor 25," the glow seems to murmur, "they remember every footstep."',
  'A gentle chill smells of rain and duskbell petals; your pockets suddenly feel lighter and luckier.',
  'The wisp hovers by your elbow as if admiring the way your crops lean toward the moonlight.',
  'Somewhere in Cedar Hollow a wooden wind-chime answers the wisp’s silent note.',
  '"Brother Lucan leaves a candle in the belfry for every lost traveler," the ember sighs warmly.',
  'The pale light drifts through a fencepost without a sound, leaving a pinch of silver frost behind.',
  'It bobs happily when you step close — Brackenford’s ghosts have always favored kind farmers.',
  'A soft hum steadies your breathing; the night feels less lonely with a lantern friend nearby.',
];

export interface WispCommuneResult {
  staminaGain: number;
  fatigueDrop: number;
  whisper: string;
  gift: string | null;
}

export function wispCommuneOutcome(
  absday: number,
  wispId: string,
  season: number,
  hasWard: boolean,
): WispCommuneResult {
  const phase = moonPhaseFor(absday);
  const h = spookyHash(`commune:${wispId}`);
  const whisper = WISP_WHISPERS[Math.floor(h * WISP_WHISPERS.length) % WISP_WHISPERS.length];
  const staminaGain = hasWard ? 16 : 12;
  const fatigueDrop = hasWard ? 10 : 6;
  const giftRoll = spookyHash(`wisp-gift:${wispId}:${absday}`);
  const giftChance = phase.isSpooky ? 0.55 : hasWard ? 0.35 : 0.2;
  let gift: string | null = null;
  if (giftRoll < giftChance) {
    const pool =
      season === 2
        ? ['Duskbell Flower', 'Glowcap', 'Honey', 'Moonstone']
        : season === 3
          ? ['Frostwort', 'Moonstone', 'Medicinal Herb', 'Honey']
          : ['Duskbell Flower', 'Medicinal Herb', 'Honey', 'Moonstone'];
    gift = pool[Math.floor(spookyHash(`wisp-pick:${wispId}`) * pool.length) % pool.length];
  }
  return { staminaGain, fatigueDrop, whisper, gift };
}

// ---------------------------------------------------------------- Hollow Chapel Hearth Ward
export const HEARTH_WARD_COST = 200;

export function isFreeWardMoon(absday: number): boolean {
  return moonPhaseFor(absday).isSpooky;
}

export function hearthWardPrice(absday: number): number {
  return isFreeWardMoon(absday) ? 0 : HEARTH_WARD_COST;
}

// ---------------------------------------------------------------- Midnight Folklore & Spirit Radio
export interface MidnightBroadcast {
  title: string;
  speaker: string;
  lines: readonly string[];
}

export const MIDNIGHT_BROADCASTS: readonly MidnightBroadcast[] = [
  {
    title: 'The Green Skiff of Lighthouse Point',
    speaker: 'Spirit Radio 4:44',
    lines: [
      'Old harbor keepers say a skiff with a sea-green lantern still glides past Lighthouse Point on misty nights.',
      'Nobody knows who rows it, only that fish bite twice as eagerly wherever its wake touches shore.',
    ],
  },
  {
    title: 'The Whispering Well',
    speaker: 'Spirit Radio 4:44',
    lines: [
      'Toss a blossom into Beacon Hill’s spring at twilight and you may hear the Wellkeeper humming beneath the steam.',
      'They say she counts every seed planted in Brackenford — and remembers every promise kept.',
    ],
  },
  {
    title: 'Anvil Echoes in the Fog',
    speaker: 'Spirit Radio 4:44',
    lines: [
      'When Veil Moon fog rolls down Market Cross, folks swear they hear a phantom hammer ringing inside Hilde’s smithy.',
      'Hilde just laughs and leaves a mug of cider by the cold hearth for the old master smith.',
    ],
  },
  {
    title: 'The Lantern Pact of Willow Bend',
    speaker: 'Spirit Radio 4:44',
    lines: [
      'Long before roads reached the valley, seven small Hearthfolk carried ember-jars through winter drifts to guide lost sheep.',
      'Bring them fresh flour or warm loaves and they still lend unseen hands before sunrise.',
    ],
  },
  {
    title: 'Cursed Iron & Hollow Bells',
    speaker: 'Spirit Radio 4:44',
    lines: [
      'Deep below Mirewater Lake lie six ancient Fey tools bound in cold mist — heavy in the grip, hungry for patience.',
      'Carry them to Brother Lucan’s belfry booth, and ten nights of quiet bells will turn their gloom to silver grace.',
    ],
  },
  {
    title: 'Pumpkins on the Porch',
    speaker: 'Spirit Radio 4:44',
    lines: [
      'Farmers in the old hollow swore a ripe pumpkin left standing past dusk glows soft enough to guide wandering wisps home.',
      'Whether true or tall tale, Brackenford’s gourds always seem to grin a little wider in October mist.',
    ],
  },
  {
    title: 'The Midnight Tea Regulars',
    speaker: 'Spirit Radio 4:44',
    lines: [
      'Gideon always sets one extra teacup on the Inn counter when rain taps the leaded glass.',
      'By morning the cup is empty, the fire is neatly banked, and a single pressed duskbell lies beside the saucer.',
    ],
  },
  {
    title: 'Footprints on Mirewater Ice',
    speaker: 'Spirit Radio 4:44',
    lines: [
      'Every winter, when Mirewater Lake freezes solid, narrow bootprints appear leading straight to the island cavern.',
      'Curator says they match the boots of the valley’s first mapmaker — still checking his depth lines.',
    ],
  },
];

export function midnightBroadcastFor(absday: number): MidnightBroadcast {
  const idx = ((Math.floor(absday) % MIDNIGHT_BROADCASTS.length) + MIDNIGHT_BROADCASTS.length) % MIDNIGHT_BROADCASTS.length;
  return MIDNIGHT_BROADCASTS[idx];
}

export function sanitizeWispsCommuned(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(new Set(raw.filter((x): x is string => typeof x === 'string' && x.length <= 64))).slice(-24);
}
