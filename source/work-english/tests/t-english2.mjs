// speech: a fake browser voice
import { clockStep, $el as $ } from './env.mjs';
const said = []; let cancels = 0;
globalThis.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
globalThis.speechSynthesis = { getVoices: () => [{ lang: 'ja-JP', name: 'Kyoko', localService: true }, { lang: 'en-GB', name: 'Daniel' }, { lang: 'en-US', name: 'Samantha', localService: true }], speak: u => said.push(u), cancel: () => cancels++ };
const { R } = await import('./shim.mjs');
const errs = []; const oe = console.error; console.error = (...a) => { errs.push(a.join(' ')); oe(...a); };
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart, EN = T.EN;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
step(10);
T.setMode('race'); T.showEnglishMenu(); step(2);
ok(!$('eVoiceRow').hidden && $('eVoice').checked, 'speech option shows where the browser has a voice');
let types = new Set(); for (let k = 0; k < 300; k++) types.add(T.enMake('animals', k % 8).type);
ok(types.has('listen') && types.has('pic') && types.has('word'), 'listening questions appear when a voice exists: ' + [...types]);
T.startEnglishRace(); step(30 * 7);
said.length = 0; T.enAsk(); const q = EN.ask;
if (q.sayFirst) ok(said.length === 1 && said[0].text === q.sayFirst && said[0].lang === 'en-US' && said[0].voice.name === 'Samantha' && said[0].rate < 1, 'the question is read aloud in an English voice: ' + said.map(u => u.text + ' / ' + (u.voice && u.voice.name)).join(','));
else ok(said.length === 0, 'a picture question is not read aloud before the answer');
clockStep(400); T.enChoose(q.ans);
ok(said.at(-1).text === q.sayAfter, 'the answer is read aloud after answering: ' + said.at(-1).text);
step(60);
// a listening question shows the speaker button and no word
let lq = null; for (let k = 0; k < 400 && !lq; k++) { const x = T.enMake('animals', k % 8); if (x.type === 'listen') lq = x; }
EN.run.bag.unshift([lq.pid, lq.k]); T.player.item = 'oil';
const orig = Math.random; Math.random = () => .1; T.enAsk(); Math.random = orig;
ok(EN.ask.type === 'listen' && !$('eaShow').hidden && said.at(-1).text === EN.ask.word, 'listen question: says the word, offers "Show the word"');
$('eaShow').click(); ok($('eaShow').hidden, 'Show the word reveals it');
clockStep(400); T.enChoose(EN.ask.ans); step(60);
ok(T.player.item === 'oil' && T.player.s.boost > 0, 'holding an item: a right answer still gives the turbo and keeps the item');
// turning speech off
$('eVoice').checked = false; $('eVoice').onchange({ target: $('eVoice') });
ok(T.prefs ? T.prefs().enVoice === false : JSON.parse(localStorage.getItem('pinoKart.practice.prefs.v1')).enVoice === false, 'speech setting saved in practice prefs');
said.length = 0; T.enAsk(); clockStep(400); T.enChoose(EN.ask.ans);
ok(said.length === 0, 'no speech when turned off');
let tt = new Set(); for (let k = 0; k < 200; k++) tt.add(T.enMake('animals', k % 8).type); ok(!tt.has('listen'), 'no listening questions when speech is off');
$('eVoice').checked = true; $('eVoice').onchange({ target: $('eVoice') });
const c0 = cancels; T.showModes(); step(2); ok(cancels > c0 && !EN.ask, 'speech stops when leaving');
ok(errs.length === 0, 'no errors ' + errs.join('|'));
console.log(fail ? fail + ' FAILED' : 'ALL OK');
process.exit(0);
