import { clockStep } from './env.mjs';
import { R } from './shim.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest;
for (const id of process.argv[2].split(',')) {
  T.loadTrack(id); const rows = [];
  T.trackRoot().traverse(o => { if (o.isMesh && o.geometry) { const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; rows.push([n * (o.isInstancedMesh ? o.count : 1), o.isInstancedMesh ? o.count : 1, n, o.userData.detail ? 'D' : '', o.material.type]); } });
  rows.sort((a, b) => b[0] - a[0]); console.log(id, rows.slice(0, 12).map(r => `${(r[0]/1000).toFixed(0)}k=${r[1]}x${r[2]}${r[3]}`).join('  '));
}
