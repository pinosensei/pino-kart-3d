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

## Phase 14: Class Game test (monster chase and race, Dec 13)

**Files**
- `index.html` is now the Class Game test (same file as `v14-class-test/index.html`). The New Horizon version is kept unchanged in `v13-nh-questions/`.
- `work-class/src/` holds the new code: `class.js` (host, students, rounds, monster, network layer), `class-panels.html`, `class.css` and `class-sounds.js`.
- To rebuild: `python3 work-class/assemble14.py v13-nh-questions/index.html out.html`. Always build from the v13 backup.
- Tests in `work-class/tests/`: `t-class.mjs` (the whole flow; uses the updated `env.mjs` in that folder, whose stub DOM can find children by id and class).
- The live repo `pinosensei/pino-kart-3d` has one change that is not in this file: commit b1e907a (`?mode=2p` opens the 2 Players menu). Merge it in when going live.

**How it plays**
- Mode card "Class Game", then Host or Join.
- Host (teacher's screen): gets a 4-digit room code. Lobby shows who joined and who is ready, and settings: questions (Elementary, Junior High, New Horizon with book), rounds (1 to 3), safety bar (short, normal, long), laps (1 or 2) and the track. Settings are remembered on this device (`classCfg` in practice prefs). "+5 test students" adds simulated students, "Show test phone" opens a student screen on the right, "Open a student tab" opens another tab of the page.
- Students: type a name and the room code, then pick a racer and kart in the lobby (the 3D racer picker and garage in a tab; simple pickers on the test phone). Picks are only for this game and are not saved; the shop is closed during the class game.
- A round: monster wakes (3 s), chase (all karts run, a purple three-eyed monster follows; students answer on their own screens; right answers fill the class safety bar; the monster gets closer over time and with wrong answers; if it catches the class, the 3 karts at the back spin and the bar loses 15%; after 150 s the monster gets tired and everyone is safe), safe (3.5 s), race grid (the students who answered most in the chase start at the front), race (karts drive themselves; a right answer gives a turbo, a wrong one a short slow-down), results (points 10, 8, 6, 5, 4, 3, 2, then 1), next round, then final standings. The teacher can skip any step or end the game.
- Safety bar needs max(3, students × 3 / 5 / 8) right answers. Up to 40 students. A student who joins during a round waits for the next one.

**Network layer (`CLASS_NET`)**
- One interface `{ kind, id, send(to, msg), pump(), close() }` with three kinds: `page` (same page: test students and the test phone), `tabs` (BroadcastChannel between tabs of the same browser) and `firebase` (a frozen stub, `ready: false`, not connected). A real online version only needs a new kind with the same interface; the game code doesn't change.
- Messages: students send join, loadout, ready, ans { ok }, ping, bye. The host sends welcome, phase, bar, you (place, points, rank), nope (full or wrong room), closed and beat. The host checks every message (names cleaned and cut to 16 letters, unknown racers and kart parts replaced, one answer per 0.7 s per student, no answers outside the chase and race, 40 students at most).
- Questions are made on each student's own screen with the English Challenge question maker (and New Horizon words), so the teacher's screen sends only the settings. The student's own English Challenge choices are put back afterwards.
- Nothing touches Firebase, NH Interactive, student data or the live site. No coins, XP or records are given for the class game.

**API**
- `PinoKart.version` is `0.14.0-class-test`. New: `classGame` (role, room, phase, round, students, bar), and the URL `?class=host` or `?class=join&room=1234`.

**Checked in the Node test (no real GPU)**
- Mode card, pick screen, Escape; host lobby, test students, karts built one per frame; a tab student over BroadcastChannel (join, welcome, bad and repeated messages, loadout); the test phone (join, racer, ready, settings); New Horizon questions; a full 2-round game with catch, safe, grid order, race turbo, points, results on the phone and in a tab, final standings, back to the lobby; skips and End game; a late joiner; 40 students and a 41st told it's full; leaving gives back all kart and monster memory (692 of 692 items) and the scene returns to how it was; a student tab with the garage (kart changed for the game only, nothing saved), bad question settings ignored, teacher closing, lost connection after 9 s, own racer and kart restored; switching mode and `exit()` end the game; no errors.
- Draw calls in the chase: about 25 with 7 karts, about 170 on average (583 at most) with 40 karts.
- All phase 12, 11, 10 and 9 tests give the same results as on the New Horizon version, apart from the expected version name (and old checks that already failed there). `t-nh.mjs` needs the site's `portal-data.js`, which wasn't on hand, so it wasn't rerun; the class test makes New Horizon questions from the bundled copy.

**Not checked yet**
- Real devices: frame rate with 30 to 40 karts on the teacher's computer (an option to show fewer details for far karts may be needed), how it looks on a projector and on phones, and opening a second tab from the private demo page.
- Real play across devices needs a server (Firebase or NH Learn Live) behind `CLASS_NET`; until then students can only join from the same browser.
- Students don't steer in the race: the race is decided by speed, luck and turbos from right answers. The host trusts each student's own "right or wrong", which is fine for a test but a live version should check answers on the server.

## Phase 15: Class Game test, second version (Dec 13)

Moe tried phase 14 and asked for: questions only during the monster chase; a kart the monster reaches is crushed and that student answers the round's questions again from the beginning; exciting, scary chase music; after the bar is full, a normal race with item boxes, power-ups and boosts, where mistakes in the chase don't matter.

**Files**
- `index.html` is now this version (same file as `v15-class-race/index.html`). Phase 14 is kept in `v14-class-test/` and the New Horizon version in `v13-nh-questions/`.
- Code is still in `work-class/src/`. `src-v14/` is a copy of the phase 14 sources (rebuild phase 14 with `assemble14.py` pointed at it).
- To rebuild: `python3 work-class/assemble15.py v13-nh-questions/index.html out.html`. Always build from the v13 backup.
- Tests: `work-class/tests/t-class15.mjs`. `shim.mjs` there now updates world matrices and LOD levels before counting draw calls, as the real renderer does, so its numbers are higher (and closer to the truth) than the phase 14 figures.

**What changed**
- Chase: each kart has its own gap to the monster (starts at about 14 m). The gap shrinks every second (0.55 m/s, a little faster as the chase goes on). A right answer adds 5 m (up to 28 m) and one point to the class bar; a wrong answer takes 2.5 m. At 0 m the kart is crushed (flattened under the monster for 3 s, roar, crunch sound): that student's right answers this round leave the bar, their device shows "Crushed!", and they start the round's questions again from question 1 (the very same questions, kept in order on their device). Then the kart pops back 12 m ahead. No answers count while crushed. The monster meter on the big screen and a "Monster" bar on each device show how close it is. After 150 s the monster still gets tired.
- Questions are only asked in the chase. The host ignores answers at any other time, and test students answer only in the chase (some are slower or miss more, so the monster catches them now and then).
- Music: an original looping chase theme made in Web Audio (D minor bass line, drums, stabs). It plays on the teacher's screen in the get-ready and chase steps and gets faster and busier as the monster gets close to any kart; it stops when the class is safe. New sound `crush`.
- Race: the real kart engine (`stepKart`, `aiControl`, `checkLaps`, items, bumps, item boxes, power-ups, drifting, boosts, the minimap). The students' karts become the game's racers for the race (the `racers` list is put back to just the player afterwards, and on End game, back to lobby and leaving). Each kart drives itself with an AI personality; a student steers it from their device: holding ◀ or ▶ or Drift takes the wheel, letting go hands it back. The device has a Use item button. A student tab also takes the arrow keys or A and D, Shift or Space, and E. Test students drive and use items like the game's AI racers. Finishing order gives the points as before. Grid order is still "most helpful in the chase at the front".
- Student device in the race: a controller with place and lap, the held item (picture and name), a small map of the track with every kart and its own dot, and the buttons.
- Network: new messages from students: `in { s, d }` (steering, at most about 25 a second), `use`. From the host: `me { g, c }` (gap to the monster, crushed), `caught`, `trk` (track outline and colours), `map` (positions, 5 a second), `rs` (place, lap, item, 6 a second). Queues keep only the latest `map`, `rs`, `me`, `bar` and `beat`, so a tab that isn't reading (in the background) never loses results or phase messages.
- `PinoKart.version` is `0.15.0-class-race`. `classGame` also reports `racing` and `crushed`.

**Checked in the Node test (no real GPU)**
- `t-class15.mjs` passes: everything phase 14 checked that still applies, plus the monster behind every kart; music on in the chase and off when safe; right and wrong answers move the kart's gap; being crushed (bar loses that student's answers, the kart flattened, "Crushed!" on the phone, no answers while crushed, back ahead after 3 s, the same first question again, question number shown); the student tab gets the crushed screen and restarts too; the race uses the engine with every student's kart, boxes out, no leftover items; the phone controller with map and place; the kart drives itself; ◀ steers, Drift drifts, letting go gives the wheel back; Nitro shows on the phone and Use item fires it; karts pick up and use items (well over 100 times in one race); no questions in the race; racers list back to normal after the race and on End game; a student tab steering with arrow keys and using an item with E; bad map and colour data ignored; 40 students in the chase and in a race; memory given back on leaving; no errors.
- Draw calls (with the corrected count): chase about 140 with 7 karts and about 490 with 40 karts; race about 115 on average (230 at most) with 40 karts, because the camera follows the leader.
- Earlier tests (`t-battle`, `t-shop`, `t-multi`, `t-english`, `t-boot`) give the same results as on phase 14: only the expected version name (and the old "Multiplayer still coming soon" check) differ.
- The chase music was run against a fake Web Audio context: it schedules only a quarter second ahead, so calling it every frame doesn't pile up sounds.

**Not checked yet**
- Real devices: frame rate in the chase with 30 to 40 karts on a school laptop (about 490 draw calls; showing fewer details for karts far from the camera is the first fix if it's slow), how the music sounds on classroom speakers, phone buttons held with a thumb.
- Students steer by sending button presses to the teacher's screen, so on a real network there will be a small delay; the autopilot keeps every kart on the road meanwhile. Real play across devices still needs a server behind `CLASS_NET`.

## Phase 16: whole-class catch and the grade-and-unit picker (Dec 13)

Moe tried phase 15 and asked for three changes: when the monster catches, the whole class starts running again together (Moe picked "the whole class restarts"); the teacher picks the grade and one or more units from NH Interactive in the Class Game lobby, and the chase asks only those questions; and every mode that asks questions asks for the grade and units before play. Normal races and Battle still have no questions (Moe hasn't asked for them).

**Files**
- `index.html` is now this version (same file as `v16-class-catch/index.html`). Phase 15 is kept in `v15-class-race/`, phase 14 in `v14-class-test/`, the New Horizon version in `v13-nh-questions/`.
- Code is in `work-class/src/`. `src-v15/` is a copy of the phase 15 sources; `assemble15.py` now reads `src-v15/` and rebuilds `v15-class-race/index.html` byte for byte.
- To rebuild: `python3 work-class/assemble16.py v13-nh-questions/index.html out.html`. Always build from the v13 backup.
- Tests: `work-class/tests/t-class16.mjs` (class game), `t-nh16.mjs` (English Challenge and 2 Players with the shared picker; needs the site's `portal-data.js`, or one made from the bundled copy), `sim2.mjs` (balance run with test students only). `env.mjs` now tracks `parentNode`, `firstChild`, `lastChild` and `insertBefore`.

**Whole-class catch**
- The monster chases the class as one pack. One shared gap (`CL_GAP`: start 16 m, right answer +9 m, wrong answer -4 m, both divided by the number of students, at most 30 m). Each kart sits a little ahead or behind in the pack from its own answers (`lead`), but only the shared gap decides a catch.
- The gap shrinks every second (0.9 m/s, a little faster as the chase goes on). The monster gets 15% slower after each catch in a round, up to 45%, and gives up after 240 s.
- At 0 m the monster catches everyone: every kart is flattened for 3 s, roar and crunch, the bar goes back to 0, and every device shows "Caught!" and starts the round's questions again from question 1. No answers count during those 3 s; after that, everyone pops back 16 m ahead and answers count straight away. Nobody is ever locked out.
- Bug fixed: in phase 15 the test students never answered (the send was inside a comment). They now answer every 3.5 to 9 s, right 40% to 90% of the time.
- `classGame` reports `caught` and `catches`.

**Grade and units (lobby and every question mode)**
- Class Game lobby, Questions: NH Interactive (first and default), Elementary, Junior High. With NH Interactive: a Grade row (Grade 7 = NH1, Grade 8 = NH2, Grade 9 = NH3), unit chips (pick one or more; the last one can't be turned off; All units / Reset), Question type (Mix, Japanese to English, English to Japanese), and a line saying which unit set, how many words, and where the questions came from. The class pick is saved on its own (`classCfg`), so it doesn't change English Challenge's pick.
- Where the questions come from: the game reads `portal-data.js` from the NH Interactive site (read only, nothing is sent). If the site can't be reached it uses the bundled copy saved Dec 8, 2026 and says so, with a Try again button. The private demo page blocks other sites, so the demo always uses the saved copy. On the real site or the dashboard it reads NH Interactive live.
- English Challenge and 2 Players English use the same picker (one piece of code, `nhPicker`): it opens first on NH Interactive, Grade 7 to 9 by unit, then Elementary and Junior High. In 2 Players the picker moves into the 2 Players menu and spans the full width.
- `PinoKart.version` is `0.16.0-class-catch`.

**Checked in the Node test (no real GPU)**
- `t-class16.mjs` passes: lobby reads NH Interactive once; network down shows the saved copy with the note; Grade 8, Units 2 to 4, Japanese to English: 40 questions, all from those units and that type; the class pick is remembered and English Challenge's pick is untouched; Try again reads the site and a new unit shows; catch flattens every kart, bar 0, "Caught!" on the phone, no answers for 3 s, monster stops, everyone back ahead, phone restarts from question 1; test students answer; class gets safe; race and everything else as in phase 15; no errors.
- `sim2.mjs` (test students only): with 5, 20 and 35 students and short, normal and long bars, the class always got safe, with 0 or 1 catch and chases of about 20 to 90 s.
- `t-nh16.mjs` passes (the check "race finished with at least 5 questions" sometimes stops at 4 because the race ends early; that is the test's timing, not the picker).
- Earlier tests (`t-battle`, `t-shop`, `t-multi`, `t-english`, `t-boot`) give the same results as before apart from the expected version name and the old "Multiplayer still coming soon" check.
- Draw calls: chase about 140 with 7 karts, about 360 on average (490 at most) with 40 karts.

**Not checked yet**
- Real devices: frame rate with 30 to 40 karts on a school laptop, the picker on a phone screen, music on classroom speakers.
- Reading NH Interactive live from the real site (the demo page can't). Real play across devices still needs a server behind `CLASS_NET`.

## Phase 17: English Battle, Phase 1 (solo against computer karts, Dec 13)

Moe approved the English Battle plan (Claude Doc "Pino Kart English Battle plan") and said "Start Phase 1". This is Solo English Battle only. Team (Phase 2), Class (Phase 3, needs a server) and Boss are not built.

**Files**
- `index.html` is now this version (same file as `v17-english-battle/index.html`). Phase 16 is kept in `v16-class-catch/`.
- Code is in `work-ebattle/src/` (`ebattle.js`, `ebattle.css`, `ebattle-panels.html`). To rebuild: `python3 work-ebattle/assemble17.py v16-class-catch/index.html out.html`. Always build from the v16 backup.
- Tests: `work-ebattle/tests/t-ebattle.mjs` (with `build.mjs`, `env.mjs`, `shim.mjs`). Run `node build.mjs out.html game.mjs && node t-ebattle.mjs out.html` in a folder with three@0.170.0.

**What it is**
- Mode list: the old Battle card is now "Classic Battle" (balloons, item boxes, no questions; unchanged). New card "English Battle".
- English Battle menu: arena (Sunny Plaza, Neon Dome, Snowball Fort), the shared question picker (NH Interactive grade and units, Elementary, Junior High; it moves into this menu and back), rivals 3/5/7, difficulty, battle time 3/5/7 minutes, answer time 10 s/20 s/no limit, rules, device record.
- No item boxes. Crystals: 8 blue (back after 6 s; English and Japanese word questions), 3 purple (back after 12 s; Japanese to English with close choices, or fill-in and reply sentences), 1 golden (first at 40 s, then 45 s after it is taken; spell the word with letter tiles, two extra letters). You need an empty item slot to take a crystal.
- Answering: the kart stops in a bubble, is safe and is ignored by computer karts; the battle goes on. No repeats until the deck runs out; a missed question comes back 4 to 6 questions later; a wrong answer means a 3 s wait. Right answer: +10, then pick 1 of 3 items for that tier (Repair offered only when hurt), then 1 s of protection.
- Items: blue Bouncy Ball, Shield (up to 20 s, blocks one attack, +5), Repair (+1 heart), Bomb, Magnet (6 s, pulls blue and purple crystals within 18 m); purple Rocket, Freeze (kart in front stops 1.5 s), Ghost (4 s, steals nothing); golden Lightning (3 nearest within 25 m, slowed 2.5 s, no heart lost), Super Star (5 s, no damage, takes one heart from each kart it bumps). New items exist only in English Battle (not in ITEM_LIST).
- Hearts: 3 (shown where balloons were). Hit +5, knock-out +15; respawn after 5 s with 3 hearts and 3 s protection that ends when you use an item. No points are ever taken away. Computer karts answer right 60% / 75% / 90% (easy / normal / hard).
- Results: place, points, right, wrong, accuracy, attacks, knock-outs, blocks; awards English Master, Best Driver, Best Defender, Battle MVP; list of every kart; missed words with a speaker button. Record saved on this device only (`ebattle.v1`). Host gets `reportRaceResult` and `reportLearning` with `mode: 'englishBattle'`, `practice: true`, `coins: 0`. No coins, no Firebase, no student data.
- API: `PinoKart.startEnglishBattle(arena, difficulty, { rivals, minutes, answerTime, level, topic, book, units, kind })`; `PinoKart.state.gameMode` is `'ebattle'`. `PinoKart.version` is `0.17.0-english-battle`.

**Checked in the Node test (no real GPU)**
- `t-ebattle.mjs` passes 16 runs in a row: menu and picker, crystals, bubble safety, right/wrong/time-out, no repeats, missed words return, all three tiers incl. spelling, hearts, points, knock-out and respawn, every new item, a full 3-minute autoplay battle with results and awards, NH2 units, Classic Battle unchanged afterwards, all saves (coins, characters, garage, inventory, English, Classic Battle, trophies, GP, TT, 2 Players) unchanged, no errors.
- Earlier tests (`t-battle*`, `t-english*`, `t-multi`, `t-class16`, `t-nh16`) give the same results as on phase 16 apart from the version name.
- Draw calls in Neon Dome with 6 karts: Classic about 70 on average (130 at most), English about 65 (135 at most).

**Not checked yet**
- Real devices: the question card and letter tiles on a phone, frame rate on a school laptop, touch controls while answering.

## Phase 18: Team English Battle (English Battle, Phase 2) and English Battle for 2 players (Dec 14)

Moe tried Solo English Battle and said "Start Team Battle". This builds Phase 2 of the Claude Doc "Pino Kart English Battle plan" with the plan's defaults. Class English Battle (Phase 3, needs a server) is not built.

**Files**
- `index.html` is now this version (same file as `v18-team-battle/index.html`). Phase 17 is kept in `v17-english-battle/`.
- Code is in `work-ebteam/src/` (`ebattle.js`, `ebattle.css`, `ebattle-panels.html`: the phase 17 files grown for teams and 2 players). To rebuild: `python3 work-ebteam/assemble18.py v17-english-battle/index.html out.html`. It swaps the phase 17 English Battle files (read from `work-ebattle/src/`) for these and adds small hooks. Always build from the v17 backup.
- Tests: `work-ebteam/tests/t-ebteam.mjs` (new) and `t-ebattle.mjs` (phase 17's test with the version updated and the golden crystal touched before its card is read). Run `node build.mjs out.html game.mjs && node t-ebteam.mjs out.html` in a folder with three@0.170.0.

**What it is**
- English Battle menu: Battle type Solo / Team (Red against Blue); Players 1 / 2 (split screen). With 2 players: Player 2 on the same team or the other team (Team only) and the screen side by side or top and bottom. The karts row reads 2 v 2 / 3 v 3 / 4 v 4 in Team (4, 6 or 8 karts) and 4 / 6 / 8 karts for 2-player Solo (Player 2 takes one computer kart's place).
- Team: karts split evenly; you are on Red. Each team starts on its own side; team-coloured ring under every kart, hearts above the kart in team colour, team rings on the minimap. No hits on your own team (hitRacer passes), and rockets, Paint Splash and the computer karts leave teammates alone. Repair heals you, or the nearest hurt teammate within 40 m when you are full (the reward card offers Repair when a teammate is hurt). Shield also shields one teammate within 15 m. Helping a teammate gives +5 (EB_PTS.help; easy to set to 0 if Moe says no, the plan asked for a yes). Team score = sum of the team's points; team bar at the top shows both scores; the team with more points wins. Award Most Helpful (Team only). Respawn after 5 s with 3 s protection, as in Solo; nobody is out for good.
- 2 players: uses the 2 Players split screen (MP.on with EB.mp). Each player has their own question card (#ebAsk / #ebAsk2, on their half of the screen) and their own question list (EB.run / EB.run2) and missed words. Player 1 on a card: 1 to 4 or W/S to move and E/Q/Space to choose, letters to spell, Backspace to undo. Player 2: arrows to move, Enter (or Right Shift, full stop, slash) to choose, numpad 1 to 4. Controllers: d-pad or stick to move, A to choose, B to undo a letter (one controller is Player 2; with two, the first is Player 1). The kart of a player who is answering waits; the other player keeps driving. 2-player HUD line shows hearts, points and the clock (team name in Team).
- Results: Team shows Red and Blue scores and who was on each team; 2 players show both players' stats and both players' words to practise. Solo for one player is exactly as in phase 17 and still saves to `ebattle.v1`. Team and 2-player games save to `ebteam.v1` (added to the practice keys). Host gets `reportRaceResult` with mode `teamEnglishBattle` (Team) or `englishBattle`, `players`, `team`, `coins: 0`, and `reportLearning` per player.
- API: `PinoKart.startEnglishBattle(arena, difficulty, { ..., team, players, p2Team: 'same'|'other', layout: 'side'|'stack' })`. `PinoKart.version` is `0.18.0-team-battle`.

**Checked in the Node test (no real GPU)**
- `t-ebteam.mjs` passes 3 runs in a row (82 checks): menu rows, 2 v 2 teams, rings and team bar, no friendly fire, rocket targets, Repair and Shield on a teammate (+5), team sums, knock-out and respawn, a whole team battle on autoplay with results and records, 2-player Solo (own cards, own lists, kart waits, keys and a controller on Player 2's card, both cards at once, Player 2 knock-out, HUD), 2-player Team on opposite teams (3 v 3, top and bottom), API, 2 Players Classic Battle and Classic Battle unchanged, all other saves unchanged, no errors.
- `t-ebattle.mjs` (Solo) passes apart from the version name. Older tests (`t-battle*`, `t-english*`, `t-class16`, `t-nh16`) give the same results as on phase 17 apart from the version name (a few random one-off fails that also happen on phase 17 pass on rerun). `t-multi.mjs` stops early on both phase 17 and 18 (old test setup), so 2 Players was checked in `t-ebteam.mjs` instead.

**Not checked yet**
- Real devices: two people on one keyboard, real controllers, card sizes on a small laptop screen in split view, frame rate with 8 karts and split screen.

## Free shop: every item free for now (Dec 14)

**What changed**
- Moe asked for all prices to be removed for now. Every racer, kart body, wheel, spoiler, paint, decal, exhaust and underglow is owned by everyone and can be equipped in the garage, the racer screen and the shop. No prices, locks or "Unlock in the Shop" labels show, and nothing can be bought, so no Practice Coins are spent.
- One switch does it: `allFree: true` in `SHOP_CONFIG`. While it is on, `shopPrice()` gives every item a price of 0, so the shop's existing "free starter" rule makes everything owned. The price table `SHOP_PRICES` is unchanged.
- Practice Coins are still earned and saved as before. Items bought earlier stay in the inventory. Firebase, student data and the Class Battle page (`class/`) were not touched; the Class Battle page keeps its own copy of the game with prices.
- `PinoKart.version` is `0.18.1-all-free`.

**To bring the prices back**
- Set `allFree: false` in `SHOP_CONFIG` in `index.html`, or revert this commit. Players keep whatever they equipped only if they own it; items they never bought go back to the free starter set when the shop checks what is equipped.
- The file as it was before this change is kept in the prototype folder as `v20-shop-free/index-before-free.html`.

## Main page gets the online class room (Dec 15)

**What changed**
- Moe asked for the online Class English Battle on the main page too, so students can join from pinosensei.github.io/pino-kart-3d/ and from NH Interactive's Pino Kart button (which opens this page).
- `index.html` is now the class battle build (v19, with the join fix) plus the main page's own changes: the free shop (`allFree: true`) and NH Interactive's `?mode=2p` launch link. `PinoKart.version` is `0.19.1-main-online`. Every other mode, the garage, coins and saved karts are unchanged.
- The online settings are read from `online-config.json` beside the page, and if that is missing, from `class/online-config.json`. So the main page shares the class copy's settings file; no second copy of the key was added.
- The host screen no longer says "not the main Pino Kart page".
- Tested on a Firebase test server: a host on the main page saw students who joined from the main page (fast and slow loading, joining at once or after typing) and from the class page. Class, English Battle and Team Battle tests pass.

**To undo**
- Revert this commit. The main page as it was is also kept in the prototype folder as `v21-main-online/index-before-online.html`. The class page (`class/`) is unchanged.

## Fix: students dropped out of the online room after a few seconds (Dec 15)

**What was wrong**
- The teacher's screen says "still here" to every student every 2 seconds by writing the same small message to the room. Firebase sends no update when a value is written again unchanged, so students heard it only once. After 9 seconds without news, each student's device decided the teacher was gone, said "Lost the teacher's game" and left, so the name vanished from the teacher's lobby.

**What changed**
- Each of the teacher's latest-only messages (the heartbeat, map, bars) now carries a counter `n`, so every one is new and reaches the students. One line in `net-firebase.js` (host `send`). Both the main page and `class/` have the fix.
- Tested on a Firebase test server: two students (one on the main page, one on the class page) stayed in the lobby for 82 seconds with no drop. Class, English Battle and Team Battle tests pass.

**To undo**
- Revert this commit. The pages before the fix are kept in the prototype folder as `v21-main-online/index-before-beatfix.html` and `v19-class-battle/index-before-beatfix.html`.

## Race start: 10-second countdown, tips with a close button, more patience (Dec 15)

**What Moe saw**
- After the monster chase, the tablet showed the race controller (map, item box, ◀ Drift ▶ buttons and a line of driving tips) with no way to close it, and about 10 seconds later the student was put out of the game.

**What changed**
- The countdown before each race is now 10 seconds (`CL_GRID`), shown on the big screen and on every student's device ("Race starts in 10…"). The teacher's screen sends the count with its heartbeat, so the tablet counts along.
- During the countdown the tablet says "Look at the big screen! The race is there, and this is your steering wheel."
- The driving tips have a ✕ close button. Once closed they stay closed for the rest of that game.
- A student's device now waits 20 seconds without news from the teacher before it gives up (was 9), so a slow school Wi-Fi moment doesn't put students out.
- The put-out after about 10 seconds matches the heartbeat bug fixed earlier today (commit 30bab31); a device that still had the older page would do exactly this. On a Firebase test server, a student with the new page stayed in from the lobby through the chase, the 10-second countdown, the race and the results.

**To undo**
- Revert this commit. The pages before this change are kept in the prototype folder as `v21-main-online/index-before-racestart.html` and `v19-class-battle/index-before-racestart.html`.

## Menus and Kart Garage: one screen at a time, more room (Dec 15)

**What Moe saw**
- Opening Inventory (or Shop, or the Kart Garage) from Choose a mode left the mode menu showing on the left with no way to close it. The garage's 3D area is see-through, so the menu behind it showed through.
- In the Shop and Inventory the item cards were squashed into thin strips, and the item details ran under the Equipped and Back buttons.
- In the Kart Garage the Stats box and the big buttons left little room to see the part names, with empty space at the bottom.

**What changed (only the page's look; no game code changed)**
- While the racer screen, garage, shop or inventory is open, every menu panel behind it is hidden. Back brings the mode menu back with a short fade. The side panel slides in when it opens (slides up on phones and tablets in portrait). Turned off for people who ask their device for less motion.
- The part and item grids now fill all the free space in the side panel and scroll inside it, and cards keep their full size. Nothing else in the panel can shrink, so nothing overlaps.
- Kart Garage: smaller title, tabs and Stats box (thinner bars, smaller text). Back, Reset, Shop and Confirm sit in one row of smaller buttons. On phones the stage above is a little shorter and the line under the title is hidden.
- Shop and Inventory: Back and the Buy or Equip button share one row; tabs, categories and filters are a little smaller.
- The free shop (`allFree`), the online Class room, every mode and all saved data are unchanged. The class copy (`class/`) was not touched.

**Not checked**
- No browser could be started here, so the layout was checked only by reading the CSS. The game's script is byte-for-byte the same as before.

**To undo**
- Revert this commit. The page before this change is kept in the prototype folder as `v22-menu-polish/index-before-menupolish.html`.

## Students drive their own kart on their tablet (Dec 15)

After the monster chase in the online class room, each student's tablet now shows the race in 3D from behind their own kart. The kart speeds up by itself, and the student steers with the left and right buttons, drifts, and uses items with the Use button (keys A/D or arrows, Space to drift, E to use also work).

- Each tablet sends its kart's place on the track about 5 times a second (`pos`, kept as the newest message only). The teacher's screen moves that student's kart there and sets the places from it. If a tablet goes quiet for 1.5 seconds, the computer drives that kart until the tablet comes back.
- The teacher's screen sends everyone a short list of all karts (`gp`, newest only), so each tablet shows its 7 nearest classmates on the track. Tablets build classmates' karts slowly (one every quarter second) and keep at most 10, so old tablets stay smooth.
- Items work on your own kart (boosts, shields). Items you throw don't hit classmates yet.
- Tablets switch graphics to the fast setting during the race and back afterwards.
- The teacher's screen still chooses the track and laps. The phone-sized test mode and tablets that still have the old page open keep the old controller.
- New code lives in `src/tdrive.js` of the prototype's work folder; the hooks are in `patch19.py` and `assemble19.py`. No Firebase rules change was needed.
- Tested on the Firebase test server with two student tablets and five computer racers: both tablets drove, the teacher's screen followed them, and both stayed joined to the results. Not tested on real school tablets or with 40 tablets on school Wi-Fi.
- Undo: revert this commit. Backups: `v19-class-battle/index-before-tablet.html`, `v21-main-online/index-before-tablet.html`, and the whole phase in `v22-tablet-race/`.

## Teacher watches one kart during a class race (Dec 15)

Moe asked to click a student's name on the teacher's screen during a race and watch that student's kart from above, like a spectator.

- During the race countdown and the race, the list on the left shows every racer (it scrolls when the class is big) and says "Race · tap a name to watch". Click or tap a name (or Tab to it and press Enter) to watch that kart.
- A bar at the bottom says "Watching NAME" with the place and lap. Views: Above (high behind the kart, the default), Top (straight down from high up) and Close (just behind, like the student's own view). ◀ and ▶ move to the kart ahead or behind. "Whole race" goes back to the usual camera that follows the leader. Clicking the same name again also goes back.
- Keys on the teacher's computer while watching: Esc back to the whole race, arrow keys switch kart, V changes the view.
- It ends by itself when the race ends, when the teacher ends the game, or when the watched student leaves.
- Only the teacher's screen changes. Nothing new is sent to students; the chase, the class battle and every other mode are unchanged. The list rows are now updated in place (not rebuilt four times a second) so clicks land and a long list keeps its scroll.
- Built by `patch23-spectate.py` (prototype work folder `work-cbattle/`), run on the built pages after the usual build. `PinoKart.version` is `0.19.2-main-spectate` (main page) and `0.19.2-class-spectate` (class page).
- Tested: an in-page test (`t-spec23.mjs`, 38 checks, both pages, including 40 racers) and on a Firebase test server with the teacher's screen and two student tablets (one on each page): both tablets drove their own karts, the teacher watched each one in Above and Top views, and both stayed in the room to the results. Earlier class tests give the same results as before apart from the version name.
- Not tested: a real browser and real screens (no browser with 3D here), so how each view looks on the big screen is still to be seen.
- Undo: revert this commit. Backups: `v23-spectate/` in the prototype folder (the new pages and the pages from before).

## English questions in solo races, hit questions, grade and unit picker, Dash (Dec 15)

Teachers saw students racing a lot, so Moe asked for English questions in solo races, a question after a hit, a grade and unit choice before every solo race, and a Dash power-up.

- Before every Quick Race, Grand Prix cup, Time Trial and their "again" buttons, a picker opens to choose the grade and units (NH Interactive, same choice as English Challenge; Elementary and Junior High are also offered). It remembers the last choice. Back cancels.
- Each solo race asks 5 questions: a 3-2-1 "English question in" warning starts at 20 s, the first question comes at about 23 s, the rest at 32/52/72/88% of the race (at least 12 s apart); any left are asked just after the finish. The race waits while the card is up. Right answer: turbo (none in Time Trial or after the finish). The results show "English: X of 5 right"; reported once as practice (`reportLearning`, mode `raceQuestions`). `PinoKart.setRaceQuestions(false)` turns it off.
- A hit from another kart's Homing Rocket, Leader Missile, Bouncing Ball, Fireball, Time Bomb or Rocket Mode asks 1 question; a wrong answer asks 1 more. Oil, paint, thunder and rainbow don't ask. 6 s before another hit can ask.
- Class Game race: a tablet student's attack items are now also fired from their kart on the teacher's screen, so they can hit classmates. A hit on a tablet-driven kart is sent to that tablet (`{t:'hit'}` message, no rules change), which spins the kart and asks a question from the class's question settings; the kart waits, wrong asks 1 more, right gives a turbo. Phones and test students get no hit questions.
- New item Dash (15 items now): E or the item button gives 4 s of full speed. In races and Classic Battle; computer racers use it.
- Built by `patch24-race-questions.py` (main) and `patch-cls.py` (class page) in the prototype folder `v24-race-questions/`. `PinoKart.version` is `0.20.0-race-questions` / `0.20.0-class-race-questions`.
- Tested in-page (`t-rq24.mjs`, `t-rq24-class.mjs` host and tablet, `t-dash24.mjs`, both pages); older tests give the same results apart from the version name. Not tested on real tablets, in a live Firebase room, or with sound.
- Undo: revert this commit. Backups: `v24-race-questions/` (pages before and after).

## 10 questions before every solo race, then one every 20 seconds (Dec 15)

Moe asked: "before the race starts answer 10 questions then race. during every after 20 seconds question pops up and when hit by enemy question again".

- Quick Race, every Grand Prix race and Time Trial: 10 English questions while the countdown waits (`RQ_PRE`), then the race starts. A Time Trial restart doesn't ask the 10 again.
- In the race: the "English question is coming" countdown starts at 17 s and the question pops at 20 s of race time, then again every 20 s after each question (`RQ_EVERY`). No cap of 5 any more, and no extra question at the finish line.
- Hit by a rocket or an enemy shot: one question, one more if wrong (unchanged). The next 20 s question waits at least 6 s after a hit question.
- HUD pill shows right answers in the race; results show "A of 10 before the race · B of C in the race".
- API: `PinoKart.raceQuestions` → `{ on, beforeRace: 10, everySeconds: 20, firstAfter: 20, level }`.
- Versions: main 0.20.2-race-every-20s, class page 0.20.2-class-race-every-20s. Backups: pino-kart-prototype/v24-race-questions/every20/.

## Big class races and filled jump gaps (Dec 16)

Moe: in a class race with about 22 students, some karts stayed at the start on the host screen while the students drove on their tablets; on the jump maps, "fill the blank space after the humps".

- Cause: the game clock stops at 1/20 s per frame, so a tablet under 20 fps ran its own race in slow motion and its kart crawled on the big screen. Now `clTabDrive` runs in real time (`frameRaw`, up to 5 steps a frame).
- The big screen times tablet updates by the real clock (`clNow`), holds a tablet's kart 2.5 s through a hiccup (`CL_POS_FRESH`), and skips repeated copies of an old update (by `n`).
- Slow tablets draw 3 or 5 classmates instead of 7; the picture size can drop to 0.5 on tablets.
- Jump tracks: the road goes on over the gaps after the kick and boost ramps (`RAMP_FILL`); rivers and lava flow under the road. Karts still fly off the ramps.
- Versions: 0.22.0-big-class-jump-tracks / 0.22.0-big-class-class-jump-tracks. Built by `patch26.py` in `pino-kart-prototype/v26-class-fix/`.
- Tested: jump track test (no falls into gaps), and 22 emulated tablets on the Firebase emulator (every 3rd at about 7 fps, every 7th paused 6 s): no stuck karts, slow tablets kept pace. Not yet tested on real school tablets.
- Undo: revert this commit.

## Questions in 2 Players and English Challenge; no dash after hit questions (Dec 16)
- Moe's ask: after a hit question, no dash. 2 Players Quick Race and English Challenge (1 or 2 players) also get 10 questions before the start, one every 20 seconds and hit questions.
- Hit questions (solo, Class Game tablets, 2 Players) never give a turbo; feedback says "Back to the race!". Right answers to 20 s questions still give a turbo.
- 2 Players: MQ module. Each player's card is on their own half (#ebAsk / #ebAsk2), both answer at once, the race waits while any card is up, per-player 20 s timers and hit cool-downs. Questions use the 2 Players menu's English level row (now shown for Quick Race too). P1 answers with W/A/S/D + E/Q/Space or 1-9; P2 with the arrows + Enter or the number pad.
- English Challenge: the 20 s questions replace the halfway checkpoint question; item-box questions stay (on the player's own half in 2 Players). Answers count in the English score.
- Versions 0.23.0-mp-english-questions / 0.23.0-class-mp-english-questions. Tests: t-mpq.mjs, t-rq24.mjs, t-rq24-class.mjs, t-dash24.mjs (backup v27-mp-english-questions). Revert this commit to go back to 561f3a5.

## Famous racers and a How to play guide (Dec 18)
- 12 famous racers in the shop under a "★ Famous racers" tab, next to the normal Racers tab. Bought with coins like other racers.
- A "❓ How to play" button on the main menu and on the class pick screen. It opens a guide with six pages: Start, Modes, Questions, Coins, Shop, Items. The guide reads its numbers (coin rules, cup points, prices, items) from the game code, so it stays right when those change.
- While the guide is open, game keys are blocked. Esc or the backdrop closes it.
- English Challenge menu text fixed to match the real rules (10 questions first, then one every 20 seconds; 5 coins a right answer, +30 for a win).
- Natural voice is still demo only.
- Undo: revert this commit.

## Japanese button: English / 日本語 (Dec 18)
- A "🌐 日本語" button next to the sound button on both pages. It switches menus, buttons, mode rules, the How to play guide, the shop, results, messages and fun facts into kid-friendly Japanese, and back. Each device remembers the choice (localStorage pinoKart.lang.v1).
- English quiz questions and answers stay English on purpose, because they are the lesson. Racer names stay as they are.
- How it works: one small script before the game module translates page text with a word list and patterns, keeps the English, and restores it exactly when switched back. It stops watching the page while English is on. The guide has its own Japanese pages that read the same numbers from the game code. Adds about 95 KB.
- Versions 0.27.1-famous-guide-lang / 0.27.1-class-famous-guide-lang. Build script and word lists in pino-kart-prototype/v33-lang (patch33-lang.py). Not yet tried on a real tablet.
- Natural voice is still demo only.
- Undo: revert this commit.

## Daichi's new look and picker fist pump (Dec 18)
- Moe's ask: a livelier Daichi that looks closer to his figurine picture, without a model file. Approved on the private preview "Daichi before and after".
- Look (everywhere Daichi appears): soft curved hair clumps that sweep back with one red streak, bigger brown eyes, bolder brows, a wide toothy grin, a bigger cheek bandage, and a racing suit with white arm and leg stripes, a big yellow bolt, a dark high collar, chunky dark gloves and chunky white sneakers with red soles. He is built with more segments (`smooth: 1.6`) and a slightly glossier finish.
- Weight: Daichi in full detail goes from about 18,500 to 54,600 vertices, still 4 draw calls; his far-away version (lite) from 6,400 to 8,500. Other racers unchanged.
- Picker only: Daichi stands with his weight a little forward, glances toward the track every 5 to 8 seconds while idle, and picking his tile or pressing Select plays one short fist pump (instead of the wave and the jump). In the kart and in races he moves exactly as before.
- New look keys used only by Daichi: hair `clumps`, mouth `biggrin`, plaster `big`, outfit style `race`, `smooth`. New move `fistpump`; `eager` option on makeCharacter.
- Built by `patch35-daichi-live.py` in `pino-kart-prototype/v35-daichi-live/` (backups of both pages before and after). Checked: all 22 racers build and move the same as before except Daichi's new shape. Not yet tried on a real tablet.
- Natural voice is still demo only.
- Undo: revert this commit.

## Listen again and bigger questions on students' tablets (Dec 22)
- In the class game, a student's own device now shows a purple 🔊 Listen again button on the right of every listening question in the monster chase (Listen: pictures, and the New Horizon Listen: meaning questions). Each tap says the word again with the game's browser voice (`enSay`). In Class English Battle the old centred "Hear it again" button is replaced by the same Listen again button on the right.
- While a question shows on a student's own device (monster chase or Class English Battle), the student panel `#clStuFull` gets the class `qbig`: the card is wider (up to 920 px) and the question, pictures, answer buttons, feedback and spelling tiles are about one and a half times bigger, sized with vw/vh so they fit iPad (1080×810 either way up) and Chromebook (1366×768) screens. The lobby, the race controller and the test phone beside the teacher's view keep their sizes.
- The label stays English in the 日本語 mode, like the quiz. Natural voice is still demo only.
- Built by `patch36-listen.py` (prototype folder `v36-listen-again/`), run on both pages. Checked with `tests/t-listen.mjs` (47 checks on each page, the page's own render code) and `node --check`. Not tried on a real tablet yet.
- Undo: revert this commit. The pages from before are kept as `v36-listen-again/live-index-before.html` and `live-class-before.html`.

## Happy race music (Dec 22)
- Moe's ask: jolly, happy background music on the teacher's (host) screen while students race in the Class Game; students' devices keep engine sounds only; solo play gets music once the player starts. Tried on the demo, then "Put it live".
- `SFX.happy(play)`: an original bouncy theme in G major made in code with Web Audio (no recordings), sections A A B A, 152 bpm, about 50 s a loop, scheduled a quarter second ahead like the chase music.
- Where it plays: on the host screen in the class race (`race`) and Class English Battle (`battle`); on one device on its own while `race.state === 'racing'` (Quick Race, Grand Prix, Time Trial, English Challenge, 2 Players, Classic Battle, English Battle) and in Free Drive. Students' class devices never play it. The finish jingle still plays at the end.
- All music (race and chase) goes through one music volume, turned down while a question card is open or a voice is reading. New buttons: "🎵 On/Off" in the top bar (hidden on students' class devices) and "🎵 Music: On/Off" on the teacher's bar. The choice is kept on each device (pinoKart.music.v1); Sound Off also silences the music.
- Built by `patch38-music.py` in `pino-kart-prototype/v38-music/` (before and after copies of both pages and the demo). Checked with `tests/t-music.mjs` (14 checks) and `node --check`. Not heard on real speakers or tablets yet.
- Undo: revert this commit.

## One coin wallet shared with NH Interactive (Dec 23)
- Moe's ask: students can spend the coins they have on NH Interactive in the Pino Kart shop. He picked "Share one wallet" and said yes to putting it live.
- Both sites are on pinosensei.github.io, so on one tablet's browser Pino Kart uses NH Interactive's own coins (localStorage `adventureCoins`). No sign-in and no Firebase call from Pino Kart. NH Interactive keeps sending its usual reported copy to its Firebase, so the teacher dashboard sees the new number.
- Race coins go into the shared wallet. The 500-a-day limit stays; its day count is in `pinoKart.nhDaily.v1`, which "Clear practice data" does not clear.
- Once per device, the tablet's Practice Coins move into the shared wallet (`pinoKart.nhMerge.v1`). The shop, top bar and mode menu show one number, called coins.
- Buying takes any Practice Coins left first, then the shared coins, under NH Interactive's own wallet lock (`nh-custom-wardrobe-wallet-v1`), never below zero. A purchase cut off half way is finished or undone on the next load (receipt `pinoKart.nhSpend.v1`).
- NH Interactive got a small fix in the same change (nh-interactive-dev): it reads the saved coins again when its page is shown, gets focus or another tab changes them, so an old number is never saved over coins spent or earned in Pino Kart.
- Code: `NH_COINS` (mode 'live'), `nhRead`, `nhWrite`, `shopBal`, `nhMergeOnce`, `capRead` near `wallet()`. Built by `patch39-nh-coins.py` (mode live) then `patch39b-shared.py` in `pino-kart-prototype/v39-nh-coins/`; tests `t-nhcoins.mjs` and `t-shared.mjs` pass on both pages. Not tried in a real browser or on tablets. New lines are English only in 日本語 mode; the How to play guide still describes Practice Coins.
- Undo: revert this commit (and the NH Interactive one). Coins already moved, earned or spent stay in NH Interactive.

## Coin words for the shared wallet: guide and Japanese (Dec 23)
- Moe's ask: "Fix guide and Japanese", then "Put it live". Only words change; coin rules are the same.
- How to play guide (English and Japanese), Coins and Shop pages: coins are the same as on NH Interactive on that device, another tablet has its own, and Clear practice data never takes coins away.
- Mode notes (Quick Race, practice data, 2 Players, Grand Prix), the shop label "Shared with NH Interactive", the shop note, aria labels, the class-escape toast and the "not enough" text now describe the shared coins.
- 日本語 button: old keys renamed and new words and patterns added (shop note, costs, not enough coins, +N coins, shop subtitle). Built by `patch40-coins-words.py` in `pino-kart-prototype/v40-coins-words/`; `tests/t-words.mjs` runs the page's own translator (22 checks pass on both pages).
- Undo: revert this commit.

## Cheeky taunts when a racer passes someone (Dec 23)

Moe asked for racers to make a cheeky gesture when they pass someone, picked "cheekier", then asked for them to stand up quickly in the kart to do it.

- When a racer passes someone close by (within about 16 m), it pops up to stand in the kart in 0.2 s, looks back over the shoulder on the side of the kart it passed, does one of five taunts and drops back into the seat (about 2 s in all): tongue out with one eyelid pulled down (akkanbe, "Bleh! 😛"), bye-bye wave ("Bye-bye! 👋"), seat dance with arm pumps ("Catch me if you can! 🎵"), too-slow yawn ("Too slow! 🥱") and nose thumb ("Nyah nyah! 😜"). The racer who got passed may shake a fist (seated).
- A speech bubble follows the kart for about 2 s (English on purpose, also in Japanese mode; yours is yellow; at most 3; none in 2-player split screen). A short "nyah" sound plays when you taunt or get taunted.
- Limits: no taunts in the first 4 s of a race, one per racer every 7 s, one new taunt every 1.2 s, computer-vs-computer only near the camera and not every time. Races, Grand Prix, English Challenge, 2 Players and the teacher's screen in a class race; not battles. Driving, items, coins and saved data are unchanged.
- 😜 Taunts: On/Off button in the top bar and with the teacher's Class Game buttons, saved on each device (`pinoKart.taunts.v1`). Racer picker: 😜 Taunt button shows the next taunt in the kart.
- The tongue is one small shared shape on the mouth bone, hidden except during the tongue taunts. Code: `src/taunt-rig.js` and `src/taunt-race.js`, applied by `patch41-taunts.py` (prototype folder `v41-taunts/`).
- Tested in Node: 3 automatic races per page (taunts happen, the off switch works, the limits hold), the picker button (stands up, sits back down), the Japanese words, and the earlier coin, music and words tests. Not tried in a real browser, inside a moving kart on screen, or on school tablets.
- Undo: revert this commit. Backups: `v41-taunts/` in the prototype folder (live-*-before.html are the pages from before).

## Special racers: animal mascots, seasonal racers, limited edition, and Dash Turbo (Dec 23)

Moe asked to fill the three locked "Coming soon" racer groups, and for a racer like IShowSpeed. 15 original racers, built with the same shapes and skeleton as the others (main page and class page).

- Animal mascots, always in the Shop: Pochi (shiba) 500, Momo (bunny) 500, Kuro (black cat) 650, Bao (panda) 700, Kon (fox) 900.
- Seasonal racers, in the Shop only in their season (by the tablet's date) and back every year: Holly (Christmas, Dec 1 to 31) 700, Yuki (winter, Dec 1 to the end of February) 700, Mochi (New Year sheep, Dec 15 to Jan 31) 800, Sakura (spring) 700, Natsu (summer) 700, Kabo (autumn) 800.
- Limited edition, one at a time for 14 days each from Dec 21 2026, repeating: Robo Bolt 1,400, Kage (ninja) 1,200, Nova (astronaut) 1,500.
- Dash Turbo on the Famous tab, 1,100: an original loud sports streamer (inspired by a living streamer, so own name and look, nothing of his copied).
- A bought racer is kept for good. Out of season the Shop and the racer screen say when it comes back, Buy is refused and no coins are taken.
- Racer screen: five tabs (Racers, Famous, Animals, Seasonal, Limited), a line explaining each new group, no "Coming soon" boxes. Guide Shop page has a Special racers section. Japanese words for all new text.
- Code: look.animal (ears, muzzle, nose, whiskers, eye patches, horns, tail), look.robot, look.mask, look.headband, look.flowers, look.scarf, new hairstyles and emblems; SEASONS, LIMITED_ORDER, charSale(). Build script and tests: pino-kart-prototype/v42-special-racers. Undo: revert this commit.

## Treasure Cup: four adventure tracks (Dec 24)

Moe asked for tracks in the spirit of Crash Team Racing, then said "Put it live". Every layout, name and model is Pino Kart's own (main page and class page).

- Treasure Harbor (Normal): a crane swinging a crate over the waterfront, a long pier with rolling barrels, a boost jump to the lighthouse island, a sea cave with crystals and gold, beach crabs, and Smugglers' Alley shortcut.
- Dino Valley (Hard): drive through a giant fossil ribcage, rolling boulders, steam geysers, a boost jump over a tar pit, a long-neck dinosaur swishing its tail across the road, and a hollow-log shortcut.
- Robot Factory (Hard): a turbo conveyor (four pads in a row), a factory hall with three stamping presses, a jump over green goo, robot claws on gantries, electric zap plates, and a chicane alley shortcut.
- Coral Reef (Expert): two glass tunnels, crabs, bubble vents, a boost jump over a deep trench, a ridge with no walls (fall = back on the road), a swinging anchor, and a shipwreck shortcut.
- New Treasure Cup (Grand Prix) with these four tracks. Guide Start page has a "Treasure Cup tracks" section. Japanese words for all new text.
- Moving hazards (`hazAdd`: swing, cross, stomp, jet) run from the game clock only, so the picture and the hit test agree on every device. Touching one spins you out (a shield blocks it, flying over it is safe, no hit question). On a Class Game tablet the student's own kart is tested there; the big screen tests only computer karts. Computer karts steer around the hazards they notice.
- Tracks can list boost pads in set places (`padAt`). Old tracks are unchanged.
- Tested in Node: races on each new track in every difficulty, the whole Treasure Cup, Time Trial, English Challenge, 2 Players, Class Game race, memory freed on track switch, Japanese words; earlier class, racer and guide tests give the same results as before. Not yet tried on real tablets.
- Built by `patch43.py` in `pino-kart-prototype/v43-treasure-tracks/` (code in `src/`). Undo: revert this commit.
