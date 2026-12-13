import { clockStep } from './env.mjs';
import { R } from './shim.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(10);
const diff = process.argv[2] || 'hard', runs = +(process.argv[3] || 2);
T.loadTrack('jungle');
for (let r = 0; r < runs; r++) {
  T.startRace(diff); T.autopilot(true); if (process.argv[4]) T.race().forceSC = true;
  let f = 0; const used = {}, wanted = {};
  while (T.race().state !== 'results' && f < 30 * 420) { step(1); f++;
    for (const x of T.racers) { const n = x.name || 'You'; const lap = Math.floor(x.s.prog / T.LEN); if (x.ai && x.ai.takeSC) (wanted[n] ||= new Set()).add(lap); if (x.s.sc) (used[n] ||= new Set()).add(lap); } }
  console.log('run', r, diff, 'time', T.race().time.toFixed(1));
  for (const x of T.racers) { const n = x.name || 'You'; console.log('  ', n.padEnd(6), 'wanted', [...(wanted[n] || [])].join(','), '| used', [...(used[n] || [])].join(','), '|', x.done ? x.finish.toFixed(1) : 'dnf'); }
  T.setMode('preview'); step(2);
}
