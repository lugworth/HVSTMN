# Handoff: GLADE

## ZX lighting and textures, 2026-12-17

- `src/game/pixel/light.ts` (pure, tested in light.test.ts): light sets `day`/`dusk`/`night`/`warm`,
  `lightLadder` (night → warm then day; dusk → day; the mine is night-based with warm then day),
  glow sources (`GLOW_TILES`, `windowGlow`, `doorGlow`, `lanternGlow`), `lightLevels` (per art
  pixel, stepped flicker, 4×4 Bayer anchored to world art pixels), `windowLit`, `sunShadow` /
  `shadowMask`, and the motes (fireflies, butterflies, leaves, chimney smoke).
- `drawPixelWorld` paints the scene once in the base light, then for each ladder step paints each
  pool on its own small canvas, cuts it with the step's mask (`destination-in`) and lays it over.
  Copying a full-size canvas costs its whole size in software rendering, so the work follows the
  lit tiles. Headless at dpr 2: day ~57 ms, night ~75 ms, mine ~29 ms (old renderer 75/57/24).
- `litColour(hex, light, land, odd, glow)`: night dithers dark fills with black on a checkerboard;
  only world_props keep yellow at night (sand and trims went blue); `interiors` count as land.
  Lit windows come from `litWindows` (window panes turned yellow in each light's sheet).
- The whole pane is filled black before the base paint: a small map (mine, rooms) sits in the
  middle and its margins used to keep the previous map. GameScreen also blacks out cells the pixel
  mask released since the last frame.
- `zx_tune.py`: `tune_cobbles` (mortar on black) and `tune_roofs` (shingle lines, BRIGHT ridge).
- Before/after: docs/zx-lighting-before-after.png.

## ZX Spectrum is the only look, 2026-12-17

- The ZX Spectrum 8x8 pixel world from PR #50 is back and is the only look: no World art switch, no
  palette choice (Classic renderer, Contour Mono, Seasonal Duotone, Seasonal Isotope and Shift+V
  are removed). High contrast still shows the text world. Assets: `public/assets/glade8/` (ZX only),
  rebuilt by `scripts/build-pixel-assets.py ZX_ART_DIR`, which runs `scripts/zx_tune.py` (black grass
  with sparse ink, black indoor floors, BRIGHT dropped from big fills; it fails on any off-palette pixel).
- Rooms: `pixelMask` (pixel/render.ts) gives the layer the whole map pane; the old text-cell mask
  clipped square-tile rooms (twice as wide as their text) and hid the player indoors. Rooms get a
  blue double rule (`roomFrame`).
- Light: `lightAt` steps day / dusk (BRIGHT off) / night (land in blue ink, yellow lamps); sheets are
  recoloured once at load (`litColour`), no alpha overlay.
- The visible canvas is wrapped in `spectrumContext` (src/game/zx-canvas.ts): every fill, stroke and
  gradient stop snaps to the 15 colours (`toZx`, src/game/zx.ts) and shadowBlur is 0. computeFrame
  still works in the 16 Isotope logical colours, so its tests are unchanged. CSS and component
  colours use the Spectrum values. Tests: zx.test.ts, pixel.test.ts.
- Not done: the title still says "a farming tale in ASCII"; UI font is unchanged (ZX Origins 8x8
  fonts by Damien Guard are a candidate, credit required); the text-world soft-light branches are
  off (`softLight = false`) but some of their code remains.

## UI and touch fixes, 2026-11-22

- Dialogue boxes (`say`) are clamped to the map pane so the HUD column stays visible; the speaker bar shows the heart
  bar only (the colour word "Black" is gone). `Screen.box` clips long titles so they never cover the top-right corner.
- The F10 menu pop-up is capped to the area left of the HUD column (`.game-menu-pop` max-width).
- Day 1: you wake facing away from the bed, and "Go to sleep?" defaults to No until the first-steps checklist is done.
- Field tools (Hoe, Axe, Hammer, Sickle, Watering Can) indoors do nothing and cost no stamina; the A button reads LOOK
  there. A failed hoe on the farm is free too. Narrow non-touch windows (< 600px) use the compact layout; phones in a
  small room use larger cells (`chooseGrid` `mapSize`, 46 columns minimum). `app/icon.svg` is the favicon.
- Tests: `src/game/ui-layout.test.ts`, plus new cases in `mobile.test.ts`.

## Phone layout polish, 2026-11-23

- Viewports under 600px wide use the touch/compact layout even without a touch signal (`wantsTouchLayout` in `viewport.ts`).
- Compact touch grids cap at 32 rows (`TOUCH_COMPACT_MAX_ROWS`) so small rooms and the status strip sit closer together.
- The compact status row shows stamina as `cur/max` and gives it priority over the facing hint; the name-entry bar sits below the logo.
- `say()` centres on the map width (not the side panel) on the full layout; ligatures are off for the UI font ('fi' glitch); `app/icon.svg` ends the favicon 404.
- Not verified in a browser: dead-space tuning, minimap/toolbar overlap (no such DOM button found) and the subset font's C glyph.

## Cellar Cask Rack, 2026-11-22

- New farm piece **Cask Rack** (1500G at the carpenter, place on open farm soil; logic in `src/game/cask-rack.ts`). One barrel per rack; walk up and press X.
- Ferment 3 Wild Grape / Orchard Pear / Apple per bottle (up to 4) into Young Wine in 2 days, or age Small Cheese. Left in the rack, goods sell at 1.0x, 1.4x (7 days), 1.9x (14), 2.5x (28) as Young/Medium/Large/Golden Wine (Medium/Large/Golden Cave Cheese). Numbers are playtest starting values.
- Rack tile uses maker colours (grey empty, orange fermenting, green ready); Today's Plan has a `Casks` line; the morning report mentions a barrel that gained a grade. Barrels save as `casks` (old saves load with none; orphans dropped). Aged goods are plain `ITEMS`, so shipping/museum/orders need no hooks. Not yet gift-preference aware.

## Farm works, 2026-11-22

- `src/game/farm-works.ts` holds the data and save sanitiser; the engine (`farm_works` field, saved, restored after
  tilled/crops/objs) owns the behaviour. `GameMap.overlay` draws pieces, orchard trees, the rain barrel and the
  greenhouse frame over stored tiles (`Game.farm_overlay`); `farm_works` is the only source of truth.
- Silas (library, "seed crossing") trades one of each parent Seeds for a hybrid seed (`hybrid_menu`); hybrids are
  never sold or dug up. Orchard Saplings (carpenter, equip and plant on the three marked spots) fruit each Fall
  on days 5/15/25 after 16 days (`orchard_due`).
- Rain barrel at (60,8): repair for 250G + 6 Lumber, stores 3 rain days, waters tilled channel cells on dry mornings.
  Greenhouse at (42,8): 2500G + 20 Lumber; the 4x3 glass plot takes off-season seeds and survives season change and typhoons.
- Farm pieces (path, lamp, bench, fence, Sprinkler, Scarecrow, Auto-Feeder) are bought at the carpenter, placed with the
  tool bar on open untilled field, and picked up with X. Typhoons now flatten some crops unless a Scarecrow or the glass covers them.
- `CellTag.fixture` / `greenhouse` drive the enhanced renderer (plain full-size glyph, green tint). Tests: `glade-fields.test.ts`.

## Farm symbols, 2026-11-22

- The canvas uses `public/fonts/GladeFarmSymbols.woff` for one-cell farm drawings.
  Edit the drawings in `scripts/build-farm-font.py` and run it with Python 3 and
  FontTools to regenerate the font and its TypeScript glyph map. The canvas paints
  standard character substitutes while the font loads.
- Fir, pine and broadleaf silhouettes follow world coordinates. Skyline Ridge has
  more evergreens, broadleaf trees show bare branches in winter, and the farm's hive
  tree stays broadleaf. The new tree glyphs stay full size in both detail modes.

## High-res detail is a setting again, 2026-11-19

- The player asked for the contour look back. `Screen.setHires()` / `onHiresChange` are restored;
  "High-res detail" is a checkbox in the F10 menu (`GameScreen.tsx`) and "High-res Detail" in the
  Diary (`key: 'hires'`). Off by default (the plain look draws faster); the choice is kept in
  localStorage as `hrvstmn-hires` = on/off.
- `computeFrame` still runs `worldMicroDetail` only when `scr.hires` is on, so the plain look keeps
  its speed.

## Mine side chambers (mechanics task 40), 2026-11-19

- `POCKETS` in `constants.ts`: three sealed-wall patterns, each its own tile in the cave wall:
  `pocket_seam` (≋ gold: three pieces of the floor's ore, or gems in the Mirewater Mine, no Junk Ore),
  `pocket_geode` (◊ cyan: one of the rarest stone the floor can give) and `pocket_moss`
  (♣ green: an old miner's cache, 2 Nightshade and 40-90G).
- `enter_mine()` calls `place_pocket()`: from B2F up to (not on) B255F, a `POCKET_CHANCE` (30%) roll
  seals one interior wall beside open floor, at least 6 steps from the way in. `pocket` (x, y, kind,
  opened) is saved; `restore_pocket()` puts it back after a load on a mine floor.
- Facing it shows LOOK; `pocket_menu()` reads the pattern and, once you have opened one of that kind
  (`pockets_read`, saved), what it held last time. "Break in" costs 30 min and 4 stamina, gives
  `pocket_loot()` and buries the shaft (`bury_shaft()`: every `down` tile cleared, `ladder` null, and
  the Hoe can't dig a new staircase while `pocket.opened`), so it's the pocket or the next floor.
- Enhanced renderer: the three tiles get their own colours (gold and cyan glow a little) on the
  mine-wall background, and are in `INTEREST`.

## Museum exhibits that tell a story (mechanics task 16), 2026-11-19

- `EXHIBITS` in `constants.ts`: Willow Bend (Agate, Willow Chub, Clay Whistle) and Lighthouse Point
  (Sand Rose, Mackerel, Glass Float), each an ore, a fish and a relic with a curator note and a lead
  (Willow Bend points to the Point's glass floats; the Point to the Storm Marlin).
- After each donation `Game.exhibit_check()` sets out any exhibit whose three pieces are on display:
  the curator reads the note and gives the lead, an "Exhibit card" goes on the mantel (task 45) and a
  Villager Notes memory is kept (task 07). `exhibits_done` is saved. The museum book now opens on an
  Exhibits page (`exhibit_page()`) with each story's pieces ticked and, once set out, its lead.

## Work along a row (mechanics task 54)

- On the farm with the Hoe or Watering Can, C (touch: ROW) previews up to six reachable tiles; another press steps through them, or hold to repeat. Completed tiles are crossed without spending resources. A row stops at an obstacle, empty can, or the stamina reserve; upgraded tools affect only the previewed tile per step.
- Diary → Row Stamina Reserve selects 10, 30, or 50 stamina, saved with the farm; invalid or older saves use 10. The preview itself is transient. Cursed tool cost and weather fatigue are considered, and a row will not cause fainting.
- Keyboard repeats and touch holds cannot restart a finished row; menus, dialogs, focus loss and other actions interrupt it. See `row-input.test.ts` and the task 54 cases in `engine.test.ts`.
- Chromium gameplay checks covered Hoe preview and hold with keyboard and emulated touch; a physical device was not tested.

## Valley postcards (mechanics task 46), 2026-11-19

- Diary → "Take a Postcard": `take_postcard()` calls `capture_scene()`, which renders with `capturing`
  set (render() stops after `draw_map()`: no indoor legend, minimap or pin hint) and copies the map
  view out of the `Screen` buffer, trimmed to what is drawn: `rows` (text) and `fg` (two hex digits of
  Isotope base16 code per cell). With place (`map.title`), day, minutes and weather it goes in
  `postcards` (saved; `sanitizePostcards()` drops malformed cards and keeps the newest `POSTCARD_MAX`, 12).
  A full album asks before letting the oldest card go.
- Diary → "Postcard Album" (newest first) → `view_postcard()`: the card in a HUD box (`draw_postcard()`,
  cropped around its middle on small screens) with its caption; ←/→ browse, S saves a `.txt` (the card,
  caption, weather and farm; `download_text()`), X removes it after asking. Cards are drawn as plain
  glyphs (their text), not through the Enhanced terrain styling.

## The Evening Catch at Willow Bend (mechanics task 14), 2026-11-19

- `CONTEST_*` (constants): Wednesdays (`CONTEST_WEEKDAY`) from Spring to Fall (`CONTEST_SEASONS`),
  6-8 PM (`CONTEST_HOURS`), at Willow Bend (`CONTEST_MAP`), not on festival days
  (`Game.contest_today(offset)`). Fish caught there in that window (`contest_live()`; counted by
  `contest_catch()` from `fish()`) build `contest` = { day, fish, best } (saved, sanitized); best is the
  most valuable. A message marks 6 PM and each catch up to `CONTEST_GOAL` (3).
- `contest_close()` at 8 PM (in `advance()`), or in the morning report if you slept first: the score and
  best catch; at the goal, a keepsake `ribbon:evening_catch:<year>:<season>` ("Evening Catch ribbon
  (Spring)") on the farmhouse mantel, once per season. Today's Plan ("Catch", both builders) announces
  it the day before, then shows the target or the running count until 8 PM.

## A relaxed day setting (mechanics task 52), 2026-11-19

- `DAY_PACES` (constants): Normal (`SECS_PER_10MIN`, 6 s per 10 in-game minutes), Relaxed (1.5x) and
  Unhurried (2x). `Game.update()` ticks on `pace_secs()`; only real time per in-game hour changes, so
  the 5 PM pickup, shop hours, festivals and NPC schedules stay on the in-game clock.
- A per-browser preference (`PACE_KEY` = `hrvstmn-pace`, read by `Game.stored_pace()` in the
  constructor), not part of the farm save. Set from Diary → Day Pace (a submenu showing real seconds
  per hour) or the game menu's View section (three radio items; `Game.onPace` keeps the page's
  checked state in step). `set_pace()` stores it and says how long an hour now takes.

## Morning save backups (mechanics task 55), 2026-11-19

- Every wake-up (`new_day()`, right after the Slot 1 save) also pushes a snapshot to `hrvstmn-dawn`
  (`DAWN_KEY` in `save.ts`): a JSON array, newest first, at most `DAWN_MAX` (3). `pushDawnBackup()`
  replaces an older copy of the same farm and morning and, if storage is full, drops the oldest
  backups before giving up; `readDawnBackups()` skips anything that is not a valid save payload.
- Diary → "Restore a Morning Backup" (only when one exists; `dawn_menu()`): each backup as farm and
  date, with the existing `formatSaveLine()` / `formatSaveStatsLine()` as info, then a confirm naming
  the farmer, farm and date. Restoring is `applySaveData()` plus `flushAutosave()`, so a reload keeps it.
  Saves are the same format as the slots and export/import. "Delete All Browser Saves" clears them too.

## Favors from close neighbors (mechanics task 05), 2026-11-19

- `FAVORS` (constants): Dennis feeds your chickens (`feed`), Felix waters up to `FAVOR_WATER_MAX` (12) dry
  crops (`water`), Odessa leaves a note of the day's shop hours (`hours`, shops in `FAVOR_SHOPS`).
- `Game.favor_available(n)`: friendship >= `FAVOR_FRIENDSHIP` (60), 12-6 PM (`FAVOR_HOURS`), no festival
  today or tomorrow, nothing already arranged (Felix: no rain forecast), not offered in the last `FAVOR_GAP` (7) days
  (`favor_offered`, saved), and something to help with (chickens / crops). `talk()` offers it in place of
  small talk, after gifts, Rowan's request and milestone remarks; `offer_favor()` asks Yes/No and books
  `favor` = { npc, day: tomorrow } (saved, sanitized; stale ones dropped on load).
- `favor_morning()` (in `new_day()`, after the barn) does it on the day, reports it and keeps a Villager
  Notes memory; nothing to do (empty coop, field already wet) is reported, not remembered, and clears it. Today's
  Plan (`favor_line()`, both `today_lines()` and the `Y` panel): "Favor  Tomorrow: ..." the day before,
  "Today: ... (done this morning)" or Odessa's hours (`favor_hours()`, the whole day, festival/closed
  days marked) on the day. The favor is cleared the morning after.

## Named farm plots (mechanics task 42), 2026-11-19

- Hollis sells **Plot Sign**s (`PLOT_SIGN_PRICE` 50G). Equipped (it joins the tool list while held),
  SPACE on open field/grass (not tilled, no object or crop) asks for a name (`text_input` with a
  16-character limit, `PLOT_NAME_MAX`; the default names the farm area, e.g. "West Field") and stands
  a `plotsign` tile (`⚑`). Up to `PLOT_MAX` (6). `plots` ({ key, name, tile }) is saved; signs are
  put back on load (`place_plots()`) and cleared for a new farm (`clear_plots()`).
- A plot is the tilled tiles within `PLOT_RADIUS` (4) of its sign, each counted for its nearest
  sign (`plot_of()`). Today's Plan adds "Plot   North Turnips: 3 dry tiles, 2 ready to pick" for any
  plot that needs you. X at a sign shows its status and offers Rename / Take the sign down (the
  ground and the sign come back).
- `text_input()` / `read_text()` take an optional max length (default 12, as before).

## Places to stop and sit (mechanics task 44), 2026-11-19

- `bench` tiles (`╥`): the Town Green (town 22, 6) and the farmhouse porch (farm 9, 6). `SEATS` in
  `constants.ts` also covers the Skyline Ridge lookout, whose existing forecast keeps working.
- `Game.sit(id)`: half an hour passes and `SEAT_REST` (15) stamina once a day per seat
  (`seats_rested`, saved). `seat_moment()` is 'sunset' (Sunny, 5-8 PM) or 'rain' (Rain, not
  Typhoon); each seat has a scene for both. Otherwise the bench nudges you to come back then.
- Friends at sunset (`seat_scene()`): Odessa at the Green on Fridays, Felix at the lookout on Sundays
  (not in winter); on the porch, your spouse, or a dog with 50+ affection. A friend gives a line, +3
  friendship once a day and a Villager Notes memory (`seat_friend()`).
- Test fix in the same PR: the task 12 footbridge test's route check now sets aside overnight forage
  and dig spots (they made it fail about one run in eighty, also on main).

## Hives with seasonal honey (mechanics task 22), 2026-11-19

- The farm tree at `HIVE_SPOT` (7, 6) is a wild hive. `Game.hive_blooms()` counts flowers in bloom
  (Duskbell, Pinwheel Daisy, Rosecap, Emberbloom) within `HIVE_RANGE` (8) tiles; `hive_honey()` picks the
  one with most blooms (ties by name) from `HONEY_FLAVOURS`: Duskbell / Pinwheel Daisy / Rosecap / Magic
  Red Honey (new items, worth more than plain Honey). No flowers in reach: plain Honey, with a line
  saying flowers nearby would flavour it. After picking, the tree says what tomorrow's honey will be.
- Each flavour has fans (`HONEY_FLAVOURS[..].fans`) who treat it as a loved gift in `talk()`.

## A field notebook (mechanics task 37), 2026-11-19

- `Game.note_first(item)` records the first catch of each kind of fish (the rod in `fish()` and the
  crab pot's haul) in `notebook` with map, weather, minutes and day (saved, sanitized), and says
  "Field notebook: first X, noted."
- Diary → Field Notebook (`field_notebook()`): "Observations", newest first ("Willow Chub — Willow
  Bend, Rain, 7:40AM, Spring 3"), then "Still to find": `notebook_hints()` words the regional catch
  tables for fish not caught yet: where, in which seasons, "bites more often on a better rod", and for
  rare fish "a rare bite off …, most often after rain or in a storm; needs a <level> rod". Hints that
  can come true now (in season, rod good enough) go first.

## A mantel for festival souvenirs (mechanics task 45), 2026-11-19

- Every farmhouse has a `mantel` tile (`♕`, house (14, 1) on the north wall; grey when bare, lit once
  it holds something). `Game.keepsake(key, name, text)` adds one per key to `souvenirs` (saved):
  a ribbon for each festival prize (`fest_win`, per year), the program from your first festival
  (`fest_run`), a carved plank when the footbridge is finished (`works_day`), and the curator's
  letter for each museum case he thanks you for (task 03).
- X at the mantel (`mantel_menu()`): each keepsake with its date; the info pane and choosing one show
  the full date and its one-line memory. A bare mantel says what will stand there.

## Shared memories in Villager Notes (mechanics task 07), 2026-11-19

- `Game.remember(npc, text, key?)` keeps a moment in `memories` (saved, sanitized, at most
  `MEMORY_MAX` = 40, oldest dropped; a key keeps one-off moments from repeating). Kept: the first
  time a villager gets a gift they love; a remembered birthday gift (once a year); each request
  filled from the board; each finished order (task 32); and each milestone remark (task 03).
- Villager Notes (R) ends with "Shared Memories" pages (`memory_pages()`), newest first: the date
  in the villager's colour, then the moment. Empty journals say what will be kept there.

## Villagers remember milestones (mechanics task 03), 2026-11-19

- `Game.milestone_line(n)` gives a villager's unsaid memory, used by `talk()` in place of small talk
  (heart emote), and records it in `milestones_said` ('who:what' keys, saved) so each is said once:
  - Otto, after your first shipment, naming what you have shipped most of;
  - the Curator, for each museum case you complete (`museum_cases_done()`), one case per chat;
  - Juniper, Dennis, Tess, Odessa and Margit, each in their own words, once the Willow Bend footbridge
    (task 12's public works) is built.
- The lines live in `MILESTONE_LINES` in `constants.ts`.

## A pet's morning clue (mechanics task 29), 2026-11-19

- Each morning (`Game.dog_morning()` in `new_day`, after the forage, flush and dig spawns) a dog
  with at least `DOG_CLUE_AFF` (30; a new farm's dog starts at 25, so a couple of pets) picks up a
  scent pointing at something already there: a mushroom from today's rain flush if any, else a
  random fresh dig spot away from the farm. Nothing is invented; with nothing out there, no clue.
- It is named by area (`area_name()`: thirds of the map, "the north-west of Willow Bend") in the
  morning report, Today's Plan ("Dog    Picked up a scent: …") and the doghouse menu, until it is
  dug up or picked (`dog_clue_live()`) or the day ends. The doghouse also says a dog you spend time
  with will start sniffing things out. `dog_clue` is saved and sanitized.

## Weather worth exploring (mechanics task 35), 2026-11-19

- The morning after a Rain or Typhoon day, outside winter, `Game.mushroom_flush()` (called from
  `new_day` after `spawn_forage`) puts `FLUSH_COUNT` (5) extra mushrooms on open grass in Cedar
  Hollow, from `MUSHROOM_FLUSH[season]` (Mushroom and Chanterelle; Fall adds Truffle). The morning
  report says "After yesterday's rain, mushrooms have come up in Cedar Hollow (5 to pick)."
- Hints: on the rainy day the TV forecast adds "look for mushrooms in Cedar Hollow tomorrow
  morning" and Today's Plan has a "Rain" line (`flush_coming()`); on the flush day Today's Plan
  counts what is left to pick (`flush_left()`). `flush_day` and `flush_spots` are saved.

## A crab pot off the pier (mechanics task 39), 2026-11-19

- One spot, `TRAP_SPOT` = beach (32, 20): the water just past the end of the Brackenford Beach pier,
  reached from the pier end (32, 19). Face it and press X (`Game.trap_menu()`): "Bait with a <the
  cheapest fish> and lower it" or "Lower it without bait". It can be hauled on any later day
  (`trap_state()`: up / set / ready): baited → 2 Crab (30%: plus a Mackerel); unbaited → a Crab
  (40%), a Small Fish (40%) or just seaweed. Crab is a new fish item (180G). Catches count in
  `fish_caught`.
- The float is `¤` (grey up, orange set, green ready) via `CellTag.trap` in the renderer and
  `glyph()` in the buffer; the calm-water reflection pass skips it. Action label SET / CHECK / HAUL;
  casting the rod at it says to press X. Today's Plan has a "Pot" line while it is down. `trap`
  ({ day, bait } | null) is saved and sanitized.

## Compost from leftovers (mechanics task 18), 2026-11-19

- Weeds cut with the Sickle on the farm, and crops added from the rucksack ("Compost one" /
  "Compost all N"), go on the heap (`compost_scraps`). Overnight (`compost_day()` in `new_day`)
  every `COMPOST_SCRAPS` (5) scraps become one **Compost** item ("material").
- Compost joins the tool list while you hold some; SPACE on tilled farm soil spreads it
  (`spread_compost()`), adding the tile to `composted`. That tile's next harvest (by hand, Basket
  or Hearthfolk) gives `COMPOST_BONUS` (1) more, then the dressing is used up; flattening the
  soil drops it. Action label SPREAD; Facing "Spread compost · +1 next harvest" / "Already
  composted"; checking a crop says "Composted: +1 at the next picking."
- The renderer marks dressed soil (`CellTag.compost`): darker loam under the tile and warm `∴`
  crumbs when nothing else is drawn there. `compost_scraps` and `composted` are saved; on load
  `composted` keeps only tilled tiles.

## Calendar reminders (mechanics task 51), 2026-11-19

- The farmhouse calendar is now a menu (`Game.calendar_menu()`): the date and days left in the
  season, your pinned days, "Upcoming events & birthdays" (the old list), "Pin a reminder (n/6)" and
  "Unpin a reminder". `reminder_options()` offers festivals and birthdays in the next 30 days, the
  next Saturday market (skipped on a festival), and the day each crop on the farm is first ready if
  watered daily ("Turnip ready (2 tiles)"), in date order and minus what is already pinned.
- `reminders` ({ day: absday, text }[], at most `REMINDER_MAX` = 6) is saved and sanitized (past,
  broken and extra entries dropped, sorted). Pins within 7 days show in Today's Plan
  ("★ Tomorrow: Saturday market"); today/tomorrow also in the side panel's plan; the morning report
  says "Reminder: … today." (`reminder_day()` in `new_day`, which then drops past days). All on the
  game clock (absolute days).

## First-morning checklist (mechanics task 50), 2026-11-19

- A new farm starts with `first_steps = { till, sow, water }` all false. `Game.first_steps_update()`
  runs after every SPACE (tool use) and ticks steps off from the farm itself (any tilled tile; any
  non-Grass crop; any watered crop), with a message naming the next step; when all three are done it
  says so and sets `first_steps = null`. The Diary has "Hide First-Morning Checklist" while it is
  showing. Older saves (no `first_steps` key) load with it hidden, so experienced farms never see it.
- Shown in Today's Plan (three boxes plus how to do the next step) and, on desktop, as two rows under
  FACING in the side panel ("FIRST MORNING" / "✓ Till ○ Sow ○ Water"), when the panel has room.
- Tasks 49 (Facing row) and 53 (seed pouch, F) were already in the game before this list was worked;
  both are checked off in `docs/mechanics-tasks.md` (2026-11-19).

## Planting forecast (mechanics task 24), 2026-11-18

- `plantingForecast(day, grow, regrow)` in `rules.ts`: first harvest `day + grow` (watered daily;
  a crop sown and watered today grows overnight), then every `regrow` days up to day 30; `first`
  is null when it would ripen after the season turns (crops wither then). `Game.crop_forecast()`
  forecasts from today, or from day 1 of the crop's own season for off-season bags (Ferreira's shop).
- Shown in Hollis's seed list and Ferreira's shop ("Sown today: ready Spring 19, then every 5d: 3
  pickings, the last on Spring 29." / "too late, it needs 9 days and Spring ends on the 30th."),
  the rucksack info for a seed bag, and the Facing row while aiming a bag at tilled soil
  ("Sow cucumber · ready Spr 19, 3 pickings"). No forecast for Grass (cut for fodder).

## Orders for finished goods (mechanics task 32), 2026-11-18

- `ORDERS` in `constants.ts`: Gideon's supper basket (Bread, Pickled Turnip, Dried Herbs; 650G; needs
  a Kitchen), Gideon's cheese board (Bread, 2 Cheese of any grade, Dried Herbs; 1500G; Kitchen + Cheese
  Maker) and Elspeth's scarf yarn (2 Yarn of any grade; 1200G; Yarn Maker). An order is only posted
  when everything in it can be made (`Game.order_possible()`); one at a time, `ORDER_DAYS` (7) to
  fill, then `ORDER_GAP` (2) days before the next. State: `order` ({ id, delivered[], deadline }),
  `order_next`, `order_last`; saved and sanitized (`sanitizeOrder`).
- It sits first on the Market Cross board ("★ Gideon's order: …"). Its page lists each piece as
  ✓ handed over, in your rucksack, or missing N, with where it comes from; "Hand over what you have"
  gives the pieces you hold (lowest grade first). The reward, +8 friendship and a Good Neighbor
  count come with the last piece. Today's Plan and the side panel show what is still needed.

## Preserves (mechanics task 31), 2026-11-18

- `PRESERVES` in `constants.ts`: Pickled Turnip (2 Turnip, no utensil), **Dried Herbs** (new: 3
  Medicinal Herb → 50G, no utensil; herbs are spring forage) and Strawberry Jam (3 Strawberry, Pot).
  All three are made in the Kitchen (Ingrid's upgrade), like every recipe.
- Their use in town: in Fall and Winter (`PRESERVE_SEASONS`) Gideon stocks the inn's pantry, so his
  first pick at the Saturday stall is always a preserve (`marketWants(..., keeps)` in `rules.ts`);
  the second is a staple (eggs in winter). He pays his 1.6x premium, as for any wanted good.
- The rucksack labels them PRESERVE, and both the rucksack and the kitchen say "Keeps for winter."
  plus who wants it this week, or that Gideon buys preserves in Fall and Winter (`Game.preserve_note()`).

## Walk-up Makers (mechanics task 30), 2026-11-18

- Hilde's Mayonnaise, Cheese and Yarn Makers are now machines on the farm (`maker` tile, `⚙`), at
  `MAKER_SPOTS` in `constants.ts`: Mayonnaise under the coop west of its door (18,6); Cheese (30,6)
  and Yarn (34,6) flank the barn door. `Game.place_makers()` stands them (new game, load, order).
- Face one and press X: an empty Maker lists every grade it would take from the rucksack
  ("3 x Golden Egg → Golden Mayonnaise") with the finish time; loading takes them all as one batch
  (`maker_jobs[maker] = { steps, ready }`, `ready` an absolute minute from `now_abs()`, so it runs
  through the night). Working: the menu says "ready at 2:00PM (1h 20m left)". Ready: the menu lists
  each grade, then collects; with more raw goods in the rucksack it offers the next batch.
  Batches take 4h (mayonnaise), 8h (cheese), 6h (yarn). The glyph is grey/orange/green for
  empty/working/ready; the action button reads LOAD/CHECK/COLLECT.
- The coop and barn menus no longer process instantly; their info lines show each Maker's status.
  Today's Plan has a "Makers Mayonnaise: …" line per busy or loadable Maker. `maker_jobs` is saved and
  sanitized on load (unknown items and Makers not owned are dropped).

## Seed saving (mechanics task 19), 2026-11-18

- One recipe (`SEED_SAVING` in `constants.ts`): **3 Cucumber → 1 bag of Cucumber Seeds**, from the
  rucksack (Cucumber > "Save seeds (3 → 1 bag)"). A preview menu shows the trade before anything is
  used (the bag's growth, Hollis's 200G price against the 180G the cucumbers would ship for, and what
  you hold); "Keep the Cucumber" is the highlighted answer and number keys are off. Hollis's shop
  mentions it under Cucumber Seeds. `Game.seed_recipe()`, `seed_saving_preview()`, `save_seeds()`.

## Display font, 2026-11-18

- The player asked for a second font family. **Pixelify Sans** (SIL OFL 1.1, `public/fonts/
  PixelifySans*.woff2` + `LICENSE-PixelifySans.txt`, about 15 KB) is the display face
  `"HRVSTMN Display"`: the large canvas HUD headings (`hud:label` cells, via `Metrics.displayFont`),
  the desktop toolbar, the F10 menu and the touch buttons (`--font-display`). Everything on the map
  grid, dialogs and body text stays in DejaVu Sans Mono. Chosen over Silkscreen (too wide for the
  toolbar) and VT323 (too small in the toolbar) after an in-game comparison.

## Companion planting (mechanics task 17), 2026-11-18

- One pairing (`COMPANION` in `constants.ts`): a **Duskbell Flower in bloom** on any of the eight
  tiles touching a **Cucumber** gives +1 cucumber every picking, by hand, into the Basket (any
  overflow goes to the rucksack) and through Hearthfolk (bonuses are settled before the
  sprites pick anything). Both seeds are on sale from the first spring day (Cucumber at Hollis's,
  Duskbell at Ferreira's). Strawberry was the first idea, but its seeds are locked until 100 each of
  turnip, potato and cucumber have shipped, so the pairing would have stayed out of reach.
- Shown when aiming a seed bag: `companion_preview()` marks the tiles in the pairing (`CellTag.
  companion`, drawn as a small pink ✿ detail) and FACING reads e.g. "Sow cucumber · 3 by Duskbell:
  2 a picking". Also in the sow message, when checking a vine, and in Hollis's and Ferreira's shops.

## Market regulars (mechanics task 10), 2026-11-18

- Two regulars shop at the Saturday stall from a weekly list (`MARKET_SHOPPERS`): **Gideon** comes
  at noon for two pantry staples (eggs, or `PANTRY_STAPLES` crops in season), buys up to 3 of each
  at 1.6x the shipping price; **Rosalind** comes at 3 PM for one unusual flower of the season
  (`MARKET_FLOWERS`, none in winter) and buys up to 2 at 2x. Each visit is +3 friendship.
- The lists come from `marketWants(marketDay, ...)` in `rules.ts`, seeded by the market's
  absolute day, so they hold all week and need no save data. `Game.market_next()`,
  `market_wants()`, `market_clue()` and `market_wanted_by()` expose them.
- Clues: Today's Plan (`Saturday regulars:` / compact `▣ Wants`) all week, the market sign on
  other days, the stocking menu's info lines, and "Gideon wants this" / "Rosalind wants this" in the
  good picker. No clue for a Saturday that is a festival.
- Their visits are kept in `stall.callers`, apart from the villagers in `stall.seen`. Older saves
  with an open stall and no `callers` still get their regulars.

## Quit safety, fishing, request board and terrain contrast, 2026-11-16

This repository (`lugworth/HVSTMN`, Vercel project `hrvstmnr2`) was rebuilt from
`lugworth/hrvstmn@497d8a2` plus the AI Studio UI edits. The notes below describe changes made
here on top of that; the older sections still describe the shared architecture.

- **Leaving the game is deliberate.** The title menu has no Quit entry, and Esc/Q/Backspace do
  nothing there. In play, Shift+Q and Diary > "Save & Quit to Title" open a prompt whose
  highlighted answer is "Keep playing" and which has no number shortcuts. Quitting saves slot 1
  (which also refreshes the Auto-Save slot) and returns to the title screen (`Game.to_title`, looped in `Game.sessions()`, which also does the autosaving); nothing a
  player presses ends `run()`. Ctrl+C no longer asks to quit. The old "Game Saved / Play Again"
  overlay is gone; `GameScreen` shows an error overlay only if the engine loop throws.
- **Camera.** `draw_map` snaps the camera when the map changed (`cam_map`) and clamps it to the
  map. Before this, waking at home after collapsing outdoors could read past the farmhouse rows
  and crash the engine, most often on phone-sized screens.
- **Fishing.** `valleyCatchOdds` / `regionCatchOdds` / `rollCatch` in `rules.ts` are the odds
  for every water; `Game.catch_odds(map)` and `Game.fishing_guide()` expose them. `fish()`
  ignores the still-held cast key (and its auto-repeats) and any non-action key, so only a
  fresh Space/Z/X/E/Enter reels in.
- **Request board.** `request_pool()` only offers what can be had today: fish from
  `fishing_guide()` with at least a 10% chance per catch (one at a time below 20%), forage in
  season somewhere, and in-season crops that are planted or in the rucksack. The board shows
  how many you hold and where the item comes from (`request_source`). `prune_requests()` drops
  unfillable requests from older saves on load. Monkfish and Spa Catfish are still items with
  no way to catch them; Coelacanth only bites on Mirewater Mine floor 9. None of the three is ever
  requested.
- **Black-and-white terrain.** In the mono and duotone palettes `contourTile` grades ground by
  value (`MONO_GROUND`: pale combed sand with its own `sand` contour texture, mid-grey meadow,
  dark quiet field), lifts water and its ripples and `monochrome()` gives water the cool tone,
  and field objects are brightened (`MONO_OBJECT_LIFT`). Winter ground is paler. The full
  Isotope palette is unchanged.
- **High-res detail removed as a setting (2026-11-17).** The player asked for the plain look
  only. `Screen.hires` is `false` with no setter; the F10 menu item, the Diary entry and the
  `hrvstmn-hires` preference are gone (an old saved value is deleted on load). `computeFrame`
  skips `worldMicroDetail` unless `scr.hires`, which brought the farm back to ~10 ms median /
  15 ms p95. The high-res renderer code is still there, dormant; its tests switch it on with
  `hiresScene()`. Earlier fixes to it (real devicePixelRatio, no 3x3 level, roof outlines) stand.
- Validation: 326 tests pass, TypeScript is clean, production build passes. A random-key fuzz
  of the engine (several screen sizes, about 120k keys per run) found the camera crash and no
  other exception.

## Experimental UI integration, 2026-11-05

`expirimental-ui` includes `main` through `d39de25` via merge `678bce3`. The user asked
to repair that merge after its preview failed. Keep this branch separate from `main`;
the UI experiment has not been approved for a production merge.

- Repaired duplicate JSX roots, duplicate renderer declarations/imports, and missing
  viewport variables left by conflict resolution.
- Restored the Contour Farm right-side HUD, its proportional panel width, large labels,
  one latest-message row, readable desktop font sizing, and cyan action controls.
- Retained the newer compact phone layout, touch name entry, tap-to-walk, minimap,
  detail preference, regions, gameplay systems, duotone lighting, and water shading.
- Incremental repaints include contour coordinates and whole heading rectangles.
  A detail preference change forces a full repaint, even with motion disabled.
- Validation: 171 tests pass, TypeScript is clean, production build passes. Browser
  checks covered house-to-farm movement, tool changes, Today, minimap, detail and motion.
  Physical phone input remains covered by logic tests rather than a device session.

The main-branch reference below retains gameplay architecture and history.

> Snapshot of `main` @ `ea02386` (PR #36) plus this HANDOFF refresh, 2026-11-05.
> Read this file before changing anything. If it contradicts the code, trust the code and update this file.

## Kickoff prompt

```
You're picking up GLADE, an ASCII farming sim (Next.js 15 + TypeScript, HTML canvas):
github.com/lugworth/hrvstmn, live at https://hrvstmn.vercel.app (Vercel deploys main).

Read HANDOFF.md fully before changing anything. Enhanced is the only visible visual style;
Classic remains as a code-only/test path. Large was removed in #18. All PRs through #36 are merged.

Rules most likely to be broken: every colour must come from base16 Isotope Dark (toIsotope());
the world is black-and-white, colour only on things of interest; text/HUD/people/crops/obstacles
stay full size; keep frames ~15-20 ms. Run `npm test`, `npx tsc --noEmit` and `npm run build`
before every PR. Workflow: branch -> PR -> green Vercel preview -> squash-merge; don't leave PRs open.
```

## TL;DR

- **What it is:** a browser farming sim drawn in ASCII on a canvas, built with Next.js 15 App Router, React 19 and pure TypeScript.
- **State:** working. 159/159 tests pass, typecheck clean, production build passes.
- **Visual style:** **Enhanced** only. **Classic** is retained in `screen.ts` / `GameScreen.tsx` and tests, reachable only programmatically via `screen.setStyle('classic')`. **Large** no longer exists.
- **Next up:** offscreen static-world cache/layered HUD, greenhouse, optional animated doors/windows and CRT mode. See `docs/feature-research.md`.
- **Watch out for:** `next build` skips type-checking and linting (`next.config.ts`), so always run `npx tsc --noEmit`. Force-push is blocked.

## Quick start

Requires Node 22 (verified with v22.23.4, npm 10.9.9). No environment variables are needed.

| Step | Command | Status |
|------|---------|--------|
| Install | `npm ci` | Verified 2026-11-04 |
| Run locally | `npm run dev` then http://localhost:3000; `?autostart=1` skips the title | Verified |
| Test | `npm test` (`tsx --test src/game/*.test.ts`) | 159 passed, 12 suites, ~4 s |
| Typecheck | `npx tsc --noEmit` | Clean; required because the build skips it |
| Build | `npm run build` | Passes; `/` is static, ~82 kB page / 185 kB first-load |
| Lint | not configured | `npm run lint` would start Next's interactive ESLint setup; don't run it casually |
| Deploy | automatic | Vercel Production from `main`; Preview for branches |

`.env.example` lists `GEMINI_API_KEY`, but no code reads it. It is left over from the Google AI Studio scaffold, like `metadata.json` and `.aistudio/`.

## Current feature set

- Crops, livestock, villagers, festivals, mines, house upgrades, cooking, marriage and children.
- **Brackenford Museum**: donate fish, ore, forage and crops; a collection book tracks each wing, and milestones pay gold/items. The Curator lives in the museum and can be talked to like any villager.
- **Market Cross request board**: timed villager requests for seasonal crops, forage or fish. Deliver from the board for gold and +5 friendship; expired requests are cleared each morning.
- **Achievements & Journal**: 14 derived milestone goals (shipping, fishing, mining, museum, requests, friendship, festivals, upgrades, family, animals, gems) with progress shown from the Diary menu.
- **Farm Mastery**: five disciplines (farming, foraging, fishing, mining, ranching) earn XP from real actions; ranks run Novice → Adept → Expert → Master → Legend and pay one-time gold/item rewards.
- Two save slots in `localStorage` (`hrvstmn-save`, `hrvstmn-save-2`), plus **JSON save export/import** from the Diary menu.
- **Today's Plan (`Y`)**: date, weather, tomorrow's forecast, shipping-bin value and 5 PM cutoff, dry crops, hungry animals, ready milk/wool/eggs, birthdays, festivals, and a stamina-aware plan line.
- **Villager Notes (`R`)**: every NPC's hearts, favourite gifts, and usual whereabouts, paginated safely without splitting a villager across pages.
- **Tool previews:** the HUD shows the current tool's stamina cost (`-2st`, etc.) and a faint warning `!`; the map highlights the primary target and expanded area-of-effect cells.
- **Context-sensitive touch action:** one large button becomes `USE HOE`, `WATER` (watering can facing a dry growing crop), `TALK`, `ENTER`, `HARVEST`, `SHIP`, `SLEEP`, etc. It becomes `OK` while a modal/menu is open and `DONE` (enter) during text entry.
- **Phones and tablets:** `chooseGrid()` (`src/game/viewport.ts`) picks the font/grid. Desktop keeps 16px shrunk to fit 80x24. Touch screens keep the full layout (side panel) when 80x24 fits at >= 12px (tablets), otherwise use the **compact layout** (50-79 columns, 12-14px on phones): no side panel, tool/stamina in the divider row (`draw_status`), wrapped messages/pages/menu info (`src/game/compact.ts`), shorter title/top bar, and `p`/INFO overlays the side panel. Touch UI: slide D-pad with hold-to-repeat (220 ms, then 100 ms; repeats pause if a dialog pops up), USE/TOOL/DIARY-BACK, utility row ending in MENU (the game menu as a sheet over the map, minus the entries the utility row already has; haptics `hrvstmn-haptics`), tap-to-walk on the map, and a real text field for name prompts (`game.typing`; it stays mounted and hidden, and `game.onTyping` focuses it inside the tap that opened the prompt, because iOS only raises the keyboard for a focus() made during a tap, so keep every path to `text_input()` free of timers). In phone landscape the 24-row minimum makes height the limit: about 10px text in Safari with its toolbar, 12px when installed to the Home Screen. The bottom safe-area inset is kept on purpose, because the message log sits on the bottom rows. Layout is CSS grid in `globals.css` (`.touch-ui`; portrait stacks, `orientation: landscape and max-height: 540px` splits the controls either side). `viewport-fit=cover` + `env(safe-area-inset-*)`, `100dvh`, no pinch/double-tap zoom, bounce or long-press menus. A ResizeObserver re-lays out on rotation/toolbar changes.
- **Daily surprises:** each morning a few **dig spots** (`objs[map][k] = 'dig'`, `§` that wriggles) appear on open ground across `DIG_MAPS` (at most `DIG_CAP` per map, never on frozen farmland). The Hoe digs one up (`dig_up`): an old purse of gold, ore, in-season seeds, two local forage, or a **relic** (`DIG_RELICS`, the museum's new Relics wing). **Night surprises** (`night_surprise`, `NIGHT_SURPRISE_CHANCE` per normal sleep, never after passing out): glowmoths grow up to six crops a day, a **falling star** (`starrock`, `✦`) lands on open field and the Hammer cracks it for a Star Fragment relic plus a gem, or a friend (30+ affection) leaves a doorstep parcel. The touch action reads DIG/CRACK when facing one with the right tool.
- **Toolbar and game menu:** the desktop footer is a WAI-ARIA toolbar (one Tab stop, arrow keys/Home/End, Esc back to the game) with the reference's two groups (USE TOOL/ACT/TOOL, BAG/TODAY/NOTES/DIARY) and `[F10] MENU`. The menu (`components/GameMenu.tsx`, APG menu pattern: arrows, Left/Right between sections, type-ahead, Esc returns focus to its opener) holds Game (Diary, Save slot 1, Export, Save & quit), Farm (Minimap, Horse, Bell, Memo, Status panel when compact), Tools (equip 1-6 directly, the equipped one checked), View (Detail, Motion, Haptics on touch, Full screen) and Help. Its items send the existing engine keys or call `save()`/`export_save()`; Farm, Tools and Game are disabled while a dialog is open. `game.paused` stops the clock and villagers while it is open. Commands hand focus back to the canvas; the window key handler ignores keys from anything inside `[data-ui]`.
- **Visual polish:** eased camera follow, longer dawn/dusk shadows, directional terrain-edge glyphs, a quieter HUD, interaction pulse, short menu reveal wipes, and `prefers-reduced-motion` support with a desktop Motion toggle. A Detail button (also in the Diary menu) switches the half-size ground textures between High and Plain; the choice is saved in `hrvstmn-hires`. The Enhanced canvas repaints only changed cells (`frameDirtyRect`). **Accessible Cues** replaces ripe crops with `!` and wet soil with `≈` for colourblind-safe state reading.
  - **Action feedback:** tool use, harvests, fishing and deliveries add dust, sparkles, splashes and coin glyphs. Characters remain single full-size tokens for readability.
  - **Living world:** rain puddles persist into the following fair day, contact shadows swing with the sun, and water edges add reeds, lily pads, beach crabs, farm rabbits and town cats.
- Three styles are no longer a user-facing feature. Do not reintroduce a style switch without asking.

## Architecture map

```
app/page.tsx, app/layout.tsx   App Router shell; one page renders GameScreen
app/globals.css                Bundled "HRVSTMN Mono" font + Isotope colour CSS vars
components/GameScreen.tsx      Canvas sizing, keyboard/touch input, context-action label poll,
                               classic diff-painter, Enhanced path (renderEnhanced), reduced motion
src/game/screen.ts             Screen cell buffer, CellTags (hl/hlArea), RenderCtx, async key queue,
                               VisualStyle = 'enhanced' | 'classic', setStyle(), reducedMotion
src/game/engine.ts             class Game: run/handle/update, snapshot/save/load/export/import,
                               today_lines(), relationships(), action_preview(), context_action(),
                               camera easing, render() -> topbar/map/side/messages, menus, festivals,
                               barn/coop, mines, NPC schedules
src/game/constants.ts          PALETTE, SAVE_KEY, CROPS, BUILDINGS, NPCS, TOOLS, HELP, etc.
src/game/map.ts                build_* map functions using prebuilt_maps.json
src/game/rules.ts              Pure rule functions (stamina, tool areas, gifts, quality, mine drops)
src/game/runtime_helpers.ts    py_* helpers retained from the Python -> TypeScript port
src/game/enhanced.ts           Enhanced renderer: styleTile, computeFrame, drawFrame, monochrome
src/game/compact.ts            Compact (phone) layout constants + text wrap/reflow/message helpers
src/game/viewport.ts           chooseGrid (font/grid per stage), D-pad direction, tap-to-walk BFS
src/game/*.test.ts             node:test — 159 tests: renderer, engine, rules, mobile layout and integration coverage
public/fonts/                  DejaVu Sans Mono subset + licence
```

**Control flow.** `GameScreen` creates `Screen` and `Game`, then calls `game.run()`. Each loop waits for a key, runs `handle(k)`, calls `update()` (clock and NPC movement), then `render()` writes cells/tags/RenderCtx and `flush()` invokes `screen.onRender`.

- **Enhanced:** `computeFrame(screen, t)` -> `OutCell[][]`; `frameSignature()` skips unchanged frames; `drawFrame()` paints.
- **Classic:** diff-paints changed cells straight from `PALETTE`. Retained for reference/tests, not exposed.

Inside `computeFrame`: style each tagged cell -> Isotope neon-on-black pass -> ground-edge transitions -> HUD chrome -> contact shadows/dappled light -> cloud shadows -> chimney smoke/critters -> weather -> footprints/birds -> lighting -> reflections/shore foam -> `monochrome()` -> `decorateBoxes()` -> `snapFrame()`.

## Conventions and user preferences

1. **Colours come from base16 Isotope Dark only.** Inside the renderer you may mix intermediate hex values; `snapFrame()` maps every fg/bg onto ramps built from the 16 palette colours. Don't add colours after `snapFrame()`. The test `every output colour comes from the Isotope ramps` enforces this.
2. **The world is black-and-white (with a time-of-day duotone: sepia at dawn/golden hour, moonlit blue at night, via `toneFor()` and the tinted neutral ramps); colour is for things of interest:** people, animals, ripe crops, flowers/forage, doors, lit windows, fixtures, torches and ore. Set `accent: true` to preserve colour through `monochrome()`.
3. **Keep text, HUD, people, crops and obstacles full-size and readable.** New detail belongs in textures/small-object clusters, never in shrinking sprites or UI.
4. **Keep frames ~15-20 ms.** Batch canvas work, avoid per-glyph font/fillStyle churn, use seeded `hash()`/`valueNoise()` rather than `Math.random()` in the renderer, and let `frameSignature()` skip unchanged frames.
5. **Reuse existing passes.** Don't add a parallel system when a pass already does the job.
6. **The renderer is pure presentation.** `enhanced.ts` must never change game state.
7. **Every visual feature gets a `computeFrame` test**, including negative cases. Engine bugs get a regression test.
8. **Hotkeys:** arrows/WASD/hjkl move; `space/z` use tool; `x/e/enter` interact; `tab`/Shift+Tab cycle tools; `1-6` pick tools; `i` rucksack; `m` memo; `y` Today; `n` minimap; `r` Villager Notes; `H` horse whistle; `b` bell; `t` teleport stone if owned; `p` status panel overlay (compact layout only); `?` help; `esc` diary/pause; `Q` (Shift+Q) save and quit to the title, behind a prompt that defaults to "Keep playing". `v` is intentionally unbound now that styles are fixed.
9. **Commit/PR style:** conventional lower-case titles (`feat: ...`, `fix: ...`), PR title = commit title, bullet body describing player-visible changes.
10. **Compact layout:** anything new drawn by the engine must also work at 50 columns (`isCompact(W)`); wrap rather than truncate there, and keep desktop (>= 80 columns) output unchanged.

## Decisions and constraints

- **Style simplification (#18):** Enhanced is the only style shown; Classic is retained in code and tests; Large and the style switcher were removed. Do not add a URL/localStorage style override back.
- **Original setting only.** GLADE was a Harvest Moon tribute until the Brackenford rework (docs/originality-rework.md). Don't bring back that game's names, characters, places, items or events, or another game's. Old saves are migrated by `src/game/legacy_names.ts`; add to that table when renaming anything stored in a save.
- **Next.js pinned to `15.5.28`.** Vercel blocked 15.2.1 for CVE-2025-66478; don't downgrade without checking advisories.
- **High-res thresholds:** `HIRES_MIN_FONT = 12` for 2x2 texture glyphs; 3x3 needs font >= 14 and font x DPR >= 28, drawn one row per call.
- **`next.config.ts`** disables build-time type-checking and linting, keeps `reactStrictMode: false` for the canvas loop, and uses `output: "standalone"`.
- **No backend.** Saves are local to the browser; export/import is the portability escape hatch.

## Project subagents

`.claude/agents/` defines eight helpers that any Claude Code session in this repo can delegate to (they are picked up automatically; restart if the session started before the folder existed):

| Agent | Use it for |
|-------|-----------|
| `renderer-artist` | Graphics changes in `src/game/enhanced.ts`, under the palette, B&W and frame-budget rules |
| `gameplay-engineer` | Maps/regions, engine systems, rules, content (original, never a replica) |
| `test-guardian` | Running tests/typecheck/build, root-causing failures, adding regression tests |
| `visual-qa` | Playwright screenshots, before/after diffs, frame timing, mobile device checks |
| `mobile-ux` | Responsive layout and touch controls in `components/GameScreen.tsx` and `app/` |
| `pr-shepherd` | Commit, push to the designated branch, draft PR, Vercel status, conflicts, squash-merge |
| `web-researcher` | Sourced research on techniques before building |
| `handoff-keeper` | Refreshing this file and writing continuity briefs (context compression) |

## Workflow

The user wants changes merged, not left open. One feature per PR, squash-merge, sync `main` often.

```bash
git fetch origin --prune
git switch -c feat/short-name origin/main
# edit
npm test && npx tsc --noEmit && npm run build
git add ...
git commit -m "feat: ..."
git push -u origin feat/short-name
gh pr create --base main --head feat/short-name
gh pr checks <N> --watch      # wait for Vercel preview success
gh pr merge <N> --squash --delete-branch
git switch main && git pull --ff-only
```

- Force-push is blocked. If reusing `ccr-b79130da-9ckgjo`, start from latest `main` and use an `ours` merge of the old branch tip to make the push fast-forward.
- The Vercel preview URL needs a Vercel login; the public commit status is enough to know whether it's green.
- Production deploy follows `main`; check https://hrvstmn.vercel.app after merging.
- If another agent is working in the repo, merge/sync before starting and keep the working tree clean.

## History

Newest first.

- Task 12, the Willow Bend footbridge: the dock below the Willow Bend road is what's left of a washed-out footbridge; a sign on the west bank (`FOOTBRIDGE_SIGN`, 31,18, key `footbridge`, text from `footbridge_sign()`) says Ingrid could rebuild it. Ingrid's menu offers "Village project: Willow Bend footbridge" (`works_menu()`): he names Silas, who wants the far bank for his plant notes, and takes 12 Lumber, 2 Copper and 3 of any one farm crop you carry (`PUBLIC_WORKS` in constants; partial deliveries count, the first crop handed over is the one recorded; `works_offers()`/`works_deliver()`, pure `worksNeeds()`/`worksSummary()`/`absdayLabel()` in rules). The last delivery sets a finish day 2 days out; overnight `works_day()` (after `carpentry_day()` in `new_day`) opens it: the 16 water cells west of the dock planks on rows 18-21 (`footbridge_cells()` in map.ts) become `bridge`, Ingrid and Silas gain +5 friendship, a morning line announces it and the sign reads "Rebuilt by Ingrid, Silas and <name>, <date>". Today's Plan has a `Bridge` line (what's still needed, then "Ingrid and Silas are building the footbridge (done <day>)"). The Valley Map gains the `≡` Willow Bend footbridge landmark only once built (`ValleyLandmark.when`, `valley_landmarks()`). State is one saved field, `public_works` (`worksState()` fills defaults for old saves); `apply_public_works()` re-lays or removes the planks in `new_game()` and `applySaveData()`, since maps are only built in the constructor.
- Maker improvements: one use processes every quality tier (`makerBatch()`/`MAKER_INPUTS` in rules, `run_maker()` in engine); coop/barn menus preview count and value gained; Today's Plan lists rucksack goods ready to process; Hilde's order menu shows which expansion each Maker needs and exactly what is missing. Fixed a money pump (150G shop Milk → 300G Small Cheese; the Cheese Maker now takes only your cows' milk) and the Good Wool price inversion (400G → 150G, below Large Wool). Maker use deliberately grants no mastery XP (a per-press grant was farmable by processing one item at a time). The result is one short message line (lone tier named, several summarised) so it fits the single desktop message row. Known open economy issue, not yet fixed: shop Flour/Curry Powder (50G) cook into Noodles (250G) and Curry Noodles (400G) with no limit.
- #51: Contour Farm rendering and right-side HUD.
- Task 34, the Cedar Hollow hedge gate: an old field gate in the hedge between Cedar Hollow's clearing (east edge, rows 18-20) and Brackenford Beach (west edge, rows 7-9). The woods sign (61,17) only says it is latched from the other side; the beach sign on the hedge (0,6, sign id `hedge_latch`) asks to lift the latch (`hedge_latch()`, menu Yes/No). Yes carves a 3-wide opening with warps both ways through `link()` (`open_shortcut()` / `HEDGE_GATE` in `map.ts`), renames both signs to "Hedge gate — the short way to ...", plays dust/sparkle and a message. Opened shortcuts are saved in `shortcuts` (default `[]`, unknown ids dropped) and re-carved after `applySaveData`; `new_game()` rebuilds the outdoor maps (`build_valley()`, also used by the constructor) when any were open, so new farms and old saves start shut. The Valley Map picks the link up from warps: a woods-beach connector, and a pin from the woods to the pier reads "east exit to Brackenford Beach". When two region walks are equally short (common once the gate is open), `pin_route()` takes the one whose exit is nearer the player (`nextRegions()` in rules).
- Renderer extras: late-season blending (`themeFor(season, day)`: days 28-30 drift up to 60% toward the next season's ground, tree and water colours; the engine passes `ctx.day`), steam over hot springs and baths and embers above lit hearths (`hotSpringSteam()`, motion only, never over UI or people), a shooting star across the title sky every few seconds, the highlighted menu row's `>` drawn as a glowing `▸`, and an optional CRT scanline pass (View > CRT scanlines, saved as `hrvstmn-crt`, off by default; `Screen.setCrt()`/`onCrtChange`). The scanlines cover exactly what each dirty-rect repaint redraws, and glyph glow is reset before them.
- Farm HUD chrome: the HUD's grey rules became a post-and-rail fence (`═ ╪ ╧`, `src/game/chrome.ts` holds the post rule and season glyphs), the equipped tool sits on a painted sign board (`hud:sign`), GOLD/BIN/HELD rows are a ledger with dot leaders, the season line and compact top bar lead with a season glyph (`❀ ☘ ❦ ❆`, icon `season`), and the newest message gets a `❧` bullet (icon `note`). The engine still writes plain `-`/`|` and tags; `enhanced.ts` swaps glyphs and colours (`FARM_CHROME`, dark end of the orange ramp) and draws fence rails as pixel-aligned lines. The toolbar footer mirrors the colours through `--fence-rail`/`--fence-post`/`--sign-board` in `globals.css` (a test keeps them equal). Classic is unchanged. Tests: `src/game/chrome.test.ts`.
- Task 33, labeled Valley Map (`G`, or Farm > Valley map in the game menu): the nine outdoor regions drawn as boxes in their real arrangement (`VALLEY_GRID`), joined where they link, with 24 major landmarks as distinct symbols (`VALLEY_LANDMARKS`; each sits on a real door or sign, checked by a test, and every glyph is in the bundled DejaVu subset). Left/Right picks a landmark, Up/Down jumps region, Enter pins or unpins one destination (`map_pin`, saved). While pinned, `pin_route()` points to the next map exit on the shortest region walk (`nextRegion()`), or to the landmark itself on its own map, out of interiors and up the mine ladder. It shows as a pointer line at the top-left of the map view (short form at 50 columns, hidden while the minimap is open), as an arrow and title on the minimap, and in Today's Plan. The legend and Today's Plan always show whether Hilde's Forge is open, or when it next opens, skipping closed days and festivals (`shopStatus()`).
- Task 04, Rowan's two-chapter request: the first time you talk to Rowan he asks for 3 Copper from the Copperseam Mine (`gray_quest` 0 to 1; Today's Plan tracks it). Talking to him with the copper pays 300G and +5 friendship, counts as a finished request, and starts chapter two. Rowan reads your watering can (`canUpgradeAdvice()` in rules, from `UPGRADE`, `CAN_CAP` and the tool's real tile area): which upgrade to save for next, and the big later jump (Starsteel). He leaves a note in Today's Plan (`gray_note()`, `gray_note_level`). An upgrade already at Hilde's forge counts (`can_level_soon()`). The chapter closes, with +5 more friendship, when the can reaches the noted level. Cans at Starsteel or beyond get a level-specific closing line instead. Works while married to Rowan.
- Task 09, Saturday stall in Market Cross: a market booth (`stall` tile, `⌂`, `STALL_SPOT` 40,16 on the east side of the square, clear of the beach road). On Saturdays that are not festivals you can stock it before noon (`STALL_STOCK_BY`) with up to three kinds of produce or food (`STALL_CATEGORIES`: crop, forage, fish, animal, food, dish), five of each, through `stall_menu()`; goods leave the rucksack. While open (`stall` in the save: goods, takings, log, who came), each hour one villager who goes out and about stops by (`stall_shopper()`, each once a market, about half as many in rain); `stallVisit()` in rules decides: two of something they love at 1.5x the shipping price (+2 friendship), one they like at 1.25x, a plain good at 1.1x about six times in ten, never something they hate. At 5 PM (`STALL_CLOSE`) `stall_close()` banks the takings, returns unsold goods and shows a closing report with sales and shopper comments; sleeping before then packs it up into the morning report. Today's Plan has a Market line on Saturdays and a reminder on Fridays; the touch action reads STALL; the booth is grey when shut, orange when it can be stocked and green while trading. `stall_last`/`stall_earned` record takings.
- Task 01, Friday evenings at Gideon's Inn: from 6 to 10 PM on Fridays the inn menu offers one scene (`INN_SCENES` in constants: cards with Gideon, Ingrid and Corin; a recipe swap with Tess, Elspeth and Rosalind; Abel's harvest story with Hilde). Listen (+1 friendship with each person there) or join in (+3, plus a payoff: the card pot of 100G about two Fridays in three via `innCardsWin()`, or a plate of Cookies). Once per Friday (`inn_evening_day`). `innSceneFor()` picks the first scene you have not seen, starting from the week's place in the rotation, so a missed scene comes round again (`inn_scenes_seen`). Today's Plan names the evening on Fridays.
- #57: the valley rearranged from the user's Figma sketch. New region **Ironwood Grove** (`grove`, west of the farm through a new west gate, `build_grove`) holds the Blacksmith. The Feathercote, Highmeadow Dairy and Winery moved to Cedar Hollow (Ranch Lane), the Hearthfolk hut to Willow Bend, Otto & Ferreira to Lighthouse Point; the Library and Museum share the town's south-east block. Freed town plots became the Town Green (pond), a flower garden and an orchard, and an East Road runs from Market Cross to Willow Bend. Buildings drawn into the prebuilt town are lifted and re-placed with `townBuilding()`/`placeBuilding()` in `map.ts`, so they keep their look; interiors find their exits from door positions, so nothing else needed re-pointing. Villager anchors (Rowan, Juniper, Pip, Corin, Odessa) moved with their homes. `prune_forage()` drops saved forage that now lies under a building. The Figma kit was regenerated.
- #56: `design/figma-assets/`: a Figma kit exported from the game (layered map SVGs, component sheets, UI as editable text, palette tokens, fonts, map data) with its generator in `_generator/`. Reference material only; the game does not load it, and `design` is excluded from `tsconfig.json`. Rebuild steps are in its README.
- #55: daily surprises: wriggling dig spots across the valley (Hoe them for coins, ore, seeds, forage or relics), a museum Relics wing, and night surprises (glowmoths, falling stars to crack open, doorstep parcels).
- #54: toolbar and game menu: the desktop footer follows the Contour reference (two groups plus `[F10] MENU`) as an accessible toolbar; a new game menu (Game/Farm/Tools/View/Help, direct tool choice, Save, Export) pauses the clock while open and replaces the phone ••• sheet (touch MENU; the Esc pad button now reads DIARY).
- #50: mobile name entry: the phone keyboard opens with the name prompt, no extra tap on the field.
- #49: renderer QA fixes: lamp pools only ever brighten (never darker than the dusk sky around them), seven distinct tool-tier swing colours that survive the hit flash, sickle cuts blink each weed then scatter leaves, stronger screen shake (2px light, 4px heavy), brighter terrain edges, title-screen prompt punctuation stays plain, lone tide pools get no foam box; lighting accumulated per light over its bounding box plus cached tone/grey lookups cut town-at-night frame build ~20%.
- #48: region looks: Skyline Ridge rock faces (lit brow, strata, dithered base, thin snow caps in winter), Willow Bend downstream current, Cedar Hollow under-canopy gloom with sun shafts, Lighthouse Point sweeping beam at night/storms and glinting tide pools; lamp flicker respects reduced motion.
- #47: region layout fixes from visual QA: `sealUnreachable()` closes off unreachable pockets in the four outer regions (no forage/branches out of reach), the town's east exit joins the road, signs moved off trails, the sea runs off the map edge at the beach and Lighthouse Point.
- #46: outer-region content: per-region seasonal forage pools (14 new forage items), river and sea catch tables with rare catches (Elder Sturgeon, Storm Marlin), landmarks (ridge lookout, lighthouse keeper's log, Mossy Pond offering, stone skipping); tide pools and the woods pond no longer count as Wellkeeper Pond.
- #45: mobile support: compact phone layout (`src/game/compact.ts`, `draw_status`, wrapped text, `p` panel overlay), `chooseGrid()` font/grid sizing (`src/game/viewport.ts`), slide D-pad with hold-to-repeat, tap-to-walk, touch text entry, safe-area viewport.
- #43: eight project subagents in `.claude/agents/` (renderer-artist, gameplay-engineer, test-guardian, visual-qa, mobile-ux, pr-shepherd, web-researcher, handoff-keeper).
- #42: shape-matched terrain edges (`edgeGlyph()`: 6 staggered sampling circles, geometric glyph vectors, contrast curve, nearest match) and two-tone cells (`OutCell.detail`, drawn small top-right; used for blossom/fruit on trees).
- #41: four new original outdoor regions (`woods` Cedar Hollow, `ridge` Skyline Ridge, `river` Willow Bend, `point` Lighthouse Point) built in `map.ts` and joined by `link_regions()`; `OUTDOOR_MAPS`/`FORAGE_TARGET` in engine; daily branches in the woods; sea surf/no lilies via `SEA_MAPS`.
- #40: game feel: tier-coloured swing slashes, hit flash + hit-pause, debris bursts, floating reward text, CSS-transform screen shake (`fx_hit`/`fx_break`, `shakeOffset`).
- #39: blue-noise dithering (`blueNoise()`, 32x32 void-and-cluster tile) for light falloff, vignette and margins; time-of-day duotone in `monochrome()`; foam/kerb lines at least 2 device px.
- #38: doors swing open with warm light when the player stands at them; windows go dark one by one after 10 PM; surf rolls onto the beach; storm whitecaps and wind-driven ripples; one lily-pad/reed system (none on the sea or in winter).
- #36 `ea02386`: colourblind-safe Accessible Cues (`!` ripe crops, `≈` wet soil) in the Diary menu.
- #35 `66d44c4`: dirty-rect cell repaint for the Enhanced canvas; full repaint on resize/font/style changes.
- #34 `e15661c`: short top-down menu/dialog reveal, disabled with reduced motion.
- #33 `cba7a68`: `N` minimap toggle with centred, edge-preserving sampling and door markers.
- #32 `3aec1cc`: reverted composed stick-figure sprites; characters are single full-size tokens again. Action feedback remains.
- #31 `fc77a46`: persistent rain wetness/puddles, directional sun shadows, reeds/lily pads, wildlife, snow caps, cliff tops.
- #30 `3ac19bd`: action feedback queue (dust, sparkle, splash, coin); composed sprite portion was reverted in #32.
- #28 `fba5983`: Farm Mastery; five disciplines, XP from real actions, one-time rank rewards, Diary page.
- #26 `98ee873`: Achievements & Journal; 14 derived milestones with progress, Diary menu page, persisted request completion count.
- #24 `ae42356`: Market Cross request board; timed villager requests, delivery rewards, overnight expiry, Today's Plan integration.
- #23 `501b38e`: Brackenford Museum; donate fish/ore/forage/crops, collection book, milestone rewards, Curator NPC.
- #22: graded water depth, drifting ripples, lapping foam, summer lily pads, soft ground mottling, map edges fading into the margin, sign apostrophes kept, background runs batched, dead Large-tile code removed.
- #21 `ca1b177`: sourced gameplay/graphics roadmap in `docs/feature-research.md`.
- #20 `6d032da`: high-res ground detail toggle in the desktop toolbar and Diary menu (`hrvstmn-hires`).
- #19 `cbfdf1f`: touch action shows `OK` inside menus/dialogs; clearer Today readiness wording.
- #18 `181eb96`: Today's Plan, Villager Notes, JSON save export/import, tool cost/footprint previews, context touch action, eased camera, longer shadows, directional terrain edges, quieter HUD, reduced motion.
- #16 `dad620f`: dappled sunlight under trees, path kerbs, morning dew.
- #15 `225a9a3`: small objects as tile-wide clusters, meadow stipple, batched small glyphs.
- #14 `3462ee1`: 3x3 high-res textures on sharp screens.
- #13 `545e491`: shading inside high-res texture cells, shoreline foam.
- #12 `cdea680`: high-res map textures (2x2 half-size glyphs per cell).
- #11 `6f7ab18`: footprints in snow/sand, icicles, bird flocks, autumn leaf litter.
- #10 `c746f0d`: water reflections, forest-edge trunks, top-lit canopies, dithered light falloff.
- #9 `6d37cec`: black-and-white world with colour accents on things of interest.
- #8 `118ecf9`: horse whistle and save/load regressions.
- #1-#7: Next.js port, Enhanced renderer, Isotope palettes, title/weather detail, consistent lighting.

## Open work / known gotchas

- Wider map view on large monitors (user idea, not started; decide whether that means more tiles or a larger font). Small maps now fade into the margin (`worldMargin()`), which fills the empty space but does not show more of the map.
- Agent worktrees under `.claude/worktrees/` with a `node_modules` symlink can crash `next build` (webpack `WasmHash` TypeError). Remove finished worktrees (`git worktree remove`) and `.next/cache` before building.
- Lint is not configured; don't run `npm run lint` unless you intend to set it up.
- `npm run build` says "Skipping validation of types / Skipping linting" by design; `npx tsc --noEmit` is the real type gate.
- Test server is for local verification only; stop it when done. If you rebuild while `next start` is running, restart the server so the HTML and chunk files match.

## Render performance pass (P4)

No player-visible change: frames are byte-identical (md5 of `frameSignature(computeFrame)` matched before/after for farm noon, town noon/night, woods noon, plain and hires).
- `mix()`, `chimneys()`, `blendGroundEdges()` and the dialog-box tests (`inAnyBox`) no longer allocate per cell. `Screen.clear()` reuses its rows and shares one frozen `BLANK_CELL`: never mutate a buffer cell in place, replace it (`put` does).
- `draw_map` builds `pkey(x, y)` once per cell and passes it to `map.tile(x, y, key)`, `glyph`, `cell_tag` and `farm_overlay`. `GLASS_SET` / `compost_has()` give Set lookups; `composted` stays an array for saves.
- `GameScreen.renderEnhanced` no longer builds the full-frame signature string each frame; it checks the mode (hires/palette/crt/contrast) and relies on `frameDirtyRect`. `frameSignature` remains for tests.

## New-player guidance (`src/game/goals.ts`)

- First Fortnight ladder: when the first-morning checklist ends (done or hidden) a five-goal list (pick a turnip, ship it, greet 3 villagers, read the Market Cross board, donate to the museum) shows in Today's Plan and the side panel (`FORTNIGHT n/5`). Each goal pays a little gold or seeds; the last leaves the Hearthfolk Hearth-Knot on the mantel. Saved as `fortnight`; old farms load with it hidden.
- Achievements are announced once (gold two-line message, sparkle, fanfare) via `ach_check()`; `ach_seen`/`ach_unread` are saved, a star shows by the Achievements entry in the pause menu until opened, and old farms seed `ach_seen` silently on load.
- 4:30 PM bin warning (bin value, or a Basket reminder; nothing is taken). `process_zack_pickup()` now returns `{ total, items, bonus }`; the 5 PM message reads "Otto took 9 Turnip, 2 Egg: +1,260G".
- The tilling message now says Tab selects the seeds. Tests: `src/game/goals.test.ts`.

## Where to look for more

- `README.md`: feature list, controls, colour rules and renderer overview.
- `docs/feature-research.md`: sourced backlog of gameplay/graphics ideas with implementation notes and a recommended order.
- [docs/mechanics-tasks.md](docs/mechanics-tasks.md) lists 56 farming and slice-of-life tasks and the PR workflow for agents.
- `docs/ascii-art-pack.md`: title plate, crop/animal/tool/building ASCII art and a farm vignette with Isotope colour maps.
- `src/game/enhanced.test.ts`: precise spec of the visual behaviour.
- `git log`: commit bodies and merged PRs describe each player-visible change.

## P1 bug fixes (player-visible)

- Ferreira sells the Jewel of Truth once; a repeat purchase shows "owned" and charges nothing.
- Max stamina is computed in one place (`recompute_max_stamina`), so Heartseeds keep the Big Bed +20.
- Winter: the Hoe and row work till glass cells once the greenhouse is built. A Fey tool blocks the seed pouch shortcut; Lucan will not "remove" a Fey Hoe/Watering Can (bless it instead).
- Festival NPC positions no longer leak between Game instances; Silas re-crosses a fully lost hybrid for 200G; chickens use `add_chicken()` and a hatching egg waits in the incubator when the coop is full.

## Map layout wayfinding (P2)

- New roads: a Brackenford Beach shore road (pier, lodge stub, Lighthouse Point exit), a lake-side ridge road on Beacon Hill, a trail on to the tarn at Skyline Ridge, and approach paths to the Willow Bend footbridge sign and east-bank dock.
- Wellkeeper Pond moved one row south so the carpenter-to-mine road is unbroken. The Farm gets a cart track and signpost toward Cedar Hollow; Ranch Lane's dead-end alley is closed with a tree.
- The Town compass sign moved from the far west corner to the south road (34,22), with two benches; Ferreira's anchor is now town (22,12).
- `src/game/layout.test.ts` checks every warp, door and sign on those maps is reachable on foot. Hilde's forge is unchanged (tests pin it).
