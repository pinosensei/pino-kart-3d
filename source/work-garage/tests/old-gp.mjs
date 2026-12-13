// Full Grand Prix bench: both cups, all 4 races each, standings, save/resume, podium and cleanup.
import { clockStep, $el } from './env.mjs';
import { R } from './shim.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fail = m => { console.log('FAIL', m); process.exitCode = 1; };
const ok = (c, m) => c ? console.log('ok  ', m) : fail(m);
step(10);
T.setMode('race');
ok(T.race().state === 'modes', 'Race tab opens the mode menu (state ' + T.race().state + ')');
ok(T.stats().racers === 1, 'no AI racers loaded on the mode menu (lazy): ' + T.stats().racers);
const base = T.sceneStats();
for (const cup of T.CUPS) {
  T.showCups(); step(3);
  ok(T.race().state === 'cups', cup.id + ': cup menu');
  T.startCup(cup.id, 'normal'); T.autopilot(true);
  for (let round = 0; round < cup.tracks.length; round++) {
    await sleep(120); step(1);
    ok(T.race().state === 'flyover', `${cup.id} race ${round + 1}: flyover intro on ${T.TR.id} (want ${cup.tracks[round]})`);
    if (T.TR.id !== cup.tracks[round]) fail('wrong track');
    if (round > 0) { // grid order: leader at the back
      const rank = T.gpRanking(), byId = id => id === 0 ? T.player : T.racers.find(r => r.id === id);
      const progs = rank.map(id => byId(id).s.prog);
      ok(progs.every((p, k) => k === 0 || p > progs[k - 1] - 1e-6), `${cup.id} race ${round + 1}: grid is reverse standings (${progs.map(p => p.toFixed(1)).join(',')})`);
    }
    step(30 * 5); // flyover 4.6 s
    ok(T.race().state === 'countdown' || T.race().state === 'racing', `${cup.id} race ${round + 1}: flyover hands over to the countdown (${T.race().state})`);
    let f = 0; while (T.race().state !== 'gpres' && f < 30 * 300) { step(1); f++; }
    ok(T.race().state === 'gpres', `${cup.id} race ${round + 1}: results after ${(f / 30).toFixed(0)} s`);
    const g = T.RM.gp, pts = Object.values(g.stand).reduce((a, s) => a + s.pts, 0), want = T.CUP_POINTS.reduce((a, b) => a + b, 0) * (round + 1);
    ok(pts === want, `${cup.id} race ${round + 1}: points total ${pts} = ${want}; you ${ord(g.last.find(x => x.id === 0).place)}, ${g.stand[0].pts} pts`);
    ok(g.round === round + 1, 'round counter ' + g.round);
    const saved = T.PracticeStore.read('gp.v1', null);
    if (round + 1 < cup.tracks.length) ok(saved && saved.round === round + 1 && saved.cup === cup.id, `${cup.id}: progress saved after race ${round + 1}`);
    else ok(saved === null, `${cup.id}: saved progress cleared once the cup is complete`);
    if (round === 1) { // leave and resume
      T.showModes(); step(2); ok(T.race().state === 'modes', 'left the cup mid-way');
      T.showCups(); T.resumeCup(); await sleep(120); step(1);
      ok(T.RM.gp && T.RM.gp.round === 2 && T.race().state === 'flyover' && T.TR.id === cup.tracks[2], `${cup.id}: resumed at race 3 on ${T.TR.id}`);
      T.skipFly(); ok(T.race().state === 'countdown', 'skip intro goes to the countdown');
      let f2 = 0; while (T.race().state !== 'gpres' && f2 < 30 * 300) { step(1); f2++; }
      round++;
      const g2 = T.RM.gp; ok(Object.values(g2.stand).reduce((a, s) => a + s.pts, 0) === T.CUP_POINTS.reduce((a, b) => a + b, 0) * 3, `${cup.id}: points still add up after resume (race 3)`);
    }
    if (round + 1 < cup.tracks.length) T.gpNext();
  }
  const g = T.RM.gp, rank = T.gpRanking();
  console.log('     final standings', rank.map(id => (id === 0 ? 'You' : T.racers.find(r => r.id === id).name) + ' ' + g.stand[id].pts).join(', '));
  ok(rank.every((id, k) => k === 0 || T.cmpStanding(g.stand[rank[k - 1]], g.stand[id]) < 0), cup.id + ': standings sorted with tie-breaks');
  const tro = T.PracticeStore.read('trophies.v1', {});
  ok(g.medal ? tro[cup.id] && tro[cup.id].normal === g.medal : true, `${cup.id}: you placed ${g.final}${g.medal ? ', ' + g.medal + ' trophy saved' : ', no trophy'}`);
  const pre = T.sceneStats();
  T.gpNext(); // podium
  ok(T.race().state === 'podium' && T.podium(), cup.id + ': podium ceremony');
  const mid = T.sceneStats();
  step(30 * 3); ok(!$el('podiumPanel').hidden === false, 'podium panel waits for the reveal');
  step(30 * 4); ok(!$el('podiumPanel').hidden, 'podium panel after the reveal');
  ok(T.podium().shown.every(Boolean), 'top three revealed');
  ok(!T.trackRoot().visible, 'track hidden during the podium');
  T.showModes(); step(2);
  const post = T.sceneStats();
  ok(!T.podium() && T.trackRoot().visible, 'podium removed, track back');
  ok(post.geometries <= pre.geometries && post.materials <= pre.materials && post.textures <= pre.textures, `podium memory released (items left on the track are also cleared when the podium starts): before ${JSON.stringify(pre)} during ${JSON.stringify(mid)} after ${JSON.stringify(post)}`);
}
// tie-break unit checks
const a = T.newStanding(1), b = T.newStanding(2);
a.pts = b.pts = 40; a.wins = 1; b.wins = 2; ok(T.cmpStanding(a, b) > 0, 'tie on points: more wins ranks higher');
b.wins = 1; a.places[1] = 2; b.places[1] = 1; ok(T.cmpStanding(a, b) < 0, 'tie on wins: more 2nd places ranks higher');
b.places[1] = 2; a.places[2] = 1; ok(T.cmpStanding(a, b) < 0, 'tie on 2nds: more 3rd places ranks higher');
b.places[2] = 1; a.time = 400; b.time = 399; ok(T.cmpStanding(a, b) > 0, 'full tie: less total time ranks higher');
console.log('wallet', JSON.stringify(T.wallet()), 'trophies', JSON.stringify(T.PracticeStore.read('trophies.v1', {})));
const allKeys = Object.keys(localStorage.__data || {}).length ? Object.keys(localStorage.__data) : Array.from({length: localStorage.length}, (_, i) => localStorage.key(i));
ok(localStorage.getItem('pinoKart.practice.coins.v1') !== null && allKeys.every(k => k.startsWith('pinoKart.practice.') || k === 'pinoKart.bestLaps.v1' || k === 'pinoKart.track'), 'practice data only under pinoKart.practice.* (keys: ' + allKeys.join(', ') + ')');
const end = T.sceneStats(); console.log('scene at start', JSON.stringify(base), 'at end', JSON.stringify(end));
function ord(n) { return n + (['th', 'st', 'nd', 'rd'][n] || 'th'); }
