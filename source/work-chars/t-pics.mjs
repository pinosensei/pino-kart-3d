import { clockStep } from './env.mjs';
import { R } from './shim.mjs';
import * as THREE from 'three';
import { render, savePNG } from './dev/raster.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(3); T.openCharSelect(); step(3);
const tiles = [];
const cam = new THREE.PerspectiveCamera(24, 1, .1, 20); cam.position.set(.35, 1.5, 3.0); cam.lookAt(0, 1.36, 0);
for (const c of T.CHARS) {
  const C = T.makeCharacter(c, 'full', { seated: false }); C.root.rotation.y = -.25; C.an.blink = 9; T.charUpdate(C, .016, {}); C.root.updateMatrixWorld(true);
  const bg = new THREE.Color(c.color).lerp(new THREE.Color('#fff'), .55);
  tiles.push(render(C.meshes, cam, 140, 140, { bg: [bg.r, bg.g, bg.b] })); C.dispose();
}
// studio framing, standing and in kart (desktop stage 770x800 and phone 390x350)
for (const [w, h] of [[770, 800], [390, 350]]) {
  T.CS.C && T.csView('amara'); T.csMove('wave'); step(20); T.csFrame(0.016);
  const sc = T.CS.scene, cm = T.CS.cam; cm.aspect = w / h; const fit = w / h < .75 ? .75 / (w / h) : 1; cm.position.set(0, 1.55, 5.4 * fit); cm.lookAt(0, 1, 0); cm.updateProjectionMatrix();
  const ms = []; sc.updateMatrixWorld(true); sc.traverseVisible(o => { if (o.isMesh && !o.material.transparent) ms.push(o); });
  tiles.push(render(ms, cm, 280, Math.round(280 * h / w)));
  T.csMove('drift'); step(40); T.csFrame(0.016); cm.aspect = w / h; cm.position.set(0, 2.15, 7.8 * fit); cm.lookAt(0, .9, 0); cm.updateProjectionMatrix();
  const m2 = []; sc.updateMatrixWorld(true); sc.traverseVisible(o => { if (o.isMesh && !o.material.transparent) m2.push(o); });
  tiles.push(render(m2, cm, 280, Math.round(280 * h / w)));
}
savePNG('/tmp/pics.png', tiles.slice(0, 10), 5);
savePNG('/tmp/studio1.png', [tiles[10], tiles[11]], 2);
savePNG('/tmp/studio2.png', [tiles[12], tiles[13]], 2);
