import { clockStep } from './env.mjs';
import { R } from './shim.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(10);
const count = () => { let root = T.player.obj; while (root.parent) root = root.parent; let m = 0, tri = 0; root.traverse(o => { if (!o.isMesh || !o.visible) return; let v = true, p = o; while (p) { if (!p.visible) v = false; p = p.parent; } if (!v) return; m++; const g = o.geometry, n = g.index ? g.index.count / 3 : g.attributes.position.count / 3; tri += n * (o.isInstancedMesh ? o.count : 1); }); return m + ' meshes, ' + Math.round(tri / 1000) + 'k triangles'; };
PK.startRace('normal'); step(30 * 6); console.log('race circuit 8 karts:', count());
for (const a of ['plaza', 'dome', 'fort']) { PK.startBattle(a, 'normal', { rivals: 7 }); step(30 * 6); console.log(a, '8 karts:', count()); }
process.exit(0);
