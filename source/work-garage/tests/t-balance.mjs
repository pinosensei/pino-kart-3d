// Balance bench: every kart body runs Time Trials (autopilot, no nitro) on a few tracks; records must be kept per body.
import { clockStep, $el } from './env.mjs';
import { R } from './shim.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(10);
const tracks = (process.argv[2] || T.TRACKS.map(d => d.id).join(',')).split(',');
const bodies = (process.argv[3] || T.KART_BODIES.map(b => b.id).join(',')).split(',');
const res = {};
for (const b of bodies) {
  T.showModes(); step(2); PK.setKart({ body: b });
  res[b] = {};
  for (const tr of tracks) {
    PK.startTimeTrial(tr, { ghost: true }); T.autopilot(true);
    let f = 0, blocked = 0;
    while (T.race().state !== 'ttres' && f < 30 * 400) { step(1); f++; if (f === 300) { try { PK.setKart({ body: 'body-speed' }); } catch (e) { blocked = 1; } if (T.openGarage() === false) blocked++; } }
    const rec = T.ttRecord(tr);
    res[b][tr] = rec ? rec.total : null;
    if (blocked !== 2) console.log('WARN garage not blocked mid-race', b, tr, blocked);
    if (!rec || rec.body !== (b === 'body-classic' ? 'body-classic' : b)) console.log('WARN record', b, tr, rec && rec.body);
  }
  console.log(b, JSON.stringify(res[b]));
}
const keys = Object.keys(JSON.parse(localStorage.getItem('pinoKart.practice.tt.v1')));
console.log('tt keys', keys.length, keys.slice(0, 4));
// per track spread
for (const tr of tracks) { const v = bodies.map(b => res[b][tr]).filter(Boolean); console.log(tr, 'min', Math.min(...v).toFixed(2), 'max', Math.max(...v).toFixed(2), 'spread %', ((Math.max(...v) / Math.min(...v) - 1) * 100).toFixed(1)); }
console.log('records api', JSON.stringify(PK.records).slice(0, 200));
