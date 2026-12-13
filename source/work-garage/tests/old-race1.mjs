import { clockStep } from './env.mjs';
import { R } from './shim.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(10);
T.startRace('normal'); T.autopilot(true);
let f = 0; const t0 = Date.now();
while (T.race().state !== 'results' && f < 30 * 400) { step(1); f++; }
console.log('state', T.race().state, T.race().time.toFixed(1), 'ms/f', ((Date.now()-t0)/f).toFixed(2));
