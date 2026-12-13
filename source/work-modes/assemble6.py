#!/usr/bin/env python3
"""Builds the modes version (phase 6) of Pino Kart from the approved seven-track version
(v5-tracks/index.html) plus src/modes.js, src/modes.css and src/modes.html.
Usage: python3 assemble6.py v5-tracks/index.html out.html"""
import sys, re, os
HERE = os.path.dirname(os.path.abspath(__file__))
s = open(sys.argv[1]).read()
out_path = sys.argv[2]
rd = lambda n: open(os.path.join(HERE, 'src', n)).read()
JS, CSS, HTML = rd('modes.js'), rd('modes.css'), rd('modes.html')

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        raise SystemExit('expected %d match(es), found %d for:\n%s' % (count, n, old[:300]))
    s = s.replace(old, new)

# ---------- head ----------
rep('<title>Pino Kart racing demo: seven tracks</title>', '<title>Pino Kart racing demo: Grand Prix and Time Trial</title>')
s = re.sub(r'(<meta name="claude:search" content=")[^"]*(")',
           r'\1A 3D cartoon kart racing game prototype built with Three.js. Choose Quick Race, Grand Prix, Time Trial or Free Drive on seven original tracks. Grand Prix runs the Sunshine Cup and Adventure Cup over four races with points, standings and a podium with trophies. Time Trial races your saved ghost with lap splits and records kept on the device.\2', s, count=1)

# ---------- CSS and HTML ----------
rep('</style>', CSS + '</style>')
rep('<button id="trackBtn" title="Choose another track (T)" hidden>Track</button>',
    '<button id="trackBtn" title="Choose another track (T)" hidden>Track</button>\n'
    '  <div class="pill ttbox" id="ttBox" hidden><b id="ttLap">Lap 0:00.00</b><small id="ttBest"></small><small id="ttRecT"></small></div>\n'
    '  <button id="ghostBtn" title="Show or hide your ghost (G)" aria-pressed="true" hidden>Ghost: On</button>\n'
    '  <button id="restartBtn" title="Start the time trial again (Backspace)" hidden>Restart</button>')
rep('<div class="pill coins" id="coinBox" title="Race coins"><img id="coinIco" alt="Coins"><b id="coins">0</b></div>',
    '<div class="pill coins" id="coinBox" title="Race coins"><img id="coinIco" alt="Coins"><b id="coins">0</b></div><div class="pill gptag" id="gpTag" hidden></div>')
rep('<div class="row"><button type="button" class="go" id="startRace">Start Race</button></div>',
    '<div class="row"><button type="button" class="go" id="startRace">Start Race</button><button type="button" id="rmBack">All modes</button></div>')
rep('<p class="note">Practice race: coins and results are not saved to student accounts yet.</p>\n  <div class="row"><button type="button" class="go" id="againBtn">Race Again</button><button type="button" id="menuBtn">Return to Menu</button></div>',
    '<p class="note">Practice race: coins are kept on this device only and are not saved to student accounts.</p>\n  <div class="row"><button type="button" class="go" id="againBtn">Race Again</button><button type="button" id="menuBtn">Return to Menu</button><button type="button" id="resModes">All modes</button></div>')
rep('<div class="pop" id="pop" aria-live="polite"></div>', HTML + '<div class="pop" id="pop" aria-live="polite"></div>')

# ---------- sounds ----------
rep("    cheer: v => {", """    fanfare: v => [[523, 0, .16], [659, .16, .16], [784, .32, .16], [1047, .48, .42], [784, .9, .13], [1047, 1.03, .85]].forEach(([f, a, d]) => { tone('square', f, f, d, .09 * v, a); tone('triangle', f * 1.5, f * 1.5, d, .05 * v, a); tone('sine', f / 2, f / 2, d, .08 * v, a); }),
    drumroll: v => { for (let k = 0; k < 24; k++) noise(.06, (.07 + k * .008) * v, 'bandpass', 320, 260, k * .065, 1.2, .003); noise(.5, .32 * v, 'lowpass', 1800, 120, 1.6, .8, .003); },
    record: v => { [659, 784, 988, 1319, 1568].forEach((f, k) => tone('triangle', f, f, .14, .15 * v, k * .07)); tone('sine', 1568, 2093, .6, .12 * v, .38); noise(.8, .14 * v, 'highpass', 3000, 6000, .35, .7, .05); },
    whoosh: v => noise(.8, .28 * v, 'bandpass', 300, 2200, 0, 1.4, .2),
    cheer: v => {""")

# ---------- race state ----------
rep("const steering = () => mode === 'drive' || (mode === 'race' && race.state !== 'menu' && race.state !== 'results' && race.state !== 'off');",
    "const DRIVE_STATES = new Set(['intro', 'countdown', 'racing', 'finish']); // the states where you can steer\n"
    "const steering = () => mode === 'drive' || (mode === 'race' && DRIVE_STATES.has(race.state));")
rep("""function setupGrid() {
  buildRacers();""", """function setupGrid() {
  if (RM.kind === 'tt') { setupSolo(); return; } // Time Trial: no racers are loaded at all
  buildRacers();""")
rep("""  const slots = [0, 1, 2, 3, 4, 5, 6].sort(() => Math.random() - .5);
  aiRacers.forEach((r, k) => resetRacer(r, -(6 + slots[k] * 4.4), slots[k] % 2 ? 3 : -3));
  if (player.rolling) clearTimeout(rollTimer);
  resetRacer(player, -(6 + 7 * 4.4), 3);""", """  const plan = gridPlan(), slots = plan ? plan.ai : [0, 1, 2, 3, 4, 5, 6].sort(() => Math.random() - .5), ps = plan ? plan.ps : 7; // Grand Prix: reverse championship order after race 1
  aiRacers.forEach((r, k) => resetRacer(r, -(6 + slots[k] * 4.4), slots[k] % 2 ? 3 : -3));
  if (player.rolling) clearTimeout(rollTimer);
  resetRacer(player, -(6 + ps * 4.4), ps % 2 ? 3 : -3);""")
rep("""  camOverride = st === 'menu' || st === 'intro' || st === 'finish' || st === 'results';
}""", """  camOverride = st === 'menu' || st === 'intro' || st === 'finish' || st === 'results';
  modeUI(st);
}""")
rep("  if (pick) { openTracks('race'); return; }", "  if (pick) { openTracksFrom('race', 'modes'); return; }")
rep("""function leaveRace() {
  race.state = 'off';""", """function leaveRace() {
  modeLeave();
  race.state = 'off';""")
rep("  if (m === 'race') showMenu(true);", "  if (m === 'race') showModes();")
rep("document.querySelectorAll('#diffSeg button')", "document.querySelectorAll('.seg button[data-d]')", 2)

# ---------- laps, finish, results ----------
rep("""    r.cp++;
    if (r.cp > 0 && r.cp % CP === 0) {""", """    r.cp++; cpHook(r);
    if (r.cp > 0 && r.cp % CP === 0) {""")
rep("if (r.isPlayer && !race.autoplay && saveBest(TR.id, lt)) r.newBest = true;",
    "if (r.isPlayer && !race.autoplay && RM.kind !== 'tt' && saveBest(TR.id, lt)) r.newBest = true; // Time Trial laps have their own records")
rep("""function onFinish(r) {
  logEvent(""", """function onFinish(r) {
  if (r.isPlayer && RM.kind === 'tt') { ttFinish(); return; }
  logEvent(""")
rep("""function showResults() {
  race.state = 'results';""", """function showResults() {
  if (RM.kind === 'tt') { ttResults(); return; }
  race.state = 'results';""")
rep("""  const mine = rows.findIndex(x => x.r === player) + 1;
""", """  const mine = rows.findIndex(x => x.r === player) + 1;
  if (RM.kind === 'gp' && RM.gp) { gpRaceDone(rows, mine); return; }
  bankCoins(player.coins); // practice coins: this device only
""")
rep("Host.call('reportRaceResult', Object.freeze({ practice: true, track: TR.id,", "Host.call('reportRaceResult', Object.freeze({ practice: true, mode: 'quickRace', track: TR.id,")

# ---------- items and coins in Time Trial ----------
rep("""function boxesCollide() {
""", """function boxesCollide() {
  if (RM.kind === 'tt' && mode === 'race') return; // no item boxes in Time Trial
""")
rep("""function collectCoins(dt) {
""", """function collectCoins(dt) {
  if (RM.kind === 'tt' && mode === 'race') return;
""")

# ---------- minimap, update loop ----------
rep("""  g.clearRect(0, 0, w, w); g.drawImage(miniBase, 0, 0);
""", """  g.clearRect(0, 0, w, w); g.drawImage(miniBase, 0, 0); drawMiniExtra(g);
""")
rep("""function updateRace(dt) {
  const st = race.state;
""", """function updateRace(dt) {
  const st = race.state;
  if (modeUpdate(dt, st)) return;
""")
rep("""  if (race.state === 'finish') { race.finishT += dt; if (race.finishT > 6.5 || (race.finishT > 3.5 && racers.every(r => r.done))) showResults(); }
}""", """  if (race.state === 'finish') { race.finishT += dt; if (race.finishT > 6.5 || (race.finishT > 3.5 && racers.every(r => r.done))) showResults(); }
  modeFrame(dt);
}""")

# ---------- track picker ----------
rep("const trackUI = { open: false, purpose: 'race', sel: 'circuit' };", "const trackUI = { open: false, purpose: 'race', sel: 'circuit', from: null };")
rep("""<small class="best">' + (bl ? 'Best lap ' + fmt(bl) : 'No best lap yet') + '</small>""", """<small class="best">' + cardBest(def, bl) + '</small>""")
rep("$('tmGo').textContent = trackUI.purpose === 'race' ? 'Next: choose difficulty' : 'Drive on ' + def.name;",
    "$('tmGo').textContent = trackUI.purpose === 'race' ? 'Next: choose difficulty' : trackUI.purpose === 'tt' ? 'Next: time trial on ' + def.name : 'Drive on ' + def.name;")
rep("""  $('tmBack').textContent = purpose === 'race' ? 'Back' : 'Cancel';
  $('tmSub').textContent = purpose === 'race' ? 'Pick where to race. Your best lap on each track is saved on this device only.' : 'Pick a track to drive on. Your best lap on each track is saved on this device only.';""",
    """  $('tmBack').textContent = purpose === 'drive' ? 'Cancel' : 'Back';
  $('tmSub').textContent = purpose === 'race' ? 'Pick where to race. Your best lap on each track is saved on this device only.' : purpose === 'tt' ? 'Pick a track for your time trial. Records and ghosts are saved on this device only.' : 'Pick a track to drive on. Your best lap on each track is saved on this device only.';""")
rep("""function closeTracks() {
  if (!trackUI.open) return;
  trackUI.open = false; $('trackMenu').hidden = true;
  if (mode === 'race' && race.state === 'menu') { raceUI('menu'); renderTrackSummary(); setTimeout(() => $('startRace').focus({ preventScroll: true }), 50); }""",
    """function closeTracks(ok) {
  if (!trackUI.open) return;
  trackUI.open = false; $('trackMenu').hidden = true;
  if (mode === 'race') afterTracks(!!ok);""")
rep("  if (TR && id === TR.id) { closeTracks(); return; }", "  if (TR && id === TR.id) { closeTracks(true); return; }")
rep("loadTrack(id); closeTracks(); toast(def.name + ' is ready');", "loadTrack(id); closeTracks(true); toast(def.name + ' is ready');")
rep("$('rmTBtn').onclick = () => openTracks('race');", "$('rmTBtn').onclick = () => openTracksFrom('race', 'menu');")

# ---------- integration interface ----------
rep("  SFX.close(); controls.dispose(); clearAI(); disposeTemplate();", "  modeLeave(); SFX.close(); controls.dispose(); clearAI(); disposeTemplate();")
rep("  version: '0.5.0-tracks',", "  version: '0.6.0-modes',")
rep("""  exit: () => disposeGame(),
  get state() { return { mode, race: race.state, difficulty: race.diff, track: TR && TR.id, quality, connected: Host.live }; }""",
    """  startGrandPrix: (cup = 'sunshine', difficulty = 'normal') => {
    if (!CUP_BY[cup]) throw new RangeError('cup must be one of: ' + CUPS.map(c => c.id).join(', '));
    if (!DIFF[difficulty]) throw new RangeError('difficulty must be easy, normal or hard');
    setMode('race'); startCup(cup, difficulty);
  },
  startTimeTrial: (track, { ghost } = {}) => {
    if (track !== undefined && !TRACKS.some(d => d.id === track)) throw new RangeError('track must be one of: ' + TRACKS.map(d => d.id).join(', '));
    setMode('race'); clearGhost(); RM.kind = 'tt';
    if (ghost !== undefined) setPref('ghost', !!ghost);
    if (track && track !== TR.id) loadTrack(track);
    beginRace();
  },
  get modes() { return MODES.map(m => Object.freeze({ id: m.id, name: m.name, available: !m.soon })); },
  get cups() { return CUPS.map(c => Object.freeze({ id: c.id, name: c.name, tracks: c.tracks.slice(), points: (c.points || CUP_POINTS).slice() })); },
  get records() { const a = ttRecords(), o = {}; for (const k in a) { const r = a[k]; if (r && r.sig === TT_SIG) o[r.track] = Object.freeze({ total: r.total, bestLap: r.bestLap, laps: (r.laps || []).slice(), date: r.date, hasGhost: !!r.ghost }); } return o; },
  exit: () => disposeGame(),
  get state() { return { mode, race: race.state, gameMode: mode === 'race' ? RM.kind : null, cup: RM.gp ? RM.gp.cup : null, round: RM.gp ? RM.gp.round : null, difficulty: race.diff, track: TR && TR.id, quality, connected: Host.live }; }""")

# ---------- modes code, test hooks ----------
rep("/* ---------- controls: E key, tablet item button, item test panel ---------- */", JS + "\n/* ---------- controls: E key, tablet item button, item test panel ---------- */")
rep("/* ---------- loop ---------- */", """Object.assign(window.__pinoTest, { RM, MODES, CUPS, CUP_POINTS, PracticeStore, showModes, pickMode, showCups, startCup, resumeCup, gpNext, gpRanking, cmpStanding, newStanding, gridPlan, skipFly,
  startPodium, endPodium, podium: () => PODIUM, showTTMenu, ttRestart, toggleGhost, ghost: () => GHOST, encodeGhost, decodeGhost, ttRecord, ttRecords, TT_SIG, wallet, worldVis,
  sceneStats: () => { const g = new Set(), m = new Set(), t = new Set(); scene.traverse(o => { if (o.geometry) g.add(o.geometry); for (const x of [].concat(o.material || [])) { m.add(x); for (const k in x) if (x[k] && x[k].isTexture) t.add(x[k]); } }); return { geometries: g.size, materials: m.size, textures: t.size, objects: (() => { let n = 0; scene.traverse(() => n++); return n; })() }; } });

/* ---------- loop ---------- */""")

open(out_path, 'w').write(s)
print('wrote', out_path, len(s), 'bytes,', s.count('\n') + 1, 'lines')
