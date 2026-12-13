import { clockStep, $el as $ } from './env.mjs';
import { R, STATS } from './shim.mjs';
import * as THREE from 'three';
let disp = 0, tdisp = 0, mdisp = 0; const gd = THREE.BufferGeometry.prototype.dispose; THREE.BufferGeometry.prototype.dispose = function () { if (!this.__d) { this.__d = 1; disp++; } return gd.call(this); };
const td = THREE.Texture.prototype.dispose; THREE.Texture.prototype.dispose = function () { if (!this.__d) { this.__d = 1; tdisp++; } return td.call(this); };
const md = THREE.Material.prototype.dispose; THREE.Material.prototype.dispose = function () { if (!this.__d) { this.__d = 1; mdisp++; } return md.call(this); };
const live = () => { const g = new THREE.BufferGeometry(); const n = g.id + 1 - disp; g.dispose(); return n; };
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart;
const errs = []; const oe = console.error; console.error = (...a) => { errs.push(a.join(' ')); oe(...a); };
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(10);
const L0 = live();
console.log('open', T.openGarage(), 'GAR.open', T.GAR.open, 'hidden', $('garage').hidden);
step(20);
console.log('tabs', T.GAR.tabs.length, 'cards', T.GAR.cards.length, 'name', $('gName').textContent, 'calls', STATS.calls, 'tris', STATS.tris);
for (const sl of T.KART_SLOTS) {
  T.garTab(sl.key); step(3);
  for (const it of sl.list) { T.garPick(sl.key, it.id); step(4); }
  console.log(sl.key, sl.list.length, 'cards', T.GAR.cards.length, 'sel', T.GAR.cfg[sl.key], 'tris', STATS.tris);
}
console.log('stats html bars', ($('gStats').innerHTML.match(/class="gst"/g) || []).length);
T.garClose(false); step(5);
console.log('after back: kart', JSON.stringify(PK.kart), 'cfg on kart', JSON.stringify(T.GK.cfg), 'open', T.GAR.open, 'scene', !!T.GAR.scene, 'kart parent is scene', T.player.obj.parent && T.player.obj.parent.type);
console.log('live geos after one garage visit', live() - L0);
// confirm some builds
const builds = [
  { body: 'body-monster', wheels: 'wheel-monster', spoiler: 'spoiler-none', paint: 'paint-lime', decal: 'decal-flames', exhaust: 'exhaust-rainbow', glow: 'glow-pink' },
  { body: 'body-formula', wheels: 'wheel-star', spoiler: 'spoiler-twin', paint: 'paint-ocean', decal: 'decal-checker', exhaust: 'exhaust-plasma', glow: 'glow-cyan' },
];
for (const b of builds) {
  T.openGarage(); step(2);
  for (const sl of T.KART_SLOTS) { const id = T.KART_ITEM[b[sl.key]] ? b[sl.key] : sl.list[sl.list.length - 1].id; T.garPick(sl.key, id); step(2); }
  T.garConfirm(); step(5);
  console.log('confirmed', JSON.stringify(PK.kart), 'saved', localStorage.getItem('pinoKart.garage.v1').slice(0, 80), 'kst', JSON.stringify(T.player.kst));
}
const L1 = live();
for (let i = 0; i < 5; i++) { T.openGarage(); step(5); for (const sl of T.KART_SLOTS) { T.garPick(sl.key, sl.list[(i * 3 + 1) % sl.list.length].id); step(2); } T.garClose(false); step(3); }
console.log('live geos after 5 more visits (should be ~0)', live() - L1, 'tex disposed', tdisp, 'mat disposed', mdisp);
console.log('keys', Object.keys(Object.fromEntries([...Array(localStorage.length)].map((_, i) => [localStorage.key(i), 1]))));
console.log('errors', errs.length, errs.slice(0, 3));
