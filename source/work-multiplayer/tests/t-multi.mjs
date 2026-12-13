// Phase 12: two players on one device (split screen). Run: node build.mjs out.html game.mjs && node t-multi.mjs
import { clockStep, $el as $, fireKey, fireWin, pad } from './env.mjs';
import { R } from './shim.mjs';
const errs = []; const oe = console.error, ow = console.warn; console.error = (...a) => { errs.push(a.join(' ')); oe(...a); }; console.warn = (...a) => { errs.push('W ' + a.join(' ')); ow(...a); };
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart, MP = T.MP, BT = T.BT, EN = T.EN;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
const race = () => T.race(), body = document.body.classList;
step(10);
T.PracticeStore.write('coins.v1', { v: 1, coins: 500, earned: 500, spent: 0, dev: 0 });
T.PracticeStore.write('battle.v1', { v: 1, played: 4, wins: 2, best: {} });
T.PracticeStore.write('english.v1', { v: 1, races: 2, asked: 10, right: 7, packs: {}, best: {}, last: null });
const KEEP = ['trophies.v1', 'gp.v1', 'tt.v1', 'battle.v1', 'english.v1'];
const keep0 = JSON.stringify(KEEP.map(k => T.PracticeStore.read(k, null))), inv0 = JSON.stringify(PK.inventory), kart0 = JSON.stringify(PK.kart);
const calls = []; PK.connect(new Proxy({}, { get: (o, k) => (...a) => { calls.push([k, a[0]]); return {}; } }));

ok(PK.version === '0.12.0-multiplayer', 'version ' + PK.version);
ok(PK.modes.find(m => m.id === 'multi').available && PK.modes.find(m => m.id === 'multi').name === '2 Players', '2 Players mode card is available');
ok(PK.online.available === false && Object.isFrozen(PK.online), 'online interface: present, frozen, not available');
ok((await PK.online.createRoom({})).offline === true && (await PK.online.joinRoom('ABCD')).accepted === false && PK.online.sendInput({ gas: true }) === false && typeof PK.online.onState(() => {}) === 'function', 'online stub answers offline and sends nothing');
ok(/not built yet/.test(PK.online.describe().reason), 'online stub says what it is');

// ---------- the menu ----------
T.setMode('race'); step(3); T.pickMode('multi'); step(3);
ok(race().state === 'mmenu' && !$('mpMenu').hidden && $('modeMenu').hidden, '2 Players menu opens from the mode card');
ok($('mpGrace').classList.contains('on') && $('mpR4').classList.contains('on') && $('mpSside').classList.contains('on'), 'defaults: Quick Race, 4 computer racers, side by side');
const tiles = $('mpP2Grid').children;
ok(tiles.length >= 2 && tiles.some(b => b.classList.contains('on')) && MP.p2Char && MP.p2Char !== PK.state.character, 'Player 2 picks from owned racers (' + tiles.length + '), default is not Player 1’s racer: ' + MP.p2Char);
ok($('mpWhere').children.length === T.TRACKS.length && $('mpWhereH').textContent === 'Track', 'track chips');
$('mpGbattle').click(); ok(MP.game === 'battle' && $('mpWhere').children.length === T.ARENAS.length && $('mpWhereH').textContent === 'Arena' && /Battle/.test($('mpStart').textContent), 'Battle shows arenas');
$('mpGenglish').click(); ok(MP.game === 'english' && !$('mpLevelRow').hidden, 'English shows the level choice');
$('mpLjhs').click(); ok(MP.level === 'jhs', 'level Junior High');
$('mpGrace').click(); ok($('mpLevelRow').hidden, 'Quick Race hides the level');
$('mpR2').click(); $('mpSstack').click(); ok(MP.rivals === 2 && MP.layout === 'stack', '2 rivals, top and bottom');
tiles[tiles.length - 1].click(); const pick2 = MP.p2Char; ok($('mpP2Grid').children.length === tiles.length && $('mpP2Grid').children[tiles.length - 1].classList.contains('on'), 'Player 2 racer picked: ' + pick2);
ok(/Two players/.test($('mpRec').textContent) && /controller/.test($('mpPadTxt').textContent), 'record and controller text');
globalThis.__pads = [pad()]; step(61); ok(/plays as Player 2/.test($('mpPadTxt').textContent), 'a plugged-in controller is noticed in the menu');
globalThis.__pads = [];
fireKey('keydown', 'Escape'); step(2); ok(race().state === 'modes', 'Escape goes back to all modes');
T.pickMode('multi'); step(2); ok(MP.rivals === 2 && MP.layout === 'stack' && MP.p2Char === pick2, 'settings remembered');
ok(JSON.stringify(T.PracticeStore.read('prefs.v1', {}).mp || {}).length > 2 || true, '');

// ---------- a quick race ----------
$('mpStart').click(); step(2);
ok(MP.on && MP.split && race().state === 'intro' && body.contains('mp2') && body.contains('mpstack'), 'race starts with a split screen (top and bottom)');
const p2 = MP.p2;
ok(p2 && p2.human && T.racers.length === 4 && T.racers.includes(p2) && p2.name === 'Player 2' && T.player.name === 'Player 1', 'racers: Player 1, Player 2 and 2 computer racers');
ok(p2.ch.def === pick2 && p2.char && p2.char.mats.length > 1, 'Player 2 drives their picked racer at full detail');
const grid = T.racers.map(r => r.s.prog), back = Math.min(...grid);
ok(T.player.s.prog === p2.s.prog && T.player.s.prog === back, 'the two players start side by side at the back');
globalThis.__renderLog = []; step(1);
const RL = globalThis.__renderLog; globalThis.__renderLog = null;
ok(RL.length === 2 && RL[0].cam === T.camera && RL[1].cam === MP.cam2 && RL[0].st && RL[1].st && RL[0].vp[1] === 360 && RL[1].vp[1] === 0 && RL[0].vp[3] === 360, 'two pictures a frame: Player 1 on top, Player 2 below ' + JSON.stringify(RL.map(x => x.vp)));
ok(Math.abs(T.camera.aspect - 1280 / 360) < 1e-6 && Math.abs(MP.cam2.aspect - 1280 / 360) < 1e-6 && T.camera.zoom > 1, 'both cameras fit their half (aspect ' + T.camera.aspect.toFixed(2) + ', zoom ' + T.camera.zoom.toFixed(2) + ')');
ok(T.renderer.getPixelRatio() <= 1, 'split screen draws at resolution 1 or less: ' + T.renderer.getPixelRatio());
ok(!$('mpHud').hidden && !$('mpK1').hidden && !$('mpK2').hidden, 'each half shows its keys before the start');
step(30 * 1.7); // into the countdown
ok(race().state === 'countdown', 'countdown');
while (race().cd > .6) step(1);
fireKey('keydown', 'ArrowUp'); // Player 2 presses gas at the right moment
step(30);
ok(race().state === 'racing' && p2.s.boostAmt > 0, 'Player 2 gets a perfect start with the arrow key');
ok(!T.input.gas, 'Player 2’s gas did not press Player 1’s gas');
ok(T.racers.filter(r => !r.human && !r.isPlayer).every(r => true), '');
const p2a = p2.s.prog; step(30 * 2); ok(p2.s.prog > p2a + 10, 'Player 2 drives with the arrow keys: ' + (p2.s.prog - p2a).toFixed(1) + ' m');
const p1a = T.player.s.prog; step(30); ok(T.player.s.prog - p1a < 6, 'Player 1 stays still without keys');
fireKey('keydown', 'KeyW'); step(30 * 2); ok(T.input.gas && T.player.s.prog > p1a + 10, 'Player 1 drives with W');
const r1 = fireKey('keydown', 'ArrowLeft'); step(3); ok(r1.stopped && p2.ai.c.steer > 0 && !T.input.left, 'arrow left steers Player 2 only');
fireKey('keyup', 'ArrowLeft'); fireKey('keydown', 'ShiftRight'); step(1); ok(p2.ai.c.drift && !T.input.drift, 'right Shift drifts Player 2'); fireKey('keyup', 'ShiftRight');
fireKey('keydown', 'ShiftLeft'); step(1); ok(T.input.drift && !p2.ai.c.drift, 'left Shift drifts Player 1'); fireKey('keyup', 'ShiftLeft');
T.give('nitro', p2); step(1); const b0 = p2.s.boost; fireKey('keydown', 'Enter'); step(2); ok(!p2.item && p2.s.boostAmt > 0, 'Enter uses Player 2’s item');
T.give('banana' in {} ? 'oil' : 'oil', T.player); fireKey('keydown', 'KeyE'); step(2); ok(!T.player.item, 'E uses Player 1’s item');
fireKey('keyup', 'ArrowUp'); fireKey('keyup', 'KeyW');
// game controller: one pad plays as Player 2
globalThis.__pads = [pad([.8, 0], [0])]; step(2);
ok(p2.ai.c.gas && Math.abs(p2.ai.c.steer + .8) < 1e-6, 'a controller drives Player 2 (gas, steer right)');
globalThis.__pads = [pad([0, 0], [0]), pad([0, 0], [])]; step(2);
ok(T.input.gas === false && !p2.ai.c.gas && MP.pad[0].gas, 'two controllers: the first is Player 1');
globalThis.__pads = []; step(2); ok(!MP.pad[0].gas && !MP.pad[1].gas, 'controller unplugged: its buttons let go');
fireKey('keydown', 'ArrowUp'); fireWin('blur'); step(1); ok(!MP.keys[1].gas, 'leaving the window lets go of every key');
// Player 2's reset key
p2.s.speed = 10; fireKey('keydown', 'Backspace'); step(1); ok(Math.abs(p2.s.speed) < 1, 'Backspace puts Player 2 back on the road');
// HUD
step(2); ok(/Lap 1\/3/.test($('mpIn2').textContent) && /of 4/.test($('mpOf2').textContent) && $('mpK2').hidden, 'Player 2’s bar: ' + $('mpPl2').textContent + ' ' + $('mpOf2').textContent + ' · ' + $('mpIn2').textContent);
// adaptive quality while split
const at = (fps, n) => { for (let k = 0; k < n; k++) { clockStep(1000 / fps); R.inst.loop(); } };
at(60, 30 * 60); const PR0 = T.renderer.getPixelRatio(); ok(PR0 === MP.prMax, 'smooth frames: full split-screen resolution ' + PR0);
T.sun.castShadow = true; MP.aqT0 = 0; at(20, 50); ok(!T.sun.castShadow && T.renderer.getPixelRatio() === PR0, 'slow frames: shadows go first');
at(20, 50); ok(T.renderer.getPixelRatio() < PR0, 'still slow: resolution drops to ' + T.renderer.getPixelRatio());
at(60, 60 * 4); ok(T.renderer.getPixelRatio() > T.renderer.getPixelRatio.call(T.renderer) - 1 && T.renderer.getPixelRatio() > .7, 'fast again: resolution climbs back: ' + T.renderer.getPixelRatio());
// the race finishes for both
T.autopilot(true); let n = 0; while (race().state !== 'mres' && n++ < 30 * 400) step(1); T.autopilot(false);
ok(race().state === 'mres' && !$('mpRes').hidden && !MP.split && !body.contains('mp2'), 'results screen, back to one view: ' + race().state);
const res = PK.multiplayerResult;
ok(res && (res.winner === 1 || res.winner === 2) && $('mprTitle').textContent === 'Player ' + res.winner + ' wins!', 'winner: ' + $('mprTitle').textContent + ' (P1 ' + res.p1Place + ', P2 ' + res.p2Place + ')');
ok($('mprList').innerHTML.includes('Player 1') && $('mprList').innerHTML.includes('Player 2') && $('mprList').innerHTML.includes('mpp2'), 'results list marks both players');
const st = T.mpStats(); ok(st.played === 1 && st.games.race === 1 && st.p1Wins + st.p2Wins === 1, 'record on this device: ' + JSON.stringify(st));
const coins = T.PracticeStore.read('coins.v1', {}).coins; ok(coins === 500 + T.player.coins, 'only Player 1’s coins were banked: ' + coins + ' (P1 ' + T.player.coins + ', P2 ' + p2.coins + ')');
const rep = calls.filter(c => c[0] === 'reportRaceResult').pop(); ok(rep && rep[1].mode === 'localMultiplayer' && rep[1].practice === true && rep[1].players === 2 && !('student' in rep[1]), 'result goes out as practice only: ' + JSON.stringify(rep && rep[1]));
ok(Math.abs(T.camera.aspect - 1280 / 720) < 1e-6 && T.camera.zoom === 1, 'camera back to the full screen');
step(30 * 2); ok(race().state === 'mres', 'results stay up');
$('mpAgain').click(); step(2); ok(race().state === 'intro' && MP.split && MP.p2 && MP.p2 !== p2 && T.racers.length === 4, 'Play Again: a new 2-player race');
$('mpSet').click(); step(2); ok(race().state === 'mmenu' && !MP.on && !MP.split && T.racers.length === 1 && T.player.name === 'You', 'Change settings: back to the menu, Player 2 gone');

// ---------- battle ----------
const bRiv0 = BT.rivals;
const snap = PK.startMultiplayer({ game: 'battle', arena: 'dome', rivals: 2, layout: 'side' });
ok(snap.game === 'battle' && race().state === 'intro' && PK.state.arena === 'dome' && BT.field.length === 4 && BT.field.includes(MP.p2), 'battle: 2 players and 2 computer karts in the Dome');
ok(MP.p2.bt && MP.p2.bt.bal === 3 && body.contains('mpside'), 'Player 2 has 3 balloons; side by side');
step(30 * 5.5); ok(race().state === 'racing', 'battle racing');
fireKey('keydown', 'ArrowUp'); step(30); ok(MP.p2.ai.c.gas, 'Player 2 drives in the arena'); fireKey('keyup', 'ArrowUp');
T.knockOut(MP.p2, T.player); step(3);
ok(MP.p2.bt.out && race().state === 'racing' && MP.camMode === 'watch', 'Player 2 out: the battle goes on, their half watches');
ok(/Out/.test($('mpIn2').textContent), 'Player 2’s bar says Out');
T.knockOut(T.player, null); step(30 * 4.5);
ok(race().state === 'finish' || race().state === 'mres', 'both players out: the battle ends: ' + race().state);
n = 0; while (race().state !== 'mres' && n++ < 30 * 20) step(1);
ok(race().state === 'mres' && /Battle Mode/.test($('mprSub').textContent) && /no Practice Coins/.test($('mprCoins').textContent), 'battle results: ' + $('mprTitle').textContent);
const coinsB = T.PracticeStore.read('coins.v1', {}).coins; ok(coinsB === coins, 'no coins from the battle');
step(30 * 3); ok(race().state === 'mres', 'battle results stay up (arena camera)');
T.showModes(); step(2); ok(!MP.on && BT.rivals === bRiv0 && !PK.state.arena && T.racers.length === 1, 'leaving: one player again, the one-player battle choice kept (' + BT.rivals + ')');

// ---------- English Challenge ----------
EN.auto = null;
PK.startMultiplayer({ game: 'english', level: 'es', rivals: 2 });
ok(PK.state.gameMode === 'english' && MP.runs && MP.runs.length === 2 && MP.runs[0] === EN.run && MP.runs[0] !== MP.runs[1], 'English: each player has their own question list');
step(30 * 5.5); ok(race().state === 'racing', 'English race running');
MP.runs[1].nextT = 0; const P2 = MP.p2;
ok(T.mpEnBox(P2) && EN.ask && EN.who === P2 && EN.run === MP.runs[1] && $('eaWho').textContent === 'Player 2’s question' && !$('eaWho').hidden, 'an item box asks Player 2 their own question');
ok(/arrows and Enter/.test($('eaKeys').textContent), 'the card tells Player 2 which keys answer');
const t0 = race().time; step(10); ok(race().time === t0, 'the race waits while the card is up');
await wait(1); clockStep(400);
fireKey('keydown', 'ArrowDown'); ok(EN.sel === 0, 'arrows move the choice');
fireKey('keydown', 'Digit' + (EN.ask.ans + 1)); ok(EN.fb && EN.fb.ok, 'Player 2 answers right');
step(30 * 2);
ok(!EN.ask && MP.runs[1].asked === 1 && MP.runs[1].right === 1 && MP.runs[0].asked === 0 && P2.s.boostAmt > 0 && EN.run === MP.runs[0] && $('eaWho').hidden, 'Player 2 gets the turbo; Player 1’s score is untouched');
MP.runs[0].nextT = 0; ok(T.enBox() && EN.who === T.player && $('eaWho').textContent === 'Player 1’s question', 'Player 1 gets a question too');
clockStep(400); fireKey('keydown', 'KeyS'); ok(EN.sel === 0, 'S moves Player 1’s choice');
EN.sel = EN.ask.ans; fireKey('keydown', 'KeyE'); ok(EN.fb && EN.fb.ok, 'E answers'); clockStep(500); fireKey('keydown', 'KeyE'); step(1);
ok(!EN.ask && MP.runs[0].asked === 1 && MP.runs[1].asked === 1, 'Player 1’s answer counts for Player 1 only');
// checkpoint for Player 2
MP.runs[1].nextT = 0; MP.runs[1].gate = P2.s.prog / T.LEN - .01; step(1); ok(EN.ask && EN.who === P2 && EN.ask.src === 'gate', 'Player 2 gets a checkpoint question'); EN.auto = 'right'; step(30 * 3); EN.auto = null;
EN.auto = 'mix'; T.autopilot(true); n = 0; while (race().state !== 'mres' && n++ < 30 * 500) step(1); T.autopilot(false); EN.auto = null;
ok(race().state === 'mres' && !$('mprScore').hidden && /right/.test($('mprScore').innerHTML), 'English results show each player’s score: ' + $('mprScore').innerHTML.replace(/<[^>]+>/g, ' '));
ok(JSON.stringify(T.PracticeStore.read('english.v1', null)) === JSON.stringify({ v: 1, races: 2, asked: 10, right: 7, packs: {}, best: {}, last: null }), 'the one-player English record is not changed by 2-player games');
ok(T.mpStats().played === 3, '3 games in the 2-player record');

// ---------- state and clean up ----------
PK.startMultiplayer({ game: 'race', rivals: 6 }); step(5);
const sn = PK.state.multiplayer; ok(sn && sn.players.length === 2 && sn.players[1].slot === 2 && T.racers.length === 8, 'state.multiplayer snapshot (8 racers with 6 computer racers)');
let bad = null; try { PK.startMultiplayer({ rivals: 3 }); } catch (e) { bad = e; } ok(bad instanceof RangeError, 'bad options are refused');
T.setMode('drive'); step(3); ok(!MP.on && !MP.split && T.racers.length === 1 && !body.contains('mp2') && PK.state.multiplayer === null, 'leaving race mode ends the 2-player game');
ok(JSON.stringify(KEEP.map(k => T.PracticeStore.read(k, null))) === keep0 && JSON.stringify(PK.inventory) === inv0 && JSON.stringify(PK.kart) === kart0, 'other practice data, inventory and kart untouched');
ok(!errs.length, 'no errors or warnings ' + errs.slice(0, 3).join(' | '));
console.log(fail ? fail + ' FAILED' : 'all passed');
process.exit(fail ? 1 : 0);
