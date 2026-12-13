import { clockStep } from './env.mjs';
import { R } from './shim.mjs';
import * as THREE from 'three';
// a geometry counts as a real (GPU) leak only if it was put on a mesh and was later dropped without dispose()
const shown = new Map(); let track = false;
const add = THREE.Object3D.prototype.add; THREE.Object3D.prototype.add = function (...os) { if (track) for (const o of os) o && o.traverse && o.traverse(x => { if (x.geometry && !shown.has(x.geometry)) shown.set(x.geometry, new Error().stack.split('\n').slice(2, 6).map(l => l.trim().replace(/\(.*game\.mjs:/, '(')).join(' < ')); }); return add.apply(this, os); };
const gd = THREE.BufferGeometry.prototype.dispose; THREE.BufferGeometry.prototype.dispose = function () { shown.delete(this); return gd.call(this); };
const md = new Set(); const mdo = THREE.Material.prototype.dispose; THREE.Material.prototype.dispose = function () { md.add(this); return mdo.call(this); };
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(10);
const visit = () => { PK.openShop(); step(3); for (const c of T.SHOP_CATS) { T.shopSetCat(c.key); step(1); for (const it of T.SHOP_ITEMS.filter(i => i.cat === c.key)) { T.shopSelect(it.sid); step(1); } } step(30); T.garClose(false); step(3); };
const mode = process.argv[2] || 'shop';
const gvisit = () => { T.openGarage(); step(3); for (const sl of T.KART_SLOTS) { T.garTab(sl.key); for (const it of sl.list) { T.garPick(sl.key, it.id); step(1); } } step(30); T.garClose(false); step(3); };
const V = mode === 'shop' ? visit : gvisit;
V(); track = true; V(); V(); track = false;
const inScene = new Set(); let root = T.player.obj; while (root.parent) root = root.parent; root.traverse(o => o.geometry && inScene.add(o.geometry));
const g = {}; for (const [geo, st] of shown) { if (inScene.has(geo)) continue; g[st] = (g[st] || 0) + 1; }
console.log(mode, 'meshes dropped without dispose', Object.values(g).reduce((a, b) => a + b, 0));
for (const [k, v] of Object.entries(g).sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log(v, k.slice(0, 300));
process.exit(0);
