# Pino Kart 3D

Pino Kart 3D is an original 3D kart racing game for English learners, made by Pino Sensei for elementary and junior high school students in Japan. It runs in any modern web browser, on computers, Chromebooks and tablets.

## How to play

Open `index.html` in a browser. Everything is in that one file: the karts, tracks, characters and sounds are all made in code, so there is nothing else to download. (Three.js loads from a public CDN.)

## Modes

- **Quick Race:** three laps against seven computer racers, on Easy, Normal or Hard.
- **Grand Prix:** a cup of four races with points and a podium.
- **Time Trial:** race the clock, then race your own ghost.
- **Free Drive:** drive around any track with no race.
- **Battle Mode:** pop the other karts' balloons in three arenas.
- **English Challenge:** answer English questions on the track. Questions come from New Horizon units (with a saved copy built in), plus extra practice packs.
- **2 Players:** two players on one screen, side by side or stacked.
- **Class Game:** a whole-class mode for the teacher's screen. A monster chases every kart while students answer New Horizon questions on their own devices; correct answers fill the class safety bar, then everyone races. In the online room each student then drives their own kart in 3D on their own tablet, and the teacher's screen shows the whole class. Class Game also has a live online Class English Battle: host on the teacher's screen, and students join the 6-digit room from their own phones or tablets on this page (it uses the pino-kart-class Firebase project and the settings file in `class/`).
- **English Battle:** answer English questions to collect crystals for items, shields and repairs in a battle arena. Play Solo or Team (Red vs Blue), with 2 players on one device if you like. Classic Battle (no questions) is still there.

There is also a racer select, a kart garage and a shop that uses practice coins only. For now every racer, kart and part is free for everyone (see "Free shop" in `WORKFLOW.md` to bring the prices back).

## Controls

- **Drive:** arrow keys or WASD
- **Drift:** hold Shift or Space while steering; let go for a turbo
- **Use item:** E
- **Choose racer:** C
- **Kart garage:** K
- **Back / menu:** Escape
- **2 Players:** Player 1 uses WASD, Player 2 uses the arrow keys. Game controllers work too.
- **Tablets:** on-screen buttons for gas, drift and items.

## Standalone and safe for students

This game stands on its own. It is not connected to Firebase, any database, or any student data. Progress (practice coins, records, chosen racer and kart) is saved only in the browser on that device. It is built to be opened later from the NH Interactive dashboard without slowing the dashboard down.

## Files

- `index.html`: the playable game (one file).
- `WORKFLOW.md`: build notes for every phase, the art plan and how the game will plug into NH Interactive later.
- `source/`: the source pieces, build scripts and tests for each phase. Each `work-*` folder adds one part of the game (tracks, modes, characters, garage, shop, battle, English, multiplayer, New Horizon questions). `WORKFLOW.md` explains how to rebuild and test each one.

All characters, karts, tracks and art in this game are original.
