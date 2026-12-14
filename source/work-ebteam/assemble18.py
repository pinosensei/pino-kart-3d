#!/usr/bin/env python3
"""Builds phase 18 of Pino Kart (English Battle, Phase 2: Team English Battle and 2 players on one device)
from phase 17 (v17-english-battle/index.html). The phase 17 English Battle files (work-ebattle/src) are swapped
for the phase 18 ones (work-ebteam/src), then a few small hooks are added:
  - EBX() and ebMenuOn() also allow a 2-player game that was started from the English Battle menu (EB.mp)
  - no hits on your own team (hitRacer), and the battle AI and rockets leave teammates alone
  - Player 2's kart waits while Player 2 answers; card keys go to the right player's card first
  - the 2-player HUD line shows hearts and points in English Battle
  - beginBattle builds one computer kart fewer when Player 2 joins, so the karts total 4, 6 or 8
  - 'ebteam.v1' joins the practice keys; the API startEnglishBattle takes team, players, p2Team and layout
Classic Battle, Solo English Battle for one player, races, English Challenge, 2 Players (its own menu) and the Class Game
are left as they were: every new hook checks EBX() or EB.mp first.
Usage: python3 assemble18.py v17-english-battle/index.html out.html"""
import sys, re, os
HERE = os.path.dirname(os.path.abspath(__file__))
OLD = os.path.join(HERE, '..', 'work-ebattle', 'src')
s = open(sys.argv[1], encoding='utf-8').read()
out_path = sys.argv[2]
rd = lambda n: open(os.path.join(HERE, 'src', n), encoding='utf-8').read()
rdo = lambda n: open(os.path.join(OLD, n), encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        raise SystemExit('expected %d match(es), found %d for:\n%s' % (count, n, old[:300]))
    s = s.replace(old, new)
def after(old, add): rep(old, old + add)
def before(old, add): rep(old, add + old)

# ---------- head ----------
s, n = re.subn(r'<title>[^<]*</title>', '<title>Pino Kart racing demo: Team English Battle</title>', s, count=1); assert n == 1
s, n = re.subn(r'(<meta name="claude:search" content=")[^"]*(")',
    r'\1A 3D cartoon kart racing game prototype built with Three.js. New Team English Battle: Red against Blue in a battle arena, drive into blue, purple and golden question crystals, answer English questions from your grade and units, help teammates with Repair and Shield, and score the most points as a team. Two players can play English Battle on one device, each with their own question card. Also Solo English Battle, Classic Battle with balloons, the Class Game test, English Challenge, Quick Race, 2 Players split screen, Grand Prix, Time Trial, a kart garage and a Practice Coin shop.\2', s, count=1); assert n == 1
rep("  version: '0.17.0-english-battle',", "  version: '0.18.0-team-battle',")

# ---------- swap the English Battle files ----------
rep(rdo('ebattle.css'), rd('ebattle.css'))
rep(rdo('ebattle-panels.html'), rd('ebattle-panels.html'))
rep(rdo('ebattle.js'), rd('ebattle.js'))

# ---------- English Battle with two players ----------
rep("function EBX() { return EB.on && RM.kind === 'battle' && !!ARENA && mode === 'race' && !MP.on && !CL.on; }\nfunction ebMenuOn() { return EB.on && !MP.on && !CL.on; }\n",
    "function EBX() { return EB.on && RM.kind === 'battle' && !!ARENA && mode === 'race' && (!MP.on || EB.mp) && !CL.on; } // EB.mp: 2 players started from the English Battle menu (phase 18)\nfunction ebMenuOn() { return EB.on && (!MP.on || EB.mp) && !CL.on; }\n")
rep("  const pick = AI_CHARS.map((ch, k) => k).sort(() => Math.random() - .5).slice(0, BT.rivals).sort((a, b) => a - b);",
    "  const pick = AI_CHARS.map((ch, k) => k).sort(() => Math.random() - .5).slice(0, BT.rivals - (EBX() && EB.mp ? 1 : 0)).sort((a, b) => a - b); // English Battle for 2: Player 2 takes one computer kart's place")
rep("  c.gas = c.brake = c.drift = false; c.steer = 0;\n  if (ARENA && r.bt && r.bt.out) return true;\n",
    "  c.gas = c.brake = c.drift = false; c.steer = 0;\n  if (ARENA && r.bt && r.bt.out) return true;\n  if (EBX() && ebBusy(r)) { r.s.speed = 0; return true; } // English Battle: Player 2 answering (or frozen) waits\n")
rep("on(window, 'keydown', e => { // capture: in a 2-player game the two key sets go to their own player\n  if (!MP.on || mode !== 'race' || !steering()) return;\n",
    "on(window, 'keydown', e => { // capture: in a 2-player game the two key sets go to their own player\n  if (!MP.on || mode !== 'race' || !steering()) return;\n  if (EB.mp && ebMpKey(e)) return; // English Battle: keys for an open question card go to that player's card\n")
rep("    if (battle && r.bt) {\n      place = ord(r.bt.place); of = 'of ' + BT.field.length;",
    "    const ebi = battle && r.bt && EBX() ? ebMpInfo(r) : null;\n    if (ebi) ({ place, of, info } = ebi); // English Battle: hearts, points and the clock\n    else if (battle && r.bt) {\n      place = ord(r.bt.place); of = 'of ' + BT.field.length;")
rep("function mpOff() { // back to one player\n", "function mpOff() { // back to one player\n  EB.mp = false; if (EB.card || EB.card2) ebClose();\n")
rep("  MP.on = true; MP.result = null; MP.keys = [{}, {}]; MP.pad = [{}, {}]; MP.runs = null; MP.spect = null; player.name = 'Player 1';\n  logEvent({ type: 'multiplayer', game: MP.game, layout: MP.layout });",
    "  MP.on = true; MP.result = null; MP.keys = [{}, {}]; MP.pad = [{}, {}]; MP.runs = null; MP.spect = null; player.name = 'Player 1'; EB.mp = false;\n  logEvent({ type: 'multiplayer', game: MP.game, layout: MP.layout });")

# ---------- teams: no hits on your own team ----------
rep("  if (F.ghost > 0 || F.grace > 0 || (EBX() && ebSafe(r))) return 'pass';",
    "  if (F.ghost > 0 || F.grace > 0 || (EBX() && (ebSafe(r) || ebMate(r, from)))) return 'pass'; // English Battle: safe in the bubble; Team: no hits on teammates")
rep("  const s = r.s, foes = battleAlive().filter(x => x !== r);\n  if (!foes.length) return null;",
    "  const s = r.s, foes = battleAlive().filter(x => x !== r && !(EBX() && ebMate(r, x)));\n  if (!foes.length) return null;")
rep("  return battleAlive().filter(x => { if (x === r) return false;",
    "  return battleAlive().filter(x => { if (x === r || (EBX() && ebMate(r, x))) return false;")
rep("  const foes = battleAlive().filter(x => x !== r);\n", "  const foes = battleAlive().filter(x => x !== r && !(EBX() && ebMate(r, x)));\n")
rep("  const s = r.s, foes = battleAlive().filter(x => x !== r), dOf = x => x.s.pos.distanceTo(s.pos);",
    "  const s = r.s, foes = battleAlive().filter(x => x !== r && !(EBX() && ebMate(r, x))), dOf = x => x.s.pos.distanceTo(s.pos);")

# ---------- records, mode card and the API ----------
rep("'battle.v1', 'english.v1', 'multi.v1'];", "'battle.v1', 'english.v1', 'multi.v1', 'ebteam.v1'];")
rep("  { id: 'ebattle', name: 'English Battle', desc: 'Answer English questions to win battle items.',",
    "  { id: 'ebattle', name: 'English Battle', desc: 'Answer English questions to win battle items. Solo or Red against Blue, 1 or 2 players.',")
rep("  startEnglishBattle: (arena = 'plaza', difficulty = 'normal', { rivals = 5, minutes = 3, answerTime = 20, level = 'es', topic = 'all', book, units, kind } = {}) => { // English Battle, solo against computer karts\n",
    "  startEnglishBattle: (arena = 'plaza', difficulty = 'normal', { rivals = 5, minutes = 3, answerTime = 20, level = 'es', topic = 'all', book, units, kind, team = false, players = 1, p2Team = 'same', layout = 'side' } = {}) => { // English Battle: Solo or Team (Red against Blue), 1 or 2 players\n"
    "    if (players !== 1 && players !== 2) throw new RangeError('players must be 1 or 2');\n"
    "    if (p2Team !== 'same' && p2Team !== 'other') throw new RangeError('p2Team must be same or other');\n"
    "    if (layout !== 'side' && layout !== 'stack') throw new RangeError('layout must be side or stack');\n")
rep("    EB.on = true; EB.dur = minutes * 60; EB.qt = answerTime; EN.level = level; EN.topic = topic; EN.ready = true;\n    BT.sel = arena; BT.rivals = rivals;\n    if (ARENA !== ARENA_BY[arena]) buildArena(ARENA_BY[arena]);\n    beginBattle();",
    "    EB.on = true; EB.dur = minutes * 60; EB.qt = answerTime; EN.level = level; EN.topic = topic; EN.ready = true;\n    EB.team = !!team; EB.mpWant = players === 2; EB.mates = p2Team === 'other' ? 'vs' : 'same'; EB.layout = layout;\n    BT.sel = arena; BT.rivals = rivals;\n    if (ARENA !== ARENA_BY[arena]) buildArena(ARENA_BY[arena]);\n    if (EB.mpWant) { if (!EB.mp) ebMp2On(); else MP.layout = layout; } else if (EB.mp) mpOff();\n    beginBattle();")
rep("    setMode('race'); setDiff(difficulty); clearGhost(); RM.kind = 'battle'; RM.tt = null; RM.gp = null; EB.on = false;\n",
    "    setMode('race'); setDiff(difficulty); clearGhost(); RM.kind = 'battle'; RM.tt = null; RM.gp = null; EB.on = false; if (EB.mp) mpOff();\n")

open(out_path, 'w', encoding='utf-8').write(s)
print('wrote', out_path, len(s), 'bytes')
