import { clockStep, $el as $ } from './env.mjs';
import { R, STATS } from './shim.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(5);
console.log(PK.version, PK.character, T.myChar && T.myChar.meshes.length, T.player.mats.length);
