// Time Trial bench: every track, a first run that saves a record and ghost, then a run against that ghost.
import { clockStep, $el } from './env.mjs';
import { R } from './shim.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fail = m => { console.log('FAIL', m); process.exitCode = 1; };
const ok = (c, m) => c ? console.log('ok  ', m) : fail(m);
step(10);
const PK = globalThis.PinoKart;
const base = T.sceneStats();
for (const def of T.TRACKS) {
  const trail = new Map();
  for (let run = 1; run <= 2; run++) {
    PK.startTimeTrial(def.id); T.autopilot(true);
    ok(T.race().state === 'intro' && T.RM.kind === 'tt' && T.TR.id === def.id, `${def.id} run ${run}: time trial starts`);
    ok(T.stats().racers === 1, `${def.id} run ${run}: no AI racers (${T.stats().racers})`);
    ok(T.player.item === 'nitro' && T.player.uses === 3, `${def.id} run ${run}: 3 Nitro Bottles (${T.player.item} x${T.player.uses})`);
    const g = T.ghost();
    if (run === 1) ok(!g, `${def.id} run 1: no ghost yet`);
    else ok(g && g.obj.visible && !T.racers.includes(g.obj), `${def.id} run 2: ghost loaded (${g && g.data.n} samples), not a racer`);
    let f = 0, used = 0, deltas = 0, ghostMoved = 0, maxGap = 0, lastG = null, wasHidden = true, boxesBefore = T.boxes.filter(b => b.state === 'up').length;
    while (T.race().state !== 'ttres' && f < 30 * 300) {
      step(1); f++;
      if (T.race().state === 'racing' && T.player.uses && f % 400 === 0) { T.use(); used++; }
      const dh = $el('ttDelta').hidden; if (!dh && (wasHidden || $el('ttDelta').textContent !== lastG)) { deltas++; lastG = $el('ttDelta').textContent; } wasHidden = dh;
      const rt = T.race().time;
      if (run === 1 && T.race().state === 'racing' && !T.player.done) trail.set(trail.size, [rt, T.player.obj.position.clone()]);
      const gg = T.ghost();
      if (run === 2 && gg && T.race().state === 'racing' && f % 30 === 0) {
        // compare with run 1 at exactly the same race time (run 1 is recorded every frame, so interpolate)
        const arr = trail.__arr || (trail.__arr = [...trail.values()]);
        let lo = 0, hi = arr.length - 1;
        if (rt > arr[0][0] && rt < arr[hi][0] - 1) {
          while (hi - lo > 1) { const m = (lo + hi) >> 1; if (arr[m][0] <= rt) lo = m; else hi = m; }
          const [t0, p0] = arr[lo], [t1, p1] = arr[hi];
          const at = p0.clone().lerp(p1, (rt - t0) / Math.max(1e-6, t1 - t0));
          maxGap = Math.max(maxGap, gg.obj.position.distanceTo(at)); ghostMoved++;
        }
      }
    }
    ok(T.race().state === 'ttres', `${def.id} run ${run}: finished in ${T.player.finish.toFixed(2)} s after ${(f / 30).toFixed(0)} s, used ${used} nitro`);
    ok(T.boxes.filter(b => b.state === 'up').length === boxesBefore, `${def.id} run ${run}: no item boxes collected`);
    const res = T.RM.tt.result, rec = T.ttRecord(def.id);
    if (run === 1) {
      ok(res.newRec && rec && rec.ghost && rec.splits.length === 24 && rec.laps.length === 3, `${def.id} run 1: record ${rec && rec.total}s saved, ghost ${rec && rec.ghost ? Math.round(rec.ghost.d.length / 1024) + ' KB' : 'missing'}, 24 splits`);
      const dg = T.decodeGhost(rec.ghost); ok(dg && Math.abs(dg.dur - rec.total) < .2, `${def.id}: ghost decodes, ${dg.dur.toFixed(2)} s long`);
    } else {
      ok(deltas >= 20, `${def.id} run 2: ${deltas} time-difference pills shown`);
      ok(ghostMoved > 60 && maxGap < .6, `${def.id} run 2: ghost replays run 1 exactly (${ghostMoved} checks, largest error ${maxGap.toFixed(2)} m)`);
      ok(rec.runs === 2, `${def.id} run 2: record kept (${res.newRec ? 'new record ' + res.total.toFixed(2) : 'not beaten, ' + res.total.toFixed(2) + ' vs ' + rec.total})`);
    }
  }
}
// ghost toggle, restart, records API, best laps kept apart
PK.startTimeTrial('circuit'); step(5);
const on = T.toggleGhost(); ok(on === false && !T.ghost().obj.visible || on === true, 'G toggles the ghost (now ' + on + ')');
T.toggleGhost(true); step(2); ok(T.ghost().obj.visible, 'ghost back on');
T.autopilot(true); step(30 * 10); T.ttRestart(); ok(T.race().state === 'countdown' && T.race().time === 0 && T.player.uses === 3, 'restart: countdown again with 3 Nitro Bottles');
const recs = PK.records; ok(Object.keys(recs).length === 7 && !('ghost' in recs.circuit), 'API records: 7 tracks, no ghost data exposed');
ok(Object.keys(T.bestLaps()).length === 0, 'time trial laps do not touch the quick-race best laps');
// storage full: the time is saved without the ghost
const realSet = localStorage.setItem; let calls = 0;
localStorage.setItem = (k, v) => { if (k.endsWith('tt.v1') && v.includes('"d":"') && calls++ < 5) throw new Error('QuotaExceeded'); return realSet(k, v); };
T.PracticeStore.write('tt.v1', {}); // forget records so the next run is a new record
PK.startTimeTrial('sakura'); T.autopilot(true); let f = 0; while (T.race().state !== 'ttres' && f < 30 * 300) { step(1); f++; }
localStorage.setItem = realSet;
const r2 = T.ttRecord('sakura'); ok(r2 && r2.total > 0 && !r2.ghost, 'storage full: record kept without the ghost');
// leaving race mode releases the ghost and puts boxes back
T.setMode('drive'); step(2);
ok(!T.ghost() && T.RM.kind === 'quick', 'drive mode: ghost released');
const end = T.sceneStats(); console.log('scene before', JSON.stringify(base), 'after', JSON.stringify(end));
