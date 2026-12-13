import { clockStep } from '../env.mjs';
import { R } from '../shim.mjs';
import * as THREE from 'three';
import { render, savePNG } from './raster.mjs';
await import('../game.mjs');
const T = globalThis.__pinoTest;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(5);
const builds = JSON.parse(process.argv[2]), W = 340, H = 260, out = process.argv[3];
const tiles = [];
for (const b of builds) {
  T.openGarage(); step(2);
  for (const k in b) { T.garPick(k, b[k]); step(1); }
  if (b._tab) T.garTab(b._tab);
  step(+(b._n || 25));
  const meshes = []; T.GAR.scene.traverse(o => { let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) vis = false; if (o.isMesh && vis && !(o.material.transparent && o.material.blending === THREE.AdditiveBlending)) meshes.push(o); });
  const cam = T.GAR.cam; cam.aspect = W / H; if (b._p) T.GAR.pitch = b._p; const D = b._d || T.GAR.dist; cam.position.set(0, T.GAR.ty + Math.sin(T.GAR.pitch) * D, Math.cos(T.GAR.pitch) * D); cam.lookAt(0, T.GAR.ty, 0); cam.updateProjectionMatrix();
  tiles.push(render(meshes, cam, W, H, { bg: [.29, .35, .47] }));
  T.garClose(false); step(2);
}
savePNG(out, tiles, 5);
console.log('saved', out, tiles.length);
