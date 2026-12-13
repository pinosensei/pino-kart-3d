
/* ---------- arena look-ups: an arena has no road, so these stand in for the track's ---------- */
const ARENA_BINS = 256, BATTLE_TIME = 180, BAL_N = 3, BATTLE_KEY = 'battle.v1';
let arenaTab = null;
function arenaIdx(x, z) { const b = Math.round(Math.atan2(z, x) / TAU * ARENA_BINS); return arenaTab[((b % ARENA_BINS) + ARENA_BINS) % ARENA_BINS]; }
// the soft wall round the arena and the round obstacles: slide along them, bounce off a hard head-on hit
function wallSlide(s, nx, nz, dt) { // (nx, nz) points back into the open floor
  const vx = Math.sin(s.mv) * s.speed, vz = Math.cos(s.mv) * s.speed, into = -(vx * nx + vz * nz) / Math.max(1, Math.abs(s.speed));
  if (into > .8 && Math.abs(s.speed) > 10) {
    s.speed *= -.3; if ((s.thudT || 0) < t) { s.thudT = t + .4; sfxAt('thud', s.pos, .8); }
    return;
  }
  s.speed *= 1 - Math.min(.9, 2.5 * dt);
  if (into > 0) { // turn to run along the wall
    const tx = -nz, tz = nx, sgn = Math.sign(Math.sin(s.heading) * tx + Math.cos(s.heading) * tz) || 1, th = Math.atan2(tx * sgn, tz * sgn) + (s.speed < 0 ? Math.PI : 0);
    s.heading += wrapA(th - s.heading) * Math.min(1, dt * 3); s.mv += wrapA(th - s.mv) * Math.min(1, dt * 3);
  }
}
function arenaKeep(s, dt) {
  const A = ARENA, lim = A.R - 1.3, d = Math.hypot(s.pos.x, s.pos.z);
  if (d > lim) { const nx = -s.pos.x / d, nz = -s.pos.z / d; s.pos.x = -nx * lim; s.pos.z = -nz * lim; wallSlide(s, nx, nz, dt); }
  for (const [ox, oz, or] of A.obs) {
    const dx = s.pos.x - ox, dz = s.pos.z - oz, dd = Math.hypot(dx, dz), m = or + 1.15;
    if (dd < m && dd > 1e-4) { const nx = dx / dd, nz = dz / dd; s.pos.x = ox + nx * m; s.pos.z = oz + nz * m; wallSlide(s, nx, nz, dt); }
  }
  s.idx = arenaIdx(s.pos.x, s.pos.z); s.prog = 0;
}
function arenaBounce(o) { // balls, fireballs and bombs bounce off the wall and the obstacles
  const A = ARENA, lim = A.R - .9, d = Math.hypot(o.p.x, o.p.z); let hit = false;
  const reflect = (nx, nz) => { const vn = o.v.x * nx + o.v.z * nz; if (vn < 0) { o.v.x -= 2 * vn * nx; o.v.z -= 2 * vn * nz; } hit = true; };
  if (d > lim) { const nx = -o.p.x / d, nz = -o.p.z / d; o.p.x = -nx * lim; o.p.z = -nz * lim; reflect(nx, nz); }
  for (const [ox, oz, or] of A.obs) {
    const dx = o.p.x - ox, dz = o.p.z - oz, dd = Math.hypot(dx, dz), m = or + .7;
    if (dd < m && dd > 1e-4) { const nx = dx / dd, nz = dz / dd; o.p.x = ox + nx * m; o.p.z = oz + nz * m; reflect(nx, nz); }
  }
  o.idx = arenaIdx(o.p.x, o.p.z);
  return hit;
}
function arenaSpot(x, z, clear = 3) { // nudge a point out of the obstacles and away from the wall
  const A = ARENA, d = Math.hypot(x, z), lim = A.R - 4;
  if (d > lim) { x *= lim / d; z *= lim / d; }
  for (const [ox, oz, or] of A.obs) { const dx = x - ox, dz = z - oz, dd = Math.hypot(dx, dz) || 1e-3, m = or + clear; if (dd < m) { x = ox + dx / dd * m; z = oz + dz / dd * m; } }
  return [x, z];
}
function arenaRespawn() { // the Reset button in an arena: stop, clear of the obstacles, facing the middle
  const [x, z] = arenaSpot(K.pos.x, K.pos.z, 3.5);
  K.pos.set(x, 0, z); K.heading = K.mv = Math.atan2(-x, -z); K.speed = 0; K.steer = 0; K.slip = 0; resetFx();
  kart.position.copy(K.pos); kart.rotation.y = K.heading;
}
function placeArenaBoxes(A) { // two rings of item boxes
  boxes.forEach((b, k) => {
    const outer = k < 8, a = (k % 8) / 8 * TAU + (outer ? 0 : TAU / 16), rad = A.R * (outer ? .62 : .32);
    const [x, z] = arenaSpot(Math.cos(a) * rad, Math.sin(a) * rad, 2.5);
    b.p.set(x, 0, z); b.i = arenaIdx(x, z); b.state = 'up'; b.t = 0; b.spawn = 1;
  });
}

/* ---------- building and leaving an arena ---------- */
const BT = { sel: null, rivals: 5, prevTrack: null, field: [], rank: [], spect: null, spectT: 0, endT: 0, beepN: 0, winner: null, cut: false, hud: '', bal: -1, due: [], cards: [], result: null };
function fieldReset() { // you alone again (racers[0] is always you)
  racers.length = 0; racers.push(player); balloonsOff(); clearAI();
  kart.visible = true; player.done = false; BT.field = []; BT.rank = []; BT.due = [];
}
function buildArena(A) {
  if (!ARENA && TR && !TR.arena) BT.prevTrack = TR.id;
  for (const o of live) release(o); live.length = 0; clearFx();
  if (player.rolling) { clearTimeout(rollTimer); player.rolling = false; }
  fieldReset();
  ARENA = null; buildTrack(A);
  arenaTab = new Int16Array(ARENA_BINS); const r0 = A.R * .55;
  for (let b = 0; b < ARENA_BINS; b++) { const a = b / ARENA_BINS * TAU; arenaTab[b] = nearestIdx(Math.cos(a) * r0, Math.sin(a) * r0); }
  ARENA = A; BT.sel = A.id;
  pads.length = 0; trackCoins.length = 0; coinMesh.count = 0; PLAN = null; miniBase = null;
  placeArenaBoxes(A);
}
function arenaOff() { // forget the arena (its meshes go when the next track is built, like any track)
  if (!ARENA) return;
  ARENA = null; arenaTab = null; fieldReset();
  if (RM.kind === 'battle') RM.kind = 'quick';
}
function leaveArena() {
  if (!ARENA) return;
  arenaOff(); if (disposed) return;
  restoreTrack(BT.prevTrack || savedTrack());
}
function restoreTrack(id) { // the race track you had before Battle Mode (loadTrack without starting a grid)
  const def = TRACKS.find(d => d.id === id) || TRACKS[0];
  for (const o of live) release(o); live.length = 0; clearFx();
  buildTrack(def); PLAN = null; miniBase = null; CP_LEN = LEN / CP;
  placeBoxes(); placeCoins(); coinMesh.count = trackCoins.length;
  K.idx = N - 10; K.prog = D[N - 10] - LEN; placeAt(N - 12);
  K.lap = 1; K.best = 0; K.lapStart = t; K.lapHW = Math.floor(K.prog / LEN); K.lapProg0 = K.prog;
}
function parkInArena() { // the battle menu shows your kart in the arena
  for (const o of live) release(o); live.length = 0; clearFx();
  if (player.rolling) { clearTimeout(rollTimer); player.rolling = false; }
  fieldReset();
  const z = ARENA.spawnR; battleReset(player, 0, z, Math.atan2(0, -z)); resetFx(); refreshSlot();
  for (const b of boxes) { b.state = 'up'; b.spawn = 1; }
  Object.assign(race, { time: 0, cd: 3, lastN: 0, introT: 0, finishT: 0, pressAt: null, lapTxt: '', firstDone: false, musicT: 0 });
}

/* ---------- balloons: three per kart, in its own colour ---------- */
const bWorld = new THREE.Group(); itemWorld.add(bWorld);
const BAL = { geo: null, str: null, strMat: null, list: [] };
function balloonGeos() {
  if (BAL.geo) return;
  const ball = new THREE.SphereGeometry(.42, 16, 12).scale(1, 1.18, 1), knot = new THREE.ConeGeometry(.09, .16, 8).rotateX(Math.PI).translate(0, -.55, 0);
  BAL.geo = mergeGeometries([ball, knot]); ball.dispose(); knot.dispose(); // balloon and knot are one mesh
  BAL.str = new THREE.CylinderGeometry(.014, .014, 1.15, 4).translate(0, -1.17, 0);
  BAL.strMat = lam('#f4f4f4');
}
const BAL_POS = [[-.5, 2.35, -1.05, .2], [0, 2.6, -1.25, 0], [.5, 2.35, -1.05, -.2]];
function addBalloons(r, col) {
  balloonGeos();
  const g = new THREE.Group(), mat = std(col, { roughness: .22, metalness: 0, emissive: col, emissiveIntensity: .14 }), balls = [];
  for (const [x, y, z, tz] of BAL_POS) {
    const b = new THREE.Group(); b.position.set(x, y, z); b.rotation.z = tz; b.userData.y = y;
    const m = new THREE.Mesh(BAL.geo, mat); m.castShadow = true; b.add(m, new THREE.Mesh(BAL.str, BAL.strMat));
    g.add(b); balls.push(b);
  }
  bWorld.add(g); r.balG = g; r.balMat = mat; r.balls = balls; BAL.list.push(r);
  syncBalloons(r, 0);
}
function balloonsOff() {
  for (const r of BAL.list) { bWorld.remove(r.balG); r.balMat.dispose(); r.balG = null; r.balls = null; r.balMat = null; }
  BAL.list.length = 0;
  if (BAL.geo) { BAL.geo.dispose(); BAL.str.dispose(); BAL.strMat.dispose(); BAL.geo = null; }
}
function syncBalloons(r, dt) {
  const g = r.balG; if (!g) return;
  g.visible = r.obj.visible && !r.bt.out;
  if (!g.visible) return;
  g.position.copy(r.obj.position); g.rotation.y = r.obj.rotation.y; g.scale.copy(r.obj.scale);
  const sp = Math.min(1, Math.abs(r.s.speed) / MAXS);
  r.balls.forEach((b, k) => {
    b.position.y = b.userData.y + .1 * Math.sin(t * 2.6 + k * 1.7 + r.id);
    b.rotation.x += ((-.35 * sp + .06 * Math.sin(t * 2 + k)) - b.rotation.x) * Math.min(1, dt * 4);
  });
}
function popBalloon(r, k) {
  const b = r.balls && r.balls[k]; if (!b || !b.visible) return;
  b.getWorldPosition(iv1); b.visible = false;
  const col = '#' + r.balMat.color.getHexString(THREE.SRGBColorSpace);
  burstChunks(iv1, 14, [col, '#ffffff', col], 6); flashAt(iv1, col, 4, .25); ringAt(iv3.copy(r.s.pos).setY(.2), col, 3.5, .35);
  sfxAt('pop', iv1, r.isPlayer ? 1.2 : 1);
}
const racerColor = r => r.isPlayer ? '#' + paint.color.getHexString(THREE.SRGBColorSpace) : r.col;

/* ---------- a battle: setup, hits, knock-outs and ranking ---------- */
function battleReset(r, x, z, h) {
  const s = r.s, pos = s.pos; Object.assign(s, newKart(), { pos }); pos.set(x, 0, z);
  s.heading = s.mv = h; s.idx = arenaIdx(x, z); s.prog = 0;
  clearRacerFx(r); r.item = null; r.uses = 0; r.pending = null; r.rolling = false; r.coins = 0;
  Object.assign(r, { cp: -1, done: false, finish: 0, lapTimes: [], lapT0: 0, newBest: false, place: 1 });
  r.bt = { bal: BAL_N, hits: 0, out: false, outAt: 0, place: 1 };
  r.ai = newBrain(r); r.bb = newBattleBrain(r); r.obj.visible = true; poseKart(r);
  if (!r.isPlayer) refreshBadge(r);
}
function beginBattle() {
  if (!ARENA) { showBattleMenu(); return; }
  for (const o of live) release(o); live.length = 0; clearFx();
  endPodium(); stopConfetti(); closePanel();
  if (player.rolling) { clearTimeout(rollTimer); player.rolling = false; }
  fieldReset();
  // only the chosen number of rivals is built (3, 5 or 7)
  const pick = AI_CHARS.map((ch, k) => k).sort(() => Math.random() - .5).slice(0, BT.rivals).sort((a, b) => a - b);
  for (const k of pick) { const r = buildAIKart(AI_CHARS[k], k + 1); aiRacers.push(r); aiWorld.add(r.obj); }
  racers.push(...aiRacers); BT.field = racers.slice();
  const n = racers.length, A = ARENA;
  racers.forEach((r, k) => {
    const a = Math.PI / 2 + k * TAU / n, [x, z] = arenaSpot(Math.cos(a) * A.spawnR, Math.sin(a) * A.spawnR, 3);
    battleReset(r, x, z, Math.atan2(-x, -z)); addBalloons(r, racerColor(r));
  });
  resetFx(); refreshSlot(); $('coins').textContent = 0;
  paintFx.innerHTML = ''; paintFx.style.opacity = 0; lastPaint = 0; lastPlace = 0;
  for (const b of boxes) { b.state = 'up'; b.spawn = 1; }
  Object.assign(race, { time: 0, cd: 3, lastN: 0, introT: 0, finishT: 0, pressAt: null, lapTxt: '', firstDone: false, musicT: 0 });
  Object.assign(BT, { spect: null, spectT: 0, endT: 0, beepN: 0, winner: null, cut: false, hud: '', bal: -1, due: [], result: null });
  battleRank();
  race.state = 'intro'; charsIntro(); raceUI('intro'); $('count').classList.remove('go'); $('bBox').classList.remove('final');
  battleHud(true); canvas.focus({ preventScroll: true });
  logEvent({ type: 'battle', arena: A.id, diff: race.diff, rivals: BT.rivals });
}
function battleHit(r, kind, from, label) { // called from hitRacer: a spin-out or a blast pops one balloon
  if (race.state !== 'racing' || !r.bt || r.bt.out || (kind !== 'spin' && kind !== 'boom')) return;
  r.bt.bal = Math.max(0, r.bt.bal - 1); popBalloon(r, r.bt.bal);
  if (from && from !== r && from.bt && !from.bt.out) from.bt.hits++;
  logEvent({ type: 'balloon', who: r.name, by: from ? from.name : null, item: label || null, left: r.bt.bal });
  if (r.bt.bal <= 0) knockOut(r, from);
  else if (r.isPlayer) pop(r.bt.bal === 1 ? 'Last balloon!' : r.bt.bal + ' balloons left', '#ff4fa3');
  else if (from && from.isPlayer) pop('Pop!', '#ff4fa3');
  battleRank(); battleHud(true);
}
function knockOut(r, from) {
  const b = r.bt; b.out = true; b.outAt = race.time; r.done = true;
  r.item = null; r.uses = 0; r.pending = null;
  if (r.isPlayer) { if (player.rolling) { clearTimeout(rollTimer); player.rolling = false; } refreshSlot(); } else refreshBadge(r);
  iv1.copy(r.s.pos).setY(1.2);
  burstChunks(iv1, 22, [racerColor(r), '#ffffff', '#ffd23f'], 9); burstSparks(iv1, 18, '#ffffff', 8); ringAt(iv3.copy(r.s.pos).setY(.2), '#ffffff', 7, .5); flashAt(iv1, '#fff3c4', 7, .35);
  sfxAt('out', r.s.pos, r.isPlayer ? 1.2 : 1);
  r.obj.visible = false; if (r.balG) r.balG.visible = false;
  for (const o of live) if (!o.dead && o.target === r) popProj(o, '#ffffff');
  BT.due.push(r);
  const by = from && from !== r ? from : null;
  if (r.isPlayer) {
    pop('Out!', '#ff5a36'); toast((by ? by.name + ' popped your last balloon.' : 'Your last balloon popped.') + ' You can watch the rest for a moment.');
    BT.spect = by && !by.bt.out ? by : null; BT.spectT = 3.5; camOverride = true; $('ihud').hidden = true;
  } else toast(by && by.isPlayer ? 'You knocked out ' + r.name + '!' : r.name + ' is out!');
  logEvent({ type: 'out', who: r.name, by: by ? by.name : null });
}
function flushOuts() { // out karts leave the floor once the frame's hits are done (so no loop over racers is cut short)
  for (const r of BT.due) { r.s.pos.set(0, -50, 1e4); r.s.speed = 0; r.obj.position.copy(r.s.pos); }
  BT.due.length = 0;
}
function battleRank() {
  const f = BT.field;
  for (const r of racers) r.place = 1; // the place pill stays hidden in a battle; the battle keeps its own order
  if (!f.length) return;
  const alive = f.filter(r => !r.bt.out).sort((a, b) => b.bt.bal - a.bt.bal || b.bt.hits - a.bt.hits);
  const out = f.filter(r => r.bt.out).sort((a, b) => b.bt.outAt - a.bt.outAt);
  let prev = null;
  alive.forEach((r, k) => { r.bt.place = prev && prev.bt.bal === r.bt.bal && prev.bt.hits === r.bt.hits ? prev.bt.place : k + 1; prev = r; });
  prev = null;
  out.forEach((r, k) => { r.bt.place = prev && Math.abs(prev.bt.outAt - r.bt.outAt) < 1e-3 ? prev.bt.place : alive.length + k + 1; prev = r; });
  BT.rank = alive.concat(out);
}
const battleAlive = () => BT.field.filter(r => !r.bt.out);
function battleOdds(r) { // arena items: attacks and defence; no Thunder, Rocket Mode or coins
  const n = BT.field.length, rank = r.bt ? r.bt.place : 1, f = n > 1 ? Math.min(1, (rank - 1) / (n - 1)) : .5;
  const W = { nitro: [10, 6], ball: [16, 12], rocket: [10, 12], missile: [2, 6], oil: [12, 8], rainbow: [2, 6], thunder: [0, 0], bomb: [8, 10], rocketmode: [0, 0], paint: [4, 3], ghost: [4, 6], fire: [8, 10], shock: [8, 10], coin: [0, 0] };
  return ITEM_LIST.map(it => { const w = W[it.id] || [0, 0]; return w[0] * (1 - f) + w[1] * f; });
}
function battleTarget(r, id) { // rockets chase the nearest kart in front (or the nearest), missiles the one with most balloons
  const s = r.s, foes = battleAlive().filter(x => x !== r);
  if (!foes.length) return null;
  if (id === 'missile') { // the kart with most balloons; its blast is wide, so not one right beside you if another will do
    const far = foes.filter(x => x.s.pos.distanceTo(s.pos) > 14), list = far.length ? far : foes;
    return list.slice().sort((a, b) => b.bt.bal - a.bt.bal || b.s.pos.distanceToSquared(s.pos) - a.s.pos.distanceToSquared(s.pos))[0];
  }
  const fx = Math.sin(s.heading), fz = Math.cos(s.heading);
  let best = null, bd = Infinity, any = null, ad = Infinity;
  for (const x of foes) {
    const dx = x.s.pos.x - s.pos.x, dz = x.s.pos.z - s.pos.z, d = Math.hypot(dx, dz);
    if (d < ad) { ad = d; any = x; }
    if ((dx * fx + dz * fz) / Math.max(d, 1e-3) > .3 && d < bd) { bd = d; best = x; }
  }
  return best || any;
}
function battleAhead(r, range) { // Paint Splash in an arena: the karts in front of you, close by
  const s = r.s, fx = Math.sin(s.heading), fz = Math.cos(s.heading);
  return battleAlive().filter(x => { if (x === r) return false; const dx = x.s.pos.x - s.pos.x, dz = x.s.pos.z - s.pos.z, d = Math.hypot(dx, dz); return d < range && (dx * fx + dz * fz) / Math.max(d, 1e-3) > .2; });
}

/* ---------- the battle AI ---------- */
const ATTACK_ITEMS = new Set(['ball', 'fire', 'rocket', 'missile', 'bomb', 'paint', 'rainbow', 'nitro']);
const AI_PLAYER_BIAS = { easy: .7, normal: 1, hard: 1.1 }; // how keen rivals are to chase you rather than each other
function newBattleBrain() { return { gx: 0, gz: 0, goalT: 0, foe: null, foeUntil: 0, stuck: 0, rev: 0, wob: 0, wobT: 0, dHold: 0 }; }
function battleGoal(r) {
  const s = r.s, b = r.bb, ch = r.ai.ch;
  b.goalT = rr(.3, .55);
  const foes = battleAlive().filter(x => x !== r);
  if (!r.item && !r.rolling && !r.pending) { // fetch an item box
    let best = null, bd = Infinity;
    for (const bx of boxes) {
      if (bx.state !== 'up' || bx.spawn < .5) continue;
      const dx = bx.p.x - s.pos.x, dz = bx.p.z - s.pos.z, c = Math.hypot(dx, dz) + 10 * Math.abs(wrapA(Math.atan2(dx, dz) - s.heading));
      if (c < bd) { bd = c; best = bx; }
    }
    if (best) { b.gx = best.p.x; b.gz = best.p.z; b.foe = null; return; }
  }
  if (foes.length && ((r.item && ATTACK_ITEMS.has(r.item)) || Math.random() < ch.aggro * .5)) { // hunt someone for a few seconds
    if (!b.foe || b.foe.bt.out || t > b.foeUntil) {
      const bias = AI_PLAYER_BIAS[race.diff] || 1;
      let best = null, bd = Infinity;
      for (const x of foes) { const c = x.s.pos.distanceTo(s.pos) / (x.isPlayer ? bias : 1) * rr(.8, 1.2); if (c < bd) { bd = c; best = x; } }
      b.foe = best; b.foeUntil = t + rr(3, 6);
    }
    return;
  }
  b.foe = null; // roam
  if (Math.hypot(b.gx - s.pos.x, b.gz - s.pos.z) < 8 || Math.random() < .15) {
    const a = rr(0, TAU), d = Math.sqrt(Math.random()) * ARENA.R * .7; [b.gx, b.gz] = arenaSpot(Math.cos(a) * d, Math.sin(a) * d, 3);
  }
}
function battleDrive(r, dt, c) {
  const s = r.s, b = r.bb, a = r.ai, ch = a.ch, df = DIFF[race.diff];
  c.gas = c.brake = c.drift = false; c.steer = 0;
  if (race.state !== 'racing' || r.bt.out || race.time < a.start) return c;
  if ((b.goalT -= dt) <= 0) battleGoal(r);
  let tx = b.gx, tz = b.gz;
  if (b.foe && !b.foe.bt.out) { // aim a little ahead of a moving target
    const f = b.foe.s, lead = THREE.MathUtils.clamp(f.pos.distanceTo(s.pos) / 45, 0, .6);
    tx = f.pos.x + Math.sin(f.mv) * f.speed * lead; tz = f.pos.z + Math.cos(f.mv) * f.speed * lead;
  }
  [tx, tz] = arenaSpot(tx, tz, 1.5);
  // go round an obstacle that is in the way
  let dx = tx - s.pos.x, dz = tz - s.pos.z; const dist = Math.hypot(dx, dz) || 1e-3, ux = dx / dist, uz = dz / dist;
  let blk = null, bt = Infinity;
  for (const o of ARENA.obs) {
    const ox = o[0] - s.pos.x, oz = o[1] - s.pos.z, along = ox * ux + oz * uz, perp = ox * uz - oz * ux;
    if (along > 0 && along < dist && Math.abs(perp) < o[2] + 2.6 && along < bt) { bt = along; blk = [o, perp]; }
  }
  if (blk) { const [o, perp] = blk, side = perp > 0 ? -1 : 1, m = o[2] + 3.4; tx = o[0] + uz * side * m; tz = o[1] - ux * side * m; dx = tx - s.pos.x; dz = tz - s.pos.z; }
  const ang = wrapA(Math.atan2(dx, dz) - s.heading);
  if ((b.wobT -= dt) <= 0) { b.wobT = rr(1, 3); b.wob = rr(-.25, .25) * ch.wander * df.wobble; }
  c.steer = THREE.MathUtils.clamp(ang * 2.4 + b.wob * .4, -1, 1);
  const cap = MAXS * df.cap * (ch.pace || 1) * (Math.abs(ang) > 1.2 ? .55 : 1);
  c.gas = s.speed < cap;
  if (Math.abs(ang) > 2.1 && s.speed > 16) { c.gas = false; c.brake = true; }
  if (b.dHold > 0) { b.dHold -= dt; c.drift = Math.abs(ang) > .25; }
  else if (df.drift > 0 && Math.abs(ang) > .45 && Math.abs(ang) < 1.7 && s.speed > 15 && Math.random() < df.drift * (ch.drift || .5) * dt * 3) b.dHold = rr(.4, 1.1);
  // stuck against something: back up and turn
  if (c.gas && Math.abs(s.speed) < 2) b.stuck += dt; else b.stuck = Math.max(0, b.stuck - dt);
  if (b.stuck > 1.1) { b.rev = .9; b.stuck = 0; }
  if (b.rev > 0) { b.rev -= dt; c.gas = false; c.brake = true; c.drift = false; c.steer = -Math.sign(ang || 1); }
  if (r.fx.paint > 0) c.steer = THREE.MathUtils.clamp(c.steer + Math.sin(t * 5 + r.id) * .6, -1, 1); // can't see well
  return c;
}
function battleItemThink(r, dt) {
  const a = r.ai;
  if (!r.item || r.rolling || r.pending || r.fx.spin > 0 || r.done || !canUseItems(r)) return;
  a.itemT += dt; if (a.itemT < a.react) return;
  if (a.dumb) { if (a.itemT > a.react + a.dumbT) useHeld(r); return; }
  const s = r.s, foes = battleAlive().filter(x => x !== r), dOf = x => x.s.pos.distanceTo(s.pos);
  let near = null, nd = Infinity; for (const x of foes) { const d = dOf(x); if (d < nd) { nd = d; near = x; } }
  const behind = x => Math.abs(wrapA(Math.atan2(x.s.pos.x - s.pos.x, x.s.pos.z - s.pos.z) - s.heading)) > 2.3;
  let go = false;
  switch (r.item) {
    case 'ball': go = foes.some(x => { const d = dOf(x); return d > 4 && d < 34 && aimed(r, x, .2); }); break;
    case 'fire': go = foes.some(x => { const d = dOf(x); return d > 3 && d < 26 && aimed(r, x, .3); }); break;
    case 'rocket': go = nd < 60; break;
    case 'missile': go = true; break;
    case 'bomb': go = foes.some(x => { const d = dOf(x); return d > 7 && d < 24 && aimed(r, x, .35); }) || a.itemT > 14; break;
    case 'oil': go = foes.some(x => dOf(x) < 15 && behind(x)) || a.itemT > 12; break;
    case 'paint': go = battleAhead(r, 45).length > 0; break;
    case 'rainbow': go = nd < 22; break;
    case 'nitro': go = (r.bb.foe && aimed(r, r.bb.foe, .25) && s.speed > 12) || a.itemT > 8; break;
    case 'ghost': go = threatened(r) || foes.some(x => x.item && !x.rolling) || a.itemT > 12; break;
    case 'shock': go = threatened(r) || a.itemT > 20; break;
    default: go = true;
  }
  if (go || a.itemT > 22) useHeld(r);
}

/* ---------- one battle frame ---------- */
function battleUpdate(dt, st) {
  if (!ARENA) return false;
  if (st === 'bmenu' || st === 'bres') {
    race.camA += dt * .1; const R = ARENA.R * .95;
    camGoal.set(Math.cos(race.camA) * R, 18, Math.sin(race.camA) * R); camera.position.lerp(camGoal, 1 - Math.exp(-dt * 2));
    lookAt.lerp(iv1.set(0, 1, 0), 1 - Math.exp(-dt * 4)); camera.lookAt(lookAt);
    if (Math.abs(camera.fov - 50) > .05) { camera.fov += (50 - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
    for (const r of BT.field) syncBalloons(r, dt);
    updateBurst(dt); engines(); updateConfetti(dt);
    return true;
  }
  if (st === 'intro') {
    race.introT += dt; const f = Math.min(1, race.introT / 1.8), e = f * f * (3 - 2 * f);
    fwd.set(Math.sin(K.heading), 0, Math.cos(K.heading));
    iv2.set(K.pos.x * 1.25, 24, K.pos.z * 1.25); iv3.copy(K.pos).addScaledVector(fwd, -6.4).setY(2.6);
    camera.position.lerpVectors(iv2, iv3, e);
    lookAt.lerpVectors(iv1.set(0, 1, 0), iv4.copy(K.pos).addScaledVector(fwd, 3.5).setY(1), e); camera.lookAt(lookAt);
    const fov = 50 + 5 * e; if (Math.abs(camera.fov - fov) > .05) { camera.fov = fov; camera.updateProjectionMatrix(); }
    if (race.introT >= 1.8) { race.state = 'countdown'; race.cd = 3; race.lastN = 0; raceUI('countdown'); }
    for (const r of aiRacers) poseAI(r, dt); afterPlayerStep(dt);
    for (const r of BT.field) syncBalloons(r, dt);
    battleHud(); drawMini(); updateBurst(dt); engines();
    return true;
  }
  if (st === 'countdown') {
    race.cd -= dt; const n = Math.ceil(race.cd);
    if (n !== race.lastN && n > 0) { race.lastN = n; showCount(String(n), ['#22b35e', '#ffc531', '#ff5a36'][n - 1]); SFX.play('beep'); }
    afterPlayerStep(dt); for (const r of aiRacers) poseAI(r, dt);
    for (const r of BT.field) syncBalloons(r, dt);
    battleHud(); updateBurst(dt); engines();
    if (race.cd <= 0) { startGo(); for (const r of aiRacers) r.ai.start *= 1.15; }
    return true;
  }
  if (st !== 'racing' && st !== 'finish') return false;
  race.time += dt;
  if (!player.bt.out) {
    if (race.autoplay || st === 'finish') battleDrive(player, dt, pIn); else playerInput(pIn);
    stepKart(player, pIn, dt);
    if (race.autoplay) battleItemThink(player, dt);
  }
  for (const r of aiRacers) if (!r.bt.out) { battleDrive(r, dt, r.ai.c); stepKart(r, r.ai.c, dt); battleItemThink(r, dt); }
  updateItems(dt);
  flushOuts();
  // cameras: chase while you are in, watch someone else when you are out, circle the winner at the end
  afterPlayerStep(dt);
  if (race.state === 'finish') watchCam(dt, BT.winner || player, 8.5, 3.2, .35);
  else if (player.bt.out) { if (!BT.spect || BT.spect.bt.out) BT.spect = BT.rank.find(x => !x.bt.out) || null; if (BT.spect) watchCam(dt, BT.spect, 9, 4.2, 0); }
  for (const r of aiRacers) if (!r.bt.out) poseAI(r, dt);
  for (const r of BT.field) syncBalloons(r, dt);
  battleHud(); if ((miniTick ^= 1)) drawMini();
  engines(); updateConfetti(dt);
  if (race.musicT > 0 && (race.musicT -= dt) <= 0) SFX.play(player.bt.place === 1 ? 'win' : 'cheer');
  if (race.state === 'racing') {
    const left = battleAlive().length;
    if (left <= 1) endBattle('last');
    else if (player.bt.out && (BT.spectT -= dt) <= 0) endBattle('out');
    else if (race.time >= BATTLE_TIME) endBattle('time');
  } else if ((race.finishT += dt) > 4.5) showBattleResults();
  return true;
}
function watchCam(dt, r, dist, h, spin) {
  const s = r.s;
  if (spin) { race.camA += dt * spin; camGoal.set(s.pos.x + Math.cos(race.camA) * dist, h, s.pos.z + Math.sin(race.camA) * dist); }
  else { fwd.set(Math.sin(s.heading), 0, Math.cos(s.heading)); camGoal.copy(s.pos).addScaledVector(fwd, -dist).setY(h); }
  camera.position.lerp(camGoal, 1 - Math.exp(-dt * 3)); lookAt.lerp(iv1.copy(s.pos).setY(1), 1 - Math.exp(-dt * 6)); camera.lookAt(lookAt);
  if (Math.abs(camera.fov - 52) > .05) { camera.fov += (52 - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
}
function endBattle(why) {
  battleRank();
  BT.cut = why === 'out'; race.state = 'finish'; race.finishT = 0; race.camA = K.heading + Math.PI * .75;
  for (const r of BT.field) { r.done = true; r.place = r.bt.place; }
  const firsts = BT.rank.filter(r => r.bt.place === 1);
  BT.winner = firsts.length === 1 && !firsts[0].bt.out ? firsts[0] : (!player.bt.out ? player : firsts[0]);
  raceUI('finish'); camOverride = true;
  for (const r of BT.field) if (!r.bt.out) charsOnFinish(r);
  const me = player.bt.place, draw = me === 1 && firsts.length > 1;
  if (player.bt.out) pop('Battle over', '#2f7bff');
  else if (draw) pop("It's a draw!", '#ffc531');
  else if (me === 1) pop('You win!', '#ffc531');
  else pop(why === 'time' ? 'Time up! ' + ord(me) : ord(me) + ' place', '#2f7bff');
  if (why === 'time') toast('Time is up. The kart with the most balloons wins.');
  SFX.play('finish'); race.musicT = 1; if (!player.bt.out) startConfetti(me === 1 ? 1 : .45);
  if (player.rolling) { clearTimeout(rollTimer); player.rolling = false; }
  logEvent({ type: 'battleEnd', why, place: me });
}

/* ---------- HUD, minimap and results ---------- */
const clockStr = s => { const c = Math.max(0, Math.ceil(s)); return Math.floor(c / 60) + ':' + String(c % 60).padStart(2, '0'); };
function battleHud(force) {
  const left = BATTLE_TIME - race.time, alive = BT.field.length ? battleAlive().length : 0, txt = clockStr(left) + '|' + alive;
  if (txt !== BT.hud || force) {
    BT.hud = txt; $('bTime').textContent = clockStr(left);
    $('bLeft').textContent = alive + ' kart' + (alive === 1 ? '' : 's') + ' left';
    const fin = race.state === 'racing' && left <= 10; $('bBox').classList.toggle('final', fin);
    const n = Math.ceil(left);
    if (fin && n !== BT.beepN && n > 0) { BT.beepN = n; SFX.play('beep', .7); }
  }
  const bal = player.bt ? player.bt.bal : BAL_N;
  if (bal !== BT.bal || force) {
    BT.bal = bal; const col = racerColor(player);
    $('balIcons').innerHTML = [0, 1, 2].map(k => '<i class="' + (k < bal ? 'on' : '') + '" style="--bc:' + col + '"></i>').join('');
    $('balTxt').textContent = bal ? bal + ' balloon' + (bal === 1 ? '' : 's') : 'Out';
    if (BT.field.length) bump($('balBox'));
  }
}
function drawArenaMini() {
  const cv = $('mini'), g = cv.getContext('2d'), w = cv.width, A = ARENA, c = w / 2, k = (c - 16) / (A.R + 2);
  if (!miniBase) {
    miniBase = document.createElement('canvas'); miniBase.width = miniBase.height = w; const b = miniBase.getContext('2d');
    b.beginPath(); b.arc(c, c, (A.R + 1.6) * k, 0, TAU); b.fillStyle = A.floor; b.fill(); b.lineWidth = 10; b.strokeStyle = '#ffffff'; b.stroke(); b.lineWidth = 5; b.strokeStyle = A.rim; b.stroke();
    for (const [x, z, r] of A.obs) { b.beginPath(); b.arc(c + x * k, c + z * k, Math.max(4, r * k), 0, TAU); b.fillStyle = A.obsCol; b.fill(); b.lineWidth = 3; b.strokeStyle = INK; b.stroke(); }
  }
  g.clearRect(0, 0, w, w); g.drawImage(miniBase, 0, 0);
  for (const bx of boxes) if (bx.state === 'up') { g.beginPath(); g.arc(c + bx.p.x * k, c + bx.p.z * k, 4, 0, TAU); g.fillStyle = '#ffd23f'; g.fill(); }
  for (let n = BT.field.length - 1; n >= 0; n--) {
    const r = BT.field[n]; if (r.bt.out) continue;
    const x = c + r.s.pos.x * k, y = c + r.s.pos.z * k, me = r.isPlayer;
    g.beginPath(); g.arc(x, y, me ? 13 : 9, 0, TAU); g.fillStyle = racerColor(r); g.fill(); g.lineWidth = me ? 5 : 3; g.strokeStyle = me ? INK : '#ffffff'; g.stroke();
  }
}
const battleStats = () => { const s = PracticeStore.read(BATTLE_KEY, null); return s && s.v === 1 && typeof s.arenas === 'object' ? s : { v: 1, played: 0, wins: 0, draws: 0, arenas: {}, last: null }; };
function saveBattle(win, draw) {
  const s = battleStats(), a = s.arenas[ARENA.id] || (s.arenas[ARENA.id] = { played: 0, wins: 0 });
  s.played++; a.played++; if (win) { s.wins++; a.wins++; } if (draw) s.draws++; s.last = ARENA.id;
  PracticeStore.write(BATTLE_KEY, s); return s;
}
function showBattleResults() {
  battleRank(); race.state = 'bres';
  const me = player.bt.place, firsts = BT.rank.filter(r => r.bt.place === 1).length, win = me === 1 && firsts === 1 && !player.bt.out, draw = me === 1 && firsts > 1;
  const stats = saveBattle(win, draw); // practice record, this device only; no Practice Coins in Battle Mode
  $('brTitle').textContent = win ? 'You win!' : draw ? "It's a draw!" : player.bt.out ? 'Knocked out: ' + ord(me) + ' place' : 'Time up! You finished ' + ord(me);
  $('brSub').textContent = DIFF[race.diff].label + ' battle in ' + ARENA.name + ' · ' + player.bt.hits + ' hit' + (player.bt.hits === 1 ? '' : 's') + ' · ' + clockStr(race.time) + (BT.cut ? ' · it ended when you were knocked out' : '');
  $('brList').innerHTML = BT.rank.map(r => {
    const b = r.bt, still = BT.cut && !b.out;
    return `<li class="${r.isPlayer ? 'me' : ''}"><b>${ord(b.place)}</b><i style="background:${racerColor(r)}"></i><span>${r.isPlayer ? 'You' : esc(r.name)}</span><span>${b.out ? 'Out at ' + clockStr(b.outAt) : b.bal + ' balloon' + (b.bal === 1 ? '' : 's') + (still ? ' <em>still in</em>' : '')}</span><small>${b.hits} hit${b.hits === 1 ? '' : 's'}</small></li>`;
  }).join('');
  $('brRec').textContent = 'Battles won on this device: ' + stats.wins + ' of ' + stats.played + '.';
  BT.result = { arena: ARENA.id, place: me, win, draw, balloons: player.bt.bal, hits: player.bt.hits, time: +race.time.toFixed(2) };
  Host.call('reportRaceResult', Object.freeze({ practice: true, mode: 'battle', arena: ARENA.id, place: me, balloons: player.bt.bal, hits: player.bt.hits, difficulty: race.diff, rivals: BT.field.length - 1, time: +race.time.toFixed(2), coins: 0 }));
  raceUI('bres');
  setTimeout(() => { if (race.state === 'bres') $('bAgain').focus({ preventScroll: true }); }, 50);
}

/* ---------- the battle menu ---------- */
function drawArenaThumb(cv, A) {
  const g = cv.getContext('2d'), w = cv.width, h = cv.height, c = [w / 2, h / 2], k = h * .42 / A.R;
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, A.card[0]); gr.addColorStop(1, A.card[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.16)'; for (let n = 0; n < 20; n++) { g.beginPath(); g.arc((n * 97 + 13) % w, (n * 53 + 7) % h, w * (.012 + (n % 4) * .01), 0, 7); g.fill(); }
  g.beginPath(); g.arc(c[0], c[1], (A.R + 2) * k, 0, TAU); g.fillStyle = '#ffffff'; g.fill();
  g.beginPath(); g.arc(c[0], c[1], A.R * k, 0, TAU); g.fillStyle = A.floor; g.fill(); g.lineWidth = w / 80; g.strokeStyle = A.rim; g.stroke();
  for (const [x, z, r] of A.obs) { g.beginPath(); g.arc(c[0] + x * k, c[1] + z * k, r * k, 0, TAU); g.fillStyle = A.obsCol; g.fill(); g.lineWidth = w / 160; g.strokeStyle = INK; g.stroke(); }
  const cols = ['#ff4fa3', '#2fb8ff', '#ffd23f', '#22b35e'];
  cols.forEach((col, n) => { const a = n * TAU / 4 + .5, x = c[0] + Math.cos(a) * A.R * .78 * k, y = c[1] + Math.sin(a) * A.R * .78 * k; g.beginPath(); g.ellipse(x, y, w * .022, w * .027, 0, 0, TAU); g.fillStyle = col; g.fill(); g.lineWidth = w / 200; g.strokeStyle = INK; g.stroke(); });
}
function renderBattleMenu() {
  const grid = $('bGrid'), st = battleStats(); grid.innerHTML = ''; BT.cards = [];
  for (const A of ARENAS) {
    const b = document.createElement('button'), rec = st.arenas[A.id];
    b.type = 'button'; b.className = 'tcard'; b.dataset.id = A.id; b.setAttribute('role', 'radio'); b.style.setProperty('--dc', '#c2387a');
    b.innerHTML = '<canvas width="320" height="200" aria-hidden="true"></canvas><span class="chip">Arena</span><span class="tick" aria-hidden="true">✓</span>' +
      '<span class="tb"><b class="tn">' + A.name + '</b><small>' + A.blurb + '</small><small class="best">' + (rec ? rec.wins + ' win' + (rec.wins === 1 ? '' : 's') + ' in ' + rec.played : 'No battles yet') + '</small></span>';
    b.setAttribute('aria-label', A.name + '. ' + A.blurb);
    drawArenaThumb(b.querySelector('canvas'), A);
    b.onclick = () => pickArena(A.id, true);
    b.ondblclick = () => { pickArena(A.id); startBattleFromMenu(); };
    grid.appendChild(b); BT.cards.push(b);
  }
  pickArena(BT.sel || (ARENA && ARENA.id) || 'plaza'); setRivals(BT.rivals); setDiff(race.diff);
  $('bRec').textContent = st.played ? 'Battles won on this device: ' + st.wins + ' of ' + st.played + '.' : 'Pop the other karts’ balloons with items. Keep yours safe!';
}
function pickArena(id, focus) {
  if (!ARENA_BY[id]) id = 'plaza';
  BT.sel = id;
  for (const c of BT.cards) {
    const on = c.dataset.id === id; c.classList.toggle('on', on); c.setAttribute('aria-checked', on); c.tabIndex = on ? 0 : -1;
    if (on && focus) c.focus({ preventScroll: true });
  }
  $('bStart').textContent = 'Battle in ' + ARENA_BY[id].name;
}
function setRivals(n) {
  BT.rivals = [3, 5, 7].includes(+n) ? +n : 5;
  for (const k of [3, 5, 7]) { const b = $('bR' + k), on = k === BT.rivals; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }
}
function showBattleMenu() {
  clearGhost(); RM.kind = 'battle'; RM.tt = null; RM.gp = null;
  const st = battleStats(), id = ARENA_BY[BT.sel] ? BT.sel : ARENA_BY[st.last] ? st.last : 'plaza';
  BT.sel = id;
  const enter = () => {
    if (mode !== 'race' || RM.kind !== 'battle' || !ARENA) return;
    parkInArena(); enterMenuState('bmenu'); renderBattleMenu();
    setTimeout(() => { if (race.state === 'bmenu') { const c = BT.cards.find(x => x.classList.contains('on')); if (c) c.focus({ preventScroll: true }); } }, 50);
  };
  if (ARENA) enter();
  else showLoading('Building ' + ARENA_BY[id].name + '…', () => { if (mode === 'race' && RM.kind === 'battle') { buildArena(ARENA_BY[id]); enter(); } });
}
function startBattleFromMenu() {
  const A = ARENA_BY[BT.sel] || ARENAS[0];
  if (ARENA === A) { beginBattle(); return; }
  showLoading('Building ' + A.name + '…', () => { if (mode === 'race' && RM.kind === 'battle') { buildArena(A); beginBattle(); } });
}
function battleUI(st) {
  const bt = RM.kind === 'battle' && mode === 'race', driving = DRIVE_STATES.has(st);
  $('bMenu').hidden = st !== 'bmenu'; $('bRes').hidden = st !== 'bres';
  $('bBox').hidden = !(bt && driving); $('balBox').hidden = !(bt && driving);
  $('lapBox').hidden = bt && driving;
  if (bt) { $('placeBox').hidden = true; $('coinBox').hidden = true; }
  if (bt && driving && player.bt && player.bt.out) $('ihud').hidden = true;
}
$('bStart').onclick = () => startBattleFromMenu();
$('bBack').onclick = () => showModes();
$('bAgain').onclick = () => { BT.sel = ARENA ? ARENA.id : BT.sel; startBattleFromMenu(); };
$('bArena').onclick = () => showBattleMenu();
$('bModes').onclick = () => showModes();
for (const k of [3, 5, 7]) $('bR' + k).onclick = () => setRivals(k);
$('bGrid').addEventListener('keydown', e => {
  const i = ARENAS.findIndex(a => a.id === BT.sel), mv = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[e.code];
  if (mv !== undefined) { pickArena(ARENAS[Math.max(0, Math.min(ARENAS.length - 1, i + mv))].id, true); e.preventDefault(); e.stopPropagation(); }
  else if (e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); startBattleFromMenu(); }
});
