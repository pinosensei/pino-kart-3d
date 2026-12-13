# Pino Kart: art and build workflow plan

This plan goes with the standalone visual prototype (`index.html` in this folder). The prototype builds every model in code, so it has no files to download and runs right away. The steps below are how to move to hand-made models later without losing speed on school tablets and Chromebooks.

## 1. Lock the art direction with the prototype
- Use the 360° preview to agree on proportions: a chunky, rounded kart with oversized rear wheels and a big-headed cartoon driver.
- Keep the palette from the prototype: sunset orange kart, sunny yellow trim, navy details, bright grass, sky-blue fog. Every new asset should sit in these colors.
- Keep the shapes soft: bevels and rounded corners everywhere, no sharp boxes.

## 2. Model in Blender (free)
- Make each kart as one model with separate parts named `body`, `wheel_FL`, `wheel_FR`, `wheel_RL`, `wheel_RR`, `steering_wheel`, `exhaust_L`, `exhaust_R`. The code finds parts by name to spin wheels and turn the steering wheel, as the prototype does now.
- Set the origin of each wheel at its axle center, and face the kart toward +Z (forward) with Y up.
- Budgets that keep 4 to 8 karts smooth on a Chromebook: kart 8,000 to 15,000 triangles, driver 5,000 to 8,000, one track 60,000 to 120,000 plus instanced trees and props.
- Rig the driver with a few bones (spine, head, two arms) and bake short animations: idle, steer left, steer right, cheer, spin out.
- Use one material per color group and a shared "palette" texture (a small image of color swatches). That keeps draw calls low and lets a recolor be one texture swap.

## 3. Export and compress
- Export as `.glb` (glTF binary) from Blender.
- Compress meshes with Draco or Meshopt: `npx gltf-transform optimize kart.glb kart-opt.glb --compress draco --texture-compress ktx2`.
- Compress textures to KTX2 (Basis), at most 1024×1024 for the kart and 512×512 for props. KTX2 stays compressed on the graphics chip, which matters most on Chromebooks.
- Load with `GLTFLoader` plus `DRACOLoader` and `KTX2Loader` in Three.js. Show the loading tire while files arrive.

## 4. Where AI tools can help (always check the result)
- Textures: tools such as Adobe Firefly, Stable Diffusion with a tiling option, or Poly Haven's free textures for road, grass, wood and brick. Ask for "stylized, hand-painted, tileable" to match the cartoon look.
- 3D drafts: tools such as Meshy, Tripo or Luma Genie can turn a sketch or prompt into a rough model. Treat the output as a starting point: clean it up in Blender, cut the triangle count, and repaint it in the palette.
- Concept art: generate a few looks for new karts or characters, then pick one and model it by hand.
- Keep everything original. Do not prompt with names of existing games, characters or brands, and do not use fan models of them.

## 5. How the future features build on this
- Drifting (done in the prototype, Dec 11): hold Shift or Space (or the on-screen Drift button, which also drives) and steer to hop into a slide. The rear wheels throw tire smoke, and sparks at the rear wheels charge through three levels: sunny yellow, sunset orange, then rainbow. Steering into the drift charges faster; braking cancels it.
- Turbo boosts (done in the prototype, Dec 11): letting go of a charged drift gives a Mini, Super or Rainbow turbo (longer drift, longer boost). Four boost pads with moving chevrons sit on the straightest parts of the track. During a boost the exhaust tips shoot flames, the chase camera pulls back and widens, and the screen edges glow. Tuning numbers live at the top of the driving code (LVL_T for charge times, LVL_BOOST for boost lengths, BOOST_TOP for boosted speed).
- Item boxes and power-ups (done in the prototype, Dec 11): 16 floating, spinning item boxes sit in four rows around the track and come back 3 seconds after someone drives through. Driving through one spins a roulette in the item slot (top left), then lands on one of 14 items: Nitro Bottle, Bouncing Ball, Homing Rocket, Leader Missile, Oil Spill, Rainbow Power, Thunder Shock, Time Bomb, Rocket Mode, Paint Splash, Ghost Mode, Fireball (three shots), Shockwave and Gold Coin. Use an item with E, or the round Item button on tablets. The Items button (or I) opens a panel to pick any item for testing. Karts further back get stronger items (the ODDS table in the item code). Every item model and icon is drawn in code, and the sounds are made in the browser, so there are still no files to download.
- Item system design, ready for multiplayer: every racer (you, the AI racers, and later online players) has the same shape: a name, a position and heading, an effects list, the held item and a coin count. Items only act through two functions: `useItem(racer, item)` and `hitRacer(target, kind, from)`. AI drivers call `useHeld` when their item rules say so (switch them off with "AI racers use items" in the developer panel). For multiplayer, the host should decide which item each box gives and whether a hit landed, then send those events to everyone, so no player's game can disagree.
- AI racers and full races (done in the prototype, Dec 11; the version before this step is kept in the v3-items folder): the Race tab opens a menu with Easy, Normal and Hard and the seven original AI racers: Leo (green, daring drifter), Aiko (pink, smooth and steady), Max (blue, item hunter), Nina (yellow, speed fan), Kenta (purple, tricky trapper), Zoe (teal, bold overtaker) and Taro (navy, clever planner). A race has an eight-kart grid (you start at the back), a camera sweep, a 3, 2, 1, GO! countdown with a perfect-start turbo (press the gas as the 1 appears; too early stalls), three laps, positions 1st to 8th, a final-lap alert, a finish celebration with confetti and music, and a results table with times, best laps, Race Again and Return to Menu. The three test karts are gone; the Items panel stays as an optional developer tool (tick it in the race menu).
- How the AI drives: each racer follows a racing line worked out once from the track's shape (outside, apex, outside), plus its own offset and slow wander, so no two take the same line. It aims at a point ahead (pure pursuit), brakes for tight bends, drifts through bends to charge mini-turbos, steers through item boxes when empty-handed, around oil, bombs, balls and fire it has noticed, and around slower karts to overtake. It backs out if stuck against a wall and is put back on the road after six seconds without progress. AI karts use exactly the same physics and top speed as yours.
- Difficulty: Easy racers drive at about 80% pace, never drift, notice few hazards and use items late and at random. Normal racers drive at about 90% pace, sometimes drift for small boosts and use items sensibly. Hard racers drive at full pace, drift through most bends for Super and Rainbow turbos, react fast and use items smartly. There is no catch-up boost for anyone; a racer more than 150 m ahead of you only lifts off a few percent. Tuning lives in the DIFF table in the race code. In test races the AI averaged about 105 s (Easy), 87 to 91 s (Normal) and 71 to 75 s (Hard) for three laps; a player who never drifts takes about 95 to 100 s.
- Item balance in races: the item chances slide smoothly from the leader's column (balls, oil, coins, shockwave) to last place's column (nitro, Rainbow Power, Rocket Mode, rockets and missiles), with a further push toward strong items for anyone more than 120 m behind the leader. AI racers hit each other as well as you.
- Race HUD: position, Lap 1/3, race timer, a round speedometer, the item slot, the race coin counter (gold coins on the road plus the Gold Coin item) and a live minimap with all eight racers.
- Classroom-themed items (for example a "word shield" or "speed pencil") can reuse the same system: each item is a model, an icon and a few lines in `useItem`.
- Educational racing modes: answer a vocabulary or grammar question at gates around the track; correct answers give a boost, so learning and racing reward each other. Questions can come from the same lists the existing English games use.
- Multiplayer: send each kart's position, heading and speed about 10 times a second through Firebase Realtime Database or a small WebSocket server, and smooth the other karts between updates. Keep it in a new project, apart from current student data.
- Character customization and kart garage: swap paint colors (the prototype's paint buttons already do this), wheel styles, spoilers and driver outfits; save choices per student.
- Multiple tracks: the track is a smooth curve through control points, so each new track starts as a list of points plus a theme (school town, beach, snowy mountain, night city with working streetlights).

## 6. Suggested order
1. Agree on the look in the prototype.
2. Model one kart and one driver in Blender and swap them in.
3. Add drifting and boosts. (Done Dec 11. The approved look before this step is kept in the v1 folder.)
4. Add the quiz gates (the educational mode).
5. Add items (done Dec 11; the version before items is kept in the v2-drift folder), then AI racers and full races (done Dec 11; the version before is kept in v3-items), then the garage.
6. Add multiplayer last, in its own project.

## 7. Running inside NH Interactive (architecture plan)
Pino Kart is built to be a standalone game that the NH Interactive dashboard opens only when a student chooses it, so the dashboard itself never gets slower.

**What the demo already does**
- Nothing for racing loads until the Race tab is opened. The seven AI karts are built from one shared kart template (recolored per racer through vertex colors, sharing the same shape data), and the whole set, with its GPU memory, is released again when you leave the race.
- Each AI kart has a near and a far version (about 30,700 and 1,100 triangles, 8 and 2 draw calls, against 79 draw calls for your own kart), so distant karts cost almost nothing. Track coins are one instanced mesh. Item models come from reusable pools.
- Fast graphics mode keeps working, and now also lowers the picture resolution a little (down to 60%) if the frame rate drops below about 26 fps, and raises it again when there is room.
- `PinoKart.exit()` does a full cleanup: it stops the game loop, removes every keyboard and window listener, closes the sound engine, and disposes every geometry, material, texture and the WebGL context, then tells the host the game has closed.
- In a test race the scene drew about 130 to 180 draw calls and 430,000 to 510,000 triangles per frame (Fast and High); most of the triangles are the scenery that was already approved.

**Module split for the real build** (one file today so it runs as a single link)
- `core/` engine setup, renderer, quality manager, asset cache, cleanup.
- `kart/` driving physics shared by every racer (`stepKart`), kart models and the template recolor.
- `race/` grid, countdown, laps and checkpoints, positions, results.
- `ai/` racing line, driving, item decisions, difficulty table.
- `items/` the 14 power-ups, item boxes, odds.
- `tracks/<name>/` one folder per track: control points, theme, its own models and textures.
- `ui/` HUD, menus, minimap. `audio/` sound effects and engine voices.
- `host/` the integration bridge below.
Each folder becomes its own JavaScript chunk, loaded with `import()` only when needed: the menu first, then only the chosen track and only the racers in that race.

**Assets**: hand-made models arrive as `.glb` with Draco or Meshopt geometry and KTX2 textures (see section 3), loaded through one shared `GLTFLoader`, `DRACOLoader` and `KTX2Loader`. Karts share one palette texture and one set of materials, so eight karts cost about the same as one. Files get content-hashed names (for example `kart-leo.3f9a1c.glb`) and long-lived browser caching, plus an optional service worker so the second visit loads from the device.

**Integration interface (a stub for now)**
The game exposes `window.PinoKart` with `connect(bridge)`, `startRace(difficulty)`, `exit()` and `state`. The dashboard will pass a bridge object with these functions: `getStudent()`, `getWallet()`, `reportRaceResult(result)`, `awardXP(amount)`, `awardCoins(amount)`, `requestPurchase(item)`, `claimReward(id)` and `onExit()`. The game never talks to Firebase itself: it only asks the bridge, and the dashboard (which already owns the student's sign-in) decides what is allowed and writes it, checked on the server side. Until a real bridge is connected, the demo bridge answers every call with "not accepted, demo" and reads or writes nothing. The results screen says practice results and coins are not saved yet. Nothing connects to or changes the existing Firebase database, student XP, levels, coins, streaks, inventory or learning progress.

**What the single-page demo can't show yet**: real lazy loading of separate files, compressed GLB and KTX2 assets, the service worker cache, and a working bridge to the dashboard. Those come when the game moves into its own project with a build step.

---

## Phase 5: seven tracks (Dec 11)

**Files**
- `index.html` is now the tracks version (same file as `v5-tracks/index.html`). The approved AI racing version is kept unchanged in `v4-ai-racing/index.html`.
- `work-tracks/src/` holds the track code: `core.js` (track builder, shared asset cache, cleanup, ice, shortcut), `tracks_a.js` (Pino Circuit, Sakura Town, Tropical Island), `tracks_b.js` (Snowy Village, Neon City), `tracks_c.js` (Jungle Adventure, Candy Kingdom).
- To rebuild: `python3 work-tracks/assemble.py v4-ai-racing/index.html out.html`. It patches the approved version in place and stops if any expected line is missing. Always build from the v4 backup, not from `index.html`.
- Test scripts in `work-tracks/` run the real game code in Node with a stub renderer (`npm i three@0.170.0`, then `node build.mjs out.html game.mjs`): `tracks.mjs` (a full race per track), `disp.mjs` (memory release when switching), `perf.mjs` (draw calls and triangles), `sc.mjs` (Jungle shortcut use), `ice.mjs`, `menu.mjs` (track picker and best laps).

**How the tracks work**
- Every track is one entry in `TRACKS`: an id, name, difficulty, road width, control points for the road, an environment (sky, fog, light, weather) and a `build(ctx)` function that adds its own scenery to one group.
- Only the chosen track is built. Switching disposes every geometry, material and texture of the old track except shared ones (the road, curb and grass textures, common tree and lamp shapes, pad and kart assets), which are cached once and reused.
- Track features: Snowy Village has ice patches (marked on the road) with less grip, slower acceleration and braking, and a sliding kart. Jungle Adventure has a stone shortcut through the ruins with its own walls; race positions and laps stay correct on it, and AI karts take it sometimes on Normal and more often on Hard (never on Easy).
- Fast graphics mode hides small details and draws about half of the densest scenery (trees, ferns, candy trees, gumdrops).
- Best laps are saved per track in this browser only (`localStorage` key `pinoKart.bestLaps.v1`), and the last chosen track in `pinoKart.track`. Nothing is sent anywhere.
- `PinoKart.startRace(difficulty, track)` takes an optional track id, `PinoKart.tracks` lists the tracks, and race results now include the track id.

**Checked in the Node test (no real GPU)**
- A full 8-kart race reaches the results on every track on Normal and Hard, with no errors.
- 16 track switches: every non-shared resource released, nothing shared released by mistake, memory steady.
- Per frame in a race (High): about 120 to 140 draw calls on every track; 210k (Neon) to 560k (Jungle) triangles against 440k on the approved circuit. In Fast every new track is at or below the approved circuit.
- Pino Circuit's road, boxes, start grid and scenery are identical to the approved version.

## Phase 6: game modes, Grand Prix and Time Trial (Dec 11)

**Files**
- `index.html` is now the modes version (same file as `v6-modes/index.html`). The approved seven-track version is kept unchanged in `v5-tracks/index.html`.
- `work-modes/src/` holds the new code: `modes.js` (mode menu, cups, podium, time trial, ghost, practice storage), `modes.css` and `modes.html` (the new panels).
- To rebuild: `python3 work-modes/assemble6.py v5-tracks/index.html out.html`. It patches the approved seven-track version in place and stops if any expected line is missing. Always build from the v5 backup, not from `index.html`.
- Test scripts in `work-modes/` (same Node setup as before: `npm i three@0.170.0`, then `node build.mjs out.html game.mjs`): `gp.mjs` (both cups from start to podium), `tt.mjs` (two time trials on every track, the second against the ghost), `flows.mjs` (menus, buttons, keys, trophies, API and bridge), `leak.mjs` (memory over five races), plus the older `race1.mjs`, `tracks.mjs`, `disp.mjs`, `menu.mjs`.

**Mode menu**
- The Race tab opens the mode menu: Quick Race, Grand Prix, Time Trial, Free Drive. Battle Mode, Multiplayer and English Challenge show as "Coming soon" cards.
- Each mode is one entry in `MODES` (id, name, icon, text, `soon`). A new mode needs an entry and a handler in `pickMode`.
- The menu shows the practice coin total. "Clear practice data" needs two presses and removes only `pinoKart.practice.*`.
- Escape goes back to the mode menu from the cup, track and race menus.

**Grand Prix**
- Each cup is one entry in `CUPS`: id, name, emblem, colors, a list of track ids and an optional `points` list. Points default to 15, 12, 10, 8, 6, 4, 2, 1. A cup that names a missing track is left out with a console warning. To add a cup, add an entry; nothing else changes.
- Sunshine Cup: Pino Circuit, Sakura Town, Tropical Island, Candy Kingdom. Adventure Cup: Snowy Village, Jungle Adventure, Neon City, Candy Kingdom.
- 4 races, 8 racers, 3 laps, Easy, Normal or Hard. Race 1 starts from the usual grid; from race 2 the grid is the reverse of the standings.
- Before each race a track flyover (about 4.6 s) shows the cup, track, round and progress chips. Enter, Space or Skip ends it.
- After each race the results panel shows the race and the standings (with up and down arrows), and Next Race.
- Ties: points, then race wins, then more 2nds, more 3rds and so on, then lower total race time.
- Cup progress is saved after each race in `gp.v1`, so a cup can be resumed from the cup menu; it is cleared when the cup ends or is abandoned with a new cup.
- Trophies (gold, silver, bronze for 1st to 3rd overall) are saved per cup and difficulty, keeping the best one. The cup menu shows the trophy shelf.

**Podium**
- After race 4: a separate podium scene (stage, three steps, arch with the cup banner, bunting, spotlights, balloons, original trophy models). 3rd, 2nd and 1st appear in turn, then fanfare, confetti and fireworks. The track is hidden meanwhile and every podium resource is released afterwards.
- If you are not in the top 3 your kart watches from the side with a "You" tag.
- Buttons: Race this cup again, Choose a cup, All modes.

**Time Trial**
- Any of the 7 tracks, alone, 3 laps, 3 Nitro Bottles at the start. No AI racers, no item boxes or coins; drifting and boost pads work as usual.
- HUD: current lap time, best lap, total, and the record. A time-difference pill at each of 8 checkpoints per lap compares with the record run (green ahead, red behind); with no record yet it compares each lap with your best lap this run.
- Ghost: the record run is replayed as a see-through kart labeled "Your best". It never collides and is not counted as a racer. G or the ghost button turns it on or off (saved as a preference).
- Restart: Backspace or the restart button. New record: sound, banner and confetti.
- Records are per track and per rule set (`laps3-nitro3-v1`), so a future rule change starts fresh records instead of comparing unfair runs. A record keeps total, laps, best lap, splits, date, run count and the ghost (15 samples a second, 16-bit numbers, about 13 to 19 KB per track). If the browser's storage is full, the time is saved without the ghost.
- Time trial laps do not change the Quick Race best laps.

**Practice data (this browser only, nothing sent anywhere)**
- `pinoKart.practice.coins.v1`, `trophies.v1`, `gp.v1`, `tt.v1`, `prefs.v1`. The older `pinoKart.bestLaps.v1` and `pinoKart.track` are unchanged.
- These coins, points, trophies and records are separate from NH Interactive student XP, coins, levels and rewards.

**API and dashboard bridge**
- `PinoKart.version` is `0.6.0-modes`. New: `startGrandPrix(cup, difficulty)`, `startTimeTrial(track, { ghost })`, `modes`, `cups`, `records` (no ghost data), and `state` now has `gameMode`, `cup` and `round`.
- The bridge has the same functions as before. Only `reportRaceResult` is called, always with `practice: true` and a `mode` of `quickRace`, `grandPrix` or `timeTrial`. `claimReward`, `awardXP` and `awardCoins` are never called. Firebase, the live site and student data were not touched.

**Checked in the Node test (no real GPU)**
- Both cups played start to finish on Normal: flyover, countdown and results for all 4 races, reversed grids, points added correctly, progress saved after each race and resumed from race 3, tie-break rules, podium shown and every podium resource released.
- Time trial on all 7 tracks, twice each: record and ghost saved, the ghost replays the first run to within 0.04 m, 24 time-difference pills per run, record kept or beaten correctly, restart, ghost on/off, full storage.
- Menus, keys, Clear practice data, a forced cup win (gold trophy saved, player on the top step), API and bridge.
- Quick Race and Free Drive still work; all 7 tracks load and race; memory steady over 5 races and 16 track switches.
- The autopilot used in the tests finishes around 4th to 8th, so the trophy and top-step path was checked with forced standings.

**Not checked yet (needs a real device)**
- The look on a real screen, frame rate on school Chromebooks and tablets, sound, touch controls and the layout of the new menu cards.

## Phase 7: character selection and 10 racers (Dec 11)

**Files**
- `index.html` is now the characters version (same file as `v7-characters/index.html`). The approved modes version is kept unchanged in `v6-modes/index.html`.
- `work-chars/src/` holds the new code: `chars-data.js` (the 10 racers, the 7 rival looks, future shop slots), `chars-build.js` (bones, face, hair and outfit shapes), `chars-rig.js` (skinning, animation, poses, hands on the wheel), `chars-game.js` (racer in your kart, rivals, finish and podium poses, the selection screen, saving), `chars.css` and `chars.html`.
- To rebuild: `python3 work-chars/assemble7.py v6-modes/index.html out.html`. Always build from the v6 backup.
- Tests in `work-chars/` (same Node setup: `npm i three@0.170.0`, then `node build.mjs out.html game.mjs`): `t-chars.mjs` (the whole phase), `t-leak.mjs`, `t-calls.mjs`, and the phase 6 tests copied as `old-*.mjs`. `dev/look.mjs` and `dev/raster.mjs` draw quick still pictures of the racers without a GPU.

**The 10 starter racers (all free for now)**
- Boys: Daichi (fearless go-getter, orange, spiky hair), Ren (calm strategist, navy, glasses and side part), Ollie (cheerful joker, green, red curls), Kofi (music lover, purple, high-top and headphones), Yuto (gadget tinkerer, red, goggles and mop hair).
- Girls: Mei (sweet but competitive, pink, pigtails), Hana (kind artist, lilac, long hair and headband), Lucia (fiery speed star, red, ponytail), Amara (bright leader, orange and teal, two puffs), Freya (cool and focused, ice blue, long braid).
- Each has its own face, eyes, brows, mouth, skin tone, hairstyle, outfit style (suit, jacket, hoodie, overalls, vest), emblem, colour, personality line and short bio. All are original designs.
- The 7 AI racers (Leo, Aiko, Max, Nina, Kenta, Zoe, Taro) keep their names and kart colours and now have full character looks built with the same system.

**How the characters are built**
- One shared 23-bone skeleton. Every part is a simple rounded shape tied to one bone, merged into a few meshes with vertex colours: 4 draw calls for your racer and the selection preview, 1 draw call for each AI racer (lighter shapes).
- Shapes are cached and shared between racers that use the same part, and released when no racer uses them. AI racers far from the camera stop animating.
- Moves: idle with breathing, blinking, wave, cheer, steering left and right, drifting lean, turbo push-back, getting hit (ouch), victory, disappointed (aww), clapping. Hands stay on the wheel with a simple two-joint reach.
- The appearance never changes kart speed, handling or items.

**Selection screen**
- Opens from the Racer button at the top right, from "Choose racer" in the mode menu and "Change racer" in the race menu, or with the C key. On the first visit it opens by itself.
- Left: a large 3D preview on a turntable. Drag to spin 360 degrees, or use the arrow buttons; it turns slowly by itself after 3 seconds. Buttons play the moves (wave, cheer, victory, aww, ouch, and steer, drift and turbo in the kart). Right: the grid of 10 portraits, 4 locked "Coming soon" slots for future racers, the racer's line and bio, Select and Confirm.
- Tap a portrait to preview it, Select marks it, Confirm saves it and closes. Back closes without changing anything. Arrow keys move through the grid, Escape closes.
- It cannot be opened during a race. The chosen racer appears in Quick Race, Grand Prix (including the podium), Time Trial (and its ghost kart) and Free Drive.

**Saving (this browser only, nothing sent anywhere)**
- `pinoKart.chars.v1` = `{ v: 1, selected, owned: [], updated }`. Time Trial records now also store which racer set them.
- No other storage changed. Firebase, the live site and student data were not touched.

**Ready for the shop later (not built yet)**
- Each racer has `tier` (starter, shop, limited, seasonal, mascot) and `price` (0 for all now). `owned` in storage is reserved for an inventory. `CHAR_SLOTS` lists the future groups shown as locked slots. Future NH Interactive coins would come through the dashboard bridge, which is still never called for rewards.

**API**
- `PinoKart.version` is `0.7.0-characters`. New: `characters` (list), `character` (current), `selectCharacter(id)` (refused during a race), `openCharacterSelect()`, and `state.character`.

**Checked in the Node test (no real GPU)**
- All 10 racers x 8 moves animate with valid poses; portraits for all 10 are made one per frame; Select, Back and Confirm; saving and reloading; only `pinoKart.*` keys used; no change allowed mid-race.
- A full race with the chosen racer and 7 rivals; hits, finish poses; Time Trial record and ghost rider; both Grand Prix cups to the podium (top 3 celebrate, you clap from the side when not in the top 3).
- All phase 6 tests still pass (menus, modes, Grand Prix, Time Trial, all 7 tracks, track switching with 0 resource problems, memory steady over 5 races, and all character shapes released on exit).
- Draw calls per frame (no shadows counted): menu preview 93 before, 28 now; race start 89 before, 73 now; mid-race 184 before, 172 now (the old helmet and accessories were replaced by lighter characters).
- Still pictures of the racers, portraits and the preview were drawn with a simple software renderer to check shapes and framing.

**Not checked yet (needs a real device)**
- How the selection screen and racers look in a real browser, frame rate on school Chromebooks and tablets, sounds, touch dragging of the turntable, and the phone layout.

## Phase 8: kart garage and customization (Dec 11)

**Files**
- `index.html` is now the garage version (same file as `v8-garage/index.html`). The approved characters version is kept unchanged in `v7-characters/` (index.html and this workflow file as it stood).
- `work-garage/src/` holds the new code: `garage-data.js` (every part with its id, name, rarity, tier, price and stats; the default kart; storage helpers; stat numbers), `garage-build.js` (the 10 kart bodies, 10 wheels and 5 spoilers made from simple rounded shapes, plus merging and decal mapping), `garage-game.js` (putting the parts on your kart, decals, exhaust and underglow effects, light copies for rivals, ghosts and the racer screen, the garage scene and panel, saving), `garage.css` and `garage.html`.
- To rebuild: `python3 work-garage/assemble8.py v7-characters/index.html out.html`. Always build from the v7 backup.
- Tests in `work-garage/tests/` (same Node setup: `npm i three@0.170.0`, then `node build.mjs out.html game.mjs`). `dev/gar-look.mjs` and `dev/kart-look.mjs` draw quick still pictures of the garage and the karts without a GPU.

**The 10 kart bodies (original designs, all free for now)**
- Classic Kart (the original kart, all-rounder), Speed Racer (low wedge, fastest top end), Monster Kart (big tyres, roll bar, hardest to push), Retro Racer (rounded 1950s style, whitewalls), Turbo Kart (supercharger on the hood, best start), Formula Racer (open wheels, front and rear wings, sharpest turns), Street Racer (wide arches, quick and nimble), Desert Buggy (roll cage and spare wheel, best grip on sand, snow and grass), Cyber Kart (angular with neon strips), Rocket Racer (rocket nose, fins and booster pipes).
- Every body has its own wheel positions, seat height, spoiler mount, exhaust mouths and shadow size, so every part fits every body.

**Parts**
- Wheels (10): Classic, Star, Sport, Monster, Retro whitewall, Mesh, Turbine, Neon, Daisy, Off-road. Spoilers: none plus 5 (Classic wing, Duck tail, GT wing, Twin deck, Shark fin). Paints (20, with gloss, metallic, matte and pearl finishes; each has its own trim colour). Decals: none plus 10 (Flames, Stars, Lightning, Racing stripes, Checkers, Hearts, Sakura, Paw prints, Waves, Tiger). Exhaust effects (5): Classic, Blue flame, Rainbow, Star sparkle, Plasma. Underglow: off plus 8 colours.
- Decals are drawn on the paint by a small addition to the paint shader (one picture per decal, mapped along the sides and top), so they need no extra draw calls.

**Stats (Speed, Acceleration, Handling, Weight, Traction)**
- Only the body sets stats. Every body has the same total (30 points), so none is best at everything. Paint, wheels, spoilers, decals, exhaust and underglow are looks only.
- The effects are small on purpose: top speed changes by under 3% between a 6 and a 10, acceleration about 4.5% per point, steering 2.8% per point, grip on ice and off-road 6% per point, and weight decides who gets pushed less when karts bump.
- Rival karts use the Classic numbers, exactly as before. A rival can carry its own kart later (for multiplayer) through `kartCfg` on its racer.
- Balance check (autopilot, 3 Time Trials per body on 4 tracks): every body's average time is within 2% of the Classic Kart, and the fastest body is different from track to track.

**Garage**
- Opens from the Garage button at the top right, "Customize your kart" at the bottom of the 360 degree preview, "Kart garage" in the mode menu, "Change kart" in the race and Time Trial menus, or the K key. It pauses the game like the racer screen and cannot be opened during a race.
- Left: a workshop (tiled floor, pegboard walls, shelves, tyre stacks, toolbox, cones, lamps) with your kart and racer on a turning platform. Drag to spin, drag up and down to tilt, scroll or pinch to zoom, or use the buttons. Each tab turns the platform to show that part (wheels from the side, spoiler and exhaust from behind, underglow from low down).
- Right: tabs Body, Wheels, Spoiler, Paint, Decals, Exhaust, Underglow; a card for every part with its rarity; the five stat bars with green or red marks for the change from your saved kart; Reset (back to the Classic Kart), Confirm (save and close) and Back (close without changes).
- Each change animates (body drops onto the platform, wheels pop on, spoiler lowers, paint and decals fade in, exhaust shows its flames, underglow lights up) with its own sound.
- The workshop is built when the garage opens and fully released when it closes, so races get all the memory back.

**Racing**
- Your kart appears in Quick Race, Grand Prix (and its podium), Time Trial and Free Drive, with drifting, turbo, wheel turning, all 14 items, boost flames and sparks in the exhaust colour.
- Time Trial keeps one record and ghost per track and kart body. Classic Kart keeps the existing records (same storage key as before), and other bodies get their own. The ghost is drawn in the shape of the kart that set it.
- Fix from phase 7: "Choose racer" in the mode menu, cup menu and Time Trial menu now opens the racer screen (it only worked from the Quick Race menu before). The same rule is used for the garage.

**Saving (this browser only, nothing sent anywhere)**
- `pinoKart.garage.v1` = `{ v: 1, equipped: { body, wheels, spoiler, paint, decal, exhaust, glow }, owned: [], updated }`. Unknown or missing ids fall back to the default part.
- Time Trial records also store `body` and `kart`. No other storage changed. Firebase, the live site and student data were not touched.

**Ready for the shop later (not built yet)**
- Every part has a stable `id`, `name`, `rarity` (common, rare, epic, legendary), `tier` (starter, premium, seasonal) and `price` (a future price, nothing is charged). `owned` in storage is reserved for an inventory, and the cards already show locked parts when `GARAGE_ALL_FREE` is turned off. No coins are taken and nothing can be bought.

**Performance**
- Only the parts you use are built. Your kart's shapes are merged by material (about the same draw calls as before). Rival karts share one light copy per body and spoiler, with far-away versions kept. The Classic Kart template has exactly the same triangle count as before (54k for your kart, 26k near and 1k far for each rival).
- Fast and High graphics modes are unchanged.

**API**
- `PinoKart.version` is `0.8.0-garage`. New: `kart` (current parts), `kartCatalog` (every part with rarity, tier, price, owned and equipped), `kartStats(cfg)`, `setKart(cfg)` (refused during a race, refuses locked parts), `openGarage()`, and `state.kart` and `state.garageOpen`.

**Checked in the Node test (no real GPU)**
- Every part on every tab, Back undoes all changes, Confirm saves, Reset, saving and reloading, only `pinoKart.*` keys used, garage refused during a race.
- Races with three custom karts using all 14 items; a Grand Prix to the podium with a Monster Kart; Time Trial records and exact ghost replays on all 7 tracks with a Formula Racer; Free Drive.
- All phase 6 and 7 tests still pass, apart from checks that expect the old version name or only the old storage keys.
- Memory: the garage scene and all part shapes are released (geometry, textures and materials), so repeated visits do not grow memory.
- Still pictures of all 10 bodies and the garage were drawn with a simple software renderer to check shapes, seats and framing.

**Not checked yet (needs a real device)**
- How the garage, decals, underglow and exhaust effects look in a real browser, frame rate on school Chromebooks and tablets, sounds, touch dragging and pinch zoom, and the phone layout.

## Phase 9: shop and inventory (Dec 11)

**Files**
- `index.html` is now the shop version (same file as `v9-shop/index.html`). The approved garage version is kept unchanged in `v8-garage/` (index.html and this workflow file as it stood).
- `work-shop/src/` holds the new code: `shop-data.js` (the one price table, categories, rarities and the shop catalogue), `shop-game.js` (inventory, wallets, purchases, equipping, the shop and inventory screens, card pictures, celebration, developer tools), `shop.css`, `shop.html` and `shop-cele.html`.
- To rebuild: `python3 work-shop/assemble9.py v8-garage/index.html out.html`. Always build from the v8 backup.
- Tests in `work-shop/tests/` (same Node setup: `npm i three@0.170.0`, then `node build.mjs out.html game.mjs`).

**Prices (all in `SHOP_PRICES` at the top of `shop-data.js`)**
- Change a price or rarity there and nothing else. Each row is `[price, rarity]`. A missing row is reported in the console and the item stays at its old price. `catalogVersion` should go up whenever prices change, because the future backend checks it.
- Characters: Daichi and Mei free; Ollie 400, Hana 450, Kofi 500, Ren 650, Amara 750, Yuto 900, Freya 1,100, Lucia 1,300.
- Kart bodies: Classic free, Retro Racer 400, Street Racer 600, Desert Buggy 800, Speed Racer 1,000, Turbo Kart 1,200, Monster Kart 1,500, Formula Racer 1,800, Cyber Kart 2,200, Rocket Racer 2,500.
- Wheels 100 to 600 (Classic free). Spoilers 150 to 500 (none and Classic Wing free). Paint: 12 standard colours free, 8 special finishes 75 to 150. Decals 50 to 250 (none free). Exhaust 200 to 600 (Classic free). Underglow 150 to 400 (off free).
- Rarity follows price: common, rare, epic, legendary. Some phase 8 rarities moved to fit (for example Retro Racer is now common).

**Starter set (free for everyone)**
- Daichi (boy) and Mei (girl), Classic Kart, Classic wheels, no spoiler and the Classic Wing, the 12 standard paints, no decal, Classic exhaust, underglow off.

**Saving and old saves**
- Ownership: `pinoKart.inventory.v1` = `{ v: 1, owned, kept, pending, log, created, migrated, updated }`. Equipped items stay where they were (`pinoKart.garage.v1`, `pinoKart.chars.v1`) and coins stay in `pinoKart.practice.coins.v1`.
- First run on a device that already has phase 7 or 8 saves: everything the player has equipped (kart parts and racer) is added to `kept`, so nobody loses what they use now. Coins, trophies, cup progress, records and ghosts are not touched (checked byte for byte). The migration is recorded in `migrated`.
- If saved data says something is equipped that the inventory does not have (only possible if storage was edited), the starter item goes back on and the player is told.
- "Clear practice data" still clears coins, trophies, cups and records, and now keeps shop items.

**How a purchase works (Practice Coins)**
- One purchase at a time. It is refused if the item is owned already, if the price is not a whole number, or if the balance is too low; the balance can never go below zero.
- Three steps with one transaction id: (1) the item is written as owned and marked pending, (2) the coins are taken and stamped with the same id, (3) the pending mark is cleared and a short receipt kept (last 40). If the page closes between steps, the next load finishes the purchase when the coins were taken and undoes it when they were not. If the browser cannot save, nothing is taken.
- Equipping an owned item is free and can be done any number of times; unowned items cannot be equipped from any screen or from the API. Items cannot be changed during a race.

**Future NH Interactive wallet (prepared, switched off)**
- `ShopWallets.student` sends `requestPurchase` through the bridge with `{ requestId, itemId, category, expectedPrice, catalogVersion }` and trusts only the reply's `owned` list and balance. It is used only when `SHOP_CONFIG.studentWallet` is true and the dashboard is connected; in this build it is false, so even a connected bridge is never asked to buy.
- The trusted backend must check the price and catalogue version itself, then deduct coins and grant the item in one atomic transaction, keyed by `requestId` so a retried request is never charged twice. Practice Coins are never sent, merged or converted.

**Shop screen**
- Opens from the Shop button at the top right (shows your coins), Shop or Inventory in the mode menu, the Shop button in the garage, a locked part in the garage, a locked racer on the racer screen, or the B key. Like the garage, it pauses the game and is closed during races.
- It shares the garage workshop: the item you pick is tried on your own kart (or your racer sits in your kart) on the turning platform, with the same animations and sounds. Nothing is saved until you buy or equip.
- Right side: Practice Coins balance (counts up and down), Shop / Inventory / Garage, eight category tabs with owned counts, rarity filter, item cards (picture, name, rarity, price, Owned or Equipped), item details (body stats compared with your kart), and one action button (Buy, Equip or Equipped).
- Buying: a confirmation box with price, current balance and balance after. Too few coins: a box with how many more are needed and a shake of the balance. After a purchase: "Unlocked!" with a rarity-coloured burst, confetti, a new sound (plus a fanfare for epic and legendary), the kart hops, and an Equip now button.
- Inventory shows only what you own, with equipped items first.
- Card pictures: racers use their portraits, kart bodies are small 3D pictures, everything else is drawn as an icon. One picture is made per frame, and the 3D shapes used for them are released straight away.

**Developer tools (testing only)**
- Tap the "Pino Shop" title five times, press Shift+D in the shop, or add `?dev=1` to the address. Buttons: +100, +1,000, +10,000, set coins to 0, and remove shop purchases (two taps). Developer coins added on the device are counted in `coins.v1.dev`. Set `SHOP_CONFIG.devTools` to false to remove the tools for students.

**Other changes**
- Toasts and confetti now show above the garage, shop and racer screens (they were hidden behind them).
- `bankCoins` keeps extra fields in `coins.v1` (the purchase id and developer total).
- Garage locked cards show their price; the racer screen shows prices on locked racers and "Unlock in the Shop".

**API**
- `PinoKart.version` is `0.9.0-shop`. New: `shop` (currency, wallet, catalogue version, balance, every item with price, rarity, owned and equipped), `inventory` (owned ids), `buy(id)` (returns a promise with ok, reason, balance and need), `equip(id)`, `openShop(category)`, `openInventory(category)`, and `state.shopOpen`. `setKart` and `selectCharacter` now refuse items that are not owned.

**Checked in the Node test (no real GPU)**
- Prices match the list and every category is in its range; every item has a price; Daichi and Mei free.
- Not enough coins (box, exact amount needed, nothing taken), developer coins, buying through the confirmation box, celebration, duplicate purchase refused, two taps at the same moment charge once, spending to exactly zero and never below, equipping owned items and refusing unowned ones (racers and karts, from the screen and the API), inventory lists only owned items, locked garage parts open the shop, no changes during a race, the bridge never asked to buy.
- Reload: purchases, equipped items and coins survive; an interrupted purchase is finished or undone correctly; a phase 8 save with paid parts and a paid racer keeps them, with coins, trophies and records unchanged; edited saves fall back to starter items.
- Memory: six full shop visits leave no shapes on screen undisposed. All phase 8 tests still pass apart from checks that expect the old version name or only the old storage keys.

- Keyboard in the shop (arrow keys between cards and categories, Shift+D for developer tools) listens in the capture phase, because the garage's own key listener stops other key handlers. Checked by t-keys9.
**Not checked yet (needs a real device)**
- How the shop looks and animates in a real browser, the card pictures, sounds, touch use and the phone layout, and frame rate on school Chromebooks and tablets.

## Phase 10: Battle Mode (Dec 11)

**Files**
- `index.html` is now the Battle Mode version (same file as `v10-battle/index.html`). The approved shop version is kept unchanged in `v9-shop/`.
- `work-battle/src/` holds the new code: `battle-arenas.js` (the three arenas), `battle-game.js` (balloons, rules, AI, menu, results, minimap and arena physics), `battle.css`, `battle-hud.html`, `battle-ihud.html`, `battle-panels.html` and `battle-sounds.js`.
- To rebuild: `python3 work-battle/assemble10.py v9-shop/index.html out.html`. Always build from the v9 backup.
- Tests in `work-battle/tests/` (same Node setup as before).

**How to play**
- Mode menu, then Battle Mode. Pick an arena, the number of rivals (3, 5 or 7) and Easy, Normal or Hard, then Start Battle. Your chosen racer and your garage kart are used.
- Every kart has 3 balloons. A spin-out or blast from an item (Bouncy Ball, Fireball, Rocket, Missile, Time Bomb, Oil, Rainbow Star crash) pops one. Slow-downs (Thunder, Paint) do not.
- A kart with no balloons is out. The last kart with balloons wins. After 3 minutes the kart with most balloons wins (more hits breaks a tie, a real tie is a draw). If you are knocked out you watch for a few seconds, then the battle ends and the rest are ranked by balloons.
- R puts you back on your feet away from walls. Escape in the battle menu goes back to all modes.

**Arenas (all original, rounded cartoon style, round so nobody gets stuck in a corner)**
- Sunny Plaza: a town square with a fountain in the middle, four flower planters, bunting and little houses.
- Neon Dome: a dark glowing floor with five light pillars, arches and a city behind.
- Snowball Fort: a snowy ring with four snow forts, a big snowman and pine trees.
- Each arena is built only when chosen and released when you leave, exactly like a track. Arena geometry shares the existing shapes and materials.

**Rules for items in arenas**
- Item boxes sit in two rings. Odds favour attack items, give more defence to karts with fewer balloons, and leave out Thunder, Rocket Mode and Coin.
- Rockets chase the nearest kart in front of you, Missiles the kart with most balloons (not one right beside you), Paint Splash hits karts close in front.

**AI**
- Rivals fetch item boxes, pick a target for a few seconds, lead moving targets, steer round obstacles, back out when stuck and use items when they have a shot. Easy rivals react slowly, wobble and are less keen to chase you; Hard rivals react fast, drift and aim well.

**Coins and saving**
- Battle Mode gives no Practice Coins (Coin items and track coins are switched off in arenas), so the shop economy stays as it was.
- A small practice record is saved on this device only in `pinoKart.practice.battle.v1` (`{ v, played, wins, draws, last, arenas }`). Nothing else is written. "Clear practice data" also clears it.
- The bridge gets one `reportRaceResult` per battle with `practice: true`, `mode: 'battle'` and `coins: 0`. No coins, XP or rewards are ever sent.

**API**
- `PinoKart.version` is `0.10.0-battle`. New: `startBattle(arena, difficulty, { rivals })`, `arenas`, and `state.arena`; `state.gameMode` is `battle` during a battle. Battle Mode now shows as available in `modes`.

**Checked in the Node test (no real GPU)**
- Full battles on all three arenas at Easy, Normal and Hard with 3, 5 and 7 rivals: balloons pop, karts are knocked out, results list every kart, karts stay inside the wall.
- Every attack item pops a balloon in an arena; slow-downs do not; your own knock-out ends the battle; the timer ends it.
- Menu buttons (arena cards, rivals, Start), the battle HUD (timer and balloons shown; laps, place and coins hidden), item boxes give you items.
- Coins, inventory, trophies, Grand Prix and Time Trial saves unchanged; the bridge gets only practice reports.
- Leaving to all modes restores your race track; Quick Race, Time Trial and Free Drive still work after a battle.
- Memory: three rounds of battles in every arena plus races leave no shapes or textures undisposed, and balloons are released.
- About 180 to 190 meshes on screen in an arena with 8 karts, against 160 on a race track, with fewer triangles.
- All phase 9 tests pass. Phase 8 tests pass apart from the known checks for the old version name, old storage keys and Battle Mode being "coming soon".

**Not checked yet (needs a real device)**
- How the arenas look and run in a real browser, the balloon pop effects and sounds, touch controls in battle, and frame rate with 7 rivals on school Chromebooks and tablets.

## Phase 11: English Challenge (Dec 11)

**Files**
- `index.html` is now the English Challenge version (same file as `v11-english/index.html`). The approved Battle Mode version is kept unchanged in `v10-battle/`.
- `work-english/src/` holds the new code: `english-packs.js` (all the questions, one place to edit), `english-game.js` (question card, rewards, speech, menu, results, practice record), `english.css`, `english-panels.html`, `english-ihud.html` and `english-sounds.js`.
- To rebuild: `python3 work-english/assemble11.py v10-battle/index.html out.html`. Always build from the v10 backup.
- Tests in `work-english/tests/` (same Node setup as before): `t-english.mjs` (the whole mode), `t-english2.mjs` (speech, with a fake browser voice), `t-leake.mjs` (memory).

**How to play**
- Mode menu, then English Challenge. Pick a track, Elementary or Junior High, a topic (or Mix of all) and Easy, Normal or Hard, then Start. Your chosen racer and garage kart are used, against seven rivals over 3 laps.
- Every item box you drive into asks a question, and so does a checkpoint halfway round each lap, so every race has at least 3 questions (the autopilot gets about 7 or 8). After a question, boxes wait 2 seconds before asking again.
- The whole race waits while the question card is up, so nobody loses a place by reading.
- Answer with a tap or click, the number keys 1 to 4, or the arrow keys and Enter. Taps and keys in the first third of a second are ignored, so a driving key can't answer by accident.
- Right: a cheer, a turbo (a Super turbo on every third right answer in a row) and, if your item slot is empty, a strong item (never a Gold Coin). Wrong: "Nice try!", the right answer shown and read aloud, then a normal item roulette if your slot is empty. A missed question comes back a few questions later.

**Question types and packs**
- Elementary (3 choices): look at a picture and choose the word; read a word and choose the picture; listen and choose the picture (only when the browser has an English voice); fill the gap; choose the best answer to a question.
- Junior High (4 choices): mostly fill the gap (be verbs, present, past, -ing, will and going to, comparatives, question words, there is and there are, opposites), plus "What are they doing?" pictures.
- 23 original packs and 254 questions: Elementary colors, animals, food, sports, weather, feelings, places in town, school subjects, numbers, jobs, days and months, simple sentences and questions and answers; Junior High as above. Pictures are emoji, number cards or colour swatches, so there are still no files to download.
- To add or change questions, edit `work-english/src/english-packs.js` and rebuild. Each pack has an id, name, level (`es` or `jhs`), an icon and one list: `words` (`[word, picture]`), `fill` (`[sentence with ___, right answer, wrong answers...]`) or `reply` (`[question, best answer, wrong answers...]`).
- A dashboard can add its own pack for one visit with `PinoKart.addQuestionPack(pack)`. It is checked first (id format, no clash with a built-in pack, 3 to 200 entries, one ___ per gap sentence, no repeated answers, length limits) and shown with plain text only.
- Packs are built only the first time the mode opens.

**Speech**
- Uses the browser's own voice (speechSynthesis, US English if there is one, a little slower than normal). Nothing is downloaded or sent anywhere. Word, listening and question-and-answer prompts are read before answering; the answer or full sentence is read after. A 🔊 button replays it, and the results list has one for each missed word.
- Turn it off with "Read questions and answers aloud" in the English menu (saved in practice prefs as `enVoice`) or with the Sound button. Speech stops when you leave a race or close the game.

**Results and saving**
- The results screen shows your place, 0 to 3 stars (3 stars for 90% right with at least 3 questions), "X of Y right", your best streak, up to 8 "Words to practice" with the right answer, and all 8 racers.
- Practice Coins: road coins and Gold Coin items are banked exactly as in a Quick Race. Answers themselves give no coins, so the shop economy stays as it was.
- A practice record is saved on this device only in `pinoKart.practice.english.v1` (`{ v, races, asked, right, packs, best, last }`); the menu shows right/asked for each topic. "Clear practice data" also clears it.
- The bridge gets `reportRaceResult` with `practice: true`, `mode: 'english'`, `asked` and `right`, and a new optional `reportLearning` (practice only: level, topic, asked, right, best streak and each answer as pack, item, right or wrong). A dashboard bridge doesn't need to have `reportLearning`; the demo bridge accepts nothing. No coins, XP or rewards are ever sent, and nothing touches Firebase or student data.

**API**
- `PinoKart.version` is `0.11.0-english`. New: `startEnglish(level, difficulty, { topic, track })`, `englishPacks`, `addQuestionPack(pack)`, `englishResult`, and `state.english`; `state.gameMode` is `english` during an English race. English Challenge now shows as available in `modes`.
- `startRace` now always starts a plain Quick Race (it leaves an arena or English settings behind).

**Checked in the Node test (no real GPU)**
- Every built-in pack passes the same checks as a teacher pack; every one of the 254 questions has its right answer among different choices at both levels.
- Menu: mode card, level, topics, Start, Change track, Escape; HUD score; a box opens a question instead of the roulette; the whole race stays frozen while the card is up; early taps ignored.
- Right answer gives a turbo and a strong item (and keeps an item you already hold); wrong answer shows the answer and gives a normal item; number keys, arrows, Enter and Space work, and driving keys don't reach the game while the card is up.
- A full autopilot race with a checkpoint question on each lap plus box questions, the results screen, the saved record, the bridge reports, and coins banked as in Quick Race.
- Teacher packs: a good pack is added and raced; nine kinds of bad pack are refused with a clear message.
- Speech with a fake browser voice: an English voice is chosen over a Japanese one, prompts and answers are read, listening questions only appear with a voice, the setting is saved, speech stops when leaving.
- Leaving mid-question closes the card cleanly; Quick Race boxes still spin the roulette afterwards; Battle Mode still runs; coins, inventory, kart, trophies, Grand Prix, Time Trial and Battle saves unchanged; memory steady over repeated English races.
- All phase 10 and 9 tests pass apart from the expected check for the old version name. Phase 8 tests (with every shop item owned, as in phase 9) give the same results as on the Battle Mode version: only the known checks for the old version name, old storage keys, starters being free and English Challenge being "coming soon" fail.

**Not checked yet (needs a real device)**
- How the question card, emoji pictures and colour swatches look in a real browser and on tablets, which English voices school Chromebooks and iPads have and how they sound, touch answering on a tablet, and frame rate after a question on a Chromebook.

## Phase 12: Local multiplayer, 2 players on one device (Dec 13)

**Files**
- `index.html` is now the 2 Players version (same file as `v12-multiplayer/index.html`). The approved English Challenge version is kept unchanged in `v11-english/`.
- `work-multiplayer/src/` holds the new code: `mp-game.js` (Player 2, split-screen drawing, keys and game controllers, menu, results, record, the unused online interface), `mp.css`, `mp-hud.html` (each player's bar) and `mp-panels.html` (menu and results).
- To rebuild: `python3 work-multiplayer/assemble12.py v11-english/index.html out.html`. Always build from the v11 backup.
- Tests in `work-multiplayer/tests/`: `t-multi.mjs` (the whole mode) and `t-leakm.mjs` (memory). `env.mjs` here also plays key presses in browser order (capture listeners first) and has fake game controllers; `shim.mjs` logs each picture drawn.

**How to play**
- Mode menu, then 2 Players. Pick the game (Quick Race, Battle or English), a track or arena, 2, 4 or 6 computer racers, the difficulty, the screen split (side by side, or top and bottom), and Player 2's racer (any racer Player 1 owns). Player 1 uses their chosen racer and garage kart; Player 2 gets the same kart parts in their racer's colours.
- Player 1: W A S D, Left Shift or Space to drift, E (or Q) for the item, R back on the road. Player 2: the arrow keys, Right Shift or / to drift, Enter (or .) for the item, Backspace back on the road. Each half shows its keys before the start.
- Game controllers: one controller plays as Player 2; with two, the first is Player 1. A, right trigger or d-pad up for gas; B, left trigger or d-pad down to brake; left stick or d-pad to steer; RB or X to drift; LB or Y for the item; Back to get back on the road. The keys keep working.
- Both players start side by side at the back of the grid. Perfect starts and "too early" work for both.
- Quick Race: the race ends when both players have finished (or 90 seconds after Player 1 finishes). Battle: 3 balloons each; when one player is out their half follows another kart, and the battle ends when both are out, one kart is left, or time is up. English: one question card on the whole screen saying whose question it is; the race waits; each player has their own question list and score, and the turbo and strong item go to the player who answered. Player 1 can answer with W/S and E as well as the number keys; Player 2 with the arrows and Enter.
- Touch screens: the 2 Players menu says that two players need a keyboard or game controllers.

**Split screen and speed**
- One renderer, one scene and the same shared models and textures; each half is drawn with the scissor test, with its own camera (Player 2 has the same chase camera, plus intro, watch and circle views). Name labels are worked out for each camera, Player 2 doesn't see their own label, and a "Player 1" label shows in Player 2's half.
- Split screen draws at resolution 1 at most and far karts switch to simple shapes sooner. Every 2 seconds: under 40 frames a second, shadows go off first, then resolution steps down to 0.65; over 55 it climbs back. Leaving split screen restores the one-player quality settings.
- The one-player screen bar, toasts and touch buttons are hidden in split screen; each half has its own place, lap or balloons, item, coins, speed, turbo glow, paint splat and messages.

**Saving and coins**
- Only Player 1's road coins and Gold Coins go into the Practice Coin wallet (as in one-player races); Battle Mode gives none; Player 2's coins are for fun. English answers in 2-player games are not added to the one-player English record.
- A small record is saved on this device under `pinoKart.practice.multi.v1` (`{ v, played, p1Wins, p2Wins, draws, games, last }`); settings go in practice prefs as `mp`. "Clear practice data" also clears them.
- The bridge gets `reportRaceResult` with `practice: true`, `mode: 'localMultiplayer'`, the game, track or arena, Player 1's place, `players: 2`, the winner, difficulty and Player 1's coins. No student data, XP or rewards; nothing touches Firebase.

**API**
- `PinoKart.version` is `0.12.0-multiplayer`. New: `startMultiplayer({ game, track, arena, level, difficulty, rivals, p2Char, layout })`, `multiplayer` (a snapshot), `multiplayerResult`, `state.multiplayer`, and `online`.
- `online` is an unused interface for a future online mode with no network code: `available: false`, `describe()`, `createRoom`, `joinRoom` and `leaveRoom` answer `{ accepted: false, offline: true }`, `sendInput` answers false, `onState` returns an unsubscribe function. A future version would send snapshots shaped like `state.multiplayer`.

**Checked in the Node test (no real GPU)**
- Menu: mode card, every option, Player 2's racer, settings remembered, controller noticed, Escape.
- Two pictures a frame in the right halves, cameras fitted to each half; separate keys for each player (a key never moves the other player), perfect start for Player 2, items, drift, reset, controllers (one and two), letting go on window blur; each player's bar; adaptive quality steps down and back up.
- A full race to the results: winner, record, only Player 1's coins banked, practice-only report; Play Again, Change settings. Battle with one player out, then both out, no coins. English: each player's own questions from boxes and checkpoints, answers and turbos go to the right player, one-player English record untouched.
- Leaving any way ends the 2-player game; other practice data, inventory and kart unchanged; no errors. Memory steady over repeated 2-player races, English races and battles.
- All phase 11, 10, 9 and 8 tests give the same results as on the English Challenge version, apart from the expected version name and "Multiplayer still coming soon" checks.

**Not checked yet (needs a real device)**
- Frame rate with two views on school Chromebooks and tablets, how the two halves and their bars look on real screens, which keys real keyboards let two people press at once (some cheap keyboards drop keys when many are held), and real game controllers.

## Phase 13: New Horizon questions in English Challenge (Dec 13)

**Files**
- `index.html` is now the New Horizon version (same file as `v13-nh-questions/index.html`). The approved 2 Players version is kept unchanged in `v12-multiplayer/`.
- `work-nh/src/` holds the new code: `nh.js` (reading the NH Interactive word list, making questions, the book and unit menu, the API), `nh-panel.html` (the menu panel) and `nh.css`.
- `work-nh/data/nh-snapshot.json` is the bundled copy of the words (made by `work-nh/make-snapshot.py` from NH Interactive's `portal-data.js`; taken Dec 8, 2026, site commit 1577961; 1,568 words, 54 KB).
- To rebuild: `python3 work-nh/assemble13.py v12-multiplayer/index.html out.html`. Always build from the v12 backup.
- To refresh the bundled copy: get the site's current `portal-data.js` (read only), run `python3 -I work-nh/make-snapshot.py <portal-data.js> work-nh/data/nh-snapshot.json "<date>"`, then rebuild.
- Tests in `work-nh/tests/`: `t-nh.mjs <out.html> <portal-data.js>` (the whole feature, checked against the site's own file) and `t-leakn.mjs` (memory over repeated New Horizon races).

**How to play**
- English Challenge, Level "New Horizon": pick NH1, NH2 or NH3, tick one or more units (All units / Clear; the extra sections such as Gon, the Fox are under "More"), pick the question kind (Mix, 日本語 → English, English → 日本語), then Start. Start is off until at least one unit with 4 or more words is ticked. The choice is remembered on this device (`enNH` in practice prefs).
- 2 Players → English → Level "New Horizon" uses the same book and unit choice.
- Question kinds: Japanese → pick the English word; English → pick the Japanese; listening (hear the word, pick it) when the device can speak. Wrong choices come from the same units (then the rest of the book), never repeat the right English or Japanese, and English → 日本語 choices are of similar length. No picture questions: the site's emojis are part-of-speech icons, not pictures of the word.
- Same word rules as the site's own NH Learn Live (skips ⇐ grammar notes, notes in ［ ］ for English → 日本語, and ~ … placeholders for listening). 1,530 of 1,568 words are used.
- The 23 existing packs stay under Elementary and Junior High.

**Where the words come from (one source: NH Interactive's `portal-data.js`)**
1. If the dashboard already has the data, it can hand it over: `PinoKart.useNewHorizonData(PORTAL_DATA)` (or a global `PORTAL_DATA` on the same page is used).
2. Otherwise the game fetches the site's `portal-data.js` once per visit, only when the New Horizon level is opened (`cache: 'no-cache'`, no cookies, 8 s limit), and reads it as JSON (never runs it).
3. If that fails, the bundled copy is used and the menu says so, with Try again. Races never wait for the network.
- Nothing from the word list is saved in localStorage; only the book/unit choice. The website, its repo, Firebase and student data are not touched.
- `PinoKart.setNewHorizonSource(url)` changes where it fetches from (https or same site only).

**API**
- `PinoKart.version` is `0.13.0-nh-questions`. New: `newHorizon` (where the words came from, when, books and units), `useNewHorizonData(data)`, `setNewHorizonSource(url)`, `startEnglish('nh', difficulty, { book, units, kind })`, and `startMultiplayer({ game: 'english', level: 'nh', ... })`.
- `reportLearning` gets level `nh` and the topic (for example `nh2:u1,u3`), still practice only. No coins or XP for answers.

**Checked in the Node test (no real GPU)**
- The game's word list equals the site file exactly; menu, multi-select, extras, kinds, remembered choice; fetch once and fallback with Try again; 3,060 questions checked for fair choices; a full NH2 race, results, record by unit, missed words with Japanese; 2 Players NH3; memory steady; no NH Interactive keys written.
- All phase 12, 11, 10, 9 and 8 tests give the same results as on the 2 Players version, apart from the expected version name (and old checks that already failed there).

**Not checked yet (needs a real device)**
- How the Japanese text looks on the card on school devices, which voices school devices have for listening, tablets, and a live fetch from the real site when launched from the dashboard (the private demo page blocks other sites, so it always uses the bundled copy).
