#!/usr/bin/env python3
"""Builds phase 16 of Pino Kart (Class Game test, third version: the monster chases the class as one group; if it catches
the class, every kart is flattened, the bar goes back to zero and everyone starts again; chase music, then a normal race with
steering, item boxes and power-ups) from the approved New Horizon version (v13-nh-questions/index.html) plus src/class.js, src/class.css,
src/class-panels.html and src/class-sounds.js. (Phase 14: assemble14.py with src-v14/. Phase 15: assemble15.py with src-v15/.)
Usage: python3 assemble16.py v13-nh-questions/index.html out.html"""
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
MUSIC = r"""  // the Class Game's chase music: an original looping theme in D minor, scheduled a little ahead; heat (0..1) makes it faster and busier
  const mus = { on: false, next: 0, step: 0 }, BASS = [38, 38, 50, 38, 41, 38, 44, 45, 38, 38, 50, 38, 41, 43, 44, 45], STAB = [[62, 63], [62, 65], [62, 63], [61, 68]];
  const mhz = m => 440 * Math.pow(2, (m - 69) / 12);
  function music(play, heat = 0) {
    if (!play || !on || !ac || ac.state !== 'running') { mus.on = false; return; }
    const now = ac.currentTime, h = Math.max(0, Math.min(1, heat)), e8 = 60 / (138 + h * 34) / 2;
    if (!mus.on || mus.next < now - .2) { mus.on = true; mus.next = now + .05; }
    while (mus.next < now + .25) {
      const at = Math.max(0, mus.next - now), k = mus.step % 16, b = mhz(BASS[k]);
      tone('sawtooth', b, b, e8 * .9, .07, at, .005); tone('square', b * 2, b * 2, e8 * .5, .018, at, .005);
      if (k % 4 === 0) tone('sine', 140, 42, .22, .2, at);
      if (k % 4 === 2) noise(.14, .07, 'bandpass', 1800, 900, at, .8);
      noise(.04, .025 + h * .02, 'highpass', 7000, 9000, at);
      if (h > .5) noise(.03, .02, 'highpass', 8000, 9000, at + e8 / 2);
      if (k % 8 === 0) for (const m of STAB[(mus.step >> 3) % 4]) tone('square', mhz(m), mhz(m), e8 * 1.6, .025 + h * .02, at, .01);
      if (k === 15 && h > .3) tone('sawtooth', mhz(74), mhz(86), e8 * 2, .03, at);
      mus.next += e8; mus.step++;
    }
  }
"""
def after(old, add): rep(old, old + add)
def before(old, add): rep(old, add + old)

# ---------- head ----------
s, n = re.subn(r'<title>[^<]*</title>', '<title>Pino Kart racing demo: Class Game test</title>', s, count=1); assert n == 1
s, n = re.subn(r'(<meta name="claude:search" content=")[^"]*(")',
    r'\1A 3D cartoon kart racing game prototype built with Three.js. New Class Game test: students join a lobby with a room code and change their racer and kart while they wait, then the whole class escapes a monster with spooky chase music by answering English questions on their own devices to fill a shared safety bar (a caught kart gets crushed and starts again), then races with steering, item boxes and power-ups, round after round. Also English Challenge with New Horizon words, Quick Race, 2 Players split screen, Battle Mode, Grand Prix, Time Trial, a kart garage and a Practice Coin shop.\2', s, count=1); assert n == 1
rep("  version: '0.13.0-nh-questions',", "  version: '0.16.0-class-catch',")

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

# ---------- phase 15: the class race is a normal race (items, laps) run by the class game ----------
rep("function canUseItems(r) { return mode === 'drive' ||", "function canUseItems(r) { if (CL.on) return !!(CL.h && CL.h.phase === 'race' && !(r && r.done)); return mode === 'drive' ||")
rep("      if (lap >= RACE_LAPS) {", "      if (lap >= (CL.on && CL.h ? CL.h.cfg.laps : RACE_LAPS)) {")
rep("function onFinish(r) {\n", "function onFinish(r) {\n  if (CL.on) { clOnFinish(r); return; } // a class race keeps its own results\n")
# chase music: an original loop made from the game's own synth voices
rep("  return {\n    init, engine, engineOff, close,", MUSIC + "  return {\n    init, engine, engineOff, music, close,")

# ---------- Phase 16: ask the grade and units before every mode with questions (one shared picker) ----------
for pre in ('e', 'mp'):
    rep('      <button type="button" role="radio" id="%sLes">Elementary<small>Words and pictures</small></button>\n      <button type="button" role="radio" id="%sLjhs">Junior High<small>Grammar and sentences</small></button>\n      <button type="button" role="radio" id="%sLnh">New Horizon<small>Textbook words</small></button>' % (pre, pre, pre),
        '      <button type="button" role="radio" id="%sLnh">NH Interactive<small>Grade 7–9, by unit</small></button>\n      <button type="button" role="radio" id="%sLes">Elementary<small>Words and pictures</small></button>\n      <button type="button" role="radio" id="%sLjhs">Junior High<small>Grammar and sentences</small></button>' % (pre, pre, pre))
rep('<div class="nhrow"><h3>Book</h3><div class="seg" role="radiogroup" aria-label="Book">', '<div class="nhrow"><h3>Grade</h3><div class="seg" role="radiogroup" aria-label="Grade">')
for b, g in (('1', '7'), ('2', '8'), ('3', '9')):
    rep('id="nhBnh%s">NH%s<small>Grade %s</small></button>' % (b, b, g), 'id="nhBnh%s">Grade %s<small>NH%s</small></button>' % (b, g, b))
rep('<p class="note" id="mpNHNote" hidden></p></div>', '<p class="note" id="mpNHNote" hidden></p><div id="mpNHSlot"></div></div>')
rep("function nhMenu(st) { // renderEnglishMenu, when New Horizon is the level\n  nhLoadSel(); nhReady(); nhLoad();\n  const bk = NH.data[NH.sel.book];\n  for (const b of NH_BOOKS) {\n    const el = $('nhB' + b), on = b === NH.sel.book; el.classList.toggle('on', on); el.setAttribute('aria-checked', on);\n    const sm = el.querySelector ? el.querySelector('small') : null, d = NH.data[b];\n    if (sm) sm.textContent = (d.label ? d.label + ' · ' : '') + d.parts.filter(p => !p.extra).length + ' units';\n  }\n  const ub = $('nhUnits'), mb = $('nhMore'); ub.innerHTML = ''; mb.innerHTML = '';\n  const extras = bk.parts.filter(p => p.extra);\n  for (const p of bk.parts) nhChip(p.extra ? mb : ub, p, st);\n  $('nhMoreBox').hidden = !extras.length; $('nhMoreN').textContent = extras.length ? '(' + extras.length + ')' : '';\n  if (extras.some(p => NH.sel.units.includes(p.key))) $('nhMoreBox').open = true;\n  for (const k in NH_KINDS) { const el = $('nhK' + k), on = k === NH.sel.kind; el.classList.toggle('on', on); el.setAttribute('aria-checked', on); }\n  nhSrcNote();\n  $('eVoice').checked = enVoiceOn(); $('eVoiceRow').hidden = !enCanSpeak();\n  setDiff(race.diff);\n  const sel = nhPacks(), words = new Set(); for (const p of sel) for (const w of p.vocab) words.add(nhEn(w.en) + '|' + nhJa(w.ja));\n  const start = $('eStart'); start.disabled = !sel.length || words.size < 4;\n  start.textContent = !sel.length ? 'Pick a unit first' : words.size < 4 ? 'Pick more words' : 'Race: ' + nhTopicName(nhTopic());\n  $('nhCount').textContent = sel.length ? words.size + ' word' + (words.size === 1 ? '' : 's') + ' from ' + sel.length + ' part' + (sel.length === 1 ? '' : 's') + ' of ' + bk.title : 'Pick one or more units.';\n  $('eRec').textContent = st.races ? 'On this device: ' + st.right + ' of ' + st.asked + ' questions right in ' + st.races + ' English race' + (st.races === 1 ? '' : 's') + '.' : 'Answer right for a turbo and a strong item!';\n}\n", "function nhPicker(st = enStats()) { // the grade-and-unit picker that English Challenge and 2 Players English share\n  nhLoadSel(); if (!nhReady()) return null; nhLoad();\n  const bk = NH.data[NH.sel.book];\n  for (const b of NH_BOOKS) {\n    const el = $('nhB' + b), on = b === NH.sel.book; el.classList.toggle('on', on); el.setAttribute('aria-checked', on);\n    const sm = el.querySelector ? el.querySelector('small') : null, d = NH.data[b];\n    if (sm) sm.textContent = NH_SHORT[b] + ' · ' + d.parts.filter(p => !p.extra).length + ' units';\n  }\n  const ub = $('nhUnits'), mb = $('nhMore'); ub.innerHTML = ''; mb.innerHTML = '';\n  const extras = bk.parts.filter(p => p.extra);\n  for (const p of bk.parts) nhChip(p.extra ? mb : ub, p, st);\n  $('nhMoreBox').hidden = !extras.length; $('nhMoreN').textContent = extras.length ? '(' + extras.length + ')' : '';\n  if (extras.some(p => NH.sel.units.includes(p.key))) $('nhMoreBox').open = true;\n  for (const k in NH_KINDS) { const el = $('nhK' + k), on = k === NH.sel.kind; el.classList.toggle('on', on); el.setAttribute('aria-checked', on); }\n  nhSrcNote();\n  const sel = nhPacks(), words = new Set(); for (const p of sel) for (const w of p.vocab) words.add(nhEn(w.en) + '|' + nhJa(w.ja));\n  $('nhCount').textContent = sel.length ? words.size + ' word' + (words.size === 1 ? '' : 's') + ' from ' + sel.length + ' part' + (sel.length === 1 ? '' : 's') + ' of ' + bk.title : 'Pick one or more units.';\n  return { sel, words, bk };\n}\nfunction nhMenu(st) { // renderEnglishMenu, when New Horizon is the level\n  nhHome(false); const pk = nhPicker(st); if (!pk) { EN.level = 'es'; renderEnglishMenu(); return; } const { sel, words } = pk;\n  $('eVoice').checked = enVoiceOn(); $('eVoiceRow').hidden = !enCanSpeak();\n  setDiff(race.diff);\n  const start = $('eStart'); start.disabled = !sel.length || words.size < 4;\n  start.textContent = !sel.length ? 'Pick a unit first' : words.size < 4 ? 'Pick more words' : 'Race: ' + nhTopicName(nhTopic());\n  $('eRec').textContent = st.races ? 'On this device: ' + st.right + ' of ' + st.asked + ' questions right in ' + st.races + ' English race' + (st.races === 1 ? '' : 's') + '.' : 'Answer right for a turbo and a strong item!';\n}\n")
for f in ("function nhBook(b) {", "function nhAll(on) {", "function nhKind(k) {"):
    a = s.index(f); e = s.index('\n', a); line = s[a:e]; assert line.count('renderEnglishMenu();') == 1
    s = s[:a] + line.replace('renderEnglishMenu();', 'nhRerender();') + s[e:]
rep("  nhFixSel(); nhSaveSel(); renderEnglishMenu();\n", "  nhFixSel(); nhSaveSel(); nhRerender();\n")
a = s.index("function nhMpNote() {"); e = s.index("\n}\n", a) + 3
s = s[:a] + """function nhMpNote() { // 2 Players English asks the grade and units with the same picker as English Challenge
  const n = $('mpNHNote'); if (!n) return;
  const on = MP.game === 'english' && MP.level === 'nh'; n.hidden = true; nhHome(on); $('eNH').hidden = !on; if (!on) return;
  if (!nhPicker()) { $('eNH').hidden = true; MP.level = 'es'; mpRadio(['mpLes', 'mpLjhs', 'mpLnh'], 'mpLes'); } // the words couldn't be read here
}
function nhHome(mp) { // the picker lives in English Challenge, and moves into the 2 Players menu while that is open
  const el = $('eNH'), slot = $('mpNHSlot'), home = $('eMenu');
  if (mp) { if (el.parentNode !== slot) slot.appendChild(el); } else if (el.parentNode !== home) home.insertBefore(el, $('eVoiceRow'));
}
const nhRerender = () => race.state === 'mmenu' ? nhMpNote() : renderEnglishMenu();
""" + s[e:]
rep("if (s.last && EN_LEVELS[s.last.level]) { EN.level = s.last.level; EN.topic = s.last.topic || 'all'; } EN.ready = true; }",
    "if (s.last && EN_LEVELS[s.last.level]) { EN.level = s.last.level; EN.topic = s.last.topic || 'all'; } else if (nhReady()) EN.level = 'nh'; EN.ready = true; } // first time: NH Interactive, so the grade and units are asked")
rep("game: 'race', track: null, arena: 'plaza', level: 'es', rivals: 4,", "game: 'race', track: null, arena: 'plaza', level: 'nh', rivals: 4,")

open(out_path, 'w', encoding='utf-8').write(s)
print('wrote', out_path, len(s), 'bytes')
