import { clockStep } from './env.mjs';
import { R } from './shim.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
step(10);
T.setAi(false);
for (const it of ['ball', 'fire', 'rocket', 'missile', 'bomb', 'oil']) {
  PK.startBattle('plaza', 'easy', { rivals: 3 }); step(30 * 6);
  const P = T.BT.field[0], F = T.BT.field[1]; for (const r of T.BT.field.slice(2)) r.s.pos.set(30, 0, 25);
  for (const r of T.BT.field.slice(1)) r.ai.start = 999; // rivals wait
  P.s.pos.set(0, 0, -36); P.s.heading = P.s.mv = 0; P.s.speed = 0;
  F.s.pos.set(it === 'oil' ? 0 : 0, 0, it === 'oil' ? -40 : -22); F.s.heading = F.s.mv = 0;
  if (it === 'oil') { F.s.pos.set(0, 0, -44); }
  T.give(it); T.use(); if (it === 'fire') { step(8); T.use(); step(8); T.use(); }
  if (it === 'oil') { for (const r of T.BT.field.slice(1)) r.ai.start = 0; P.s.pos.set(10, 0, -36); }
  for (let k = 0; k < 30 * 8 && F.bt.bal === 3; k++) { if (it === 'oil') { F.s.pos.z = Math.min(F.s.pos.z + .4, -30); F.s.pos.x = 0; } step(); }
  ok((it === 'missile' ? T.BT.field.slice(1).some(r => r.bt.bal === 2) && P.bt.bal === 3 : F.bt.bal === 2), `${it}: rival balloons ${F.bt.bal} (hits by you ${P.bt.hits})`);
}
console.log(fail ? fail + ' FAILED' : 'ALL OK'); process.exit(0);
