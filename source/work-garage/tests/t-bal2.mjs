// Balance bench 2: mean Time Trial time per kart body over several autopilot runs (nitro unused by our script).
import { clockStep } from './env.mjs';
import { R } from './shim.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(10);
const tracks = (process.argv[2] || 'circuit,snowy,jungle,candy').split(','), RUNS = +(process.argv[3] || 3);
const out = {};
for (const b of T.KART_BODIES) {
  out[b.id] = {};
  for (const tr of tracks) {
    const v = [];
    for (let k = 0; k < RUNS; k++) {
      T.showModes(); step(2); PK.setKart({ body: b.id }); localStorage.removeItem('pinoKart.practice.tt.v1');
      PK.startTimeTrial(tr, { ghost: false }); T.autopilot(true);
      let f = 0; while (T.race().state !== 'ttres' && f < 30 * 400) { step(1); f++; }
      const rec = T.ttRecord(tr); v.push(rec ? rec.total : NaN);
    }
    out[b.id][tr] = v.reduce((a, c) => a + c, 0) / v.length;
  }
}
const base = out['body-classic'];
console.log('body'.padEnd(15), tracks.map(t => t.padStart(9)).join(''), '   mean%');
for (const [id, r] of Object.entries(out)) {
  const pct = tracks.map(t => (r[t] / base[t] - 1) * 100);
  console.log(id.padEnd(15), tracks.map(t => r[t].toFixed(1).padStart(9)).join(''), (pct.reduce((a, c) => a + c, 0) / pct.length).toFixed(2).padStart(8));
}
for (const t of tracks) { const best = Object.entries(out).sort((a, b) => a[1][t] - b[1][t])[0][0]; console.log('fastest on', t, best); }
