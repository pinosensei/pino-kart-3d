#!/usr/bin/env python3
"""Builds phase 17 of Pino Kart (English Battle, Phase 1: Solo against computer karts) from the Class Game test
(v16-class-catch/index.html) plus src/ebattle.js, src/ebattle.css and src/ebattle-panels.html.
Classic Battle (balloons, item boxes), races, English Challenge, 2 Players and the Class Game test are left as they were:
every English Battle hook checks EBX() first, and EBX() is false outside English Battle.
Usage: python3 assemble17.py v16-class-catch/index.html out.html"""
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
s, n = re.subn(r'<title>[^<]*</title>', '<title>Pino Kart racing demo: English Battle</title>', s, count=1); assert n == 1
s, n = re.subn(r'(<meta name="claude:search" content=")[^"]*(")',
    r'\1A 3D cartoon kart racing game prototype built with Three.js. New English Battle: drive free in a battle arena, drive into blue, purple and golden question crystals, answer English questions from your grade and units (New Horizon or elementary topics), pick a Shield, Repair, Magnet, Freeze, Lightning, Super Star and more, keep your 3 hearts and score the most points. Also Classic Battle with balloons, the Class Game test, English Challenge, Quick Race, 2 Players split screen, Grand Prix, Time Trial, a kart garage and a Practice Coin shop.\2', s, count=1); assert n == 1
rep("  version: '0.16.0-class-catch',", "  version: '0.17.0-english-battle',")

# ---------- CSS and panels ----------
rep('</style>', rd('ebattle.css') + '</style>')
before('<div class="panel wide" id="mpMenu"', rd('ebattle-panels.html'))

# ---------- English Battle's state (early, so hooks that run before the code below can read EB.on) ----------
after("const CL = { on: false, role: null }; // the Class Game (phase 14): see CLASS GAME near the end\n",
      "const EB = { on: false, dur: 180, qt: 20, deck: [], crystals: [], card: null, goldT: 0, hud: '', hp: -1, hintT: 0, auto: null, result: null, run: null, built: false, world: null }; // English Battle (phase 17): see ENGLISH BATTLE near the end\n"
      "function EBX() { return EB.on && RM.kind === 'battle' && !!ARENA && mode === 'race' && !MP.on && !CL.on; }\n"
      "function ebMenuOn() { return EB.on && !MP.on && !CL.on; }\n")

# ---------- mode menu: Classic Battle keeps its card (new name), English Battle gets its own ----------
rep("const MODE_ICONS = {\n", "const MODE_ICONS = {\n  crystal: '<path d=\"M24 5l12 15-12 23-12-23z\" fill=\"#7dd3fc\" stroke=\"#1d2340\" stroke-width=\"3\" stroke-linejoin=\"round\"/><path d=\"M12 20h24M24 5l-5 15 5 23 5-23z\" fill=\"#a855f7\" fill-opacity=\".55\" stroke=\"#1d2340\" stroke-width=\"2\" stroke-linejoin=\"round\"/><path d=\"M33 30l3 3M38 26h5M36 21l4-3\" stroke=\"#ffc531\" stroke-width=\"3\" stroke-linecap=\"round\"/>',\n")
rep("  { id: 'battle', name: 'Battle Mode', desc: 'Pop balloons in three arenas.', icon: 'balloon', col: ['#ff8fc8', '#c2387a'] },",
    "  { id: 'battle', name: 'Classic Battle', desc: 'Pop balloons in three arenas. No questions.', icon: 'balloon', col: ['#ff8fc8', '#c2387a'] },\n"
    "  { id: 'ebattle', name: 'English Battle', desc: 'Answer English questions to win battle items.', icon: 'crystal', col: ['#7dd3fc', '#7c3aed'] },")
rep("  else if (id === 'battle') showBattleMenu();", "  else if (id === 'battle') showBattleMenu();\n  else if (id === 'ebattle') showEBattleMenu();")
rep("function showModes() {\n  if (CL.on) clOff(false);\n  mpOff(); enDrop();", "function showModes() {\n  if (CL.on) clOff(false);\n  mpOff(); enDrop(); ebClose();")
rep('<h2 id="bmTitle">Battle Mode</h2>', '<h2 id="bmTitle">Classic Battle</h2>')
rep("function showBattleMenu() {\n  clearGhost(); RM.kind = 'battle';", "function showBattleMenu() {\n  EB.on = false; clearGhost(); RM.kind = 'battle';")

# ---------- the shared question picker can live in the English Battle menu too ----------
rep("  const el = $('eNH'), slot = $('mpNHSlot'), home = $('eMenu');", "  const el = $('eNH'), slot = $('mpNHSlot'), home = $('eVoiceRow').parentNode || $('eMenu'); // eVoiceRow moves with the picker into English Battle")
rep("const nhRerender = () => race.state === 'mmenu' ? nhMpNote() : renderEnglishMenu();",
    "const nhRerender = () => race.state === 'mmenu' ? nhMpNote() : race.state === 'bmenu' && ebMenuOn() ? ebRenderMenu() : renderEnglishMenu();")
rep("function enSetLevel(l) { if (!EN_LEVELS[l]) return; if (EN.level !== l) { EN.level = l; EN.topic = 'all'; } renderEnglishMenu(); }",
    "function enSetLevel(l) { if (!EN_LEVELS[l]) return; if (EN.level !== l) { EN.level = l; EN.topic = 'all'; } if (race.state === 'bmenu' && ebMenuOn()) ebRenderMenu(); else renderEnglishMenu(); }")
rep("function showEnglishMenu() {\n  if (ARENA) leaveArena();", "function showEnglishMenu() {\n  ebQHost(false);\n  if (ARENA) leaveArena();")

# ---------- battle hooks ----------
rep("  for (const b of boxes) { b.state = 'up'; b.spawn = 1; }\n  Object.assign(race, { time: 0, cd: 3, lastN: 0, introT: 0, finishT: 0, pressAt: null, lapTxt: '', firstDone: false, musicT: 0 });\n  Object.assign(BT, { spect: null, spectT: 0, endT: 0, beepN: 0, winner: null, cut: false, hud: '', bal: -1, due: [], result: null });\n  battleRank();",
    "  for (const b of boxes) { b.state = 'up'; b.spawn = 1; }\n  Object.assign(race, { time: 0, cd: 3, lastN: 0, introT: 0, finishT: 0, pressAt: null, lapTxt: '', firstDone: false, musicT: 0 });\n  Object.assign(BT, { spect: null, spectT: 0, endT: 0, beepN: 0, winner: null, cut: false, hud: '', bal: -1, due: [], result: null });\n  if (EBX()) ebBegin(); else if (EB.world) EB.world.visible = false;\n  battleRank();")
rep("  if (race.state !== 'racing' || !r.bt || r.bt.out || (kind !== 'spin' && kind !== 'boom')) return;\n",
    "  if (race.state !== 'racing' || !r.bt || r.bt.out || (kind !== 'spin' && kind !== 'boom')) return;\n  if (EBX()) { ebHit(r, kind, from, label); return; } // English Battle: hearts, not balloons\n")
rep("function battleRank() {\n", "function battleRank() {\n  if (EBX()) { ebRank(); return; }\n")
rep("const battleAlive = () => BT.field.filter(r => !r.bt.out);", "const battleAlive = () => BT.field.filter(r => !r.bt.out && !(EBX() && ebAnswering(r))); // English Battle: a kart in its answer bubble is left alone")
rep("  if (!r.item && !r.rolling && !r.pending) { // fetch an item box", "  if (!r.item && !r.rolling && !r.pending && !(EBX() && ebGoal(r))) { // fetch an item box (English Battle: a crystal)")
rep("  if (race.state !== 'racing' || r.bt.out || race.time < a.start) return c;", "  if (race.state !== 'racing' || r.bt.out || race.time < a.start || (EBX() && ebBusy(r))) return c;")
rep("    default: go = true;\n  }\n  if (go || a.itemT > 22) useHeld(r);", "    default: go = true;\n  }\n  if (EBX() && EB_NEW.has(r.item)) go = ebAIGo(r, nd);\n  if (go || a.itemT > 22) useHeld(r);")
rep("    if (race.autoplay || st === 'finish') battleDrive(player, dt, pIn); else playerInput(pIn);\n    stepKart(player, pIn, dt);",
    "    if (race.autoplay || st === 'finish') battleDrive(player, dt, pIn); else playerInput(pIn);\n    if (EBX() && ebBusy(player)) ebHold(player, pIn); // answering or frozen: the kart waits\n    stepKart(player, pIn, dt);")
rep("  updateItems(dt);\n  flushOuts();", "  updateItems(dt);\n  if (EBX()) ebUpdate(dt);\n  flushOuts();")
rep("  if (race.state === 'racing') {\n    const left = battleAlive().length;", "  if (EBX() && race.state === 'racing') { if (race.time >= EB.dur) endBattle('time'); } // English Battle: the clock decides, with respawns\n  else if (race.state === 'racing') {\n    const left = battleAlive().length;")
rep("function endBattle(why) {\n  battleRank();", "function endBattle(why) {\n  if (EBX()) { ebEnd(why); return; }\n  battleRank();")
rep("function battleHud(force) {\n", "function battleHud(force) {\n  if (EBX()) { ebHud(force); return; }\n")
rep("  for (const bx of boxes) if (bx.state === 'up') { g.beginPath(); g.arc(c + bx.p.x * k, c + bx.p.z * k, 4, 0, TAU); g.fillStyle = '#ffd23f'; g.fill(); }\n",
    "  for (const bx of boxes) if (bx.state === 'up') { g.beginPath(); g.arc(c + bx.p.x * k, c + bx.p.z * k, 4, 0, TAU); g.fillStyle = '#ffd23f'; g.fill(); }\n  if (EBX()) ebMini(g, c, k);\n")
rep("function showBattleResults() {\n", "function showBattleResults() {\n  if (EBX()) { ebResults(); return; }\n")
rep("  $('bMenu').hidden = st !== 'bmenu'; $('bRes').hidden = st !== 'bres';", "  $('bMenu').hidden = st !== 'bmenu' || ebMenuOn(); $('bRes').hidden = st !== 'bres' || ebMenuOn(); ebUI(st, bt, driving);")

# ---------- item hooks ----------
rep("  if (F.ghost > 0 || F.grace > 0) return 'pass';", "  if (F.ghost > 0 || F.grace > 0 || (EBX() && ebSafe(r))) return 'pass';")
rep("    F.shield = 0; iv1.copy(r.s.pos).setY(1);", "    F.shield = 0; if (EBX()) ebBlock(r, from); iv1.copy(r.s.pos).setY(1);")
rep("toast('Your Shockwave stopped ' + (label ? 'the ' + label : 'the attack') + '!'); else if (from && from.isPlayer) toast(r.name + \"'s Shockwave stopped your \" + (label || 'attack'));",
    "toast('Your ' + (EBX() ? 'Shield' : 'Shockwave') + ' stopped ' + (label ? 'the ' + label : 'the attack') + '!'); else if (from && from.isPlayer) toast(r.name + \"'s \" + (EBX() ? 'Shield' : 'Shockwave') + ' stopped your ' + (label || 'attack'));")
rep("  if (EN.ask && (r.isPlayer || r.human)) return false;\n", "  if (EN.ask && (r.isPlayer || r.human)) return false;\n  if (EBX() && ebBusy(r)) return false; // no attacks from inside the answer bubble\n")
rep("function useItem(r, id) {\n  const it = ITEM[id], F = r.fx, pos = r.s.pos;\n", "function useItem(r, id) {\n  if (EBX() && ebUse(r, id)) return; // English Battle's own items\n  const it = ITEM[id], F = r.fx, pos = r.s.pos;\n")
rep("      F.ghost = 6; sfxAt('ghost', pos);\n      const vs = racers.filter(x => x !== r && x.item && !x.rolling);",
    "      F.ghost = EBX() ? 4 : 6; sfxAt('ghost', pos);\n      const vs = EBX() ? [] : racers.filter(x => x !== r && x.item && !x.rolling); // English Battle: invisible only, no item stealing")
rep("      } else if (r.isPlayer) toast('Ghost Mode: nobody had an item to take');", "      } else if (r.isPlayer) toast(EBX() ? 'Ghost: invisible for 4 seconds' : 'Ghost Mode: nobody had an item to take');")

# ---------- the public API: startBattle stays Classic Battle; startEnglishBattle starts the new mode ----------
rep("    setMode('race'); setDiff(difficulty); clearGhost(); RM.kind = 'battle'; RM.tt = null; RM.gp = null;\n    BT.sel = arena; BT.rivals = rivals;\n    if (ARENA !== ARENA_BY[arena]) buildArena(ARENA_BY[arena]);\n    beginBattle();\n  },",
    "    setMode('race'); setDiff(difficulty); clearGhost(); RM.kind = 'battle'; RM.tt = null; RM.gp = null; EB.on = false;\n    BT.sel = arena; BT.rivals = rivals;\n    if (ARENA !== ARENA_BY[arena]) buildArena(ARENA_BY[arena]);\n    beginBattle();\n  },\n"
    "  startEnglishBattle: (arena = 'plaza', difficulty = 'normal', { rivals = 5, minutes = 3, answerTime = 20, level = 'es', topic = 'all', book, units, kind } = {}) => { // English Battle, solo against computer karts\n"
    "    if (!ARENA_BY[arena]) throw new RangeError('arena must be one of: ' + ARENAS.map(a => a.id).join(', '));\n"
    "    if (!DIFF[difficulty]) throw new RangeError('difficulty must be easy, normal or hard');\n"
    "    if (![3, 5, 7].includes(rivals)) throw new RangeError('rivals must be 3, 5 or 7');\n"
    "    if (![3, 5, 7].includes(minutes)) throw new RangeError('minutes must be 3, 5 or 7');\n"
    "    if (![0, 10, 20].includes(answerTime)) throw new RangeError('answerTime must be 10, 20 or 0 (no limit)');\n"
    "    if (!EN_LEVELS[level]) throw new RangeError('level must be es (elementary), jhs (junior high) or nh (New Horizon)');\n"
    "    if (level === 'nh') { nhApiSel(book, units, kind); topic = 'all'; }\n"
    "    const pk = enPacks().find(p => p.id === topic);\n"
    "    if (topic !== 'all' && !(pk && pk.level === level)) throw new RangeError('topic must be all or a ' + level + ' pack id from englishPacks');\n"
    "    setMode('race'); setDiff(difficulty); clearGhost(); RM.kind = 'battle'; RM.tt = null; RM.gp = null; enDrop();\n"
    "    EB.on = true; EB.dur = minutes * 60; EB.qt = answerTime; EN.level = level; EN.topic = topic; EN.ready = true;\n"
    "    BT.sel = arena; BT.rivals = rivals;\n"
    "    if (ARENA !== ARENA_BY[arena]) buildArena(ARENA_BY[arena]);\n"
    "    beginBattle();\n"
    "  },")
rep("  get state() { return { mode, race: race.state, gameMode: mode === 'race' ? RM.kind : null,", "  get state() { return { mode, race: race.state, gameMode: mode === 'race' ? (EBX() ? 'ebattle' : RM.kind) : null,")

# ---------- the English Battle code ----------
before("let frames = 0, fpsT = 0, autoT = 0, autoFrames = 0, autoDone = false;\nfunction frame() {", rd('ebattle.js') + '\n')

open(out_path, 'w', encoding='utf-8').write(s)
print('wrote', out_path, len(s))
