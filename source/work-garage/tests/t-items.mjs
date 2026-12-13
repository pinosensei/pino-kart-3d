import { clockStep } from './env.mjs';
import { R } from './shim.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart;
const errs = []; const oe = console.error; console.error = (...a) => { errs.push(a.join(' ')); };
process.on('uncaughtException', e => { errs.push(String(e && e.stack || e)); });
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
step(5);
const builds = [
  { body: 'body-rocket', wheels: 'wheel-turbine', spoiler: 'spoiler-fin', paint: 'paint-galaxy', decal: 'decal-stars', exhaust: 'exhaust-stars', glow: 'glow-purple' },
  { body: 'body-buggy', wheels: 'wheel-offroad', spoiler: 'spoiler-none', paint: 'paint-sand', decal: 'decal-tiger', exhaust: 'exhaust-blue', glow: 'glow-orange' },
  { body: 'body-cyber', wheels: 'wheel-neon', spoiler: 'spoiler-gt', paint: 'paint-midnight', decal: 'decal-bolt', exhaust: 'exhaust-plasma', glow: 'glow-cyan' },
];
for (const b of builds) {
  T.showModes && T.showModes(); step(2);
  const k = PK.setKart(b);
  PK.startRace('normal', 'neon'); T.autopilot(true);
  let f = 0; while (T.race().state !== 'racing' && f < 600) { step(1); f++; }
  const n0 = T.log.length;
  for (const id of T.items) { T.give(id); step(2); T.use(); step(40); }
  T.bringRacers && T.bringRacers(); step(30);
  while (T.race().state !== 'results' && f < 30 * 400) { step(1); f++; }
  console.log(k.body, 'items used', T.items.length, 'log +', T.log.length - n0, 'state', T.race().state, 'place', T.player.place, 'kst.top', T.player.kst.top, 'paint now', '#' + T.player.paint.color.getHexString(), 'base', '#' + T.player.baseCol.getHexString());
}
// free drive with a custom kart
document; T.setMode('drive'); step(60); console.log('free drive mode', PK.state.mode, 'garage allowed', T.canPickChar());
console.log('errors', errs.length, errs.slice(0, 3));
