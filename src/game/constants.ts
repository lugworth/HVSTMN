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
        "Oh... hello. I'm Odessa. My father and I run the library.",
        "The mountain herbs are so interesting this time of year."
      ],
      [
        "I've been writing a novel. Please don't tell anyone!",
        "You can learn so much from books. And from farming, I suppose."
      ],
      [
        "When you visit, the words just seem to flow...",
        "I hope you'll come to the library again soon. I'll be waiting."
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
        "Hmph, the new farmer, huh? I'm Priya. My parents run the Supermarket.",
        "This town is so boring. Nothing ever happens here."
      ],
      [
        "You're working pretty hard on that farm. Not bad.",
        "Market Cross is nice at night. ...Not that I'm inviting you."
      ],
      [
        "I used to want to leave this town. Now I'm not so sure. Funny, huh?",
        "Don't look at me like that! ...Okay, you can look."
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
        "Hi hi! I'm Juniper! We raise chickens at the Feathercote!",
        "My brother Dennis is soooo overprotective."
      ],
      [
        "Your farm is getting so cute! Do you have chickens yet? You should!",
        "I picked flowers on the mountain today. Wanna see?"
      ],
      [
        "Ehehe... being with you makes me all fluttery!",
        "Let's go on an adventure someday, okay? Just us!"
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
        "Hello, I'm Margit, the nurse at the Clinic. Don't overwork yourself!",
        "If you feel tired, eat something. Your body will thank you."
      ],
      [
        "You look healthy today. Are you eating your vegetables?",
        "My little brother Toby is a handful, but I love him."
      ],
      [
        "I worry about you, you know. Please take care of yourself... for me.",
        "Seeing you smile is the best medicine."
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
        "Hi! I'm Tess! My dad Gideon runs the Inn. Come eat with us!",
        "I'm terrible at cooking but great at fixing things!"
      ],
      [
        "Dad says I should act more like a lady. As if!",
        "Your crops would make a great stew. Hint hint!"
      ],
      [
        "You're the only one who doesn't mind when I'm covered in grease.",
        "Hey... come by the Inn tonight? I'll save you a seat."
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
        "Ho ho! Welcome to Brackenford! I'm Mayor Ambrose.",
        "If you need anything, just ask! Hm hm!"
      ],
      [
        "Your farm is coming along nicely! Your grandfather would be proud.",
        "Market Cross is the heart of our little town!"
      ],
      [
        "Brackenford is lucky to have you, my friend! Ho ho!"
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
        "...I'm Rowan. Apprentice at the blacksmith. Got a problem?",
        "Gramps works me to the bone."
      ],
      [
        "Bring ore if you want your tools upgraded. Good ore.",
        "...Your tools are holding up. Not bad."
      ],
      [
        "...Thanks for always stopping by. I mean it."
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
        "Oh... hi. I'm Felix. I'm just passing through. I think.",
        "The lake is calm today."
      ],
      [
        "Brackenford feels like it could be home. Maybe.",
        "I've been looking for work. Doesn't seem to be much around."
      ],
      [
        "Thanks for talking to me. It means more than you know."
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
        "I'm Dennis. I look after the chickens. And stay away from my sister.",
        "Chickens are smarter than people think."
      ],
      [
        "Hey, you're alright. For a farmer.",
        "Fill their feed boxes every day and they'll lay every day."
      ],
      [
        "Juniper talks about you a lot. ...I suppose that's okay."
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
        "Do you like cows? I like cows."
      ],
      [
        "Grandpa says you work really hard!",
        "Can I visit your farm sometime?"
      ],
      [
        "You're my best friend in the whole world!"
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
        "W-welcome to the Supermarket. Please, take your time.",
        "My wife Meena handles... most things."
      ],
      [
        "Seeds sell well this time of year. I think."
      ],
      [
        "You're one of our best customers. Thank you, really."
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
        "Hmph. I'm Hilde. Bring me ore and gold and I'll make your tools sing.",
        "Copper, Silver, Gold, Starsteel. That is the path of the craftsman."
      ],
      [
        "You treat your tools well. Good."
      ],
      [
        "You remind me of myself when I was young. Hmph."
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
        "Welcome to Gideon's Inn! Hungry? Lunch is always on.",
        "Tess's a good kid. Wish she'd wear a dress once in a while."
      ],
      [
        "You look like you need a hot meal."
      ],
      [
        "You're always welcome here, friend!"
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
        "I'm the town doctor. Hmm. You should get more sleep.",
        "A Mending Tonic will restore your strength in a pinch."
      ],
      [
        "Your health is improving. Keep it up."
      ],
      [
        "...You're one of my more sensible patients."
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
        "I'm Rosalind. Welcome to our Feathercote. Chickens are 1500G.",
        "Keep their feed boxes full and they'll give you an egg every day."
      ],
      [
        "My children are a blessing. And so are chickens!"
      ],
      [
        "Thank you for looking after Juniper and Dennis."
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
        "Welcome to Highmeadow Dairy. I'm Abel. We sell fresh milk.",
        "Pip is all I have left. She keeps me young."
      ],
      [
        "Cows need love, just like people."
      ],
      [
        "You've been a good friend to Pip. Thank you."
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
        "Welcome to the church. I'm Brother Lucan. May the Wellkeeper bless you.",
        "Confession is good for the soul."
      ],
      [
        "The Wellkeeper smiles on hard workers."
      ],
      [
        "You have a kind heart. I can tell."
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
        "I'm Silas. I draw maps of the valley. Odessa is my daughter.",
        "The mountains are full of rare plants. Have you looked?"
      ],
      [
        "Each season brings new wild herbs. Fascinating!"
      ],
      [
        "You have the eyes of a true naturalist."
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
        "I'm Ingrid. Carpenter. Bring lumber and gold and I'll build what you need.",
        "A good house starts with good lumber. Chop branches and stumps."
      ],
      [
        "That farmhouse of yours could use some work. Just saying."
      ],
      [
        "You're a hard worker. I respect that."
      ]
    ]
  }
};

export const SPOUSE_LINES = [
  "Welcome home! Don't work too hard today, okay?",
  "I'm so happy we live here together.",
  "The farm looks wonderful. You're amazing.",
  "Dinner will be ready when you get back!"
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
  '██▛══▀█   ██║     ██▛═▜██   ██▛═██   ██▛══▀',
  '██║ ▄▄█   ██║     ███████   ██║ ██   ████❖ ',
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
  "'Turnips for Beginners': Turnips grow in 4 days. Plant in 3x3 or U-shaped blocks so you can reach every crop!",
  "'Seed Unlocks': Ship 100 each of Turnip, Potato, and Cucumber to unlock Strawberry Seeds at the Supermarket (same for Pumpkin in Summer and Spinach in Fall).",
  "'The Craftsman's Path': Hilde upgrades all 6 tools from Copper to Starsteel—and even Heirloom once all 6 Fey Tools are Hallowed!",
  "'Mysteries of the Two Mines': Copperseam Mine holds Copper, Silver, Gold, Starsteel, Sunbrass, Deepiron, Wellkeeper Jewels, and the Waystone on F255. The Winter Mirewater Mine holds Gems, Reed Heron Jewels, and Fey Tools on floors 29, 39, 49, 59, 69, and 79.",
  "'Blessing Fey Tools': Lucan at the Church Confession Booth can remove or bless Fey Tools. Bless Hoe/Can 10x, equip Sickle/Hammer 10 days, or swing Rod/Axe 255 times!",
  "'The Seven Hearthfolk': In a hut at Willow Bend, east of town, live Crumb, Drowse, Snout, Wisp, Puddle, Grumble, and Brass. Befriend them to 3 hearts with Flour or Grass to hire them or play mini-games!",
  "'Of Livestock & Makers': Hilde builds Mayonnaise, Cheese, and Yarn Makers with Deepiron. Festival winners produce Golden, P-Type, and rare X-Type goods!",
  "'The Wellkeeper & The Reed Heron': Throw offerings into the Wellkeeper Pond on Beacon Hill for a Heartseed, and throw 10 Cucumbers into the Lake for Reed Heron's Blue Berry (no rain fatigue!).",
  "'TV & Saturday Shopping': Watch TV on Tuesday for cooking recipes and Saturday for TV Shopping—then order at Gideon's Inn telephone!",
  "'Marriage & Family': See all 4 Heart Events, upgrade your house with a Big Bed, and present the Promise Ribbon at Red Heart!",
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
      ["Tadaaa! I am the Wellkeeper! Toss an offering into my pond each day for blessings!"],
      ["You work so diligently on your farm! Keep collecting the 9 Wellkeeper Jewels in the Copperseam Mine."],
      ["You have proven yourself a true master of Brackenford! My heart is yours."],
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
      ["...Reed Heron. (He stares at you from the lake. Try giving him a Cucumber.)"],
      ["...Good Cucumber. Bring 10 and I will grant you the Mystic Blue Berry."],
      ["...You hold the power of the lake. Rain will never tire you."],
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
      ["Hehehe! Welcome, my friend! I am Ferreira, purveyor of rare seeds and exotic treasures!"],
      ["Looking for Cabbage, Pineapple, or Green Pepper seeds? Or perhaps a Frisbee for your dog?"],
      ["For a discerning customer like you, I even have a Jewel of Truth and a Record Player!"],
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
      ["Hey! Nothing beats the ocean breeze in summer. Come grab a bite at my shack!"],
      ["The guys in town think I'm a slacker, but you actually treat me like a friend."],
      ["Maybe I don't have to leave Brackenford after summer... if I'm here with you."],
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
      ["Welcome to Thornvale Vineyard! Our vines soak up the sunshine off Beacon Hill."],
      ["Come fall, we always need extra hands for the grape harvest."],
      ["Here's to a fine vintage and a fine neighbour!"],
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
      ["Oh, hello dear! Have you met my husband Corin? Once I start talking I never stop,aha!"],
      ["Our daughter Thornvale moved to the city, you know. Working alongside Felix really cheered Corin up!"],
      ["You're always welcome at the winery—and at Rose Plaza for our daily chat!"],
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
      ["Hey there! I pick up everything from your shipping bin at 5:00 PM sharp every day."],
      ["Have you tried ocean fishing off Brackenford Beach? My old Fishing Rod still has plenty of luck in it!"],
      ["Your farm's shipments keep getting bigger! Your grandfather would be proud."],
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
      ["Good day! Keeping the peace and delivering the mail in Brackenford is my duty!"],
      ["Everything's peaceful today... well, except when Ferreira tries peddling strange apples."],
      ["If I ever work up the courage to write a letter to Thornvale in the city, I hope it turns out well."],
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
      ["Welcome to the Brackenford Museum. Bring me a fish, ore, forage or crop and I'll add it to the collection."],
      ["Every donation helps us rebuild the old exhibits. Milestones earn a small reward from the town fund."],
      ["The collection is looking better every season. Thank you for helping us remember Brackenford's natural history."],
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
  ["Clock", 2000, "Displays exact time in your farmhouse."],
  ["Mirror", 1000, "Check your appearance and stamina state."],
  ["Refrigerator", 2500, "Stores food and cooking ingredients."],
  ["Cabinet", 2500, "Stores ores, gems, and unlocks the Gem of Truth."],
  ["Knife", 1500, "Kitchen utensil for salads, sashimi, and sushi."],
  ["Frying Pan", 1200, "Kitchen utensil for stir-fries, omelets, and pancakes."],
  ["Pot", 1000, "Kitchen utensil for stews, curries, and teas."],
  ["Mixer", 1200, "Kitchen utensil for juices and XL medicines."],
  ["Whisk", 500, "Kitchen utensil for ice cream and batters."],
  ["Rolling Pin", 750, "Kitchen utensil for noodles and pastries."],
  ["Oven", 2500, "Kitchen utensil for cakes, cookies, pizza, and pies."],
  ["Seasoning Set", 2500, "Sugar, Salt, Vinegar, Soy Sauce, and Miso for recipes."],
  ["Rug", 5000, "A plush carpet for your farmhouse floor."],
  ["Heartseed", 10000, "Increases your maximum Stamina by +10!"],
];

export const HEART_EVENTS: Record<string, [string, string, string, string]> = {
  "Odessa": [
    "Black Heart Event: Odessa drops a stack of botany books in the Library. You help her gather them, and she shyly thanks you.",
    "Purple Heart Event: Odessa asks your opinion on the rough draft of her novel about a brave farmer and a forest spirit.",
    "Blue Heart Event: On Beacon Hill, Odessa gifts you a pressed bookmark and confesses you inspired her story's hero.",
    "Yellow Heart Event: Silas and Clara invite you to dinner; Odessa beams when you praise her homemade vegetable stew.",
  ],
  "Priya": [
    "Black Heart Event: At the Supermarket, Priya gives you a bag of Grass Seeds on the house to help get your farm started.",
    "Purple Heart Event: Priya asks you to help pick betweenMoondrop and Rosecap flower seeds for Meena's garden.",
    "Blue Heart Event: At Thornvale Vineyard, Corin gifts Priya a bottle of wine brewed the year she was born—and she shares a glass with you.",
    "Yellow Heart Event: Priya cooks you her signature dish; even though it's a little burnt, eating it with a smile wins her heart.",
  ],
  "Juniper": [
    "Black Heart Event: Juniper chases an escaped hen outside the Feathercote; you catch it gently for her.",
    "Purple Heart Event: Juniper asks if you'd like to give her a tour of your farm—she loves seeing your crops and animals!",
    "Blue Heart Event: By the Hot Spring, Juniper gives you a keepsake Mud Ball she made and promises to always cheer you on.",
    "Yellow Heart Event: Rosalind and Dennis invite you for lunch, and Juniper proudly serves her homemade omelet.",
  ],
  "Margit": [
    "Black Heart Event: Toby scrapes his knee outside the Clinic; you help Margit calm him down while she bandages it.",
    "Purple Heart Event: Margit asks for your encouragement as she studies late to become a better nurse alongside Dr. Sayer.",
    "Blue Heart Event: On her day off, Margit brings you homemade sandwiches to test if they're nutritious enough for hard-working farmers.",
    "Yellow Heart Event: At Brackenford Beach, Margit opens up about her grandmother Edith and how much your kindness means to her.",
  ],
  "Tess": [
    "Black Heart Event: At Gideon's Inn, Tess serves you a huge complimentary meal to see if you have a healthy appetite!",
    "Purple Heart Event: Tess tries cleaning the upper rooms of the Inn and tumbles into your arms, blushing furiously.",
    "Blue Heart Event: Tess gives you a cherished broken Music Box that belonged to her mother, trusting you with it.",
    "Yellow Heart Event: Gideon pulls you aside at the Inn and admits he'd be proud if someone as hardworking as you looked after Tess.",
  ],
  "Wellkeeper": [
    "Black Heart Event: The Wellkeeper rises from the waterfall in a cascade of light to applaud your first 10 offerings.",
    "Purple Heart Event: She tests your knowledge of Brackenford's crops and animals, laughing delightedly at your answers.",
    "Blue Heart Event: She blesses your fields with golden light and gifts you a rare Frostwort from the heavens.",
    "Yellow Heart Event: She reveals that only a true master of the land, mines, and waters may win her hand in marriage.",
  ],
};

export const RIVAL_PAIRS: [string, string, string][] = [
  ["Odessa", "Rowan", "Rowan spends his afternoons reading quietly in Odessa's library, bonding over craftsmanship and stories."],
  ["Priya", "Dennis", "Dennis and Priya reminisce by the stream about growing up together in Brackenford."],
  ["Juniper", "Nico", "Juniper visits Nico's seaside shack, fascinated by his stories of life beyond Brackenford."],
  ["Margit", "Dr. Sayer", "Dr. Sayer praises Margit's dedication at the Clinic and admits she couldn't run it without her."],
  ["Tess", "Felix", "Tess brings Felix a warm lunch from Gideon's Inn and encourages him to make Brackenford his home."],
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
  Sunny: "The sky is clear all the way to the sea. Tomorrow looks fine.",
  Rain: "Grey cloud is banking up over the sea. It will rain tomorrow.",
  Typhoon: "A dark wall of cloud is wheeling in off the sea. A storm is coming tomorrow!",
  Snow: "Heavy snow clouds sit on the far hills. Expect snow tomorrow.",
  Blizzard: "The far peaks have vanished into white. A blizzard is coming tomorrow!",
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
  "Lighthouse Point — The keeper left years ago, but the light still turns on stormy nights. A weathered logbook hangs on a nail under the sign.";
export const LIGHTHOUSE_LOG: string[] = [
  "First night. I lit the lamp at dusk, and a little green boat with a white stripe came round the Point and blinked its lantern twice. Thank you, I think it meant.",
  "Every storm since, the green boat comes back: two blinks, then gone. I have started leaving a lantern on the rocks for it, in case its own goes out.",
  "I asked down at the harbour. Nobody in the valley owns a green boat with a white stripe. The oldest net-mender says nobody ever did.",
  "My last night here. I have rigged the lamp to light itself whenever a storm comes in. If you ever see two blinks out at sea, blink back for me.",
];

/** What you see in a Lighthouse Point tide pool. */
export const TIDE_POOL_TEXT =
  "A tide pool among the rocks. Tiny crabs scuttle under the weed, and a red anemone opens and closes like a slow heartbeat.";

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
    title: 'Cards at the corner table',
    cast: ['Gideon', 'Ingrid', 'Corin'],
    listen: [
      ['Ingrid', 'Three of a kind. Read it and weep, Gideon.'],
      ['Gideon', "That's the third Friday running. I'm checking that deck for sawdust."],
      ['Corin', 'Deal me in again. A winemaker knows a hand improves with patience.'],
    ],
    join: 'Take the empty chair',
    joined: [
      ['Gideon', 'Pull up a chair. House rules: no betting the farm, just the pot.'],
    ],
  },
  {
    id: 'recipes',
    title: 'Recipe swap by the stove',
    cast: ['Tess', 'Elspeth', 'Rosalind'],
    listen: [
      ['Elspeth', 'A spoon of grape must in the stew. Corin swears he can taste it, he cannot.'],
      ['Rosalind', 'I fold a little honey into my bread dough. The crust browns like autumn leaves.'],
      ['Tess', "Dad says recipes are for writing down. Mine are for changing every time."],
    ],
    join: 'Trade a recipe from the farm',
    joined: [
      ['Tess', 'Ooh, roasted with the skins on? I am trying that tomorrow. Here, take a plate of mine.'],
    ],
  },
  {
    id: 'story',
    title: "Abel's harvest story",
    cast: ['Abel', 'Hilde'],
    listen: [
      ['Abel', 'The year the valley flooded, we carried the seed sacks up to the mine road on our backs.'],
      ['Hilde', 'Hmph. And I forged the hinges for the new barn doors that winter. Still swinging.'],
      ['Abel', 'Every field you see started with somebody stubborn. Remember that.'],
    ],
    join: 'Ask what the valley was like',
    joined: [
      ['Abel', 'Before the town road, the only way in was the river trail. My father fished the bend every dawn.'],
      ['Hilde', 'The old folk said the deep mine floors were warmer then. Bring me what you find down there.'],
    ],
  },
  {
    id: 'ghost_story',
    title: 'Ghost story by the fireplace',
    cast: ['Gideon', 'Ingrid', 'Corin'],
    listen: [
      ['Ingrid', "They say the old forge at Ironwood is haunted by a smith who vanished in the winter of '82."],
      ['Gideon', 'Hmph. And yet the cold never bothered me anyway.'],
      ['Corin', "I've felt a draft even on calm nights. Maybe the wind brings whispers."],
    ],
    join: 'Share a ghostly memory',
    joined: [
      ['Gideon', 'I once heard a knock at the inn door at midnight. Turned out to be the wind.'],
    ],
  },
  {
    id: 'spring_herbs',
    title: 'Botanical debate by the window',
    cast: ['Silas', 'Odessa', 'Dr. Sayer'],
    listen: [
      ['Silas', 'Wild spring sprouts carry twice the aroma if you pick them before the dew dries!'],
      ['Dr. Sayer', 'Statistically, Silas, the mineral content is identical — though the walk at dawn is good medicine.'],
      ['Odessa', 'I press one from every ridge trail into the library ledger so we never forget which year bloomed early.'],
    ],
    join: 'Share what is blooming on your farm',
    joined: [
      ['Silas', 'Aha! Plant flowers beside a Bee House and the whole meadow tastes like spring!'],
      ['Dr. Sayer', 'Take a cup of herbal tonic on the house — good farmers deserve good rest.'],
    ],
  },
  {
    id: 'summer_cider',
    title: 'Cider & sea shanties on the hearth',
    cast: ['Corin', 'Elspeth', 'Nico', 'Felix'],
    listen: [
      ['Nico', 'Back by the southern tide, we sang while mending nets — kept the hands moving steady.'],
      ['Corin', 'Pour another round of cold grape cider, Elspeth! That tune deserves a chorus!'],
      ['Felix', 'I never pictured myself singing in a tavern, yet here I am tapping my boot.'],
    ],
    join: 'Clap along and raise a mug',
    joined: [
      ['Elspeth', 'That is the spirit! Brackenford sounds brightest when the whole table joins in.'],
      ['Nico', 'Next clear afternoon, cast off the pier — I swear the fish bite better after a good song!'],
    ],
  },
  {
    id: 'fall_bakeoff',
    title: 'Autumn pie-crust council',
    cast: ['Tess', 'Rosalind', 'Juniper'],
    listen: [
      ['Juniper', 'Cold butter, fast hands, and a fresh orchard pear — nothing beats a flaky crust.'],
      ['Rosalind', 'Try brushing the rim with Rosecap Honey before it goes in the oven!'],
      ['Tess', 'Wait until Dad smells this — he will try to put it on the Inn menu by tomorrow noon!'],
    ],
    join: 'Taste-test the warm slices',
    joined: [
      ['Tess', 'Official judge verdict? Ha — look at that grin! Take a slice home for the morning.'],
      ['Juniper', 'You always know good farm ingredients when you taste them.'],
    ],
  },
  {
    id: 'winter_forge',
    title: 'Sparks & stories over hot stew',
    cast: ['Rowan', 'Hilde', 'Gideon'],
    listen: [
      ['Rowan', 'Cracked three geodes before noon today — one had a Star Shard glowing right through the crust.'],
      ['Hilde', 'Good hammer swing, boy. Never rush the stone; let the vein tell you where it wants to split.'],
      ['Gideon', 'Save your elbows for the soup spoon, you two. Winter nights are long enough without cold bowls.'],
    ],
    join: 'Ask about the deep mine veins',
    joined: [
      ['Rowan', 'Bring any Geodes you find down there to the forge — 25G and I will crack them clean open!'],
      ['Hilde', 'Watch your footing for pitfall shafts, farmer. Fast way down, hard on the knees!'],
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
  first_shipment: "I still remember the first crate I picked up from your bin. {item}, wasn't it? You've come a long way since.",
  /** The curator, once per museum case you complete. */
  museum_case: 'The {case} case is complete, thanks to you. Visitors stop and read every label. I wrote your name on the card.',
  /** Neighbours who notice the footbridge you helped rebuild at Willow Bend. */
  footbridge: {
    Juniper: 'I walked over the new footbridge at Willow Bend yesterday! Mom says you brought half the materials.',
    Dennis: "That footbridge you and Ingrid put up is solid. I'd have built the rail a little higher, mind you.",
    Tess: 'Dad says the Willow Bend crowd come in for lunch now that the footbridge is back. Thanks for that!',
    Odessa: 'I read on the new footbridge at Willow Bend most mornings. The river sounds different from up there.',
    Margit: "Grandma can cross at Willow Bend again with the footbridge fixed. She asked me to say thank you.",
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
    sunset: 'The pond turns to copper and the carp rise for the last flies of the day. Market Cross goes quiet behind you.',
    rain: 'A soft rain stipples the pond. The flowers lean in, and the town smells of wet stone and blossom.',
    friend: { npc: 'Odessa', weekday: 4, line: 'Odessa sits down with a book she is not reading. "Fridays, I come here to watch the light go. You too?"' },
  },
  porch: {
    map: 'farm',
    x: 9,
    y: 6,
    title: 'Porch bench',
    sunset: 'The field goes gold, then blue. Somewhere past the barn a cow lows, and the first stars come out over the hills.',
    rain: 'Rain drums on the porch roof and runs off the eaves. The crops will drink well tonight.',
  },
  lookout: {
    map: 'ridge',
    x: -1,
    y: -1,
    title: 'Skyline Ridge lookout',
    sunset: 'The sun drops into the sea and the whole valley goes gold, then violet.',
    rain: 'A light rain blows across the ridge in long grey veils, and the valley below goes soft and quiet.',
    friend: { npc: 'Felix', weekday: 6, line: 'Felix is already here, sitting on a rock. "Sundays I climb up and think about where I have been. It is good to have company."' },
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
    offer: "I'm up before the roosters anyway. Want me to feed your chickens tomorrow morning? Bring my own feed and everything.",
    plan: 'Dennis feeds your chickens',
    done: 'Dennis came by at dawn and fed your chickens, as he promised.',
    memory: 'Dennis fed your chickens one morning, with his own feed.',
  },
  Felix: {
    kind: 'water',
    offer: "I have nowhere to be tomorrow morning. I could water your field for you... if that would help.",
    plan: 'Felix waters your field',
    done: 'Felix came by early and watered your field, as he said he would.',
    memory: 'Felix watered your field one morning, just to help.',
  },
  Odessa: {
    kind: 'hours',
    offer: "I'm writing out the shop hours for the library board. Shall I copy tomorrow's out for you too?",
    plan: "Odessa leaves a note of the day's shop hours",
    done: "Odessa left a note on your door with today's shop hours (see Today's Plan).",
    memory: "Odessa wrote out a day's shop hours for you in her neat hand.",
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
  seam: { tile: 'pocket_seam', look: 'Bright seams streak the rock around a thin wall.', holds: 'a handful of this floor\'s ore', weight: 5 },
  geode: { tile: 'pocket_geode', look: 'Pale speckles ring the rock, and it sounds hollow when tapped.', holds: 'one rare stone', weight: 3 },
  moss: { tile: 'pocket_moss', look: 'Damp moss and old timber frame a bricked-up gap.', holds: 'an old miner\'s cache', weight: 3 },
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
    note: 'River-rolled agate, a chub from the shallows and the whistle the ferryman blew to call the boat across. Before the footbridge, the river was the road.',
    lead: 'The ferry carried goods down to the sea. Glass floats from the old fishing nets still wash up at Lighthouse Point.',
  },
  {
    id: 'coast',
    title: 'Lighthouse Point: the fishing fleet',
    pieces: ['Sand Rose', 'Mackerel', 'Glass Float'],
    note: 'A sand rose from the dunes, the mackerel the fleet lived on, and a float from their nets. The lighthouse kept them all coming home.',
    lead: "The keeper's log speaks of a silver fish that only bites off the Point in a storm. No one has ever donated one.",
  },
];

/** Thematic museum wings added in next-tier mechanics (Tasks 57, 74, 75) — kept separate from EXHIBITS so original [ore, fish, relic] exhibits keep their strict invariant. */
export const SPECIAL_EXHIBITS: { id: string; title: string; pieces: string[]; note: string; lead: string }[] = [
  {
    id: 'celestial',
    title: 'Celestial Hall: Summer Skyfalls',
    pieces: ['Starlight Shard', 'Comet Dust', 'Meteorite Ore'],
    note: 'Starlight Shard, Comet Dust, and Meteorite Ore gathered from clear Summer meteor showers across Brackenford.',
    lead: 'Watch the valley on clear Summer nights — falling stars drop fresh Star Rocks by dawn.',
  },
  {
    id: 'insects',
    title: 'Insects Wing: Seasons on the Wing',
    pieces: ['Monarch Butterfly', 'Dusk Firefly', 'Maple Moth', 'Snow Beetle'],
    note: 'Four seasonal valley insects netted from blossoms, lanterns, and winter pines.',
    lead: 'Equip your Bug Net and approach perched insects slowly without riding your horse.',
  },
  {
    id: 'fossils',
    title: 'Valley Fossils: Ancient Brackenford',
    pieces: ['Trilobite', 'Ammonite', 'Fern Imprint', 'Amber Beetle', 'Ancient Fang', 'River Nautilus', 'Wing Bone', 'Stone Egg'],
    note: 'Eight prehistoric impressions unearthed from morning star-marks along the valley trails.',
    lead: 'Watch for subtle star-marks (*) in soft valley earth each morning and hoe them up for appraisal.',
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
  'Saturday Market — On Saturdays this stall is yours. Put out up to three goods before noon; folk stop by on the hour until 5 PM and pay a little over the shipping price, more for the things they love.';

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

