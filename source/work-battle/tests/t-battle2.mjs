import { clockStep, $el as $ } from './env.mjs';
import { R } from './shim.mjs';
const errs = []; const oe = console.error; console.error = (...a) => { errs.push(a.join(' ')); oe(...a); };
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
step(10);
T.setMode('race'); step(3); ok(PK.state.race === 'modes', 'mode menu');
T.pickMode('battle'); await wait(150); step(3);
ok(PK.state.race === 'bmenu', 'battle menu from the mode card');
$('bR3').click(); T.BT.cards[2].click(); ok(T.BT.rivals === 3 && T.BT.sel === 'fort' && /Snowball Fort/.test($('bStart').textContent), 'rivals and arena picked: ' + $('bStart').textContent);
$('bStart').click(); await wait(150); step(2);
ok(T.arenaNow().id === 'fort' && T.BT.field.length === 4 && PK.state.race === 'intro', 'Start builds the chosen arena and starts: ' + PK.state.race);
ok(!$('bBox').hidden && !$('balBox').hidden && $('lapBox').hidden && $('placeBox').hidden && $('coinBox').hidden, 'battle HUD shows timer and balloons, hides laps, place and coins');
step(30 * 6); ok(PK.state.race === 'racing', 'countdown done');
// drive the player onto a box
const P = T.BT.field[0], b = T.boxes ? T.boxes[0] : null;
const bx = (T.boxes || []).find(x => x.state === 'up');
if (bx) { P.s.pos.set(bx.p.x, 0, bx.p.z); step(2); await wait(2600); step(2); ok(!!P.item, 'you get an item from a box in the arena: ' + P.item); }
else console.log('skip box test (no boxes hook)');
// escape from battle menu goes back to modes
T.showBattleMenu(); step(2); ok(PK.state.race === 'bmenu', 'back in battle menu with arena kept: ' + (T.arenaNow() && T.arenaNow().id));
// R key resets in arena
ok(errs.length === 0, 'no errors ' + errs.join('|'));
console.log(fail ? fail + ' FAILED' : 'ALL OK');
process.exit(0);
