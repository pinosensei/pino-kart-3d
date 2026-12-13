import { clockStep } from './env.mjs';
import { R } from './shim.mjs';
import * as THREE from 'three';
const shown = new Map(); let track = false;
const add = THREE.Object3D.prototype.add; THREE.Object3D.prototype.add = function (...os) { if (track) for (const o of os) o && o.traverse && o.traverse(x => { if (x.geometry && !shown.has(x.geometry)) shown.set(x.geometry, new Error().stack.split('\n').slice(2, 6).map(l => l.trim().replace(/\(.*game\.mjs:/, '(')).join(' < ')); }); return add.apply(this, os); };
const gd = THREE.BufferGeometry.prototype.dispose; THREE.BufferGeometry.prototype.dispose = function () { shown.delete(this); return gd.call(this); };
const tex = new Map(); const TC = THREE.Texture.prototype.dispose; let trackT = false;
const origUpd = Object.getOwnPropertyDescriptor(THREE.Texture.prototype, 'needsUpdate');
Object.defineProperty(THREE.Texture.prototype, 'needsUpdate', { set(v) { if (trackT && !tex.has(this) && !this.isRenderTargetTexture) tex.set(this, new Error().stack.split('\n').slice(2, 5).map(l => l.trim().replace(/\(.*game\.mjs:/, '(')).join(' < ')); origUpd.set.call(this, v); }, get: origUpd.get, configurable: true });
THREE.Texture.prototype.dispose = function () { tex.delete(this); return TC.call(this); };
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(10);
const V = () => { for (const g of ["race", "english"]) { T.EN.auto = "mix"; PK.startMultiplayer({ game: g, difficulty: "hard", rivals: 4, layout: g === "race" ? "side" : "stack" }); T.autopilot(true); step(30 * 70); T.autopilot(false); } T.showModes(); step(5); PK.startMultiplayer({ game: "battle", arena: "dome", rivals: 2 }); step(30 * 8); T.showModes(); step(5); T.EN.auto = null; };
V(); track = trackT = true; V(); V(); track = trackT = false;
const inScene = new Set(), texIn = new Set(); let root = T.player.obj; while (root.parent) root = root.parent;
root.traverse(o => { o.geometry && inScene.add(o.geometry); for (const m of [].concat(o.material || [])) for (const k in m) if (m[k] && m[k].isTexture) texIn.add(m[k]); });
const g = {}; for (const [geo, st] of shown) { if (inScene.has(geo)) continue; g[st] = (g[st] || 0) + 1; }
console.log('2-player meshes dropped without dispose', Object.values(g).reduce((a, b) => a + b, 0));
for (const [k, v] of Object.entries(g).sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log(v, k.slice(0, 300));
const t2 = {}; for (const [tx, st] of tex) { if (texIn.has(tx)) continue; t2[st] = (t2[st] || 0) + 1; }
console.log('textures not disposed and not in use', Object.values(t2).reduce((a, b) => a + b, 0));
for (const [k, v] of Object.entries(t2).sort((a, b) => b[1] - a[1]).slice(0, 8)) console.log(v, k.slice(0, 300));
console.log('balloon sets', T.balloonCount(), 'arena', T.arenaNow());
let sprites = 0; root.traverse(o => { if (o.isSprite && o.parent === root) sprites++; });
console.log('2-player game still on', T.MP.on, 'split', T.MP.split, 'loose sprites in the scene', sprites, 'racers', T.racers.length, 'state', T.race().state);
process.exit(0);
