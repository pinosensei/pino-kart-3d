import { clockStep } from './env.mjs';
import { R, STATS } from './shim.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(10);
const diff = process.argv[2] || 'normal';
T.startRace(diff); T.autopilot(true);
let f = 0; const t0 = Date.now();
while (T.race().state !== 'results' && f < 30 * 400) { step(1); f++; }
const rc = T.race();
console.log(diff, 'state', rc.state, 'raceTime', rc.time.toFixed(1), 'frames', f, 'ms/frame', ((Date.now() - t0) / f).toFixed(2));
console.log(T.racers.map(r => `${r.name}:${r.done ? r.finish.toFixed(1) : 'dnf'}`).join(' '));
