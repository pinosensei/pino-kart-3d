#!/usr/bin/env python3
"""Builds the characters version (phase 7) of Pino Kart from the approved modes version
(v6-modes/index.html) plus src/chars-*.js, src/chars.css and src/chars.html.
Usage: python3 assemble7.py v6-modes/index.html out.html"""
import sys, re, os
HERE = os.path.dirname(os.path.abspath(__file__))
s = open(sys.argv[1]).read()
out_path = sys.argv[2]
rd = lambda n: open(os.path.join(HERE, 'src', n)).read()
CORE = rd('chars-data.js') + '\n' + rd('chars-build.js') + '\n' + rd('chars-rig.js')
GLUE, CSS, HTML = rd('chars-game.js'), rd('chars.css'), rd('chars.html')

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        raise SystemExit('expected %d match(es), found %d for:\n%s' % (count, n, old[:300]))
    s = s.replace(old, new)

# ---------- head ----------
s, n = re.subn(r'<title>[^<]*</title>', '<title>Pino Kart racing demo: choose your racer</title>', s, count=1); assert n == 1
s, n = re.subn(r'(<meta name="claude:search" content=")[^"]*(")',
           r'\1A 3D cartoon kart racing game prototype built with Three.js. Choose one of ten original racers (five boys and five girls) on a character selection screen with a turning 3D preview and moves to try, then race in Quick Race, Grand Prix, Time Trial or Free Drive on seven original tracks against seven rival racers.\2', s, count=1); assert n == 1

# ---------- CSS and HTML ----------
rep('</style>', CSS + '</style>')
rep('<div class="pop" id="pop" aria-live="polite"></div>', HTML + '<div class="pop" id="pop" aria-live="polite"></div>')
rep('<div class="right"><button id="sBtn"',
    '<div class="right"><button id="cBtn" class="cbtn" title="Choose your racer (C)"><canvas id="cBtnPic" width="72" height="72" aria-hidden="true"></canvas><span id="cBtnName">Racer</span></button><button id="sBtn"')
rep('<h2 id="mmTitle">Choose a mode</h2><p>Pick how you want to play. More modes are on the way.</p>',
    '<h2 id="mmTitle">Choose a mode</h2><p>Pick how you want to play. More modes are on the way.</p>\n'
    '  <div class="trk cpick"><canvas id="mmCharPic" width="130" height="130" aria-hidden="true"></canvas><div><b id="mmCharName"></b><small id="mmCharTag"></small></div><button type="button" id="mmCharBtn">Choose racer</button></div>')
rep('<button type="button" id="rmTBtn">Change track</button></div>',
    '<button type="button" id="rmTBtn">Change track</button></div>\n'
    '  <div class="trk cpick"><canvas id="rmCharPic" width="130" height="130" aria-hidden="true"></canvas><div><b id="rmCharName"></b><small id="rmCharTag"></small></div><button type="button" id="rmCharBtn">Change racer</button></div>')

# ---------- character code: after your kart and the player record exist ----------
rep('addRacerVis(player);\n', 'addRacerVis(player);\n\n' + CORE + '\n' + GLUE + '\n')

# ---------- sounds ----------
rep("    cheer: v => {", """    pick: v => { tone('triangle', 660, 990, .1, .14 * v); tone('sine', 1320, 1320, .12, .07 * v, .06); },
    select: v => { [784, 988, 1175, 1568].forEach((f, k) => tone('triangle', f, f, .13, .13 * v, k * .055)); noise(.35, .08 * v, 'highpass', 3000, 6000, .1, .7, .02); },
    confirm: v => { [523, 659, 784, 1047, 1319].forEach((f, k) => { tone('square', f, f, k === 4 ? .5 : .12, .08 * v, k * .08); tone('triangle', f / 2, f / 2, k === 4 ? .5 : .12, .07 * v, k * .08); }); },
    cheer: v => {""")

# ---------- your kart: the character replaces the old driver ----------
rep('  poseArms();\n  // exhaust', '  playerCharTick(dt);\n  // exhaust')
rep('  chassis.traverseVisible(o => {\n', '  const csVis = charSlot.visible; charSlot.visible = false; // the template is the kart only\n  chassis.traverseVisible(o => {\n')
rep('  steerWheel.rotation.z = saved.sw; head.rotation.copy(saved.hr);', '  charSlot.visible = csVis;\n  steerWheel.rotation.z = saved.sw; head.rotation.copy(saved.hr);')

# ---------- rival racers ----------
rep("function aiPalette(ch) {\n  const C2 = h => new THREE.Color(h), map = new Map([[MAT.suit, ch.suit], [MAT.scarf, ch.scarf], [MAT.accent, ch.accent], [MAT.helmet, ch.helmet], [MAT.helmetLow, ch.helmet], [MAT.skin, ch.skin],",
    "function aiPalette(ch) {\n  const RL = RIVAL_LOOKS[ch.name], hc = RL ? (RL.look.hair.cap || RL.look.hair.hat || RL.look.hair.col) : ch.helmet, sc = RL ? RL.look.outfit.main : ch.suit; // far-away shapes take the new looks' colours\n  const C2 = h => new THREE.Color(h), map = new Map([[MAT.suit, sc], [MAT.scarf, ch.scarf], [MAT.accent, ch.accent], [MAT.helmet, hc], [MAT.helmetLow, hc], [MAT.skin, RL ? RL.look.skin : ch.skin],")
rep("mesh(geo(T0.glow), mats.glow, near, false); mesh(geo(T0.acc[ch.acc]), mats.rest, near);",
    "mesh(geo(T0.glow), mats.glow, near, false);\n  const rc = makeCharacter(rivalDef(ch.name), 'lite'); rc.root.position.copy(CH_SEAT); near.add(rc.root); own.push({ dispose: () => rc.dispose() });")
rep("ai: null, cp: -1, done: false, finish: 0, lapTimes: [], lapT0: 0 };\n  addRacerVis(r);",
    "ai: null, cp: -1, done: false, finish: 0, lapTimes: [], lapT0: 0, char: rc };\n  r.mats.push(...rc.mats);\n  addRacerVis(r);")
rep("  if (dCam < 45 && dt > 0) aiParticles(r, dt);\n}", "  if (dCam < 45 && dt > 0) aiParticles(r, dt);\n  aiCharTick(r, dt, dCam);\n}")

# ---------- moments: start wave, hits, finish, records ----------
rep("  return 'hit';\n}", "  charHit(r);\n  return 'hit';\n}")
rep("  setupGrid(); race.state = 'intro'; raceUI('intro');", "  setupGrid(); race.state = 'intro'; charsIntro(); raceUI('intro');")
rep("  race.state = 'off'; clearAI(); stopConfetti();", "  race.state = 'off'; charsReset(); clearAI(); stopConfetti();")
rep("  logEvent({ type: 'finish', who: r.name, time: +r.finish.toFixed(2) });\n", "  logEvent({ type: 'finish', who: r.name, time: +r.finish.toFixed(2) });\n  if (!r.isPlayer) charsOnFinish(r);\n")
rep("  race.firstDone = true; rankRacers();\n  race.state = 'finish';", "  race.firstDone = true; rankRacers(); charsOnFinish(r);\n  race.state = 'finish';")
rep("  if (res.newRec) { pop(res.old ? 'New record!'", "  if (myChar) { charLoop(myChar, res.newRec ? 'victory' : 'clap'); if (res.newRec) charPlay(myChar, 'cheer'); }\n  if (res.newRec) { pop(res.old ? 'New record!'")

# ---------- podium ----------
rep("  for (const r of aiRacers) r.obj.visible = false;\n  rank.slice(0, 3).forEach((id, k) => {", "  for (const r of aiRacers) r.obj.visible = false;\n  charsReset();\n  rank.slice(0, 3).forEach((id, k) => {")
rep("player.obj.rotation.set(0, .5, 0); player.obj.scale.setScalar(1); }", "player.obj.rotation.set(0, .5, 0); player.obj.scale.setScalar(1); charLater(myChar, 'sad', 1); }")
rep("    kk.r.obj.rotation.y = since > 0 && since < .7 ? (1 - since / .7) * TAU : 0;\n",
    "    kk.r.obj.rotation.y = since > 0 && since < .7 ? (1 - since / .7) * TAU : 0;\n    if (since > 0 && !kk.cheer) { kk.cheer = true; const C = charOf(kk.r); if (C) { charLoop(C, 'victory'); charPlay(C, 'cheer'); } }\n")
rep("  if (!P0.panel && t0 >= 6.2) {", "  if (t0 > 5 && !P0.clap) { P0.clap = true; if (myChar && !P0.karts.some(k => k.r === player)) charLoop(myChar, 'clap'); }\n  if (!P0.panel && t0 >= 6.2) {")
rep("  const P0 = PODIUM; PODIUM = null;\n", "  const P0 = PODIUM; PODIUM = null; charsReset();\n")

# ---------- Time Trial ghost: your record keeps the racer you drove with ----------
rep("ghost: encodeGhost(run.frames), runs: 0 };", "ghost: encodeGhost(run.frames), runs: 0, char: myCharId };")
rep("  add(T0.paint.g); add(T0.rest.g); add(T0.metal.g);\n",
    "  add(T0.paint.g); add(T0.rest.g); add(T0.metal.g);\n  const cg = charStaticGeometry(rec.char && CHAR_BY[rec.char] ? rec.char : myCharId); add(cg, CH_SEAT.x, CH_SEAT.y, CH_SEAT.z);\n")
rep("  GHOST = { obj, mat, tex, lm, data, fade: 1 };", "  GHOST = { obj, mat, tex, lm, data, fade: 1, cg };")
rep("  itemWorld.remove(G.obj); G.mat.dispose(); G.lm.dispose(); G.tex.dispose();", "  itemWorld.remove(G.obj); G.mat.dispose(); G.lm.dispose(); G.tex.dispose(); if (G.cg) G.cg.dispose();")

# ---------- frame loop ----------
rep("  const dt = Math.min(clock.getDelta(), 1 / 20); t += dt;\n", "  const dt = Math.min(clock.getDelta(), 1 / 20); t += dt;\n  if (CS.open) { csFrame(dt); frames++; return; } // the racer selection screen pauses the game\n")
rep("  updateKart(dt);\n  sun.position.copy", "  updateKart(dt); charsAfter(dt);\n  csPortraitStep();\n  sun.position.copy")

# ---------- cleanup and the dashboard API ----------
rep("modeLeave(); SFX.close(); controls.dispose(); clearAI(); disposeTemplate();", "modeLeave(); SFX.close(); controls.dispose(); clearAI(); disposeTemplate();\n  csFree(); if (myChar) { myChar.dispose(); myChar = null; } disposeCharCaches();")
rep("  version: '0.6.0-modes',", """  version: '0.7.0-characters',
  get characters() { return CHARS.map(c => Object.freeze({ id: c.id, name: c.name, kind: c.kind, personality: c.tag, tier: c.tier, price: c.price, owned: charOwned(c), selected: c.id === myCharId })); },
  get character() { return myCharId; },
  selectCharacter: id => {
    const def = CHAR_BY[id]; if (!def) throw new RangeError('character must be one of: ' + CHARS.map(c => c.id).join(', '));
    if (!charOwned(def)) throw new Error('that character is not unlocked');
    if (!canPickChar()) throw new Error('change the character between races');
    saveCharChoice(id); setPlayerChar(id); return id;
  },
  openCharacterSelect: () => openCharSelect(),""")
rep("track: TR && TR.id, quality, connected: Host.live }; }", "track: TR && TR.id, character: myCharId, quality, connected: Host.live }; }")

# ---------- start-up ----------
rep("loadTrack(savedTrack());\nsetQuality('high');", "if (window.__pinoTest) Object.defineProperties(window.__pinoTest, Object.getOwnPropertyDescriptors({ CS, CHARS, CHAR_BY, RIVAL_LOOKS, CharStore, CHAR_KEY, openCharSelect, csClose, csView, csSelect, csConfirm, csMove, csFrame, setPlayerChar, charOf, canPickChar, get myChar() { return myChar; }, get myCharId() { return myCharId; }, get ghostObj() { return GHOST; }, get podiumObj() { return PODIUM; }, CHAR_GEOS, CGEO, makeCharacter, charUpdate }));\nupdateCharUI();\non(window, 'keydown', e => { if (!CS.open && e.code === 'KeyC' && !e.repeat && !(e.target && e.target.closest && e.target.closest('input,textarea')) && (mode !== 'race' || race.state === 'off' || race.state === 'menu')) { e.preventDefault(); openCharSelect(); } });\nloadTrack(savedTrack());\nsetQuality('high');")
rep("requestAnimationFrame(() => requestAnimationFrame(() => $('loading').classList.add('done')));",
    "requestAnimationFrame(() => requestAnimationFrame(() => $('loading').classList.add('done')));\nif (!CHAR_SAVED) setTimeout(() => { if (!disposed && mode === 'preview' && !CS.open) openCharSelect(); }, 1200); // first visit: meet the racers")

open(out_path, 'w').write(s)
print('wrote', out_path, len(s), 'bytes')
