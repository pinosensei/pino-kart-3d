import { clockStep } from './env.mjs';
import { R, STATS } from './shim.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(5);
globalThis.__countRender = true;
for (const q of ['high', 'fast']) for (const d of T.TRACKS) {
  T.loadTrack(d.id); T.startRace('normal'); T.autopilot(true);
  if (q === 'fast' && document.getElementById('qBtn').textContent.includes('High')) document.getElementById('qBtn').onclick();
  if (q === 'high' && document.getElementById('qBtn').textContent.includes('Fast')) document.getElementById('qBtn').onclick();
  step(150);
  Object.assign(STATS, { frames: 0, sumCalls: 0, sumTris: 0, maxCalls: 0, maxTris: 0 });
  let f = 0; while (T.race().state !== 'results' && f < 2400) { step(1); f++; }
  console.log(q.padEnd(5), d.id.padEnd(9), 'calls avg', (STATS.sumCalls / STATS.frames).toFixed(0), 'max', STATS.maxCalls, '| tris avg', (STATS.sumTris / STATS.frames / 1000).toFixed(0) + 'k', 'max', (STATS.maxTris / 1000).toFixed(0) + 'k');
  T.setMode('preview'); step(2);
}
