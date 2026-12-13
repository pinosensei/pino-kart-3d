/* =========================================================
   LOCAL MULTIPLAYER (phase 12): two players on one device, split screen
   - Player 2 is a kart like the computer racers (built with buildAIKart, in aiRacers)
     but marked r.human: it is driven by the second set of keys or a game controller.
   - Both views are drawn into one canvas with the scissor test, so the game still has
     one renderer, one scene and one set of shared textures and models.
   - Split screen costs two renders a frame, so it starts at picture resolution 1 and
     drops shadows, then resolution, if the frame rate falls (and climbs back up).
   - Practice data: only Player 1's road coins go into the Practice Coin wallet, as in
     one-player races (Battle Mode gives none). A small record of 2-player games is
     saved on this device under pinoKart.practice.multi.v1. Nothing is sent anywhere.
   - MP_ONLINE is an unused interface for a future online mode. It has no network
     code: every call answers that online play is not available.
   ========================================================= */
const MP_KEY = 'multi.v1';
const MP_GAME_NAME = { race: 'Quick Race', battle: 'Battle Mode', english: 'English Challenge' };
const MP_KEYS = [
  { gas: ['KeyW'], brake: ['KeyS'], left: ['KeyA'], right: ['KeyD'], drift: ['ShiftLeft', 'Space'], item: ['KeyE', 'KeyQ'], reset: ['KeyR'] },
  { gas: ['ArrowUp'], brake: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], drift: ['ShiftRight', 'Slash'], item: ['Enter', 'NumpadEnter', 'Period'], reset: ['Backspace'] }
];
const MP_CODE = new Map(); MP_KEYS.forEach((m, p) => { for (const k in m) for (const c of m[k]) MP_CODE.set(c, [p, k]); });
const MPV = [new V3(), new V3(), new V3()];
Object.assign(MP, {
  on: false, split: false, game: 'race', track: null, arena: 'plaza', level: 'es', rivals: 4, layout: 'side', p2Char: null, loaded: false, btRivals: null,
  p2: null, keys: [{}, {}], pad: [{}, {}], pads: 0, press2: null, p2DoneT: 0, runs: null, cam2: null, look2: null, camMode: '', camA2: 0, spect: null,
  lab1: null, lodN: -1, pr: 1, prMax: 1, aqT0: 0, aqF: 0, last: {}, padT: 0, picWait: false, menuMe: null, result: null
});

/* ---------- the future online interface (unused, no network code) ---------- */
const MP_ONLINE = Object.freeze({
  available: false,
  describe: () => Object.freeze({
    available: false, reason: 'Online play is not built yet. Two players can play on one device (split screen).',
    plan: Object.freeze(['createRoom(options) gives a room code', 'joinRoom(code)', 'leaveRoom()', 'sendInput({ steer, gas, brake, drift, item })', 'onState(fn) receives snapshots shaped like PinoKart.state.multiplayer'])
  }),
  createRoom: async () => ({ accepted: false, offline: true }),
  joinRoom: async () => ({ accepted: false, offline: true }),
  leaveRoom: async () => ({ accepted: false, offline: true }),
  sendInput: () => false,
  onState: () => () => {}
});
function mpSnapshot() { // plain data about the current 2-player game (what an online mode would send)
  const pl = [player, MP.p2];
  return {
    game: MP.game, layout: MP.layout, state: race.state, time: +race.time.toFixed(2), arena: ARENA ? ARENA.id : null, track: ARENA ? null : TR.id,
    players: pl.map((r, k) => r ? {
      slot: k + 1, character: k ? MP.p2Char : myCharId, place: ARENA && r.bt ? r.bt.place : r.place, done: !!r.done, balloons: r.bt ? r.bt.bal : null, coins: r.coins,
      english: MP.runs && MP.runs[k] ? { asked: MP.runs[k].asked, right: MP.runs[k].right } : null,
      x: +r.s.pos.x.toFixed(2), z: +r.s.pos.z.toFixed(2), heading: +r.s.heading.toFixed(3), speed: +r.s.speed.toFixed(2)
    } : null).filter(Boolean)
  };
}

/* ---------- settings and record (this device only) ---------- */
function mpLoad() {
  if (MP.loaded) return; MP.loaded = true;
  const p = prefs().mp; if (!p || typeof p !== 'object') return;
  if (MP_GAME_NAME[p.game]) MP.game = p.game;
  if (TRACKS.some(d => d.id === p.track)) MP.track = p.track;
  if (ARENA_BY[p.arena]) MP.arena = p.arena;
  if (EN_LEVELS[p.level]) MP.level = p.level;
  if ([2, 4, 6].includes(p.rivals)) MP.rivals = p.rivals;
  if (p.layout === 'side' || p.layout === 'stack') MP.layout = p.layout;
  if (CHAR_BY[p.p2Char]) MP.p2Char = p.p2Char;
}
function mpSave() { setPref('mp', { game: MP.game, track: MP.track, arena: MP.arena, level: MP.level, rivals: MP.rivals, layout: MP.layout, p2Char: MP.p2Char }); }
const mpStats = () => { const s = PracticeStore.read(MP_KEY, null); return s && s.v === 1 && typeof s.games === 'object' ? s : { v: 1, played: 0, p1Wins: 0, p2Wins: 0, draws: 0, games: {}, last: null }; };
function mpSaveRecord(win) {
  const s = mpStats(); s.played++; s.games[MP.game] = (s.games[MP.game] || 0) + 1;
  if (win === 1) s.p1Wins++; else if (win === 2) s.p2Wins++; else s.draws++;
  s.last = MP.game; PracticeStore.write(MP_KEY, s); return s;
}

/* ---------- Player 2's kart ---------- */
function mpP2Def() {
  let d = CHAR_BY[MP.p2Char];
  if (!d || !charOwned(d)) d = CHARS.find(c => charOwned(c) && c.id !== myCharId) || CHARS.find(c => charOwned(c)) || CHARS[0];
  MP.p2Char = d.id; return d;
}
function mpMakeP2() {
  const d = mpP2Def(), L = d.look, o = L.outfit || {}, h = L.hair || {};
  const ch = Object.assign({}, PLAYER_CH, {
    name: 'Player 2', kart: d.color, suit: o.main || d.color, scarf: o.trim || o.second || '#ffffff', accent: o.second || d.color,
    helmet: h.cap || h.hat || h.col || d.color, skin: L.skin, def: d.id, detail: 'full', kartCfg: { ...myKart }
  });
  const r = buildAIKart(ch, 8); r.human = true; aiRacers.push(r); aiWorld.add(r.obj);
  MP.p2 = r; MP.lodN = -1; return r;
}
function mpBuildRacers() { // the chosen number of computer racers plus Player 2
  if (aiRacers.length) return;
  const pick = AI_CHARS.map((c, k) => k).sort(() => Math.random() - .5).slice(0, MP.rivals).sort((a, b) => a - b);
  for (const k of pick) { const r = buildAIKart(AI_CHARS[k], k + 1); aiRacers.push(r); aiWorld.add(r.obj); }
  mpMakeP2();
}
function mpGrid() { // computer racers in front, the two players side by side behind them
  const ai = aiRacers.filter(r => !r.human), slots = ai.map((r, k) => k).sort(() => Math.random() - .5);
  ai.forEach((r, k) => resetRacer(r, -(6 + slots[k] * 4.4), slots[k] % 2 ? 3 : -3));
  const u = -(6 + ai.length * 4.4) - 1;
  resetRacer(player, u, 3);
  if (MP.p2) { resetRacer(MP.p2, u, -3); MP.p2.ai.start = 0; }
  MP.press2 = null; MP.p2DoneT = 0; MP.keys[1] = {};
  mpSplitOn();
}
function mpBattleP2() { mpMakeP2(); mpSplitOn(); } // beginBattle: Player 2 joins the field
const mpHumanNow = r => !!(r.human && MP.on && !race.autoplay && !r.done && (race.state === 'racing' || (race.state === 'finish' && !ARENA)));
function mpDrive(r, c) { // aiControl and battleDrive ask this first for Player 2
  if (!mpHumanNow(r)) return false;
  c.gas = c.brake = c.drift = false; c.steer = 0;
  if (ARENA && r.bt && r.bt.out) return true;
  const k = MP.keys[1];
  c.steer = (k.left ? 1 : 0) - (k.right ? 1 : 0); c.gas = !!k.gas; c.brake = !!k.brake; c.drift = !!k.drift;
  mpPadIn(1, c);
  return true;
}
function mpPadIn(p, c) {
  const o = MP.pad[p]; if (!o) return c;
  if (o.x) c.steer = THREE.MathUtils.clamp(c.steer - o.x, -1, 1);
  c.gas = c.gas || !!o.gas; c.brake = c.brake || !!o.brake; c.drift = c.drift || !!o.drift;
  return c;
}
function mpStart2(r) { // the start for Player 2: a perfect start or a stall, like Player 1's
  r.ai.start = 0;
  const held = !!(MP.keys[1].gas || MP.pad[1].gas);
  if (held && MP.press2 !== null) {
    if (MP.press2 <= 1.05 && MP.press2 > .02) { startBoost(r, 1.25, 0); mpPop(r, 'Perfect start!', '#22b35e'); logEvent({ type: 'perfectStart', who: r.name }); }
    else if (MP.press2 > 1.05) { r.s.stall = .9; mpPop(r, 'Too early!', '#ff5a36'); }
  }
}
function mpGasPress(p) {
  if (mode !== 'race' || !(race.state === 'intro' || race.state === 'countdown')) return;
  const v = race.state === 'intro' ? 9 : race.cd;
  if (p === 0) race.pressAt = v; else MP.press2 = v;
}
function mpUse(p) { if (MP.on && steering()) useHeld(p === 0 ? player : MP.p2 || player); }
function mpReset(p) {
  if (!MP.on || mode !== 'race' || race.state !== 'racing') return;
  if (p === 0) { backOnRoad(); return; }
  const r = MP.p2; if (!r || r.done && !ARENA) return;
  const s = r.s;
  if (ARENA) {
    if (r.bt && r.bt.out) return;
    const [x, z] = arenaSpot(s.pos.x, s.pos.z, 3.5); s.pos.set(x, 0, z); s.heading = s.mv = Math.atan2(-x, -z);
  } else placeKart(s, nearestIdx(s.pos.x, s.pos.z, s.idx));
  s.speed = 0; s.steer = 0; s.slip = 0; resetDrive(s); poseKart(r);
}
function mpPop(r, msg, col) {
  if (!r.human) { if (r.isPlayer) pop(msg, col); return; }
  if (!MP.split) return;
  const el = $('mpPo2'); el.textContent = msg; el.style.setProperty('--pc', col || '#ff5a36');
  el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
}
function mpSplat(r) { // paint on one player's half of the screen
  let h = '';
  for (let k = 0; k < 6; k++) {
    const sz = 30 + Math.random() * 26, x = 4 + Math.random() * (90 - sz * .6), y = 8 + Math.random() * 62, c = PAINT_COLS[Math.floor(Math.random() * PAINT_COLS.length)];
    h += `<svg viewBox="0 0 100 100" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;width:${sz.toFixed(1)}%;transform:rotate(${(Math.random() * 360) | 0}deg)"><path d="${splatD()}" fill="${c}"/></svg>`;
  }
  $(r.human ? 'mpPa2' : 'mpPa1').innerHTML = h;
}
function mpLap(r, lap) {
  if (lap === RACE_LAPS - 1) { mpPop(r, 'Final lap!', '#ff4fa3'); SFX.play('finalLap', .8); } else SFX.play('lap', .7);
}
function mpFinished(r) {
  MP.p2DoneT = race.time; rankRacers();
  mpPop(r, r.place === 1 ? 'You won!' : 'Finish! ' + ord(r.place), r.place === 1 ? '#ffc531' : '#2f7bff'); SFX.play('finish', .8);
}
function mpRaceOver() { // a race ends when Player 1 is done and Player 2 is done too (or after a long wait)
  const p2 = MP.p2;
  if (!p2) return race.finishT > 3.5;
  if (race.finishT > 90) return true;
  return race.finishT > 3.5 && p2.done && race.time - MP.p2DoneT > 3;
}
function mpKnock(r) { // knockOut: a player's last balloon popped
  if (!MP.on) return;
  if (r.human) { mpPop(r, 'Out!', '#ff5a36'); MP.spect = null; }
  if (player.bt && player.bt.out && MP.p2 && MP.p2.bt && MP.p2.bt.out) BT.spectT = 3.5; // both out: watch for a moment, then the battle ends
}
const mpBothOut = () => !MP.on || !MP.p2 || !MP.p2.bt || MP.p2.bt.out;
function mpBattleEnd() { // the end-of-battle message for each player's half
  const p2 = MP.p2; if (!p2 || !p2.bt) return;
  for (const r of [player, p2]) {
    const me = r.bt.place, draw = me === 1 && BT.rank.filter(x => x.bt.place === 1).length > 1;
    mpPop(r, r.bt.out ? 'Battle over' : draw ? "It's a draw!" : me === 1 ? 'You win!' : ord(me) + ' place', me === 1 && !r.bt.out ? '#ffc531' : '#2f7bff');
  }
}

/* ---------- English Challenge for two: one card on the whole screen, each player's own questions ---------- */
function mpEnBegin(who) { // enAsk: the card is for this player, with this player's own question list
  if (!MP.runs) return true;
  EN.who = who; EN.run = who && who.human ? MP.runs[1] : MP.runs[0];
  MP.keys[1] = {};
  return true;
}
function mpEnEnd() { EN.who = null; if (MP.runs) EN.run = MP.runs[0]; const w = $('eaWho'); if (w) w.hidden = true; }
function mpEnCard() {
  const w = $('eaWho'), p2 = !!(EN.who && EN.who.human);
  w.textContent = p2 ? 'Player 2’s question' : 'Player 1’s question'; w.style.setProperty('--pc', p2 ? (MP.p2 ? MP.p2.col : '#7a5cff') : racerColor(player)); w.hidden = false;
  $('eaKeys').textContent = isTouch ? 'Tap an answer. The race waits for you.' : 'Press 1 to ' + EN.ask.opts.length + ', or pick with ' + (p2 ? 'the arrows and Enter' : 'W, S and E') + '. The race waits.';
}
function mpEnBox(r) {
  return RM.kind === 'english' && mode === 'race' && (race.state === 'racing' || race.state === 'finish') && !r.done && !!(MP.runs && MP.runs[1]) && race.time >= MP.runs[1].nextT && enAsk('box', r);
}
function mpEnGate(st) { // the halfway checkpoint question for Player 2
  const r = MP.p2, run = MP.runs && MP.runs[1];
  if (!(st === 'racing' || st === 'finish') || !r || !run || r.done || RM.kind !== 'english') return false;
  if (r.s.prog >= run.gate * LEN && race.time >= run.nextT) { run.gate = Math.floor(r.s.prog / LEN) + 1.5; return enAsk('gate', r); }
  return false;
}
function mpCardKey(e) { // extra keys on the question card: W/A/S/D to move, E or Q (or Right Shift, full stop, slash) to answer
  const mv = { KeyW: -1, KeyA: -1, KeyS: 1, KeyD: 1 }[e.code], ok = ['KeyE', 'KeyQ', 'Period', 'Slash', 'ShiftRight', 'ShiftLeft'].includes(e.code);
  if (!mv && !ok) return false;
  e.preventDefault();
  if (EN.fb) { if (ok && performance.now() - EN.fbT > 400) enResume(); return true; }
  const n = EN.ask.opts.length;
  if (mv) enFocus(EN.sel < 0 ? (mv > 0 ? 0 : n - 1) : EN.sel + mv);
  else if (EN.sel >= 0) enChoose(EN.sel);
  return true;
}

/* ---------- keys and game controllers ---------- */
on(window, 'keydown', e => { // capture: in a 2-player game the two key sets go to their own player
  if (!MP.on || mode !== 'race' || !steering()) return;
  const m = MP_CODE.get(e.code); if (!m) return;
  e.stopImmediatePropagation(); e.preventDefault();
  const [p, k] = m;
  if (k === 'item') { if (!e.repeat) mpUse(p); return; }
  if (k === 'reset') { if (!e.repeat) mpReset(p); return; }
  if (p === 0) { input[k] = true; if (k === 'gas' && !e.repeat && onGasKey) onGasKey(); }
  else { MP.keys[1][k] = true; if (k === 'gas' && !e.repeat) mpGasPress(1); }
}, true);
on(window, 'keyup', e => {
  if (!MP.on) return;
  const m = MP_CODE.get(e.code); if (!m) return;
  const [p, k] = m;
  if (p === 0) { if (k in input) input[k] = false; } else MP.keys[1][k] = false;
  if (mode === 'race') { e.stopImmediatePropagation(); e.preventDefault(); }
}, true);
on(window, 'blur', () => { MP.keys = [{}, {}]; });
function mpPadList() { try { return typeof navigator !== 'undefined' && navigator.getGamepads ? Array.from(navigator.getGamepads() || []).filter(g => g && g.connected !== false) : []; } catch (e) { return []; } }
function mpPadPoll() { // one controller plays as Player 2; with two, the first is Player 1
  const gp = mpPadList(); MP.pads = gp.length;
  const map = gp.length >= 2 ? [gp[0], gp[1]] : [null, gp[0] || null];
  for (let p = 0; p < 2; p++) {
    const g = map[p], o = MP.pad[p];
    if (!g) { if (o.gas || o.x || o.brake || o.drift) MP.pad[p] = {}; continue; }
    const b = i => !!(g.buttons && g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > .5)), ax = (g.axes && g.axes[0]) || 0;
    const gas = b(0) || b(7) || b(12), item = b(4) || b(3), reset = b(8);
    o.brake = b(1) || b(6) || b(13); o.drift = b(5) || b(2);
    o.x = Math.abs(ax) > .25 ? ax : b(14) ? -1 : b(15) ? 1 : 0;
    if (gas && !o.gas) mpGasPress(p);
    o.gas = gas;
    if (item && !o.itemH) mpUse(p); o.itemH = item;
    if (reset && !o.resetH) mpReset(p); o.resetH = reset;
  }
}

/* ---------- split screen ---------- */
function mpSplitOn() {
  if (!MP.on) return;
  if (!MP.cam2) { MP.cam2 = new THREE.PerspectiveCamera(55, 1, camera.near, camera.far); MP.look2 = new V3(); }
  if (!MP.split) {
    MP.split = true; MP.camMode = '';
    document.body.classList.remove('mpside', 'mpstack'); document.body.classList.add('mp2', MP.layout === 'stack' ? 'mpstack' : 'mpside');
    const tx = labelTex('Player 1', racerColor(player)), m = new THREE.SpriteMaterial({ map: tx, depthWrite: false });
    MP.lab1 = new THREE.Sprite(m); MP.lab1.scale.set(2.6, .65, 1); MP.lab1.visible = false; MP.lab1.userData.own = [tx, m]; scene.add(MP.lab1);
    mpQualityOn();
  }
  mpHudInit(); mpResize();
}
function mpSplitOff() {
  if (!MP.split) return;
  MP.split = false;
  document.body.classList.remove('mp2', 'mpside', 'mpstack'); $('mpHud').hidden = true;
  if (MP.lab1) { scene.remove(MP.lab1); for (const x of MP.lab1.userData.own) x.dispose(); MP.lab1 = null; }
  camera.zoom = 1;
  renderer.setPixelRatio(quality === 'high' ? Math.min(devicePixelRatio, 1.5) : dynPR);
  sun.castShadow = quality === 'high';
  for (const r of aiRacers) r.lod.levels[1].distance = quality === 'high' ? 44 : 30;
  resize();
}
function mpQualityOn() { // two pictures a frame: start at resolution 1 at most, far karts switch to simple shapes sooner
  MP.prMax = Math.min(1, renderer.getPixelRatio()); MP.pr = MP.prMax; renderer.setPixelRatio(MP.pr);
  MP.lodN = -1; MP.aqT0 = 0;
}
function mpAdapt() { // called from adaptQuality while the screen is split
  const now = performance.now(); if (!MP.aqT0) { MP.aqT0 = now; MP.aqF = 0; return; }
  MP.aqF++; if (now - MP.aqT0 < 2000) return;
  const fps = MP.aqF * 1000 / (now - MP.aqT0); MP.aqT0 = now; MP.aqF = 0;
  if (fps < 40) {
    if (sun.castShadow) sun.castShadow = false;
    else if (MP.pr > .65) { MP.pr = Math.max(.65, MP.pr - .15); renderer.setPixelRatio(MP.pr); mpResize(); }
  } else if (fps > 55 && MP.pr < MP.prMax - .01) { MP.pr = Math.min(MP.prMax, MP.pr + .1); renderer.setPixelRatio(MP.pr); mpResize(); }
}
const mpZoom = a => THREE.MathUtils.clamp(Math.sqrt(a / 1.78), .8, 1.5); // keeps the view about as wide as the one-player view
function mpResize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false);
  const side = MP.layout !== 'stack', a = (side ? w / 2 : w) / (side ? h : h / 2), z = mpZoom(a);
  for (const c of [camera, MP.cam2]) if (c) { c.aspect = a; c.zoom = z; c.updateProjectionMatrix(); }
}
function mpChase(c, s, L, dt) { // the same chase camera as Player 1's
  const f = MPV[0].set(Math.sin(s.heading), 0, Math.cos(s.heading)), sp = Math.min(1, Math.abs(s.speed) / MAXS), b = s.boostAmt || 0;
  MPV[1].copy(s.pos).addScaledVector(f, -(6.4 + sp * 1.6 + b * 1.3)); MPV[1].y += 2.6 + sp * .4 - b * .2;
  c.position.lerp(MPV[1], 1 - Math.exp(-dt * 5)); if (c.position.y < .8) c.position.y = .8;
  L.lerp(MPV[2].copy(s.pos).addScaledVector(f, 3.5).setY(s.pos.y + 1), 1 - Math.exp(-dt * 10)); c.lookAt(L);
  const fov = 55 + sp * 14 + b * 10; if (Math.abs(c.fov - fov) > .05) { c.fov += (fov - c.fov) * Math.min(1, dt * (b > .05 ? 6 : 3)); c.updateProjectionMatrix(); }
}
function mpCam2(dt) {
  const c = MP.cam2, p2 = MP.p2, st = race.state, L = MP.look2;
  let m = 'chase', tg = p2;
  if (st === 'intro') m = 'intro';
  else if (ARENA && p2.bt) {
    if (st === 'finish') { m = 'orbit'; tg = BT.winner || p2; }
    else if (p2.bt.out) { if (!MP.spect || MP.spect.bt.out) MP.spect = BT.rank.find(x => !x.bt.out) || null; tg = MP.spect; m = tg ? 'watch' : 'orbit'; if (!tg) tg = p2; }
  } else if (p2.done) m = 'orbit';
  if (m !== MP.camMode) { MP.camMode = m; MP.camA2 = tg.s.heading + Math.PI * .75; }
  const s = tg.s, f = MPV[0].set(Math.sin(s.heading), 0, Math.cos(s.heading));
  if (m === 'intro') {
    const k = Math.min(1, race.introT / 1.8), e = k * k * (3 - 2 * k);
    MPV[1].copy(s.pos).addScaledVector(f, -16).setY(13); MPV[2].copy(s.pos).addScaledVector(f, -6.4).setY(2.6);
    c.position.lerpVectors(MPV[1], MPV[2], e);
    L.copy(s.pos).setY(1).addScaledVector(f, 3.5 * e); c.lookAt(L);
    const fov = 50 + 5 * e; if (Math.abs(c.fov - fov) > .05) { c.fov = fov; c.updateProjectionMatrix(); }
  } else if (m === 'chase') mpChase(c, s, L, dt);
  else {
    if (m === 'orbit') { MP.camA2 += dt * .35; MPV[1].set(s.pos.x + Math.cos(MP.camA2) * 8.5, 3.2, s.pos.z + Math.sin(MP.camA2) * 8.5); }
    else MPV[1].copy(s.pos).addScaledVector(f, -9).setY(4.2);
    c.position.lerp(MPV[1], 1 - Math.exp(-dt * 3)); L.lerp(MPV[2].copy(s.pos).setY(1), 1 - Math.exp(-dt * 6)); c.lookAt(L);
    const fov = m === 'orbit' ? 50 : 52; if (Math.abs(c.fov - fov) > .05) { c.fov += (fov - c.fov) * Math.min(1, dt * 3); c.updateProjectionMatrix(); }
  }
}
function mpLabels(cam, hide) { // name labels are shown by distance to the camera of the view being drawn
  for (const r of aiRacers) { const d = cam.position.distanceTo(r.s.pos); r.label.visible = r !== hide && r.obj.visible && d > 5 && d < 85; }
}
function mpRender(dt) { // frame(): the two halves of the screen
  const p2 = MP.p2, w = innerWidth, h = innerHeight;
  if (!p2 || !p2.obj.parent) { renderer.render(scene, camera); return; }
  if (MP.lodN !== aiRacers.length) { MP.lodN = aiRacers.length; for (const r of aiRacers) r.lod.levels[1].distance = 26; }
  if (!EN.ask) mpCam2(dt);
  mpHudTick();
  const side = MP.layout !== 'stack', A = side ? [0, 0, w / 2, h] : [0, h / 2, w, h / 2], B = side ? [w / 2, 0, w / 2, h] : [0, 0, w, h / 2];
  const keep = aiRacers.map(r => r.label.visible), bad = p2.badge.visible;
  renderer.setScissorTest(true);
  mpLabels(camera, null);
  renderer.setViewport(A[0], A[1], A[2], A[3]); renderer.setScissor(A[0], A[1], A[2], A[3]);
  renderer.render(scene, camera);
  const c2 = MP.cam2;
  mpLabels(c2, p2); p2.badge.visible = false;
  if (MP.lab1) { const d = c2.position.distanceTo(K.pos); MP.lab1.position.copy(kart.position); MP.lab1.position.y += 3; MP.lab1.visible = kart.visible && d > 5 && d < 85; }
  sun.position.copy(p2.obj.position).add(SUN_OFF); sun.target.position.copy(p2.obj.position); sun.target.updateMatrixWorld();
  sky.position.copy(c2.position);
  renderer.setViewport(B[0], B[1], B[2], B[3]); renderer.setScissor(B[0], B[1], B[2], B[3]);
  renderer.render(scene, c2);
  aiRacers.forEach((r, k) => r.label.visible = keep[k]); p2.badge.visible = bad;
  if (MP.lab1) MP.lab1.visible = false;
  sun.position.copy(kart.position).add(SUN_OFF); sun.target.position.copy(kart.position); sun.target.updateMatrixWorld(); sky.position.copy(camera.position);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h);
}

/* ---------- each player's bar ---------- */
function mpHudInit() {
  MP.last = {};
  const c1 = racerColor(player), c2 = MP.p2 ? MP.p2.col : '#7a5cff';
  $('mpV1').style.setProperty('--pc', c1); $('mpV2').style.setProperty('--pc', c2);
  for (const p of [1, 2]) { $('mpPa' + p).innerHTML = ''; $('mpPa' + p).style.opacity = 0; $('mpBo' + p).style.opacity = 0; }
}
function mpSet(id, v, prop) {
  if (MP.last[id] === v) return; MP.last[id] = v;
  const el = $(id); if (prop === 'hidden') el.hidden = v; else if (prop === 'op') el.style.opacity = v; else if (prop === 'src') el.src = v; else el.textContent = v;
}
function mpHudTick() {
  const st = race.state; if (!MP.on || !DRIVE_STATES.has(st)) return;
  const battle = !!ARENA, en = RM.kind === 'english', keys = st === 'intro' || st === 'countdown';
  [player, MP.p2].forEach((r, k) => {
    if (!r) return; const p = k + 1, s = r.s;
    let place, of, info;
    if (battle && r.bt) {
      place = ord(r.bt.place); of = 'of ' + BT.field.length;
      info = (r.bt.out ? 'Out' : r.bt.bal + ' balloon' + (r.bt.bal === 1 ? '' : 's')) + ' · ' + clockStr(BATTLE_TIME - race.time);
    } else {
      place = ord(r.place); of = 'of ' + racers.length;
      info = r.done ? 'Finished ' + fmt(r.finish) : 'Lap ' + Math.min(RACE_LAPS, Math.floor(Math.max(0, r.cp) / CP) + 1) + '/' + RACE_LAPS;
      if (en && MP.runs && MP.runs[k]) info += ' · ABC ' + MP.runs[k].right + '/' + MP.runs[k].asked;
    }
    mpSet('mpPl' + p, place); mpSet('mpOf' + p, of); mpSet('mpIn' + p, info);
    const spin = r.rolling || !!r.pending, it = r.item && ITEM[r.item];
    mpSet('mpItN' + p, spin ? 'Spinning…' : it ? it.name + (r.uses > 1 ? ' ×' + r.uses : '') : 'No item');
    mpSet('mpImS' + p, !it || spin, 'hidden'); if (it && MP.last['src' + p] !== it.icon) { MP.last['src' + p] = it.icon; $('mpImS' + p).src = it.icon; }
    mpSet('mpSp' + p, Math.round(Math.abs(s.speed) * 3.6) + ' km/h');
    mpSet('mpCoB' + p, String(r.coins)); mpSet('mpCo' + p, battle, 'hidden');
    mpSet('mpBo' + p, (Math.min(1, s.boostAmt || 0) * .9).toFixed(2), 'op');
    const pa = Math.round(Math.min(1, r.fx.paint / .8) * 20) / 20; mpSet('mpPa' + p, pa, 'op'); if (!pa && MP.last['mpPa' + p + 'h']) { MP.last['mpPa' + p + 'h'] = 0; $('mpPa' + p).innerHTML = ''; } else if (pa) MP.last['mpPa' + p + 'h'] = 1;
    mpSet('mpK' + p, !keys, 'hidden');
  });
}

/* ---------- starting and stopping a 2-player game ---------- */
function mpStart(sync) {
  if (mode !== 'race') return false;
  mpSave(); mpP2Def();
  if (ARENA) fieldReset(); else clearAI();
  enDrop(); clearGhost(); stopConfetti(); RM.gp = null; RM.tt = null;
  MP.on = true; MP.result = null; MP.keys = [{}, {}]; MP.pad = [{}, {}]; MP.runs = null; MP.spect = null; player.name = 'Player 1';
  logEvent({ type: 'multiplayer', game: MP.game, layout: MP.layout });
  if (MP.game === 'battle') {
    RM.kind = 'battle'; BT.sel = ARENA_BY[MP.arena] ? MP.arena : 'plaza'; if (MP.btRivals == null) MP.btRivals = BT.rivals; BT.rivals = MP.rivals;
    if (sync) { if (ARENA !== ARENA_BY[BT.sel]) buildArena(ARENA_BY[BT.sel]); beginBattle(); } else startBattleFromMenu();
    return true;
  }
  if (ARENA) leaveArena();
  const id = TRACKS.some(d => d.id === MP.track) ? MP.track : TR.id; MP.track = id;
  if (id !== TR.id) loadTrack(id);
  if (MP.game === 'english') { EN.level = EN_LEVELS[MP.level] ? MP.level : 'es'; EN.topic = 'all'; EN.ready = true; startEnglishRace(); MP.runs = [EN.run, newEnRun()]; }
  else { RM.kind = 'quick'; beginRace(); }
  return true;
}
function mpOff() { // back to one player
  if (EN.who) mpEnEnd();
  mpSplitOff();
  const had = !!MP.p2;
  MP.on = false; MP.runs = null; MP.keys = [{}, {}]; MP.pad = [{}, {}]; MP.spect = null;
  player.name = 'You'; $('mpHud').hidden = true;
  if (MP.btRivals != null) { BT.rivals = MP.btRivals; MP.btRivals = null; } // the one-player battle keeps its own choice
  if (had) { if (ARENA) fieldReset(); else clearAI(); }
}
function mpLeave() { mpOff(); $('mpMenu').hidden = true; $('mpRes').hidden = true; }

/* ---------- results ---------- */
function mpResults() {
  const p2 = MP.p2, battle = !!ARENA;
  if (!p2) { showModes(); return; }
  let rows, win;
  if (battle) {
    battleRank();
    const a = player.bt.place, b = p2.bt.place; win = a < b ? 1 : b < a ? 2 : 0;
    rows = BT.rank.map(r => ({ r, place: r.bt.place, txt: r.bt.out ? 'Out at ' + clockStr(r.bt.outAt) : r.bt.bal + ' balloon' + (r.bt.bal === 1 ? '' : 's') }));
  } else {
    rankRacers();
    const avg = r => Math.max(12, r.s.prog / Math.max(1, race.time));
    rows = racers.map(r => ({ r, time: r.done ? r.finish : race.time + Math.max(0, RACE_LAPS * LEN - r.s.prog) / avg(r), est: !r.done })).sort((x, y) => x.time - y.time)
      .map((x, k) => ({ r: x.r, place: k + 1, txt: x.est ? '<em title="Still racing: estimated time">~' + fmt(x.time) + '</em>' : fmt(x.time) }));
    win = rows.findIndex(x => x.r === player) < rows.findIndex(x => x.r === p2) ? 1 : 2;
  }
  const p1Place = rows.find(x => x.r === player).place, runs = MP.runs;
  enDrop(); race.state = 'mres'; mpSplitOff(); raceUI('mres');
  const coins = battle ? 0 : bankCoins(player.coins) && player.coins; // only Player 1's road coins are banked, as in a one-player race
  const rec = mpSaveRecord(win), where = battle ? ARENA.name : TR.name;
  $('mprTitle').textContent = win === 1 ? 'Player 1 wins!' : win === 2 ? 'Player 2 wins!' : 'It’s a draw!';
  $('mprSub').textContent = MP_GAME_NAME[MP.game] + ' · ' + DIFF[race.diff].label + ' · ' + where;
  const sc = $('mprScore');
  if (MP.game === 'english' && runs) {
    sc.innerHTML = [0, 1].map(k => '<span style="--pc:' + (k ? p2.col : racerColor(player)) + '"><b>Player ' + (k + 1) + '</b>' + runs[k].right + ' of ' + runs[k].asked + ' right</span>').join(''); sc.hidden = false;
  } else { sc.innerHTML = ''; sc.hidden = true; }
  $('mprList').innerHTML = rows.map(x => {
    const r = x.r, who = r.isPlayer ? 'Player 1' : r.human ? 'Player 2' : esc(r.name);
    return `<li class="${r.isPlayer ? 'me' : r.human ? 'mpp2' : ''}"><b>${ord(x.place)}</b><i style="background:${racerColor(r)}"></i><span>${who}</span><span>${x.txt}</span></li>`;
  }).join('');
  $('mprRec').textContent = '2-player games on this device: ' + rec.played + ' · Player 1 won ' + rec.p1Wins + ' · Player 2 won ' + rec.p2Wins + (rec.draws ? ' · draws ' + rec.draws : '');
  $('mprCoins').textContent = battle ? 'Battle Mode gives no Practice Coins.' : 'Player 1 kept ' + player.coins + ' Practice Coin' + (player.coins === 1 ? '' : 's') + ' (this device only). Player 2’s ' + p2.coins + ' coin' + (p2.coins === 1 ? '' : 's') + ' were just for fun.';
  MP.result = Object.freeze({ game: MP.game, winner: win, p1Place, p2Place: rows.find(x => x.r === p2).place, coins: coins || 0, english: runs ? [0, 1].map(k => ({ asked: runs[k].asked, right: runs[k].right })) : null });
  Host.call('reportRaceResult', Object.freeze({ practice: true, mode: 'localMultiplayer', game: MP.game, track: battle ? null : TR.id, arena: battle ? ARENA.id : null, place: p1Place, players: 2, winner: win, difficulty: race.diff, coins: battle ? 0 : player.coins }));
  logEvent({ type: 'multiplayerEnd', game: MP.game, winner: win });
  setTimeout(() => { if (race.state === 'mres') $('mpAgain').focus({ preventScroll: true }); }, 50);
}

/* ---------- the 2-player menu ---------- */
function showMultiMenu() {
  mpOff(); enDrop();
  if (ARENA) leaveArena();
  clearGhost(); RM.kind = 'quick'; RM.tt = null; RM.gp = null;
  mpLoad(); if (!MP.track) MP.track = TR.id;
  parkPlayer(); enterMenuState('mmenu'); renderMultiMenu();
  setTimeout(() => { if (race.state === 'mmenu') $('mpStart').focus({ preventScroll: true }); }, 50);
}
function mpRadio(ids, on) { for (const id of ids) { const b = $(id), v = id === on; b.classList.toggle('on', v); b.setAttribute('aria-checked', v); } }
function mpPic(cv, id) {
  const pic = CS.pics[id]; if (!cv) return false;
  if (!pic) { if (!CS.queue.includes(id)) CS.queue.push(id); MP.picWait = true; return false; }
  const g = cv.getContext('2d'); if (g) { g.clearRect(0, 0, cv.width, cv.height); g.drawImage(pic, 0, 0, cv.width, cv.height); } cv.dataset.done = '1'; return true;
}
function renderMultiMenu() {
  const g = MP.game, battle = g === 'battle';
  mpRadio(['mpGrace', 'mpGbattle', 'mpGenglish'], 'mpG' + g);
  mpRadio(['mpLes', 'mpLjhs'], 'mpL' + MP.level);
  mpRadio(['mpR2', 'mpR4', 'mpR6'], 'mpR' + MP.rivals);
  mpRadio(['mpSside', 'mpSstack'], 'mpS' + MP.layout);
  setDiff(race.diff);
  $('mpLevelRow').hidden = g !== 'english';
  $('mpWhereH').textContent = battle ? 'Arena' : 'Track';
  const box = $('mpWhere'), list = battle ? ARENAS : TRACKS, sel = battle ? MP.arena : MP.track; box.innerHTML = ''; box.setAttribute('aria-label', battle ? 'Arena' : 'Track');
  for (const d of list) {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.textContent = d.name; b.dataset.id = d.id;
    const on = d.id === sel; b.classList.toggle('on', on); b.setAttribute('aria-checked', on);
    b.onclick = () => { if (battle) MP.arena = d.id; else MP.track = d.id; renderMultiMenu(); };
    box.appendChild(b);
  }
  const me = CHAR_BY[myCharId]; MP.menuMe = myCharId;
  $('mpP1Name').textContent = me ? me.name : 'Your racer'; mpPic($('mpP1Pic'), myCharId);
  const p2d = mpP2Def(), grid = $('mpP2Grid'); grid.innerHTML = '';
  for (const c of CHARS) {
    if (!charOwned(c)) continue;
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.id = c.id;
    const on = c.id === p2d.id; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); b.setAttribute('aria-label', c.name);
    b.innerHTML = '<canvas width="96" height="96" aria-hidden="true"></canvas><span>' + esc(c.name) + '</span>';
    b.onclick = () => { MP.p2Char = c.id; renderMultiMenu(); };
    grid.appendChild(b); mpPic(b.querySelector('canvas'), c.id);
  }
  $('mpStart').textContent = battle ? 'Start Battle' : g === 'english' ? 'Start English Race' : 'Start Race';
  mpPadText();
  const s = mpStats();
  $('mpRec').textContent = s.played ? '2-player games on this device: ' + s.played + ' · Player 1 won ' + s.p1Wins + ' · Player 2 won ' + s.p2Wins + '.' : 'Two players, one screen: each player gets half of the screen and their own keys.';
}
function mpPadText() {
  MP.pads = mpPadList().length;
  const t = MP.pads >= 2 ? 'Two game controllers are connected: the first plays as Player 1, the second as Player 2. The keys still work.'
    : MP.pads === 1 ? 'A game controller is connected: it plays as Player 2. The keys still work.'
    : 'Game controllers work too: connect one and press a button. One controller plays as Player 2.';
  mpSet('mpPadTxt', isTouch && !MP.pads ? 'Two players need a keyboard or game controllers. ' + t : t);
}
function mpMenuTick() { // the menu: new portraits, a changed racer, controllers plugged in
  if (MP.menuMe !== myCharId) { renderMultiMenu(); return; }
  if (MP.picWait && !CS.queue.length) { MP.picWait = false; mpPic($('mpP1Pic'), myCharId); for (const b of Array.from($('mpP2Grid').children || [])) { const cv = b.querySelector && b.querySelector('canvas'); if (cv && !(cv.dataset && cv.dataset.done)) mpPic(cv, b.dataset.id); } }
  if ((MP.padT += 1) % 60 === 0) mpPadText();
}
function mpUI(st) {
  $('mpMenu').hidden = st !== 'mmenu' || trackUI.open; $('mpRes').hidden = st !== 'mres';
  $('mpHud').hidden = !(MP.on && MP.split && DRIVE_STATES.has(st));
}
function mpUpdate(dt, st) { // called first by modeUpdate
  if (MP.on && DRIVE_STATES.has(st)) mpPadPoll();
  if (st === 'mmenu') { menuCam(dt); updateBurst(dt); engines(); updateConfetti(dt); mpMenuTick(); return true; }
  if (st === 'mres' && ARENA) {
    race.camA += dt * .1; const R = ARENA.R * .95;
    camGoal.set(Math.cos(race.camA) * R, 18, Math.sin(race.camA) * R); camera.position.lerp(camGoal, 1 - Math.exp(-dt * 2));
    lookAt.lerp(iv1.set(0, 1, 0), 1 - Math.exp(-dt * 4)); camera.lookAt(lookAt);
    if (Math.abs(camera.fov - 50) > .05) { camera.fov += (50 - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
    for (const r of BT.field) syncBalloons(r, dt);
    updateBurst(dt); engines(); updateConfetti(dt);
    return true;
  }
  return false;
}
const mpGame = g => { MP.game = g; renderMultiMenu(); };
$('mpGrace').onclick = () => mpGame('race');
$('mpGbattle').onclick = () => mpGame('battle');
$('mpGenglish').onclick = () => mpGame('english');
$('mpLes').onclick = () => { MP.level = 'es'; renderMultiMenu(); };
$('mpLjhs').onclick = () => { MP.level = 'jhs'; renderMultiMenu(); };
for (const n of [2, 4, 6]) $('mpR' + n).onclick = () => { MP.rivals = n; renderMultiMenu(); };
$('mpSside').onclick = () => { MP.layout = 'side'; renderMultiMenu(); };
$('mpSstack').onclick = () => { MP.layout = 'stack'; renderMultiMenu(); };
$('mpP1Btn').onclick = () => { if (canPickChar()) openCharSelect(); };
$('mpStart').onclick = () => mpStart();
$('mpBack').onclick = () => showModes();
$('mpAgain').onclick = () => mpStart();
$('mpSet').onclick = () => showMultiMenu();
$('mpModes').onclick = () => showModes();
