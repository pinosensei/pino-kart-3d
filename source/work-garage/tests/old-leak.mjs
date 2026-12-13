import { clockStep } from './env.mjs';
import { R } from './shim.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(10);
for (let i = 0; i < 5; i++) {
  T.startRace('normal'); T.autopilot(true);
  let f = 0; while (T.race().state !== 'results' && f < 30 * 300) { step(1); f++; }
  const s = T.sceneStats(); const names = {}; T.trackRoot(); 
  console.log(i, JSON.stringify(s));
}
