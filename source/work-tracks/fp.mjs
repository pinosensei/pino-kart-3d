import { clockStep } from './env.mjs';
import { R } from './shim.mjs';
await import(process.argv[2]);
let scene; R.inst.render = s => { scene = s; }; clockStep(33); R.inst.loop();
const out = [];
scene.traverse(o => { if (o.isInstancedMesh && o.count > 3) { const e = o.instanceMatrix.array, L = (o.count - 1) * 16; out.push(String(o.count).padStart(4) + ' @ ' + e[12].toFixed(2) + ',' + e[14].toFixed(2) + ' .. ' + e[L + 12].toFixed(2) + ',' + e[L + 14].toFixed(2)); } });
console.log(out.sort().join('\n'));
