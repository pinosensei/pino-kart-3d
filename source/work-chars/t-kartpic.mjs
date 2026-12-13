import { clockStep } from './env.mjs';
import { R } from './shim.mjs';
import * as THREE from 'three';
import { render, savePNG } from './dev/raster.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(5); if (T.CS.open) T.csClose();
const tiles = [];
const shoot = (obj, camPos, look, W = 360, H = 280) => {
  const meshes = []; obj.updateMatrixWorld(true); obj.traverseVisible(o => { if (o.isMesh && !o.isSprite && !(o.material && [].concat(o.material)[0].transparent)) meshes.push(o); });
  const cam = new THREE.PerspectiveCamera(36, W / H, .05, 100); cam.position.copy(camPos); cam.lookAt(look); tiles.push(render(meshes, cam, W, H));
};
const P = T.player.obj; P.updateMatrixWorld(true);
const at = (x, y, z) => P.localToWorld(new THREE.Vector3(x, y, z));
for (const id of ['daichi', 'mei', 'kofi', 'lucia']) {
  PK.selectCharacter(id); T.K.steer = .5; step(20);
  shoot(P, at(-3.2, 2.6, 4.2), at(0, 1.0, 0));
}
// a rival kart (lite)
PK.startRace('normal', 'circuit'); step(5); T.autopilot(true); step(60);
for (const r of T.racers.slice(1, 5)) { const o = r.obj; o.updateMatrixWorld(true); const w = (x, y, z) => o.localToWorld(new THREE.Vector3(x, y, z)); r.lod.levels.forEach(l => l.object.visible = l.distance === 0); shoot(o, w(3.0, 2.4, 4.0), w(0, 1, 0)); }
savePNG('/tmp/karts.png', tiles, 4);
