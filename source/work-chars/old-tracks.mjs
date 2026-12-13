import { clockStep } from './env.mjs';
import { R } from './shim.mjs';
import * as THREE from 'three';
const t0 = Date.now();
await import('./game.mjs');
console.log('startup ms', Date.now() - t0);
const T = globalThis.__pinoTest;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(10);
const ids = (process.argv[2] || T.TRACKS.map(d => d.id).join(',')).split(',');
const diff = process.argv[3] || 'normal';
for (const id of ids) {
  const a = Date.now(); T.loadTrack(id); const loadMs = Date.now() - a;
  let tris = 0, calls = 0, inst = 0;
  T.trackRoot().traverse(o => { if (o.isMesh && o.geometry) { calls++; const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; tris += n * (o.isInstancedMesh ? o.count : 1); if (o.isInstancedMesh) inst++; } });
  T.startRace(diff); T.autopilot(true);
  let f = 0, nan = 0, maxSC = 0; const rt = Date.now(); const scSeen = new Set();
  while (T.race().state !== 'results' && f < 30 * 420) {
    step(1); f++;
    for (const r of T.racers) { if (!isFinite(r.s.pos.x) || !isFinite(r.s.prog)) nan++; if (r.s.sc) scSeen.add(r.name || 'you'); }
  }
  const rc = T.race();
  console.log(`${id.padEnd(9)} load ${loadMs}ms disposed ${T.lastDisposed} meshes ${calls} (inst ${inst}) tris ${(tris/1000).toFixed(0)}k len ${T.LEN.toFixed(0)} | ${rc.state} race ${rc.time.toFixed(1)}s frames ${f} ${((Date.now()-rt)/f).toFixed(2)}ms/f nan ${nan} sc ${[...scSeen].join('/')}`);
  console.log('   ', T.racers.map(r => `${r.name||'You'}:${r.done ? r.finish.toFixed(1) : 'dnf'}(${r.lapTimes.map(x=>x.toFixed(1)).join(',')})`).join(' '));
  T.setMode('preview'); step(2);
}
