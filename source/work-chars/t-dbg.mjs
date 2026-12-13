import { clockStep, $el as $ } from './env.mjs';
import { R } from './shim.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(10);
console.log('mats before', T.player.mats.length, T.myChar.mats.length);
T.openCharSelect(); step(2); T.csView('mei'); T.csSelect(); T.csConfirm(); step(2);
console.log('mats after', T.player.mats.length, T.myChar.mats.length, [...T.CHAR_GEOS.keys()]);
PK.startRace('normal', 'circuit'); step(2); T.autopilot(true); step(400);
console.log('hit ->', T.hitRacer(T.player, 'spin'), T.myChar.an.act, T.player.fx.grace);
let f = 0; while (T.race().state !== 'results' && f < 30 * 300) { step(1); f++; if (T.player.done && !globalThis.x) { globalThis.x = 1; console.log('done at', f, 'loop', T.myChar.an.loop, T.player.place, T.race().state); } }
console.log('end loop', T.myChar.an.loop, T.race().state);
T.setMode('preview'); step(3);
try { console.log(PK.selectCharacter('kofi')); } catch (e) { console.log('ERR', e.message, T.race().state, PK.state.mode); }
