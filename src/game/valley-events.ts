// Dynamic valley events & seasonal atmosphere for GLADE:
// Task 57: Seasonal meteor showers & Celestial museum exhibit
// Task 58: Pet personality quirks & weekly porch gifts
// Task 59: Pop-up evening micro-festivals (travelling troupe in Market Cross)
// Task 60: Dynamic valley weather events (post-storm disruptions & windfalls)

// ---------------------------------------------------------------- Task 57: Summer Meteor Showers
export const STAR_FRAGMENT_ITEMS = ['Starlight Shard', 'Comet Dust', 'Meteorite Ore'] as const;
export type StarFragmentItem = (typeof STAR_FRAGMENT_ITEMS)[number];

export interface StarRockSpawn {
  map: 'farm' | 'woods' | 'ridge';
  x: number;
  y: number;
  drop: StarFragmentItem;
}

export interface MeteorShowerState {
  lastNightDay: number; // absday of the night the shower occurred (-1 = none)
  activeDay: number; // morning absday when star rocks are active (-1 = none)
  rocks: Record<string, StarFragmentItem>; // "map:x,y" -> drop item
  dawnNoteShown: boolean;
}

export const emptyMeteorState = (): MeteorShowerState => ({
  lastNightDay: -1,
  activeDay: -1,
  rocks: {},
  dawnNoteShown: false,
});

/** Deterministic gate: clear Summer nights (season === 1, Sunny) occur 2-3 times per Summer. */
export function shouldMeteorShower(season: number, day: number, weather: string, year: number): boolean {
  if (season !== 1 || weather !== 'Sunny') return false;
  // Fixed sky windows shifted slightly per year so showers are predictable yet fresh
  const shift = (year - 1) % 3;
  const nights = [6 + shift, 17 + shift, 26 + (shift % 2)];
  return nights.includes(day);
}

const STAR_ROCK_SLOTS: readonly { map: 'farm' | 'woods' | 'ridge'; x: number; y: number }[] = [
  { map: 'farm', x: 14, y: 15 },
  { map: 'farm', x: 26, y: 17 },
  { map: 'farm', x: 38, y: 14 },
  { map: 'woods', x: 24, y: 8 },
  { map: 'woods', x: 34, y: 10 },
  { map: 'ridge', x: 22, y: 6 },
  { map: 'ridge', x: 34, y: 7 },
];

/** Deterministic 3–5 Star Rock spawns across farm and valley trails for the morning after a meteor shower. */
export function rollStarRocks(absday: number): StarRockSpawn[] {
  const count = 3 + (Math.abs(absday * 7 + 3) % 3); // 3..5 rocks
  const start = Math.abs(absday * 5) % STAR_ROCK_SLOTS.length;
  const out: StarRockSpawn[] = [];
  for (let i = 0; i < count; i++) {
    const slot = STAR_ROCK_SLOTS[(start + i * 2) % STAR_ROCK_SLOTS.length];
    const drop = STAR_FRAGMENT_ITEMS[(absday + i) % STAR_FRAGMENT_ITEMS.length];
    out.push({ map: slot.map, x: slot.x, y: slot.y, drop });
  }
  return out;
}

export function sanitizeMeteorState(raw: unknown): MeteorShowerState {
  const base = emptyMeteorState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<MeteorShowerState>;
  if (Number.isInteger(r.lastNightDay) && (r.lastNightDay as number) >= -1) base.lastNightDay = r.lastNightDay as number;
  if (Number.isInteger(r.activeDay) && (r.activeDay as number) >= -1) base.activeDay = r.activeDay as number;
  base.dawnNoteShown = r.dawnNoteShown === true;
  if (r.rocks && typeof r.rocks === 'object') {
    for (const [k, v] of Object.entries(r.rocks)) {
      if (typeof v === 'string' && (STAR_FRAGMENT_ITEMS as readonly string[]).includes(v) && /^(farm|woods|ridge):\d+,\d+$/.test(k)) {
        base.rocks[k] = v as StarFragmentItem;
      }
    }
  }
  return base;
}

// ---------------------------------------------------------------- Task 58: Pet Personality Quirks & Weekly Porch Gifts
export const PORCH_GIFT_ITEMS = ['Bluejay Feather', 'Luna Moth Wing', 'Shiny Pebble'] as const;
export type PorchGiftItem = (typeof PORCH_GIFT_ITEMS)[number];

export interface PetQuirk {
  pet: 'dog' | 'cat';
  label: string;
  text: string;
  reducedMotionText: string;
}

const DOG_QUIRKS: readonly { label: string; text: string; reduced: string }[] = [
  {
    label: 'Greets Rowan',
    text: 'trots over to the lane gate, tail thumping as Rowan walks past.',
    reduced: 'sits happily by the lane gate waiting to greet Rowan.',
  },
  {
    label: 'Dusk Fireflies',
    text: 'leaps softly at glowing dusk fireflies drifting over the clover.',
    reduced: 'watches quiet dusk fireflies hover above the clover.',
  },
  {
    label: 'Sunbeam Nap',
    text: 'curls in a bright patch of porch light, ears twitching at distant crows.',
    reduced: 'rests peacefully in a warm patch of porch light.',
  },
  {
    label: 'Mail Watch',
    text: 'sits upright beside the mailbox, sniffing the morning cedar breeze.',
    reduced: 'keeps quiet watch beside the farmhouse mailbox.',
  },
];

const CAT_QUIRKS: readonly { label: string; text: string; reduced: string }[] = [
  {
    label: 'Fence Perch',
    text: 'balances deftly along the fence rail, eyeing every fluttering moth.',
    reduced: 'perches neatly on the fence rail surveying the yard.',
  },
  {
    label: 'Hearth Prowl',
    text: 'stretches long on the warm porch step and purrs like a kettle.',
    reduced: 'curls softly on the warm porch step with a gentle purr.',
  },
  {
    label: 'Window Watch',
    text: 'bats gently at drifting petals outside the farmhouse windowsill.',
    reduced: 'gazes calmly at petals outside the farmhouse window.',
  },
  {
    label: 'Clover Stalk',
    text: 'crouches low in the tall clover, pouncing on dancing leaf shadows.',
    reduced: 'tucks neatly into the cool clover along the path.',
  },
];

export function dailyPetQuirk(pet: 'dog' | 'cat', absday: number, season: number, reducedMotion = false): PetQuirk {
  const pool = pet === 'dog' ? DOG_QUIRKS : CAT_QUIRKS;
  const pick = pool[Math.abs(absday * 3 + season * 5 + (pet === 'cat' ? 2 : 0)) % pool.length];
  return {
    pet,
    label: pick.label,
    text: reducedMotion ? pick.reduced : pick.text,
    reducedMotionText: pick.reduced,
  };
}

/** Weekly porch gift: eligible once every 7 days when a pet is present. */
export function rollWeeklyPorchGift(
  absday: number,
  lastPorchGiftWeek: number,
  hasCat: boolean,
  dogAff: number,
): { gift: PorchGiftItem; week: number } | null {
  const week = Math.floor(Math.max(0, absday) / 7);
  if (week <= lastPorchGiftWeek) return null;
  // Trigger on the 2nd+ day of a week if player has the cat or a friendly dog (>= 25 affection)
  if (!hasCat && dogAff < 25) return null;
  if (absday % 7 === 0 && absday === 0) return null;
  const gift = PORCH_GIFT_ITEMS[Math.abs(week * 5 + (hasCat ? 1 : 0)) % PORCH_GIFT_ITEMS.length];
  return { gift, week };
}

// ---------------------------------------------------------------- Task 59: Pop-up Evening Micro-Festivals
export type TroupeActId = 'stories' | 'lantern_dance' | 'cards';

export interface TravellingTroupeEvent {
  day: number;
  act: TroupeActId;
  title: string;
  intro: string;
  banter: readonly [string, string][];
  souvenir: { key: string; name: string; text: string };
  attended: boolean;
}

const TROUPE_ACTS: Record<TroupeActId, Omit<TravellingTroupeEvent, 'day' | 'attended'>> = {
  stories: {
    act: 'stories',
    title: 'Lantern-Side Storytelling',
    intro: 'A travelling troupe sets a crimson rug in Market Cross, sharing old songs of the coastal hills by warm brass lamps.',
    banter: [
      ['Odessa', 'Listen to that cadence — I’m sketching the storyteller’s cloak before the lamp burns low!'],
      ['Gideon', 'Nothing warms an evening square like a tall tale and a mug of spiced cider.'],
    ],
    souvenir: {
      key: 'troupe:stories',
      name: 'Troupe story ribbon',
      text: 'Tied by a wandering storyteller after an autumn-lamp tale in Market Cross.',
    },
  },
  lantern_dance: {
    act: 'lantern_dance',
    title: 'Paper-Lantern Circle Dance',
    intro: 'Fiddle notes drift across Market Cross as visiting dancers pass paper lanterns in a slow, glowing ring.',
    banter: [
      ['Hollis', 'Step left, turn right — see, even the shyest neighbors join once the lanterns swing!'],
      ['Tess', 'I’ve never seen the fountain look so bright after sundown.'],
    ],
    souvenir: {
      key: 'troupe:lantern_dance',
      name: 'Folded troupe lantern',
      text: 'A delicate amber paper lantern gifted at an evening square dance.',
    },
  },
  cards: {
    act: 'cards',
    title: 'Moonlight Hearth-Cards Round',
    intro: 'A sharp-eyed card-juggler deals brisk rounds of Brackenford Rummy under a string of travelling lamps.',
    banter: [
      ['Nico', 'Ha! Never bet your lucky lure against a travelling card-sharp — play for the laughs!'],
      ['Rowan', 'Good hand! Better company than staring at cold forge coals.'],
    ],
    souvenir: {
      key: 'troupe:cards',
      name: 'Gilded troupe trump card',
      text: 'A painted fox-and-lantern card won during a travelling troupe evening.',
    },
  },
};

const TROUPE_ACT_ORDER: readonly TroupeActId[] = ['stories', 'lantern_dance', 'cards'];

/** Deterministic low-chance evening troupe (~10% of non-festival, clear/cloudy evenings after Day 3). */
export function rollEveningTroupe(
  absday: number,
  weather: string,
  hasFixedFestival: boolean,
): TravellingTroupeEvent | null {
  if (hasFixedFestival || absday < 3) return null;
  if (weather === 'Typhoon' || weather === 'Blizzard' || weather === 'Rainy' || weather === 'Rain') return null;
  const h = Math.abs((absday * 2654435761) >>> 0) % 10;
  if (h !== 2) return null;
  const act = TROUPE_ACT_ORDER[Math.floor(absday / 7) % TROUPE_ACT_ORDER.length];
  return {
    day: absday,
    ...TROUPE_ACTS[act],
    attended: false,
  };
}

export function isTroupeActiveNow(ev: TravellingTroupeEvent | null, absday: number, minutes: number): boolean {
  if (!ev || ev.day !== absday) return false;
  return minutes >= 18 * 60 && minutes < 22 * 60; // 6:00 PM – 10:00 PM
}

export function sanitizeEveningTroupe(raw: unknown, today: number): TravellingTroupeEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<TravellingTroupeEvent>;
  if (r.day !== today) return null;
  if (typeof r.act !== 'string' || !(r.act in TROUPE_ACTS)) return null;
  const def = TROUPE_ACTS[r.act as TroupeActId];
  return { day: today, ...def, attended: r.attended === true };
}

// ---------------------------------------------------------------- Task 60: Dynamic Valley Weather Events
export type WeatherEventKind = 'washed_bridge' | 'rare_peddler' | 'lost_keepsake';

export interface ValleyWeatherEvent {
  id: string;
  kind: WeatherEventKind;
  startDay: number;
  expiresDay: number;
  map: 'river' | 'town' | 'point';
  title: string;
  planLine: string;
  desc: string;
  needLumber?: number;
  needStone?: number;
  rewardGold: number;
  rewardItem: string;
  resolved: boolean;
}

export function rollPostStormEvent(
  prevWeather: string,
  todayWeather: string,
  absday: number,
  season: number,
): ValleyWeatherEvent | null {
  const wasStormy = prevWeather === 'Typhoon' || prevWeather === 'Blizzard' || prevWeather === 'Rainy' || prevWeather === 'Rain';
  if (!wasStormy || todayWeather === 'Typhoon' || todayWeather === 'Blizzard') return null;
  const kinds: WeatherEventKind[] =
    prevWeather === 'Typhoon' || prevWeather === 'Blizzard'
      ? ['washed_bridge', 'rare_peddler', 'lost_keepsake']
      : ['rare_peddler', 'lost_keepsake', 'washed_bridge'];
  // Rainy mornings trigger a weather event ~1/3 of the time; severe storms always trigger
  if ((prevWeather === 'Rainy' || prevWeather === 'Rain') && absday % 3 !== 1) return null;
  const kind = kinds[Math.abs(absday + season) % kinds.length];
  if (kind === 'washed_bridge') {
    return {
      id: `we:${absday}:washed_bridge`,
      kind,
      startDay: absday,
      expiresDay: absday + 2,
      map: 'river',
      title: 'Storm-Washed Footbridge',
      planLine: 'Willow Bend footbridge planks washed loose (4 Lumber, 2 Stone)',
      desc: 'High runoff loosened planks along the Willow Bend footbridge. Bring 4 Lumber and 2 Stone to shore it up for Ingrid.',
      needLumber: 4,
      needStone: 2,
      rewardGold: 260,
      rewardItem: 'Mending Tonic',
      resolved: false,
    };
  }
  if (kind === 'rare_peddler') {
    const seasonalSeed =
      season === 0 ? 'Cabbage Seeds' : season === 1 ? 'Pineapple Seeds' : season === 2 ? 'Sweet Potato Seeds' : 'Rosecap Flower Seeds';
    return {
      id: `we:${absday}:rare_peddler`,
      kind,
      startDay: absday,
      expiresDay: absday + 1,
      map: 'town',
      title: 'Gale-Blown Rare-Seed Peddler',
      planLine: 'A windblown seed peddler sheltered in Market Cross today',
      desc: 'High winds drove a coastal seed peddler into Market Cross with a bargain pouch of rare valley seeds!',
      rewardGold: 120,
      rewardItem: seasonalSeed,
      resolved: false,
    };
  }
  return {
    id: `we:${absday}:lost_keepsake`,
    kind,
    startDay: absday,
    expiresDay: absday + 2,
    map: 'point',
    title: 'Storm-Swept Keepsake Detour',
    planLine: 'Storm surf uncovered a brass compass box at Lighthouse Point',
    desc: 'Heavy surf washed an antique brass keepsake box onto Lighthouse Point. Return it to Ambrose for a reward.',
    rewardGold: 220,
    rewardItem: 'Herb Tea',
    resolved: false,
  };
}

export function sanitizeWeatherEvent(raw: unknown, today: number): ValleyWeatherEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<ValleyWeatherEvent>;
  if (typeof r.id !== 'string' || typeof r.title !== 'string' || typeof r.planLine !== 'string') return null;
  if (r.kind !== 'washed_bridge' && r.kind !== 'rare_peddler' && r.kind !== 'lost_keepsake') return null;
  if (r.map !== 'river' && r.map !== 'town' && r.map !== 'point') return null;
  if (!Number.isInteger(r.startDay) || !Number.isInteger(r.expiresDay) || (r.expiresDay as number) < today) return null;
  return {
    id: r.id,
    kind: r.kind,
    startDay: r.startDay as number,
    expiresDay: r.expiresDay as number,
    map: r.map,
    title: r.title.slice(0, 60),
    planLine: r.planLine.slice(0, 90),
    desc: typeof r.desc === 'string' ? r.desc.slice(0, 180) : r.planLine.slice(0, 180),
    needLumber: Number.isInteger(r.needLumber) ? r.needLumber : undefined,
    needStone: Number.isInteger(r.needStone) ? r.needStone : undefined,
    rewardGold: Number.isInteger(r.rewardGold) && (r.rewardGold as number) >= 0 ? (r.rewardGold as number) : 150,
    rewardItem: typeof r.rewardItem === 'string' && r.rewardItem ? r.rewardItem : 'Herb Tea',
    resolved: r.resolved === true,
  };
}
