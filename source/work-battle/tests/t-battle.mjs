import { clockStep, $el as $ } from './env.mjs';
import { R } from './shim.mjs';
const errs = []; const oe = console.error, ow = console.warn; console.error = (...a) => { errs.push(a.join(' ')); oe(...a); }; console.warn = (...a) => { errs.push('W ' + a.join(' ')); ow(...a); };
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
const wait = async ms => { await new Promise(r => setTimeout(r, ms)); };
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
step(10);
// some saved practice data that must stay intact
T.PracticeStore.write('coins.v1', { v: 1, coins: 777, earned: 777, spent: 0, dev: 0 });
const before = JSON.stringify(['coins.v1', 'trophies.v1', 'gp.v1', 'tt.v1'].map(k => T.PracticeStore.read(k, null)));
const inv0 = JSON.stringify(PK.inventory);
const calls = []; PK.connect(new Proxy({}, { get: (o, k) => (...a) => { calls.push([k, a[0]]); return {}; } }));
ok(PK.version === '0.10.0-battle', 'version ' + PK.version);
ok(PK.modes.find(m => m.id === 'battle').available, 'Battle Mode is available in the mode list');
ok(PK.arenas.length === 3, 'three arenas: ' + PK.arenas.map(a => a.name).join(', '));
// open through the mode menu
PK.startRace('normal'); step(5);
const tr0 = PK.state.track;
T.pickMode ? T.pickMode('battle') : null;
if (!T.pickMode) { T.showBattleMenu(); }
await wait(120); step(5);
ok(PK.state.race === 'bmenu' && T.arenaNow() && T.arenaNow().id === 'plaza', 'battle menu opens with an arena built: ' + PK.state.race + ' ' + (T.arenaNow() && T.arenaNow().id));
ok(!$('bMenu').hidden && T.BT.cards.length === 3, 'menu shows 3 arena cards');
ok(PK.state.gameMode === 'battle' && PK.state.arena === 'plaza', 'state says battle in plaza');
// run each arena and difficulty with autoplay
const runs = [['plaza', 'easy', 3], ['dome', 'normal', 5], ['fort', 'hard', 7]];
for (const [a, d, n] of runs) {
  PK.startBattle(a, d, { rivals: n }); step(2);
  ok(T.arenaNow().id === a && T.BT.field.length === n + 1 && T.balloonCount() === n + 1, `${a}/${d}: ${n} rivals with balloons (${T.BT.field.length} karts, ${T.balloonCount()} balloon sets)`);
  ok(T.BT.field.every(r => r.bt.bal === 3), 'everyone starts with 3 balloons');
  T.autopilot(true);
  let hits = 0, t0 = Date.now(), maxOut = 0;
  for (let k = 0; k < 30 * 200 && PK.state.race !== 'bres'; k++) { step(); }
  const pops = T.BT.field.reduce((s, r) => s + (3 - r.bt.bal), 0), outs = T.BT.field.filter(r => r.bt.out).length;
  ok(PK.state.race === 'bres', `${a}: battle ended and results show (${((Date.now() - t0) / 1000).toFixed(1)}s real, game time ${T.race().time.toFixed(1)}s, ${pops} balloons popped, ${outs} out)`);
  ok(pops > 0, `${a}: balloons were popped by items`);
  // karts stayed inside the arena
  const R0 = T.arenaNow().R;
  ok(T.BT.field.filter(r => !r.bt.out).every(r => Math.hypot(r.s.pos.x, r.s.pos.z) < R0), `${a}: karts stayed inside the wall`);
  ok($('brList').innerHTML.split('<li').length - 1 === n + 1, `${a}: results list every kart`);
  console.log('     ', $('brTitle').textContent, '|', $('brSub').textContent);
  T.autopilot(false);
}
const rep = calls.filter(c => c[0] === 'reportRaceResult');
ok(rep.length === 3 && rep.every(c => c[1].practice === true && c[1].mode === 'battle' && c[1].coins === 0), 'each battle reported as practice, 0 coins');
ok(calls.every(c => c[0] !== 'awardCoins' && c[0] !== 'awardXP' && c[0] !== 'addXP'), 'no coin or XP awards: ' + [...new Set(calls.map(c => c[0]))].join(','));
const st = T.battleStats(); ok(st.played === 3, 'battle record saved: ' + JSON.stringify(st));
ok(JSON.stringify(['coins.v1', 'trophies.v1', 'gp.v1', 'tt.v1'].map(k => T.PracticeStore.read(k, null))) === before, 'coins, trophies, Grand Prix and Time Trial saves unchanged');
ok(JSON.stringify(PK.inventory) === inv0, 'inventory unchanged');
// a manual knock-out of the player
PK.startBattle('plaza', 'normal', { rivals: 3 }); step(30 * 6);
ok(PK.state.race === 'racing', 'racing after the countdown: ' + PK.state.race);
const P = T.BT.field[0], foe = T.BT.field[1];
T.battleHit(P, 'spin', foe, 'Bouncy Ball'); ok(P.bt.bal === 2 && foe.bt.hits === 1, 'a hit pops one balloon and credits the attacker');
T.battleHit(P, 'slow', foe, 'Thunder'); ok(P.bt.bal === 2, 'a slow-down does not pop a balloon');
T.battleHit(P, 'boom', foe); T.battleHit(P, 'spin', foe); step(1);
ok(P.bt.out && P.done && !P.obj.visible, 'last balloon: you are out');
for (let k = 0; k < 30 * 12 && PK.state.race !== 'bres'; k++) step();
ok(PK.state.race === 'bres' && /Knocked out/.test($('brTitle').textContent), 'battle ends a few seconds later: ' + $('brTitle').textContent);
// timer end: nobody gets hit
PK.startBattle('dome', 'easy', { rivals: 3 }); step(30 * 6);
for (const r of T.BT.field) r.bt.bal = 3;
T.race().time = 179.5; const saveHit = T.battleHit; 
for (const r of T.BT.field) { r.item = null; }
step(30); 
ok(['finish', 'bres'].includes(PK.state.race), 'battle ends when the timer runs out: ' + PK.state.race);
// back to other modes
T.showModes ? T.showModes() : $('bModes').click(); step(3);
ok(!T.arenaNow() && PK.state.track === tr0, 'All modes leaves the arena and restores the race track: ' + PK.state.track);
PK.startRace('normal'); step(30 * 8);
ok(PK.state.race === 'racing' && PK.state.gameMode === 'quick', 'a Quick Race still works after Battle Mode: ' + PK.state.race);
PK.startTimeTrial(); step(30 * 8); ok(PK.state.gameMode === 'tt' && PK.state.race === 'racing', 'Time Trial still works');
PK.startBattle('fort'); step(2); T.setMode("drive"); step(3);
ok(!T.arenaNow() || PK.state.mode !== 'drive', 'leaving to Free Drive clears the arena (' + PK.state.mode + ')');
ok(errs.length === 0, 'no console errors: ' + errs.slice(0, 3).join(' | '));
console.log(fail ? fail + ' FAILED' : 'ALL OK'); process.exit(fail ? 1 : 0);
