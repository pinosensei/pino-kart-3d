#!/usr/bin/env python3
"""Builds the English Challenge version (phase 11) of Pino Kart from the approved Battle Mode version
(v10-battle/index.html) plus src/english-packs.js, src/english-game.js, src/english.css and src/english-*.html.
Usage: python3 assemble11.py v10-battle/index.html out.html"""
import sys, re, os
HERE = os.path.dirname(os.path.abspath(__file__))
s = open(sys.argv[1]).read()
out_path = sys.argv[2]
rd = lambda n: open(os.path.join(HERE, 'src', n)).read()
CORE = rd('english-packs.js') + '\n' + rd('english-game.js')

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        raise SystemExit('expected %d match(es), found %d for:\n%s' % (count, n, old[:300]))
    s = s.replace(old, new)

def after(old, add): rep(old, old + add)

# ---------- head ----------
s, n = re.subn(r'<title>[^<]*</title>', '<title>Pino Kart racing demo: English Challenge</title>', s, count=1); assert n == 1
s, n = re.subn(r'(<meta name="claude:search" content=")[^"]*(")',
           r'\1A 3D cartoon kart racing game prototype built with Three.js. English Challenge: every item box asks a short English question (pictures, words, listening, fill the gap, best answer) for elementary or junior high students; right answers give a turbo and a strong item. Also Quick Race, Grand Prix, Time Trial, Battle Mode and Free Drive on seven original tracks, plus a kart garage and a Practice Coin shop.\2', s, count=1); assert n == 1

# ---------- CSS and HTML ----------
rep('</style>', rd('english.css') + '</style>')
rep('<div class="pill coins" id="coinBox"', rd('english-ihud.html').strip() + '<div class="pill coins" id="coinBox"')
rep('<div class="tdelta" id="ttDelta"', rd('english-panels.html') + '<div class="tdelta" id="ttDelta"')

# ---------- sounds ----------
rep("    select: v => {", rd('english-sounds.js') + "    select: v => {")

# ---------- item boxes ask a question in an English race ----------
rep("  if (!r.item && !r.rolling && !r.pending) startRoulette(r);",
    "  if (r.isPlayer && enBox()) return; // English Challenge: the box asks a question first\n  if (!r.item && !r.rolling && !r.pending) startRoulette(r);")
after('function useHeld(r) {', '\n  if (EN.ask && r.isPlayer) return false;')

# ---------- results state 'eres' behaves like the normal results screen ----------
rep("race.state === 'finish' || race.state === 'results') && !(r && r.done)",
    "race.state === 'finish' || race.state === 'results' || race.state === 'eres') && !(r && r.done)")
rep("quiet = st === 'results' || st === 'menu' ? .4 : 1;", "quiet = st === 'results' || st === 'eres' || st === 'menu' || st === 'emenu' ? .4 : 1;")
rep("if (race.state !== 'results') { raceHud();", "if (race.state !== 'results' && race.state !== 'eres') { raceHud();")
rep("  if (RM.kind === 'tt') { ttResults(); return; }", "  if (RM.kind === 'tt') { ttResults(); return; }\n  if (RM.kind === 'english') { enResults(); return; }")

# ---------- the mode menu and states ----------
rep("const PICK_STATES = new Set(['off', 'menu', 'modes', 'cups', 'ttmenu', 'results', 'ttres', 'bmenu', 'bres']);",
    "const PICK_STATES = new Set(['off', 'menu', 'modes', 'cups', 'ttmenu', 'results', 'ttres', 'bmenu', 'bres', 'emenu', 'eres']);")
rep("const MODE_STATES = new Set(['modes', 'cups', 'ttmenu', 'flyover', 'podium', 'gpres', 'ttres', 'bmenu', 'bres']);",
    "const MODE_STATES = new Set(['modes', 'cups', 'ttmenu', 'flyover', 'podium', 'gpres', 'ttres', 'bmenu', 'bres', 'emenu', 'eres']);")
rep("  if (RM.kind === 'battle' && battleUpdate(dt, st)) return true;",
    "  if (RM.kind === 'english' && enUpdate(dt, st)) return true;\n  if (RM.kind === 'battle' && battleUpdate(dt, st)) return true;")
rep("  battleUI(st);\n  worldVis(st !== 'podium');\n}", "  battleUI(st);\n  enUI(st);\n  worldVis(st !== 'podium');\n}")
rep("for (const id of ['bMenu', 'bRes', 'bBox', 'balBox']) $(id).hidden = true;",
    "for (const id of ['bMenu', 'bRes', 'bBox', 'balBox', 'eMenu', 'eRes', 'eBox']) $(id).hidden = true; enDrop(); EN.run = null;")
after('function showModes() {', '\n  enDrop();')
rep("  else if (id === 'battle') showBattleMenu();", "  else if (id === 'battle') showBattleMenu();\n  else if (id === 'english') showEnglishMenu();")
rep("{ id: 'english', name: 'English Challenge', desc: 'Race while you practise English.', icon: 'abc', col: ['#9be15d', '#2f9e44'], soon: true }",
    "{ id: 'english', name: 'English Challenge', desc: 'Answer English questions as you race.', icon: 'abc', col: ['#9be15d', '#2f9e44'] }")
rep("'battle.v1'];", "'battle.v1', 'english.v1'];")
rep("(st === 'cups' || st === 'ttmenu' || st === 'menu' || st === 'bmenu')", "(st === 'cups' || st === 'ttmenu' || st === 'menu' || st === 'bmenu' || st === 'emenu')")

# ---------- the track picker can serve the English menu ----------
rep("trackUI.purpose === 'tt' ? 'Next: time trial on ' + def.name :",
    "trackUI.purpose === 'tt' ? 'Next: time trial on ' + def.name : trackUI.purpose === 'english' ? 'Next: English race on ' + def.name :")
rep("purpose === 'tt' ? 'Pick a track for your time trial. Records and ghosts are saved on this device only.' :",
    "purpose === 'tt' ? 'Pick a track for your time trial. Records and ghosts are saved on this device only.' : purpose === 'english' ? 'Pick a track for your English race.' :")
rep("for (const id of ['modeMenu', 'ttMenu', 'ttRes', 'results', 'cupMenu']) $(id).hidden = true;",
    "for (const id of ['modeMenu', 'ttMenu', 'ttRes', 'results', 'cupMenu', 'eMenu', 'eRes']) $(id).hidden = true;")
rep("  if (trackUI.purpose === 'tt') { if (ok ||", "  if (trackUI.purpose === 'english') { showEnglishMenu(); return; }\n  if (trackUI.purpose === 'tt') { if (ok ||")

# ---------- the bridge: an optional learning report (the demo bridge accepts nothing) ----------
rep("claimReward: async () => ({ accepted: false, demo: true }), onExit: () => {}\n});",
    "claimReward: async () => ({ accepted: false, demo: true }), onExit: () => {},\n  reportLearning: async () => ({ accepted: false, demo: true }) // optional: an English Challenge answer summary (practice only)\n});\nconst BRIDGE_OPTIONAL = new Set(['reportLearning']);")
rep("for (const k of Object.keys(DEMO_BRIDGE)) if (typeof (b && b[k]) !== 'function')",
    "for (const k of Object.keys(DEMO_BRIDGE)) if (!BRIDGE_OPTIONAL.has(k) && typeof (b && b[k]) !== 'function')")
rep("  async call(name, payload) { try { return await this.bridge[name](payload); }",
    "  async call(name, payload) { try { if (typeof this.bridge[name] !== 'function') return { accepted: false, unsupported: true }; return await this.bridge[name](payload); }")

# ---------- the game's API for the dashboard ----------
rep("version: '0.10.0-battle',", "version: '0.11.0-english',")
rep("    if (track && track !== TR.id) loadTrack(track);\n    setMode('race'); setDiff(difficulty); beginRace();",
    "    if (ARENA) leaveArena();\n    if (track && track !== TR.id) loadTrack(track);\n    setMode('race'); setDiff(difficulty); enDrop(); clearGhost(); RM.kind = 'quick'; RM.gp = null; RM.tt = null; beginRace();")
rep("  get modes() {", """  startEnglish: (level = 'es', difficulty = 'normal', { topic = 'all', track } = {}) => {
    if (!EN_LEVELS[level]) throw new RangeError('level must be es (elementary) or jhs (junior high)');
    if (!DIFF[difficulty]) throw new RangeError('difficulty must be easy, normal or hard');
    if (track !== undefined && !TRACKS.some(d => d.id === track)) throw new RangeError('track must be one of: ' + TRACKS.map(d => d.id).join(', '));
    const pk = enPacks().find(p => p.id === topic);
    if (topic !== 'all' && !(pk && pk.level === level)) throw new RangeError('topic must be all or a ' + level + ' pack id from englishPacks');
    if (ARENA) leaveArena();
    if (track && track !== TR.id) loadTrack(track);
    setMode('race'); setDiff(difficulty); EN.level = level; EN.topic = topic; EN.ready = true; startEnglishRace();
  },
  get englishPacks() { return enPacks().map(p => Object.freeze({ id: p.id, name: p.name, level: p.level, kind: enKindOf(p), questions: enList(p).length, custom: !!p.custom })); },
  addQuestionPack: pack => enAddPack(pack),
  get englishResult() { return EN.result || null; },
  get modes() {""")
rep("arena: ARENA ? ARENA.id : null,", "arena: ARENA ? ARENA.id : null, english: RM.kind === 'english' && EN.run ? { level: EN.run.level, topic: EN.run.topic, asked: EN.run.asked, right: EN.run.right, question: !!EN.ask } : null,")

# ---------- disposal: stop any speech ----------
after("  modeLeave(); SFX.close();", " enHush();")

# ---------- the English code goes after Battle Mode ----------
rep("/* ---------- loop ---------- */\n", CORE + """
if (window.__pinoTest) Object.assign(window.__pinoTest, { EN, enPacks, enCheckPack, enAddPack, newEnRun, enMake, enNext, enAsk, enBox, enChoose, enResume, enDrop, enStrongItem, enStats, enStars, saveEnglish, enResults, showEnglishMenu, renderEnglishMenu, startEnglishRace, enSetLevel, enSetTopic, enSay, EN_PACK_DATA });

/* ---------- loop ---------- */
""")

open(out_path, 'w').write(s)
print('wrote', out_path, len(s), 'chars')
