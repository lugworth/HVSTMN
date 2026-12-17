# GLADE

A farming tale set in the valley town of Brackenford, drawn in 8×8 tiles with the 15 colours of the ZX Spectrum, and rewritten as a high-performance **Next.js 15+ (App Router)** web application with React 19 and HTML5 Canvas.

## Features

- **Native Web Performance**: Rebuilt with pure TypeScript running directly in the browser—no WebAssembly/Pyodide download overhead, and no SharedArrayBuffer cross-origin isolation restrictions.
- **A full farming life**:
  - Full crop cycle: tilling, planting, watering, and harvesting 15 seasonal crops.
  - Animal husbandry: barns & coops with chickens, cows, and sheep (feeding, petting, brushing, milking, shearing).
  - **Town & villagers**: 18 NPCs with daily schedules, dialogue, heart levels, gift preferences, festivals, and marriage.
    - **Brackenford Museum**: donate fish, ore, forage, crops and relics, complete the collection book, and earn milestone rewards from the curator.
    - **Daily surprises**: wriggling soil (`§`) turns up across the valley each morning; dig it with the Hoe for an old purse of gold, ore, seeds, forage or a rare relic for the museum. Some nights bring a surprise: glowmoths that hurry your crops along, a falling star (`✦`) to crack open with the Hammer, or a parcel left on your doorstep by a friend.
  - **Market Cross request board**: villagers post timed requests for seasonal crops, forage and fish; deliver them for gold and friendship.
  - **Achievements & Journal**: 14 milestone goals tied to shipping, fishing, mining, museum donations, requests, friendship, festivals, family and more.
  - **Farm Mastery**: farming, foraging, fishing, mining and ranching earn XP and rank rewards from Novice to Legend.
  - Mountain & Mines: forage wild herbs, bamboo shoots, mushrooms, and delve through 10 mine floors for ores and precious gems.
  - House expansions: carpentry upgrades (kitchen, extension, bathroom, big bed, coop expansion) and cooking with utensils and recipes.
  - Seasonal festivals: New Year's Day, Well Dressing Day, Hen Show, Egg Hunt, Fireworks, Harvest Supper, and more.
- **A wider valley**: nine outdoor areas, with the town kept for services and the crafts and farms out in the countryside. Brackenford has the Supermarket, Inn, Clinic, Mayor, Church, Library and Museum around Market Cross, plus a Town Green with a pond, an orchard and a road east. Around it: Ironwood Grove (old woodland west of the farm, with Hilde's forge, a worked-out quarry and a still pool), Cedar Hollow (woods south of the farm, with a creek, a clearing, fallen branches every morning, and Ranch Lane with the Feathercote, Highmeadow Dairy and Thornvale Vineyard), Skyline Ridge (switchbacks up two cliff bands to a lookout and a tarn, north of the hill), Willow Bend (a river crossing, a fishing dock and the Hearthfolk' hut east of town) and Lighthouse Point (a rocky headland with tide pools and Otto & Ferreira's house, east of the beach). All have forage; the Waystone reaches them, and a fingerpost in Market Cross says what is where.
- **Enhanced ASCII presentation**: one character per map tile, with textured ground, crafted buildings, shadows under buildings and trees, drifting cloud shadows, seasonal palettes (spring blossom, summer fruit, autumn leaves, winter snow), time-of-day lighting (dawn, dusk, a lantern around the player, lit windows, fireflies, a night vignette), animated rain with puddles, typhoons with lightning and swaying trees, snow and blizzards, chimney smoke, butterflies, falling autumn leaves, water with graded depth, drifting ripple streaks, lapping shoreline foam, surf rolling onto the beach and storm whitecaps, sun glints and star reflections on water, soft meadow mottling, map edges that fade into the surrounding margin instead of a black frame, animals and villagers on round tokens (`♞` horse, `♉` cows, `☁` sheep), dialogs with a raised panel and drop shadow, and a night-sky title screen. Tool use, harvests, fishing and deliveries emit dust, sparkles, splashes and coin effects. Rain leaves puddles that linger into the next fair day, shadows swing with the sun, and water edges carry reeds, lily pads and small wildlife. Doors swing open, glowing warm, when you stand at them, and late at night the town's windows go dark one by one. The grey world takes a time-of-day duotone (sepia at dawn and golden hour, moonlit blue at night, with lamplight keeping a warm pool), and light falloff, the night vignette and the fading map margins are dithered with a blue-noise tile instead of white noise. Tool swings flash a slash in the tool's tier colour; struck rocks and stumps blink, give a short hit-pause and burst into debris, rewards float up off the spot, and heavy blows shake the view (all off with reduced motion). Where two grounds meet, each edge cell picks the block, quadrant or diagonal glyph whose shape best matches where the neighbouring ground lies (after Alex Harri's shape-vector method), and trees are two-tone: a grey canopy with a small colour blossom or fruit.
  - The ZX Spectrum pixel world (below) is the only look. The text world described here is what high-contrast mode shows (and what shows for the moment the pixel pack takes to load); the Classic renderer and the Mono, Duotone and Isotope palette choices are gone.
- **Controls**:
  - Keyboard: Arrow keys / WASD to move (hold to walk at a steady 10 tiles a second, the same on every keyboard and the D-pad; tap a new direction to turn without stepping; you stop the moment you let go), Space / Z to use tool, X / E / Enter to interact, Tab / Shift+Tab to switch tools (or 1-6 to pick one), I for rucksack, Y for today's plan, R for villager notes, N for the corner minimap, Esc for the diary & pause menu, F10 for the game menu, ? for help. The toolbar under the map has the everyday actions and MENU, which holds saving, tools, view settings and help and pauses the clock while it is open.
  - Touch (phones and tablets, portrait or landscape): a slide-friendly D-pad (tap the way you face for one step or another way to turn, hold to walk, slide your thumb to change direction), a context-sensitive action button that becomes Use, Water, Talk, Enter, Harvest, Ship or Sleep (OK in menus, DONE while typing), plus USE, TOOL and DIARY/BACK. Tap the map to walk to a spot (or up to a crop, door or villager and face it). BAG, TODAY, MAP, NOTES and HORSE sit above the pad; MENU opens the game menu (save, export, pick a tool, Bell, Memo, Detail/Motion/haptics/full screen, Help). Name prompts open the phone keyboard. Portrait puts the controls under the map; short landscape screens put them either side.
  - Phones get a compact layout: the map takes the full width, tool and stamina move into the divider row, long text and messages wrap, and INFO (or `p`) overlays the full status panel. Tablets keep the side panel.
- **Getting around**: the player token slides from tile to tile and leans into a wall it walks into (both off with reduced motion). A sign stands beside every path into a region, listing what is there, which way and how many steps, and where the other paths lead.
- **Auto-Save**: Farm progress, crops, animals, and relationships persist in your browser's local storage.
- **Saturday market**: on Saturdays, stock your stall in Market Cross with up to three goods before noon. Villagers stop by on the hour until 5 PM and pay a little over the shipping price, more for things they love; at closing you see what sold and what people said.
- **Today's Plan & Villager Notes**: press **Y** for a daily checklist (weather, shipping cutoff, thirsty crops, hungry animals, ready milk/wool/eggs, birthdays and festivals) and **R** for every villager's hearts, favourite gifts and usual whereabouts. The Diary menu also includes these notes plus JSON save export/import for moving a farm between browsers.
- **Comfort options**: ambient animation honors `prefers-reduced-motion`, and the Motion button in the desktop toolbar can freeze clouds, smoke, weather particles, fireflies and camera easing. The Detail button (or the Diary menu) switches the half-size ground textures between High and Plain. Menus ease in with a short top-down wipe when motion is enabled; the canvas repaints only the cells that changed. **Accessible Cues** in the Diary menu swaps ripe crops to `!` and wet soil to `≈`, so state is readable without relying on colour.

## Development

```bash
npm install
npm run dev
```

Runs on [http://0.0.0.0:3000](http://0.0.0.0:3000).

```bash
npm test     # unit + integration tests (game rules, renderer, engine rendering)
```

### Colour

**Contour Farm UI (`expirimental-ui`):** world-anchored contour glyphs replace the outdoor
ground and roof stipple, with bright conifer detail and flowing water. The right-hand HUD
groups the date, equipped tool, stamina, fatigue, shipping and held items on a black surface.
It keeps tool-cost/fainting warnings, watering-can capacity and seasonal seed warnings.
The cyan action footer uses the existing keyboard controls, and touch controls retain their
context-sensitive action. The large HUD headings use the display font (below); actors, obstacles
and crops keep their full-size glyphs. Enhanced remains the only visible style.

`npm run dev` also accepts `--host` / `--port` preview flags. `npm test` uses Node's test
runner with the `tsx` import hook, avoiding the CLI's extra IPC server.

## The ZX Spectrum look

The base pack in `public/assets/glade8` comes from `Glade_Assets_ZX_Godot4.zip` via
`scripts/build-pixel-assets.py`. The six original Glade sheets in `public/assets/glade8/tiles/`
are indexed PNGs kept separately from that build. Each cell is 8×8 pixels.

| Sheet | Grid | Contents |
| --- | --- | --- |
| `fronts.png` | 28 × 18 | One row per building in atlas order, plus a 4 × 8 lighthouse on the right |
| `foreground.png` | 16 × 5 | Sign lettering, farmer, livestock, pets, additional villagers and fishing markers |
| `routes.png` | 64 × 24 | Town cobbles, country tracks, mountain slate and coastal seaglass |
| `valley.png` | 16 × 36 | Spring and summer terrain, trees, farm equipment, crops and furniture |
| `valley_autumn.png` | 16 × 36 | Autumn foliage and ground on the same grid |
| `valley_winter.png` | 16 × 36 | Snow and frost on the same grid |

Each path surface has eight variations across the sheet. Each variation is an 8 × 6 block
with the same 47 edge shapes as `atlas.json`'s `farm_grass` set. The four blocks at the top
of each seasonal sheet hold field edges, sea foam and two sets of inland riverbanks.
`src/game/pixel/sprites.ts` chooses the shape from neighbouring cells and the variation
from the map coordinates. Paths meet bridges and doorsteps, including after a player adds paving.

Grass grows in broad patches with smaller clumps near trees and water. Doorways and paths
have shorter grass. Rows 31 and 32 (counting from zero) pair upright and windblown tips
in the same column. Reduced motion keeps them upright. All these effects are visual and
leave movement, planting and the save format unchanged.

- The sheets use only the 15 [ZX Spectrum colours](https://lospec.com/palette-list/zx-spectrum)
  in `src/game/zx.ts` and one transparent slot. Black outlines and alternating pixels shade the surfaces.
- Each character, tree and single-cell prop fits its own tile. Buildings, beds, tables and the fountain
  join multiple tiles. The painter composes the map at eight pixels per cell and enlarges it once
  with nearest-neighbour scaling. The interface keeps its own text size.
- **Light steps, never blends**: day, dusk (BRIGHT off) and night (the land in blue ink, its big
  dark fills dithered with black, lamps still yellow), like changing attributes (`lightAt` /
  `litColour`). Each sheet is recoloured once at load, so a light costs nothing per frame.
- **Pools of light, dithered by hand**: lamps, lit windows and doors, fireplaces, the TV, market
  stalls, the mine's shaft and the lantern you carry after dark each throw a pool. Inside it the
  scene is painted again in a brighter set (warm lamplight that turns the land red and yellow,
  then full daylight at the core) and cut through a world-anchored 4×4 Bayer mask at art-pixel
  size, so the edge is a Spectrum-style dither that doesn't crawl when you walk. Fires and TVs
  flicker in steps (`src/game/pixel/light.ts`). Windows light at 5:30 PM and go dark one by one
  as the night gets late. The mine is dark except for your torch and the shaft's daylight.
- **Life in the scene**: sun shadows (a checkerboard that moves west to east through the day),
  single-pixel ripples, glints and rain rings on water, frost glints, fireflies on warm nights,
  butterflies over flowers, falling leaves in autumn, smoke from the chimneys of homes and shops,
  fountain spray and a lightning flash in a typhoon. All of it is drawn in palette colours.
- **The HUD, menus, dialogs, title and page chrome** are painted through `spectrumContext`
  (`src/game/zx-canvas.ts`), so every fill, stroke and gradient lands on a Spectrum colour and
  text has no glow; `app/globals.css` uses the same colours.

The text renderer still works in its 16 logical colours (below); `toZx` decides how each one
shows: dim greys become blue ink, light greys normal white, orange yellow, pink and violet magenta.

Every colour the Enhanced renderer draws is snapped to ramps built only from the 16 base16
Isotope Dark colours (`toIsotope` in `src/game/enhanced.ts`). Each hue gets a value ramp with hue
shifting: shadows lean toward the palette's indigo, highlights toward its orange and white. Where
two grounds meet, there's no in-between hue in the palette, so the border is dithered with `░`
instead of blended. Map backgrounds sink toward Isotope's pure black, and glyph colours are
pulled toward the nearest pure Isotope hue while keeping their brightness, for the theme's
neon-on-black contrast.

Enhanced is drawn **black and white**: every map cell is converted to grey by brightness,
keeping its light and shade. Only things of interest keep their colour as accents: the player,
villagers and animals, ripe crops, forage and flowers, doors, lit windows, bins, signs, fixtures,
stairs, fires, torches and ore, and a few seasonal touches.

**High-res detail (optional):** by default every map cell is drawn as a single full-size glyph.
Turn on "High-res detail" in the F10 menu (or the Diary) for half-size texture glyphs and vector
micro-detail: contoured roofs, cliffs, tree lines and walls. The choice is remembered on the device.

### How the Enhanced renderer works

The engine still writes plain `(glyph, fg, bg)` cells, and also tags each map cell with what it is
(tile name, world position, deco, entity, tool highlight). It also sets a per-frame context
(clock, season, weather, indoors). `src/game/enhanced.ts` turns that into the styled frame, so game
logic never depends on the visual style. Any ordinary write over a cell clears its tag, so dialogs
and menus drawn over the map always render as UI.

The bundled grid font is a subset of DejaVu Sans Mono (`public/fonts`, see `LICENSE-DejaVu.txt`), so the
block and symbol glyphs look the same on every device. The map, dialogs and all body text use it.

A second, display face, Pixelify Sans (`public/fonts`, see `LICENSE-PixelifySans.txt`, SIL OFL 1.1),
sets the large HUD headings on the canvas (GLADE, the day number) and the controls around the map:
the desktop toolbar, the F10 menu and the touch buttons. It is `"HRVSTMN Display"` /
`--font-display` in `app/globals.css` and `DISPLAY_FONT` in `GameScreen.tsx`, and falls back to the
grid font for glyphs it lacks (the touch arrows).

### ASCII art pack

`docs/ascii-art-pack.md` holds the terminal-safe title plate, crop/item icons, animal portraits,
tool marks, building badges and a 40×13 farm vignette, with Isotope colour codes and sizing notes.
