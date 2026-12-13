import { clockStep } from './env.mjs';
import { R } from './shim.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(10);
let prev = null;
for (let i = 0; i < 6; i++) {
  T.startRace('normal'); T.autopilot(true);
  let f = 0; while (T.race().state !== 'results' && f < 30 * 300) { step(1); f++; }
  const sc = T.player.obj.parent; let root = sc; while (root.parent) root = root.parent;
  const c = {}; root.traverse(o => { const k = o.type + (o.material ? ':' + [].concat(o.material).map(m => m.type).join('+') : ''); c[k] = (c[k] || 0) + 1; });
  if (prev) { const d = {}; for (const k in c) if (c[k] !== prev[k]) d[k] = c[k] - (prev[k] || 0); for (const k in prev) if (!(k in c)) d[k] = -prev[k]; console.log(i, JSON.stringify(d), 'geos', T.CHAR_GEOS.size, T.CGEO.size); }
  prev = c;
}
