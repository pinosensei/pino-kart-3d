// Phase 14: Class Game test (lobby, monster chase, race, rounds). Run: node build.mjs out.html game.mjs && node t-class.mjs out.html
import { clockStep, $el as $, fireKey } from './env.mjs';
import fs from 'fs';
import * as THREE from 'three';
const html = fs.readFileSync(process.argv[2] || 'out.html', 'utf8');
$('nhSnap').textContent = html.match(/<script type="application\/json" id="nhSnap">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g, '</');
globalThis.location = { href: 'https://example.school/pino/', origin: 'https://example.school', search: '' };
const disposed = new Set();
for (const C of [THREE.BufferGeometry, THREE.Material, THREE.Texture]) { const d = C.prototype.dispose; C.prototype.dispose = function () { disposed.add(this); return d.call(this); }; }
const { R, STATS } = await import('./shim.mjs');
const errs = []; const oe = console.error, ow = console.warn; console.error = (...a) => { errs.push(a.join(' ')); oe(...a); }; console.warn = (...a) => { errs.push('W ' + a.join(' ')); ow(...a); };
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart, CL = T.CL, NET = T.CLASS_NET;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
const race = () => T.race();
step(10);
const save0 = JSON.stringify([localStorage.getItem('pinoKart.chars.v1'), localStorage.getItem('pinoKart.garage.v1')]);
const myChar0 = PK.state.character, myKart0 = JSON.stringify(PK.kart);

ok(PK.version === '0.14.0-class-test', 'version ' + PK.version);
ok(PK.modes.some(m => m.id === 'class' && m.name === 'Class Game' && m.available), 'Class Game mode card');
ok(PK.classGame === null, 'API: no class game yet');
ok(NET.kinds.join() === 'page,tabs,firebase' && NET.firebase.ready === false && NET.firebase.open() === null && Object.isFrozen(NET.firebase), 'network layer: page bus, tabs, Firebase stub not connected');

// ---------- the pick screen ----------
T.setMode('race'); step(3); T.pickMode('class'); step(3);
ok(CL.on && CL.role === 'pick' && race().state === 'class' && !$('clPick').hidden && $('modeMenu').hidden, 'pick screen opens from the mode card');
ok(T.canPickChar() === false, 'the teacher\'s screen can\'t open the racer picker');
fireKey('keydown', 'Escape'); step(2);
ok(!CL.on && race().state === 'modes' && $('clPick').hidden, 'Escape goes back to the modes');
T.pickMode('class'); step(2);

// ---------- host ----------
const scene0 = T.scene.children.length;
$('clHostBtn').click(); step(3);
const H = CL.h, room = H.room;
ok(CL.role === 'host' && /^\d{4}$/.test(room) && $('clRoom').textContent === room && !$('clLobby').hidden && $('clPick').hidden, 'host lobby with room code ' + room);
ok(H.links.map(l => l.kind).join() === 'page,tabs', 'host listens on the page bus and to other tabs');
ok(T.kart.visible === false && T.scene.children.includes(CL.world), 'teacher\'s own kart hidden; class world added');
ok($('clStart').disabled === true, 'Start waits for a student');
ok(PK.classGame.role === 'host' && PK.classGame.phase === 'lobby' && PK.classGame.students === 0, 'API reports the lobby');
ok(T.openShop('body') === false, 'shop closed during the class game');

$('clBots').click(); step(2);
ok(T.clStuList().length === 5 && T.clStuList().every(s => s.bot && s.link.kind === 'page'), '5 test students joined through the page bus');
step(10); ok(T.clStuList().every(s => s.r), 'their karts are built one per frame');
ok($('clKids').children.length === 5 && /0 of 5|of 5/.test($('clStart').textContent), 'lobby lists them: ' + $('clStart').textContent);
step(140); ok(T.clStuList().filter(s => s.ready).length === 5 && /5 of 5/.test($('clStart').textContent), 'test students get ready');

// a student tab (BroadcastChannel) and bad messages
const tabIn = []; const tab = NET.tabs(room, 'uTAB1', m => tabIn.push(m));
tab.send('host', { t: 'join', name: '<b>Kenji</b> the very long name', char: 'nobody', kart: { paint: 'paint-ocean', body: 'nope' } });
await wait(20); step(2); await wait(20); tab.pump();
const kenji = T.clStuList().find(s => s.link.kind === 'tabs');
ok(kenji && /^bKenji\/b the/.test(kenji.name) && kenji.name.length <= 16 && !/[<>]/.test(kenji.name) && kenji.char === 'daichi' && kenji.kart.paint === 'paint-ocean' && kenji.kart.body === 'body-classic', 'tab student joins; name, racer and kart are checked: "' + (kenji && kenji.name) + '"');
ok(tabIn.some(m => m.t === 'welcome' && m.ph === 'lobby' && m.q && m.q.level), 'tab student gets a welcome with the question settings');
tab.send('host', { t: 'join', name: 'Kenji' }); const nTab = T.clStuList().length; await wait(20); step(2);
ok(T.clStuList().length === nTab, 'joining twice does not add a second kart');
tab.send('host', { t: 'ans', ok: true }); tab.send('somebody', { t: 'join', name: 'X' }); tab.send('host', { t: 'hack', bar: 999 });
const other = NET.tabs(room, 'uTAB2', () => {}); other.send('host', { t: 'ans', ok: true }); await wait(20); step(2);
ok(H.bar === 0 && T.clStuList().length === nTab, 'answers in the lobby, unknown messages, messages to others and answers from someone who never joined change nothing');
tab.send('host', { t: 'loadout', char: 'ren', kart: { paint: 'paint-leaf' } }); await wait(20); step(3);
ok(kenji.char === 'ren' && kenji.kart.paint === 'paint-leaf' && kenji.r && kenji.look === kenji.want, 'a loadout change rebuilds the kart');

// the test phone
$('clPhoneBtn').click(); step(2);
const P = CL.phone.S;
ok(!$('clPhone').hidden && P.phone && P.room === room && P.scr === 'join', 'test phone shows the join screen with the room code');
const nm = P.root.querySelector('#clpName'); nm.value = 'Moe Test';
$('clPhoneRoot').querySelector('.btns').children.find(b => b.textContent === 'Join').click(); step(3);
ok(P.joined && P.name === 'Moe Test' && P.scr === 'lobby', 'phone joins and sees the lobby');
const ph = T.clStuList().find(s => s.name === 'Moe Test'); ok(ph && ph.link.kind === 'page' && !ph.bot, 'host sees the phone as a student');
const sel = P.root.children.filter(c => c.tagName === 'SELECT'); sel[0].value = 'mei'; sel[0].onchange(); step(30);
ok(ph.char === 'mei', 'phone changes racer in the lobby');
P.root.querySelector('.btns').children.find(b => /ready/.test(b.textContent)).click(); step(2);
ok(ph.ready, 'phone is ready');

// settings
const segs = $('clSet').children; const qseg = segs[0].children[1];
qseg.children[1].click(); ok(H.cfg.level === 'jhs' && H.qcfg.level === 'jhs', 'questions: Junior High');
step(2); ok(P.qcfg && P.qcfg.level === 'jhs', 'students get the new question settings');
$('clSet').children[1].children[1].children[0].click(); $('clSet').children[2].children[1].children[0].click();
ok(H.cfg.rounds === 1 && H.cfg.bar === 'short', 'rounds 1, short bar');
$('clSet').children[1].children[1].children[1].click(); ok(H.cfg.rounds === 2, 'rounds 2');
const lvl0 = T.EN.level, sel0 = JSON.stringify(T.NH.sel);
qseg.children[2].click(); step(2);
ok(H.qcfg.level === 'nh' && H.qcfg.nh && H.qcfg.nh.units.length > 0, 'questions: New Horizon ' + JSON.stringify(H.qcfg.nh));
const q1 = T.clNextQ(P); ok(q1 && q1.opts.length === 4 && q1.ans >= 0 && q1.type !== 'nhlisten', 'phone makes a New Horizon question: ' + (q1 && q1.prompt));
ok(T.EN.level === lvl0 && JSON.stringify(T.NH.sel) === sel0, 'making questions leaves your own English Challenge picks alone');
qseg.children[0].click(); step(3); ok(P.qcfg.level === 'es', 'back to Elementary');

// ---------- round 1: chase ----------
$('clStart').click(); step(2);
ok(H.phase === 'ready' && H.round === 1 && H.need === Math.max(3, T.clStuList().length * 3) && !$('clHud').hidden && $('clLobby').hidden, 'round 1 starts: need ' + H.need);
ok(P.scr === 'wait', 'phone waits while the monster wakes up');
step(95); ok(H.phase === 'chase' && P.scr === 'q' && P.q, 'chase: phone shows a question: ' + (P.q && P.q.prompt));
ok(H.mon.obj.visible && H.mon.u < T.clStuList().reduce((m, s) => Math.min(m, H.pu + s.off), 1e9), 'monster is behind the pack');
const b0 = H.bar; T.clStuAnswer(P, P.q.ans); step(2);
ok(H.bar === b0 + 1 || H.bar > b0, 'a right answer on the phone fills the bar (' + b0 + ' -> ' + H.bar + ')');
ok(P.fb > 0 && /Right/.test(P.root.children.find(c => (c.className || '').includes('fb')).textContent), 'phone shows "Right!"');
T.clStuAnswer(P, P.q.ans); step(1); ok(P.ansN === 1, 'can\'t answer again while the feedback shows');
step(30); ok(P.q && P.fb <= 0, 'next question after the feedback');
const wrongK = (P.q.ans + 1) % P.q.opts.length, d0 = H.danger; T.clStuAnswer(P, wrongK); step(1);
ok(H.danger > d0 - .01 && /Not quite/.test(P.root.children.find(c => (c.className || '').includes('fb')).textContent), 'a wrong answer shows the right one');
// spam: 10 answers at once from one student count once
const n0 = H.bar; for (let k = 0; k < 10; k++) tab.send('host', { t: 'ans', ok: true }); await wait(20); step(1);
ok(H.bar - n0 <= 2, 'a burst of answers from one student counts once (' + (H.bar - n0) + ')');
// the monster catches the pack
H.danger = .999; H.bar = Math.max(H.bar, 4); const bc = H.bar; step(2);
ok(H.danger <= .65 && H.bar < bc && T.clStuList().some(s => s.spin > 0) && !$('clBanner').hidden, 'monster catches the back: bar ' + bc + ' -> ' + H.bar);
STATS.frames = STATS.sumCalls = STATS.maxCalls = 0; globalThis.__countRender = true;
let safeAt = 0; for (let k = 0; k < 30 * 120 && H.phase === 'chase'; k++) { step(1); if (k % 15 === 0 && P.q && P.fb <= 0) T.clStuAnswer(P, P.q.ans); }
globalThis.__countRender = false;
ok(H.phase === 'safe', 'the class fills the bar and is safe');
console.log('     chase draw calls: avg', Math.round(STATS.sumCalls / Math.max(1, STATS.frames)), 'max', STATS.maxCalls, 'with', T.clStuList().length, 'karts');
step(2); ok(P.bar >= .99, 'phone saw the full bar');
step(110); ok(H.phase === 'grid' && !H.mon.obj.visible, 'race grid');
const lead = T.clStuList().sort((a, b) => b.u - a.u)[0]; console.log('     grid', T.clStuList().sort((a, b) => b.u - a.u).map(s => s.name + ':' + s.help + '@' + s.u.toFixed(1)).join(' ')); { const best = T.clStuList().sort((a, b) => b.help - a.help)[0]; ok(best.u === lead.u, 'the most helpful start in the front row: ' + best.name); }
step(95); ok(H.phase === 'race' && P.scr === 'q', 'race: phone still answers');
T.clStuAnswer(P, P.q.ans); step(1); ok(ph.turbo > 0, 'a right answer gives the phone\'s kart a turbo');
for (let k = 0; k < 30 * 180 && H.phase === 'race'; k++) { step(1); if (k % 20 === 0 && P.q && P.fb <= 0) T.clStuAnswer(P, P.q.ans); }
ok(H.phase === 'results' && !$('clRes').hidden && $('clResList').children.length === T.clStuList().length, 'round 1 results: ' + $('clResList').children.length + ' rows');
const pts = T.clStuList().map(s => s.pts).sort((a, b) => b - a); ok(pts[0] === 10 && pts[1] === 8, 'race points 10, 8, …');
step(3); ok(P.scr === 'res' && P.you && P.you.place > 0 && P.you.gain > 0, 'phone shows its place: ' + (P.you && P.you.place));
await wait(20); tab.pump(); ok(tabIn.some(m => m.t === 'you' && m.place > 0), 'tab student got its result');

// ---------- round 2 and the final ----------
$('clResNext').click(); step(2); ok(H.phase === 'ready' && H.round === 2 && H.bar === 0, 'round 2 starts with a new chase');
$('clSkip').click(); step(2); ok(H.phase === 'chase', 'skip the countdown');
$('clSkip').click(); step(2); ok(H.phase === 'safe', 'teacher can skip the chase');
$('clSkip').click(); step(2); $('clSkip').click(); step(2); ok(H.phase === 'race', 'skip to the race');
step(30 * 4); $('clSkip').click(); step(2);
ok(H.phase === 'final' && /Final/.test($('clResT').textContent) && $('clResNext').hidden, 'final results after round 2');
step(3); ok(P.scr === 'res' && P.you.final && P.you.rank > 0, 'phone shows its overall place: ' + P.you.rank);
ok(PK.classGame.phase === 'final' && PK.classGame.round === 2, 'API reports the final');
$('clResEnd').click(); step(3); ok(H.phase === 'lobby' && !$('clLobby').hidden && T.clStuList().every(s => !s.ready || s.bot) && P.scr === 'lobby', 'back to the lobby; everyone still in');

// late join while a race runs; End game in the middle
$('clStart').click(); step(2); for (let k = 0; k < 4; k++) { $('clSkip').click(); step(3); }
ok(H.phase === 'race', 'race again');
const late = NET.tabs(room, 'uLATE', () => {}); late.send('host', { t: 'join', name: 'Late' }); await wait(20); step(3);
const L = T.clStuList().find(s => s.name === 'Late'); ok(L && L.late && (!L.r || !L.r.obj.visible), 'a student who joins during the race waits for the next round');
$('clEnd').click(); step(2); ok(H.phase === 'final', 'End game shows the standings');
$('clEnd').click(); step(2); ok(H.phase === 'lobby', 'then back to the lobby');
late.send('host', { t: 'bye' }); await wait(20); step(2); ok(!T.clStuList().some(s => s.name === 'Late'), 'a student who leaves is removed');

// 40 at most
$('clBots').click(); for (let k = 0; k < 8; k++) $('clBots').click(); step(5);
ok(T.clStuList().length === 40 && $('clBots').disabled, 'up to 40 students: ' + T.clStuList().length);
const full = []; const x = NET.tabs(room, 'uFULL', m => full.push(m)); x.send('host', { t: 'join', name: 'One more' }); await wait(20); step(2); await wait(20); x.pump();
ok(full.some(m => m.t === 'nope' && /full/.test(m.why)), 'the 41st is told the game is full');
step(60); ok(T.clStuList().every(s => s.r), 'all 40 karts built');
$('clStart').click(); step(100); STATS.frames = STATS.sumCalls = STATS.maxCalls = 0; globalThis.__countRender = true; step(60); globalThis.__countRender = false;
console.log('     40 karts chase draw calls: avg', Math.round(STATS.sumCalls / Math.max(1, STATS.frames)), 'max', STATS.maxCalls);
const t0 = Date.now(); step(90); console.log('     40 karts: ms per frame in Node', ((Date.now() - t0) / 90).toFixed(1));

// ---------- leaving: everything goes back ----------
const own = [...H.mon.own, ...T.clStuList().flatMap(s => s.r ? s.r.own.filter(o => o.dispose && (o.isBufferGeometry || o.isMaterial || o.isTexture)) : [])];
tab.close(); other.close(); x.close();
T.clOff(true); step(3);
ok(!CL.on && !CL.h && race().state === 'modes' && T.kart.visible && T.scene.children.length === scene0, 'leaving: mode menu, your kart back, class world removed');
ok(own.every(o => disposed.has(o)), 'karts and monster memory given back (' + own.filter(o => disposed.has(o)).length + ' of ' + own.length + ')');
ok(NET.roomsOpen() === 0, 'page bus closed');
ok(clPanelsHidden(), 'class panels hidden');
function clPanelsHidden() { return ['clPick', 'clLobby', 'clHud', 'clList', 'clHBtns', 'clRes', 'clStuFull', 'clPhone'].every(id => $(id).hidden); }

// ---------- this device as a student (a fake teacher in another "tab") ----------
const fake = { inbox: [] }; const hostRoom = '4321'; fake.link = NET.tabs(hostRoom, 'host', m => fake.inbox.push(m));
T.pickMode('class'); step(2); $('clJoinBtn').click(); step(2);
const S = CL.s; ok(CL.role === 'student' && !$('clStuFull').hidden && S.scr === 'join' && T.canPickChar() === true, 'join screen on this device; racer picker allowed');
S.root.querySelector('#clsName').value = 'Hana'; S.root.querySelector('#clsRoom').value = hostRoom;
S.root.querySelector('.btns').children.find(b => b.textContent === 'Join').click(); step(1); await wait(20); fake.link.pump();
const j = fake.inbox.find(m => m.t === 'join'); ok(j && j.name === 'Hana' && j.char === myChar0 && j.from === S.id, 'student tab sends join with its racer');
fake.link.send(S.id, { t: 'welcome', name: 'Hana', ph: 'lobby', round: 0, rounds: 2, q: { level: 'es' }, late: false }); await wait(20); step(2);
ok(S.joined && S.scr === 'lobby', 'student lobby');
ok(T.openGarage() === true && T.GAR.open, 'student can open the 3D garage in the lobby');
const other2 = PK.kartCatalog.find(s => s.slot === 'paint').items.find(i => i.tier === 'starter' && i.id !== PK.kart.paint);
T.GAR.cfg.paint = other2.id; T.garConfirm(); step(2);
ok(PK.kart.paint === other2.id && JSON.stringify([localStorage.getItem('pinoKart.chars.v1'), localStorage.getItem('pinoKart.garage.v1')]) === save0, 'kart changed for this game, but nothing saved on the device');
step(2); await wait(20); fake.link.pump(); ok(fake.inbox.some(m => m.t === 'loadout' && m.kart.paint === other2.id), 'student sends the new kart to the teacher');
T.openGarage(); fake.link.send(S.id, { t: 'phase', ph: 'chase', round: 1, rounds: 2, q: { level: 'nh', nh: { book: 'nh2', units: ['u1'], kind: 'mix' } } }); await wait(20); step(2);
ok(!T.GAR.open && S.scr === 'q' && S.q && S.q.opts.length === 4, 'the game starting closes the garage and shows a question: ' + (S.q && S.q.prompt));
T.clStuAnswer(S, S.q.ans); step(1); await wait(20); fake.link.pump();
ok(fake.inbox.some(m => m.t === 'ans' && m.ok === true), 'student sends the answer');
fake.link.send(S.id, { t: 'phase', ph: 'chase', round: 1, rounds: 2, q: { level: 'nh', nh: { book: 'nh9', units: ['../x'], kind: 'mix' } } }); await wait(20); step(2);
ok(S.qcfg.nh.book === 'nh2', 'bad question settings are ignored');
fake.link.send(S.id, { t: 'closed' }); await wait(20); step(2);
ok(S.scr === 'join' && /closed/.test(S.err), 'teacher closing the game returns to the join screen');
T.clOff(true); step(2);
ok(!CL.on && PK.kart.paint === JSON.parse(myKart0).paint && PK.state.character === myChar0, 'leaving restores the device\'s own racer and kart');
fake.link.close();

// lost connection
const fake2 = NET.tabs('5555', 'host', () => {}); T.pickMode('class'); step(1); $('clJoinBtn').click(); step(1);
CL.s.root.querySelector('#clsRoom').value = '5555'; CL.s.root.querySelector('.btns').children.find(b => b.textContent === 'Join').click(); step(1);
fake2.send(CL.s.id, { t: 'welcome', name: 'A', ph: 'lobby', round: 0, rounds: 1, q: { level: 'es' } }); await wait(20); step(2);
ok(CL.s.joined, 'joined'); step(30 * 10); ok(CL.s.scr === 'join' && /Lost/.test(CL.s.err), 'no word from the teacher for 9 s: lost screen');
fake2.close(); T.clOff(true); step(2);

// URL: ?class=host
globalThis.location.search = '?class=host'; T.clFromUrl && T.clFromUrl();
// leaving race mode from inside the class game
T.pickMode('class'); step(1); $('clHostBtn').click(); step(2); $('clBots').click(); step(10);
T.setMode('preview'); step(2); ok(!CL.on && T.kart.visible && T.scene.children.length === scene0, 'switching to Preview ends the class game cleanly');
T.setMode('race'); step(2); T.pickMode('class'); step(1); $('clHostBtn').click(); step(2); $('clBots').click(); step(10);
PK.exit(); ok(!CL.on, 'exit() ends the class game too');

ok(!errs.length, 'no errors or warnings' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
console.log(fail ? fail + ' FAILED' : 'all passed'); process.exit(fail ? 1 : 0);
