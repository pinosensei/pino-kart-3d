/* =========================================================
   NEW HORIZON QUESTIONS (Phase 13)
   English Challenge can ask the New Horizon words of NH Interactive (PORTAL_DATA in its portal-data.js),
   so there is one set of words to keep up. Pino Kart only reads that file. It never changes it, never runs it
   as code (it is read as JSON) and never stores it.
   Where the words come from, the first that works:
     1. data the dashboard hands over with PinoKart.useNewHorizonData(PORTAL_DATA), or a PORTAL_DATA already on the page;
     2. portal-data.js fetched from NH Interactive (NH_SOURCE.url) the first time New Horizon is picked in a visit.
        The browser's own cache keeps it; 'no-cache' only asks the site whether it changed;
     3. the copy bundled in this file (<script id="nhSnap">), so it also works offline and on pages that can't reach
        the site. Rebuild it with work-nh/make-snapshot.py when the site's words change.
   A race never waits for the network: if the newest words aren't here yet, the bundled copy is used.
   Word rules and fair wrong answers follow NH Learn Live's vocab.js, so both games treat the words the same way.
   ========================================================= */
const NH_SOURCE = { url: 'https://pinosensei.github.io/nh-interactive-dev/portal-data.js' };
const NH_BOOKS = ['nh1', 'nh2', 'nh3'], NH_SHORT = { nh1: 'NH1', nh2: 'NH2', nh3: 'NH3' };
const NH_KINDS = { mix: 'Mix', jp2en: '日本語 → English', en2jp: 'English → 日本語' };
const NH = { data: null, byId: {}, from: null, at: null, taken: null, loading: null, tried: false, failed: false, sel: { book: 'nh1', units: ['u1'], kind: 'mix' }, selLoaded: false, pool: null };
const NH_JP = /[぀-ヿ㐀-鿿]/, NH_ARROW = /^\s*[⇐←→⇒]/, NH_NOTE = /^\s*[\[［][^\]］]*[\]］]\s*$/, NH_GAP = /[…~～〜]|\.\.\./;
const nhEn = s => String(s || '').normalize('NFKC').trim().toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, ' ');
const nhJa = s => String(s || '').normalize('NFKC').trim();
const nhLoose = s => nhJa(s).replace(/\s+/g, '').replace(/[。．.]+$/, '');
const nhOK = { jp2en: w => !!nhEn(w.en) && NH_JP.test(w.ja) && !NH_ARROW.test(w.ja) }; // a real Japanese meaning, not a note like "⇐ do not"
nhOK.en2jp = w => nhOK.jp2en(w) && !NH_NOTE.test(w.ja); // not only a grammar note like "［am、isの過去形］"
nhOK.listen = w => nhOK.en2jp(w) && !NH_GAP.test(w.en) && !/^\s*\(/.test(w.en); // something a voice can say as a word
const nhSpeak = s => String(s || '').replace(/\(([^)]*)\)/g, '$1').replace(/[⇐←→⇒]/g, ' ').replace(/[…~～〜]|\.\.\./g, ' ').replace(/\s+/g, ' ').trim();

/* ---------- reading the data (the site's own file, or the bundled copy) ---------- */
const nhStr = (s, max) => typeof s === 'string' && s.trim() && s.length <= max ? s.trim() : null;
function nhModel(raw, compact) {
  if (!raw || typeof raw !== 'object') throw new TypeError('New Horizon data must be an object');
  const books = {}, byId = {};
  const words = list => (Array.isArray(list) ? list : []).slice(0, 400).map(w => compact
    ? { en: nhStr(w && w[0], 80), ja: nhStr(w && w[1], 80) }
    : { en: nhStr(w && w.english, 80), ja: nhStr(w && w.japanese, 80) }).filter(w => w.en && w.ja);
  for (const b of NH_BOOKS) {
    const d = raw[b];
    if (!d || typeof d !== 'object' || !d.units || typeof d.units !== 'object') throw new TypeError('New Horizon data has no ' + b);
    const units = Object.keys(d.units).filter(k => /^\d{1,2}$/.test(k)).sort((a, z) => a - z).map(k => {
      const u = d.units[k] || {}; return { key: 'u' + +k, num: +k, name: 'Unit ' + +k, sub: nhStr(compact ? u.t : u.subtitle, 80) || '', words: words(compact ? u.w : u.words) };
    });
    const extras = (Array.isArray(d.extras) ? d.extras : []).slice(0, 30).map((e, i) => ({
      key: 'x' + i, name: nhStr(compact ? e.t : e && e.title, 60) || 'More ' + (i + 1), sub: nhStr(compact ? e.s : e && e.subtitle, 80) || '', words: words(compact ? e.w : e && e.words), extra: true
    }));
    const parts = [];
    for (const p of units.concat(extras)) {
      const seen = new Set(), vocab = [];
      for (const w of p.words) { const k = nhEn(w.en) + '|' + nhJa(w.ja); if (!nhOK.jp2en(w) || seen.has(k)) continue; seen.add(k); vocab.push(Object.freeze(w)); }
      if (vocab.length < 2) continue;
      const id = 'nh:' + b + ':' + p.key;
      parts.push(Object.freeze({ key: p.key, id, num: p.num || null, name: p.name, sub: p.sub, extra: !!p.extra, count: vocab.length }));
      byId[id] = Object.freeze({ id, name: NH_SHORT[b] + ' ' + p.name, level: 'nh', icon: p.extra ? '📙' : '📗', book: b, part: p.key, vocab: Object.freeze(vocab) });
    }
    if (!parts.length) throw new TypeError('New Horizon data has no usable words in ' + b);
    books[b] = Object.freeze({ id: b, title: nhStr(d.title, 40) || 'New Horizon ' + b.slice(2), label: nhStr(d.label, 30) || '', parts: Object.freeze(parts) });
  }
  return { books, byId };
}
function nhParseFile(text) { // portal-data.js is `const PORTAL_DATA = {...};`: read as JSON, never run as code
  const m = /^﻿?\s*(?:const|let|var)\s+PORTAL_DATA\s*=\s*/.exec(text);
  if (!m) throw new Error('not a PORTAL_DATA file');
  return JSON.parse(text.slice(m[0].length).replace(/;\s*$/, ''));
}
function nhUse(model, from, at, taken) {
  for (const id in NH.byId) if (EN.byId) delete EN.byId[id];
  NH.data = model.books; NH.byId = model.byId; NH.from = from; NH.at = at || null; NH.taken = taken || null; NH.pool = null;
  if (EN.byId) Object.assign(EN.byId, NH.byId);
  nhFixSel();
  if (race.state === 'emenu' && EN.level === 'nh') renderEnglishMenu();
  if (race.state === 'mmenu') nhMpNote();
}
function nhSnapshot() { // the bundled copy: parsed only when it is needed, then its text is let go
  if (NH.data) return true;
  const el = document.getElementById('nhSnap');
  try {
    const j = JSON.parse(el && el.textContent);
    nhUse(nhModel(j.books, true), 'copy', null, j.taken || null); el.textContent = ''; return true;
  } catch (e) { return false; }
}
const nhReady = () => !!NH.data || nhSnapshot();
function nhLoad(force) { // once a visit, the first time New Horizon is picked; a race never waits for it
  if (NH.loading) return NH.loading;
  if (NH.from === 'dashboard' || NH.from === 'page' || NH.from === 'site' || (NH.tried && !force)) return null;
  NH.tried = true;
  try { if (typeof PORTAL_DATA !== 'undefined' && PORTAL_DATA) { nhUse(nhModel(PORTAL_DATA, false), 'page', Date.now()); return null; } } catch (e) { }
  if (typeof fetch !== 'function') { NH.failed = true; nhReady(); return null; }
  NH.failed = false;
  const ctl = typeof AbortController === 'function' ? new AbortController() : null, t = setTimeout(() => { if (ctl) ctl.abort(); }, 8000);
  NH.loading = fetch(NH_SOURCE.url, { cache: 'no-cache', credentials: 'omit', signal: ctl ? ctl.signal : undefined })
    .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
    .then(tx => { if (tx.length > 4e6) throw new Error('portal-data.js is too big'); if (!disposed) nhUse(nhModel(nhParseFile(tx), false), 'site', Date.now()); })
    .catch(() => { NH.failed = true; })
    .finally(() => {
      clearTimeout(t); NH.loading = null; if (disposed) return;
      if (NH.failed) nhReady();
      if (race.state === 'emenu' && EN.level === 'nh') renderEnglishMenu();
      if (race.state === 'mmenu') nhMpNote();
    });
  if (race.state === 'emenu' && EN.level === 'nh') nhSrcNote();
  return NH.loading;
}
function nhGive(data) { // PinoKart.useNewHorizonData(PORTAL_DATA): the dashboard hands over the words it already has
  const m = nhModel(data, false); nhUse(m, 'dashboard', Date.now()); NH.tried = true; NH.failed = false;
  return nhInfo();
}
function nhSetSource(url) { // PinoKart.setNewHorizonSource(url): where portal-data.js is fetched from
  if (typeof url !== 'string' || url.length > 300) throw new TypeError('url must be a string');
  const u = new URL(url, location.href);
  if (u.protocol !== 'https:' && u.origin !== location.origin) throw new RangeError('url must be https or on this site');
  NH_SOURCE.url = u.href; NH.tried = false; if (NH.from === 'site') NH.from = null;
  return NH_SOURCE.url;
}
function nhInfo() {
  nhReady();
  return Object.freeze({
    source: NH.from, loadedAt: NH.at, copyTaken: NH.taken, url: NH_SOURCE.url,
    selection: Object.freeze({ book: NH.sel.book, units: Object.freeze(NH.sel.units.slice()), kind: NH.sel.kind }),
    books: NH.data ? NH_BOOKS.map(b => Object.freeze({ id: b, title: NH.data[b].title, label: NH.data[b].label, units: Object.freeze(NH.data[b].parts.map(p => Object.freeze({ id: p.key, name: p.name, subtitle: p.sub, words: p.count, extra: p.extra }))) })) : []
  });
}

/* ---------- the choice of book, units and question kind (remembered on this device) ---------- */
function nhLoadSel() {
  if (NH.selLoaded) return; NH.selLoaded = true;
  const p = prefs().enNH; if (!p || typeof p !== 'object') return;
  if (NH_BOOKS.includes(p.book)) NH.sel.book = p.book;
  if (Array.isArray(p.units)) NH.sel.units = p.units.filter(u => typeof u === 'string' && /^[ux]\d{1,2}$/.test(u)).slice(0, 40);
  if (NH_KINDS[p.kind]) NH.sel.kind = p.kind;
}
const nhSaveSel = () => setPref('enNH', { book: NH.sel.book, units: NH.sel.units.slice(), kind: NH.sel.kind });
function nhFixSel() { // keep only parts this book has, in the book's order
  if (!NH.data) return;
  const order = NH.data[NH.sel.book].parts.map(p => p.key);
  NH.sel.units = order.filter(k => NH.sel.units.includes(k));
}
function nhApiSel(book = NH.sel.book, units, kind = NH.sel.kind) { // PinoKart.startEnglish('nh', ..., { book, units, kind })
  nhLoadSel(); nhReady();
  if (!NH_BOOKS.includes(book)) throw new RangeError('book must be nh1, nh2 or nh3');
  if (!NH_KINDS[kind]) throw new RangeError('kind must be mix, jp2en or en2jp');
  const have = NH.data[book].parts.map(p => p.key);
  let list = units === undefined ? (book === NH.sel.book ? NH.sel.units : [have[0]]) : units;
  if (!Array.isArray(list)) list = [list];
  list = list.map(u => typeof u === 'number' ? 'u' + u : u);
  const bad = list.filter(u => !have.includes(u));
  if (bad.length || !list.length) throw new RangeError('units must be unit numbers or ids from newHorizon.books (' + book + ': ' + have.join(', ') + ')');
  NH.sel.book = book; NH.sel.units = list; NH.sel.kind = kind; nhFixSel(); nhSaveSel();
}
const nhPacks = () => NH.sel.units.map(k => NH.byId['nh:' + NH.sel.book + ':' + k]).filter(Boolean);
function nhTopic() { return NH.sel.book + ':' + NH.sel.units.join(','); }
function nhTopicName(topic) { // "nh1:u1,u2,u3,x5" -> "NH1 Units 1–3 + Gon, the Fox"
  const [b, list] = String(topic || '').split(':'); if (!NH_SHORT[b]) return 'New Horizon';
  const keys = (list || '').split(',').filter(Boolean), nums = keys.filter(k => k[0] === 'u').map(k => +k.slice(1)).sort((a, z) => a - z);
  const runs = []; for (const n of nums) { const r = runs[runs.length - 1]; if (r && n === r[1] + 1) r[1] = n; else runs.push([n, n]); }
  const txt = runs.map(r => r[0] === r[1] ? '' + r[0] : r[0] + '–' + r[1]).join(', ');
  const ex = keys.filter(k => k[0] === 'x').map(k => { const p = NH.byId['nh:' + b + ':' + k]; return p ? p.name.slice(4) : 'extra'; });
  const parts = []; if (nums.length) parts.push((nums.length === 1 ? 'Unit ' : 'Units ') + txt);
  if (ex.length > 2) parts.push(ex.length + ' extra readings'); else parts.push(...ex);
  return NH_SHORT[b] + ' ' + (parts.join(' + ') || 'words');
}
function nhPrepRun() { // newEnRun: the words of the chosen units become the race's questions
  nhLoadSel(); nhReady(); nhFixSel();
  if (!nhPacks().length) { NH.sel.units = [NH.data[NH.sel.book].parts[0].key]; }
  EN.topic = nhTopic();
  const seen = new Set(), all = [];
  for (const p of nhPacks()) for (const w of p.vocab) { const k = nhEn(w.en) + '|' + nhJa(w.ja); if (!seen.has(k)) { seen.add(k); all.push(w); } }
  const book = []; for (const p of NH.data[NH.sel.book].parts) { const pk = NH.byId[p.id]; if (pk) for (const w of pk.vocab) book.push(w); }
  NH.pool = { words: all, book, kind: NH.sel.kind };
}

/* ---------- questions ---------- */
function nhChoices(t, side) { // the right answer + 3 fair wrong ones, first from the chosen units, then from the rest of the book
  const n = 3, opts = [], same = w => nhEn(w.en) === nhEn(t.en) || nhJa(w.ja) === nhJa(t.ja);
  const lists = [NH.pool ? NH.pool.words : [], NH.pool ? NH.pool.book : []];
  if (side === 'en') {
    const seen = new Set([nhEn(t.en)]);
    for (const L of lists) for (const w of enShuffle(L.slice())) { if (opts.length >= n) break; if (same(w) || seen.has(nhEn(w.en))) continue; seen.add(nhEn(w.en)); opts.push({ t: w.en, ok: false }); }
  } else { // Japanese meanings of a similar length, so a short answer is not a giveaway
    const want = nhLoose(t.ja), len = want.length, seen = new Set([want]);
    for (const L of lists) {
      if (opts.length >= n) break;
      const c = enShuffle(L.filter(w => !same(w) && nhOK.en2jp(w) && nhLoose(w.ja) !== want));
      const near = c.map((w, i) => ({ w, i, d: Math.abs(nhLoose(w.ja).length - len) })).sort((a, z) => a.d - z.d || a.i - z.i).slice(0, 14).map(x => x.w);
      for (const w of enShuffle(near).concat(c)) { if (opts.length >= n) break; const k = nhLoose(w.ja); if (seen.has(k)) continue; seen.add(k); opts.push({ t: w.ja, ok: false }); }
    }
  }
  return enShuffle([{ t: side === 'en' ? t.en : t.ja, ok: true }, ...opts]);
}
function nhMake(pid, k) {
  const p = NH.byId[pid], w = p.vocab[k], kind = NH.pool ? NH.pool.kind : NH.sel.kind, talk = enSpeechOK() && nhOK.listen(w), r = Math.random();
  let type = kind === 'jp2en' ? 'jp2en' : kind === 'en2jp' ? (talk && r < .3 ? 'nhlisten' : 'en2jp') : (talk && r < .22 ? 'nhlisten' : r < .61 ? 'jp2en' : 'en2jp');
  if (type !== 'jp2en' && !nhOK.en2jp(w)) type = 'jp2en';
  const opts = nhChoices(w, type === 'jp2en' ? 'en' : 'ja'), say = nhSpeak(w.en);
  const base = { pid, k, type, ans: opts.findIndex(o => o.ok), opts: opts.map(o => ({ t: o.t })), answer: type === 'jp2en' ? w.en : w.ja, en: w.en, ja: w.ja, word: w.en, sayAfter: say };
  if (type === 'jp2en') return { ...base, label: '日本語 → English', prompt: 'Which English means this?', big: w.ja };
  if (type === 'en2jp') return { ...base, label: 'English → 日本語', prompt: 'What does it mean?', big: w.en, sayFirst: say };
  return { ...base, label: 'Listen', prompt: 'Listen. What does it mean?', sayFirst: say };
}
function nhReveal(q) { // after an answer the card shows the word and its meaning together
  const pic = $('eaPic'); pic.innerHTML = '';
  pic.appendChild(enSpan('eword small', q.en)); pic.appendChild(enSpan('nhja', q.ja)); pic.hidden = false;
}

/* ---------- the menu ---------- */
function nhSrcNote() {
  const s = $('nhSrc'); if (!s) return;
  const when = NH.taken ? ' saved on ' + NH.taken : '';
  s.textContent = NH.loading ? 'Getting the newest words from NH Interactive…'
    : NH.from === 'site' ? 'Words from NH Interactive, read just now.'
      : NH.from === 'page' || NH.from === 'dashboard' ? 'Words from NH Interactive on this page.'
        : NH.from === 'copy' ? 'Words from the copy of NH Interactive' + when + (NH.failed ? '. NH Interactive couldn’t be reached from here.' : '.') : '';
  $('nhRetry').hidden = !(NH.failed && !NH.loading);
}
function nhChip(box, p, st) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'etopic'; b.dataset.id = p.key;
  const on = NH.sel.units.includes(p.key); b.setAttribute('aria-pressed', on); b.classList.toggle('on', on);
  b.appendChild(enSpan('ei', p.extra ? '📙' : '📗'));
  const t = document.createElement('b'); t.textContent = p.name;
  const r = st.packs[p.id]; t.appendChild(enSpan('sub', (p.extra ? '' : p.sub + ' · ') + (r && r.asked ? r.right + ' of ' + r.asked + ' right' : p.count + ' words')));
  b.appendChild(t); b.onclick = () => nhToggle(p.key); box.appendChild(b);
}
function nhMenu(st) { // renderEnglishMenu, when New Horizon is the level
  nhLoadSel(); nhReady(); nhLoad();
  const bk = NH.data[NH.sel.book];
  for (const b of NH_BOOKS) {
    const el = $('nhB' + b), on = b === NH.sel.book; el.classList.toggle('on', on); el.setAttribute('aria-checked', on);
    const sm = el.querySelector ? el.querySelector('small') : null, d = NH.data[b];
    if (sm) sm.textContent = (d.label ? d.label + ' · ' : '') + d.parts.filter(p => !p.extra).length + ' units';
  }
  const ub = $('nhUnits'), mb = $('nhMore'); ub.innerHTML = ''; mb.innerHTML = '';
  const extras = bk.parts.filter(p => p.extra);
  for (const p of bk.parts) nhChip(p.extra ? mb : ub, p, st);
  $('nhMoreBox').hidden = !extras.length; $('nhMoreN').textContent = extras.length ? '(' + extras.length + ')' : '';
  if (extras.some(p => NH.sel.units.includes(p.key))) $('nhMoreBox').open = true;
  for (const k in NH_KINDS) { const el = $('nhK' + k), on = k === NH.sel.kind; el.classList.toggle('on', on); el.setAttribute('aria-checked', on); }
  nhSrcNote();
  $('eVoice').checked = enVoiceOn(); $('eVoiceRow').hidden = !enCanSpeak();
  setDiff(race.diff);
  const sel = nhPacks(), words = new Set(); for (const p of sel) for (const w of p.vocab) words.add(nhEn(w.en) + '|' + nhJa(w.ja));
  const start = $('eStart'); start.disabled = !sel.length || words.size < 4;
  start.textContent = !sel.length ? 'Pick a unit first' : words.size < 4 ? 'Pick more words' : 'Race: ' + nhTopicName(nhTopic());
  $('nhCount').textContent = sel.length ? words.size + ' word' + (words.size === 1 ? '' : 's') + ' from ' + sel.length + ' part' + (sel.length === 1 ? '' : 's') + ' of ' + bk.title : 'Pick one or more units.';
  $('eRec').textContent = st.races ? 'On this device: ' + st.right + ' of ' + st.asked + ' questions right in ' + st.races + ' English race' + (st.races === 1 ? '' : 's') + '.' : 'Answer right for a turbo and a strong item!';
}
function nhToggle(key) {
  const i = NH.sel.units.indexOf(key); if (i >= 0) NH.sel.units.splice(i, 1); else NH.sel.units.push(key);
  nhFixSel(); nhSaveSel(); renderEnglishMenu();
  const all = [...($('nhUnits').children || []), ...($('nhMore').children || [])], b = all.find(x => x.dataset && x.dataset.id === key); // the chips were rebuilt: keep focus on this one
  if (b && b.focus) b.focus({ preventScroll: true });
}
function nhBook(b) { if (!NH_BOOKS.includes(b) || b === NH.sel.book) return; NH.sel.book = b; NH.sel.units = [NH.data[b].parts[0].key]; nhSaveSel(); renderEnglishMenu(); }
function nhAll(on) { NH.sel.units = on ? NH.data[NH.sel.book].parts.filter(p => !p.extra).map(p => p.key) : []; nhSaveSel(); renderEnglishMenu(); }
function nhKind(k) { if (!NH_KINDS[k]) return; NH.sel.kind = k; nhSaveSel(); renderEnglishMenu(); }
function nhMpNote() { // the 2 Players menu uses the book and units picked in English Challenge
  const n = $('mpNHNote'); if (!n) return;
  const on = MP.game === 'english' && MP.level === 'nh'; n.hidden = !on; if (!on) return;
  nhLoadSel(); nhReady(); nhLoad(); nhFixSel();
  n.textContent = (NH.sel.units.length ? 'Questions from ' + nhTopicName(nhTopic()) : 'Questions from ' + NH_SHORT[NH.sel.book] + ' Unit 1') + '. Pick the book and units in English Challenge.';
}
for (const b of NH_BOOKS) $('nhB' + b).onclick = () => nhBook(b);
for (const k in NH_KINDS) $('nhK' + k).onclick = () => nhKind(k);
$('nhAll').onclick = () => nhAll(true);
$('nhNone').onclick = () => nhAll(false);
$('nhRetry').onclick = () => { nhLoad(true); nhSrcNote(); };
$('eLnh').onclick = () => enSetLevel('nh');
$('mpLnh').onclick = () => { MP.level = 'nh'; renderMultiMenu(); };
if (window.__pinoTest) Object.assign(window.__pinoTest, { NH, NH_SOURCE, NH_KINDS, nhOK, nhModel, nhParseFile, nhUse, nhSnapshot, nhReady, nhLoad, nhGive, nhSetSource, nhInfo, nhApiSel, nhPacks, nhTopic, nhTopicName, nhPrepRun, nhChoices, nhMake, nhMenu, nhToggle, nhBook, nhAll, nhKind, nhMpNote, nhSpeak });
