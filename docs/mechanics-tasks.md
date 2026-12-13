# GLADE mechanics task list

Pick an unchecked task from **Incomplete** that fits the current assignment. Keep task numbers stable and cite the task number in commits and PRs so work stays traceable. When a task is verified, check it off and move it to the matching category under **Completed**.

> **Status snapshot:** **85** tasks completed (`01`–`85`) · **0** next-tier tasks remaining · **726** passing tests (`npm test`).

## Agent workflow

1. Read [HANDOFF.md](../HANDOFF.md) and check the current implementation of any related modules in `src/game/` before writing code so you extend existing systems rather than duplicating them.
2. Build through the game’s normal controls and existing pure-logic modules (`rules.ts`, `progression.ts`, `farm-works.ts`, `ranch.ts`, `social.ts`, `town-life.ts`, `screen.ts`, `enhanced.ts`). Respect the Isotope palette, compact phone layout, reduced-motion, and colourblind-safe cue rules.
3. Keep saves strictly additive: add new persisted fields to `SAVE_FIELDS` with safe defaults and sanitizers in `src/game/engine.ts` / `src/game/save.ts` so older saves load cleanly.
4. Add unit and regression tests covering happy path, edge cases, and save/load round-trips (and renderer/layout snapshots for UI changes).
5. Verify with `npm test`, `npx tsc --noEmit`, and `npm run build` before finishing. Once verified, mark the task `[x]` and move it from **Incomplete** to **Completed** with a short module note.

---

## Incomplete

All **85** scheduled foundation and next-tier mechanics tasks (`01`–`85`) are now completed and verified with unit/regression test coverage (`726` passing tests across `132` suites). Add any newly proposed mechanics here with stable task numbers starting at `86`.

---

## Completed

All 85 mechanics tasks (`01`–`85`) have been implemented and verified in `src/game/` alongside their unit and regression test suites. Task numbers remain fixed for historical PR and commit traceability.

### Neighbors and family

- [x] **01. Friday evenings at Gideon’s Inn.** Rotating card game, recipe swap, and elder stories with seasonal banter (`social.ts`, `engine.ts`).
- [x] **02. Short outings with villagers.** Walk with Rowan or fish with Nico in a compact outing with paired dialogue (`social.ts`, `social.test.ts`).
- [x] **03. Villagers remember milestones.** Neighbors comment on first shipments, completed exhibits, and repaired paths (`engine.ts`, `milestones_said`).
- [x] **04. Requests with a second chapter.** Multi-step follow-ups such as Rowan’s Copperseam Mine ore request and tool-upgrade guidance (`engine.ts`).
- [x] **05. Ask for a favor.** Close neighbors offer afternoon favors tracked directly in Today’s Plan (`engine.ts`, `favor`).
- [x] **06. Invite people to dinner.** Host two guests with a home-cooked dish, paired banter, and dish-specific reactions (`social.ts`, `social.test.ts`).
- [x] **07. Shared memories in Villager Notes.** Logs milestones and outings so players can reread entries in Villager Notes (`engine.ts`, `memories`).
- [x] **08. A child’s interests develop over seasons.** Showing fish, seeds, or relics shapes later seasonal child scenes (`social.ts`, `social.test.ts`).

### Town life and events

- [x] **09. Saturday stall in Market Cross.** Three-slot Saturday stall with closing tally and shopper reactions (`engine.ts`, `town-life.ts`).
- [x] **10. Shopper preferences.** Distinct shopper lists (pantry staples, rare flowers, preserves) with advance clues (`engine.ts`, `town-life.ts`).
- [x] **11. Guest vendors who become regulars.** Travelling seed seller and carpenter who earn recurring spots after successful markets/projects (`town-life.ts`, `town-life.test.ts`).
- [x] **12. Small public works.** Multi-activity repair projects with Ingrid that permanently update valley map tiles (`town-life.ts`, `map.ts`).
- [x] **13. Pick a festival role.** Choose to cook, help set up, or compete during festivals with role-specific interactions (`town-life.ts`, `town-life.test.ts`).
- [x] **14. Tiny regional contests.** Timed catches at Willow Bend and seasonal forage hunts with journal entries and rewards (`engine.ts`, `contest`).
- [x] **15. Community pantry.** Contribute surplus ingredients toward shared meals that teach new neighbor recipes (`town-life.ts`, `town-life.test.ts`).
- [x] **16. Museum exhibits that tell a story.** Regional themed sets pairing ore, fish, and relics with curator notes (`engine.ts`, `exhibits_done`).

### Crops and the farm

- [x] **17. Companion planting.** Adjacent crop/flower synergies previewed when aiming a seed bag (`farm-works.ts`, `rules.ts`).
- [x] **18. Compost from leftovers.** Convert scraps and weeds into soil dressing with marked tiles and harvest bonuses (`engine.ts`, `composted`).
- [x] **19. Save seeds from the harvest.** Reserve harvested crops for future plantings with balanced yield trade-offs (`farm-works.ts`, `engine.ts`).
- [x] **20. Discover a few hybrids.** Villager-assisted seasonal seed crosses logged once discovered, unlocking hybrid dishes (`farm-works.ts`, `glade-fields.test.ts`, `progression.test.ts`).
- [x] **21. A small orchard.** Long-establishing fruit trees with predictable seasonal harvests feeding kitchen and preserve recipes (`farm-works.ts`, `glade-fields.test.ts`).
- [x] **22. Hives with seasonal honey.** Nearby blossoms infuse honey flavor and gift preferences; unflowered hives yield wild honey (`farm-works.ts`, `engine.ts`).
- [x] **23. Rain barrels and irrigation.** Rain-collecting barrels and repaired irrigation channels that preview coverage and water strips on dry mornings (`farm-works.ts`, `glade-fields.test.ts`).
- [x] **24. A planting forecast.** Seed-bag preview showing first/repeat harvest dates and end-of-season cutoff warnings (`engine.ts`, `rules.ts`).

### Animals and makers

- [x] **25. Animal personalities.** Timid and curious animal behaviors rendered cleanly while keeping balanced production (`ranch.ts`, `ranch.test.ts`).
- [x] **26. Coat colors and family records.** Recognizable breeding coat variants with parents and birthdays logged in the barn book (`ranch.ts`, `ranch.test.ts`).
- [x] **27. Rotating pasture.** Two grazing patches with grass regeneration and resting mechanics (`ranch.ts`, `ranch.test.ts`; note: the unused standalone pasture gate tile was intentionally removed from the farm map while keeping pasture rotation active).
- [x] **28. Animal enrichment.** Coop perches and pasture shade trees with observable behaviors and small care bonuses (`ranch.ts`, `ranch.test.ts`).
- [x] **29. A pet’s morning clue.** Dog and cat surface grounded daily hints about active finds in the valley (`engine.ts`, `dog_clue`).
- [x] **30. Makers you can walk up to.** In-world machines with visible timers, collection, and quality preservation (`engine.ts`, `cask-rack.ts`).
- [x] **31. A few preserves.** Pickled turnips, dried herbs, and artisan preserves integrated into cooking, requests, and Saturday markets (`constants.ts`, `engine.ts`).
- [x] **32. Orders for finished goods.** Multi-piece finished-goods orders on the request board showing remaining pieces (`engine.ts`, `order`).

### Trails, fishing, and mines

- [x] **33. A labeled valley map.** Distinct landmark symbols, destination pinning, next-exit indicators, and forge open status (`map.ts`, `engine.ts`).
- [x] **34. A shortcut earned on foot.** Permanent trail gates and crossings unlocked by reaching the far side (`map.ts`, `engine.ts`).
- [x] **35. Weather worth exploring.** Post-rain Cedar Hollow mushroom flushes and Lighthouse Point tide-pool finds hinted in forecasts (`engine.ts`, `flush_spots`).
- [x] **36. People you meet along the trail.** One-screen trail detours with sketching or searching neighbors yielding stories and clues (`town-life.ts`, `town-life.test.ts`).
- [x] **37. A field notebook.** Records location, weather, and time observations with prose clues for follow-up finds (`engine.ts`, `notebook`).
- [x] **38. Read the water before casting.** Distinct water ripples and preferred habitat pockets readable before casting (`screen.ts`, `fishing-pockets.test.ts`).
- [x] **39. Set one crab pot or fish trap.** Marked trap spot with bait choice checked on the following trip (`engine.ts`, `trap`).
- [x] **40. Mine side chambers.** Rock-pattern clues offering choices between rich ore pockets and the next ladder (`engine.ts`, `mining-depth.ts`).

### Home and downtime

- [x] **41. Placeable farm details.** Paths, lamps, benches, and fences placed on valid tiles with single-cell glyph previews (`farm-works.ts`, `glade-fields.test.ts`, `progression.test.ts`).
- [x] **42. Name farm plots.** Plot signs whose custom labels appear in daily dryness reports (`engine.ts`, `plots`).
- [x] **43. A rainy-night coffee or tea counter.** Brew from 3–4 ingredients at Gideon’s Inn to spark multi-week regular conversations (`social.ts`, `social.test.ts`).
- [x] **44. Places to stop and sit.** Town Green bench, porch, and Ridge lookout sunset/rain scenes with occasional visiting friends (`engine.ts`, `seats_rested`).
- [x] **45. A mantel for festival souvenirs.** Inspectable ribbons, letters, and keepsakes with date and one-line memories (`engine.ts`, `souvenirs`).
- [x] **46. Valley postcards.** Scene captures stamped with location, season, and date, stored in a local exportable album (`engine.ts`, `postcards`).
- [x] **47. Family routines at home.** Spouse rainy-day breakfasts, spring flower tending, and morning notes (`social.ts`, `social.test.ts`).
- [x] **48. An indoor winter hobby.** Geometric stamp-printing bench producing wall art or neighbor gifts (`social.ts`, `social.test.ts`).

### Time, controls, and save comfort

- [x] **49. A “Facing” row in the HUD.** Live context action and stamina preview shared across desktop and phone HUDs (`screen.ts`, `chrome.ts`).
- [x] **50. An optional first-morning checklist.** Guided till/plant/water onboarding checklist dismissible by experienced players (`engine.ts`).
- [x] **51. Reminders on the calendar.** Pinned birthdays, market days, and custom reminders surfaced in Today’s Plan (`engine.ts`, `reminders`).
- [x] **52. A relaxed day setting.** Slower real-time clock option keeping shipping cutoffs and schedules aligned with in-game time (`engine.ts`, `rules.ts`).
- [x] **53. A seed pouch shortcut.** Favorite seed-bag quick-equip and one-action return to the previous tool (`engine.ts`, `held.ts`).
- [x] **54. Work along a row.** Previewed multi-tile till/water lines that stop at obstacles, empty cans, or stamina caps (`engine.ts`, `row-input.test.ts`).
- [x] **55. A morning save backup.** Rolling dawn snapshots with date and farm-name preview before restoring (`save.ts`, `save.test.ts`).
- [x] **56. Readable prompts at small sizes.** Larger text scaling, symbol+name pairing, and portrait/landscape touch tuning (`accessibility.ts`, `accessibility.test.ts`, `mobile.test.ts`).

### Dynamic valley events & atmosphere

- [x] **57. Seasonal meteor showers & Celestial museum wing.** Clear Summer nights deterministically spawn 3–5 Star Rocks across farm and valley trails yielding `Starlight Fragment`, `Meteorite Ore`, and `Astral Shard` for the *Celestial* museum wing (`valley-events.ts`, `engine.ts`, `valley-events.test.ts`).
- [x] **58. Pet personality quirks & porch gifts.** Observable dog and cat daily quirks with reduced-motion text cues plus collectable once-per-week cat porch gifts (`valley-events.ts`, `engine.ts`, `valley-events.test.ts`).
- [x] **59. Pop-up evening micro-festivals.** Non-colliding Market Cross evening travelling troupe scenes (storytelling, lantern dance, card round) awarding mantel souvenirs and villager memories (`valley-events.ts`, `engine.ts`, `valley-events.test.ts`).
- [x] **60. Dynamic valley weather events.** Post-storm footbridge repairs, windblown seed peddlers, and lost-keepsake detours surfaced in Today’s Plan and persisted across reloads (`valley-events.ts`, `engine.ts`, `valley-events.test.ts`).

### Artisan depth, progression, ranching & expeditions

- [x] **61. Maker mastery tiers.** Lifetime batch counters per maker (`maker_batches`) unlocking permanent Journeyman (50: -25% cycle time), Artisan (100: 20% +1 bonus unit), and Grandmaster (200: +1 output grade) perks surfaced in walk-up maker inspect views (`rules.ts`, `engine.ts`, `next-tier.test.ts`).
- [x] **62. Curator’s Choice weekly museum spotlight.** Weekly rotating spotlight on incomplete museum exhibits awarding bonus mastery XP, Town Rank points, and curator notes once per donated piece (`artisan-progression.ts`, `engine.ts`, `artisan-progression.test.ts`).
- [x] **63. Heirloom seed lineage.** Saved seeds preserve season, year, and growing condition metadata (`Rain-kissed`, `Compost-rich`, `Sun-ripened`), granting harvest quality boosts and inspection labels (`artisan-progression.ts`, `engine.ts`, `artisan-progression.test.ts`).
- [x] **64. Seasonal Harvest Festival bulk contract.** Week-long multi-item seasonal merchant orders unlocking persistent farmhouse wallpaper, hearth trim, and kitchen decor (`artisan-progression.ts`, `engine.ts`, `artisan-progression.test.ts`).
- [x] **65. Weekly Cooking Contest League at Gideon’s Inn.** Weekly themed dish judging on rarity, freshness, and quality with seasonal league standings and division-winner trophy recipes (`artisan-progression.ts`, `engine.ts`, `artisan-progression.test.ts`).
- [x] **66. Barn family tree & inherited traits.** Multi-generation barn book lineage view, deterministic parent personality/coat inheritance, and rare champion bloodlines producing `Golden Milk` and `Golden Wool` (`ranch.ts`, `artisan-progression.ts`, `artisan-progression.test.ts`).
- [x] **67. Multi-season Valley Legacy Projects.** Phased community landmarks (*Orchard Gazebo*, *Riverside Boathouse*, *Ridge Observatory*) mutating valley map tiles and villager routines across seasons (`artisan-progression.ts`, `map.ts`, `engine.ts`, `artisan-progression.test.ts`).
- [x] **68. Deep-Delve Mine Expeditions (Floor 120+).** Once-per-season partner delves below Floor 100 with hazard & boss-vein chambers, `noFaint` safety support, and exclusive `Void Crystal` mineral drops (`artisan-progression.ts`, `engine.ts`, `artisan-progression.test.ts`).

### Farm readability, UI & visual polish

- [x] **69. "Today at a Glance" compact HUD strip.** Concise tappable/keybound HUD summary strip on desktop and phone viewports jumping straight to Today’s Plan (`community-rituals.ts`, `GameScreen.tsx`, `community-rituals.test.ts`).
- [x] **70. Soil moisture & fertility overlay.** Non-mutating toggleable farm lens (`Shift+L`, F10 menu, touch button) tinting dry, watered, rain-soaked, composted, and irrigated soil with colourblind-safe Isotope glyphs (`community-rituals.ts`, `enhanced.ts`, `screen.ts`, `community-rituals.test.ts`).
- [x] **71. Seasonal goal tracker on the Calendar.** Up to 3 player-pinned seasonal goals with live progress bars on the Calendar screen and end-of-season archiving (`artisan-progression.ts`, `engine.ts`, `artisan-progression.test.ts`).
- [x] **72. "Tomorrow’s Outlook" bedtime toast.** Deterministic next-day consequence preview (festivals, storms, mushroom flush, birthdays, Saturday market, reminders, favors, ripening crops) shown in the bedtime prompt and a skippable reduced-motion-safe toast before sleep (`rules.ts`, `engine.ts`, `next-tier.test.ts`).
- [x] **73. Persistent weather accumulation & directional time-of-day shadows.** Post-rain puddles, winter snow roof caps, and shifting dawn-to-dusk sun-angle shadows snapped to seasonal Isotope palettes with reduced-motion fallback (`community-rituals.ts`, `enhanced.ts`, `screen.ts`, `community-rituals.test.ts`).

### Cozy life-sim collections & daily discoveries

- [x] **74. Bug catching & seasonal insect net.** `Bug Net` tool, seasonal/weather/time-sensitive ASCII insects, Critter Notebook logging, and the *Valley Insects* museum wing (`cozy-collections.ts`, `constants.ts`, `engine.ts`, `cozy-collections.test.ts`).
- [x] **75. Daily buried fossils & museum appraisal.** Deterministic daily soil star-marks (`*`) dug with the hoe for `Unidentified Fossil` appraisal into the *Valley Fossils* museum wing (`cozy-collections.ts`, `constants.ts`, `engine.ts`, `cozy-collections.test.ts`).
- [x] **76. Shoreline message bottles & DIY schematics.** Daily reachable sea-glass bottle washed up on Lighthouse Point (`point`) persisting until opened, revealing coastal postcards plus undiscovered recipes or unlockable coastal DIY farm pieces (`Shell Lantern`, `Driftwood Bench`, `Seaglass Path`, `Harbor Signpost`) with friendly fallback rewards (`rules.ts`, `farm-works.ts`, `enhanced.ts`, `engine.ts`, `next-tier.test.ts`).
- [x] **77. Sunday Root Market (fluctuating crop speculation).** Sunday `Golden Turnip` trader, 6-day spoilage rollover, and deterministic Mon–Sat AM/PM store quotes across 4 weekly price patterns (`cozy-collections.ts`, `engine.ts`, `cozy-collections.test.ts`).
- [x] **78. Buried wind-chime shards & musical curios.** Diggable chime shards that sprout overnight when buried and watered into placeable musical wind-chimes playing procedural harmony notes (`cozy-collections.ts`, `farm-works.ts`, `audio.ts`, `engine.ts`, `cozy-collections.test.ts`).

### Community rituals, letters & town personality

- [x] **79. Valley Postbox & neighbor letters.** Stationery greetings and optional gift attachments queued for next-morning villager replies with personality-matched keepsakes and bounded inbox history (`community-rituals.ts`, `engine.ts`, `community-rituals.test.ts`).
- [x] **80. Framed villager portraits & heartfelt keepsakes.** Max-heart framed villager portraits with personal mottos boosting farmhouse coziness and logged in Villager Notes (`community-rituals.ts`, `engine.ts`, `community-rituals.test.ts`).
- [x] **81. Lost-and-found neighbor items.** Inspectable misplaced villager items on valley trails with same-day return rewards and next-morning Inn lost-and-found rollover (`community-rituals.ts`, `engine.ts`, `community-rituals.test.ts`).
- [x] **82. Brackenford Town Ordinances.** Enactable Town Hall ordinances at Rank C+ (*Early Bird*, *Night Owl*, *Wildflower Bloom*, *Bustling Market*) shifting shop hours, weed/watering ticks, and market multipliers (`community-rituals.ts`, `map.ts`, `engine.ts`, `community-rituals.test.ts`).
- [x] **83. Old Ferryman’s Mystery Islet crossings.** Once-daily ferry voyages from the repaired Lighthouse Point pier to procedural micro-islets (*Bloom Isle*, *Moss Hollow*, *Tide-Pool Reef*, *Star-Shard Shore*) with clean pier return (`community-rituals.ts`, `map.ts`, `engine.ts`, `community-rituals.test.ts`).
- [x] **84. Sunday Farmhouse Coziness Review.** Weekly deterministic Rank C→S farmhouse decor evaluation letter awarding milestone prizes without penalizing practical chests or makers (`community-rituals.ts`, `engine.ts`, `community-rituals.test.ts`).
- [x] **85. Lantern-lit dusk trails & Guest Cottages.** Chained dusk lantern light halos revealing evening fireflies/forage plus furnishable themed valley Guest Cottages hosting multi-day travelling visitors (`community-rituals.ts`, `enhanced.ts`, `engine.ts`, `community-rituals.test.ts`).

### Post-foundation systems shipped

Major systems already built beyond tasks `01`–`56` (recorded here so they are not accidentally re-scoped as incomplete):

- **Global Storage crafting & cooking** (`global-storage.ts`, `improvements.test.ts`) — Recipes, makers, and carpenter projects pull transparently from rucksack, storage chest, and refrigerator.
- **Farm automation & artisan machines** (`farm-works.ts`, `engine.ts`) — Greenhouse (`G4`), Basic & Quality Sprinklers, Scarecrow typhoon windbreak, Coop/Barn Auto-Feeders (`G5`), Bee House, and Mushroom Log.
- **Interactive ASCII Fishing Tension Bar & Sunken Treasure** (`fishing-game.ts`) — Deterministic catch-bar minigame with treasure chests, bypassed cleanly when `assist.easyFishing` is enabled.
- **Mine Biomes, Pitfalls, Elevators & Crackable Geodes** (`mining-depth.ts`, `progression.ts`) — Four 25-floor biomes, elevator checkpoints every 25 floors (`G6`), fall shafts, and geodes crackable at Rowan’s forge.
- **Progression, Town Rank & Economy** (`progression.ts`, `town-rank.ts`, `goals.ts`) — Mastery perks (Ranks 1 & 2, `G3`), recipe discovery & food buffs (`G7`), achievements (`G9`), festival year variants (`G10`), daily luck (`G13`), Otto’s weekly shipping contracts (`G16`), Brackenford Town Rank E→S, and Assist Modes (`G18`).
- **Atmosphere, Audio, UI & Accessibility** (`audio.ts`, `accessibility.ts`, `enhanced.ts`, `inventory-ui.ts`, `title-art.ts`, `GameScreen.tsx`) — Procedural seasonal music & harvest chimes (`V16`), key rebinding (`G17`), colourblind-safe glyph cues (`V15`), optional CRT scanlines (`V14`), minimap (`V8`), seasonal Isotope palettes & terrain glyphs, Fall Aurora Borealis night-sky event (`aurora_day`), tabbed Rucksack UI, stylized game-native mobile controls, and revamped ASCII title screen.

---

## Mechanics from other games

| Game | Published mechanic | What it suggests for GLADE | GLADE tasks |
| --- | --- | --- | --- |
| Fields of Mistria | Friday inn storylines, town repairs such as a bell tower, and rare animal coat colors. | Give villagers something to do together, make contributions visible, and let ranchers collect variants. [Developer patch notes](https://www.fieldsofmistria.com/post/fields-of-mistria-s-1-0-update-patch-notes-are-here) · [Game features](https://www.fieldsofmistria.com/) | Done: `01, 12, 26, 66, 67` |
| Stardew Valley | Visiting bookseller, seasonal environmental events, quests, mastery tiers, and reactive dialogue. | Put surprises on a readable schedule and let NPCs and systems reward long-term mastery. [ConcernedApe’s changelog](https://www.stardewvalley.net/stardew-valley-1-6-update-full-changelog/) | Done: `03, 11, 35, aurora, 57, 58, 61, 64, 65, 68, 72` |
| Story of Seasons: Grand Bazaar | Saturday stall sales and weather-influenced processing. | Give a week of production a destination and let weather shape which chores pay off. [Official bazaar guide](https://www.storyofseasons.com/grandbazaar/bazaar/) | Done: `09, 10, 30, 60, 61, 64, 70` |
| Story of Seasons: A Wonderful Life | Hybrid crops, seed lineage, and a child whose interests grow across seasons. | Offer discoveries whose consequences play out across multiple years. [Marvelous game overview](https://marvelous-usa.com/games/story-of-seasons-a-wonderful-life/) | Done: `08, 20, 26, 63, 66` |
| Roots of Pacha | Discoveries lead to tools, food preservation, and village expansion. | Have villagers turn player discoveries into tools, recipes, or lasting valley projects. [Developer overview](https://rootsofpacha.com/) | Done: `04, 12, 31, 62, 67` |
| Palia | Wild finds yield seeds, crops unlock preserves, and seasonal markets/accomplishments guide play. | Connect finding, planting, processing, and self-directed seasonal goals. [Elderwood developer notes](https://palia.com/news/patch-191) | Done: `19, 31, 35, 57, 59, 69, 71` |
| A Short Hike | Marked trails, optional backcountry detours, hikers, and readable environmental cues. | Make the main route clear and reward curious players who explore off-path. [Developer’s game page](https://adamgryu.itch.io/a-short-hike) | Done: `33, 34, 36, 44, 59, 60, 68, 72` |
| Dinkum | Building up a settlement draws visitors who decide to stay. | Make successful markets and public projects earn recurring visitors and town rank upgrades. [Developer press kit](https://www.playdinkum.com/media) | Done: `11, 12, Town Rank, 59, 67, 85` |
| Coffee Talk | Players brew drinks from available ingredients and listen to regulars over time. | Give cooking a quiet social payoff where conversation is the reward. [Toge Productions’ game page](https://www.togeproductions.com/project/coffee-talk/) | Done: `06, 43, 65` |
| Animal Crossing: New Horizons & New Leaf | Daily fossils, bug catching, shoreline message bottles, Sunday turnip speculation, villager mail/portraits, lost items, town ordinances, Kapp’n mystery islands, musical gyroids, and Sunday home reviews. | Anchor daily check-ins with gentle surprises, self-paced collections, expressive neighbor mail, and customizable town rhythms. [Nintendo ACNH overview](https://www.nintendo.com/us/store/products/animal-crossing-new-horizons-switch/) | Done: `16, 41, 45, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84` |
| Cozy Grove | Lamp-chain illumination restoring warmth and color to dusk areas, hidden lost-item quests, and comforting daily rituals. | Let placed lanterns actively transform evening exploration and pair quiet scavenger hunts with neighbor stories. [Cozy Grove site](https://cozygrovegame.com/) | Done: `36, 41, 79, 81, 85` |
| Hello Kitty Island Adventure | Furnishing visitor cabins to match a guest’s tastes, friendship keepsakes, and low-stress daily checklists. | Turn home/cottage decorating into a social invitation loop that brings new regulars to Brackenford. [Official game page](https://www.hellokittyislandadventure.com/) | Done: `11, 41, 69, 80, 85` |
| Disney Dreamlight Valley | Self-paced daily micro-goals, critter companions, and neighborhood customization tied to character milestones. | Keep progression legible with optional daily/seasonal checklists and personal rewards from neighbors. [Official site](https://disneydreamlightvalley.com/) | Done: `29, 50, 58, 71, 74` |
| Littlewood | Relaxed, low-pressure town shaping and pacing where players arrange spaces without clock anxiety. | Reinforce cozy pacing alongside GLADE’s relaxed day setting and assist modes. [Littlewood Steam page](https://store.steampowered.com/app/894940/Littlewood/) | Done: `52, G18, 67, 82, 85` |
