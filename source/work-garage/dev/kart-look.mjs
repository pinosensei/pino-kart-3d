// renders kart bodies with wheels and spoilers to PNG (no browser needed)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import fs from 'fs'; import { render, savePNG } from './raster.mjs';
const helpers = `
const V3 = THREE.Vector3, UP = new V3(0, 1, 0);
const crease = (g, a = .62) => toCreasedNormals(g, a);
` + fs.readFileSync('/mnt/project-files/pino-kart-prototype/index.html', 'utf8').split('\n').slice(2091, 2107).join('\n');
const src = helpers + ['garage-data.js', 'garage-build.js'].map(f => fs.readFileSync('/mnt/project-files/pino-kart-prototype/work-garage/src/' + f, 'utf8')).join('\n');
const api = new Function('THREE', 'RoundedBoxGeometry', 'mergeGeometries', 'toCreasedNormals', src + '\nreturn { KART_BODIES, KART_WHEELS, KART_SPOILERS, KART_PAINTS, kartParts, KART_WHEEL_BUILD, kbMerge, kartBody };')(THREE, RoundedBoxGeometry, mergeGeometries, toCreasedNormals);
export default api;
const COL = { paint: '#ff5a36', trim: '#ffd23f', dark: '#3a3f4a', chrome: '#d8dde4', tip: '#c8ccd2', seat: '#2d3340', badge: '#ffffff', lens: '#fff6c8', tail: '#ff2a3a', tire: '#2b2e33', rim: '#e8eaee', barrel: '#55595f', glass: '#9fd8ff', neon: '#3ff6ff', white: '#ffffff', gold: '#f5c542' };
function kartMeshes(cfg) {
  const { body, list } = api.kartParts(cfg, { steer: true }), meshes = [];
  const paintHex = (api.KART_PAINTS.find(p => p.id === cfg.paint) || {}).hex;
  const byRole = {}; for (const e of list) (byRole[e.role] ||= []).push(e);
  for (const [role, es] of Object.entries(byRole)) {
    const g = api.kbMerge(es, ['position', 'normal']);
    meshes.push(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: role === 'paint' && paintHex ? paintHex : COL[role] || '#f0f' })));
  }
  for (const [w, front] of [[body.wf, 1], [body.wr, 0]]) for (const s of [-1, 1]) {
    const parts = api.KART_WHEEL_BUILD[cfg.wheels](w[3], w[4]);
    for (const p of parts) {
      const m = new THREE.Mesh(p.geo, new THREE.MeshBasicMaterial({ color: COL[p.role] || '#f0f' }));
      m.position.set(s * w[0], w[1], w[2]); m.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; meshes.push(m);
    }
  }
  return meshes;
}
if (process.argv[1].endsWith('kart-look.mjs')) {
  const which = process.argv[2] || 'all', S = +(process.argv[4] || 200);
  let bodies = api.KART_BODIES; if (which !== 'all') bodies = bodies.filter(b => which.split(',').includes(b.id));
  const views = (process.argv[3] || '0.7,2.4,4.5').split(',').map(Number), tiles = [];
  const over = JSON.parse(process.argv[6] || '{}');
  for (const b of bodies) for (const yaw of views) {
    const cfg = { body: b.id, wheels: b.look.wheels, spoiler: b.look.spoiler, paint: b.look.paint, ...over };
    const meshes = kartMeshes(cfg);
    const cam = new THREE.PerspectiveCamera(32, 1.25, .1, 60), d = 8.2;
    cam.position.set(Math.sin(yaw) * d, 3.2, Math.cos(yaw) * d); cam.lookAt(0, .75, 0);
    tiles.push(render(meshes, cam, Math.round(S * 1.25), S));
  }
  savePNG(process.argv[5] || '/tmp/karts.png', tiles, views.length);
  console.log('ok', tiles.length);
}
