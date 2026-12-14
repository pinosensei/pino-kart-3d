#!/usr/bin/env python3
"""Builds phase 14 of Pino Kart (Class Game test: lobby with garage, monster chase with a class safety bar, kart race,
rounds) from the approved New Horizon version (v13-nh-questions/index.html) plus src/class.js, src/class.css,
src/class-panels.html and src/class-sounds.js.
Usage: python3 assemble14.py v13-nh-questions/index.html out.html"""
import sys, re, os
HERE = os.path.dirname(os.path.abspath(__file__))
s = open(sys.argv[1], encoding='utf-8').read()
out_path = sys.argv[2]
rd = lambda n: open(os.path.join(HERE, 'src', n), encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        raise SystemExit('expected %d match(es), found %d for:\n%s' % (count, n, old[:300]))
    s = s.replace(old, new)
def after(old, add): rep(old, old + add)
def before(old, add): rep(old, add + old)

# ---------- head ----------
s, n = re.subn(r'<title>[^<]*</title>', '<title>Pino Kart racing demo: Class Game test</title>', s, count=1); assert n == 1
s, n = re.subn(r'(<meta name="claude:search" content=")[^"]*(")',
    r'\1A 3D cartoon kart racing game prototype built with Three.js. New Class Game test: students join a lobby with a room code and change their racer and kart while they wait, then the whole class escapes a monster by answering English questions on their own devices to fill a shared safety bar, then races, round after round. Also English Challenge with New Horizon words, Quick Race, 2 Players split screen, Battle Mode, Grand Prix, Time Trial, a kart garage and a Practice Coin shop.\2', s, count=1); assert n == 1
rep("  version: '0.13.0-nh-questions',", "  version: '0.14.0-class-test',")

# ---------- CSS and panels ----------
rep('</style>', rd('class.css') + '</style>')
before('<div class="panel wide" id="mpMenu"', rd('class-panels.html'))

# ---------- the class game's state (early, so the save and pick checks can see it) ----------
after("const $ = id => document.getElementById(id);\n", "const CL = { on: false, role: null }; // the Class Game (phase 14): see CLASS GAME near the end\n")

# ---------- mode menu ----------
rep("const MODE_ICONS = {\n", "const MODE_ICONS = {\n  monster: '<path d=\"M9 40c0-16 6-28 15-28s15 12 15 28l-4-3-3 3-4-3-4 3-4-3-4 3-3-3z\" fill=\"#8a4dff\" stroke=\"#1d2340\" stroke-width=\"3\" stroke-linejoin=\"round\"/><path d=\"M15 15l-3-8 7 5M33 15l3-8-7 5\" fill=\"#ffd23f\" stroke=\"#1d2340\" stroke-width=\"2.5\" stroke-linejoin=\"round\"/><circle cx=\"24\" cy=\"22\" r=\"4.5\" fill=\"#fff\" stroke=\"#1d2340\" stroke-width=\"2\"/><circle cx=\"24\" cy=\"22.5\" r=\"1.8\" fill=\"#ff2e63\"/><path d=\"M18 30h12l-2 3h-8z\" fill=\"#1d2340\"/>',\n")
rep("  { id: 'english', name: 'English Challenge', desc: 'Answer English questions as you race.', icon: 'abc', col: ['#9be15d', '#2f9e44'] }\n];",
    "  { id: 'english', name: 'English Challenge', desc: 'Answer English questions as you race.', icon: 'abc', col: ['#9be15d', '#2f9e44'] },\n  { id: 'class', name: 'Class Game', desc: 'Escape the monster together, then race. Test version.', icon: 'monster', col: ['#c4a5ff', '#7b3fe4'] }\n];")
rep("  else if (id === 'multi') showMultiMenu();", "  else if (id === 'multi') showMultiMenu();\n  else if (id === 'class') showClassPick();")
rep("function showModes() {\n  mpOff(); enDrop();", "function showModes() {\n  if (CL.on) clOff(false);\n  mpOff(); enDrop();")

# ---------- the frame: the class game runs instead of the race, and keeps listening while a student's garage is open ----------
rep("  if (GAR.open) { if (SHOP.on) shopPre(dt);", "  if (CL.on && (GAR.open || CS.open)) clBackground(dt);\n  if (GAR.open) { if (SHOP.on) shopPre(dt);")
rep("  else if (mode === 'race') updateRace(dt);\n  else updatePreview(dt);", "  else if (mode === 'race') { if (CL.on) clUpdate(dt); else updateRace(dt); }\n  else updatePreview(dt);")
rep("  padTex.offset.y = (padTex.offset.y - dt * 1.4) % 1;\n  for (let k = 0; k < trackFx.length; k++) trackFx[k](dt, t);\n  if (MP.split) mpRender(dt);", "  if (CL.on && CL.sunAt) { sun.position.copy(CL.sunAt).add(SUN_OFF); sun.target.position.copy(CL.sunAt); sun.target.updateMatrixWorld(); } // the teacher's screen: shadows follow the action\n  padTex.offset.y = (padTex.offset.y - dt * 1.4) % 1;\n  for (let k = 0; k < trackFx.length; k++) trackFx[k](dt, t);\n  if (MP.split) mpRender(dt);")
rep("onModeHook = (m, was) => {\n", "onModeHook = (m, was) => {\n  if (CL.on && m !== 'race') clOff(false);\n")

# ---------- students change their racer and kart in the lobby; a test tab never saves picks or opens the shop ----------
rep("function canPickChar() { return !PODIUM", "function canPickChar() { if (CL.on) return CL.role === 'student'; return !PODIUM")
rep("function saveKart() { return GarageStore.write(", "function saveKart() { if (CL.on && CL.role === 'student') return true; return GarageStore.write(")
rep("function saveCharChoice(id) {\n", "function saveCharChoice(id) {\n  if (CL.on && CL.role === 'student') return true; // a student tab keeps its picks for this game only\n")
rep("function openShop(cat, sid, mode) {\n  if (disposed) return false;\n", "function openShop(cat, sid, mode) {\n  if (disposed) return false;\n  if (CL.on) { toast('The shop is closed during the Class Game.'); return false; }\n")

# ---------- sounds ----------
rep("    select: v => {", rd('class-sounds.js') + "    select: v => {")

# ---------- the code, the API and the exit ----------
before("let frames = 0, fpsT = 0, autoT = 0, autoFrames = 0, autoDone = false;\nfunction frame() {", rd('class.js') + '\n')
after("  get englishResult() { return EN.result || null; },", "\n  get classGame() { return clState(); }, // the Class Game test: role, room, phase, round, students, safety bar")
rep("modeLeave(); SFX.close();", "modeLeave(); clOff(false); SFX.close();")
rep("window.PinoKart = PinoKartAPI;\n", "window.PinoKart = PinoKartAPI;\nclFromUrl(); // ?class=host or ?class=join&room=1234\n")

open(out_path, 'w', encoding='utf-8').write(s)
print('wrote', out_path, len(s), 'bytes')
