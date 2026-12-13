#!/usr/bin/env python3
"""Builds the Battle Mode version (phase 10) of Pino Kart from the approved shop version
(v9-shop/index.html) plus src/battle-*.js, src/battle.css and src/battle-*.html.
Usage: python3 assemble10.py v9-shop/index.html out.html"""
import sys, re, os
HERE = os.path.dirname(os.path.abspath(__file__))
s = open(sys.argv[1]).read()
out_path = sys.argv[2]
rd = lambda n: open(os.path.join(HERE, 'src', n)).read()
CORE = rd('battle-arenas.js') + '\n' + rd('battle-game.js')

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        raise SystemExit('expected %d match(es), found %d for:\n%s' % (count, n, old[:300]))
    s = s.replace(old, new)

def after(old, add): rep(old, old + add)

# ---------- head ----------
s, n = re.subn(r'<title>[^<]*</title>', '<title>Pino Kart racing demo: Battle Mode</title>', s, count=1); assert n == 1
s, n = re.subn(r'(<meta name="claude:search" content=")[^"]*(")',
           r'\1A 3D cartoon kart racing game prototype built with Three.js. Battle Mode: pop rival karts\' balloons with items in three original arenas (a town plaza, a neon dome and a snow fort), with Easy, Normal and Hard AI and a 3 minute timer. Also Quick Race, Grand Prix, Time Trial and Free Drive on seven original tracks, plus a kart garage and a Practice Coin shop.\2', s, count=1); assert n == 1

# ---------- CSS and HTML ----------
rep('</style>', rd('battle.css') + '</style>')
rep('  <button id="resetBtn"', rd('battle-hud.html') + '  <button id="resetBtn"')
rep('<div class="pill coins" id="coinBox"', rd('battle-ihud.html').strip() + '<div class="pill coins" id="coinBox"')
rep('<div class="tdelta" id="ttDelta"', rd('battle-panels.html') + '<div class="tdelta" id="ttDelta"')

# ---------- sounds ----------
rep("    select: v => {", rd('battle-sounds.js') + "    select: v => {")

# ---------- an arena has no road: the track helpers ask the arena instead ----------
rep('let OFF = [0, 0];', 'let OFF = [0, 0], ARENA = null;')
after('function nearestIdx(x, z, from = -1, win = 30) {', '\n  if (ARENA) return arenaIdx(x, z);')
rep('const offroad = s.offroad = Math.abs(lat)', 'const offroad = s.offroad = !ARENA && Math.abs(lat)')
after('function keepOnTrack(s, dt) {', '\n  if (ARENA) return arenaKeep(s, dt);')
after('function backOnRoad() {', '\n  if (ARENA) { if (!(player.bt && player.bt.out)) arenaRespawn(); return; }\n ')
after('function wallBounce(o) {', '\n  if (ARENA) return arenaBounce(o);')
after('function loadTrack(id) {', '\n  if (ARENA) arenaOff();')

# ---------- items: balloons pop on a hit; arena odds and targets ----------
rep("  charHit(r);\n  return 'hit';", "  if (ARENA && mode === 'race' && RM.kind === 'battle') battleHit(r, kind, from, label);\n  charHit(r);\n  return 'hit';")
after('function oddsFor(r) {', '\n  if (ARENA) return battleOdds(r);')
rep("tg = id === 'rocket' ? nextAhead(r) : leaderOther(r);", "tg = ARENA ? battleTarget(r, id) : id === 'rocket' ? nextAhead(r) : leaderOther(r);")
after("o.life = tg ? (id === 'rocket' ? 10 : 15) : 3.5;", " if (ARENA) { o.direct = !!tg; o.life = tg ? (id === 'rocket' ? 6 : 8) : 2.5; }")
rep("tgs = racers.filter(x => x !== r && progressOf(x) > pr);", "tgs = ARENA ? battleAhead(r, 45) : racers.filter(x => x !== r && progressOf(x) > pr);")
after('function rankRacers() {', "\n  if (ARENA && mode === 'race') { battleRank(); return; }")
after('function drawMini() {', '\n  if (ARENA) { drawArenaMini(); return; }')

# ---------- the mode menu and states ----------
rep("const PICK_STATES = new Set(['off', 'menu', 'modes', 'cups', 'ttmenu', 'results', 'ttres']);",
    "const PICK_STATES = new Set(['off', 'menu', 'modes', 'cups', 'ttmenu', 'results', 'ttres', 'bmenu', 'bres']);")
rep("const MODE_STATES = new Set(['modes', 'cups', 'ttmenu', 'flyover', 'podium', 'gpres', 'ttres']);",
    "const MODE_STATES = new Set(['modes', 'cups', 'ttmenu', 'flyover', 'podium', 'gpres', 'ttres', 'bmenu', 'bres']);")
after('function modeUpdate(dt, st) {', "\n  if (RM.kind === 'battle' && battleUpdate(dt, st)) return true;")
rep("  worldVis(st !== 'podium');\n}", "  battleUI(st);\n  worldVis(st !== 'podium');\n}")
rep("  $('coinBox').hidden = false; worldVis(true);",
    "  for (const id of ['bMenu', 'bRes', 'bBox', 'balBox']) $(id).hidden = true; $('lapBox').hidden = false; leaveArena();\n  $('coinBox').hidden = false; worldVis(true);")
after('function showModes() {', '\n  if (ARENA) leaveArena();')
rep("  if (RM.kind === 'tt') { setupSolo(); return; }", "  if (ARENA) leaveArena();\n  if (RM.kind === 'tt') { setupSolo(); return; }")
rep("  else if (id === 'free')", "  else if (id === 'battle') showBattleMenu();\n  else if (id === 'free')")
rep("desc: 'Pop balloons in an arena.', icon: 'balloon', col: ['#ff8fc8', '#c2387a'], soon: true },",
    "desc: 'Pop balloons in three arenas.', icon: 'balloon', col: ['#ff8fc8', '#c2387a'] },")
rep("'tt.v1', 'prefs.v1'];", "'tt.v1', 'prefs.v1', 'battle.v1'];")
rep("(st === 'cups' || st === 'ttmenu' || st === 'menu')", "(st === 'cups' || st === 'ttmenu' || st === 'menu' || st === 'bmenu')")

# ---------- the game's API for the dashboard ----------
rep("version: '0.9.0-shop',", "version: '0.10.0-battle',")
rep("  get modes() {", """  startBattle: (arena = 'plaza', difficulty = 'normal', { rivals = 5 } = {}) => {
    if (!ARENA_BY[arena]) throw new RangeError('arena must be one of: ' + ARENAS.map(a => a.id).join(', '));
    if (!DIFF[difficulty]) throw new RangeError('difficulty must be easy, normal or hard');
    if (![3, 5, 7].includes(rivals)) throw new RangeError('rivals must be 3, 5 or 7');
    setMode('race'); setDiff(difficulty); clearGhost(); RM.kind = 'battle'; RM.tt = null; RM.gp = null;
    BT.sel = arena; BT.rivals = rivals;
    if (ARENA !== ARENA_BY[arena]) buildArena(ARENA_BY[arena]);
    beginBattle();
  },
  get arenas() { return ARENAS.map(a => Object.freeze({ id: a.id, name: a.name })); },
  get modes() {""")
rep("gameMode: mode === 'race' ? RM.kind : null,", "gameMode: mode === 'race' ? RM.kind : null, arena: ARENA ? ARENA.id : null,")

# ---------- the battle code goes after the shop ----------
rep("/* ---------- loop ---------- */\n", CORE + """
if (window.__pinoTest) Object.assign(window.__pinoTest, { arenaNow: () => ARENA, ARENAS, ARENA_BY, BT, buildArena, arenaOff, leaveArena, arenaIdx, showBattleMenu, startBattleFromMenu, beginBattle, battleHit, knockOut, battleRank, battleOdds, battleTarget, showBattleResults, battleStats, pickArena, setRivals, balloonCount: () => BAL.list.length });

/* ---------- loop ---------- */
""")

open(out_path, 'w').write(s)
print('wrote', out_path, len(s), 'chars')
