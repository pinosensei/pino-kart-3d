// Phase 13: English Challenge asks NH Interactive's New Horizon words.
// Run in a folder with three@0.170.0: node build.mjs out.html game.mjs && node t-nh.mjs out.html path/to/portal-data.js
import { clockStep, $el as $ } from './env.mjs';
import fs from 'fs';
const [, , OUT, PORTAL] = process.argv;
const html = fs.readFileSync(OUT, 'utf8'), portalText = fs.readFileSync(PORTAL, 'utf8');
$('nhSnap').textContent = html.match(/<script type="application\/json" id="nhSnap">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g, '</');
const said = []; let cancels = 0;
globalThis.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
globalThis.speechSynthesis = { getVoices: () => [{ lang: 'en-US', name: 'Samantha', localService: true }], speak: u => said.push(u), cancel: () => cancels++ };
globalThis.location = { href: 'https://example.school/dashboard/', origin: 'https://example.school' };
const fetches = []; let netMode = 'down';
globalThis.fetch = async (url, opt) => {
  fetches.push({ url, opt });
  if (netMode === 'down') throw new TypeError('Failed to fetch');
  if (netMode === 'bad') return { ok: true, status: 200, text: async () => 'alert(1); const PORTAL_DATA = {"nh1": 1};' };
  if (netMode === '404') return { ok: false, status: 404, text: async () => '' };
  return { ok: true, status: 200, text: async () => portalText };
};
const { R } = await import('./shim.mjs');
const errs = []; const oe = console.error, ow = console.warn; console.error = (...a) => { errs.push(a.join(' ')); oe(...a); }; console.warn = (...a) => { errs.push('W ' + a.join(' ')); ow(...a); };
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart, EN = T.EN, NH = T.NH, MP = T.MP;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
const tick = () => new Promise(r => setTimeout(r, 5));
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
step(10);
const calls = []; PK.connect(new Proxy({}, { get: (o, k) => (...a) => { calls.push([k, a[0]]); return {}; } }));
const PORTAL_DATA = JSON.parse(portalText.replace(/^\s*const\s+PORTAL_DATA\s*=\s*/, '').replace(/;\s*$/, ''));
const lsKeys = () => Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));

ok(PK.version === '0.16.0-class-catch', 'version ' + PK.version);
ok(NH.data === null && fetches.length === 0, 'nothing is read or fetched until New Horizon is picked');

// ---------- the bundled copy matches the site's file ----------
const site = T.nhModel(PORTAL_DATA, false), copy = (T.nhReady(), { books: NH.data, byId: NH.byId });
ok(NH.from === 'copy' && NH.taken === 'Dec 8, 2026', 'bundled copy read when needed: ' + NH.taken);
const sig = m => JSON.stringify(['nh1', 'nh2', 'nh3'].map(b => m.books[b].parts.map(p => [p.key, p.name, p.count, m.byId[p.id].vocab.map(w => w.en + '=' + w.ja).join('|')])));
ok(sig(site) === sig(copy), 'the bundled copy gives exactly the same units and words as the site file');
const units = b => site.books[b].parts.filter(p => !p.extra).length, extras = b => site.books[b].parts.filter(p => p.extra).length;
ok(units('nh1') === 10 && units('nh2') === 7 && units('nh3') === 6, 'units: NH1 ' + units('nh1') + ', NH2 ' + units('nh2') + ', NH3 ' + units('nh3'));
console.log('       extras: NH1 ' + extras('nh1') + ', NH2 ' + extras('nh2') + ', NH3 ' + extras('nh3'));
let raw = 0, used = 0; for (const b of ['nh1', 'nh2', 'nh3']) { for (const u of Object.values(PORTAL_DATA[b].units)) raw += u.words.length; for (const e of PORTAL_DATA[b].extras || []) raw += e.words.length; }
for (const id in site.byId) used += site.byId[id].vocab.length;
const skipped = []; for (const b of ['nh1', 'nh2', 'nh3']) for (const u of Object.values(PORTAL_DATA[b].units)) for (const w of u.words) if (!T.nhOK.jp2en({ en: w.english, ja: w.japanese })) skipped.push(w.english + ' = ' + w.japanese);
ok(used >= raw * .95, `words used: ${used} of ${raw} (skipped notes like “${skipped[0]}”, and repeats in the same unit)`);
for (const b of ['nh1', 'nh2', 'nh3']) for (const p of site.books[b].parts) if (!p.extra) console.log(`       ${b} ${p.name} “${p.sub}”: ${p.count} words`);

// ---------- every word makes a fair question of every kind ----------
let checked = 0, badQ = [];
for (const b of ['nh1', 'nh2', 'nh3']) for (const p of NH.data[b].parts) {
  NH.sel.book = b; NH.sel.units = [p.key]; T.nhPrepRun();
  const pk = NH.byId[p.id];
  for (let k = 0; k < pk.vocab.length; k++) for (const kind of ['jp2en', 'en2jp']) {
    NH.pool.kind = kind; const q = T.enMake(p.id, k), w = pk.vocab[k]; checked++;
    const texts = q.opts.map(o => o.t), right = q.type === 'jp2en' ? w.en : w.ja;
    const isJa = s => /[぀-ヿ㐀-鿿]/.test(s);
    const wrongs = q.opts.filter((_, i) => i !== q.ans).map(o => o.t);
    if (q.opts.length !== 4 || texts[q.ans] !== right || new Set(texts).size !== 4) badQ.push(p.id + ' ' + w.en + ' ' + texts);
    else if (q.type === 'jp2en' ? texts.some(isJa) && !isJa(w.en) : !texts.every(isJa)) badQ.push('side ' + w.en + ' ' + texts);
    else if (pk.vocab.some(x => x !== w && (x.en === w.en || x.ja === w.ja) && wrongs.includes(q.type === 'jp2en' ? x.en : x.ja))) badQ.push('twin ' + w.en);
  }
}
ok(!badQ.length, `${checked} questions checked: 4 different choices, the right one among them, wrong ones never another word with the same English or meaning` + (badQ.length ? ' BAD ' + badQ.slice(0, 5).join(' / ') : ''));
NH.pool = null; NH.sel.book = 'nh1'; NH.sel.units = ['u1']; NH.sel.kind = 'mix';

// ---------- the menu ----------
T.setMode('race'); step(2); T.pickMode('english'); step(2);
ok(PK.state.race === 'emenu' && EN.level === 'nh' && !$('eNH').hidden && $('eNH').parentNode === $('eMenu'), 'first time: English menu opens on NH Interactive and asks the grade and units');
await tick(); step(1);
netMode = 'down'; NH.tried = false;
$('eLnh').click(); step(1);
ok(EN.level === 'nh' && !$('eNH').hidden && $('eTopics').hidden && $('eTopicsH').hidden && $('eLnh').classList.contains('on'), 'New Horizon level shows book, units and question kind in place of topics');
ok(fetches.length === 2 && fetches[1].url === 'https://pinosensei.github.io/nh-interactive-dev/portal-data.js' && fetches[0].opt.cache === 'no-cache' && fetches[0].opt.credentials === 'omit', 'picking New Horizon asks NH Interactive for portal-data.js once (read only, no cookies)');
ok(/Getting the newest/.test($('nhSrc').textContent) && !$('eStart').disabled, 'while it loads, the saved copy is ready and Start works');
await tick(); step(1);
ok(NH.from === 'copy' && NH.failed && /couldn’t be reached/.test($('nhSrc').textContent) && !$('nhRetry').hidden, 'no network: the saved copy is used and says so, with Try again');
netMode = 'site'; $('nhRetry').click(); await tick(); step(1);
ok(NH.from === 'site' && !NH.failed && /read just now/.test($('nhSrc').textContent) && $('nhRetry').hidden && fetches.length === 3, 'Try again reads the site’s file: ' + $('nhSrc').textContent);
ok(sig({ books: NH.data, byId: NH.byId }) === sig(site), 'the fetched file gives the same words as reading it here');
T.nhLoad(); ok(fetches.length === 3, 'fetched once per visit');
const chips = () => $('nhUnits').children, more = () => $('nhMore').children;
ok(chips().length === 10 && more().length === extras('nh1') && chips()[0].classList.contains('on'), 'NH1: 10 unit chips, ' + more().length + ' more readings, Unit 1 picked: ' + chips().map(c => c.dataset.id).join(','));
ok($('eStart').textContent === 'Race: NH1 Unit 1' && /words from 1 part of New Horizon 1/.test($('nhCount').textContent), 'start button and word count: ' + $('nhCount').textContent);
chips()[1].click(); chips()[2].click(); step(1);
ok(NH.sel.units.join() === 'u1,u2,u3' && $('eStart').textContent === 'Race: NH1 Units 1–3', 'pick several units: ' + $('eStart').textContent);
more()[5].click(); ok(NH.sel.units.join() === 'u1,u2,u3,x5' && $('eStart').textContent === 'Race: NH1 Units 1–3 + Gon, the Fox' && $('nhMoreBox').open, 'an extra reading can be added: ' + $('eStart').textContent);
more()[5].click(); chips()[0].click(); chips()[1].click(); chips()[2].click();
ok(!NH.sel.units.length && $('eStart').disabled && $('eStart').textContent === 'Pick a unit first', 'with no unit picked, Start waits');
$('nhAll').click(); ok(NH.sel.units.length === 10 && !$('eStart').disabled && $('eStart').textContent === 'Race: NH1 Units 1–10', 'All units: ' + $('eStart').textContent);
$('nhNone').click(); ok(!NH.sel.units.length, 'Clear');
$('nhBnh2').click(); ok(NH.sel.book === 'nh2' && NH.sel.units.join() === 'u1' && chips().length === 7 && $('nhBnh2').classList.contains('on'), 'NH2 picked: its 7 units, Unit 1 to start');
chips()[2].click(); chips()[4].click(); $('nhKen2jp').click();
ok(NH.sel.kind === 'en2jp' && $('nhKen2jp').classList.contains('on'), 'question kind can be set');
const saved = T.PracticeStore.read('prefs.v1', {}).enNH;
ok(saved && saved.book === 'nh2' && saved.units.join() === 'u1,u3,u5' && saved.kind === 'en2jp', 'the choice is remembered on this device: ' + JSON.stringify(saved));
$('eLjhs').click(); ok(!$('eTopics').hidden && $('eNH').hidden && !$('eStart').disabled && /Start|Race/.test($('eStart').textContent), 'back to Junior High: topics again, Start works');
$('eLnh').click();

// ---------- a whole race ----------
const coins0 = (T.PracticeStore.read('coins.v1', {}) || {}).coins || 0;
EN.auto = 'mix'; T.autopilot(true); T.startEnglishRace();
const allowed = new Set(['nh:nh2:u1', 'nh:nh2:u3', 'nh:nh2:u5']);
ok(EN.run.level === 'nh' && EN.run.topic === 'nh2:u1,u3,u5' && EN.run.bag.every(([p]) => allowed.has(p)), 'race questions come only from NH2 Units 1, 3 and 5 (' + EN.run.bag.length + ' words)');
const seenTypes = new Set(); let firstQ = null, cardOK = true;
for (let k = 0; k < 30 * 400 && PK.state.race !== 'eres'; k++) {
  step();
  if (EN.ask && !EN.fb) { const q = EN.ask; firstQ ||= { ...q, tag: $('eaTag').textContent, big: q.big }; seenTypes.add(q.type); if (!allowed.has(q.pid) || q.type === 'jp2en') cardOK = false; }
}
T.autopilot(false); EN.auto = null;
const run = EN.run;
ok(PK.state.race === 'eres' && run.asked >= 5, `race finished: ${run.right} of ${run.asked} right`);
ok(cardOK && [...seenTypes].every(t => t === 'en2jp' || t === 'nhlisten'), 'English → 日本語 setting: only meaning and listening questions: ' + [...seenTypes]);
console.log('       first card:', firstQ.tag, '|', firstQ.prompt, '|', firstQ.big || '(listen)', '|', firstQ.opts.map(o => o.t).join(' / '));
ok(/New Horizon, NH2 Units 1, 3, 5/.test($('erSub').textContent), 'results say what was practised: ' + $('erSub').textContent);
const st = T.enStats();
ok(Object.keys(st.packs).some(k => k.startsWith('nh:nh2:')) && st.last.level === 'nh' && st.last.topic === 'nh2:u1,u3,u5', 'practice record saved on this device by unit: ' + Object.keys(st.packs).join(','));
const miss = $('erMiss').children; ok(miss.length === new Set(run.missed.map(m => m.pid + ':' + m.k)).size && run.missed.every(m => m.en && m.ja), 'missed words listed with English and Japanese: ' + miss.length);
const rl = calls.filter(c => c[0] === 'reportLearning').at(-1);
ok(rl && rl[1].practice && rl[1].level === 'nh' && rl[1].topic === 'nh2:u1,u3,u5' && rl[1].answers.length === run.asked, 'learning summary to the bridge: practice only, level nh');
ok(calls.every(c => !['awardCoins', 'awardXP', 'requestPurchase', 'claimReward'].includes(c[0])), 'no coin, XP, purchase or reward calls');
ok(((T.PracticeStore.read('coins.v1', {}) || {}).coins || 0) - coins0 === T.player.coins, 'road coins banked as in Quick Race, none for answers');

// ---------- the card: Japanese → English, English → Japanese, listening ----------
NH.sel.kind = 'mix'; PK.startEnglish('nh', 'easy', { book: 'nh1', units: [4], kind: 'mix' }); step(30 * 7);
ok(EN.run.topic === 'nh1:u4' && NH.sel.kind === 'mix', 'startEnglish(nh) with book, units and kind');
const want = { jp2en: null, en2jp: null, nhlisten: null };
for (let k = 0; k < 400 && Object.values(want).some(v => !v); k++) { const q = T.enMake(EN.run.bag[k % EN.run.bag.length][0], EN.run.bag[k % EN.run.bag.length][1]); want[q.type] ||= q; }
ok(Object.values(want).every(Boolean), 'Mix gives all three kinds');
for (const type of ['jp2en', 'en2jp', 'nhlisten']) {
  const q = want[type]; EN.run.bag.unshift([q.pid, q.k]); T.player.item = 'oil'; said.length = 0;
  const orig = Math.random; Math.random = () => type === 'nhlisten' ? .1 : type === 'jp2en' ? .4 : .8; T.enAsk(); Math.random = orig;
  const a = EN.ask, pic = $('eaPic').children;
  if (type === 'jp2en') ok(a.type === 'jp2en' && pic[0].textContent === a.ja && /nhbig/.test(pic[0].className) && a.opts.every(o => !/[぀-ヿ一-鿿]/.test(o.t)) && said.length === 0, `日本語 → English: shows “${a.ja}”, English choices (${a.opts.map(o => o.t).join(' / ')}), nothing read aloud first`);
  if (type === 'en2jp') ok(a.type === 'en2jp' && pic[0].textContent === a.en && said[0] && said[0].text === a.sayFirst, `English → 日本語: shows and says “${a.en}”, Japanese choices (${a.opts.map(o => o.t).join(' / ')})`);
  if (type === 'nhlisten') { ok(a.type === 'nhlisten' && /🔊/.test(pic[0].textContent) && !$('eaShow').hidden && said[0].text === a.sayFirst, 'Listen: says “' + a.sayFirst + '”, offers Show the word'); $('eaShow').click(); ok($('eaPic').children[0].textContent === a.en, 'Show the word shows the English'); }
  clockStep(400); T.enChoose((a.ans + 1) % 4);
  ok($('eaPic').children[0].textContent === a.en && $('eaPic').children[1].textContent === a.ja && said.at(-1).text === T.nhSpeak(a.en) && $('eaFb').textContent.includes(a.answer), 'after a wrong answer: word and meaning shown, the English read aloud, the answer named');
  T.enResume(); step(40);
}
ok(T.nhSpeak('sweet(s)') === 'sweets' && T.nhSpeak('Call me …') === 'Call me' && T.nhSpeak('(Riko)’s') === 'Riko’s', 'the voice reads words without brackets or “…”');
let threw = ''; try { PK.startEnglish('nh', 'easy', { book: 'nh3', units: [9] }); } catch (e) { threw = e.message; } ok(/units must be/.test(threw), 'startEnglish refuses a unit the book doesn’t have: ' + threw);
threw = ''; try { PK.startEnglish('nh', 'easy', { book: 'nh4' }); } catch (e) { threw = e.message; } ok(/book must be/.test(threw), 'and an unknown book');

// ---------- the dashboard can hand the words over ----------
const info = PK.useNewHorizonData(PORTAL_DATA);
ok(info.source === 'dashboard' && info.books.length === 3 && info.books[0].units.length === 16, 'useNewHorizonData(PORTAL_DATA): nothing fetched, ' + info.books.map(b => b.id + ' ' + b.units.length).join(', '));
threw = ''; try { PK.useNewHorizonData({ nh1: {} }); } catch (e) { threw = e.message; } ok(/nh1|units/.test(threw) && PK.newHorizon.source === 'dashboard', 'bad data is refused and the words already here stay');
T.nhLoad(); ok(fetches.length === 3, 'no fetch after the dashboard handed the words over');
ok(PK.setNewHorizonSource('../portal-data.js') === 'https://example.school/portal-data.js', 'setNewHorizonSource accepts a path on the same site');
threw = ''; try { PK.setNewHorizonSource('http://evil.example/x.js'); } catch (e) { threw = e.message; } ok(/https/.test(threw), 'and refuses plain http on another site');
NH.from = 'copy'; NH.tried = false; netMode = 'bad'; T.nhLoad(); await tick();
ok(NH.failed && NH.from === 'copy', 'a file that isn’t plain data (here with code in front) is refused, never run');

// ---------- 2 Players ----------
PK.useNewHorizonData(PORTAL_DATA);
NH.sel.book = 'nh3'; NH.sel.units = ['u2', 'u3']; NH.sel.kind = 'jp2en';
T.showMultiMenu(); step(2); MP.game = 'english'; $('mpLnh').click(); step(1);
ok(MP.level === 'nh' && $('mpLnh').classList.contains('on') && $('eNH').parentNode === $('mpNHSlot') && !$('eNH').hidden && $('nhBnh3').classList.contains('on') && /2 parts of New Horizon 3/.test($('nhCount').textContent), '2 Players menu: the same grade and unit picker, on Grade 9 Units 2–3: ' + $('nhCount').textContent);
{ const ch = [...$('nhUnits').children]; ch.find(c => c.dataset.id === 'u4').click(); step(1); ok(JSON.stringify(NH.sel.units) === '["u2","u3","u4"]' && $('eNH').parentNode === $('mpNHSlot') && [...$('nhUnits').children].find(c => c.dataset.id === 'u4').classList.contains('on'), 'picking a unit in the 2 Players menu: Units 2–4'); }
$('nhBnh2').click(); step(1); ok(NH.sel.book === 'nh2' && $('nhBnh2').classList.contains('on') && $('eNH').parentNode === $('mpNHSlot'), 'picking a grade in the 2 Players menu');
$('nhBnh3').click(); step(1); NH.sel.units = ['u2', 'u3']; T.nhMpNote(); step(1);
$('mpLes').click(); step(1); ok($('eNH').hidden, 'Elementary hides the grade and units');
$('mpLnh').click(); step(1); ok(!$('eNH').hidden, 'NH Interactive shows them again');
const snap = PK.startMultiplayer({ game: 'english', level: 'nh', rivals: 2 }); step(30 * 7);
ok(MP.on && MP.runs.length === 2 && MP.runs.every(r => r.level === 'nh' && r.topic === 'nh3:u2,u3' && r.bag.every(([p]) => p === 'nh:nh3:u2' || p === 'nh:nh3:u3')), 'both players get their own NH3 Units 2–3 question lists');
T.enAsk(); ok(EN.ask && EN.ask.type === 'jp2en' && EN.ask.pid.startsWith('nh:nh3:'), '2-player question card works with New Horizon words');
clockStep(400); T.enChoose(EN.ask.ans); T.enResume(); T.mpOff && T.mpOff(); T.showModes(); step(3);

// ---------- old levels and saves ----------
PK.startEnglish('es', 'easy', { topic: 'animals' }); step(3);
ok(EN.run.level === 'es' && EN.run.bag.every(([p]) => p === 'animals') && T.enMake('animals', 0).type !== 'jp2en', 'Elementary packs work as before');
T.setMode('race'); step(2); T.showMultiMenu(); step(2); MP.game = 'english'; $('mpLnh').click(); step(1); ok($('eNH').parentNode === $('mpNHSlot'), '2 Players menu holds the picker');
T.setMode('race'); step(2); T.pickMode('english'); step(2); $('eLnh').click(); step(1); ok($('eNH').parentNode === $('eMenu') && !$('eNH').hidden, 'English Challenge gets the picker back');
const keys = lsKeys(); ok(keys.every(k => k.startsWith('pinoKart.')), 'only Pino Kart’s own keys are written (no NH Interactive keys): ' + keys.join(', '));
const big = keys.map(k => localStorage.getItem(k).length).reduce((a, b) => Math.max(a, b), 0); ok(big < 20000, 'the words are not copied into storage (largest saved value ' + big + ' characters)');
ok(!errs.length, 'no errors: ' + errs.slice(0, 3).join(' | '));
console.log(fail ? fail + ' FAILED' : 'all passed');
process.exit(fail ? 1 : 0);
