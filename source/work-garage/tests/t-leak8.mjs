import { clockStep, $el as $ } from './env.mjs';
import { R } from './shim.mjs';
import * as THREE from 'three';
const born = new Map(); let track = false;
const sa = THREE.BufferGeometry.prototype.setAttribute; THREE.BufferGeometry.prototype.setAttribute = function (n, a) { if (track && !born.has(this)) born.set(this, new Error().stack.split('\n').slice(2, 7).map(l => l.trim().replace(/\(.*game\.mjs:/, '(').replace(/file:.*node_modules\/three\//, '')).join(' < ')); return sa.call(this, n, a); };
const gd = THREE.BufferGeometry.prototype.dispose; THREE.BufferGeometry.prototype.dispose = function () { born.delete(this); return gd.call(this); };
await import('./game.mjs');
const T = globalThis.__pinoTest;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(10);
T.openGarage(); step(3); for (const sl of T.KART_SLOTS) { T.garPick(sl.key, sl.list[2].id); step(2); } T.garClose(false); step(3);
track = true;
T.openGarage(); step(3); for (const sl of T.KART_SLOTS) { T.garPick(sl.key, sl.list[4].id); step(2); } T.garClose(false); step(3);
track = false;
const inScene = new Set(); let root = T.player.obj; while (root.parent) root = root.parent; root.traverse(o => o.geometry && inScene.add(o.geometry));
const g = {}; for (const [geo, st] of born) { if (inScene.has(geo)) continue; g[st] = (g[st] || 0) + 1; }
console.log('leaked', Object.values(g).reduce((a, b) => a + b, 0));
for (const [k, v] of Object.entries(g).sort((a, b) => b[1] - a[1]).slice(0, 14)) console.log(v, k.slice(0, 400));
