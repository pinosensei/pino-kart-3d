// Menu flows, trophy + podium with you on top, API, clean exit.
import { clockStep, $el as $ } from './env.mjs';
import { R } from './shim.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fail = m => { console.log('FAIL', m); process.exitCode = 1; };
const ok = (c, m) => c ? console.log('ok  ', m) : fail(m);
const key = code => { const e = { code, repeat: false, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } }; for (const f of globalThis.__keydown) f(e); };
step(10);
T.setMode('race'); step(2);
ok(T.race().state === 'modes' && !$('modeMenu').hidden && $('raceMenu').hidden, 'Race tab shows the mode menu');
ok(T.MODES.filter(m => m.soon).map(m => m.id).join() === 'battle,multi,english', 'Battle Mode, Multiplayer and English Challenge are reserved as coming soon');
// quick race: picker, cancel goes back to modes
T.pickMode('quick'); ok(T.trackUI.open && T.trackUI.purpose === 'race' && $('modeMenu').hidden, 'Quick Race opens the track picker');
$('tmBack').onclick(); step(1); ok(T.race().state === 'modes' && !$('modeMenu').hidden, 'Back from the picker returns to the modes');
T.pickMode('quick'); T.pickTrack('sakura'); T.confirmTrack(); await sleep(150); step(2);
ok(T.TR.id === 'sakura' && T.race().state === 'menu' && !$('raceMenu').hidden && T.stats().racers === 8, 'picking a track leads to the difficulty menu with racers loaded');
$('rmTBtn').onclick(); $('tmBack').onclick(); step(1); ok(T.race().state === 'menu' && !$('raceMenu').hidden, 'Change track then Back stays on the difficulty menu');
key('Escape'); step(1); ok(T.race().state === 'modes', 'Escape on the difficulty menu goes back to the modes');
// grand prix menu, escape
T.pickMode('gp'); step(1); ok(T.race().state === 'cups' && !$('cupMenu').hidden && $('gpResume').hidden, 'Grand Prix opens the cup menu (no saved cup)');
key('Escape'); step(1); ok(T.race().state === 'modes', 'Escape on the cup menu goes back');
// time trial: picker -> tt menu -> change track cancel -> tt menu
T.pickMode('tt'); ok(T.trackUI.open && T.trackUI.purpose === 'tt' && T.stats().racers === 1, 'Time Trial opens the picker and unloads the racers');
T.pickTrack('neon'); T.confirmTrack(); await sleep(150); step(2);
ok(T.race().state === 'ttmenu' && !$('ttMenu').hidden && T.TR.id === 'neon', 'confirm leads to the time trial menu on Neon City');
$('ttTBtn').onclick(); $('tmBack').onclick(); step(1); ok(T.race().state === 'ttmenu', 'Change track then Back stays on the time trial menu');
$('ttStart').onclick(); step(1); ok(T.race().state === 'intro' && !$('ttBox').hidden && $('placeBox').hidden && $('coinBox').hidden, 'Start Time Trial: time trial HUD, no place or coins');
$('ttBack').onclick(); step(1); ok(T.race().state === 'modes' && !T.ghost(), 'All modes from the time trial');
// free drive
T.pickMode('free'); step(1); ok(globalThis.__pinoTest.race().state === 'off' && T.trackUI.open && T.trackUI.purpose === 'drive', 'Free Drive switches to drive mode with the track picker');
$('tmBack').onclick(); step(2);
// clear practice data needs two presses
T.PracticeStore.write('coins.v1', { coins: 5 }); T.setMode('race'); step(1);
$('mmClear').onclick(); ok(T.wallet().coins === 5, 'first press of Clear practice data only asks');
$('mmClear').onclick(); ok(T.wallet().coins === 0, 'second press clears');
// trophy and podium with you in the top three
T.startCup('sunshine', 'hard'); await sleep(150); step(1);
const g = T.RM.gp; g.round = 3; for (const s of Object.values(g.stand)) { s.pts = s.id === 0 ? 120 : 10 * s.id; s.hist = [1, 1, 1]; }
T.loadTrack('candy');
T.skipFly(); T.autopilot(true);
let f = 0; while (T.race().state !== 'gpres' && f < 30 * 300) { step(1); f++; }
ok(g.round === 4 && g.final === 1 && g.medal === 'gold', 'final race done: you win the cup (' + g.final + ')');
ok(T.PracticeStore.read('trophies.v1', {}).sunshine?.hard === 'gold', 'gold trophy saved for Sunshine Cup on Hard');
ok($('gpNext').textContent === 'Podium ceremony', 'button offers the podium ceremony');
$('gpNext').onclick(); step(30 * 5);
const P = T.podium(); ok(P && P.karts[0].r === T.player && Math.abs(T.player.obj.position.y - P.steps[0].top) < .05 && T.player.obj.scale.x > .99, 'your kart stands on the top step');
ok(P.trophies.length === 3 && P.trophies[0].scale.x > .5, 'three trophies shown, gold over you');
step(30 * 2); ok(!$('podiumPanel').hidden && $('ppTitle').textContent.startsWith('You won'), 'podium panel: ' + $('ppTitle').textContent);
$('ppAgain').onclick(); await sleep(150); step(1); ok(!T.podium() && T.race().state === 'flyover' && T.RM.gp.round === 0 && T.TR.id === 'circuit', 'Race this cup again restarts at race 1 on Pino Circuit');
// API
PK.startGrandPrix('adventure', 'easy'); await sleep(150); step(1);
ok(PK.state.gameMode === 'gp' && PK.state.cup === 'adventure' && T.TR.id === 'snowy' && PK.state.difficulty === 'easy', 'API startGrandPrix: ' + JSON.stringify(PK.state));
ok(PK.cups.length === 2 && PK.modes.length === 7 && PK.version === '0.7.0-characters', 'API cups, modes, version');
let bad = 0; try { PK.startGrandPrix('nope'); } catch (e) { bad++; } try { PK.startTimeTrial('nope'); } catch (e) { bad++; } ok(bad === 2, 'API rejects unknown cup and track');
// mid-cup switch to drive mode cleans up
T.setMode('drive'); step(2); ok(T.RM.kind === 'quick' && $('gpIntro').hidden && T.trackRoot().visible, 'leaving race mode mid-cup cleans up');
const calls = []; PK.connect({ getStudent: async () => null, getWallet: async () => null, reportRaceResult: async p => { calls.push(p); return {}; }, awardXP: async () => fail('awardXP called'), awardCoins: async () => fail('awardCoins called'), requestPurchase: async () => fail('purchase'), claimReward: async () => fail('claimReward called'), onExit: () => calls.push('exit') });
PK.startTimeTrial('circuit'); T.autopilot(true); f = 0; while (T.race().state !== 'ttres' && f < 30 * 300) { step(1); f++; }
await sleep(10);
ok(calls.length === 1 && calls[0].practice === true && calls[0].mode === 'timeTrial', 'bridge only gets a practice reportRaceResult: ' + JSON.stringify(calls[0]));
PK.exit(); ok(calls.includes('exit'), 'exit disposes and tells the dashboard');
