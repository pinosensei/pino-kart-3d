// Phase 15: Class Game test, second version (questions only in the chase, crushing, chase music, a normal race with items).
// Run: node build.mjs out.html game.mjs && node t-class15.mjs out.html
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

const music = []; { const m0 = T.SFX.music; T.SFX.music = (p, h) => { music.push([!!p, h || 0]); return m0(p, h); }; }
ok(PK.version === '0.15.0-class-race', 'version ' + PK.version);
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
ok(H.mon.obj.visible && T.clStuList().every(s => s.r.s.prog > H.mon.u + 2), 'monster is behind every kart');
ok(music.length && music[music.length - 1][0] === true, 'chase music plays (heat ' + (music.length ? music[music.length - 1][1].toFixed(2) : '?') + ')');
const q1p = P.q.prompt, g0 = ph.g, b0 = H.bar; T.clStuAnswer(P, P.q.ans); step(2);
ok(ph.g > g0 + 3, 'a right answer pulls the phone\'s kart away from the monster (' + g0.toFixed(1) + ' -> ' + ph.g.toFixed(1) + ' m)');
ok(H.bar === b0 + 1 || H.bar > b0, 'a right answer on the phone fills the bar (' + b0 + ' -> ' + H.bar + ')');
ok(P.fb > 0 && /Right/.test(P.root.children.find(c => (c.className || '').includes('fb')).textContent), 'phone shows "Right!"');
T.clStuAnswer(P, P.q.ans); step(1); ok(P.ansN === 1, 'can\'t answer again while the feedback shows');
step(30); ok(P.q && P.fb <= 0, 'next question after the feedback');
const wrongK = (P.q.ans + 1) % P.q.opts.length, gw = ph.g; T.clStuAnswer(P, wrongK); step(1);
ok(ph.g < gw - 2 && /Not quite/.test(P.root.children.find(c => (c.className || '').includes('fb')).textContent), 'a wrong answer shows the right one');
// spam: 10 answers at once from one student count once
const n0 = H.bar; for (let k = 0; k < 10; k++) tab.send('host', { t: 'ans', ok: true }); await wait(20); step(1);
ok(H.bar - n0 <= 2, 'a burst of answers from one student counts once (' + (H.bar - n0) + ')');
step(30); ok(P.qi === 2 && P.qitems.length === 2, 'phone is on its 3rd question of the round (' + P.qi + ')');
await wait(20); tab.pump(); ok(tabIn.some(m => m.t === 'me' && Number.isFinite(m.g)), 'each student hears how close the monster is');
step(1); ok(P.g > 0 && P.root.querySelector('.mon i').style.width !== undefined, 'phone shows the monster meter');
// the monster catches the phone's kart
const ok0 = ph.roundOk, bc = H.bar; ph.g = -.5; ph.gv = .3; step(2);
ok(ph.crush > 0 && ph.roundOk === 0 && H.bar === bc - ok0 && ph.r.body.scale.y < .5, 'caught: the kart is crushed and its ' + ok0 + ' right answers leave the bar (' + bc + ' -> ' + H.bar + ')');
ok(P.scr === 'crush' && P.qi === 0 && /Crushed/.test(P.root.children[0].children[1].textContent), 'phone shows "Crushed!"');
const nA = ph.right; T.clStuAnswer(P, 0); tab.send('host', { t: 'ans', ok: true }); step(1); ok(ph.right === nA, 'no answers while crushed');
step(30 * 3);
ok(ph.crush <= 0 && ph.g >= 11 && ph.r.body.scale.y === 1, 'back in the chase ahead of the monster');
ok(P.scr === 'q' && P.qi === 1 && P.qitems.length === 2 && P.q.prompt === q1p, 'phone starts the round\'s questions again from question 1: ' + P.q.prompt);
const nm1 = P.root.children.find(c => c.className === 'qlabel'); ok(nm1 && / · 1$/.test(nm1.textContent), 'question number shows: ' + (nm1 && nm1.textContent));
STATS.frames = STATS.sumCalls = STATS.maxCalls = 0; globalThis.__countRender = true;
let safeAt = 0; let crushes = 0; for (let k = 0; k < 30 * 150 && H.phase === 'chase'; k++) { step(1); crushes += T.clStuList().filter(s => s.crush > 2.96).length; if (k % 15 === 0 && P.q && P.fb <= 0) T.clStuAnswer(P, P.q.ans); }
console.log('     test students crushed', crushes, 'times; heat now', H.danger.toFixed(2));
globalThis.__countRender = false;
ok(H.phase === 'safe', 'the class fills the bar and is safe');
console.log('     chase draw calls: avg', Math.round(STATS.sumCalls / Math.max(1, STATS.frames)), 'max', STATS.maxCalls, 'with', T.clStuList().length, 'karts');
step(2); ok(P.bar >= .99, 'phone saw the full bar');
step(1); ok(H.phase === 'safe' && music[music.length - 1][0] === false, 'music stops when the class is safe');
step(110); ok(H.phase === 'grid' && !H.mon.obj.visible, 'race grid');
const kids = T.clStuList();
ok(T.racers.length === kids.length && kids.every(s => T.racers.includes(s.r)) && !T.racers.some(r => r.isPlayer), 'the race uses the real engine with every student\'s kart (' + T.racers.length + ')');
ok(T.live.length === 0 && T.boxes.every(b => b.state === 'up'), 'item boxes are out, no leftover items');
{ const front = kids.slice().sort((a, b) => b.r.s.prog - a.r.s.prog)[0].r.s.prog, best = kids.slice().sort((a, b) => b.help - a.help || a.n - b.n)[0]; ok(best.r.s.prog === front, 'the most helpful start in the front row: ' + best.name); }
ok(P.scr === 'drive' && P.trk && P.trk.pts.length > 20 && P.trk.cols.length === kids.length, 'phone becomes a controller with a map');
step(95); ok(H.phase === 'race' && P.scr === 'drive', 'race starts');
ok(P.q === null && !T.clStuAnswer(P, 0), 'no questions in the race');
const rr0 = kenji.right; tab.send('host', { t: 'ans', ok: true }); await wait(20); step(2); ok(kenji.right === rr0, 'answers sent during the race are ignored');
step(8); ok(P.rs && P.rs.place > 0 && P.rs.laps === H.cfg.laps && P.mapP && P.mapP.length === kids.length && P.mapP[P.rs.me], 'phone shows place ' + (P.rs && P.rs.place) + ', lap and its dot on the map');
ok(ph.r.s.speed > 5, 'the phone\'s kart drives itself: ' + ph.r.s.speed.toFixed(1) + ' m/s');
T.clStuInput(P, 1, false); step(3); ok(ph.ins && ph.ins.s === 1 && ph.r.ai.c.steer === 1 && ph.r.ai.c.gas, 'holding ◀ on the phone steers its kart left');
T.clStuInput(P, 0, true); step(3); ok(ph.ins.s === 0 && ph.ins.d === true && ph.r.ai.c.drift === true, 'holding Drift drifts');
T.clStuInput(P, 0, false); step(3); ok(!ph.ins.d && !ph.ins.s, 'letting go hands the wheel back to the autopilot');
T.giveItem(ph.r, 'nitro'); step(8); ok(P.rs.item === 'nitro' && /Nitro/i.test(P.root.querySelector('.item').querySelector('.nm').textContent) && !P.root.querySelector('.use').disabled, 'phone shows its item: ' + P.root.querySelector('.item').querySelector('.nm').textContent);
const bst = ph.r.s.boost; T.clStuUse(P); step(2); ok(!ph.r.item && ph.r.s.boost > bst, 'Use item on the phone fires the Nitro');
T.clStuUse(P); T.clStuUse(P); step(1); ok(!ph.r.item, 'pressing Use with no item does nothing');
let boxGot = 0, used = 0; const seen = new Set();
for (let k = 0; k < 30 * 200 && H.phase === 'race'; k++) { step(1); for (const r of T.racers) { if ((r.item || r.pending) && !seen.has(r)) { seen.add(r); boxGot++; } if (!r.item && seen.has(r)) { seen.delete(r); used++; } } }
console.log('     race: karts picked up items', boxGot, 'times; items used', used);
ok(boxGot > 3 && used > 2, 'karts drive through item boxes and use power-ups');
ok(H.phase === 'results' && !$('clRes').hidden && $('clResList').children.length === T.clStuList().length, 'round 1 results: ' + $('clResList').children.length + ' rows');
const pts = T.clStuList().map(s => s.pts).sort((a, b) => b - a); ok(pts[0] === 10 && pts[1] === 8, 'race points 10, 8, …');
step(3); ok(P.scr === 'res' && P.you && P.you.place > 0 && P.you.gain > 0, 'phone shows its place: ' + (P.you && P.you.place));
await wait(20); tab.pump(); ok(tabIn.some(m => m.t === 'you' && m.place > 0), 'tab student got its result ' + JSON.stringify(tabIn.filter(m => m.t === 'you')) + ' ' + kenji.inRace + ' ' + kenji.place + ' ' + T.clStuList().includes(kenji));
ok(T.racers.length === 1 && T.racers[0].isPlayer && T.live.length === 0, 'after the race the game\'s racers list is back to normal');
ok(tabIn.some(m => m.t === 'rs') && tabIn.some(m => m.t === 'map') && tabIn.some(m => m.t === 'trk'), 'tab student got race updates and the map');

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
$('clEnd').click(); step(2); ok(H.phase === 'final' && T.racers.length === 1 && T.racers[0].isPlayer, 'End game shows the standings and puts the racers back');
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
const t0 = Date.now(); step(90); console.log('     40 karts chase: ms per frame in Node', ((Date.now() - t0) / 90).toFixed(1));
$('clSkip').click(); step(2); $('clSkip').click(); step(2); $('clSkip').click(); step(2); ok(H.phase === 'race' && T.racers.length === 40, '40-kart race on the engine');
STATS.frames = STATS.sumCalls = STATS.maxCalls = 0; globalThis.__countRender = true; step(60); globalThis.__countRender = false;
console.log('     40 karts race draw calls: avg', Math.round(STATS.sumCalls / Math.max(1, STATS.frames)), 'max', STATS.maxCalls);
const t1 = Date.now(); step(90); console.log('     40 karts race: ms per frame in Node', ((Date.now() - t1) / 90).toFixed(1));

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
const sq1 = S.q.prompt; T.clStuAnswer(S, S.q.ans); step(1); await wait(20); fake.link.pump();
ok(fake.inbox.some(m => m.t === 'ans' && m.ok === true), 'student sends the answer');
step(40); ok(S.qi === 2, 'second question');
fake.link.send(S.id, { t: 'caught' }); await wait(20); step(2); ok(S.scr === 'crush' && S.qi === 0, 'student tab: crushed screen');
step(30 * 3); ok(S.scr === 'q' && S.q.prompt === sq1, 'student tab starts again from the first question: ' + sq1 + ' / ' + (S.q && S.q.prompt) + ' qi ' + S.qi);
fake.link.send(S.id, { t: 'phase', ph: 'race', round: 1, rounds: 2, q: { level: 'nh', nh: { book: 'nh2', units: ['u1'], kind: 'mix' } } }); await wait(20); step(2);
ok(S.scr === 'drive' && !S.q, 'student tab: race controller');
fake.link.send(S.id, { t: 'trk', pts: [0, 0, 1000, 0, 1000, 1000, 0, 1000], cols: ['#ff0000', 'red;x'] }); fake.link.send(S.id, { t: 'map', p: [[10, 10], 'bad'] });
fake.link.send(S.id, { t: 'rs', place: 2, of: 7, lap: 1, laps: 1, item: 'ball', uses: 1, me: 0 }); await wait(20); step(2);
ok(S.trk.cols[1] === '#888888' && S.mapP[1] === null && /2nd of 7/.test(S.root.querySelector('.strip em').textContent) && S.rs.item === 'ball', 'race updates shown; bad colours and points ignored');
fake.inbox.length = 0; fireKey('keydown', 'ArrowLeft'); step(2); await wait(20); fake.link.pump();
ok(S.inp.l === 1 && fake.inbox.some(m => m.t === 'in' && m.s === 1), 'arrow key steers from a student tab');
fireKey('keyup', 'ArrowLeft'); step(2); await wait(20); fake.link.pump(); ok(S.inp.l === 0 && fake.inbox.some(m => m.t === 'in' && m.s === 0), 'letting go of the key');
fireKey('keydown', 'KeyE'); step(1); await wait(20); fake.link.pump(); ok(fake.inbox.some(m => m.t === 'use'), 'E uses the item');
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
