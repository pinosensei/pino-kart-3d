// renders every character (front, three-quarter, back) to PNG so the designs can be checked without a browser
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import fs from 'fs'; import { render, savePNG } from './raster.mjs';
const src = ['chars-data.js', 'chars-build.js', 'chars-rig.js'].map(f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8')).join('\n');
const V3 = THREE.Vector3, UP = new V3(0, 1, 0), TAU = Math.PI * 2, std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .5, ...o });
const api = new Function('THREE', 'V3', 'UP', 'TAU', 'std', 'RoundedBoxGeometry', 'mergeGeometries', src + '\nreturn { CHARS, RIVAL_LOOKS, makeCharacter, charUpdate, charPlay, charLoop, CHAR_GEOS };')(THREE, V3, UP, TAU, std, RoundedBoxGeometry, mergeGeometries);
export default api;
if (process.argv[1].endsWith('look.mjs')) {
  const which = process.argv[2] || 'all', lod = process.argv[3] || 'full', pose0 = process.argv[4] || 'stand', standing = pose0.startsWith('s-'), pose = pose0.replace(/^s-/, ''), S = +(process.argv[5] || 220);
  let defs = api.CHARS.slice(); if (which === 'rivals') defs = Object.entries(api.RIVAL_LOOKS).map(([n, r]) => ({ id: 'rival-' + n, name: n, ...r }));
  else if (which !== 'all') defs = defs.filter(d => which.split(',').includes(d.id));
  const views = (process.argv[6] || '0,0.7,3.14').split(',').map(Number), tiles = [];
  for (const def of defs) for (const yaw of views) {
    const C = api.makeCharacter(def, lod, { seated: !standing && !['stand','face','celebrate'].includes(pose) });
    if (pose === 'wave') api.charPlay(C, 'wave'); if (pose === 'victory' || pose === 'sad' || pose === 'clap') api.charLoop(C, pose); if (pose === 'hit') api.charPlay(C, 'hit');
    if (pose === 'celebrate') api.charPlay(C, 'celebrate');
    const I = pose === 'steer' ? { steer: .8, speed: .7, driving: true } : pose === 'drift' ? { steer: .6, drift: 1, speed: 1, driving: true } : pose === 'boost' ? { boost: 1, speed: 1, driving: true } : {};
    for (let k = 0; k < (pose === 'celebrate' ? 38 : 40); k++) api.charUpdate(C, 1 / 60, I);
    const cam = new THREE.PerspectiveCamera(pose === 'stand' || pose === 'celebrate' ? 30 : 34, .8, .1, 50);
    const ty = pose === 'face' ? 1.42 : !C.seated ? .92 : .55, dist = pose === 'face' ? 2.3 : !C.seated ? 4.9 : 3.6;
    cam.position.set(Math.sin(yaw) * dist, ty + .5, Math.cos(yaw) * dist); cam.lookAt(0, ty, 0);
    C.root.updateMatrixWorld(true);
    tiles.push(render(C.meshes, cam, S, Math.round(S * 1.25)));
    C.dispose();
  }
  savePNG(process.argv[7] || '/tmp/chars.png', tiles, views.length * (defs.length > 6 ? 2 : 1));
  console.log('ok', tiles.length);
}
