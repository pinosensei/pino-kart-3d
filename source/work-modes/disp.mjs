import { clockStep } from './env.mjs';
import { R, STATS } from './shim.mjs';
import * as THREE from 'three';
const disposed = new Set();
for (const C of [THREE.BufferGeometry, THREE.Material, THREE.Texture]) { const d = C.prototype.dispose; C.prototype.dispose = function () { disposed.add(this); return d.call(this); }; }
await import('./game.mjs');
const T = globalThis.__pinoTest;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(5);
const collect = root => { const g = new Set(), m = new Set(), t = new Set(); root.traverse(o => { if (o.geometry) g.add(o.geometry); for (const mm of [].concat(o.material || [])) { m.add(mm); for (const k in mm) if (mm[k] && mm[k].isTexture) t.add(mm[k]); if (mm.uniforms) for (const k in mm.uniforms) { const v = mm.uniforms[k].value; if (v && v.isTexture) t.add(v); } } }); return { g, m, t }; };
const ids = T.TRACKS.map(d => d.id); const order = [...ids, ...ids.slice().reverse(), 'jungle', 'neon'];
let prev = collect(T.trackRoot()), prevId = T.TR.id, bad = 0;
const shared = new Set();
for (const id of order) {
  disposed.clear(); T.loadTrack(id);
  const now = collect(T.trackRoot());
  let leaked = 0, wrong = 0, sharedKept = 0;
  for (const kind of ['g', 'm', 't']) for (const x of prev[kind]) {
    const reused = now[kind].has(x);
    if (reused) { sharedKept++; shared.add(x); if (disposed.has(x)) { wrong++; console.log('   reused but released', kind, x.type || x.constructor.name, x.image && x.image.width); } }
    else if (!disposed.has(x) && !T.isShared(x)) { leaked++; console.log('   leak', kind, x.type, x.name || '', x.constructor.name); }
  }
  console.log(`${prevId.padEnd(8)} -> ${id.padEnd(8)} released ${disposed.size}, kept shared ${sharedKept}, not released ${leaked}, shared wrongly released ${wrong}`);
  bad += leaked + wrong; prev = now; prevId = id;
  T.startRace('hard'); T.autopilot(true); step(90); T.setMode('drive'); step(30); T.setMode('preview'); step(3);
}
// heap after many switches
global.gc && global.gc();
console.log('problems', bad, 'heap MB', (process.memoryUsage().heapUsed / 1e6).toFixed(0), 'shared resources', shared.size);
