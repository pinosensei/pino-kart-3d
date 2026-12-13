#!/usr/bin/env python3
"""Builds the local multiplayer version (phase 12) of Pino Kart from the approved English Challenge version
(v11-english/index.html) plus src/mp-game.js, src/mp.css, src/mp-hud.html and src/mp-panels.html.
Usage: python3 assemble12.py v11-english/index.html out.html"""
import sys, re, os
HERE = os.path.dirname(os.path.abspath(__file__))
s = open(sys.argv[1]).read()
out_path = sys.argv[2]
rd = lambda n: open(os.path.join(HERE, 'src', n)).read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        raise SystemExit('expected %d match(es), found %d for:\n%s' % (count, n, old[:300]))
    s = s.replace(old, new)

def after(old, add): rep(old, old + add)
def before(old, add): rep(old, add + old)

# ---------- head ----------
s, n = re.subn(r'<title>[^<]*</title>', '<title>Pino Kart racing demo: 2 Players</title>', s, count=1); assert n == 1
s, n = re.subn(r'(<meta name="claude:search" content=")[^"]*(")',
           r'\1A 3D cartoon kart racing game prototype built with Three.js. 2 Players: two players share one screen (side by side or top and bottom), each with their own keys or game controller, in Quick Race, Battle Mode or English Challenge, with computer racers in the other places. Also Grand Prix, Time Trial and Free Drive on seven original tracks, a kart garage and a Practice Coin shop.\2', s, count=1); assert n == 1
rep("  version: '0.11.0-english',", "  version: '0.12.0-multiplayer',")

# ---------- CSS and HTML ----------
rep('</style>', rd('mp.css') + '</style>')
rep('<div class="tdelta" id="ttDelta"', rd('mp-hud.html') + rd('mp-panels.html') + '<div class="tdelta" id="ttDelta"')
rep('<div class="ecard" id="eCard" role="dialog" aria-modal="true" aria-labelledby="eaQ" aria-describedby="eaFb" tabindex="-1">',
    '<div class="ecard" id="eCard" role="dialog" aria-modal="true" aria-labelledby="eaQ" aria-describedby="eaFb" tabindex="-1">\n    <div class="eawho" id="eaWho" hidden></div>')

# ---------- the multiplayer state exists early (the code itself comes before the loop) ----------
after("const on = (tg, ev, fn, o) => { tg.addEventListener(ev, fn, o); LISTENERS.push([tg, ev, fn, o]); };",
      "\nvar MP = { on: false, split: false }; // local multiplayer (phase 12); filled in below")

# ---------- screen, quality and messages ----------
rep("function toast(msg) {", "function toast(msg) { if (MP.split) return; // two players: the halves show their own messages\n ")
rep("function resize() { const w = innerWidth, h = innerHeight;", "function resize() { if (MP.split) { mpResize(); return; } const w = innerWidth, h = innerHeight;")
rep("  resize();\n  if (auto) toast(", "  if (MP.split) mpQualityOn();\n  resize();\n  if (auto) toast(")
rep("function adaptQuality() {\n", "function adaptQuality() {\n  if (MP.split) { aqT0 = 0; mpAdapt(); return; }\n")
rep("  renderer.render(scene, camera);\n", "  if (MP.split) mpRender(dt); else renderer.render(scene, camera);\n")

# ---------- Player 1 can also use a game controller ----------
rep("  c.steer = (input.left ? 1 : 0) - (input.right ? 1 : 0); c.gas = input.gas || input.dpad; c.brake = input.brake; c.drift = input.drift || input.dpad;\n  return c;",
    "  c.steer = (input.left ? 1 : 0) - (input.right ? 1 : 0); c.gas = input.gas || input.dpad; c.brake = input.brake; c.drift = input.drift || input.dpad;\n  if (MP.on) mpPadIn(0, c);\n  return c;")

# ---------- messages for Player 2 go to Player 2's half ----------
rep("  if (r.isPlayer && LVL_NAME[lvl]) pop(LVL_NAME[lvl], LVL_CSS[lvl]);", "  if ((r.isPlayer || r.human) && LVL_NAME[lvl]) mpPop(r, LVL_NAME[lvl], LVL_CSS[lvl]);")
rep("if (r.isPlayer) splatScreen(); }", "if (MP.split && (r.isPlayer || r.human)) mpSplat(r); else if (r.isPlayer) splatScreen(); }")
rep("  if (r.isPlayer) pop(it.name + '!', it.col);", "  if (r.isPlayer || r.human) mpPop(r, it.name + '!', it.col);")
rep("  if (EN.ask && r.isPlayer) return false;", "  if (EN.ask && (r.isPlayer || r.human)) return false;")
rep("  if (r.isPlayer && enBox()) return; // English Challenge: the box asks a question first",
    "  if (r.isPlayer ? enBox() : (r.human && MP.on && mpEnBox(r))) return; // English Challenge: the box asks a question first")

# ---------- Player 2's kart and the grid ----------
rep("  const rc = makeCharacter(rivalDef(ch.name), 'lite');", "  const rc = makeCharacter(ch.def || rivalDef(ch.name), ch.detail || 'lite');")
rep("function buildRacers() { if (!aiRacers.length)", "function buildRacers() { if (MP.on) { mpBuildRacers(); return; } if (!aiRacers.length)")
rep("  aiRacers = []; racers.length = 1;\n", "  aiRacers = []; racers.length = 1; MP.p2 = null;\n")
rep("  resetRacer(player, -(6 + ps * 4.4), ps % 2 ? 3 : -3); resetFx(); refreshSlot();",
    "  resetRacer(player, -(6 + ps * 4.4), ps % 2 ? 3 : -3); if (MP.on) mpGrid(); resetFx(); refreshSlot();")

# ---------- Player 2 drives with their own keys ----------
rep("function aiControl(r, dt, c) {\n", "function aiControl(r, dt, c) {\n  if (r.human && mpDrive(r, c)) return c;\n")
rep("  a.ease = r.isPlayer ? 1 : (s.prog - K.prog > 150 ? df.ease : 1);",
    "  a.ease = r.isPlayer || r.human ? 1 : (s.prog - (MP.on && MP.p2 ? Math.max(K.prog, MP.p2.s.prog) : K.prog) > 150 ? df.ease : 1);")
rep("function aiItemThink(r, dt) {\n", "function aiItemThink(r, dt) {\n  if (mpHumanNow(r)) return;\n")
rep("function battleItemThink(r, dt) {\n", "function battleItemThink(r, dt) {\n  if (mpHumanNow(r)) return;\n")
rep("function battleDrive(r, dt, c) {\n", "function battleDrive(r, dt, c) {\n  if (r.human && mpDrive(r, c)) return c;\n")
rep("      if (r.isPlayer) {\n        if (lap === RACE_LAPS - 1)", "      if (r.human) mpLap(r, lap);\n      if (r.isPlayer) {\n        if (lap === RACE_LAPS - 1)")
rep("  if (!r.isPlayer) charsOnFinish(r);\n", "  if (r.human) mpFinished(r);\n  if (!r.isPlayer) charsOnFinish(r);\n")
rep("  const held = input.gas || input.dpad;", "  const held = input.gas || input.dpad || (MP.on && !!MP.pad[0].gas);")
rep("  for (const r of aiRacers) {\n    r.ai.start = rr(.05, .35)", "  for (const r of aiRacers) {\n    if (r.human) { mpStart2(r); continue; }\n    r.ai.start = rr(.05, .35)")
rep("  const dCam = camera.position.distanceTo(s.pos);", "  const dCam = MP.split && MP.cam2 ? Math.min(camera.position.distanceTo(s.pos), MP.cam2.position.distanceTo(s.pos)) : camera.position.distanceTo(s.pos);")
rep(", me = r.isPlayer;", ", me = r.isPlayer || !!r.human;", 2)
rep("g.fillStyle = me ? '#' + paint.color.getHexString(THREE.SRGBColorSpace) : r.col;", "g.fillStyle = r.isPlayer ? '#' + paint.color.getHexString(THREE.SRGBColorSpace) : r.col;")
rep("if (race.finishT > 6.5 || (race.finishT > 3.5 && racers.every(r => r.done))) showResults();",
    "if (MP.on ? mpRaceOver() : (race.finishT > 6.5 || (race.finishT > 3.5 && racers.every(r => r.done)))) showResults();")
rep("function showResults() {\n", "function showResults() {\n  if (MP.on) { mpResults(); return; }\n")
rep("function showBattleResults() {\n", "function showBattleResults() {\n  if (MP.on) { mpResults(); return; }\n")

# ---------- Battle Mode for two ----------
rep("  racers.push(...aiRacers); BT.field = racers.slice();", "  if (MP.on) mpBattleP2();\n  racers.push(...aiRacers); BT.field = racers.slice();")
rep("  else if (r.isPlayer) pop(r.bt.bal === 1 ? 'Last balloon!' : r.bt.bal + ' balloons left', '#ff4fa3');\n  else if (from && from.isPlayer) pop('Pop!', '#ff4fa3');",
    "  else if (r.isPlayer || r.human) mpPop(r, r.bt.bal === 1 ? 'Last balloon!' : r.bt.bal + ' balloons left', '#ff4fa3');\n  else if (from && (from.isPlayer || from.human)) mpPop(from, 'Pop!', '#ff4fa3');")
after("  logEvent({ type: 'out', who: r.name, by: by ? by.name : null });", "\n  if (MP.on) mpKnock(r, by);")
rep("x.isPlayer ? bias : 1", "(x.isPlayer || x.human) ? bias : 1")
rep("else if (player.bt.out && (BT.spectT -= dt) <= 0) endBattle('out');", "else if (player.bt.out && mpBothOut() && (BT.spectT -= dt) <= 0) endBattle('out');")
after("  logEvent({ type: 'battleEnd', why, place: me });", "\n  if (MP.on) mpBattleEnd();")

# ---------- English Challenge for two ----------
rep("function enAsk(src = 'box') { // an item box or a checkpoint asks a question\n  if (EN.ask || !EN.run) return false;",
    "function enAsk(src = 'box', who = player) { // an item box or a checkpoint asks a question\n  if (EN.ask || !EN.run) return false;\n  if (MP.on && !mpEnBegin(who)) return false;")
rep("  enRender(q); $('eAsk').hidden = false;", "  enRender(q); $('eAsk').hidden = false; if (MP.on) mpEnCard();")
rep("""  if (mode === 'race' && race.state === 'racing' && !player.done) {
    const empty = !player.item && !player.rolling && !player.pending; // holding an item already: a right answer still gives the turbo
    EN.run.nextT = race.time + 2; // the next box in the same row does not ask again straight away
    if (fb.ok) { const lvl = EN.run.streak >= 3 && EN.run.streak % 3 === 0 ? 2 : 1; startBoost(player, LVL_BOOST[lvl], lvl); SFX.play('boost'); if (empty) landItem(player, enStrongItem()); }
    else if (empty) startRoulette(player);
  }
  canvas.focus({ preventScroll: true });""",
"""  const who = EN.who || player; // two players: the one who answered gets the turbo
  if (mode === 'race' && (race.state === 'racing' || (MP.on && race.state === 'finish')) && !who.done) {
    const empty = !who.item && !who.rolling && !who.pending; // holding an item already: a right answer still gives the turbo
    EN.run.nextT = race.time + 2; // the next box in the same row does not ask again straight away
    if (fb.ok) { const lvl = EN.run.streak >= 3 && EN.run.streak % 3 === 0 ? 2 : 1; startBoost(who, LVL_BOOST[lvl], lvl); SFX.play('boost'); if (empty) landItem(who, enStrongItem()); }
    else if (empty) startRoulette(who);
  }
  if (MP.on) mpEnEnd();
  canvas.focus({ preventScroll: true });""")
rep("  EN.ask = null; EN.fb = null; $('eAsk').hidden = true; enHush();\n}", "  EN.ask = null; EN.fb = null; $('eAsk').hidden = true; enHush();\n  if (EN.who || MP.on) mpEnEnd();\n}")
rep("    if (enAsk('gate')) return true;\n  }\n  return false;\n}", "    if (enAsk('gate')) return true;\n  }\n  if (MP.on && mpEnGate(st)) return true;\n  return false;\n}")
after("  if (e.repeat || performance.now() - EN.openT < 350) { e.preventDefault(); return; }", "\n  if (MP.on && mpCardKey(e)) return;")
rep("if (EN.ask && !(en && st === 'racing')) enDrop();", "if (EN.ask && !(en && (st === 'racing' || (MP.on && st === 'finish')))) enDrop();")

# ---------- modes: the 2 Players card, menu and results ----------
rep("{ id: 'multi', name: 'Multiplayer', desc: 'Race your classmates.', icon: 'people', col: ['#b8a4ff', '#6a4dff'], soon: true },",
    "{ id: 'multi', name: '2 Players', desc: 'Split screen on one device.', icon: 'people', col: ['#b8a4ff', '#6a4dff'] },")
rep("'bmenu', 'bres', 'emenu', 'eres']);", "'bmenu', 'bres', 'emenu', 'eres', 'mmenu', 'mres']);", 2)
rep("|| st === 'emenu')) { showModes();", "|| st === 'emenu' || st === 'mmenu')) { showModes();")
rep("function showModes() {\n  enDrop();", "function showModes() {\n  mpOff(); enDrop();")
rep("  else if (id === 'english') showEnglishMenu();", "  else if (id === 'english') showEnglishMenu();\n  else if (id === 'multi') showMultiMenu();")
rep("enDrop(); EN.run = null; $('lapBox').hidden = false; leaveArena();", "enDrop(); EN.run = null; mpLeave(); $('lapBox').hidden = false; leaveArena();")
rep("  enUI(st);\n  worldVis(st !== 'podium');", "  enUI(st);\n  mpUI(st);\n  worldVis(st !== 'podium');")
rep("function modeUpdate(dt, st) {\n", "function modeUpdate(dt, st) {\n  if (mpUpdate(dt, st)) return true;\n")
rep("'battle.v1', 'english.v1'];", "'battle.v1', 'english.v1', 'multi.v1'];")

# ---------- the public interface ----------
rep("  get englishResult() { return EN.result || null; },",
    """  get englishResult() { return EN.result || null; },
  startMultiplayer: ({ game = 'race', track, arena = 'plaza', level = 'es', difficulty = 'normal', rivals = 4, p2Char, layout = 'side' } = {}) => { // two players on one device, split screen
    if (!MP_GAME_NAME[game]) throw new RangeError('game must be race, battle or english');
    if (track !== undefined && !TRACKS.some(d => d.id === track)) throw new RangeError('track must be one of: ' + TRACKS.map(d => d.id).join(', '));
    if (!ARENA_BY[arena]) throw new RangeError('arena must be one of: ' + ARENAS.map(a => a.id).join(', '));
    if (!EN_LEVELS[level]) throw new RangeError('level must be es (elementary) or jhs (junior high)');
    if (!DIFF[difficulty]) throw new RangeError('difficulty must be easy, normal or hard');
    if (![2, 4, 6].includes(rivals)) throw new RangeError('rivals must be 2, 4 or 6');
    if (layout !== 'side' && layout !== 'stack') throw new RangeError('layout must be side or stack');
    if (p2Char !== undefined && !(CHAR_BY[p2Char] && charOwned(CHAR_BY[p2Char]))) throw new RangeError('p2Char must be an owned character id');
    setMode('race'); setDiff(difficulty); mpLoad();
    Object.assign(MP, { game, arena, level, rivals, layout, track: track || MP.track || TR.id }); if (p2Char) MP.p2Char = p2Char;
    mpStart(true); return mpSnapshot();
  },
  get multiplayer() { return MP.on ? mpSnapshot() : null; },
  get multiplayerResult() { return MP.result || null; },
  get online() { return MP_ONLINE; },""")
rep("arena: ARENA ? ARENA.id : null, english:", "arena: ARENA ? ARENA.id : null, multiplayer: MP.on ? mpSnapshot() : null, english:")

# ---------- the multiplayer code, before the loop ----------
rep("/* ---------- loop ---------- */\n", rd('mp-game.js') + """
if (window.__pinoTest) Object.assign(window.__pinoTest, { MP, MP_ONLINE, MP_KEYS, mpStart, mpOff, mpLeave, mpResults, showMultiMenu, renderMultiMenu, mpSnapshot, mpStats, mpDrive, mpRender, mpResize, mpSplitOn, mpSplitOff, mpAdapt, mpPadPoll, mpEnBox, mpEnGate, mpRaceOver, mpUpdate, mpHudTick, input, camera, sun, renderer, adaptQuality, steering });

/* ---------- loop ---------- */
""")

open(out_path, 'w').write(s)
print('wrote', out_path, len(s.encode()), 'bytes')
