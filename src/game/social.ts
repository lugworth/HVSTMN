// Social, family, outing, dinner, tea counter, winter stamp-printing and reactive NPC helpers for GLADE
// Covers mechanics tasks 02, 06, 08, 43, 47, 48 and feature G11 (reactive dialogue & winter coats).

// ---------------------------------------------------------------- Task 02: Short outings with villagers
export interface OutingDef {
  id: string;
  npc: string;
  title: string;
  where: string;
  minFriend: number;
  hours: readonly [number, number];
  seasons?: readonly number[];
  sunnyOnly?: boolean;
  minutes: number;
  dialogue: readonly [string, string][];
  bonusItem?: string;
  bonusText: string;
  memory: string;
}

export const OUTING_COOLDOWN_DAYS = 7;

export const OUTINGS: readonly OutingDef[] = [
  {
    id: 'rowan_walk',
    npc: 'Rowan',
    title: 'Walk along the misty Ironwood ridge',
    where: 'Ironwood Grove',
    minFriend: 20,
    hours: [10, 16],
    sunnyOnly: true,
    minutes: 10,
    dialogue: [
      ['Rowan', 'Good to step out of the cinder-smoke for ten minutes. See how the creek mist clings to that iron-veined boulder?'],
      ['Rowan', 'Hilde swears the old ridge remembers every hammer struck here. Pocket this stray copper seam I pried out by the hollow.'],
    ],
    bonusItem: 'Copper',
    bonusText: 'Rowan handed you a chunk of Copper he pocketed along the misty ridge.',
    memory: 'Took a quiet lantern-lit walk with Rowan along the misty Ironwood ridge.',
  },
  {
    id: 'nico_fish',
    npc: 'Nico',
    title: 'Cast a line off the fog-draped pier',
    where: 'Brackenford Beach',
    minFriend: 20,
    hours: [10, 17],
    seasons: [1],
    minutes: 10,
    dialogue: [
      ['Nico', 'Ten minutes by the dark tide beats an hour of sweeping the lodge. Watch the sea-foam curl like ghosts around the pilings.'],
      ['Nico', 'Ha! A tug already — you take this one, farmer. Good company draws the shy shoals up from the deep.'],
    ],
    bonusItem: 'Medium Fish',
    bonusText: 'Nico tossed a silvery Medium Fish into your rucksack.',
    memory: 'Shared a brisk tide-watch and fishing session with Nico off Brackenford pier.',
  },
  {
    id: 'felix_fish',
    npc: 'Felix',
    title: 'Ten minutes by haunted Willow Bend',
    where: 'Willow Bend',
    minFriend: 20,
    hours: [10, 17],
    minutes: 10,
    dialogue: [
      ['Felix', 'I like listening to the river eddies whisper under the weeping willows. Makes a heavy week feel weightless.'],
      ['Felix', 'Thanks for walking out with me — keep this river catch for your candlelit supper.'],
    ],
    bonusItem: 'Small Fish',
    bonusText: 'Felix shared a fresh Small Fish from the shadowy bend.',
    memory: 'Spent ten quiet minutes fishing with Felix beneath the whispering willows at Willow Bend.',
  },
];

export function outingFor(
  npc: string,
  ctx: { friend: number; minutes: number; season: number; weather: string; absday: number; lastDone: Record<string, number>; festival: boolean },
): OutingDef | null {
  if (ctx.festival) return null;
  const def = OUTINGS.find((o) => o.npc === npc);
  if (!def) return null;
  if (ctx.friend < def.minFriend) return null;
  if (ctx.minutes < def.hours[0] * 60 || ctx.minutes >= def.hours[1] * 60) return null;
  if (def.seasons && !def.seasons.includes(ctx.season)) return null;
  if (def.sunnyOnly && ctx.weather !== 'Sunny') return null;
  const last = ctx.lastDone[def.id];
  if (last !== undefined && ctx.absday - last < OUTING_COOLDOWN_DAYS) return null;
  return def;
}

// ---------------------------------------------------------------- Task 06: Invite people to dinner
export const DINNER_MIN_FRIEND = 20;

export interface DinnerExchange {
  pair: readonly [string, string];
  lines: readonly [string, string][];
}

export const DINNER_EXCHANGES: readonly DinnerExchange[] = [
  {
    pair: ['Hilde', 'Rowan'],
    lines: [
      ['Hilde', 'Hmph. Even Rowan sits up straight when the hearth candles are lit for homemade supper.'],
      ['Rowan', 'Careful, Granddad — you’re one spoonful away from admitting this cottage wards off the autumn chill.'],
    ],
  },
  {
    pair: ['Gideon', 'Ingrid'],
    lines: [
      ['Gideon', 'Funny sitting on this side of the candlelight for once, Ingrid!'],
      ['Ingrid', 'Stouter oak in this table than the tavern’s, too. Good bones in this farmhouse, both of you.'],
    ],
  },
  {
    pair: ['Odessa', 'Silas'],
    lines: [
      ['Odessa', 'Dad brought his moon-herb ledger to supper again — I caught him sketching moth wings on the napkin.'],
      ['Silas', 'Only because this seasoning tastes like night-picked ridge thyme!'],
    ],
  },
  {
    pair: ['Rosalind', 'Tess'],
    lines: [
      ['Tess', 'Tell me your charm — how does this kitchen smell like spiced cider even after dusk chores?'],
      ['Rosalind', 'Warm embers, honest roots, and kindred spirits, Tess. Mostly kindred spirits.'],
    ],
  },
  {
    pair: ['Corin', 'Elspeth'],
    lines: [
      ['Corin', 'Next moon-turn we’re bringing a cobwebbed bottle from the deep cellar to pair with your cauldron.'],
      ['Elspeth', 'Pay him no mind — he just loves a candlelit supper with good neighbors.'],
    ],
  },
  {
    pair: ['Dr. Sayer', 'Margit'],
    lines: [
      ['Dr. Sayer', 'A restorative, hearth-warmed supper! Better than half the tinctures in my apothecary cabinet.'],
      ['Margit', 'Doctor, you promised no tonic talk once the supper candles were lit!'],
    ],
  },
  {
    pair: ['Dennis', 'Juniper'],
    lines: [
      ['Juniper', 'No midnight-rooster folklore for five whole minutes, Dennis!'],
      ['Dennis', 'Fine, fine — though our hens would envy how cozy these lantern-lit rafters are.'],
    ],
  },
  {
    pair: ['Felix', 'Nico'],
    lines: [
      ['Nico', 'See, Felix? Crackling hearth, brimming plates — beats cold fog-camp rations every time.'],
      ['Felix', 'You’re right. Nothing keeps the hollow’s mist at bay like supper with friends.'],
    ],
  },
];

export function dinnerPairLines(a: string, b: string, dish: string): [string, string][] {
  const sorted = [a, b].sort();
  const match = DINNER_EXCHANGES.find((e) => e.pair[0] === sorted[0] && e.pair[1] === sorted[1]);
  if (match) return match.lines.map(([w, t]) => [w, t]);
  return [
    [a, `It’s a rare charm gathering by candlelight over ${dish}. Doesn’t happen half enough in a misty season!`],
    [b, `Agreed — ${a} and I were saying down the lantern lane how warm and welcoming your homestead feels.`],
  ];
}

export function dinnerDishReaction(npc: string, dish: string, pref: 'love' | 'like' | 'neutral' | 'hate'): { line: string; pts: number } {
  if (pref === 'love') return { line: `${dish}?! You conjured my absolute favorite! Seconds, if the cauldron allows!`, pts: 8 };
  if (pref === 'like') return { line: `Mmm, this ${dish} warms right down to the bones. Thank you!`, pts: 5 };
  if (pref === 'hate') return { line: `Oh... ${dish} isn't quite my brew, though I’m grateful for a seat by your hearth.`, pts: 1 };
  return { line: `A hearty plate of ${dish} by candlelight — thank you for cooking for us.`, pts: 3 };
}

// ---------------------------------------------------------------- Task 08: Child's interests over seasons
export type ChildInterest = 'fishing' | 'gardening' | 'history' | 'foraging' | 'smithing';

export const CHILD_INTEREST_LABELS: Record<ChildInterest, string> = {
  fishing: 'river & sea life',
  gardening: 'seeds & growing things',
  history: 'old valley relics',
  foraging: 'wild plants & flowers',
  smithing: 'stones & metalwork',
};

export interface ChildState {
  points: Record<ChildInterest, number>;
  shown_day: number;
  scenes: string[];
}

export const emptyChildState = (): ChildState => ({
  points: { fishing: 0, gardening: 0, history: 0, foraging: 0, smithing: 0 },
  shown_day: -1,
  scenes: [],
});

export function sanitizeChildState(raw: unknown): ChildState {
  const base = emptyChildState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<ChildState>;
  if (r.points && typeof r.points === 'object') {
    for (const k of Object.keys(base.points) as ChildInterest[]) {
      const v = Number((r.points as Record<string, unknown>)[k]);
      if (Number.isFinite(v) && v >= 0) base.points[k] = Math.min(999, Math.floor(v));
    }
  }
  if (Number.isInteger(r.shown_day)) base.shown_day = r.shown_day as number;
  if (Array.isArray(r.scenes)) base.scenes = [...new Set(r.scenes.filter((s): s is string => typeof s === 'string'))];
  return base;
}

export function classifyChildItem(item: string, category?: string): ChildInterest | null {
  if (item.endsWith(' Seeds')) return 'gardening';
  if (category === 'fish') return 'fishing';
  if (category === 'relic') return 'history';
  if (category === 'ore') return 'smithing';
  if (category === 'forage' || category === 'crop') return 'foraging';
  return null;
}

export function childShowLine(childName: string, item: string, interest: ChildInterest): string {
  const lines: Record<ChildInterest, string> = {
    fishing: `${childName} stares wide-eyed at the ${item}. "Whoa! Did the river-mist swirl when you pulled it from the dark water?"`,
    gardening: `${childName} shakes the ${item} packet gently. "Listen! They whisper! Can we plant one under the Harvest Moon?"`,
    history: `${childName} traces the ancient marks on the ${item}. "Old hollow-folk carved this long before us! What spell was it for?"`,
    foraging: `${childName} sniffs the ${item} curiously. "Smells like pine smoke and twilight! Let’s press one in the almanac."`,
    smithing: `${childName} taps the ${item} with a knuckle. "It hums like bell-iron — just like what Rowan tempers at the forge!"`,
  };
  return lines[interest];
}

export function topChildInterests(state: ChildState): ChildInterest[] {
  return (Object.entries(state.points) as [ChildInterest, number][])
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([k]) => k);
}

export function childMilestoneScene(
  childName: string,
  childDays: number,
  state: ChildState,
): { id: string; text: string } | null {
  const top = topChildInterests(state);
  if (!top.length) return null;
  const lead = top[0];
  if (childDays >= 15 && !state.scenes.includes(`early:${lead}`)) {
    const early: Record<ChildInterest, string> = {
      fishing: `${childName} tied a hazel twig to silver yarn and is "casting" off the hearth rug. "I’m catching a lantern-lit willow chub!"`,
      gardening: `${childName} lined three sprouting beans along the moonlit windowsill and whispers goodnight to them every evening.`,
      history: `${childName} arranged river pebbles and candle-stubs like a miniature Hollow Museum wing, each with a charcoal label.`,
      foraging: `${childName} pressed moon-clover and dusk petals between spare almanac pages to show you by lamplight.`,
      smithing: `${childName} has been tapping oak blocks in the steady, echoing cadence of Hilde’s midnight anvil.`,
    };
    return { id: `early:${lead}`, text: early[lead] };
  }
  if (childDays >= 45 && !state.scenes.includes(`season:${lead}`)) {
    const second = top[1] ? ` and still asks about ${CHILD_INTEREST_LABELS[top[1]]} too` : '';
    const seasoned: Record<ChildInterest, string> = {
      fishing: `${childName} has grown tall enough to tie a real hook knot and reads twilight river ripples like an old ferryman${second}.`,
      gardening: `${childName} kept a whole moon-cycle chart of mist, rain, and sprouting nights${second}. "Next spring I want my own lantern-row!"`,
      history: `${childName} copied ghost-folklore from the Curator and drew a charcoal map of Brackenford’s buried ruins${second}.`,
      foraging: `${childName} can now name every twilight herb on Beacon Hill by leaf silhouette alone${second}.`,
      smithing: `${childName} sketched a warded copper watering-can spout and asked Rowan how to temper moon-iron${second}.`,
    };
    return { id: `season:${lead}`, text: seasoned[lead] };
  }
  return null;
}

// ---------------------------------------------------------------- Task 43: Rainy-night coffee or tea counter
export const TEA_HOURS = [18, 22] as const;
export const TEA_INGREDIENTS = [
  { id: 'tea_leaf', name: 'Steeped Tea Leaf', item: 'Relaxation Tea Leaves' },
  { id: 'roast_bean', name: 'Dark Roast Bean', item: 'Medicinal Herb' },
  { id: 'wild_honey', name: 'Clover Honey', item: 'Honey' },
  { id: 'warm_milk', name: 'Steamed Milk', item: 'Milk' },
] as const;

export type TeaIngId = (typeof TEA_INGREDIENTS)[number]['id'];

export interface TeaDrink {
  id: string;
  name: string;
  recipe: readonly [TeaIngId, TeaIngId];
  desc: string;
}

export const TEA_DRINKS: readonly TeaDrink[] = [
  { id: 'honey_tea', name: 'Honey Herbal Tea', recipe: ['tea_leaf', 'wild_honey'], desc: 'Soothing steep sweetened with honey.' },
  { id: 'milk_tea', name: 'Velvet Milk Tea', recipe: ['tea_leaf', 'warm_milk'], desc: 'Warm tea mellowed with steamed milk.' },
  { id: 'cafe_au_lait', name: 'Rainy-Night Latte', recipe: ['roast_bean', 'warm_milk'], desc: 'Rich dark roast folded into warm milk.' },
  { id: 'honey_roast', name: 'Amber Honey Coffee', recipe: ['roast_bean', 'wild_honey'], desc: 'Brisk roast with a bright drop of honey.' },
];

export interface TeaRegular {
  npc: string;
  drinkId: string;
  orderLine: string;
  chapters: readonly string[];
}

export const TEA_REGULARS: readonly TeaRegular[] = [
  {
    npc: 'Rowan',
    drinkId: 'cafe_au_lait',
    orderLine: 'Rain hissed on the forge chimney like a restless spirit all dusk. Something dark and velvety — a Rainy-Night Latte?',
    chapters: [
      'When I first reached Brackenford Hollow, I thought I’d leave before the first Veil Moon. Then Hilde handed me crooked tongs and dared me to tame them.',
      'Funny thing — I still hang that crooked hammer above the cold hearth. Reminds me even haunted iron can be reshaped.',
      'Thanks for keeping the kettle warm on stormy nights. Between your lantern-lit fields and the forge, this hollow finally feels like home.',
    ],
  },
  {
    npc: 'Odessa',
    drinkId: 'honey_tea',
    orderLine: 'I latched the archive shutters before the mist rolled in. A steaming Honey Herbal Tea would suit my folklore notes.',
    chapters: [
      'I’ve been transcribing Brackenford’s black-bound almanacs. Thirty years ago, a lantern-storm washed out Willow Bend on almost this exact night.',
      'In the margins of the 1898 grimoire, someone pressed a Duskbell petal and wrote "sow beneath the Harvest Moon." Old valley-folk knew their secrets.',
      'I’m binding a new Hollow Chronicle this year — and your moonlit farm already fills half a chapter.',
    ],
  },
  {
    npc: 'Margit',
    drinkId: 'milk_tea',
    orderLine: 'Long shift at the apothecary with everyone catching hollow-chills. Could you steep a Velvet Milk Tea?',
    chapters: [
      'Folk think Dr. Sayer never rests, but on stormy nights he secretly sorts dried bellflower jars by candlelight to quiet his thoughts.',
      'Grandmother Edith always brewed warm milk tea whenever thunder rattled the chapel bell. One sip and the night shadows feel friendly.',
      'You’ve got a healer’s touch behind this counter, friend. Gideon ought to carve your name on the slate.',
    ],
  },
  {
    npc: 'Ingrid',
    drinkId: 'honey_roast',
    orderLine: 'Nothing beats the scent of rain-soaked cedar — except an Amber Honey Coffee after raising timber in the fog.',
    chapters: [
      'Every barn and bridge in this hollow hides a little ward-notch I carve beneath the sill beam — wishing the roof ten dry winters.',
      'My father taught me to listen to a midnight gale from inside a house you framed. If the rafters stay quiet, the spirits approve.',
      'Next clear morning, stop by the workshop. Watching your homestead glow across the mist has been my proudest work.',
    ],
  },
];

export function matchTeaDrink(a: TeaIngId, b: TeaIngId): TeaDrink | null {
  return TEA_DRINKS.find((d) => (d.recipe[0] === a && d.recipe[1] === b) || (d.recipe[0] === b && d.recipe[1] === a)) ?? null;
}

export function teaRegularFor(absday: number): TeaRegular {
  const week = Math.floor(absday / 7);
  return TEA_REGULARS[week % TEA_REGULARS.length];
}

// ---------------------------------------------------------------- Task 47: Family routines at home
export interface SpouseRoutine {
  day: number;
  kind: 'breakfast' | 'flowers' | 'outing';
  text: string;
  gift: string | null;
  claimed: boolean;
  note: string | null;
  awayHours?: [number, number];
}

export function rollSpouseRoutine(spouse: string, day: number, season: number, weather: string): SpouseRoutine {
  if (weather === 'Rain' || weather === 'Typhoon' || weather === 'Blizzard') {
    const dish = weather === 'Blizzard' ? 'Hot Milk' : season === 2 ? 'Stew' : 'Omelet';
    return {
      day,
      kind: 'breakfast',
      text: `${spouse} cooked a warm rainy-day breakfast (${dish}) and set a plate on the table for you.`,
      gift: dish,
      claimed: false,
      note: `${spouse}'s note: "Stay dry out there! Left a hot ${dish} on the table."`,
    };
  }
  if ((season === 0 || season === 1) && day % 2 === 0) {
    const flower = season === 0 ? 'Duskbell Flower' : 'Rosecap Flower';
    return {
      day,
      kind: 'flowers',
      text: `${spouse} tended the porch blooms this morning and tucked a fresh ${flower} by the vase.`,
      gift: flower,
      claimed: false,
      note: `${spouse}'s note: "The porch bed was thriving today — set a fresh ${flower} aside for you."`,
    };
  }
  return {
    day,
    kind: 'outing',
    text: `${spouse} left a note on the table before heading into town for afternoon errands (12 PM – 4 PM).`,
    gift: null,
    claimed: true,
    note: `${spouse}'s note: "Popped into Market Cross to chat with neighbors — back before supper!"`,
    awayHours: [12, 16],
  };
}

export function sanitizeSpouseRoutine(raw: unknown): SpouseRoutine | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<SpouseRoutine>;
  if (!Number.isInteger(r.day) || (r.kind !== 'breakfast' && r.kind !== 'flowers' && r.kind !== 'outing') || typeof r.text !== 'string') {
    return null;
  }
  return {
    day: r.day as number,
    kind: r.kind,
    text: r.text.slice(0, 140),
    gift: typeof r.gift === 'string' ? r.gift : null,
    claimed: Boolean(r.claimed),
    note: typeof r.note === 'string' ? r.note.slice(0, 140) : null,
    awayHours: Array.isArray(r.awayHours) && r.awayHours.length === 2 ? [Number(r.awayHours[0]), Number(r.awayHours[1])] : undefined,
  };
}

// ---------------------------------------------------------------- Task 48: Indoor winter hobby — Stamp-printing bench
export const STAMP_MARKS = [
  { glyph: '▲', name: 'Peak' },
  { glyph: '◉', name: 'Sun' },
  { glyph: '≈', name: 'River' },
  { glyph: '✿', name: 'Blossom' },
  { glyph: '✦', name: 'Star' },
  { glyph: '⌂', name: 'Hearth' },
  { glyph: '♦', name: 'Gem' },
  { glyph: '♣', name: 'Pine' },
] as const;

export const STAMP_INKS = [
  { col: '0C', name: 'Frost Cyan' },
  { col: '09', name: 'Ochre Gold' },
  { col: '0A', name: 'Berry Rose' },
  { col: '0B', name: 'Pine Green' },
  { col: '07', name: 'Chalk White' },
] as const;

export interface StampPrint {
  marks: string;
  ink: string;
  title: string;
  day: number;
}

export function composeStampPrint(markIndices: number[], inkIndex: number, day: number): StampPrint {
  const picked = markIndices.slice(0, 3).map((i) => STAMP_MARKS[Math.abs(i) % STAMP_MARKS.length]);
  const ink = STAMP_INKS[Math.abs(inkIndex) % STAMP_INKS.length];
  const marks = picked.map((m) => m.glyph).join(' ');
  const title = picked.map((m) => m.name).join(' & ');
  return { marks, ink: ink.col, title: `${title} Print`, day };
}

export function sanitizeStampPrint(raw: unknown): StampPrint | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<StampPrint>;
  if (typeof r.marks !== 'string' || typeof r.ink !== 'string' || typeof r.title !== 'string' || !Number.isInteger(r.day)) return null;
  return { marks: r.marks.slice(0, 12), ink: r.ink.slice(0, 4), title: r.title.slice(0, 40), day: r.day as number };
}

// ---------------------------------------------------------------- G11: Reactive NPC dialogue & winter coats
export function reactiveNpcLine(
  npc: string,
  ctx: { weather: string; season: number; married: string | null; recentFestWin: boolean; lastGift?: string | null },
): string | null {
  if (ctx.weather === 'Typhoon') {
    return `${npc === 'Ingrid' ? 'Every shutter barred and warded!' : 'The hollow winds are howling like banshees!'} Don't risk your crops in a gale like this.`;
  }
  if (ctx.weather === 'Blizzard') {
    return 'Pull your cloak collar high — this phantom blizzard bites straight through wool.';
  }
  if (ctx.weather === 'Rain') {
    if (npc === 'Rowan') return 'Rain hisses on the forge roof like ghosts in the flue. Saves you hauling the watering can, at least.';
    if (npc === 'Silas') return 'Rain coaxes pale mushrooms up in Cedar Hollow overnight — prime weather for my twilight notes.';
    if (npc === 'Nico') return 'Storm-dark surf always wakes the deep ocean fish. Good day for a stout rod and a lantern.';
    return 'Nothing like silver rain to hush the hollow, rest your fields, and brim the barrels.';
  }
  if (ctx.weather === 'Snow' || ctx.season === 3) {
    if (npc === 'Gideon') return 'Snow’s drifting softly across Market Cross. Step into the candlelit inn anytime for a hot mug!';
    if (npc === 'Odessa') return 'Winter hush makes the whole hollow feel like an old illustrated ghost-tale.';
    if (npc === 'Hilde') return 'Frost air tempers blade-iron cleanest. Keep your cloak fastened tight.';
    return 'Crisp frost-mist over Brackenford Hollow — fine weather for hearth-crafts and deep mine delves.';
  }
  if (ctx.recentFestWin) {
    return 'Everyone round the square’s lanterns is still cheering your festival triumph! Splendidly earned!';
  }
  if (ctx.lastGift) {
    return `I’m still smiling over that ${ctx.lastGift} you gifted me earlier — warm as a pocket-lantern on a misty eve.`;
  }
  if (ctx.married && ctx.married !== npc && ctx.season === 0) {
    return `Spring mist suits you and ${ctx.married}! Your farmhouse windows glow warmer every twilight.`;
  }
  return null;
}
