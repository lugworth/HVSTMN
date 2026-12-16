import { CASK_KINDS, AGE_TIERS, salePrice } from './cask-rack';
import type { CaskKind } from './cask-rack';
import { HYBRIDS,FARM_PIECES, SAPLING, SAPLING_PRICE } from './farm-works';
// Auto-generated exact constants from hrvstmn.py

export const PALETTE: Record<string, string> = {
  "00": "000000",
  "01": "404040",
  "02": "606060",
  "03": "808080",
  "04": "c0c0c0",
  "05": "d0d0d0",
  "06": "e0e0e0",
  "07": "ffffff",
  "08": "ff0000",
  "09": "ff9900",
  "0A": "ff0099",
  "0B": "33ff00",
  "0C": "00ffff",
  "0D": "0066ff",
  "0E": "cc00ff",
  "0F": "3300ff"
};

export const SECS_PER_10MIN = 6.0;
/**
 * Day pace (mechanics task 52): real seconds per 10 in-game minutes. Normal is SECS_PER_10MIN;
 * the slower paces only stretch the clock, so the 5 PM pickup, shop hours and festivals stay on
 * in-game time. A per-browser preference (PACE_KEY), not part of the farm's save.
 */
export const DAY_PACES = {
  normal: { label: 'Normal', secs: SECS_PER_10MIN },
  relaxed: { label: 'Relaxed', secs: SECS_PER_10MIN * 1.5 },
  unhurried: { label: 'Unhurried', secs: SECS_PER_10MIN * 2 },
} as const;
export type DayPace = keyof typeof DAY_PACES;
export const PACE_KEY = 'hrvstmn-pace';
export const SAVE_KEY = "hrvstmn-save";

export const SEASONS = ["Spring", "Summer", "Fall", "Winter"] as const;
export type Season = typeof SEASONS[number];

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export const SEASON_COL: Record<string, string> = {
  "Spring": "0A",
  "Summer": "0B",
  "Fall": "09",
  "Winter": "0C"
};

export const WEATHER_COL: Record<string, string> = {
  "Sunny": "09",
  "Rain": "0D",
  "Snow": "07"
};

export type CropDef = [season: string, seedPrice: number, daysToGrow: number, regrowDays: number, sellPrice: number, glyph: string, color: string];
export const CROPS: Record<string, any> = {
  "Turnip": [
    "Spring",
    120,
    4,
    0,
    60,
    "o",
    "07"
  ],
  "Potato": [
    "Spring",
    150,
    7,
    0,
    80,
    "o",
    "09"
  ],
  "Cucumber": [
    "Spring",
    200,
    9,
    5,
    60,
    "j",
    "0B"
  ],
  "Strawberry": [
    "Spring",
    150,
    8,
    2,
    30,
    "*",
    "08"
  ],
  "Cabbage": [
    "Spring",
    500,
    14,
    0,
    250,
    "Q",
    "0B"
  ],
  "Tomato": [
    "Summer",
    200,
    9,
    3,
    60,
    "*",
    "08"
  ],
  "Corn": [
    "Summer",
    300,
    14,
    3,
    100,
    "Y",
    "09"
  ],
  "Onion": [
    "Summer",
    150,
    7,
    0,
    80,
    "o",
    "0E"
  ],
  "Pumpkin": [
    "Summer",
    500,
    14,
    0,
    250,
    "O",
    "09"
  ],
  "Pineapple": [
    "Summer",
    1000,
    20,
    5,
    500,
    "A",
    "09"
  ],
  "Eggplant": [
    "Fall",
    120,
    9,
    3,
    80,
    "d",
    "0E"
  ],
  "Carrot": [
    "Fall",
    300,
    7,
    0,
    120,
    "v",
    "09"
  ],
  "Sweet Potato": [
    "Fall",
    300,
    5,
    2,
    120,
    "o",
    "0A"
  ],
  "Green Pepper": [
    "Fall",
    150,
    7,
    2,
    40,
    "j",
    "0B"
  ],
  "Spinach": [
    "Fall",
    200,
    5,
    0,
    80,
    "w",
    "0B"
  ]
};

export const FORAGE: Record<string, string[]> = {
  "Spring": [
    "Bamboo Shoot",
    "Medicinal Herb",
    "Duskbell Flower",
    "Pinwheel Daisy"
  ],
  "Summer": [
    "Redroot",
    "Rosecap Flower",
    "Wild Grape",
    "Medicinal Herb"
  ],
  "Fall": [
    "Mushroom",
    "Truffle",
    "Wild Grape",
    "Redroot"
  ],
  "Winter": [
    "Bluewort"
  ]
};

export const FORAGE_GLYPH: Record<string, any> = {
  "Bamboo Shoot": [
    "!",
    "0B"
  ],
  "Medicinal Herb": [
    "\"",
    "0B"
  ],
  "Duskbell Flower": [
    "*",
    "0C"
  ],
  "Pinwheel Daisy": [
    "*",
    "0A"
  ],
  "Redroot": [
    "\"",
    "08"
  ],
  "Rosecap Flower": [
    "*",
    "0E"
  ],
  "Wild Grape": [
    "%",
    "0E"
  ],
  "Mushroom": [
    "m",
    "09"
  ],
  "Truffle": [
    "m",
    "04"
  ],
  "Bluewort": [
    "\"",
    "0D"
  ]
};

export type ItemDef = [sellPrice: number, stamina: number, category: string];
export const ITEMS: Record<string, any> = {
  "Turnip": [
    60,
    5,
    "crop"
  ],
  "Turnip Seeds": [
    0,
    0,
    "seed"
  ],
  "Potato": [
    80,
    6,
    "crop"
  ],
  "Potato Seeds": [
    0,
    0,
    "seed"
  ],
  "Cucumber": [
    60,
    5,
    "crop"
  ],
  "Cucumber Seeds": [
    0,
    0,
    "seed"
  ],
  "Strawberry": [
    30,
    4,
    "crop"
  ],
  "Strawberry Seeds": [
    0,
    0,
    "seed"
  ],
  "Cabbage": [
    250,
    13,
    "crop"
  ],
  "Cabbage Seeds": [
    0,
    0,
    "seed"
  ],
  "Tomato": [
    60,
    5,
    "crop"
  ],
  "Tomato Seeds": [
    0,
    0,
    "seed"
  ],
  "Corn": [
    100,
    7,
    "crop"
  ],
  "Corn Seeds": [
    0,
    0,
    "seed"
  ],
  "Onion": [
    80,
    6,
    "crop"
  ],
  "Onion Seeds": [
    0,
    0,
    "seed"
  ],
  "Pumpkin": [
    250,
    13,
    "crop"
  ],
  "Pumpkin Seeds": [
    0,
    0,
    "seed"
  ],
  "Pineapple": [
    500,
    23,
    "crop"
  ],
  "Pineapple Seeds": [
    0,
    0,
    "seed"
  ],
  "Eggplant": [
    80,
    6,
    "crop"
  ],
  "Eggplant Seeds": [
    0,
    0,
    "seed"
  ],
  "Carrot": [
    120,
    7,
    "crop"
  ],
  "Carrot Seeds": [
    0,
    0,
    "seed"
  ],
  "Sweet Potato": [
    120,
    7,
    "crop"
  ],
  "Sweet Potato Seeds": [
    0,
    0,
    "seed"
  ],
  "Green Pepper": [
    40,
    4,
    "crop"
  ],
  "Green Pepper Seeds": [
    0,
    0,
    "seed"
  ],
  "Spinach": [
    80,
    6,
    "crop"
  ],
  "Spinach Seeds": [
    0,
    0,
    "seed"
  ],
  "Bamboo Shoot": [
    50,
    4,
    "forage"
  ],
  "Medicinal Herb": [
    10,
    8,
    "forage"
  ],
  "Duskbell Flower": [
    60,
    0,
    "forage"
  ],
  "Pinwheel Daisy": [
    80,
    0,
    "forage"
  ],
  "Redroot": [
    110,
    6,
    "forage"
  ],
  "Rosecap Flower": [
    70,
    0,
    "forage"
  ],
  "Wild Grape": [
    50,
    4,
    "forage"
  ],
  "Mushroom": [
    70,
    5,
    "forage"
  ],
  "Truffle": [
    200,
    6,
    "forage"
  ],
  "Bluewort": [
    100,
    6,
    "forage"
  ],
  "Small Fish": [
    50,
    5,
    "fish"
  ],
  "Medium Fish": [
    120,
    8,
    "fish"
  ],
  "Large Fish": [
    200,
    12,
    "fish"
  ],
  "Egg": [
    50,
    6,
    "animal"
  ],
  "Copper": [
    15,
    0,
    "ore"
  ],
  "Silver": [
    20,
    0,
    "ore"
  ],
  "Gold": [
    25,
    0,
    "ore"
  ],
  "Starsteel": [
    40,
    0,
    "ore"
  ],
  "Amethyst": [
    60,
    0,
    "ore"
  ],
  "Diamond": [
    100,
    0,
    "ore"
  ],
  "Lumber": [
    0,
    0,
    "material"
  ],
  "Chicken Feed": [
    0,
    0,
    "material"
  ],
  "Promise Ribbon": [
    0,
    0,
    "special"
  ],
  "Bread": [
    0,
    20,
    "food"
  ],
  "Milk": [
    0,
    15,
    "food"
  ],
  "Mending Tonic": [
    0,
    100,
    "food"
  ],
  "Fodder": [
    0,
    0,
    "material"
  ],
  "Compost": [
    0,
    0,
    "material"
  ],
  "Plot Sign": [
    0,
    0,
    "material"
  ],
  "Milker": [
    0,
    0,
    "tool"
  ],
  "Clippers": [
    0,
    0,
    "tool"
  ],
  "Brush": [
    0,
    0,
    "tool"
  ],
  "Small Milk": [
    100,
    10,
    "animal"
  ],
  "Medium Milk": [
    150,
    15,
    "animal"
  ],
  "Large Milk": [
    200,
    20,
    "animal"
  ],
  "Wool": [
    100,
    0,
    "animal"
  ],
  "Large Wool": [
    200,
    0,
    "animal"
  ],
  "Cake": [
    0,
    30,
    "food"
  ],
  "Salad": [
    150,
    20,
    "dish"
  ],
  "Pickled Turnip": [
    160,
    15,
    "dish"
  ],
  "Dried Herbs": [
    50,
    10,
    "dish"
  ],
  "Fried Potatoes": [
    200,
    25,
    "dish"
  ],
  "Popcorn": [
    160,
    20,
    "dish"
  ],
  "Strawberry Jam": [
    150,
    15,
    "dish"
  ],
  "Boiled Egg": [
    80,
    15,
    "dish"
  ],
  "Omelet": [
    200,
    35,
    "dish"
  ],
  "Hot Milk": [
    120,
    25,
    "dish"
  ],
  "Herb Tea": [
    60,
    30,
    "dish"
  ],
  "Stew": [
    300,
    45,
    "dish"
  ],
  "Grilled Fish": [
    200,
    30,
    "dish"
  ],
  "Sashimi": [
    180,
    25,
    "dish"
  ],
  "Sushi": [
    350,
    40,
    "dish"
  ],
  "Mushroom Rice": [
    300,
    40,
    "dish"
  ],
  "Curry Rice": [
    400,
    60,
    "dish"
  ],
  "Pumpkin Pudding": [
    600,
    60,
    "dish"
  ],
  "Fruit Juice": [
    150,
    20,
    "dish"
  ],
  "Vegetable Juice": [
    100,
    15,
    "dish"
  ],
  "Knife": [
    0,
    0,
    "utensil"
  ],
  "Frying Pan": [
    0,
    0,
    "utensil"
  ],
  "Pot": [
    0,
    0,
    "utensil"
  ],
  "Mixer": [
    0,
    0,
    "utensil"
  ],
  "Rice": [
    0,
    5,
    "ingredient"
  ]
};

export const BARN_CAP = 8;
export const WOOL_DAYS = 7;
export const ANIMALS: Record<string, any> = {
  "cow": [
    "Cow",
    5000
  ],
  "sheep": [
    "Sheep",
    4000
  ]
};

export const COW_NAMES = ["Bessie", "Daisy", "Clover", "Buttercup", "Moo", "Mocha", "Dotty", "Penny"];
export const SHEEP_NAMES = ["Fluffy", "Cotton", "Woolly", "Snowball", "Puff", "Lamby", "Cloud", "Tuft"];

export const TOOLS = ["Sickle", "Hoe", "Hammer", "Axe", "Watering Can", "Fishing Rod", "Bug Net"];
export const UPGRADABLE = ["Sickle", "Hoe", "Hammer", "Axe", "Watering Can", "Fishing Rod"];
export const LEVELS = ["Basic", "Copper", "Silver", "Gold", "Starsteel", "Fey", "Hallowed", "Heirloom"];
export const LEVEL_COL = ["04", "09", "05", "0A", "0C", "0E", "07", "0B"];
export const UPGRADE: Record<number, [number, string]> = {
  1: [1000, "Copper"],
  2: [2000, "Silver"],
  3: [3000, "Gold"],
  4: [5000, "Starsteel"],
  7: [50000, "Heirloom Stone"]
};

export const CAN_CAP = [30, 55, 85, 130, 200, 250, 250, 500];
export const AREA: [number, number][] = [[1, 0], [3, 0], [2, 1], [3, 1], [5, 1], [6, 3], [6, 3], [9, 5]];


export const OBJ_GLYPH: Record<string, any> = {
  "weed": [
    "w",
    "0B"
  ],
  "stone": [
    "*",
    "04"
  ],
  "branch": [
    "/",
    "09"
  ],
  "dig": [
    "§",
    "0A"
  ],
  "starrock": [
    "*",
    "0A"
  ],
  "bottle": [
    "◊",
    "0C"
  ],
  "fossil": [
    "*",
    "09"
  ],
  "insect": [
    "❖",
    "0B"
  ],
  "chime_sprout": [
    "♪",
    "0C"
  ],
  "lost_item": [
    "✉",
    "0E"
  ],
  "dusk_forage": [
    "✦",
    "0A"
  ],
  "stump": [
    "0",
    "09"
  ],
  "boulder": [
    "O",
    "04"
  ],
  "rock": [
    "o",
    "03"
  ]
};

export const HOURS: Record<string, any> = {
  "supermarket": [
    9,
    17,
    [
      6
    ]
  ],
  "poultry": [
    11,
    16,
    [
      6
    ]
  ],
  "blacksmith": [
    10,
    16,
    [
      3
    ]
  ],
  "inn": [
    8,
    22,
    []
  ],
  "clinic": [
    9,
    16,
    [
      2
    ]
  ],
  "library": [
    10,
    16,
    [
      0
    ]
  ],
  "museum": [
    9,
    17,
    []
  ],
  "church": [
    6,
    20,
    []
  ],
  "mayor": [
    8,
    20,
    []
  ],
  "yodel": [
    10,
    15,
    []
  ],
  "carpenter": [
    10,
    16,
    [
      2
    ]
  ]
};

export const BUILDINGS: Record<string, string> = {
  "supermarket": "Supermarket",
  "poultry": "Rosalind's Feathercote",
  "blacksmith": "Hilde's Blacksmith",
  "inn": "Gideon's Inn",
  "clinic": "Clinic",
  "library": "Library",
  "church": "Church",
  "mayor": "Mayor Ambrose's House",
  "yodel": "Highmeadow Dairy",
  "carpenter": "Ingrid's Workshop",
  "museum": "Brackenford Museum"
};

export interface NPCDef {
  g: string;
  col: string;
  home: string;
  out: [number, number] | null;
  where: [string, number, number] | null;
  rain: boolean;
  bach: boolean;
  loves: string[];
  likes: string[];
  hates: string[];
  lines: string[][];
}
export const NPCS: Record<string, any> = {
  "Odessa": {
    "g": "O",
    "col": "0D",
    "home": "library",
    "out": [
      13,
      17
    ],
    "where": [
      "town",
      50,
      21
    ],
    "rain": false,
    "bach": true,
    "loves": [
      "Bamboo Shoot",
      "Duskbell Flower",
      "Mushroom Rice"
    ],
    "likes": [
      "Medicinal Herb",
      "Potato",
      "Wild Grape",
      "Mushroom",
      "Bluewort",
      "Herb Tea"
    ],
    "hates": [
      "Small Fish",
      "Medium Fish",
      "Large Fish"
    ],
    "lines": [
      [
        "Oh... hello. I'm Odessa. Father and I keep the candlelit archives here.",
        "The ridge herbs always grow thicker after a Veil Moon."
      ],
      [
        "I'm drafting a gothic romance about a lantern-keeper and a quiet farmer. Don't tell anyone!",
        "Old field ledgers hold so many gentle ghosts — and practical crop tips, too."
      ],
      [
        "When you step into the library, even the dusty shelves feel warmer...",
        "Come read by my lantern again soon. I'll save a seat beside the tallow lamp."
      ]
    ]
  },
  "Priya": {
    "g": "P",
    "col": "0E",
    "home": "supermarket",
    "out": [
      17,
      22
    ],
    "where": [
      "town",
      33,
      17
    ],
    "rain": false,
    "bach": true,
    "loves": [
      "Bamboo Shoot",
      "Wild Grape",
      "Sashimi"
    ],
    "likes": [
      "Corn",
      "Tomato",
      "Large Fish",
      "Redroot",
      "Popcorn",
      "Fried Potatoes"
    ],
    "hates": [
      "Pinwheel Daisy",
      "Rosecap Flower"
    ],
    "lines": [
      [
        "Hmph, the new farmer, huh? I'm Priya. My parents run the General Store.",
        "Everyone whispers about ghosts in the fog, yet nothing exciting ever happens here."
      ],
      [
        "You actually stay out past dusk tending that old hollow. Pretty brave.",
        "Market Cross looks eerie and nice under the lanterns at night. ...Not that I'm inviting you."
      ],
      [
        "I used to swear I'd flee this foggy valley. Now I kind of like our spooky little town.",
        "Hey, quit staring at me in the moonlight! ...Okay, maybe don't stop."
      ]
    ]
  },
  "Juniper": {
    "g": "J",
    "col": "0A",
    "home": "poultry",
    "out": [
      11,
      16
    ],
    "where": [
      "woods",
      44,
      8
    ],
    "rain": false,
    "bach": true,
    "loves": [
      "Strawberry",
      "Rosecap Flower",
      "Strawberry Jam"
    ],
    "likes": [
      "Egg",
      "Pinwheel Daisy",
      "Duskbell Flower",
      "Turnip",
      "Fruit Juice",
      "Omelet"
    ],
    "hates": [
      "Copper",
      "Silver",
      "Gold",
      "Starsteel"
    ],
    "lines": [
      [
        "Hi hi! I'm Juniper! We raise the fluffiest dusk-roosting hens at the Feathercote!",
        "My brother Dennis checks under the coop for ghosts every night — he's sooo overprotective."
      ],
      [
        "Your farm looks like a storybook lantern-hollow now! Got any hens yet?",
        "I saw a violet Lantern Wisp dancing by the cedar trees today! Wanna go look?"
      ],
      [
        "Ehehe... walking through the twilight with you makes my heart all fluttery!",
        "Let's chase shooting stars and friendly wisps together someday, okay?"
      ]
    ]
  },
  "Margit": {
    "g": "M",
    "col": "07",
    "home": "clinic",
    "out": [
      16,
      19
    ],
    "where": [
      "town",
      32,
      11
    ],
    "rain": false,
    "bach": true,
    "loves": [
      "Duskbell Flower",
      "Pinwheel Daisy",
      "Pumpkin Pudding"
    ],
    "likes": [
      "Egg",
      "Strawberry",
      "Medicinal Herb",
      "Cabbage",
      "Herb Tea",
      "Hot Milk"
    ],
    "hates": [
      "Mushroom",
      "Truffle"
    ],
    "lines": [
      [
        "Hello, I'm Margit, nurse at the Apothecary Clinic. Mind the night chill!",
        "Evening mist drains a farmer's strength — keep a warm meal or tonic handy."
      ],
      [
        "You have good color today, even after working under the moon. Eating your greens?",
        "My little brother Toby dares everyone to count owls by the chapel, the scamp."
      ],
      [
        "I worry when I see your porch lantern still burning past midnight... please rest for me.",
        "Seeing you walk through the clinic door smiling is better than any herbal draught."
      ]
    ]
  },
  "Tess": {
    "g": "T",
    "col": "09",
    "home": "inn",
    "out": [
      14,
      17
    ],
    "where": [
      "town",
      23,
      21
    ],
    "rain": false,
    "bach": true,
    "loves": [
      "Sweet Potato",
      "Large Fish",
      "Curry Rice"
    ],
    "likes": [
      "Potato",
      "Onion",
      "Carrot",
      "Pumpkin",
      "Egg",
      "Medium Fish",
      "Stew",
      "Fried Potatoes"
    ],
    "hates": [
      "Truffle"
    ],
    "lines": [
      [
        "Hi! I'm Tess! Dad runs the candlelit Inn — come warm up by our hearth!",
        "I'm hopeless with a cauldron, but hand me a squeaky clockwork lock and I'll fix it!"
      ],
      [
        "Dad swears the upper rafters have a friendly poltergeist. Nah, it's just me tinkering!",
        "Your moon-grown pumpkins and roots would make a legendary autumn stew. Hint hint!"
      ],
      [
        "You're the only one in Brackenford who doesn't blink when I'm smudges and lantern-soot.",
        "Hey... come sit by the Inn fireplace tonight? I'll save you the warm bench."
      ]
    ]
  },
  "Ambrose": {
    "g": "A",
    "col": "08",
    "home": "mayor",
    "out": [
      9,
      15
    ],
    "where": [
      "town",
      38,
      17
    ],
    "rain": true,
    "bach": false,
    "loves": [
      "Large Fish",
      "Truffle",
      "Sushi"
    ],
    "likes": [
      "Turnip",
      "Egg",
      "Potato",
      "Stew"
    ],
    "hates": [],
    "lines": [
      [
        "Ho ho! Welcome to Brackenford Hollow! I'm Mayor Ambrose, keeper of the town charter.",
        "Keep a lantern lit at dusk and the valley's old spirits will treat you kindly! Hm hm!"
      ],
      [
        "Your homestead glows warmly across the fields now! Your grandfather would grin to see it.",
        "Market Cross comes alive under the Harvest Moon — don't miss our festivals!"
      ],
      [
        "Brackenford's lanterns shine twice as bright since you arrived, my friend! Ho ho!"
      ]
    ]
  },
  "Rowan": {
    "g": "R",
    "col": "04",
    "home": "blacksmith",
    "out": [
      17,
      19
    ],
    "where": [
      "grove",
      18,
      18
    ],
    "rain": false,
    "bach": false,
    "loves": [
      "Gold",
      "Starsteel"
    ],
    "likes": [
      "Copper",
      "Silver",
      "Amethyst",
      "Grilled Fish",
      "Curry Rice"
    ],
    "hates": [
      "Pinwheel Daisy",
      "Rosecap Flower"
    ],
    "lines": [
      [
        "...I'm Rowan. Apprentice at the ember-forge. Watch the shadows by the anvil.",
        "Hilde makes me temper iron till my arms hum, and swears the forge ghosts judge my welds."
      ],
      [
        "Bring decent cavern ore if you want sharper steel. Deep-floor veins ring clearest.",
        "...Your tools hold a clean edge. Even the cold mist hasn't dulled 'em."
      ],
      [
        "...Thanks for visiting after sundown. The smithy feels less haunted with you around."
      ]
    ]
  },
  "Felix": {
    "g": "F",
    "col": "0C",
    "home": "inn",
    "out": [
      9,
      17
    ],
    "where": [
      "mountain",
      27,
      9
    ],
    "rain": false,
    "bach": false,
    "loves": [
      "Medium Fish",
      "Large Fish"
    ],
    "likes": [
      "Bamboo Shoot",
      "Wild Grape",
      "Stew",
      "Omelet",
      "Grilled Fish"
    ],
    "hates": [
      "Truffle"
    ],
    "lines": [
      [
        "Oh... hi. I'm Felix. Just a drifter who followed the fog into this hollow.",
        "Mirewater Lake lies dark as obsidian glass today... almost feels like it's listening."
      ],
      [
        "Strange thing — Brackenford's misty hills feel safer than any sunlit city I've known.",
        "I'm hoping to find honest work here before winter locks the valley passes."
      ],
      [
        "Thanks for pulling me out of my own shadows. You've been a real beacon."
      ]
    ]
  },
  "Dennis": {
    "g": "D",
    "col": "0F",
    "home": "poultry",
    "out": [
      9,
      13
    ],
    "where": [
      "town",
      57,
      9
    ],
    "rain": false,
    "bach": false,
    "loves": [
      "Egg"
    ],
    "likes": [
      "Turnip",
      "Corn",
      "Large Fish",
      "Omelet",
      "Boiled Egg"
    ],
    "hates": [
      "Duskbell Flower"
    ],
    "lines": [
      [
        "I'm Dennis. I guard the Feathercote — and keep an eye out for prowling fog-foxes and charmers.",
        "Hens sense a Veil Moon hours before people do; they tuck in early without a peep."
      ],
      [
        "Alright, I'll admit it — you've got sturdy hands for a newcomer.",
        "Keep the feed bins topped off and your flock will lay even through eerie storms."
      ],
      [
        "Juniper won't stop beaming whenever your name comes up. ...Guess I trust you with her."
      ]
    ]
  },
  "Pip": {
    "g": "p",
    "col": "0B",
    "home": "yodel",
    "out": [
      10,
      16
    ],
    "where": [
      "woods",
      57,
      8
    ],
    "rain": false,
    "bach": false,
    "loves": [
      "Strawberry",
      "Pinwheel Daisy",
      "Fruit Juice"
    ],
    "likes": [
      "Egg",
      "Turnip",
      "Sweet Potato",
      "Strawberry Jam",
      "Hot Milk"
    ],
    "hates": [
      "Mushroom"
    ],
    "lines": [
      [
        "I'm Pip! I live at Highmeadow Dairy with Grandpa Abel!",
        "Did you know cows blink at the Lantern Wisps at bedtime? They're friends!"
      ],
      [
        "Grandpa says the Harvest Moon makes your pumpkins grow extra big!",
        "Can I come count fireflies and friendly ghosts on your farm sometime?"
      ],
      [
        "You're my favorite grown-up in the whole misty valley!"
      ]
    ]
  },
  "Hollis": {
    "g": "H",
    "col": "05",
    "home": "supermarket",
    "out": null,
    "where": null,
    "rain": false,
    "bach": false,
    "loves": [
      "Duskbell Flower"
    ],
    "likes": [
      "Turnip",
      "Potato"
    ],
    "hates": [],
    "lines": [
      [
        "W-welcome to the General Store! Mind the creaky floorboard — it's not haunted, probably.",
        "My wife Meena handles the ledger... and chases off any cheeky cellar sprites."
      ],
      [
        "Heirloom seeds fly off the shelves right before a Harvest Moon. I think."
      ],
      [
        "You're our finest regular — my nerves always settle when you stop in. Thank you."
      ]
    ]
  },
  "Hilde": {
    "g": "h",
    "col": "06",
    "home": "blacksmith",
    "out": null,
    "where": null,
    "rain": false,
    "bach": false,
    "loves": [
      "Starsteel",
      "Diamond"
    ],
    "likes": [
      "Gold",
      "Silver"
    ],
    "hates": [],
    "lines": [
      [
        "Hmph. I'm Hilde. Bring me cavern ore and gold and I'll forge steel that hums in the dark.",
        "Copper, Silver, Gold, Starsteel — and beware the cold Fey tools sleeping under the lake."
      ],
      [
        "You keep your iron oiled and true. The old forge spirits approve."
      ],
      [
        "Steady grit in a misty valley — you remind me of my younger self. Hmph."
      ]
    ]
  },
  "Gideon": {
    "g": "G",
    "col": "09",
    "home": "inn",
    "out": null,
    "where": null,
    "rain": false,
    "bach": false,
    "loves": [
      "Large Fish"
    ],
    "likes": [
      "Onion",
      "Potato",
      "Cabbage",
      "Curry Rice",
      "Sushi"
    ],
    "hates": [],
    "lines": [
      [
        "Step in out of the fog! Welcome to Gideon's Inn — the kettle and hearth are always warm.",
        "Friday nights we trade ghost tales and warm pies by the fire. Pull up a stool!"
      ],
      [
        "You've got evening dew on your shoulders — let me ladle you something hot."
      ],
      [
        "There's always a candle in the window and a chair by the grate for you, friend!"
      ]
    ]
  },
  "Dr. Sayer": {
    "g": "Y",
    "col": "04",
    "home": "clinic",
    "out": null,
    "where": null,
    "rain": false,
    "bach": false,
    "loves": [
      "Medicinal Herb",
      "Bluewort"
    ],
    "likes": [
      "Herb Tea",
      "Salad"
    ],
    "hates": [],
    "lines": [
      [
        "I am Dr. Sayer, Brackenford's apothecary and physician. Hmm. Midnight farming invites chills.",
        "Keep a Mending Tonic in your pack — cavern drafts and rain-fog sap stamina fast."
      ],
      [
        "Your pulse is steady as a grandfather clock. Keep tending your health alongside your fields."
      ],
      [
        "...In a town full of folklore cures, you remain my most sensible patient."
      ]
    ]
  },
  "Rosalind": {
    "g": "r",
    "col": "0A",
    "home": "poultry",
    "out": null,
    "where": null,
    "rain": false,
    "bach": false,
    "loves": [
      "Duskbell Flower",
      "Pinwheel Daisy"
    ],
    "likes": [
      "Egg"
    ],
    "hates": [],
    "lines": [
      [
        "Welcome to our Feathercote, dear. I'm Rosalind — our hens are 1500G and brave through any fog.",
        "Fill their feed boxes each morning and they'll tuck warm eggs into the straw by dawn."
      ],
      [
        "My children are my lantern-light. And a happy flock keeps the evening shadows cozy!"
      ],
      [
        "Thank you for watching out for Juniper and Dennis on those twilight trails."
      ]
    ]
  },
  "Abel": {
    "g": "B",
    "col": "05",
    "home": "yodel",
    "out": null,
    "where": null,
    "rain": false,
    "bach": false,
    "loves": [
      "Large Fish"
    ],
    "likes": [
      "Egg",
      "Corn"
    ],
    "hates": [],
    "lines": [
      [
        "Welcome to Highmeadow Dairy. I'm Abel. Our pasture cows graze right through the valley mist.",
        "Pip is my whole world. She leaves saucers of milk out for the Hearthfolk, bless her."
      ],
      [
        "Gentle voices and a warm barn lantern — that's what makes fine milk and fleece."
      ],
      [
        "You've brought laughter back to Pip's evenings. An old dairyman won't forget that."
      ]
    ]
  },
  "Lucan": {
    "g": "L",
    "col": "07",
    "home": "church",
    "out": null,
    "where": null,
    "rain": false,
    "bach": false,
    "loves": [
      "Duskbell Flower"
    ],
    "likes": [
      "Wild Grape"
    ],
    "hates": [],
    "lines": [
      [
        "Peace in the twilight, traveler. I'm Brother Lucan of the Hollow Chapel.",
        "Step into the candlelit booth to bless Fey iron, confess, or receive a Hearth Ward!"
      ],
      [
        "On Veil and Harvest Moons, I light Hearth Wards free for every farmer who stops by."
      ],
      [
        "Your lantern burns gentle and true. Even the belfry owls bow when you pass."
      ]
    ]
  },
  "Silas": {
    "g": "S",
    "col": "0B",
    "home": "library",
    "out": null,
    "where": null,
    "rain": false,
    "bach": false,
    "loves": [
      "Truffle",
      "Mushroom"
    ],
    "likes": [
      "Medicinal Herb",
      "Redroot",
      "Bluewort"
    ],
    "hates": [],
    "lines": [
      [
        "I'm Silas, valley cartographer and lore-keeper. Odessa is my pride and joy.",
        "The mist-hollows hide rare fungi, moon-herbs, and old ruins — have you mapped them?"
      ],
      [
        "Every moon phase shifts which mushrooms and spirits stir in Cedar Hollow. Fascinating!"
      ],
      [
        "You have the keen eye of a true field-scholar and ghost-tracker."
      ]
    ]
  },
  "Ingrid": {
    "g": "I",
    "col": "09",
    "home": "carpenter",
    "out": null,
    "where": null,
    "rain": false,
    "bach": false,
    "loves": [
      "Curry Rice"
    ],
    "likes": [
      "Stew",
      "Grilled Fish",
      "Wild Grape",
      "Hot Milk"
    ],
    "hates": [
      "Pinwheel Daisy"
    ],
    "lines": [
      [
        "I'm Ingrid. Master carpenter. Bring cedar lumber and gold and I'll raise beams that outlast ghosts.",
        "Good mortar keeps out autumn drafts and curious wisps alike. Chop those fallen branches!"
      ],
      [
        "Your grandfather's cottage has good bones — just needs sturdy rafters and a warm hearth."
      ],
      [
        "Honest sweat and square joinery. I respect a farmer who finishes what they start."
      ]
    ]
  }
};

export const SPOUSE_LINES = [
  "Welcome home from the mist! I kept the hearth crackling for you.",
  "Every evening feels like a cozy lantern-tale living here together.",
  "Our moonlit fields look enchanting tonight. You're remarkable.",
  "Warm supper is simmering in the pot whenever you're ready!"
];

export interface FestivalDef { season: number; day: number; name: string; start: number; end: number; kind: string; }
export const FESTIVAL_LIST: FestivalDef[] = [
  {
    "season": 0,
    "day": 1,
    "name": "New Year's Day",
    "start": 9,
    "end": 17,
    "kind": "newyear"
  },
  {
    "season": 0,
    "day": 8,
    "name": "Well Dressing Day",
    "start": 10,
    "end": 18,
    "kind": "goddess"
  },
  {
    "season": 0,
    "day": 18,
    "name": "Flower Festival",
    "start": 10,
    "end": 18,
    "kind": "dance"
  },
  {
    "season": 0,
    "day": 22,
    "name": "Hen Show",
    "start": 10,
    "end": 16,
    "kind": "sumo"
  },
  {
    "season": 1,
    "day": 8,
    "name": "Egg Hunt",
    "start": 10,
    "end": 16,
    "kind": "egghunt"
  },
  {
    "season": 1,
    "day": 20,
    "name": "Crop Festival",
    "start": 10,
    "end": 18,
    "kind": "crops"
  },
  {
    "season": 1,
    "day": 24,
    "name": "Fireworks Festival",
    "start": 18,
    "end": 22,
    "kind": "fireworks"
  },
  {
    "season": 2,
    "day": 13,
    "name": "Harvest Supper",
    "start": 10,
    "end": 18,
    "kind": "harvest"
  },
  {
    "season": 2,
    "day": 20,
    "name": "Moon Viewing",
    "start": 18,
    "end": 22,
    "kind": "moon"
  },
  {
    "season": 3,
    "day": 14,
    "name": "Thanksgiving",
    "start": 10,
    "end": 18,
    "kind": "thanks"
  },
  {
    "season": 3,
    "day": 24,
    "name": "Lantern Night",
    "start": 18,
    "end": 22,
    "kind": "starry"
  },
  {
    "season": 3,
    "day": 30,
    "name": "New Year's Eve",
    "start": 18,
    "end": 23,
    "kind": "nye"
  }
];
export const FESTIVALS: Record<string, [string, number, number, string]> = {
  "0,1": ["New Year's Day", 9, 17, "newyear"],
  "0,8": ["Well Dressing Day", 10, 18, "goddess"],
  "0,18": ["Flower Festival", 10, 18, "dance"],
  "0,22": ["Hen Show", 10, 16, "sumo"],
  "1,8": ["Egg Hunt", 10, 16, "egghunt"],
  "1,20": ["Crop Festival", 10, 18, "crops"],
  "1,24": ["Fireworks Festival", 18, 22, "fireworks"],
  "2,13": ["Harvest Supper", 10, 18, "harvest"],
  "2,20": ["Moon Viewing", 18, 22, "moon"],
  "3,14": ["Thanksgiving", 10, 18, "thanks"],
  "3,24": ["Lantern Night", 18, 22, "starry"],
  "3,30": ["New Year's Eve", 18, 23, "nye"]
};

export const BIRTHDAYS: Record<string, [number, number]> = {
  "Odessa": [
    3,
    20
  ],
  "Priya": [
    2,
    15
  ],
  "Juniper": [
    1,
    3
  ],
  "Margit": [
    0,
    16
  ],
  "Tess": [
    1,
    17
  ],
  "Ambrose": [
    1,
    25
  ],
  "Rowan": [
    3,
    6
  ],
  "Felix": [
    1,
    6
  ],
  "Dennis": [
    2,
    27
  ],
  "Pip": [
    3,
    26
  ],
  "Hollis": [
    3,
    29
  ],
  "Hilde": [
    1,
    21
  ],
  "Gideon": [
    1,
    12
  ],
  "Dr. Sayer": [
    2,
    19
  ],
  "Rosalind": [
    0,
    19
  ],
  "Abel": [
    1,
    26
  ],
  "Lucan": [
    2,
    6
  ],
  "Silas": [
    1,
    11
  ]
};

export const FEST_SPOTS: [number, number][] = [[31, 11], [33, 10], [36, 10], [39, 11], [41, 12], [41, 14], [39, 16], [36, 16], [33, 16], [31, 14], [32, 12], [40, 13]];

export type TileDef = [glyph: string, fg: string, bg: string, walkable: boolean];
export const TILES: Record<string, any> = {
  "void": [
    " ",
    "00",
    "00",
    false
  ],
  "grass": [
    " ",
    "0B",
    "00",
    true
  ],
  "field": [
    ".",
    "02",
    "00",
    true
  ],
  "path": [
    ".",
    "03",
    "01",
    true
  ],
  "tree": [
    "T",
    "0B",
    "00",
    false
  ],
  "water": [
    "~",
    "0D",
    "00",
    false
  ],
  "fountain": [
    "~",
    "0C",
    "00",
    false
  ],
  "wall": [
    "#",
    "02",
    "01",
    false
  ],
  "roof": [
    "^",
    "08",
    "00",
    false
  ],
  "door": [
    "+",
    "09",
    "01",
    false
  ],
  "bin": [
    "$",
    "09",
    "01",
    false
  ],
  "flower": [
    "*",
    "0A",
    "00",
    false
  ],
  "bridge": [
    "=",
    "09",
    "00",
    true
  ],
  "cliff": [
    "^",
    "03",
    "00",
    false
  ],
  "cave": [
    "O",
    "07",
    "01",
    false
  ],
  "sign": [
    "?",
    "09",
    "01",
    false
  ],
  "floor": [
    ".",
    "02",
    "00",
    true
  ],
  "iwall": [
    "#",
    "03",
    "01",
    false
  ],
  "bed": [
    "=",
    "0D",
    "01",
    false
  ],
  "tv": [
    "T",
    "0C",
    "01",
    false
  ],
  "cal": [
    "%",
    "07",
    "01",
    false
  ],
  "table": [
    "n",
    "09",
    "00",
    false
  ],
  "mwall": [
    "#",
    "02",
    "01",
    false
  ],
  "mfloor": [
    ".",
    "01",
    "00",
    true
  ],
  "up": [
    "<",
    "0C",
    "00",
    true
  ],
  "down": [
    ">",
    "0C",
    "00",
    true
  ],
  "counter": [
    "=",
    "09",
    "01",
    false
  ],
  "furn": [
    "?",
    "04",
    "00",
    false
  ],
  "bookcase": [
    "|",
    "0E",
    "00",
    false
  ],
  "exit": [
    "+",
    "09",
    "01",
    true
  ],
  "kitchen": [
    "&",
    "09",
    "01",
    false
  ],
  "shelf": [
    "H",
    "09",
    "01",
    false
  ],
  "mantel": [
    "♕",
    "0A",
    "01",
    false
  ],
  "bench": [
    "╥",
    "09",
    "00",
    false
  ],
  "plotsign": [
    "⚑",
    "09",
    "00",
    false
  ],
  "pocket_seam": [
    "≋",
    "0E",
    "01",
    false
  ],
  "pocket_geode": [
    "◊",
    "0B",
    "01",
    false
  ],
  "pocket_moss": [
    "♣",
    "0A",
    "01",
    false
  ],
  "bath": [
    "U",
    "0C",
    "01",
    false
  ],
  "clock": [
    "C",
    "0C",
    "01",
    false
  ],
  "mirror": [
    "M",
    "07",
    "01",
    false
  ],
  "fridge": [
    "F",
    "07",
    "01",
    false
  ],
  "cabinet": [
    "K",
    "09",
    "01",
    false
  ],
  "rug": [
    "~",
    "08",
    "00",
    true
  ],
  "record_player": [
    "♪",
    "0E",
    "01",
    false
  ],
  "lamp": [
    "*",
    "0A",
    "00",
    false
  ]
};

export const INTERIOR_LAYOUTS: Record<string, string[]> = {
  "supermarket": [
    "###################",
    "#HHH#....k....#HHH#",
    "#...#=========#...#",
    "#.................#",
    "#.HH..HH...HH..HH.#",
    "#.HH..HH...HH..HH.#",
    "#.................#",
    "#p......1........p#",
    "#########D#########"
  ],
  "blacksmith": [
    "#################",
    "#FF#....k....#oo#",
    "#FF#=========#..#",
    "#...............#",
    "#.A.....1.....o.#",
    "#...............#",
    "########D########"
  ],
  "inn": [
    "#####################",
    "#S..#.....k.....#b.b#",
    "#...#===========#...#",
    "#...................#",
    "#.ctc...ctc...ctc...#",
    "#...........1.......#",
    "#..2.........3......#",
    "#o.................o#",
    "##########D##########"
  ],
  "clinic": [
    "#################",
    "#M.b.b#..k..#MMM#",
    "#.....#=====#...#",
    "#...............#",
    "#.cc........1...#",
    "#p.............p#",
    "########D########"
  ],
  "library": [
    "###################",
    "#BBBBBB#.k.#BBBBBB#",
    "#......#===#......#",
    "#.................#",
    "#.BB.BB..1..BB.BB.#",
    "#.................#",
    "#.ctc.........ctc.#",
    "#p...............p#",
    "#########D#########"
  ],
  "museum": [
    "###################",
    "#HHH#....k....#HHH#",
    "#...#=====...#....#",
    "#.................#",
    "#.BB..BB...BB..BB.#",
    "#.................#",
    "#.ctc.........ctc.#",
    "#p...............p#",
    "#########D#########"
  ],
  "church": [
    "#################",
    "#p....#.k.#....p#",
    "#.....#===#.....#",
    "#...............#",
    "#.PPPP.....PPPP.#",
    "#...............#",
    "#.PPPP.....PPPP.#",
    "#.......1.......#",
    "########D########"
  ],
  "mayor": [
    "###############",
    "#Hb#..k..#..p.#",
    "#..#=====#....#",
    "#.............#",
    "#.ctc.....1...#",
    "#.............#",
    "#######D#######"
  ],
  "poultry": [
    "###################",
    "#yy#....k....#CCCC#",
    "#yy#=========#....#",
    "#.................#",
    "#.CC..CC.....1....#",
    "#.............2...#",
    "#o...............o#",
    "#########D#########"
  ],
  "yodel": [
    "###################",
    "#yy#....k....#ooo.#",
    "#yy#=========#....#",
    "#.................#",
    "#.ctc.....1.......#",
    "#...............p.#",
    "#########D#########"
  ]
};

export const INTERIOR_LEGEND: Record<string, [string, string | null, string | null]> = {
  "H": [
    "furn",
    "H",
    "09"
  ],
  "P": [
    "furn",
    "=",
    "02"
  ],
  "F": [
    "furn",
    "&",
    "08"
  ],
  "A": [
    "furn",
    "T",
    "04"
  ],
  "b": [
    "furn",
    "=",
    "0D"
  ],
  "c": [
    "furn",
    "h",
    "03"
  ],
  "o": [
    "furn",
    "o",
    "09"
  ],
  "p": [
    "furn",
    "*",
    "0B"
  ],
  "S": [
    "furn",
    "^",
    "08"
  ],
  "M": [
    "furn",
    "+",
    "08"
  ],
  "C": [
    "furn",
    "c",
    "07"
  ],
  "y": [
    "furn",
    "\"",
    "09"
  ],
  "t": [
    "table",
    null,
    null
  ],
  "B": [
    "bookcase",
    null,
    null
  ],
  "=": [
    "counter",
    null,
    null
  ],
  "#": [
    "iwall",
    null,
    null
  ]
};

export const EXPANSIONS: Record<string, any> = {
  "Kitchen": [
    2000,
    50,
    null,
    "A kitchen counter for cooking."
  ],
  "Extension": [
    5000,
    150,
    "Kitchen",
    "A second room with a bookshelf."
  ],
  "Bathroom": [
    3000,
    80,
    "Extension",
    "A bath that restores stamina once a day."
  ],
  "Big Bed": [
    1500,
    40,
    null,
    "A sturdier bed: +20 max stamina."
  ],
  "Coop Expansion": [
    2500,
    100,
    null,
    "Room for 16 chickens instead of 8."
  ]
};

export const BUILD_DAYS = 3;
export const UTENSILS: Record<string, number> = {
  "Knife": 600,
  "Frying Pan": 800,
  "Pot": 800,
  "Mixer": 1000
};

export const FRUITS = new Set(["Pineapple", "Strawberry", "Tomato", "Wild Grape"]);

export const RECIPES: Record<string, any> = {
  "Salad": [
    [
      [
        "any:crop",
        2
      ]
    ],
    "Knife",
    20,
    150
  ],
  "Pickled Turnip": [
    [
      [
        "Turnip",
        2
      ]
    ],
    null,
    15,
    160
  ],
  "Dried Herbs": [
    [
      [
        "Medicinal Herb",
        3
      ]
    ],
    null,
    10,
    50
  ],
  "Fried Potatoes": [
    [
      [
        "Potato",
        2
      ]
    ],
    "Frying Pan",
    25,
    200
  ],
  "Popcorn": [
    [
      [
        "Corn",
        1
      ]
    ],
    "Frying Pan",
    20,
    160
  ],
  "Strawberry Jam": [
    [
      [
        "Strawberry",
        3
      ]
    ],
    "Pot",
    15,
    150
  ],
  "Boiled Egg": [
    [
      [
        "Egg",
        1
      ]
    ],
    "Pot",
    15,
    80
  ],
  "Omelet": [
    [
      [
        "Egg",
        1
      ],
      [
        "Milk",
        1
      ]
    ],
    "Frying Pan",
    35,
    200
  ],
  "Hot Milk": [
    [
      [
        "Milk",
        1
      ]
    ],
    "Pot",
    25,
    120
  ],
  "Herb Tea": [
    [
      [
        "Medicinal Herb",
        2
      ]
    ],
    "Pot",
    30,
    60
  ],
  "Stew": [
    [
      [
        "any:crop",
        2
      ],
      [
        "Milk",
        1
      ]
    ],
    "Pot",
    45,
    300
  ],
  "Grilled Fish": [
    [
      [
        "any:fish",
        1
      ]
    ],
    "Frying Pan",
    30,
    200
  ],
  "Sashimi": [
    [
      [
        "any:fish",
        1
      ]
    ],
    "Knife",
    25,
    180
  ],
  "Sushi": [
    [
      [
        "any:fish",
        1
      ],
      [
        "Rice",
        1
      ]
    ],
    "Knife",
    40,
    350
  ],
  "Mushroom Rice": [
    [
      [
        "Mushroom",
        1
      ],
      [
        "Rice",
        1
      ]
    ],
    "Pot",
    40,
    300
  ],
  "Curry Rice": [
    [
      [
        "Rice",
        1
      ],
      [
        "any:crop",
        2
      ],
      [
        "Redroot",
        1
      ]
    ],
    "Pot",
    60,
    400
  ],
  "Pumpkin Pudding": [
    [
      [
        "Pumpkin",
        1
      ],
      [
        "Egg",
        1
      ],
      [
        "Milk",
        1
      ]
    ],
    "Pot",
    60,
    600
  ],
  "Fruit Juice": [
    [
      [
        "any:fruit",
        2
      ]
    ],
    "Mixer",
    20,
    150
  ],
  "Vegetable Juice": [
    [
      [
        "any:crop",
        1
      ]
    ],
    "Mixer",
    15,
    100
  ]
};

export const DIRS: Record<string, [number, number]> = {
  up: [0, -1], w: [0, -1], k: [0, -1],
  down: [0, 1], s: [0, 1], j: [0, 1],
  left: [-1, 0], a: [-1, 0], h: [-1, 0],
  right: [1, 0], d: [1, 0], l: [1, 0],
};

export const OK_KEYS = new Set(['enter', 'x', 'e', 'space', 'z']);
export const CANCEL_KEYS = new Set(['esc', 'q', 'backspace', 'ctrl-c']);
export const SPOUSE_POS: [number, number] = [11, 3];
export const HOUSE_WAKE: [number, number] = [1, 2];

export const LOGO = [
  ' ◢████◣  ▀███▀     ◢███◣   ▀████◣   ▀██████',
  '██▛       ██║     ██▛═▜██   ██▛═██   ██▛══▀',
  '██║ ▄▄▄   ██║     ███████   ██║ ██   ████❖ ',
  '██▙═▜██   ██▙══█  ██▛═▜██   ██▙═██   ██▙══▄',
  ' ◥████◤  ▄██████  ▀█▌ ▐█▀  ▄████◤   ▄██████',
];

export function pkey(x: number, y: number): string {
  return `${x},${y}`;
}

export function unkey(s: string): [number, number] {
  const [x, y] = s.split(',').map(Number);
  return [x, y];
}

export function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

export function fmt_time(mins: number): string {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const ampm = h < 12 ? 'AM' : 'PM';
  const displayH = h % 12 || 12;
  const displayM = m.toString().padStart(2, '0');
  const hPad = displayH < 10 ? ` ${displayH}` : `${displayH}`;
  return `${hPad}:${displayM}${ampm}`;
}

export function fmt_hour(h: number): string {
  h = h % 24;
  const displayH = h % 12 || 12;
  return `${displayH}${h < 12 ? 'AM' : 'PM'}`;
}

export const BOOKS: string[] = [
  "'Moonlit Furrows': Turnips sprout in 4 nights. Plant in 3x3 or U-shaped beds — and watch the Harvest Moon for overnight growth surges!",
  "'Heirloom Seed Lore': Ship 100 each of Turnip, Potato, and Cucumber to wake Strawberry Seeds at the store (likewise Pumpkin in Fall and Spinach too).",
  "'The Ember-Smith's Path': Hilde tempers all 6 tools from Copper to Starsteel — and Heirloom silver once every Fey tool is Hallowed!",
  "'Secrets of the Two Hollows': Copperseam Mine holds Sunbrass, Deepiron, Wellkeeper Jewels, and the Waystone on F255. Frozen Mirewater holds Gems, Reed Heron Jewels, and 6 Fey Tools on floors 29–79.",
  "'Bell-Smoke & Fey Iron': Brother Lucan at the Hollow Chapel lifts Fey curses, blesses Hoe/Can, and lights Hearth Wards free on Veil and Harvest Moons!",
  "'The Seven Hearthfolk': In a lantern-lit hut at Willow Bend live Crumb, Drowse, Snout, Wisp, Puddle, Grumble, and Brass. Bring Flour or wild herbs to befriend them!",
  "'Of Lantern Wisps & Harvest Moons': After 6:00 PM, friendly Lantern Wisps drift across outdoor trails. Step close to restore Stamina and sometimes receive moonlit gifts!",
  "'The Wellkeeper & The Reed Heron': Cast blossoms into Beacon Hill's misty pond for a Heartseed, and offer 10 Cucumbers at the dark lake for the Mystic Blue Berry!",
  "'Spirit Radio & Midnight Catalog': Tune your TV on Tuesday for Cauldron Hour, Saturday for Midnight Catalog, or Channel 5 after 8:00 PM for Spirit Radio 4:44!",
  "'Vows Beneath the Lanterns': Experience all 4 Heart Events, raise a Big Bed with Ingrid, and offer the Promise Ribbon at Red Heart!",
];

export const HELP: string[] = [
  "MOVE      arrows / WASD / hjkl; hold to walk",
  "          tap a new direction to turn without stepping",
  "USE TOOL  space or z (uses equipped tool or sows seeds)",
  "ROW       c   hoe or can a row ahead: press to preview, again or hold",
  "          Set the stamina reserve in the Diary.",
  "ACT       x / e / enter   talk, gift held item, harvest, forage,",
  "                          ship, enter doors, soak in Hot Spring",
  "TOOLS     tab / shift-tab cycle,  1-6 pick tool",
  "SEED POUCH f / F  pin a favorite seed bag and swap back",
  "RUCKSACK  i   hold/eat/wrap items, equip Gems, blow Whistle",
  "SUMMARY   m   Ranch Summary, Memo, Sprites, Fish & Collectibles",
  "TODAY     y   daily checklist: crops, animals, shipping, events",
  "MINIMAP   n   toggle the corner map overlay",
  "VALLEY    g   labeled valley map: pin a landmark, see the way",
  "VILLAGERS r   hearts, favourite gifts and usual whereabouts",
  "DIARY     esc Save/Load anywhere (2 slots), Teleport, Status",
  "",
  "Otto picks up shipments at 5:00 PM daily. Sleep in bed to advance day.",
  "Visit the Hot Spring on Beacon Hill or your Bathroom to recover.",
  "Befriend the 7 Hearthfolk at Willow Bend to automate chores!",
];

// --- EXPANDED VALLEY DATA ---

Object.assign(WEATHER_COL, {
  "Typhoon": "08",
  "Blizzard": "0C",
});

// Additional Crops & Flowers (Grass, Duskbell, Pinwheel Daisy, Rosecap, Emberbloom)
Object.assign(CROPS, {
  "Grass": ["Spring", 500, 9, 3, 20, "\"", "0B"],
  "Duskbell Flower": ["Spring", 300, 6, 0, 60, "*", "09"],
  "Pinwheel Daisy": ["Spring", 400, 12, 0, 100, "*", "07"],
  "Rosecap Flower": ["Summer", 300, 6, 0, 70, "*", "0A"],
  "Emberbloom Flower": ["Fall", 600, 10, 0, 200, "*", "08"],
});

Object.assign(FORAGE, {
  "Spring": ["Bamboo Shoot", "Bluewort", "Goldenrod", "Saffronleaf", "Duskbell Flower", "Pinwheel Daisy", "Medicinal Herb"],
  "Summer": ["Bluewort", "Greenmint", "Redroot", "Heatherwort", "Woad", "Rosecap Flower", "Wild Grape"],
  "Fall": ["Mushroom", "Poisonous Mushroom", "Truffle", "Greenmint", "Redroot", "Emberbloom Flower", "Apple", "Wild Grape"],
  "Winter": ["Frostwort", "Nightshade", "Bluewort"],
});

Object.assign(FORAGE_GLYPH, {
  "Goldenrod": ["\"", "09"],
  "Saffronleaf": ["\"", "09"],
  "Greenmint": ["\"", "0B"],
  "Heatherwort": ["\"", "0E"],
  "Woad": ["\"", "0D"],
  "Nightshade": ["\"", "03"],
  "Frostwort": ["\"", "07"],
  "Poisonous Mushroom": ["m", "0E"],
  "Emberbloom Flower": ["*", "08"],
  "Wishing Moss": ["*", "0D"],
  "Apple": ["a", "08"],
  "SUGDW Apple": ["a", "08"],
  "HMSGB Apple": ["a", "0A"],
  "AEPFE Apple": ["a", "09"],
  "Honey": ["h", "09"],
  "Duskbell Honey": ["h", "0A"],
  "Pinwheel Daisy Honey": ["h", "0E"],
  "Rosecap Honey": ["h", "0A"],
  "Emberbloom Honey": ["h", "08"],
});

Object.assign(TILES, {
  "spring": ["~", "0C", "01", true],   // Hot Spring water (walkable / soakable)
  "pond": ["~", "0B", "00", false],    // Wellkeeper Pond
  "ice": ["=", "0C", "01", true],      // Frozen Lake in Winter
  "sand": [".", "09", "00", true],     // Brackenford Beach sand
  "mill": ["%", "09", "01", false],    // Corn Mill by Coop
  "doghouse": ["D", "08", "01", false],
  "stable": ["H", "09", "01", false],
  "vase": ["v", "0A", "01", false],
  "fireplace": ["^", "08", "01", false],
  "phone": ["P", "0C", "01", false],
  "trash": ["U", "03", "01", false],
  "stall": ["⌂", "03", "01", false],
  "maker": ["⚙", "0C", "01", false],
  "incub": ["O", "09", "01", false],
});

Object.assign(ITEMS, {
  // Seeds
  "Grass Seeds": [0, 0, "seed"],
  "Duskbell Flower Seeds": [0, 0, "seed"],
  "Pinwheel Daisy Seeds": [0, 0, "seed"],
  "Rosecap Flower Seeds": [0, 0, "seed"],
  "Emberbloom Flower Seeds": [0, 0, "seed"],
  "Grass": [20, 0, "forage"],
  "Emberbloom Flower": [200, 0, "forage"],
  "Wishing Moss": [90, 0, "forage"],
  // Wild Grasses & Forage
  "Greenmint": [100, 10, "forage"],
  "Goldenrod": [120, 12, "forage"],
  "Saffronleaf": [100, 10, "forage"],
  "Heatherwort": [120, 12, "forage"],
  "Woad": [100, 15, "forage"],
  "Nightshade": [10, 15, "forage"],
  "Frostwort": [150, 25, "forage"],
  "Poisonous Mushroom": [100, -25, "forage"],
  "Apple": [50, 8, "forage"],
  "SUGDW Apple": [500, 15, "forage"],
  "HMSGB Apple": [500, 15, "forage"],
  "AEPFE Apple": [500, 15, "forage"],
  "Honey": [50, 10, "forage"],
  "Duskbell Honey": [90, 14, "forage"],
  "Pinwheel Daisy Honey": [110, 14, "forage"],
  "Rosecap Honey": [100, 14, "forage"],
  "Emberbloom Honey": [160, 16, "forage"],
  "Spa-Boiled Egg": [80, 15, "animal"],
  // Egg & Mayonnaise Quality Ladder
  "Good Egg": [60, 10, "animal"],
  "High Egg": [80, 15, "animal"],
  "Golden Egg": [100, 20, "animal"],
  "P Egg": [180, 30, "animal"],
  "X Egg": [350, 50, "animal"],
  "Small Mayonnaise": [100, 10, "animal"],
  "Medium Mayonnaise": [150, 15, "animal"],
  "Large Mayonnaise": [200, 20, "animal"],
  "Golden Mayonnaise": [300, 30, "animal"],
  "P Mayonnaise": [450, 45, "animal"],
  "X Mayonnaise": [800, 75, "animal"],
  // Milk & Cheese Quality Ladder
  "Golden Milk": [300, 30, "animal"],
  "P Milk": [500, 45, "animal"],
  "X Milk": [800, 75, "animal"],
  "Small Cheese": [300, 15, "animal"],
  "Medium Cheese": [400, 20, "animal"],
  "Large Cheese": [500, 30, "animal"],
  "Golden Cheese": [600, 40, "animal"],
  "P Cheese": [750, 55, "animal"],
  "X Cheese": [1500, 90, "animal"],
  // Wool & Yarn Quality Ladder
  "Good Wool": [150, 0, "animal"],
  "Golden Wool": [600, 0, "animal"],
  "P Wool": [1000, 0, "animal"],
  "X Wool": [2000, 0, "animal"],
  "Small Yarn": [300, 0, "animal"],
  "Medium Yarn": [700, 0, "animal"],
  "Large Yarn": [800, 0, "animal"],
  "Golden Yarn": [1000, 0, "animal"],
  "P Yarn": [1500, 0, "animal"],
  "X Yarn": [4000, 0, "animal"],
  // Spring & Mirewater Mine Ores, Gems & Artifacts
  "Junk Ore": [1, 0, "ore"],
  "Sunbrass": [50, 0, "ore"],
  "Deepiron": [50, 0, "ore"],
  "Heirloom Stone": [20000, 0, "ore"],
  "Agate": [62, 0, "ore"],
  "Fluorite": [65, 0, "ore"],
  "Peridot": [68, 0, "ore"],
  "Topaz": [70, 0, "ore"],
  "Ruby": [75, 0, "ore"],
  "Emerald": [80, 0, "ore"],
  "Moon Stone": [55, 0, "ore"],
  "Sand Rose": [60, 0, "ore"],
  "Pink Diamond": [10000, 0, "ore"],
  "Alexandrite": [10000, 0, "ore"],
  // Jewels & Gems
  "Wellkeeper Jewel": [0, 0, "special"],
  "Reed Heron Jewel": [0, 0, "special"],
  "Truth Jewel": [0, 0, "special"],
  "Gem of the Wellkeeper": [0, 0, "special"],
  "Gem of the Reed Heron": [0, 0, "special"],
  "Gem of Truth": [0, 0, "special"],
  "Waystone": [0, 0, "tool"],
  "Pedometer": [0, 0, "tool"],
  "Heartseed": [0, 50, "special"],
  "Mystic Berry": [0, 50, "special"],
  // Fishing Kings & Sea Treasures
  "Catfish": [500, 40, "fish"],
  "Carp": [500, 40, "fish"],
  "Coelacanth": [1000, 60, "fish"],
  "Squid": [500, 40, "fish"],
  "Monkfish": [500, 40, "fish"],
  "Spa Catfish": [500, 40, "fish"],
  "Pirate Treasure": [10000, 0, "ore"],
  "Fossil of Ancient Fish": [5000, 0, "ore"],
  // Relics: buried curios from dig spots (and one from falling stars); the museum's Relics wing
  "Clay Whistle": [180, 0, "relic"],
  "Glass Float": [220, 0, "relic"],
  "Tin Soldier": [260, 0, "relic"],
  "Lantern Lens": [300, 0, "relic"],
  "Carved Acorn": [160, 0, "relic"],
  "Fossil Fern": [420, 0, "relic"],
  "Bronze Bell": [380, 0, "relic"],
  "Sun Coin": [600, 0, "relic"],
  "Star Fragment": [800, 0, "relic"],
  "Boot": [1, 0, "trash"],
  "Empty Can": [1, 0, "trash"],
  "Fish Bones": [1, 0, "trash"],
  // Shop Goods, Jewelry, Medicines & Ranch Tools
  "Flour": [50, 5, "ingredient"],
  "Oil": [50, 2, "ingredient"],
  "Curry Powder": [50, 2, "ingredient"],
  "Chocolate": [100, 10, "food"],
  "Wine": [300, 15, "food"],
  "Grape Juice": [200, 20, "food"],
  "Mending Tonic XL": [0, 150, "food"],
  "Brisk Tonic": [0, 50, "food"],
  "Brisk Tonic XL": [0, 100, "food"],
  "Animal Medicine": [0, 0, "tool"],
  "Miracle Potion": [0, 0, "tool"],
  "Bell": [0, 0, "tool"],
  "Basket": [0, 0, "tool"],
  "Dog Ball": [0, 0, "tool"],
  "Frisbee": [0, 0, "tool"],
  "Record Player": [0, 0, "special"],
  "Clock": [0, 0, "special"],
  "Mirror": [0, 0, "special"],
  "Refrigerator": [0, 0, "special"],
  "Cabinet": [0, 0, "special"],
  "Rug": [0, 0, "special"],
  "Golden Lumber": [100, 0, "material"],
  "Necklace": [2000, 0, "special"],
  "Earrings": [2000, 0, "special"],
  "Bracelet": [2000, 0, "special"],
  "Brooch": [2000, 0, "special"],
  "Perfume": [1500, 0, "special"],
  "Dress": [2500, 0, "special"],
  "Sunblock": [1000, 0, "special"],
  "Skin Lotion": [1000, 0, "special"],
  "Facial Pack": [1000, 0, "special"],
  // Extra Utensils
  "Whisk": [0, 0, "utensil"],
  "Rolling Pin": [0, 0, "utensil"],
  "Oven": [0, 0, "utensil"],
  "Seasoning Set": [0, 0, "utensil"],
  // Extra Cooked Dishes
  "Failed Dish": [1, -10, "dish"],
  "Hedgerow Tea": [0, 250, "dish"],
  "Relaxation Tea Leaves": [1000, 50, "ingredient"],
  "Relaxation Tea": [1200, 120, "dish"],
  "Cookies": [200, 25, "dish"],
  "Chocolate Cookies": [300, 35, "dish"],
  "Chocolate Cake": [500, 65, "dish"],
  "Pancakes": [250, 35, "dish"],
  "French Fries": [220, 30, "dish"],
  "Ketchup": [180, 10, "dish"],
  "Pizza": [450, 55, "dish"],
  "Cheese Fondue": [400, 50, "dish"],
  "Noodles": [250, 40, "dish"],
  "Curry Noodles": [400, 60, "dish"],
  "Tempura": [320, 45, "dish"],
  "Miso Soup": [150, 25, "dish"],
  "Ice Cream": [300, 40, "dish"],
  "Baked Sweet Potato": [240, 35, "dish"],
  "Apple Pie": [450, 55, "dish"],
});

FRUITS.add("Apple");
FRUITS.add("SUGDW Apple");
FRUITS.add("HMSGB Apple");
FRUITS.add("AEPFE Apple");

Object.assign(UTENSILS, {
  "Knife": 1500,
  "Frying Pan": 1200,
  "Pot": 1000,
  "Mixer": 1200,
  "Whisk": 500,
  "Rolling Pin": 750,
  "Oven": 2500,
  "Seasoning Set": 2500,
});

Object.assign(EXPANSIONS, {
  "Kitchen": [4000, 100, null, "A full kitchen counter for cooking 100+ dishes."],
  "Extension": [3000, 200, "Kitchen", "House Upgrade 1: Second room, Cabinet & Refrigerator."],
  "Bathroom": [30000, 580, "Extension", "House Upgrade 2 + Bathroom & Fireplace (+30 Stamina / -20 Fatigue bath)."],
  "Big Bed": [10000, 200, "Extension", "Required for marriage and adds +20 recovery."],
  "Coop Expansion": [5000, 420, null, "Expands Coop to 16 chickens and unlocks Mayonnaise Maker."],
  "Barn Expansion": [6800, 500, null, "Expands Barn to 16 cows/sheep and unlocks Cheese & Yarn Makers."],
  "Town Cottage": [100000, 999, "Bathroom", "Vacation villa in Town with the New Year's Gameshow TV!"],
});

Object.assign(RECIPES, {
  "Cookies": [[["Flour", 1], ["Egg", 1]], "Oven", 25, 200],
  "Chocolate Cookies": [[["Flour", 1], ["Egg", 1], ["Chocolate", 1]], "Oven", 35, 300],
  "Cake": [[["Flour", 1], ["Egg", 1], ["Milk", 1]], "Oven", 45, 350],
  "Chocolate Cake": [[["Flour", 1], ["Egg", 1], ["Milk", 1], ["Chocolate", 1]], "Oven", 65, 500],
  "Pancakes": [[["Flour", 1], ["Egg", 1], ["Milk", 1], ["Honey", 1]], "Frying Pan", 35, 250],
  "French Fries": [[["Potato", 1], ["Oil", 1]], "Frying Pan", 30, 220],
  "Ketchup": [[["Tomato", 1], ["Onion", 1]], "Mixer", 10, 180],
  "Pizza": [[["Flour", 1], ["Small Cheese", 1], ["Ketchup", 1]], "Oven", 55, 450],
  "Cheese Fondue": [[["Bread", 1], ["Small Cheese", 1]], "Pot", 50, 400],
  "Noodles": [[["Flour", 1]], "Rolling Pin", 40, 250],
  "Curry Noodles": [[["Flour", 1], ["Curry Powder", 1]], "Pot", 60, 400],
  "Tempura": [[["Flour", 1], ["Egg", 1], ["Oil", 1], ["any:fish", 1]], "Frying Pan", 45, 320],
  "Miso Soup": [[["any:crop", 1]], "Seasoning Set", 25, 150],
  "Ice Cream": [[["Milk", 1], ["Egg", 1]], "Whisk", 40, 300],
  "Baked Sweet Potato": [[["Sweet Potato", 1]], "Oven", 35, 240],
  "Apple Pie": [[["Apple", 1], ["Flour", 1], ["Egg", 1]], "Oven", 55, 450],
  "Relaxation Tea": [[["Relaxation Tea Leaves", 1]], "Pot", 120, 1200],
  "Mending Tonic": [[["Redroot", 1], ["Nightshade", 1], ["Honey", 1]], "Pot", 100, 250],
  "Mending Tonic XL": [[["Mending Tonic", 1], ["Bluewort", 1]], "Mixer", 150, 500],
  "Brisk Tonic": [[["Redroot", 1], ["Frostwort", 1], ["Honey", 1]], "Pot", 50, 300],
  "Brisk Tonic XL": [[["Brisk Tonic", 1], ["Greenmint", 1]], "Mixer", 100, 600],
  "Hedgerow Tea": [[["Failed Dish", 1], ["Mending Tonic", 1], ["Brisk Tonic", 1]], "Knife", 250, 1000],
  "X Egg": [[["Egg", 1], ["Good Egg", 1], ["High Egg", 1], ["Golden Egg", 1], ["P Egg", 1]], "Seasoning Set", 50, 350],
  "X Milk": [[["Small Milk", 1], ["Medium Milk", 1], ["Large Milk", 1], ["Golden Milk", 1], ["P Milk", 1]], "Seasoning Set", 75, 800],
});

Object.assign(BUILDINGS, {
  "winery": "Thornvale Vineyard",
  "sprites": "Hearthfolk Hut",
  "zack": "Otto & Ferreira's Beach House",
  "kai_shack": "Nico's Seaside Lodge",
  "cottage": "Town Cottage",
});

Object.assign(HOURS, {
  "winery": [9, 14, [5]],
  "sprites": [6, 22, []],
  "zack": [11, 16, []],
  "kai_shack": [11, 19, [6]],
  "cottage": [0, 24, []],
});

Object.assign(INTERIOR_LAYOUTS, {
  "winery": [
    "###################",
    "#ooo#....k....#ooo#",
    "#ooo#=========#ooo#",
    "#.................#",
    "#.oo..oo...oo..oo.#",
    "#.........1.......#",
    "#########D#########"
  ],
  "sprites": [
    "###################",
    "#b.b.b.#.k.#.b.b.b#",
    "#.................#",
    "#.1..2..3...4..5..#",
    "#.6....ctc.....7..#",
    "#.................#",
    "#########D#########"
  ],
  "zack": [
    "#################",
    "#HH#....k....#oo#",
    "#..#=========#..#",
    "#...............#",
    "#.ctc....1....o.#",
    "########D########"
  ],
  "cottage": [
    "#############",
    "#...........#",
    "#...........#",
    "#.ctc...ctc.#",
    "#...........#",
    "######D######"
  ],
});

// Add Remaining Villagers, Wellkeeper, Reed Heron, Ferreira, Nico, Corin, Elspeth, Clara, Meena, Wes, Otto, Edith, Toby
Object.assign(NPCS, {
  "Wellkeeper": {
    g: "W",
    col: "0C",
    home: "church",
    out: [6, 22],
    where: ["mountain", 47, 7],
    rain: true,
    bach: true,
    loves: ["Strawberry", "Pineapple", "Duskbell Flower", "Pinwheel Daisy", "Rosecap Flower", "Emberbloom Flower", "Relaxation Tea"],
    likes: ["Turnip", "Potato", "Cucumber", "Egg", "Milk", "Apple", "Honey"],
    hates: ["Junk Ore", "Boot", "Empty Can", "Poisonous Mushroom", "Failed Dish"],
    lines: [
      ["Tadaaa! I am the Wellkeeper of the misty spring! Cast an offering into my waters each day for lunar blessings!"],
      ["You tend your moonlit fields with rare devotion! Seek the 9 Wellkeeper Jewels deep inside Copperseam Mine."],
      ["You have won the trust of land, cavern, and spirit alike! My ancient heart belongs to you."],
    ],
  },
  "Reed Heron": {
    g: "e",
    col: "0B",
    home: "church",
    out: [8, 20],
    where: ["mountain", 15, 7],
    rain: true,
    bach: false,
    loves: ["Cucumber"],
    likes: ["Small Fish", "Medium Fish", "Large Fish"],
    hates: ["Junk Ore", "Failed Dish"],
    lines: [
      ["...Reed Heron. (Lantern-green eyes blink from the dark reeds. Try offering a crisp Cucumber.)"],
      ["...Crisp Cucumber. Bring ten to the misty shore and the Mystic Blue Berry is yours."],
      ["...The cold lake remembers you. Neither storm nor shadow-rain will weary your bones."],
    ],
  },
  "Ferreira": {
    g: "f",
    col: "09",
    home: "zack",
    out: [11, 16],
    where: ["town", 22, 12],
    rain: false,
    bach: false,
    loves: ["Gold", "Starsteel", "Diamond", "Pink Diamond", "Alexandrite", "SUGDW Apple"],
    likes: ["Apple", "Copper", "Silver", "Jade"],
    hates: ["Boot", "Empty Can", "Junk Ore"],
    lines: [
      ["Hehehe! Step close to my lantern-cart! I am Ferreira, merchant of rare seeds and curious oddities!"],
      ["Seeking elusive Cabbage, Pineapple, or Pepper seeds? Or an antique Frisbee for your hound?"],
      ["For a connoisseur of valley mysteries, I even guard a Jewel of Truth and a haunted-sounding Record Player!"],
    ],
  },
  "Nico": {
    g: "N",
    col: "0E",
    home: "kai_shack",
    out: [9, 19],
    where: ["beach", 20, 12],
    rain: false,
    bach: true,
    loves: ["Pineapple", "Corn", "Large Fish", "Oil", "Flour", "Bread", "Omelet"],
    likes: ["Egg", "Tomato", "Onion", "Pumpkin"],
    hates: ["Turnip", "Sweet Potato", "Junk Ore"],
    lines: [
      ["Hey! Nothing beats salty sea-mist and a crackling beach brazier. Grab a skewer at my shack!"],
      ["Folks up in town whisper that I'm a ghost who vanishes every autumn, but you actually pull up a chair."],
      ["Maybe I don't need to sail away when the fog rolls in... not if you're waiting on shore."],
    ],
  },
  "Corin": {
    g: "C",
    col: "0E",
    home: "winery",
    out: [13, 18],
    where: ["woods", 35, 20],
    rain: false,
    bach: false,
    loves: ["Wine", "Grape Juice", "Wild Grape", "Sashimi", "Grilled Fish", "Cucumber"],
    likes: ["Eggplant", "Cheese Fondue", "Tomato", "Spinach"],
    hates: ["Junk Ore", "Failed Dish"],
    lines: [
      ["Welcome to Thornvale Vineyard! Our deep cellar casks rest cool beneath the twilight pines."],
      ["When autumn mist settles on the trellises, we'll need sturdy hands for the dusk grape harvest."],
      ["Raise a dark-ruby glass to a fine vintage and an even finer neighbor!"],
    ],
  },
  "Elspeth": {
    g: "E",
    col: "0A",
    home: "winery",
    out: [13, 17],
    where: ["town", 33, 13],
    rain: false,
    bach: false,
    loves: ["Wine", "Honey", "Rosecap Flower", "Medium Fish", "Mushroom"],
    likes: ["Milk", "Duskbell Flower", "Tomato", "Carrot"],
    hates: ["Failed Dish", "Junk Ore"],
    lines: [
      ["Oh, hello dear! Have you met my Corin? Get me started on old Brackenford folklore and I'll talk till midnight!"],
      ["Our daughter moved away to the bright city, so having Felix help around the twilight cellar really lifted Corin's heart."],
      ["You're always welcome in our candlelit tasting room — and at the square for tea!"],
    ],
  },
  "Otto": {
    g: "o",
    col: "0D",
    home: "zack",
    out: [16, 18],
    where: ["farm", 20, 7],
    rain: true,
    bach: false,
    loves: ["Large Fish", "Sunbrass", "Diamond", "Cucumber", "Tomato", "Curry Noodles"],
    likes: ["Small Fish", "Medium Fish", "Egg", "Apple"],
    hates: ["Poisonous Mushroom", "Junk Ore"],
    lines: [
      ["Hey there! My lantern-wagon rolls by your shipping bin at 5:00 PM sharp — rain, fog, or Harvest Moon."],
      ["Cast a line off Brackenford Beach after twilight! My old rod still hooks silver shadows."],
      ["Your crates are heavier every dusk! Your grandfather's old farm is alive again."],
    ],
  },
  "Wes": {
    g: "w",
    col: "0D",
    home: "mayor",
    out: [9, 19],
    where: ["town", 38, 15],
    rain: true,
    bach: false,
    loves: ["Cake", "Hot Milk", "Spa-Boiled Egg", "Small Fish", "Apple Pie"],
    likes: ["Potato", "Egg", "Honey", "Apple", "Bread"],
    hates: ["Poisonous Mushroom", "Redroot"],
    lines: [
      ["Good day! Patrolling the lantern-posts and delivering Brackenford's letters is my solemn duty!"],
      ["All quiet on the beat — aside from a few playful Lantern Wisps trailing my mailbag after 6:00 PM."],
      ["If I ever seal a letter to Thornvale by candlelight, I hope my handwriting doesn't shake."],
    ],
  },
  "Curator": {
    g: "Ω",
    col: "0C",
    home: "museum",
    out: null,
    where: null,
    rain: true,
    bach: false,
    loves: ["Diamond", "Pink Diamond", "Alexandrite", "Duskbell Flower"],
    likes: ["Copper", "Silver", "Gold", "Starsteel", "Medicinal Herb"],
    hates: ["Junk Ore", "Boot", "Empty Can"],
    lines: [
      ["Welcome to the Brackenford Curio Museum. Bring me an odd fish, cavern ore, relic, or harvest and I'll label it by candlelight."],
      ["Every donated curiosity restores a forgotten chapter of our hollow's history — and earns a stipend from the town chest."],
      ["The velvet cases shimmer like a secret archive now. Thank you for keeping Brackenford's memory alive."],
    ],
  },
});

// Make all 5 original Bachelors also eligible for Heart Events & Promise Ribbon (Remake + Classic support!)
for (const bachelor of ["Rowan", "Dennis", "Felix", "Dr. Sayer", "Nico"]) {
  if (NPCS[bachelor]) {
    NPCS[bachelor].bach = true;
  }
}

Object.assign(BIRTHDAYS, {
  "Wellkeeper": [0, 8],
  "Ferreira": [3, 19],
  "Nico": [1, 22],
  "Corin": [3, 15],
  "Elspeth": [2, 11],
  "Otto": [1, 29],
  "Wes": [1, 4],
});

// All 20+ Festivals across Spring, Summer, Fall, and Winter
Object.assign(FESTIVALS, {
  "0,1": ["New Year's Festival", 9, 18, "newyear"],
  "0,8": ["Spring Well Dressing Day", 10, 18, "goddess"],
  "0,14": ["Spring Thanksgiving", 9, 18, "spring_thanks"],
  "0,18": ["Spring Horse Race", 10, 18, "horserace"],
  "0,22": ["Cooking Festival", 10, 18, "cooking"],
  "1,1": ["Beach Day Frisbee Contest", 10, 18, "beach"],
  "1,7": ["Hen Show Festival", 10, 18, "sumo"],
  "1,8": ["Egg Hunt", 10, 16, "egghunt"],
  "1,20": ["Cow Festival", 10, 18, "cowfest"],
  "1,24": ["Fireworks Festival", 18, 22, "fireworks"],
  "2,3": ["Music Festival", 18, 22, "music"],
  "2,9": ["Harvest Supper", 10, 18, "harvest"],
  "2,13": ["Moon Viewing Festival", 18, 22, "moon"],
  "2,18": ["Fall Horse Race", 10, 18, "horserace"],
  "2,21": ["Sheep Festival", 10, 18, "sheepfest"],
  "2,30": ["Pumpkin Festival", 10, 18, "pumpkin"],
  "3,2": ["Ambrose's Winter Request", 9, 18, "winter_req"],
  "3,14": ["Winter Thanksgiving", 10, 18, "thanks"],
  "3,24": ["Lantern Night Festival", 18, 22, "starry"],
  "3,25": ["Stocking Festival", 9, 18, "stocking"],
  "3,30": ["New Year's Eve Noodles", 18, 23, "nye"],
});

export interface SpriteDef {
  name: string;
  colorName: string;
  col: string;
  grass: string;
  bday: [number, number];
}

export const SPRITES: SpriteDef[] = [
  { name: "Crumb", colorName: "Red", col: "08", grass: "Redroot", bday: [2, 14] },
  { name: "Drowse", colorName: "Orange", col: "09", grass: "Saffronleaf", bday: [3, 22] },
  { name: "Snout", colorName: "Yellow", col: "0A", grass: "Goldenrod", bday: [2, 10] },
  { name: "Wisp", colorName: "Green", col: "0B", grass: "Greenmint", bday: [1, 16] },
  { name: "Puddle", colorName: "Blue", col: "0C", grass: "Bluewort", bday: [0, 26] },
  { name: "Grumble", colorName: "Indigo", col: "0D", grass: "Woad", bday: [2, 15] },
  { name: "Brass", colorName: "Purple", col: "0E", grass: "Heatherwort", bday: [0, 4] },
];

export const TV_SHOPPING_ITEMS: [string, number, string][] = [
  ["Clock", 2000, "A moon-dial pendulum clock that ticks softly in your farmhouse."],
  ["Mirror", 1000, "An antique silvered glass that reveals your look and lingering fatigue."],
  ["Refrigerator", 2500, "A cool cellar icebox for harvests and midnight cooking ingredients."],
  ["Cabinet", 2500, "A cedar curio chest for cavern gems — and whispers of the Gem of Truth."],
  ["Knife", 1500, "Silver-honed blade for crisp salads, sashimi, and sushi."],
  ["Frying Pan", 1200, "Heavy black-iron skillet for stir-fries, omelets, and griddle cakes."],
  ["Pot", 1000, "Cast-iron hearth cauldron for stews, curries, and spiced teas."],
  ["Mixer", 1200, "Brass apothecary grinder for juices and potent XL elixirs."],
  ["Whisk", 500, "Copper whisk for velvet batters and sweet midnight treats."],
  ["Rolling Pin", 750, "Turned ashwood pin for hearth noodles and flaky autumn crusts."],
  ["Oven", 2500, "Brick hearth oven for pumpkin pies, spiced cakes, and warm loaves."],
  ["Seasoning Set", 2500, "Apothecary jars of Sugar, Salt, Vinegar, Soy Sauce, and Miso."],
  ["Rug", 5000, "A woven harvest-moon hearth rug that softens winter chills."],
  ["Heartseed", 10000, "A luminous hollow-berry that raises your max Stamina by +10!"],
];

export const HEART_EVENTS: Record<string, [string, string, string, string]> = {
  "Odessa": [
    "Black Heart Event: Odessa topples a stack of folklore tomes in the candlelit Library. You gather them together, and she blushes behind her spectacles.",
    "Purple Heart Event: Odessa shares her manuscript by tallow-light — a gothic tale of a lantern-farmer and a shy forest spirit.",
    "Blue Heart Event: On misty Beacon Hill, Odessa gives you a pressed Duskbell bookmark and confesses you inspired her story's hero.",
    "Yellow Heart Event: Silas invites you to candlelit supper; Odessa beams as you praise her spiced autumn vegetable stew.",
  ],
  "Priya": [
    "Black Heart Event: At the General Store, Priya slips you a complimentary pouch of Grass Seeds so your dark pasture won't stay bare.",
    "Purple Heart Event: Priya asks you to help choose between Duskbell and Rosecap seeds for her mother's twilight border garden.",
    "Blue Heart Event: In Thornvale's dim cellar, Corin unseals a vintage pressed the year Priya was born — and she clinks glasses with you.",
    "Yellow Heart Event: Priya cooks her proudest hearth-dish; it's slightly scorched around the edges, yet eating every bite wins her smile.",
  ],
  "Juniper": [
    "Black Heart Event: A speckled hen flutters into the evening mist outside the Feathercote; you scoop it gently back into Juniper's arms.",
    "Purple Heart Event: Juniper asks for a twilight tour of your homestead — she's enchanted by your lantern-lit rows and friendly beasts!",
    "Blue Heart Event: Beside the steaming Hot Spring, Juniper hands you a lucky clay charm she shaped and vows to always cheer you on.",
    "Yellow Heart Event: Rosalind and Dennis invite you in out of the fog, and Juniper proudly serves her golden herb omelet.",
  ],
  "Margit": [
    "Black Heart Event: Toby scrapes his knee chasing shadows past the Apothecary; you steady him while Margit wraps his bandage.",
    "Purple Heart Event: Margit asks for quiet encouragement as she studies herbal tinctures late into the night alongside Dr. Sayer.",
    "Blue Heart Event: On her afternoon off, Margit brings warm wrapped sandwiches to make sure Brackenford's hardest worker eats properly.",
    "Yellow Heart Event: Along the misty beach, Margit speaks softly of her grandmother Edith and how much your steady kindness anchors her.",
  ],
  "Tess": [
    "Black Heart Event: At Gideon's Inn, Tess slides a steaming cauldron-sized platter across the oak table to test your farmer's appetite!",
    "Purple Heart Event: Dusting the creaky upper rafters of the Inn, Tess slips off a stool straight into your arms, blushing bright as embers.",
    "Blue Heart Event: Tess entrusts you with her mother's antique clockwork Music Box — its lullaby still chimes softly in the dark.",
    "Yellow Heart Event: Gideon leans over the hearth and quietly admits he'd sleep easy knowing someone steadfast as you looked after Tess.",
  ],
  "Wellkeeper": [
    "Black Heart Event: The Wellkeeper rises from the moonlit waterfall in rings of cyan mist to applaud your first 10 offerings.",
    "Purple Heart Event: She tests your lore of Brackenford's crops, moons, and creatures, laughing like wind-chimes at your answers.",
    "Blue Heart Event: She bathes your boots in silver starlight and gifts you a luminous Frostwort plucked from the mist.",
    "Yellow Heart Event: She whispers that only a true keeper of furrow, cavern, and lantern-tide may claim her hand in marriage.",
  ],
};

export const RIVAL_PAIRS: [string, string, string][] = [
  ["Odessa", "Rowan", "Rowan lingers in Odessa's candlelit library after forging, trading old metalcraft lore for quiet chapters."],
  ["Priya", "Dennis", "Dennis and Priya trade childhood ghost stories beside the misty stream where they grew up."],
  ["Juniper", "Nico", "Juniper visits Nico's brazier-lit beach shack, enchanted by his tales of green-lantern ships beyond the cape."],
  ["Margit", "Dr. Sayer", "Dr. Sayer commends Margit's steady hand with midnight tinctures and admits the clinic would falter without her."],
  ["Tess", "Felix", "Tess carries a steaming lantern-lunch out to Felix and coaxes him to trade the road for Brackenford's hearth."],
];


// ---------------------------------------------------------------- outer-region content
// Original forage, fish and landmark text for the four outer regions:
// Cedar Hollow (woods), Skyline Ridge (ridge), Willow Bend (river) and Lighthouse Point (point).

Object.assign(ITEMS, {
  // Cedar Hollow: woodland greens, berries and mushrooms
  "Fiddlehead": [60, 5, "forage"],
  "Blackberry": [60, 5, "forage"],
  "Chanterelle": [150, 7, "forage"],
  "Cedar Cone": [40, 0, "forage"],
  // Skyline Ridge: alpine herbs and flowers
  "Mountain Thyme": [80, 6, "forage"],
  "Edelweiss": [150, 0, "forage"],
  "Juniper Berry": [90, 4, "forage"],
  // Willow Bend: riverbank plants
  "Watercress": [60, 6, "forage"],
  "Cattail": [70, 0, "forage"],
  "Willow Catkin": [80, 0, "forage"],
  // Lighthouse Point: shoreline finds
  "Kelp": [50, 5, "forage"],
  "Samphire": [70, 6, "forage"],
  "Spiral Shell": [80, 0, "forage"],
  "Sea Glass": [120, 0, "forage"],
  // Willow Bend river fish
  "Willow Chub": [70, 6, "fish"],
  "Speckled Trout": [160, 10, "fish"],
  "Burbot": [180, 11, "fish"],
  "Elder Sturgeon": [800, 50, "fish"],
  // Lighthouse Point sea fish
  "Crab": [180, 12, "fish"],
  "Mackerel": [90, 7, "fish"],
  "Rockfish": [130, 9, "fish"],
  "Sea Bass": [220, 13, "fish"],
  "Storm Marlin": [900, 55, "fish"],
});

FRUITS.add("Blackberry");

Object.assign(FORAGE_GLYPH, {
  "Fiddlehead": ["f", "0B"],
  "Blackberry": ["%", "0F"],
  "Chanterelle": ["n", "09"],
  "Cedar Cone": ["o", "09"],
  "Mountain Thyme": ["t", "0E"],
  "Edelweiss": ["*", "07"],
  "Juniper Berry": ["%", "0D"],
  "Watercress": ["w", "0B"],
  "Cattail": ["!", "09"],
  "Willow Catkin": ["*", "04"],
  "Kelp": ["&", "0B"],
  "Samphire": ["\"", "0B"],
  "Spiral Shell": ["@", "0A"],
  "Sea Glass": ["o", "0C"],
});

/** Seasonal forage for each outer region (other maps use the valley-wide FORAGE lists). */
export const REGION_FORAGE: Record<string, Record<string, string[]>> = {
  grove: {
    Spring: ["Fiddlehead", "Medicinal Herb", "Goldenrod", "Pinwheel Daisy"],
    Summer: ["Blackberry", "Medicinal Herb", "Redroot", "Heatherwort"],
    Fall: ["Mushroom", "Chanterelle", "Cedar Cone", "Saffronleaf"],
    Winter: ["Cedar Cone", "Frostwort", "Nightshade"],
  },
  woods: {
    Spring: ["Fiddlehead", "Bamboo Shoot", "Medicinal Herb", "Duskbell Flower"],
    Summer: ["Blackberry", "Wild Grape", "Medicinal Herb", "Greenmint"],
    Fall: ["Chanterelle", "Mushroom", "Truffle", "Poisonous Mushroom"],
    Winter: ["Cedar Cone", "Nightshade", "Bluewort"],
  },
  ridge: {
    Spring: ["Mountain Thyme", "Medicinal Herb", "Goldenrod", "Pinwheel Daisy"],
    Summer: ["Edelweiss", "Mountain Thyme", "Woad", "Heatherwort"],
    Fall: ["Juniper Berry", "Redroot", "Saffronleaf", "Mushroom"],
    Winter: ["Juniper Berry", "Frostwort", "Bluewort"],
  },
  river: {
    Spring: ["Watercress", "Willow Catkin", "Greenmint", "Bluewort"],
    Summer: ["Watercress", "Cattail", "Rosecap Flower", "Bluewort"],
    Fall: ["Cattail", "Wild Grape", "Redroot", "Mushroom"],
    Winter: ["Willow Catkin", "Bluewort", "Nightshade"],
  },
  point: {
    Spring: ["Kelp", "Spiral Shell", "Sea Glass"],
    Summer: ["Samphire", "Kelp", "Spiral Shell", "Sea Glass"],
    Fall: ["Kelp", "Spiral Shell", "Sea Glass"],
    Winter: ["Spiral Shell", "Sea Glass"],
  },
};

/** One weighted line in a catch table. `seasons` limits it (0 Spring .. 3 Winter); `rod` adds weight per rod level. */
export interface CatchEntry {
  item: string;
  w: number;
  seasons?: number[];
  rod?: number;
}

/** A region's catch table: a weighted, seasonal draw, plus a rare catch that needs a better rod. */
export interface CatchTable {
  fish: CatchEntry[];
  rare: string;
  /** Minimum Fishing Rod level for the rare catch. */
  rareRod: number;
  /** Chance per catch at that level (+1% for each level above it). */
  rareChance: number;
  /** Multiplier on the rare chance on rainy or stormy days. */
  stormBoost?: number;
}

/** Waters with their own fish: the river at Willow Bend and the sea off Lighthouse Point. */
export const REGION_CATCH: Record<string, CatchTable> = {
  river: {
    fish: [
      { item: "Small Fish", w: 30 },
      { item: "Willow Chub", w: 26 },
      { item: "Medium Fish", w: 18, rod: 2 },
      { item: "Speckled Trout", w: 12, seasons: [0, 2], rod: 2 },
      { item: "Burbot", w: 14, seasons: [3], rod: 2 },
      { item: "Large Fish", w: 6, rod: 3 },
      { item: "Boot", w: 3 },
      { item: "Empty Can", w: 3 },
    ],
    rare: "Elder Sturgeon",
    rareRod: 2,
    rareChance: 0.04,
  },
  point: {
    fish: [
      { item: "Small Fish", w: 22 },
      { item: "Mackerel", w: 24, seasons: [0, 1] },
      { item: "Rockfish", w: 20, rod: 1 },
      { item: "Medium Fish", w: 14, rod: 2 },
      { item: "Sea Bass", w: 12, seasons: [1, 2], rod: 2 },
      { item: "Large Fish", w: 6, rod: 3 },
      { item: "Fish Bones", w: 4 },
    ],
    rare: "Storm Marlin",
    rareRod: 3,
    rareChance: 0.03,
    stormBoost: 3,
  },
};

/** Distinct, permanent fishing pockets. The mark is visible on water and names a fish
 * already in the regional table; it increases that fish's weight, not the rare roll. */
export const FISH_POCKETS = [
  { map: 'river', x: 35, y: 19, glyph: '◎', fish: 'Willow Chub', habitat: 'slow river eddy' },
  { map: 'point', x: 30, y: 17, glyph: '≋', fish: 'Rockfish', habitat: 'rocky sea water' },
] as const;
export const FISH_POCKET_WEIGHT = 2;

/** Skyline Ridge lookout: what tomorrow's weather looks like from the top. */
export const LOOKOUT_VIEW: Record<string, string> = {
  Sunny: "Mist curls thin in the hollow while the horizon gleams clear to the sea. Tomorrow looks fair.",
  Rain: "Low slate clouds gather like cloaks above the cape. Expect rain tomorrow.",
  Typhoon: "A towering wall of violet storm-cloud wheels in off the sea — a fierce gale comes tomorrow!",
  Snow: "Pale winter fog settles heavy across the cedar peaks. Expect snow tomorrow.",
  Blizzard: "The far ridges have vanished into howling white — a blizzard sweeps the hollow tomorrow!",
};
/** The lookout's once-a-day lift. */
export const LOOKOUT_STAMINA = 30;
export const LOOKOUT_FATIGUE = 10;

/** Cedar Hollow's mossy pond: chance that a forage pickup finds a second one on a lucky day. */
export const HOLLOW_LUCK_CHANCE = 0.3;

/** Relics a dig spot can turn up (Star Fragments only come from falling stars). */
export const DIG_RELICS = ['Clay Whistle', 'Glass Float', 'Tin Soldier', 'Lantern Lens', 'Carved Acorn', 'Fossil Fern', 'Bronze Bell', 'Sun Coin'];
/** Ore and gems a dig spot can turn up. */
export const DIG_ORES = ['Copper', 'Silver', 'Gold', 'Agate', 'Moon Stone', 'Sand Rose'];
/** Outdoor maps that grow dig spots, and how many each may hold at once. */
export const DIG_MAPS = ['farm', 'mountain', 'beach', 'woods', 'ridge', 'river', 'point', 'grove'];
export const DIG_CAP = 2;
/** Chance a good night's sleep brings a surprise (glowmoths, a falling star or a doorstep parcel). */
export const NIGHT_SURPRISE_CHANCE = 0.18;
/** Gems a fallen star can hold beside its Star Fragment. */
export const STAR_GEMS = ['Moon Stone', 'Sand Rose', 'Topaz', 'Ruby', 'Emerald', 'Diamond'];

/** Lighthouse Point: the old keeper's log, read one page a day at the sign. */
export const LIGHTHOUSE_INTRO =
  "Lighthouse Point — The keeper vanished into a winter fog years ago, yet the green-rimmed lantern still turns on stormy nights. A salt-stained logbook hangs under the sign.";
export const LIGHTHOUSE_LOG: string[] = [
  "First night. I lit the beacon at dusk, and a silent green skiff with a pale stripe glided round the Point and blinked its lantern twice. Thank you, I think it meant.",
  "Every gale since, the phantom skiff returns: two emerald blinks through the spray, then gone. I leave an extra tallow lantern on the rocks in case its wick fails.",
  "I asked down at the harbor. Nobody in Brackenford owns a green boat with a white stripe. The oldest net-mender whispered nobody ever did — at least not in living memory.",
  "My final night here. I rigged the clockwork lamp to wake itself whenever storm-clouds gather. If you ever spy two sea-green blinks on the dark tide, blink back for me.",
];

/** What you see in a Lighthouse Point tide pool. */
export const TIDE_POOL_TEXT =
  "A glassy dark tide pool among the sea-rocks. Pale crabs tiptoe under kelp fronds, and a crimson anemone pulses slowly like a sunken lantern.";

/** A Friday-evening scene at Gideon's Inn (task 01). */
export interface InnScene {
  id: string;
  title: string;
  /** Villagers at the table; listening or joining raises friendship with each. */
  cast: string[];
  /** What you hear if you only listen. */
  listen: [string, string][];
  /** The menu label for taking part. */
  join: string;
  /** What happens when you take part. */
  joined: [string, string][];
}

/** Friday evenings run 6 PM - 10 PM; the inn picks one scene per Friday. */
export const INN_EVENING_DAY = 4; // WEEKDAYS index: Fri
export const INN_EVENING_HOURS: [number, number] = [18, 22];
export const INN_LISTEN_FRIEND = 1;
export const INN_JOIN_FRIEND = 3;
export const INN_CARDS_POT = 100;

export const INN_SCENES: InnScene[] = [
  {
    id: 'cards',
    title: 'Candlelit cards at the corner table',
    cast: ['Gideon', 'Ingrid', 'Corin'],
    listen: [
      ['Ingrid', 'Three moons of a kind. Read it and weep, Gideon.'],
      ['Gideon', "That's three Veil-Moon Fridays running. I'm checking those cards for cedar-charm dust."],
      ['Corin', 'Deal me in again. A cellar-keeper knows patience outlasts any omen.'],
    ],
    join: 'Take the empty lantern-lit chair',
    joined: [
      ['Gideon', 'Pull up a stool. House rules: no betting the homestead, just tonight’s silver pot.'],
    ],
  },
  {
    id: 'recipes',
    title: 'Cauldron swap by the hearth',
    cast: ['Tess', 'Elspeth', 'Rosalind'],
    listen: [
      ['Elspeth', 'A splash of twilight grape must in the stew. Corin swears he catches the ghost of it — he cannot.'],
      ['Rosalind', 'Fold duskbell honey into your bread dough; the crust browns like October lanterns.'],
      ['Tess', "Dad says recipes belong in dusty ledgers. Mine change every time the wind rattles the flue!"],
    ],
    join: 'Trade a farm recipe by the stove',
    joined: [
      ['Tess', 'Ooh, roasted with autumn herbs and skins on? I am trying that tomorrow. Take a warm plate home!'],
    ],
  },
  {
    id: 'story',
    title: "Abel's lantern-flood tale",
    cast: ['Abel', 'Hilde'],
    listen: [
      ['Abel', 'The autumn the river mist swallowed the valley, we hauled seed sacks up to the mine road by tallow-light.'],
      ['Hilde', 'Hmph. And I hammered the iron barn hinges through that whole dark gale. Still swinging true.'],
      ['Abel', 'Every furrow in Brackenford started with somebody stubborn enough to outlast the fog.'],
    ],
    join: 'Ask what old Brackenford was like',
    joined: [
      ['Abel', 'Before the town road, folk crossed Willow Bend by lantern-ferry. My father swore wisps guided the oar.'],
      ['Hilde', 'Old miners said the deep shafts hummed warmer back then. Bring me whatever glints down there.'],
    ],
  },
  {
    id: 'ghost_story',
    title: 'Ghost stories by the roaring hearth',
    cast: ['Gideon', 'Ingrid', 'Corin'],
    listen: [
      ['Ingrid', "Folks swear the old Ironwood forge still rings on Veil Moons with a phantom smith's hammer."],
      ['Gideon', 'Hmph. As long as he wipes his boots before stepping into my Inn, he can warm by my fire.'],
      ['Corin', "I've caught cedar-smoke in the cellar on dead-calm nights. Maybe old friends still check the casks."],
    ],
    join: 'Share a lantern-lit ghost tale',
    joined: [
      ['Gideon', 'Once heard three polite knocks at midnight — opened the latch and found only a glowing duskbell on the step.'],
    ],
  },
  {
    id: 'spring_herbs',
    title: 'Apothecary debate by the leaded glass',
    cast: ['Silas', 'Odessa', 'Dr. Sayer'],
    listen: [
      ['Silas', 'Wild spring herbs hold twice their midnight scent if plucked before the mist burns off!'],
      ['Dr. Sayer', 'Empirically, Silas, the chemistry is identical — though a quiet twilight walk does wonders for the pulse.'],
      ['Odessa', 'I press one blossom from every moon-cycle into the library grimoire so we never lose a season.'],
    ],
    join: 'Share what is blooming in your loam',
    joined: [
      ['Silas', 'Aha! Plant duskbell beside your Bee House and the whole meadow tastes like moonlit spring!'],
      ['Dr. Sayer', 'Accept a warm herbal draught on the house — steady farmers deserve sound sleep.'],
    ],
  },
  {
    id: 'summer_cider',
    title: 'Spiced cider & phantom sea shanties',
    cast: ['Corin', 'Elspeth', 'Nico', 'Felix'],
    listen: [
      ['Nico', 'Down the foggy coast we sang shanties while knotting nets — keeps the sea-ghosts tapping along.'],
      ['Corin', 'Pour another round of cool blackberry cider, Elspeth! That chorus deserves a second lantern!'],
      ['Felix', 'Never pictured myself humming ghost-shanties in a hollow tavern, yet here my boot goes.'],
    ],
    join: 'Clap along and raise a mug',
    joined: [
      ['Elspeth', 'That is the spirit! Brackenford feels warmest when the whole hearth joins the refrain.'],
      ['Nico', 'Cast off the pier at dusk tomorrow — the tide-shadows bite twice as bold after a good song!'],
    ],
  },
  {
    id: 'fall_bakeoff',
    title: 'Harvest-moon pie-crust council',
    cast: ['Tess', 'Rosalind', 'Juniper'],
    listen: [
      ['Juniper', 'Chilled butter, nimble hands, and spiced orchard pear — that is the secret to a whisper-light crust.'],
      ['Rosalind', 'Brush the crimped rim with Duskbell Honey before sliding it into the hearth-oven!'],
      ['Tess', 'Wait until Dad smells roasted pumpkin and clove — he will carve it before the lanterns are lit!'],
    ],
    join: 'Taste-test the warm slices',
    joined: [
      ['Tess', 'Official judge verdict? Ha — look at that grin! Wrap a warm wedge for tomorrow’s dawn.'],
      ['Juniper', 'You can always tell moon-tended farm ingredients by the very first bite.'],
    ],
  },
  {
    id: 'winter_forge',
    title: 'Anvil sparks & deep-cavern lore',
    cast: ['Rowan', 'Hilde', 'Gideon'],
    listen: [
      ['Rowan', 'Cracked three shadowed geodes before dusk — one held a Star Shard humming like a tiny lantern.'],
      ['Hilde', 'Clean strike, lad. Never force dark stone; listen until the seam whispers where to split.'],
      ['Gideon', 'Save your elbows for the cauldron-spoon, you two. Winter nights are far too spooky for cold stew.'],
    ],
    join: 'Ask about the haunted mine depths',
    joined: [
      ['Rowan', 'Haul any Geodes you find straight to the forge — 25G and I will crack them clean under the hood!'],
      ['Hilde', 'Watch for hollow pitfall cracks down deep, farmer. Quick drop into shadow, rough on the knees!'],
    ],
  },
];

/** Task 04: Rowan's two-chapter request. Chapter one asks for Copperseam Mine copper. */
export const GRAY_COPPER_QTY = 3;
export const GRAY_COPPER_REWARD = 300;
export const GRAY_QUEST_FRIEND = 5;

/** Task 33: the labeled Valley Map. Where each outdoor region sits on the schematic grid. */
export const VALLEY_GRID: Record<string, [number, number]> = {
  ridge: [2, 0],
  mountain: [2, 1],
  grove: [0, 2],
  farm: [1, 2],
  town: [2, 2],
  river: [3, 2],
  woods: [1, 3],
  beach: [2, 3],
  point: [3, 3],
};

/** Short region names for the narrow schematic boxes. */
export const VALLEY_SHORT: Record<string, string> = {
  farm: 'Your Farm',
  town: 'Town',
  mountain: "Beacon",
  beach: 'Beach',
  woods: 'Cedar',
  ridge: 'Ridge',
  river: 'Willow',
  point: 'Point',
  grove: 'Ironwood',
};

export interface ValleyLandmark {
  id: string;
  name: string;
  glyph: string;
  map: string;
  x: number;
  y: number;
  /** The building it stands for, when it keeps shop hours. */
  bid?: string;
  /** Only on the map once this village project is built (see Game.valley_landmarks()). */
  when?: 'footbridge';
}

/** Major landmarks, each with its own symbol. Positions are the door or sign on its map. */
export const VALLEY_LANDMARKS: ValleyLandmark[] = [
  { id: 'farmhouse', name: 'Your farmhouse', glyph: '▣', map: 'farm', x: 8, y: 5 },
  { id: 'forge', name: "Hilde's Forge", glyph: '⚒', map: 'grove', x: 18, y: 16, bid: 'blacksmith' },
  { id: 'quarry', name: 'Old Quarry', glyph: '▙', map: 'grove', x: 23, y: 5 },
  { id: 'supermarket', name: 'Supermarket', glyph: '$', map: 'town', x: 8, y: 6, bid: 'supermarket' },
  { id: 'mayor', name: "Mayor's house", glyph: '▦', map: 'town', x: 57, y: 6, bid: 'mayor' },
  { id: 'church', name: 'Church', glyph: '†', map: 'town', x: 67, y: 6, bid: 'church' },
  { id: 'square', name: 'Market Cross board', glyph: '✦', map: 'town', x: 42, y: 10 },
  { id: 'clinic', name: 'Clinic', glyph: '♥', map: 'town', x: 8, y: 19, bid: 'clinic' },
  { id: 'inn', name: "Gideon's Inn", glyph: '☻', map: 'town', x: 22, y: 19, bid: 'inn' },
  { id: 'library', name: 'Library', glyph: '▤', map: 'town', x: 50, y: 19, bid: 'library' },
  { id: 'museum', name: 'Museum', glyph: '◉', map: 'town', x: 65, y: 19, bid: 'museum' },
  { id: 'carpenter', name: "Ingrid's workshop", glyph: '▮', map: 'mountain', x: 40, y: 6, bid: 'carpenter' },
  { id: 'spring_mine', name: 'Copperseam Mine', glyph: '▼', map: 'mountain', x: 52, y: 4 },
  { id: 'lake_mine', name: 'Mirewater Mine', glyph: '◣', map: 'mountain', x: 15, y: 8 },
  { id: 'goddess', name: 'Wellkeeper Pond', glyph: '❀', map: 'mountain', x: 44, y: 8 },
  { id: 'hot_spring', name: 'Hot Spring', glyph: '≋', map: 'mountain', x: 5, y: 17 },
  { id: 'lookout', name: 'Ridge lookout', glyph: '▲', map: 'ridge', x: 33, y: 6 },
  { id: 'poultry', name: 'Feathercote', glyph: '●', map: 'woods', x: 44, y: 6, bid: 'poultry' },
  { id: 'yodel', name: 'Highmeadow Dairy', glyph: '♉', map: 'woods', x: 57, y: 6, bid: 'yodel' },
  { id: 'winery', name: 'Winery', glyph: '♠', map: 'woods', x: 35, y: 18, bid: 'winery' },
  { id: 'pier', name: 'Beach pier', glyph: '≈', map: 'beach', x: 30, y: 12 },
  { id: 'sprites', name: 'Hearthfolk hut', glyph: '✿', map: 'river', x: 53, y: 9 },
  { id: 'footbridge', name: 'Willow Bend footbridge', glyph: '≡', map: 'river', x: 31, y: 18, when: 'footbridge' },
  { id: 'zack', name: 'Otto & Ferreira', glyph: '¦', map: 'point', x: 23, y: 9, bid: 'zack' },
  { id: 'lighthouse', name: 'Lighthouse', glyph: '☾', map: 'point', x: 45, y: 10 },
];

/**
 * Task 12, small public works: Ingrid and Silas rebuild the Willow Bend footbridge once the
 * valley chips in. Materials come from forestry (Lumber), mining (Copper) and the farm
 * (crop_qty of any one crop, to feed the crew).
 */
export const PUBLIC_WORKS = {
  name: 'Willow Bend footbridge',
  needs: { Lumber: 12, Copper: 2 } as Record<string, number>,
  crop_qty: 3,
  /** Days from the last delivery to the finished bridge. */
  days: 2,
  /** Friendship with each helper when it opens. */
  friend: 5,
  helpers: ['Ingrid', 'Silas'],
};

// ---------------------------------------------------------------- companion planting (mechanics task 17)
/**
 * One pairing to start with: a Duskbell Flower in bloom draws bees to the Cucumber vines around it
 * (the eight tiles that touch it), and each of those gives one more cucumber every picking. Both
 * are spring crops on sale from the first day (Cucumber at Hollis's, Duskbell at Ferreira's), and the
 * flower blooms in 6 days, before the vines are ready at 9.
 */
export const COMPANION = { helper: 'Duskbell Flower', crop: 'Cucumber', bonus: 1 } as const;

// ---------------------------------------------------------------- seed saving (mechanics task 19)
/**
 * Where each Maker stands on the farm once Hilde installs it (mechanics task 30), and how many
 * in-game hours a batch takes. The Mayonnaise Maker is under the coop, west of its door; the Cheese
 * and Yarn Makers flank the barn door. The clock keeps running through the night for a batch.
 */
export const MAKER_SPOTS: Record<string, { x: number; y: number; hours: number; by: string }> = {
  'Mayonnaise Maker': { x: 18, y: 6, hours: 4, by: 'coop' },
  'Cheese Maker': { x: 30, y: 6, hours: 8, by: 'barn' },
  'Yarn Maker': { x: 34, y: 6, hours: 6, by: 'barn' },
};

/** One piece of a finished-goods order: any of `any` counts (lowest grade handed over first). */
export interface OrderPiece {
  label: string;
  any: string[];
  qty: number;
  /** Where it comes from, for the board. */
  where: string;
}

/**
 * Orders for finished goods (mechanics task 32): a small bundle from one villager, posted on the
 * Market Cross board beside the single-item requests. Pieces can be handed over a few at a time; the
 * board shows which are still missing, and the reward comes when the bundle is complete. An order
 * is only posted once everything in it can be made (`needs`): a Kitchen, and any Maker named.
 */
export const ORDERS: {
  id: string;
  npc: string;
  title: string;
  pieces: OrderPiece[];
  reward: number;
  needs: { kitchen?: boolean; makers?: string[] };
}[] = [
  {
    id: 'inn_supper',
    npc: 'Gideon',
    title: 'a supper basket for the inn',
    pieces: [
      { label: 'Bread', any: ['Bread'], qty: 1, where: "Hollis's General Store, 100G" },
      { label: 'Pickled Turnip', any: ['Pickled Turnip'], qty: 1, where: 'Kitchen: 2 Turnip' },
      { label: 'Dried Herbs', any: ['Dried Herbs'], qty: 1, where: 'Kitchen: 3 Medicinal Herb' },
    ],
    reward: 650,
    needs: { kitchen: true },
  },
  {
    id: 'inn_cheese',
    npc: 'Gideon',
    title: 'a cheese board for the inn',
    pieces: [
      { label: 'Bread', any: ['Bread'], qty: 1, where: "Hollis's General Store, 100G" },
      { label: 'Cheese', any: ['Small Cheese', 'Medium Cheese', 'Large Cheese', 'Golden Cheese', 'P Cheese', 'X Cheese'], qty: 2, where: 'Cheese Maker, from your cows\' milk' },
      { label: 'Dried Herbs', any: ['Dried Herbs'], qty: 1, where: 'Kitchen: 3 Medicinal Herb' },
    ],
    reward: 1500,
    needs: { kitchen: true, makers: ['Cheese Maker'] },
  },
  {
    id: 'manna_scarf',
    npc: 'Elspeth',
    title: 'yarn for a winter scarf',
    pieces: [{ label: 'Yarn', any: ['Small Yarn', 'Medium Yarn', 'Large Yarn', 'Golden Yarn', 'P Yarn', 'X Yarn'], qty: 2, where: 'Yarn Maker, from your sheep\'s wool' }],
    reward: 1200,
    needs: { makers: ['Yarn Maker'] },
  },
];
/** Days an order stays on the board, and the days before the next one after it is filled or lapses. */
export const ORDER_DAYS = 7;
export const ORDER_GAP = 2;

/**
 * Compost (mechanics task 18): weeds cut on the farm and crops you add from the rucksack go on the
 * heap; overnight every COMPOST_SCRAPS scraps rot down into one Compost. Spread on tilled soil, it
 * gives COMPOST_BONUS more at that tile's next harvest, then it is used up.
 */
export const COMPOST_SCRAPS = 5;
export const COMPOST_BONUS = 1;

/**
 * One crab pot (mechanics task 39): Nico's old pot hangs off the end of the Brackenford Beach pier, at
 * [map, x, y] (a water tile; you stand on the pier end just north of it). Set it one day, haul it on
 * a later trip. The bait decision: a fish draws crabs; unbaited it is a gamble.
 */
export const TRAP_SPOT: [string, number, number] = ['beach', 32, 20];

/**
 * Weather worth exploring (mechanics task 35): the morning after a rainy or stormy day (outside
 * winter), FLUSH_COUNT extra mushrooms come up in Cedar Hollow, from this season's list. The TV
 * forecast and Today's Plan say so on the rainy day; the morning report says so when it happens.
 */
export const MUSHROOM_FLUSH: Record<string, string[]> = {
  Spring: ['Mushroom', 'Chanterelle'],
  Summer: ['Mushroom', 'Chanterelle'],
  Fall: ['Mushroom', 'Chanterelle', 'Truffle'],
};
export const FLUSH_COUNT = 5;

/**
 * A pet's morning clue (mechanics task 29): a dog with at least DOG_CLUE_AFF affection picks up a
 * scent each morning, pointing at something already out in the valley: a mushroom from a rain flush,
 * or a fresh dig spot away from the farm.
 */
export const DOG_CLUE_AFF = 30;

/**
 * Villagers remember milestones (mechanics task 03): the first time you talk to them after something
 * happens, they bring it up instead of small talk, once. `{item}` / `{case}` are filled in.
 */
export const MILESTONE_LINES = {
  /** Otto, after your first shipment ({item}: what you have shipped most of). */
  first_shipment: "Still remember the first lantern-lit crate I hauled from your bin. {item}, wasn't it? You've woken this whole hollow back up.",
  /** The curator, once per museum case you complete. */
  museum_case: 'The {case} case is complete, thanks to you. Guests linger by candlelight reading every card—I inked your name on the brass plaque.',
  /** Neighbours who notice the footbridge you helped rebuild at Willow Bend. */
  footbridge: {
    Juniper: 'I crossed the new Willow Bend footbridge at twilight yesterday! Even the river wisps seem to like it.',
    Dennis: "That footbridge you and Ingrid raised is sturdy as oak. Keeps boots dry above the mist, too.",
    Tess: 'Dad says folks from Willow Bend stroll in for hot stew every evening now that the footbridge is back!',
    Odessa: 'I read on the new Willow Bend footbridge at dusk. The dark river hums a gentler tune from up there.',
    Margit: "Grandma can cross at Willow Bend again without fearing the slippery stones. She sends her warmest thanks.",
  } as Record<string, string>,
};

/**
 * Hives with seasonal honey (mechanics task 22): the wild hive in the farm tree at HIVE_SPOT. Its bees
 * visit flowers in bloom within HIVE_RANGE tiles; the flower with the most blooms flavours the day's
 * honey, and each flavour has villagers who love it as a gift. No flowers nearby: plain Honey.
 */
export const HIVE_SPOT: [number, number] = [7, 6];
export const HIVE_RANGE = 8;
export const HONEY_FLAVOURS: Record<string, { item: string; fans: string[] }> = {
  'Duskbell Flower': { item: 'Duskbell Honey', fans: ['Odessa', 'Margit', 'Rosalind'] },
  'Pinwheel Daisy': { item: 'Pinwheel Daisy Honey', fans: ['Pip', 'Juniper'] },
  'Rosecap Flower': { item: 'Rosecap Honey', fans: ['Elspeth', 'Juniper'] },
  'Emberbloom Flower': { item: 'Emberbloom Honey', fans: ['Wellkeeper', 'Dr. Sayer'] },
};

/**
 * Places to stop and sit (mechanics task 44): the Town Green bench, the farmhouse porch and the
 * Skyline Ridge lookout. Each has a scene at sunset (5-8 PM) and in a light rain; a friend may be
 * there on the right evening (weekday index, 0 = Mon). The porch's company is your spouse, or a
 * well-loved dog.
 */
export const SEATS: Record<string, { map: string; x: number; y: number; title: string; sunset: string; rain: string; friend?: { npc: string; weekday: number; line: string } }> = {
  green: {
    map: 'town',
    x: 22,
    y: 6,
    title: 'Town Green bench',
    sunset: 'Lantern-amber spills over the pond as carp break the dark glass. Market Cross settles into cozy twilight hush.',
    rain: 'Soft rain rings the pond like tiny silver bells. The mist smells of wet moss, woodsmoke, and duskbell.',
    friend: { npc: 'Odessa', weekday: 4, line: 'Odessa sits beside you with a closed ghost-tale in her lap. "Fridays I watch the lanterns wake one by one. You too?"' },
  },
  porch: {
    map: 'farm',
    x: 9,
    y: 6,
    title: 'Porch bench',
    sunset: 'Your furrows turn amber, then indigo. Somewhere beyond the cedar fence a barn owl calls and the first wisps blink awake.',
    rain: 'Rain drums softly on the cedar eaves while your porch lantern hums. The moonlit soil drinks deep tonight.',
  },
  lookout: {
    map: 'ridge',
    x: -1,
    y: -1,
    title: 'Skyline Ridge lookout',
    sunset: 'The sun sinks behind the lighthouse cape and the whole hollow turns copper, then haunted violet.',
    rain: 'Long silver veils of rain drift across the pine ridge while Brackenford’s windows glow like scattered embers below.',
    friend: { npc: 'Felix', weekday: 6, line: 'Felix sits quietly on a mossy boulder. "Sundays I climb up here to watch the valley lanterns come on. Good to share the fog with someone."' },
  },
};
/** Stamina from a good sit, once a day per seat. */
export const SEAT_REST = 15;

/**
 * Work a row (mechanics task 54): C previews up to ROW_MAX tiles ahead that the Hoe or Watering Can can
 * work in one walk; each further press (hold it to repeat) works one tile and steps on. The row stops at
 * an obstacle, an empty can, or when the next tile would take stamina below the chosen reserve.
 */
export const ROW_MAX = 6;
export const ROW_STAMINA_RESERVE = 10;
export const ROW_RESERVES = [10, 30, 50] as const;
export const ROW_STEP_STAMINA = 2;
export const ROW_TOOLS = ['Hoe', 'Watering Can'];

/**
 * Named farm plots (mechanics task 42): a Plot Sign stands on open field; the tilled tiles within
 * PLOT_RADIUS of it (each counted for its nearest sign) are that plot, and Today's Plan uses its name.
 */
export const PLOT_RADIUS = 4;
export const PLOT_MAX = 6;
export const PLOT_SIGN_PRICE = 50;
export const PLOT_NAME_MAX = 16;

/** Valley postcards (mechanics task 46): how many the album keeps. */
export const POSTCARD_MAX = 12;

/**
 * A tiny regional contest (mechanics task 14): the Evening Catch at Willow Bend. On CONTEST_WEEKDAY
 * evenings from Spring to Fall (not on festival days), fish caught at Willow Bend between the two
 * hours count; land CONTEST_GOAL of them for that season's ribbon on the farmhouse mantel.
 */
export const CONTEST_MAP = 'river';
export const CONTEST_WEEKDAY = 2; // WEEKDAYS index: Wed
export const CONTEST_HOURS: [number, number] = [18, 20];
export const CONTEST_GOAL = 3;
export const CONTEST_SEASONS = [0, 1, 2];

/**
 * Favors from close neighbors (mechanics task 05): on a free afternoon a good friend offers one
 * specific favor for tomorrow. Accepted, it sits in Today's Plan until the morning it happens.
 * `kind` is what they do; `offer` is their line, `plan` the Today's Plan wording before and on the day,
 * `done` the morning report, `memory` the Villager Notes entry.
 */
export interface FavorDef {
  kind: 'feed' | 'water' | 'hours';
  offer: string;
  plan: string;
  done: string;
  memory: string;
}
export const FAVORS: Record<string, FavorDef> = {
  Dennis: {
    kind: 'feed',
    offer: "I'm up before the mist lifts anyway. Want me to feed your hens tomorrow at dawn? I'll bring my own grain.",
    plan: 'Dennis feeds your chickens',
    done: 'Dennis slipped through the dawn mist and fed your chickens, just as promised.',
    memory: 'Dennis came through the early fog to feed your chickens with his own grain.',
  },
  Felix: {
    kind: 'water',
    offer: "I'm awake early watching the dew settle. Mind if I water your furrows tomorrow morning?",
    plan: 'Felix waters your field',
    done: 'Felix arrived by lantern-dawn and watered your furrows quietly before sunrise.',
    memory: 'Felix watered your moonlit field one early morning, just to help.',
  },
  Odessa: {
    kind: 'hours',
    offer: "I'm inking tomorrow's shop hours for the library lantern-board. Shall I copy a note for your porch too?",
    plan: "Odessa leaves a note of the day's shop hours",
    done: "Odessa tucked a neat note of today's shop hours under your porch lantern (see Today's Plan).",
    memory: "Odessa penned out a day's shop hours for you in her neat midnight ink.",
  },
};
/** Friendship a neighbor needs before offering a favor, and the hours of a "free afternoon". */
export const FAVOR_FRIENDSHIP = 60;
export const FAVOR_HOURS: [number, number] = [12, 18];
/** Days before the same neighbor offers again, and how many dry crops Felix waters. */
export const FAVOR_GAP = 7;
export const FAVOR_WATER_MAX = 12;
/** The shops on Odessa's note, in her order. */
export const FAVOR_SHOPS = ['supermarket', 'blacksmith', 'poultry', 'carpenter', 'clinic', 'library'];

/**
 * Museum exhibits that tell a story (mechanics task 16): an ore, a fish and a relic from one region.
 * When all three are donated the curator sets them out together, reads the exhibit's note and gives
 * a lead to another discovery.
 */
// ---------------------------------------------------------------- mine side chambers (mechanics task 40)
/**
 * Now and then a mine floor has a sealed side chamber in its wall. The rock pattern hints at what is
 * inside. Breaking in takes time and shakes the floor: the way down is buried, so the player chooses
 * between the pocket and the next ladder.
 */
export type PocketKind = 'seam' | 'geode' | 'moss';
export const POCKETS: Record<PocketKind, { tile: string; look: string; holds: string; weight: number }> = {
  seam: { tile: 'pocket_seam', look: 'Ghostly metallic seams vein a thin, humming cavern wall.', holds: 'a handful of this floor\'s ore', weight: 5 },
  geode: { tile: 'pocket_geode', look: 'Pale crystal eyes speckle the stone, echoing hollow when tapped.', holds: 'one rare stone', weight: 3 },
  moss: { tile: 'pocket_moss', look: 'Luminous cave-moss and old cedar beams frame a bricked-up hollow.', holds: 'an old miner\'s cache', weight: 3 },
};
export const POCKET_CHANCE = 0.3;
export const POCKET_MIN_FLOOR = 2;
export const POCKET_MINUTES = 30;
export const POCKET_STAMINA = 4;

export const EXHIBITS: { id: string; title: string; pieces: string[]; note: string; lead: string }[] = [
  {
    id: 'river',
    title: 'Willow Bend: the old ferry crossing',
    pieces: ['Agate', 'Willow Chub', 'Clay Whistle'],
    note: 'Mist-smoothed agate, a pale willow chub, and the clay whistle the old ferryman blew into the fog. Some still hear its echo on Veil Moons.',
    lead: 'The phantom ferry once drifted all the way to the cape. Sea-glass floats still wash up along Lighthouse Point.',
  },
  {
    id: 'coast',
    title: 'Lighthouse Point: the fishing fleet',
    pieces: ['Sand Rose', 'Mackerel', 'Glass Float'],
    note: 'A dune sand rose, silver mackerel, and a netted glass float from the old fleet. The solitary lighthouse guided every skiff home through the squalls.',
    lead: "The keeper's log tells of a silver phantom fish that only strikes off the Point during a storm. None has ever rested in our hall.",
  },
];

/** Thematic museum wings added in next-tier mechanics (Tasks 57, 74, 75) — kept separate from EXHIBITS so original [ore, fish, relic] exhibits keep their strict invariant. */
export const SPECIAL_EXHIBITS: { id: string; title: string; pieces: string[]; note: string; lead: string }[] = [
  {
    id: 'celestial',
    title: 'Celestial Hall: Whispering Skyfalls',
    pieces: ['Starlight Shard', 'Comet Dust', 'Meteorite Ore'],
    note: 'Starlight Shard, Comet Dust, and Meteorite Ore plucked from warm craters after Summer meteor showers over Brackenford.',
    lead: 'Watch the valley on clear Summer nights — falling stars drop glowing Star Rocks before dawn.',
  },
  {
    id: 'insects',
    title: 'Insects Wing: Lantern-Keepers on the Wing',
    pieces: ['Monarch Butterfly', 'Dusk Firefly', 'Maple Moth', 'Snow Beetle'],
    note: 'Four elusive valley insects netted beside twilight blossoms, hearth lamps, and winter pines.',
    lead: 'Equip your Bug Net and creep softly toward perched insects on foot.',
  },
  {
    id: 'fossils',
    title: 'Valley Fossils: Bones of Ancient Brackenford',
    pieces: ['Trilobite', 'Ammonite', 'Fern Imprint', 'Amber Beetle', 'Ancient Fang', 'River Nautilus', 'Wing Bone', 'Stone Egg'],
    note: 'Eight ancient impressions unearthed from pale star-cracks along Brackenford’s misty trails.',
    lead: 'Watch for subtle star-cracks (*) in soft valley earth each morning and hoe them up for appraisal.',
  },
];

export const ALL_EXHIBITS = [...EXHIBITS, ...SPECIAL_EXHIBITS];

/**
 * One recipe to start with: set aside three Cucumbers and dry their seeds into one bag (which sows
 * a 3x3 patch like a bought one). Three cucumbers ship for less than the bag costs at Hollis's, so it
 * is a fair trade, not free seed: the harvest goes to the next planting instead of the bin or pot.
 */
export const SEED_SAVING: { crop: string; need: number; bags: number }[] = [{ crop: 'Cucumber', need: 3, bags: 1 }];

// ---------------------------------------------------------------- Saturday stall (mechanics task 09)
export const STALL_DAY = 5; // WEEKDAYS index: Sat
/** Stock the stall before noon; shoppers come by on the hour until it closes. */
export const STALL_STOCK_BY = 12;
export const STALL_CLOSE = 17;
export const STALL_SLOTS = 3;
export const STALL_SLOT_MAX = 5;
/** Where the stall stands: the east side of Market Cross, clear of the road to the beach. */
export const STALL_SPOT: [number, number] = [40, 16];
/** What a market stall can carry: produce and food, by ITEMS category. */
export const STALL_CATEGORIES = ['crop', 'forage', 'fish', 'animal', 'food', 'dish'];
/** What shoppers pay over the shipping price, by how much they like the good. */
export const STALL_MARKUP = { love: 1.5, like: 1.25, neutral: 1.1 } as const;
/**
 * Task 10: two market regulars with a shopping list each week. Gideon stocks the inn's pantry with
 * plain staples; Rosalind hunts for one unusual flower of the season. Their lists are known all
 * week (Today's Plan, the market sign, the stocking menu), so filling the three slots is a choice
 * between what they want and what sells to everyone else.
 */
export const MARKET_SHOPPERS = {
  pantry: { name: 'Gideon', hour: 12, each: 3, markup: 1.6, wants: 2 },
  flower: { name: 'Rosalind', hour: 15, each: 2, markup: 2 },
} as const;
/**
 * Preserves (mechanics task 31): kitchen goods that keep. Pickled Turnip and Dried Herbs need no
 * utensil (spring turnips and spring herbs); Strawberry Jam needs a Pot. Their use in town: when
 * the fields go quiet, Gideon stocks the inn's pantry, so in Fall and Winter one of his two picks at
 * the Saturday stall is always a preserve.
 */
export const PRESERVES = ['Pickled Turnip', 'Dried Herbs', 'Strawberry Jam'];
/** The seasons (0 Spring … 3 Winter) when Gideon asks for a preserve. */
export const PRESERVE_SEASONS = [2, 3];
/** What Gideon may ask for: eggs any week, these crops in their own season. */
export const PANTRY_STAPLES = ['Egg', 'Potato', 'Turnip', 'Cabbage', 'Onion', 'Corn', 'Tomato', 'Carrot', 'Sweet Potato', 'Spinach'];
/** The unusual flower Rosalind hunts for, by season (each one grows or can be foraged then). None in winter. */
export const MARKET_FLOWERS: string[][] = [['Pinwheel Daisy', 'Duskbell Flower'], ['Rosecap Flower', 'Edelweiss'], ['Emberbloom Flower'], []];
export const STALL_SIGN =
  'Saturday Lantern Market — On Saturdays this wooden stall is yours. Lay out up to three farm curios before noon; villagers drift by on the hour until 5 PM and pay generously for favorites.';

// ---------------------------------------------------------------- farm works
// Silas's crossed crops, the orchard's pear, and the placeable farm pieces. The numbers live in
// farm-works.ts; this block only registers them with the shared item, crop, recipe and tile tables.
const HYBRID_GLYPH: Record<string, string> = { 'Rose Turnip': 'o', Sunstripe: '8', 'Amber Root': 'v', Snowheart: '*' };
for (const h of HYBRIDS) {
  CROPS[h.crop] = [h.season, 0, h.grow, 0, h.value, HYBRID_GLYPH[h.crop] ?? 'o', h.color];
  ITEMS[h.crop] = [h.value, 8, 'crop'];
  ITEMS[`${h.crop} Seeds`] = [0, 0, 'seed'];
  ITEMS[h.dish] = [h.value * 3, 18, 'dish'];
  RECIPES[h.dish] = [[[h.crop, 2]], null, 18, h.value * 3];
}
ITEMS['Orchard Pear'] = [110, 10, 'crop'];
ITEMS['Pear Preserve'] = [360, 16, 'dish'];
RECIPES['Pear Preserve'] = [[['Orchard Pear', 2]], null, 16, 360];
ITEMS[SAPLING] = [SAPLING_PRICE, 0, 'special'];
for (const [name, p] of Object.entries(FARM_PIECES)) {
  ITEMS[name] = [Math.floor(p.price / 2), 0, 'special'];
  TILES[p.tile] = [p.glyph, p.color, '00', p.walk];
}
// Cask Rack states reuse the maker colours: grey empty (farm_cask), orange working, green ready.
TILES['farm_cask_work'] = ['◙', '0C', '00', false];
TILES['farm_cask_ready'] = ['◙', '0A', '00', false];
for (const [kind, k] of Object.entries(CASK_KINDS) as [CaskKind, (typeof CASK_KINDS)[CaskKind]][]) {
  AGE_TIERS.forEach((_, i) => { if (!ITEMS[k.items[i]]) ITEMS[k.items[i]] = [salePrice(kind, i), k.stamina, k.cat]; });
}
TILES['orchard_tree'] = ['♣', '0A', '00', false];
TILES['rain_barrel'] = ['▥', '0C', '00', false];
TILES['greenhouse_frame'] = ['▦', '0B', '00', false];
// New feature tiles & items (tasks 15, 27, 28, 36, 48 & G15)
TILES['pantry'] = ['▤', '09', '00', false];
TILES['stamp_bench'] = ['⊞', '0C', '00', false];
TILES['perch'] = ['╤', '09', '00', false];
TILES['shade_tree'] = ['♣', '0B', '00', false];
TILES['pet_bowl'] = ['◡', '0A', '00', false];
TILES['scarf'] = ['≈', '08', '00', true];
ITEMS['Block Print'] = [120, 0, 'special'];
ITEMS['Brackenford Potluck Stew'] = [420, 45, 'dish'];
RECIPES['Brackenford Potluck Stew'] = [[['any:crop', 2], ['any:forage', 1]], 'Pot', 45, 420];
ITEMS['Crimson Scarf'] = [0, 0, 'special'];
// Geodes, Geode Minerals, Flower Honeys, Morel & new tiles (Fishing/Mining/Artisan/Town Rank)
ITEMS['Geode'] = [60, 0, 'ore'];
ITEMS['Frozen Geode'] = [95, 0, 'ore'];
ITEMS['Magma Geode'] = [140, 0, 'ore'];
ITEMS['Quartz'] = [110, 0, 'ore'];
ITEMS['Amethyst'] = [220, 0, 'ore'];
ITEMS['Sunstone'] = [320, 0, 'ore'];
ITEMS['Moonstone'] = [340, 0, 'ore'];
ITEMS['Star Shard'] = [520, 0, 'ore'];
ITEMS['Wild Honey'] = [180, 18, 'ingredient'];
ITEMS['Duskbell Honey'] = [310, 22, 'ingredient'];
ITEMS['Rosecap Honey'] = [380, 25, 'ingredient'];
ITEMS['Emberbloom Honey'] = [460, 28, 'ingredient'];
ITEMS['Morel'] = [145, 16, 'forage'];
TILES['pitfall'] = ['○', '08', '00', true];
TILES['farm_bee_ready'] = ['⌂', '0B', '00', false];
TILES['farm_mlog_ready'] = ['♠', '0B', '00', false];
TILES['town_lantern'] = ['†', '0A', '00', false];
TILES['town_flowerbox'] = ['❀', '0E', '00', false];
// Next-tier mechanics items, recipes & tiles (Tasks 57–85)
// Task 57: Celestial star fragments
ITEMS['Starlight Shard'] = [320, 0, 'relic'];
ITEMS['Comet Dust'] = [280, 0, 'relic'];
ITEMS['Meteorite Ore'] = [360, 0, 'ore'];
// Task 58: Weekly porch gifts
ITEMS['Bluejay Feather'] = [95, 0, 'forage'];
ITEMS['Luna Moth Wing'] = [125, 0, 'forage'];
ITEMS['Shiny Pebble'] = [85, 0, 'forage'];
// Task 64 & 84: Farmhouse decor & coziness milestone rewards
for (const decor of [
  'Harvest Wallpaper',
  'Copper Hearth Trim',
  'Sunlit Kitchen Shelf',
  'Winter Pine Trim',
  'Woven Hearth Mat',
  'Pressed-Flower Wall Frame',
  'Brass Mantel Lantern',
  'Heirloom Sunburst Quilt',
]) {
  ITEMS[decor] = [250, 0, 'special'];
}
// Task 65: Weekly Cooking Contest League trophy recipes
ITEMS["Gideon's Reserve Chowder"] = [520, 55, 'dish'];
RECIPES["Gideon's Reserve Chowder"] = [[['any:fish', 2], ['Small Milk', 1]], 'Pot', 55, 520];
ITEMS['Golden Honey Tart'] = [490, 50, 'dish'];
RECIPES['Golden Honey Tart'] = [[['Wild Honey', 1], ['Egg', 2]], 'Oven', 50, 490];
ITEMS['Golden Valley Feast'] = [640, 65, 'dish'];
RECIPES['Golden Valley Feast'] = [[['any:crop', 3], ['any:forage', 1]], 'Pot', 65, 640];
ITEMS['Tidewater Bisque'] = [560, 55, 'dish'];
RECIPES['Tidewater Bisque'] = [[['any:fish', 2], ['Herb Tea', 1]], 'Pot', 55, 560];
// Task 66: Golden Milk (300G) and Golden Wool (600G) already exist in ITEMS and Cheese/Yarn Makers.
// Task 68: Deep-Delve exclusive mineral
ITEMS['Starheart Crystal'] = [980, 0, 'ore'];
// Task 74: Seasonal insects
for (const [name, price] of [
  ['Monarch Butterfly', 85],
  ['Meadow Ladybug', 65],
  ['Pond Damselfly', 95],
  ['Amber Cicada', 110],
  ['Dusk Firefly', 130],
  ['Emerald Beetle', 145],
  ['Hearth Cricket', 90],
  ['Maple Moth', 125],
  ['Acorn Weevil', 105],
  ['Snow Beetle', 135],
  ['Frost Moth', 155],
  ['Pine Mantis', 165],
] as const) {
  ITEMS[name] = [price, 0, 'forage'];
}
// Task 75: Buried fossils & appraised species
ITEMS['Unidentified Fossil'] = [65, 0, 'relic'];
for (const [name, price] of [
  ['Trilobite', 210],
  ['Ammonite', 230],
  ['Fern Imprint', 185],
  ['Amber Beetle', 260],
  ['Ancient Fang', 245],
  ['River Nautilus', 225],
  ['Wing Bone', 255],
  ['Stone Egg', 290],
] as const) {
  ITEMS[name] = [price, 0, 'relic'];
}
// Task 77: Sunday Root Market
ITEMS['Golden Turnip Bundle'] = [100, 12, 'crop'];
ITEMS['Spoiled Turnips'] = [5, 0, 'forage'];
// Task 78: Wind-chime shards
ITEMS['Clay Chime Shard'] = [120, 0, 'relic'];
ITEMS['Copper Chime Shard'] = [175, 0, 'relic'];
// Task 81: Lost-and-found neighbor items
for (const lost of [
  "Rowan's Brass Caliper",
  "Odessa's Pocket Sketchbook",
  "Rosalind's Recipe Tin",
  "Nico's Brass Compass",
  "Silas's Reading Spectacles",
]) {
  ITEMS[lost] = [0, 0, 'special'];
}
// Task 83: Mystery Islet coastal items
if (!ITEMS['Seaweed']) ITEMS['Seaweed'] = [60, 10, 'forage'];
if (!ITEMS['Clam']) ITEMS['Clam'] = [85, 10, 'forage'];
if (!ITEMS['Coral']) ITEMS['Coral'] = [140, 0, 'forage'];
// Task 67, 83, 85: Valley Legacy Landmarks, Mystery Islet Ferry, and Guest Cottage tiles
TILES['legacy_gazebo'] = ['⌂', '0A', '00', false];
TILES['legacy_boathouse'] = ['⌂', '0C', '00', false];
TILES['legacy_observatory'] = ['☾', '0D', '00', false];
TILES['ferry_boat'] = ['≈', '0C', '00', false];
TILES['guest_cottage'] = ['⌂', '0E', '00', false];
TILES['dusk_firefly'] = ['✦', '0A', '00', true];

