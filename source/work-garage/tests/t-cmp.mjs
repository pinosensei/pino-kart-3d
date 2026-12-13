import { clockStep } from './env.mjs';
import { R } from './shim.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(5);
const tri = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
let n = 0, m = 0; T.player.obj.traverse(o => { if (!o.isMesh || !o.visible) return; let p = o; while (p && p.name !== 'character') p = p.parent; if (p) return; n += tri(o.geometry); m++; });
console.log(PK.version, 'player kart meshes', m, 'tris', Math.round(n));
PK.startRace('normal'); step(3);
const ai = T.racers ? T.racers[1] : null;
if (ai) { let a = 0, c = 0; ai.obj.traverse(o => { if (o.isMesh) { a += tri(o.geometry); c++; } }); console.log('ai kart meshes', c, 'tris', Math.round(a), 'near/far LOD', ai.lod.levels.map(l => { let s = 0; l.object.traverse(o => { if (o.isMesh && !(o.parent && o.parent.name === 'x')) s += tri(o.geometry); }); return Math.round(s); }).join('/')); }
