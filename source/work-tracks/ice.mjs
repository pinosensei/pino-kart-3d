import { clockStep } from './env.mjs';
import { R } from './shim.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(10); T.loadTrack('snowy'); T.startRace('normal'); T.autopilot(true);
let f = 0, ice = 0, slipMax = 0, other = 0; const icy = new Set();
while (T.race().state !== 'results' && f < 30 * 300) { step(1); f++; for (const x of T.racers) { if (x.s.onIce) { ice++; icy.add(x.name || 'You'); slipMax = Math.max(slipMax, Math.abs(((x.s.mv - x.s.heading + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI)); } } }
const iceCount = [...T.SURF].filter(v => v === 1).length;
console.log('ice points', iceCount, 'of', T.SURF.length, '| kart-frames on ice', ice, 'racers', [...icy].join('/'), '| max slide angle deg', (slipMax * 57.3).toFixed(1), '| state', T.race().state);
T.loadTrack('circuit'); console.log('circuit ice points', [...T.SURF].filter(v => v === 1).length);
