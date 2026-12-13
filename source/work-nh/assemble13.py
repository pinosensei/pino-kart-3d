#!/usr/bin/env python3
"""Builds phase 13 of Pino Kart (English Challenge asks NH Interactive's New Horizon words) from the approved
2 Players version (v12-multiplayer/index.html) plus src/nh.js, src/nh.css, src/nh-panel.html and data/nh-snapshot.json.
Usage: python3 assemble13.py v12-multiplayer/index.html out.html"""
import sys, re, os, json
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
s, n = re.subn(r'<title>[^<]*</title>', '<title>Pino Kart racing demo: New Horizon questions</title>', s, count=1); assert n == 1
s, n = re.subn(r'(<meta name="claude:search" content=")[^"]*(")',
    r'\1A 3D cartoon kart racing game prototype built with Three.js. English Challenge now asks New Horizon textbook vocabulary: pick the book and units, then answer Japanese to English, English to Japanese and listening questions at item boxes for a turbo. Also Quick Race, 2 Players split screen, Battle Mode, Grand Prix, Time Trial, a kart garage and a Practice Coin shop.\2', s, count=1); assert n == 1
rep("  version: '0.12.0-multiplayer',", "  version: '0.13.0-nh-questions',")

# ---------- CSS, HTML and the bundled copy of the words ----------
rep('</style>', rd('nh.css') + '</style>')
rep('<div><h3>Level</h3><div class="seg two" role="radiogroup" aria-label="Level">', '<div><h3>Level</h3><div class="seg" role="radiogroup" aria-label="Level">')
after('<button type="button" role="radio" id="eLjhs">Junior High<small>Grammar and sentences</small></button>',
      '\n      <button type="button" role="radio" id="eLnh">New Horizon<small>Textbook words</small></button>')
rep('<h3 class="eh">Topic</h3>\n  <div class="etopics" id="eTopics" role="radiogroup" aria-label="Topic"></div>',
    '<h3 class="eh" id="eTopicsH">Topic</h3>\n  <div class="etopics" id="eTopics" role="radiogroup" aria-label="Topic"></div>\n' + rd('nh-panel.html').rstrip('\n'))
rep('<div id="mpLevelRow" hidden><h3>English level</h3><div class="seg two" role="radiogroup" aria-label="English level">',
    '<div id="mpLevelRow" hidden><h3>English level</h3><div class="seg" role="radiogroup" aria-label="English level">')
rep('      <button type="button" role="radio" id="mpLjhs">Junior High<small>Grammar and sentences</small></button>\n    </div></div>',
    '      <button type="button" role="radio" id="mpLjhs">Junior High<small>Grammar and sentences</small></button>\n      <button type="button" role="radio" id="mpLnh">New Horizon<small>Textbook words</small></button>\n    </div><p class="note" id="mpNHNote" hidden></p></div>')
snap = open(os.path.join(HERE, 'data', 'nh-snapshot.json'), encoding='utf-8').read()
json.loads(snap)
snap = snap.replace('</', '<\\/')  # safe inside a script element; still the same JSON
before('<script type="module">', '<script type="application/json" id="nhSnap">' + snap + '</script>\n')

# ---------- English Challenge learns a third level ----------
rep("const EN_KEY = 'english.v1', EN_LEVELS = { es: 'Elementary', jhs: 'Junior High' }, EN_OPTS = { es: 3, jhs: 4 };",
    "const EN_KEY = 'english.v1', EN_LEVELS = { es: 'Elementary', jhs: 'Junior High', nh: 'New Horizon' }, EN_OPTS = { es: 3, jhs: 4, nh: 4 };")
rep("const enList = p => p.words || p.fill || p.reply;", "const enList = p => p.words || p.fill || p.reply || p.vocab;")
before("/* ---------- packs: built the first time the mode opens ---------- */", rd('nh.js') + '\n')
rep("EN.byId = Object.fromEntries(EN.packs.map(p => [p.id, p])); }", "EN.byId = Object.assign(Object.fromEntries(EN.packs.map(p => [p.id, p])), NH.byId); }")
rep("const enPool = () => enPacks().filter(", "const enPool = () => EN.level === 'nh' ? nhPacks() : enPacks().filter(")
rep("  if (!enPool().length) EN.topic = 'all';\n  const bag", "  if (EN.level === 'nh') nhPrepRun(); else if (!enPool().length) EN.topic = 'all';\n  const bag")
before("  const p = EN.byId[pid], it = enList(p)[k], n = EN_OPTS[EN.level] || 3;", "  if (NH.byId[pid]) return nhMake(pid, k); // New Horizon words\n")

# the question card: a big word or meaning, the listening button, the word shown after the answer
rep("  else if (q.type === 'listen') { const b", "  else if (q.big) pic.appendChild(enSpan('eword nhbig' + (q.big.length > 12 ? ' long' : ''), q.big));\n  else if (q.type === 'listen' || q.type === 'nhlisten') { const b")
rep("pic.hidden = !(q.pic || q.type === 'word' || q.type === 'listen');", "pic.hidden = !(q.pic || q.big || q.type === 'word' || q.type === 'listen' || q.type === 'nhlisten');")
rep("$('eaShow').hidden = q.type !== 'listen';", "$('eaShow').hidden = q.type !== 'listen' && q.type !== 'nhlisten';")
before("  if (q.type === 'fill') { const h = $('eaQ'), [a, b] = q.prompt.split('___');", "  if (q.en && q.ja) nhReveal(q);\n")
rep("say: q.sayAfter });", "say: q.sayAfter, en: q.en || null, ja: q.ja || null });")
rep("    else tx.appendChild(enSpan('ans', m.answer));",
    "    else if (m.en && m.ja) { tx.appendChild(enSpan('ans', m.en)); tx.appendChild(enSpan('nhja', ' ' + m.ja)); }\n    else tx.appendChild(enSpan('ans', m.answer));")
rep("const enTopicName = (lvl, topic) => topic === 'all'", "const enTopicName = (lvl, topic) => lvl === 'nh' ? nhTopicName(topic) : topic === 'all'")

# the menu: New Horizon shows book, units and question kind in place of the topics
rep("  for (const l of ['es', 'jhs']) { const b = $('eL' + l), on = EN.level === l; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }\n",
    "  for (const l of ['es', 'jhs', 'nh']) { const b = $('eL' + l), on = EN.level === l; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }\n"
    "  const nhOn = EN.level === 'nh'; $('eTopicsH').hidden = nhOn; $('eTopics').hidden = nhOn; $('eNH').hidden = !nhOn;\n"
    "  if (nhOn) { nhMenu(st); return; }\n")
rep("const b = $('eStart'); if (b) b.textContent =", "const b = $('eStart'); if (b) b.disabled = false; if (b) b.textContent =")

# ---------- 2 Players ----------
rep("mpRadio(['mpLes', 'mpLjhs'], 'mpL' + MP.level);", "mpRadio(['mpLes', 'mpLjhs', 'mpLnh'], 'mpL' + MP.level); nhMpNote();")

# ---------- API ----------
rep("startEnglish: (level = 'es', difficulty = 'normal', { topic = 'all', track } = {}) => {",
    "startEnglish: (level = 'es', difficulty = 'normal', { topic = 'all', track, book, units, kind } = {}) => {")
rep("level must be es (elementary) or jhs (junior high)", "level must be es (elementary), jhs (junior high) or nh (New Horizon)", 2)
rep("    const pk = enPacks().find(p => p.id === topic);\n",
    "    if (level === 'nh') { nhApiSel(book, units, kind); topic = 'all'; } // New Horizon: book, units (numbers or ids) and kind\n    const pk = enPacks().find(p => p.id === topic);\n")
after("  get englishResult() { return EN.result || null; },",
      "\n  get newHorizon() { return nhInfo(); }, // where the New Horizon words came from, the books and units, and the current choice"
      "\n  useNewHorizonData: data => nhGive(data), // the dashboard hands over PORTAL_DATA it already has (nothing is fetched)"
      "\n  setNewHorizonSource: url => nhSetSource(url), // where portal-data.js is fetched from")

open(out_path, 'w', encoding='utf-8').write(s)
print('built', out_path, len(s))
