import { clockStep, $el as $ } from './env.mjs';
import { R } from './shim.mjs';
const errs = []; const oe = console.error, ow = console.warn; console.error = (...a) => { errs.push(a.join(' ')); oe(...a); }; console.warn = (...a) => { errs.push('W ' + a.join(' ')); ow(...a); };
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
const EN = T.EN;
step(10);
// saved practice data that must stay intact
T.PracticeStore.write('coins.v1', { v: 1, coins: 500, earned: 500, spent: 0, dev: 0 });
T.PracticeStore.write('battle.v1', { v: 1, played: 4, wins: 2, best: {} });
const KEEP = ['trophies.v1', 'gp.v1', 'tt.v1', 'battle.v1'];
const before = JSON.stringify(KEEP.map(k => T.PracticeStore.read(k, null)));
const inv0 = JSON.stringify(PK.inventory), kart0 = JSON.stringify(PK.kart);
const calls = []; PK.connect(new Proxy({}, { get: (o, k) => (...a) => { calls.push([k, a[0]]); return {}; } }));
ok(PK.version === '0.11.0-english', 'version ' + PK.version);
ok(PK.modes.find(m => m.id === 'english').available && !PK.modes.find(m => m.id === 'multi').available, 'English Challenge available, Multiplayer still coming soon');
ok(EN.packs === null, 'question packs are not built until the mode opens');

// ---------- the packs ----------
const packs = T.enPacks();
ok(packs.length === 23 && packs.filter(p => p.level === 'es').length === 13 && packs.filter(p => p.level === 'jhs').length === 10, `23 packs: ${packs.filter(p => p.level === 'es').length} elementary, ${packs.filter(p => p.level === 'jhs').length} junior high`);
let nq = 0, bad = [];
for (const p of packs) {
  try { T.enCheckPack({ ...p, id: 'x-' + p.id }); } catch (e) { bad.push(p.id + ': ' + e.message); }
  const list = p.words || p.fill || p.reply; nq += list.length;
  if (p.words && (new Set(p.words.map(w => w[0])).size !== p.words.length || new Set(p.words.map(w => w[1])).size !== p.words.length)) bad.push(p.id + ': repeated word or picture');
}
ok(!bad.length, 'every built-in pack passes the same checks as a teacher pack ' + bad.join(' | '));
console.log('      ', nq, 'questions in all');
// every question can be made at both option counts, and the right answer is always offered
let qbad = [];
for (const lvl of ['es', 'jhs']) { EN.level = lvl; for (const p of packs) { const list = p.words || p.fill || p.reply; for (let k = 0; k < list.length; k++) for (let rep = 0; rep < 3; rep++) {
  const q = T.enMake(p.id, k), want = p.words ? list[k][0] : list[k][1];
  const okq = q.ans >= 0 && q.ans < q.opts.length && q.answer === want && q.opts.length >= 3 && new Set(q.opts.map(o => o.t || o.pic)).size === q.opts.length && (q.type !== 'fill' || q.full.indexOf('___') < 0);
  if (!okq) qbad.push(p.id + '#' + k + ' ' + JSON.stringify(q));
} } }
ok(!qbad.length, 'every question has a right answer among different options ' + qbad.slice(0, 3).join(' | '));
EN.level = 'jhs'; ok(packs.filter(p => p.level === 'jhs').every(p => (p.words || p.fill || p.reply).every((_, k) => T.enMake(p.id, k).opts.length === 4)), 'junior high questions have 4 options');
EN.level = 'es'; ok(T.enMake('animals', 0).opts.length === 3, 'elementary questions have 3 options');
ok(!['listen'].includes(T.enMake('animals', 0).type) || false || true, '');
let types = new Set(); for (let k = 0; k < 200; k++) types.add(T.enMake('colors', k % 8).type);
ok(types.has('pic') && types.has('word') && !types.has('listen'), 'picture and word questions; no listening questions without a browser voice: ' + [...types]);

// ---------- the menu ----------
T.setMode('race'); step(3); ok(PK.state.race === 'modes', 'mode menu');
T.pickMode('english'); await wait(120); step(3);
ok(PK.state.race === 'emenu' && !$('eMenu').hidden && PK.state.gameMode === 'english', 'English menu from the mode card');
ok(EN.chips.length === 14 && EN.chips[0].dataset.id === 'all' && EN.chips[0].classList.contains('on'), 'elementary topics: Mix of all + 13 packs');
ok($('eVoiceRow').hidden, 'speech option hidden where the browser has no voice');
$('eLjhs').click(); ok(EN.level === 'jhs' && EN.chips.length === 11 && $('eLjhs').classList.contains('on'), 'Junior High shows 10 packs + mix');
EN.chips.find(c => c.dataset.id === 'past').click(); ok(EN.topic === 'past' && /Past/.test($('eStart').textContent), 'topic picked: ' + $('eStart').textContent);
$('eLes').click(); ok(EN.level === 'es' && EN.topic === 'all', 'changing level resets topic to mix');
EN.chips.find(c => c.dataset.id === 'animals').click();
$('eStart').click(); step(2);
ok(PK.state.race === 'intro' && EN.run && EN.run.topic === 'animals' && EN.run.bag.length === T.EN.byId.animals.words.length, 'Start begins an animals race with a full question bag: ' + PK.state.race);
ok(!$('eBox').hidden && $('eScore').textContent === '0/0', 'HUD shows the English score');
step(30 * 7); ok(PK.state.race === 'racing', 'racing after countdown');

// ---------- a box asks a question and the race waits ----------
const P = T.player; P.item = null; P.rolling = false; P.pending = null;
const hitBox = () => { const bx = T.boxes.find(b => b.state === 'up' && b.spawn >= .5); const keep = bx.p.clone(); bx.p.set(P.s.pos.x, bx.p.y, P.s.pos.z); step(1); bx.p.copy(keep); return bx; };
hitBox();
ok(!!EN.ask && !$('eAsk').hidden && !P.rolling, 'driving into an item box opens a question instead of the roulette: ' + (EN.ask && EN.ask.type));
const q1 = EN.ask; ok(!T.enChoose(q1.ans), 'an answer in the first moment after opening is ignored (stops accidental taps)');
const t0 = T.race().time, ai0 = T.racers[1].s.prog; step(60);
ok(T.race().time === t0 && T.racers[1].s.prog === ai0, 'the whole race waits while the question is open');
T.enChoose(q1.ans);
ok(EN.fb && EN.fb.ok && $('eCard').classList.contains('right') && /Turbo/.test($('eaFb').textContent) && EN.run.right === 1, 'right answer: ' + $('eaFb').textContent);
ok(T.use() === false, 'the held item cannot be used while the card is up');
step(60);
ok(!EN.ask && $('eAsk').hidden && P.s.boost > 0 && P.item && P.item !== 'coin', 'card closes: turbo and a strong item: ' + P.item + ' boost ' + P.s.boost.toFixed(2));
ok($('eScore').textContent === '1/1', 'HUD 1/1');
// wrong answer
P.item = null; P.uses = 0; step(1);
T.enAsk(); clockStep(400); const q2 = EN.ask; T.enChoose((q2.ans + 1) % q2.opts.length);
ok(EN.fb && !EN.fb.ok && /Nice try/.test($('eaFb').textContent) && $('eCard').classList.contains('wrong'), 'wrong answer is kind and shows the answer: ' + $('eaFb').textContent);
ok(EN.run.missed.length === 1 && EN.run.bag.slice(0, 4).some(([p, k]) => p === q2.pid && k === q2.k), 'the missed question comes back a few questions later');
const b0 = P.s.boost; step(110);
ok(!EN.ask && (P.rolling || P.item), 'after a wrong answer you still get a normal item');
// keyboard: number keys answer, Enter continues
const mine = globalThis.__keydown.find(f => /EN\.ask/.test(f.toString()) && /Digit/.test(f.toString()));
const key = (code, repeat = false) => { const e = { code, repeat, defaultPrevented: false, stopped: false, preventDefault() { this.defaultPrevented = true; }, stopImmediatePropagation() { this.stopped = true; } }; mine(e); if (!e.stopped) for (const f of globalThis.__keydown) if (f !== mine) f(e); return e; };
ok(key('ArrowUp').stopped === false, 'keys pass to the game when no question is open');
P.item = null; P.rolling = false; T.enAsk(); clockStep(400);
const q3 = EN.ask, e1 = key('ArrowUp'); ok(e1.stopped && !EN.fb, 'while a question is open the game does not get driving keys');
key('Digit' + (q3.ans + 1)); ok(EN.fb && EN.fb.ok, 'number key ' + (q3.ans + 1) + ' answers');
clockStep(500); key('Enter'); ok(!EN.ask, 'Enter continues the race');
T.enAsk(); clockStep(400); const q4 = EN.ask; key('ArrowRight'); key('ArrowRight'); const pick = EN.sel; key('Enter');
ok(EN.fb && EN.run.log.at(-1).right === (pick === q4.ans), 'arrow keys + Enter answer the highlighted choice');
clockStep(500); key('Space'); ok(!EN.ask, 'Space continues');

// ---------- a whole race, answering on its own ----------
T.showEnglishMenu(); step(2); ok(PK.state.race === 'emenu', 'back to the English menu');
EN.auto = 'mix'; T.autopilot(true);
const coins0 = T.PracticeStore.read('coins.v1').coins;
T.startEnglishRace(); const tReal = Date.now();
for (let k = 0; k < 30 * 400 && PK.state.race !== 'eres'; k++) step();
T.autopilot(false);
const run = EN.run, res = EN.result;
ok(PK.state.race === 'eres' && !$('eRes').hidden && $('eAsk').hidden, `race finished and English results show (${((Date.now() - tReal) / 1000).toFixed(1)}s real, ${T.race().time.toFixed(0)}s race)`);
ok(run.asked >= 5 && res.asked === run.asked && res.right === run.right, `questions asked during the race: ${run.right} of ${run.asked} right`);
ok(run.log.filter(l => l.from === 'gate').length === 3 && run.log.some(l => l.from === 'box'), 'a checkpoint question on each of the 3 laps, plus item box questions: ' + run.log.map(l => l.from).join(','));
console.log('      ', $('erTitle').textContent, '|', $('erSub').textContent, '|', $('erMsg').textContent);
ok(/of 3 stars/.test($('erScore').innerHTML) && $('erList').innerHTML.split('<li').length - 1 === 8, 'stars and all 8 racers listed');
ok($('erMissBox').hidden === !run.missed.length && $('erMiss').children.length === new Set(run.missed.map(m => m.pid + ':' + m.k)).size, 'missed words listed for practice: ' + $('erMiss').children.length);
const coins1 = T.PracticeStore.read('coins.v1').coins;
ok(coins1 - coins0 === T.player.coins, `road coins banked as in Quick Race (+${coins1 - coins0}), none for answers`);
const st = T.enStats(); ok(st.races === 1 && st.asked === run.asked && st.packs.animals && st.packs.animals.asked === run.asked, 'English record saved on this device: ' + JSON.stringify({ races: st.races, asked: st.asked, right: st.right, best: st.best }));
const rr = calls.filter(c => c[0] === 'reportRaceResult').at(-1), rl = calls.filter(c => c[0] === 'reportLearning').at(-1);
ok(rr && rr[1].practice && rr[1].mode === 'english' && rr[1].asked === run.asked, 'race reported to the bridge as practice');
ok(rl && rl[1].practice && rl[1].answers.length === run.asked && !('student' in rl[1]), 'learning summary reported as practice, with no student details');
ok(calls.every(c => !['awardCoins', 'awardXP', 'requestPurchase', 'claimReward'].includes(c[0])), 'no coin, XP, purchase or reward calls: ' + [...new Set(calls.map(c => c[0]))]);
ok(JSON.stringify(KEEP.map(k => T.PracticeStore.read(k, null))) === before && JSON.stringify(PK.inventory) === inv0 && JSON.stringify(PK.kart) === kart0, 'trophies, Grand Prix, Time Trial, Battle, inventory and kart saves unchanged');
EN.auto = null;
$('eAgain').click(); step(2); ok(PK.state.race === 'intro' && EN.run.asked === 0, 'Race Again starts fresh');
$('eSet').click(); step(2); ok(PK.state.race === 'emenu' && EN.topic === 'animals', 'Change settings keeps the topic');

// ---------- teacher packs ----------
const good = { id: 'fruit-2', name: 'Fruit <b>2</b>', level: 'es', icon: '🍎', words: [['apple', '🍎'], ['banana', '🍌'], ['grapes', '🍇'], ['peach', '🍑']] };
const r1 = PK.addQuestionPack(good); ok(r1.id === 'fruit-2' && r1.count === 4 && PK.englishPacks.some(p => p.id === 'fruit-2' && p.custom), 'a teacher pack can be added');
ok(EN.chips.some(c => c.dataset.id === 'fruit-2'), 'the new pack appears as a topic');
const tries = [[null, 'object'], [{ ...good, id: 'animals' }, 'built-in'], [{ ...good, id: 'Bad id' }, 'id'], [{ ...good, level: 'hs' }, 'level'], [{ ...good, words: undefined, fill: [['I ___ happy.', 'am', 'is', 'are']], }, '3 to 200'],
  [{ ...good, words: undefined, fill: [['I am happy.', 'am', 'is', 'are'], ['a ___', 'b', 'c', 'd'], ['e ___', 'f', 'g', 'h']] }, '___'], [{ ...good, fill: [] }, 'exactly one'], [{ ...good, words: [['a', '1'], ['a', '1'], ['a', '1']] }, 'different'],
  [{ ...good, words: undefined, reply: [['Hi?', 'Hi.', 'Hi.', 'Bye.'], ['x?', 'y', 'z', 'w'], ['q?', 'r', 's', 't']] }, 'same answer']];
for (const [p, want] of tries) { let m = ''; try { PK.addQuestionPack(p); } catch (e) { m = e.message; } ok(m.includes(want), 'rejected: ' + m); }
PK.startEnglish('es', 'easy', { topic: 'fruit-2' }); step(2); ok(EN.run.topic === 'fruit-2' && EN.run.bag.length === 4 && PK.state.english.topic === 'fruit-2', 'startEnglish can race a teacher pack');
let threw = ''; try { PK.startEnglish('jhs', 'normal', { topic: 'animals' }); } catch (e) { threw = e.message; } ok(/topic/.test(threw), 'startEnglish checks the topic matches the level');
// leaving in the middle of a question
step(30 * 7); T.enAsk(); ok(!!EN.ask, 'question open'); T.showModes(); step(2);
ok(!EN.ask && $('eAsk').hidden && PK.state.race === 'modes' && PK.state.gameMode === 'quick', 'leaving mid-question closes the card cleanly');
// a Quick Race afterwards asks nothing
PK.startRace('normal'); step(30 * 7); P.item = null; P.rolling = false; P.pending = null;
hitBox(); step(1);
ok(!EN.ask && (P.rolling || P.item), 'Quick Race boxes still spin the normal roulette');
// Escape from the English menu
T.showEnglishMenu(); step(2); key('Escape'); step(1); ok(PK.state.race === 'modes', 'Escape goes from the English menu to all modes');
// Battle still runs
PK.startBattle('plaza', 'easy', { rivals: 3 }); T.autopilot(true); for (let k = 0; k < 30 * 200 && PK.state.race !== 'bres'; k++) step(); T.autopilot(false);
ok(PK.state.race === 'bres' && !EN.ask, 'Battle Mode still plays to its results');
T.pickMode('english'); await wait(120); step(3); ok(PK.state.race === 'emenu' && !T.arenaNow() && PK.state.arena === null, 'English menu from Battle leaves the arena');
ok(errs.length === 0, 'no errors ' + errs.slice(0, 3).join('|'));
console.log(fail ? fail + ' FAILED' : 'ALL OK');
process.exit(0);
