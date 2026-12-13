import { clockStep } from './env.mjs';
import { R } from './shim.mjs';
await import(process.argv[2]);
const T = globalThis.__pinoTest;
const P = T.plan(); 
let h = 0; for (let i = 0; i < 720; i += 7) h += P.line[i] * (i + 1) + P.vn[i];
console.log('LEN', T.LEN.toFixed(4), 'planHash', h.toFixed(4), 'boxes', T.boxes.map(b => b.p.x.toFixed(2)).slice(0, 16).join(','));
console.log('player', T.K.pos.x.toFixed(3), T.K.pos.z.toFixed(3), T.K.prog.toFixed(3));
