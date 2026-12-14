/* =========================================================
   CLASS GAME (Phase 16, test version)
   A whole-class game in rounds, run from the teacher's big screen:
     1. lobby: students join with a room code; while they wait they can change their racer and kart
     2. chase (with scary music): every kart runs from a monster. This is the only time students answer questions.
        The monster chases the class as one group. Right answers fill the class's safety bar and push the whole pack
        away from it; wrong answers and waiting let it close in. If the class is too slow, the monster catches everyone:
        every kart is flattened, the bar goes back to zero, and after a moment everyone starts running again, with the
        round's questions from question 1. Nobody is ever left out. When the bar is full, everyone is safe.
     3. race: a normal Pino Kart race (the real kart engine: item boxes, power-ups, drifting, boosts, bumps).
        No questions. Each kart drives itself; a student steers, drifts and uses items from their device.
     4. results, then the next round starts with a new chase
   Roles: the host (teacher's screen) owns the game; students only send what they did (joined, ready, answered, steered).
   Network: CLASS_NET is swappable. This test has two links that never leave the device:
     'page' - an in-page bus for the test students and the test phone
     'tabs' - BroadcastChannel, so other tabs of the same browser can join
     'firebase' - a stub with the same shape, not connected (that waits for the teacher's yes)
   Nothing here reads or writes Firebase, NH Interactive or student data. Student tabs don't save their picks,
   so a test tab on the teacher's computer can't change the teacher's own racer or kart.
   ========================================================= */
const CL_GAP = { start: 16, push: 9, wrong: 4, max: 30, close: 16, catch: 3, tired: 240 }; // the class's gap to the monster in the chase (metres).
// push and wrong are shared by the class (divided by its size), so a class of 40 needs about as many answers each as a class of 5
const CL_MAX = 40, CL_POINTS = [10, 8, 6, 5, 4, 3, 2], CL_BAR = { short: 3, normal: 5, long: 8 };
const CL_NAMES = ['Aoi', 'Haruto', 'Yui', 'Sota', 'Hina', 'Riku', 'Mio', 'Yuto', 'Sakura', 'Kaito', 'Mei', 'Hayato', 'Rin', 'Itsuki', 'Koharu', 'Minato', 'Akari', 'Yamato', 'Tsumugi', 'Hinata',
  'Sora', 'Kanon', 'Asahi', 'Ema', 'Takumi', 'Yuna', 'Kota', 'Nanami', 'Ryota', 'Miyu', 'Shun', 'Hana', 'Daiki', 'Saki', 'Kenta', 'Airi', 'Yusei', 'Mana', 'Taiga', 'Rina'];
const CL_PH = { lobby: 'Lobby', ready: 'Get ready!', chase: 'Escape the monster!', safe: 'Safe!', grid: 'Race time!', race: 'Race!', results: 'Results', final: 'Final results' };
const clId = () => 'u' + Math.random().toString(36).slice(2, 9);
const clName = s => { const n = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14); return n || 'Racer'; };
const clOrd = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const clPaintHex = cfg => (KART_ITEM[kartCfg(cfg).paint] || {}).hex || '#ff5a36';

/* ---------- the swappable network layer ---------- */
const CLASS_NET = (() => {
  const rooms = new Map(); // in-page bus: room -> Map(id -> endpoint)
  // frequent updates (the map, race place, the bars, the heartbeat) only matter as the latest one, so a queue that isn't
  // being read (a tab in the background) keeps one of each and never drops a message that matters, like the results
  const LATEST = new Set(['map', 'rs', 'me', 'bar', 'beat']), latestKey = m => { const x = /^\{"t":"(\w+)"/.exec(m); return x && LATEST.has(x[1]) ? x[0] : null; };
  const parse = m => { if (typeof m !== 'string' || m.length > 6000) return null; try { const o = JSON.parse(m); return o && typeof o === 'object' && typeof o.t === 'string' ? o : null; } catch (e) { return null; } };
  function page(room, id, onMsg) { // messages are copied (JSON), queued and handed over on the next pump, like a real network
    let r = rooms.get(room); if (!r) rooms.set(room, r = new Map());
    const ep = { q: [] }; r.set(id, ep);
    const put = (e, m) => { const k = latestKey(m); if (k) { const i = e.q.findIndex(x => x.startsWith(k)); if (i >= 0) e.q.splice(i, 1); } if (e.q.length < 400) e.q.push(m); };
    return {
      kind: 'page', id,
      send(to, msg) { const m = JSON.stringify(Object.assign({}, msg, { from: id, to })); if (to === '*') { for (const [k, e] of r) if (k !== id) put(e, m); } else { const e = r.get(to); if (e) put(e, m); } },
      pump() { for (const m of ep.q.splice(0)) { const o = parse(m); if (o) onMsg(o, this); } },
      close() { if (r.get(id) === ep) r.delete(id); if (!r.size && rooms.get(room) === r) rooms.delete(room); }
    };
  }
  function tabs(room, id, onMsg) { // other tabs of this browser (same device only)
    if (typeof BroadcastChannel !== 'function') return null;
    let ch; try { ch = new BroadcastChannel('pinokart-class-' + room); } catch (e) { return null; }
    const q = [];
    ch.onmessage = e => { const o = parse(e.data); if (!o || o.from === id || (o.to !== id && o.to !== '*') || typeof o.from !== 'string') return; if (LATEST.has(o.t)) { const i = q.findIndex(x => x.t === o.t); if (i >= 0) q.splice(i, 1); } if (q.length < 400) q.push(o); };
    return {
      kind: 'tabs', id,
      send(to, msg) { try { ch.postMessage(JSON.stringify(Object.assign({}, msg, { from: id, to }))); } catch (e) { } },
      pump() { for (const o of q.splice(0)) onMsg(o, this); },
      close() { ch.onmessage = null; try { ch.close(); } catch (e) { } }
    };
  }
  function lobby(onRoom) { // hosts say which rooms are open, so a student tab can list them
    if (typeof BroadcastChannel !== 'function') return null;
    let ch; try { ch = new BroadcastChannel('pinokart-class-rooms'); } catch (e) { return null; }
    ch.onmessage = e => { const o = parse(e.data); if (o && o.t === 'room' && /^\d{4}$/.test(o.room) && onRoom) onRoom(o); };
    return { say(o) { try { ch.postMessage(JSON.stringify(o)); } catch (e) { } }, close() { ch.onmessage = null; try { ch.close(); } catch (e) { } } };
  }
  // The live version plugs in here: the same open(room, id, onMsg) -> { kind, id, send(to, msg), pump(), close() } shape over
  // Firebase (or NH Learn Live's server). It is a stub on purpose: connecting waits for the teacher's yes.
  const firebase = Object.freeze({ kind: 'firebase', ready: false, why: 'Not connected in the test version.', open() { return null; } });
  return Object.freeze({ page, tabs, lobby, firebase, kinds: Object.freeze(['page', 'tabs', 'firebase']), roomsOpen: () => rooms.size });
})();

Object.assign(CL, { role: null, h: null, s: null, phone: null, world: null, sunAt: null, sunV: new V3(), home: null });
const clPanels = ['clPick', 'clLobby', 'clHud', 'clList', 'clHBtns', 'clCode2', 'clBanner', 'clRes', 'clStuFull', 'clPhone'];
function clHideAll() { for (const id of clPanels) $(id).hidden = true; }

/* ---------- entering and leaving ---------- */
function showClassPick() {
  mpOff(); enDrop();
  if (ARENA) leaveArena();
  if (CL.on) clOff(false);
  clearGhost(); RM.kind = 'quick'; RM.tt = null; RM.gp = null;
  parkPlayer(); enterMenuState('class');
  CL.on = true; CL.role = 'pick'; clHideAll(); clHud0();
  $('clPick').hidden = false;
  setTimeout(() => { if (CL.role === 'pick') $('clHostBtn').focus({ preventScroll: true }); }, 50);
}
function clHud0() { for (const id of ['placeBox', 'coinBox', 'lapBox', 'hud', 'mini', 'ihud']) { const e = $(id); if (e) e.hidden = true; } }
function clOff(back) { // leave the class game; back: return to the mode menu
  if (!CL.on) return;
  if (CL.role === 'host') clHostOff();
  if (CL.role === 'student') clStuOff();
  if (CL.phone) clPhoneOff();
  clHideAll(); stopConfetti();
  CL.on = false; CL.role = null; CL.sunAt = null;
  if (back && !disposed && mode === 'race') showModes();
}

/* ---------- the monster (an original design made from simple shapes) ---------- */
function clMakeMonster() {
  const own = [], g = new THREE.Group(), M = (c, o) => { const m = std(c, o); own.push(m); return m; };
  const fur = M('#6b3fd4', { roughness: .95 }), belly = M('#b99cff', { roughness: .9 }), horn = M('#ffe08a', { roughness: .45 }), dark = M('#2a0f38', { roughness: .8 }), tooth = M('#fffdf2', { roughness: .35 });
  const eyeW = new THREE.MeshBasicMaterial({ color: '#fffbe6' }), glow = new THREE.MeshBasicMaterial({ color: '#ff2e63' }); own.push(eyeW, glow);
  const sph = new THREE.SphereGeometry(1, 20, 14), cone = new THREE.ConeGeometry(1, 1, 10), cyl = new THREE.CylinderGeometry(1, 1, 1, 12); own.push(sph, cone, cyl);
  const add = (geo, mat, parent, p, s, r) => { const m = new THREE.Mesh(geo, mat); m.position.set(p[0], p[1], p[2]); m.scale.set(s[0], s[1], s[2]); if (r) m.rotation.set(r[0], r[1], r[2]); m.castShadow = mat !== eyeW && mat !== glow; parent.add(m); return m; };
  const body = new THREE.Group(); body.position.y = 2.25; g.add(body);
  add(sph, fur, body, [0, 0, 0], [1.7, 1.9, 1.5]);
  add(sph, belly, body, [0, -.35, .92], [1.12, 1.25, .66]);
  for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; add(cone, fur, body, [Math.cos(a) * 1.5, -1.62 + (k % 2) * .14, Math.sin(a) * 1.28], [.3, .55, .3], [Math.PI, 0, 0]); } // shaggy hem
  for (let k = 0; k < 6; k++) { const th = .25 + k * .38; add(cone, horn, body, [0, Math.cos(th) * 1.85, -Math.sin(th) * 1.45], [.26, .7 - k * .06, .26], [-th, 0, 0]); } // back spikes
  for (const sd of [-1, 1]) add(cone, horn, body, [sd * .95, 1.7, .25], [.26, 1.05, .26], [0, 0, -sd * .55]); // horns
  const eyes = new THREE.Group(); body.add(eyes);
  add(sph, eyeW, eyes, [0, .78, 1.3], [.5, .5, .32]); add(sph, glow, eyes, [0, .78, 1.6], [.2, .24, .1]);
  for (const sd of [-1, 1]) { add(sph, eyeW, eyes, [sd * .78, .55, 1.15], [.3, .3, .22], [0, sd * .4, 0]); add(sph, glow, eyes, [sd * .86, .55, 1.34], [.12, .14, .07]); }
  const mouth = new THREE.Group(); mouth.position.set(0, -.12, 1.28); body.add(mouth);
  add(sph, dark, mouth, [0, 0, 0], [.95, .42, .3]);
  for (let k = 0; k < 6; k++) { const x = (k - 2.5) * .3; add(cone, tooth, mouth, [x, .26, .18], [.11, .26, .11], [Math.PI, 0, 0]); if (k % 2) add(cone, tooth, mouth, [x, -.27, .16], [.1, .2, .1]); }
  const arms = [-1, 1].map(sd => {
    const pv = new THREE.Group(); pv.position.set(sd * 1.5, .15, .25); body.add(pv);
    add(cyl, fur, pv, [sd * .25, -.75, .15], [.32, 1.5, .32], [.2, 0, sd * .25]);
    for (let c = -1; c <= 1; c++) add(cone, horn, pv, [sd * .5 + c * .14, -1.62, .45], [.08, .32, .08], [Math.PI - .5, 0, 0]);
    return pv;
  });
  const legs = [-1, 1].map(sd => {
    const pv = new THREE.Group(); pv.position.set(sd * .8, 1.05, 0); g.add(pv);
    add(cyl, fur, pv, [0, -.5, 0], [.45, 1.1, .45]); add(sph, dark, pv, [0, -1.02, .25], [.58, .26, .8]);
    return pv;
  });
  const shMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: .5 }), shGeo = new THREE.PlaneGeometry(5.5, 5.5).rotateX(-Math.PI / 2); own.push(shMat, shGeo);
  const sh = new THREE.Mesh(shGeo, shMat); sh.position.y = .07; sh.renderOrder = 1; g.add(sh);
  g.scale.setScalar(1.2);
  return { obj: g, body, eyes, mouth, arms, legs, own, ph: 0, roar: 0, tired: 0, step: 0, u: -40, heading: 0, blink: 2 };
}
function clMonsterTick(m, dt, speed) {
  const run = Math.min(1, speed / 14) * (1 - m.tired);
  m.ph += dt * (2 + speed * .55) * (1 - m.tired * .9);
  const s = Math.sin(m.ph), roar = m.roar > 0 ? Math.sin(Math.min(1, m.roar / 1.4) * Math.PI) : 0;
  m.legs[0].rotation.x = s * .75 * run; m.legs[1].rotation.x = -s * .75 * run;
  m.arms[0].rotation.x = -s * .6 * run - roar * 1.6; m.arms[1].rotation.x = s * .6 * run - roar * 1.6;
  m.arms[0].rotation.z = -roar * .7; m.arms[1].rotation.z = roar * .7;
  m.body.position.y = 2.25 + Math.abs(s) * .25 * run - m.tired * .5;
  m.body.rotation.x = .14 * run - roar * .3 + m.tired * .4;
  m.body.rotation.z = Math.sin(m.ph * .5) * .05 * run;
  m.mouth.scale.y = 1 + roar * 1.3 + m.tired * .2; m.mouth.scale.x = 1 + roar * .2;
  m.blink -= dt; m.eyes.scale.y = m.blink < .12 ? .15 : 1 - m.tired * .6; if (m.blink < 0) m.blink = rr(1.5, 4);
  if (m.roar > 0) m.roar = Math.max(0, m.roar - dt);
  const st = Math.floor(m.ph / Math.PI); if (run > .3 && st !== m.step) { m.step = st; if (camera.position.distanceTo(m.obj.position) < 70) { SFX.play('stomp', .5); iv1.copy(m.obj.position).setY(.3); emitPuff(iv1, iv2.set(rr(-1, 1), rr(.5, 1.2), rr(-1, 1)), 2.4, rr(.7, 1.1)); } }
}
function clFreeMonster(m) { if (!m) return; if (m.obj.parent) m.obj.parent.remove(m.obj); for (const x of m.own) x.dispose(); }

/* ---------- karts on the teacher's screen (no physics: driven along the track) ---------- */
function clKartCh(st) {
  const d = CHAR_BY[st.char] || CHAR_BY[DEFAULT_CHAR], L = d.look, o = L.outfit || {}, h = L.hair || {}, cfg = kartCfg(st.kart);
  const p = AI_CHARS[st.n % AI_CHARS.length], pers = { line: p.line, bias: p.bias * .5, drift: p.drift, aggro: p.aggro, hunt: p.hunt, trap: p.trap, wander: p.wander, pace: 1 };
  return Object.assign({}, PLAYER_CH, pers, { name: st.name, kart: clPaintHex(cfg), suit: o.main || d.color, scarf: o.trim || o.second || '#ffffff', accent: o.second || d.color, helmet: h.cap || h.hat || h.col || d.color, skin: L.skin, def: d.id, detail: 'lite', kartCfg: cfg });
}
function clBuildKart(st) {
  clDropKart(st);
  const r = buildAIKart(clKartCh(st), 100 + st.n); r.s.pos.set(0, 0, 0); r.cl = st; st.r = r; CL.world.add(r.obj);
  if (st.crush > 0) r.body.scale.set(1.35, .22, 1.35);
  st.look = st.want;
}
const clWant = st => { st.want = st.char + '|' + JSON.stringify(kartCfg(st.kart)); };
function clDropKart(st) {
  if (!st.r) return; const i = racers.indexOf(st.r); if (i >= 0 && st.r !== player) racers.splice(i, 1); st.inRace = false;
  CL.world.remove(st.r.obj); for (const x of st.r.own) x.dispose(); st.r = null; }
const CL_HEAD = new V3();
function clPlace(st, u, lat, speed, dt) { // pose a student's kart at u metres along the track, lat to the side
  const r = st.r; if (!r) return;
  const s = r.s, i = trackAt(u, s.pos, lat), want = Math.atan2(T[i].x, T[i].z), d = wrapA(want - s.heading);
  s.heading = dt > 0 && Math.abs(d) < 1.2 ? s.heading + d * Math.min(1, dt * 8) : want; s.idx = i; s.prog = u;
  s.steer += (THREE.MathUtils.clamp(d * 3, -1, 1) - s.steer) * Math.min(1, dt * 6);
  s.accel = dt > 0 ? (speed - s.speed) / dt : 0; s.speed = speed; s.drift = 0;
  s.boostAmt = st.turbo > 0 ? 1 : 0; s.boostLvl = 1;
  s.hopY = st.hop > 0 ? Math.sin(st.hop / .45 * Math.PI) * .7 : 0;
  r.fx.spinA = st.spin > 0 ? (1 - st.spin / 1.2) * TAU * 2 : 0;
  poseAI(r, dt);
}

/* =========================================================
   HOST (the teacher's big screen)
   ========================================================= */
const CL_GRADE = { nh1: 'Grade 7', nh2: 'Grade 8', nh3: 'Grade 9' }; // New Horizon 1, 2 and 3
const clUnitList = a => Array.isArray(a) ? a.filter(u => typeof u === 'string' && /^[ux]\d{1,2}$/.test(u)).slice(0, 40) : [];
function clLoadCfg() {
  const p = prefs().classCfg || {}, c = { level: 'nh', book: 'nh1', units: { nh1: [], nh2: [], nh3: [] }, kind: 'mix', rounds: 2, bar: 'normal', laps: 1, track: TR ? TR.id : 'circuit' };
  if (EN_LEVELS[p.level]) c.level = p.level; if (NH_BOOKS.includes(p.book)) c.book = p.book;
  if (p.units && typeof p.units === 'object') for (const b of NH_BOOKS) c.units[b] = clUnitList(p.units[b]);
  if (NH_KINDS[p.kind]) c.kind = p.kind;
  if ([1, 2, 3].includes(p.rounds)) c.rounds = p.rounds; if (CL_BAR[p.bar]) c.bar = p.bar; if ([1, 2].includes(p.laps)) c.laps = p.laps;
  return c;
}
function clSaveCfg() { const c = CL.h.cfg; setPref('classCfg', { level: c.level, book: c.book, units: { nh1: c.units.nh1.slice(), nh2: c.units.nh2.slice(), nh3: c.units.nh3.slice() }, kind: c.kind, rounds: c.rounds, bar: c.bar, laps: c.laps }); }
function clQcfg() { // what the students' devices need to make the questions themselves
  const c = CL.h.cfg; if (c.level !== 'nh') return { level: c.level };
  if (!nhReady() || !NH.data[c.book]) return { level: 'jhs' };
  const keys = NH.data[c.book].parts.map(p => p.key);
  let units = keys.filter(k => c.units[c.book].includes(k)); // the teacher's own pick for the Class Game (English Challenge keeps its own)
  if (!units.length) { nhLoadSel(); if (NH.sel.book === c.book) units = keys.filter(k => NH.sel.units.includes(k)); }
  if (!units.length) units = keys.slice(0, 1);
  c.units[c.book] = units.slice();
  return { level: 'nh', nh: { book: c.book, units, kind: NH_KINDS[c.kind] ? c.kind : 'mix' } };
}
function clNhLoad(force) { // read the newest words from NH Interactive (read only); the lobby shows where they came from
  const pr = nhLoad(force);
  if (pr && pr.then) pr.then(() => { const H = CL.h; if (!H || H.phase !== 'lobby' || CL.role !== 'host') return; H.qcfg = clQcfg(); clSetRender(); clBroadcast(clPhaseMsg()); });
  return pr;
}
function clNhSrc() {
  const when = NH.taken ? ' (saved ' + NH.taken + ')' : '';
  return NH.loading ? 'Getting the newest questions from NH Interactive…'
    : NH.from === 'site' ? 'Questions from NH Interactive, read just now.'
      : NH.from === 'page' || NH.from === 'dashboard' ? 'Questions from NH Interactive on this page.'
        : 'Questions from the saved copy of NH Interactive' + when + (NH.failed ? ': the site couldn\'t be reached from here.' : '.');
}
function clUnits() { // one or more units (and extra readings) of the chosen grade
  const H = CL.h, c = H.cfg, w = clEl('div', 'clunits');
  if (!nhReady() || !NH.data[c.book]) { w.appendChild(clEl('p', 'cltopic', 'The New Horizon questions couldn\'t be read.')); return w; }
  const parts = NH.data[c.book].parts, on = (H.qcfg.nh && H.qcfg.nh.book === c.book) ? H.qcfg.nh.units : [];
  const apply = list => { c.units[c.book] = list; clSaveCfg(); H.qcfg = clQcfg(); clSetRender(); clBroadcast(clPhaseMsg()); };
  const hd = clEl('div', 'cluhead'), all = on.length === parts.length;
  hd.append(clEl('b', null, 'Units (pick one or more)'), clBtn(all ? 'Reset' : 'All units', () => apply(all ? [parts[0].key] : parts.map(p => p.key))));
  w.appendChild(hd);
  const box = clEl('div', 'cluchips'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Units');
  for (const pt of parts) {
    const sel = on.includes(pt.key), b = clBtn(pt.extra ? pt.name : 'Unit ' + pt.num, () => {
      const list = on.filter(k => k !== pt.key); if (!sel) list.push(pt.key);
      if (list.length) apply(list); // at least one unit stays picked
    }, 'clunit' + (sel ? ' on' : ''));
    b.setAttribute('aria-pressed', sel); b.title = (pt.sub ? pt.sub + ' · ' : '') + pt.count + ' words'; box.appendChild(b);
  }
  w.appendChild(box);
  w.appendChild(clSeg('Question type', Object.entries(NH_KINDS), c.kind, v => c.kind = v).lastChild);
  const words = parts.filter(p => on.includes(p.key)).reduce((a, p) => a + p.count, 0);
  const src = clEl('p', 'cltopic clsrc', nhTopicName(c.book + ':' + on.join(',')) + ', ' + words + ' words. ' + clNhSrc());
  if (NH.failed && !NH.loading) src.appendChild(clBtn('Try again', () => { clNhLoad(true); clSetRender(); }, 'clretry'));
  w.appendChild(src);
  return w;
}
function clHostStart() {
  if (!CL.on) showClassPick();
  if (CL.role === 'student') clStuOff();
  const room = String(1000 + Math.floor(Math.random() * 9000));
  const H = CL.h = { room, cfg: clLoadCfg(), links: [], stus: new Map(), n: 0, phase: 'lobby', phT: 0, round: 0, bar: 0, need: 1, danger: 0, pu: 0, pv: 0, chaseT: 0, raceT: 0, firstFin: 0, finN: 0, beat: 0, say: 0, hud: 0, mon: null, bots: [], cam: { pos: new V3(), look: new V3(), view: 0, t: 0, shake: 0, a: 0 }, lobby: null, qcfg: null, dirty: true, banner: 0, resT: 0, lastRes: null, inRace: false, raceList: null, rsT: 0, mapT: 0, bmsg: 0, trk: null };
  CL.role = 'host';
  CL.world = new THREE.Group(); scene.add(CL.world);
  if (TR && H.cfg.track !== TR.id) H.cfg.track = TR.id;
  H.qcfg = clQcfg(); if (H.cfg.level === 'nh') clNhLoad();
  const onMsg = (m, link) => clHostMsg(m, link);
  H.links.push(CLASS_NET.page(room, 'host', onMsg));
  const tl = CLASS_NET.tabs(room, 'host', onMsg); if (tl) H.links.push(tl);
  H.lobby = CLASS_NET.lobby(null);
  H.mon = clMakeMonster(); H.mon.obj.visible = false; CL.world.add(H.mon.obj);
  kart.visible = false; blob.visible = false; itemWorld.visible = false;
  for (const m of [boxShell, boxCore, boxRing, coinMesh]) m.visible = false;
  clHideAll(); clHud0();
  $('clRoom').textContent = room; $('clCode2').textContent = 'Room ' + room;
  $('clLobby').hidden = false; clRenderLobby(); clSetRender();
  H.cam.pos.copy(camera.position); H.cam.look.set(0, 1, 0);
  setTimeout(() => { if (CL.role === 'host' && H.phase === 'lobby') $('clBots').focus({ preventScroll: true }); }, 50);
  return room;
}
function clHostOff() {
  const H = CL.h; if (!H) return;
  clRaceEnd(); SFX.music(false);
  clBroadcast({ t: 'closed' });
  for (const b of H.bots) b.link.close();
  for (const L of H.links) L.close(); if (H.lobby) H.lobby.close();
  for (const st of H.stus.values()) clDropKart(st);
  clFreeMonster(H.mon);
  if (CL.world) { scene.remove(CL.world); CL.world = null; }
  kart.visible = true; blob.visible = true; worldVis(true); itemWorld.visible = mode !== 'preview';
  CL.h = null;
}
const clSendTo = (st, msg) => { if (st.link) st.link.send(st.id, msg); };
function clBroadcast(msg) { const H = CL.h; if (!H) return; for (const L of H.links) L.send('*', msg); }
function clPhaseMsg() { const H = CL.h; return { t: 'phase', ph: H.phase, round: H.round, rounds: H.cfg.rounds, q: H.qcfg, room: H.room }; }
function clStuList() { return [...CL.h.stus.values()].filter(s => !s.gone); }

function clHostMsg(m, link) { // everything a student can send; checked, because a real network would carry anything
  const H = CL.h; if (!H || typeof m.from !== 'string' || m.from.length > 24 || m.to !== 'host') return;
  const key = link.kind + ':' + m.from; let st = H.stus.get(key);
  if (m.t === 'join') {
    if (st && !st.gone) { st.lastT = t; clSendTo(st, { ...clPhaseMsg(), t: 'welcome', name: st.name, late: !!st.late }); return; }
    if (clStuList().length >= CL_MAX) { link.send(m.from, { t: 'nope', why: 'This game is full (' + CL_MAX + ' players).' }); return; }
    let name = clName(m.name), base = name, k = 2; const taken = new Set(clStuList().map(s => s.name.toLowerCase()));
    while (taken.has(name.toLowerCase())) name = base.slice(0, 11) + ' ' + k++;
    st = { want: '', key, id: m.from, link, name, n: H.n++, char: CHAR_BY[m.char] ? m.char : DEFAULT_CHAR, kart: kartCfg(m.kart), ready: false, bot: !!m.bot && link.kind === 'page', lastT: t, ansT: -9,
      right: 0, wrong: 0, help: 0, helpAll: 0, pts: 0, place: 0, heat: 0, lead: 0, lv: 0, roundOk: 0, crush: 0, inRace: false, ins: null, insT: -9, useT: -9, r: null, look: '', u: 0, off: 0, lat: 0, laneT: 0, spd: 0, turbo: 0, slow: 0, hop: 0, spin: 0, fin: 0, finT: 0, late: H.phase === 'race' || H.phase === 'grid', gone: false, loadT: -9, joinT: t };
    clWant(st); H.stus.set(key, st); H.dirty = true;
    clSendTo(st, { ...clPhaseMsg(), t: 'welcome', name, late: st.late });
    if (!st.bot) SFX.play('cljoin', .6);
    if (H.phase === 'race') clSendTo(st, { t: 'you', late: true });
    return;
  }
  if (!st || st.gone) { if (m.t !== 'bye') link.send(m.from, { t: 'nope', why: 'Join the game first.' }); return; }
  st.lastT = t; if (st.away) { st.away = false; H.dirty = true; }
  if (m.t === 'loadout') {
    if (t - st.loadT < .8) return; st.loadT = t;
    const ch = CHAR_BY[m.char] ? m.char : st.char, kc = kartCfg(m.kart);
    if (ch !== st.char || JSON.stringify(kc) !== JSON.stringify(st.kart)) { st.char = ch; st.kart = kc; clWant(st); H.dirty = true; }
  } else if (m.t === 'ready') { st.ready = !!m.on; H.dirty = true; }
  else if (m.t === 'ans') clAnswer(st, m.ok === true);
  else if (m.t === 'in') { // steering from a student's device during the race (their kart drives itself otherwise)
    if (t - st.insT < .04) return; st.insT = t;
    st.ins = { s: Math.round(THREE.MathUtils.clamp(+m.s || 0, -1, 1)), d: m.d === true, t };
  } else if (m.t === 'use') { if (H.phase === 'race' && st.inRace && st.r && t - st.useT > .3) { st.useT = t; useHeld(st.r); } }
  else if (m.t === 'bye') { st.gone = true; clDropKart(st); H.stus.delete(key); H.dirty = true; }
}
function clAnswer(st, ok) { // questions only count in the chase
  const H = CL.h;
  if (H.phase !== 'chase' || H.caught > 0) return; // while the class is caught, nobody's answer counts (it takes 3 seconds)
  if (t - st.ansT < .7) return; st.ansT = t; // one answer at a time: a burst of messages can't fill the bar
  const n = Math.max(1, clStuList().length);
  if (ok) {
    st.right++; st.help++; st.helpAll++; st.roundOk++; st.hop = .45; st.lead = Math.min(6, st.lead + 2);
    H.g = Math.min(CL_GAP.max, H.g + CL_GAP.push / n); H.bar = Math.min(H.need, H.bar + 1);
    if (st.r) { iv1.copy(st.r.s.pos).setY(1.6); if (camera.position.distanceTo(iv1) < 60) burstSparks(iv1, 8, '#4ade80', 5); }
  } else { st.wrong++; st.lead = Math.max(0, st.lead - 1.5); H.g = Math.max(-1, H.g - CL_GAP.wrong / n); }
}

/* ---------- lobby ---------- */
function clRenderLobby() {
  const H = CL.h, box = $('clKids'), list = clStuList(); box.innerHTML = '';
  if (!list.length) { const s = document.createElement('span'); s.className = 'none'; s.textContent = 'Waiting for students to join…'; box.appendChild(s); }
  for (const st of list) {
    const c = document.createElement('span'); c.className = 'clkid' + (st.ready ? ' ready' : '') + (st.away ? ' away' : '');
    const i = document.createElement('i'); i.style.background = clPaintHex(st.kart); c.appendChild(i);
    c.appendChild(document.createTextNode(st.name));
    if (st.bot || st.link.kind === 'page') { const e = document.createElement('em'); e.textContent = st.bot ? 'test' : 'phone'; c.appendChild(e); }
    box.appendChild(c);
  }
  const ready = list.filter(s => s.ready).length;
  $('clStart').textContent = list.length ? 'Start (' + ready + ' of ' + list.length + ' ready)' : 'Start';
  $('clStart').disabled = !list.length;
  $('clBots').disabled = list.length >= CL_MAX;
  $('clPhoneBtn').textContent = CL.phone ? 'Hide test phone' : 'Show test phone';
}
function clSeg(title, opts, val, set) {
  const w = document.createElement('div'), h = document.createElement('h3'), sg = document.createElement('div');
  h.textContent = title; sg.className = 'seg'; sg.setAttribute('role', 'radiogroup'); sg.setAttribute('aria-label', title);
  for (const [v, label] of opts) { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); b.textContent = label; const on = v === val; b.className = on ? 'on' : ''; b.setAttribute('aria-checked', on); b.onclick = () => { set(v); clSaveCfg(); CL.h.qcfg = clQcfg(); clSetRender(); clBroadcast(clPhaseMsg()); }; sg.appendChild(b); }
  w.append(h, sg); return w;
}
function clSetRender() {
  const H = CL.h, c = H.cfg, box = $('clSet'); box.innerHTML = '';
  const q = clSeg('Questions', [['nh', 'NH Interactive'], ['es', 'Elementary'], ['jhs', 'Junior High']], c.level, v => { c.level = v; if (v === 'nh') clNhLoad(); });
  if (c.level === 'nh') {
    q.className = 'clwide';
    q.appendChild(clSeg('Grade', NH_BOOKS.map(b => [b, CL_GRADE[b]]), c.book, v => c.book = v).lastChild);
    q.appendChild(clUnits());
  }
  box.appendChild(q);
  box.appendChild(clSeg('Rounds', [[1, '1'], [2, '2'], [3, '3']], c.rounds, v => c.rounds = v));
  box.appendChild(clSeg('Safety bar', [['short', 'Short'], ['normal', 'Normal'], ['long', 'Long']], c.bar, v => c.bar = v));
  const lr = clSeg('Race', [[1, '1 lap'], [2, '2 laps']], c.laps, v => c.laps = v); box.appendChild(lr);
  const tw = document.createElement('div'), th = document.createElement('h3'), tr = document.createElement('div'); th.textContent = 'Track'; tr.className = 'cltrack';
  const list = TRACKS.filter(d => !d.arena), k0 = Math.max(0, list.findIndex(d => d.id === c.track));
  const prev = document.createElement('button'), next = document.createElement('button'), name = document.createElement('b');
  prev.type = next.type = 'button'; prev.textContent = '‹'; next.textContent = '›'; prev.setAttribute('aria-label', 'Previous track'); next.setAttribute('aria-label', 'Next track');
  name.textContent = (list[k0] || TRACKS[0]).name;
  const go = d => { const def = list[(k0 + d + list.length) % list.length]; clLoadTrack(def.id); };
  prev.onclick = () => go(-1); next.onclick = () => go(1);
  tr.append(prev, name, next); tw.append(th, tr); box.appendChild(tw);
}
function clLoadTrack(id) {
  const H = CL.h; if (!H || H.phase !== 'lobby') return;
  const def = TRACKS.find(d => d.id === id); if (!def) return;
  showLoading('Building ' + def.name + '…', () => {
    if (!CL.h) return;
    const st = race.state; race.state = 'off'; loadTrack(id); race.state = st; // the class game places its own karts
    kart.visible = false; blob.visible = false; for (const m of [boxShell, boxCore, boxRing, coinMesh]) m.visible = false;
    H.cfg.track = id; clSetRender();
  });
}
function clAddBots(n) {
  const H = CL.h; if (!H) return;
  const used = new Set(clStuList().map(s => s.name));
  for (let k = 0; k < n && clStuList().length + k < CL_MAX; k++) {
    const name = CL_NAMES.find(x => !used.has(x)) || 'Racer'; used.add(name);
    const id = 'bot' + (H.bots.length + 1), b = { id, name, acc: rr(.4, .9), next: rr(1, 4), readyAt: rr(.6, 4), link: null };
    b.link = CLASS_NET.page(H.room, id, () => { }); H.bots.push(b);
    const paints = KART_SLOTS[3].list, bodies = KART_SLOTS[0].list;
    b.link.send('host', { t: 'join', name, bot: true, char: pick(CHARS).id, kart: { ...KART_DEFAULT, paint: pick(paints).id, body: pick(bodies).id } });
  }
}
function clBotsTick(dt) { // test students: they join, get ready and answer by themselves, through the same network as everyone
  const H = CL.h, ph = H.phase;
  for (const b of H.bots) {
    b.link.pump();
    if (b.readyAt > 0) { b.readyAt -= dt; if (b.readyAt <= 0 && ph === 'lobby') b.link.send('host', { t: 'ready', on: true }); }
    if (ph !== 'chase' || H.caught > 0) continue;
    b.next -= dt; if (b.next > 0) continue;
    b.next = rr(3.5, 9); // some test students are slower or miss more, so the monster catches the class now and then
    b.link.send('host', { t: 'ans', ok: rnd() < b.acc });
  }
}

/* ---------- the game's rounds ---------- */
function clSetPhase(ph) {
  const H = CL.h; H.phase = ph; H.phT = 0; H.dirty = true;
  $('clLobby').hidden = ph !== 'lobby'; $('clRes').hidden = ph !== 'results' && ph !== 'final';
  const game = ph !== 'lobby' && ph !== 'results' && ph !== 'final';
  $('clHud').hidden = !game; $('clHBtns').hidden = ph === 'lobby'; $('clCode2').hidden = ph === 'lobby'; $('clList').hidden = !game;
  $('clDanger').hidden = !(ph === 'chase' || ph === 'ready');
  $('clSkip').hidden = ph === 'final';
  const mini = $('mini'); if (mini) mini.hidden = !(ph === 'grid' || ph === 'race');
  $('clEnd').textContent = ph === 'final' ? 'Back to lobby' : 'End game';
  clBroadcast(clPhaseMsg());
}
function clBanner(txt, sub, dur = 2.2) {
  const b = $('clBanner'); b.textContent = txt; if (sub) { const s = document.createElement('small'); s.textContent = sub; b.appendChild(s); }
  b.hidden = false; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; CL.h.banner = dur;
}
function clStartGame() {
  const H = CL.h; if (!H || H.phase !== 'lobby' || !clStuList().length) return;
  H.round = 0; for (const st of clStuList()) { st.pts = 0; st.helpAll = 0; st.right = 0; st.wrong = 0; }
  if (CL.phone && CL.phone.S) { /* the test phone stays open beside the game */ }
  clNextRound();
}
function clNextRound() {
  const H = CL.h; clRaceEnd(); H.round++;
  const list = clStuList(); H.need = Math.max(3, list.length * CL_BAR[H.cfg.bar]); H.bar = 0; H.danger = 0; H.chaseT = 0;
  H.pv = 0; H.mon.tired = 0; H.mon.u = 8; H.pu = H.mon.u; H.mon.obj.visible = true; H.mon.roar = 1.4;
  H.g = H.gv = CL_GAP.start; H.caught = 0; H.catchN = 0; H.sinceT = 0;
  list.forEach((st, k) => { if (st.r) { st.r.obj.visible = true; st.r.body.scale.setScalar(1); } st.late = false; st.help = 0; st.heat = 0; st.fin = 0; st.finT = 0; st.turbo = st.slow = st.spin = 0; st.roundOk = 0; st.crush = 0; st.lead = st.lv = (k % 5) * 1.2; st.lat = ((st.n % 5) - 2) * 2.2; });
  stopConfetti(); clSetPhase('ready'); SFX.play('roar', .8);
  clBanner('Round ' + H.round, 'The monster is waking up…', 2.6);
}
const clPackLen = n => Math.min(34, 4 + n * 1.3);
function clCatch() { // the monster caught the class: every kart is flattened, the bar goes back to zero, and everyone starts again
  const H = CL.h, list = clStuList(); H.caught = CL_GAP.catch; H.catchN++; H.bar = 0; H.g = -1; H.danger = 0;
  H.mon.roar = 1.4; H.cam.shake = Math.max(H.cam.shake, .5);
  let fx = 0;
  for (const st of list) {
    st.crush = 1; st.roundOk = 0; st.lead = 0;
    if (!st.r) continue;
    st.r.body.scale.set(1.35, .22, 1.35);
    if (fx < 8) { iv1.copy(st.r.s.pos).setY(.8); if (camera.position.distanceTo(iv1) < 80) { fx++; burstChunks(iv1, 8, [clPaintHex(st.kart), '#ffffff'], 5); } }
  }
  SFX.play('crush', .9); SFX.play('roar', .8);
  clBanner('The monster caught everyone!', 'Start again! Answer together to escape', 2.6);
  clBroadcast({ t: 'caught' }); clBroadcast({ t: 'bar', f: 0, d: 0 });
}
function clUncatch() { // everyone pops back up and runs again; the monster starts slow again
  const H = CL.h; H.caught = 0; H.g = CL_GAP.start; H.sinceT = 0; H.pv *= .5;
  let fx = 0;
  clStuList().forEach((st, k) => {
    st.crush = 0; st.lead = (k % 5) * 1.2;
    if (!st.r) return;
    st.r.body.scale.setScalar(1); st.hop = .45;
    if (fx++ < 10) { iv1.copy(st.r.s.pos).setY(.5); emitPuff(iv1, iv2.set(0, 1, 0), 3, 1); }
  });
  SFX.play('go', .6);
}
function clSafe(tired) {
  const H = CL.h; H.bar = H.need; clSetPhase('safe'); H.mon.tired = 0; H.danger = 0;
  if (H.caught > 0) clUncatch();
  SFX.play('safe'); startConfetti(.7);
  clBanner(tired ? 'The monster got tired!' : 'SAFE!', tired ? 'Everyone escaped. Now it\'s race time!' : 'You escaped together. Now it\'s race time!', 3);
  clBroadcast({ t: 'bar', f: 1, d: 0 });
}
function clGrid() { // a normal race on the real kart engine; the most helpful in the chase start at the front
  const H = CL.h, list = clStuList().sort((a, b) => b.help - a.help || a.n - b.n);
  for (const st of list) { if (!st.r) clBuildKart(st); st.crush = 0; st.r.body.scale.setScalar(1); }
  racers.length = 0; H.raceList = list.slice(); H.inRace = true;
  list.forEach((st, k) => {
    const r = st.r; r.cl = st; st.inRace = true; racers.push(r);
    resetRacer(r, -(6 + Math.floor(k / 4) * 4.6), ((k % 4) - 1.5) * 2.6); r.ai.start = 0; r.obj.visible = true;
    st.fin = 0; st.finT = 0; st.late = false; st.ins = null; st.useT = -9; st.place = k + 1; st.turbo = st.slow = st.spin = st.hop = 0;
    poseAI(r, 0);
  });
  for (const o of live) release(o); live.length = 0; clearFx();
  for (const b of boxes) { b.state = 'up'; b.spawn = 1; }
  for (const m of [boxShell, boxCore, boxRing]) m.visible = true; itemWorld.visible = true;
  race.time = 0; H.raceT = 0; H.firstFin = 0; H.finN = 0; H.cd = 3; H.mon.obj.visible = false; stopConfetti();
  clSetPhase('grid'); clBanner('3', null, .9); SFX.play('beep');
  H.trk = clTrackMsg(); clBroadcast(H.trk);
}
function clOnFinish(r) { // the game's lap counter calls this when a student's kart finishes
  const H = CL.h, st = r.cl; if (!H || !st || st.fin) return;
  st.fin = 1; st.finT = r.finish; H.finN++;
  if (!H.firstFin) { H.firstFin = race.time || .01; SFX.play('finish', .7); clBanner(st.name + ' wins the race!', null, 1.8); }
  iv1.copy(r.s.pos).setY(1.6); burstSparks(iv1, 12, '#ffd23f', 6);
}
function clRaceEnd() { // put the game back as it was before the race (items, boxes, the racers list)
  const H = CL.h; if (!H || !H.inRace) return; H.inRace = false;
  for (const st of H.stus.values()) {
    st.inRace = false; const r = st.r; if (!r) continue;
    st.u = r.s.prog; st.lat = racerLat(r); st.spd = Math.max(0, Math.min(MAXS, r.s.speed));
    clearRacerFx(r); r.item = null; r.uses = 0; r.pending = null; r.rolling = false; refreshBadge(r);
  }
  for (const o of live) release(o); live.length = 0; clearFx();
  for (const m of [boxShell, boxCore, boxRing]) m.visible = false; itemWorld.visible = false;
  racers.length = 0; racers.push(player);
  H.raceList = null; const mini = $('mini'); if (mini) mini.hidden = true;
}
function clTrackMsg() { // a small outline of the track for the students' maps (0..1000)
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
  const k = 1000 / Math.max(1, x1 - x0, z1 - z0), ox = (1000 - (x1 - x0) * k) / 2, oz = (1000 - (z1 - z0) * k) / 2, H = CL.h;
  H.mapK = { k, x0, z0, ox, oz };
  const pts = [], step = Math.max(1, Math.floor(P.length / 90));
  for (let i = 0; i < P.length; i += step) pts.push(Math.round((P[i].x - x0) * k + ox), Math.round((P[i].z - z0) * k + oz));
  return { t: 'trk', pts, cols: H.raceList.map(st => clPaintHex(st.kart)) };
}
function clRaceOver() {
  const H = CL.h, list = clStuList().filter(s => s.inRace && s.r);
  list.sort((a, b) => (a.fin && b.fin ? a.finT - b.finT : a.fin ? -1 : b.fin ? 1 : b.r.s.prog - a.r.s.prog));
  clRaceEnd();
  list.forEach((st, k) => { st.place = k + 1; const p = CL_POINTS[k] != null ? CL_POINTS[k] : 1; st.gain = p; st.pts += p; });
  const last = H.round >= H.cfg.rounds;
  H.lastRes = list.map(st => ({ name: st.name, col: clPaintHex(st.kart), place: st.place, gain: st.gain, pts: st.pts, help: st.help }));
  clSetPhase(last ? 'final' : 'results'); H.resT = 0;
  clRenderRes(last);
  const ranked = clStuList().sort((a, b) => b.pts - a.pts || b.helpAll - a.helpAll);
  for (const st of clStuList()) clSendTo(st, { t: 'you', place: list.includes(st) ? st.place : 0, gain: list.includes(st) ? st.gain : 0, pts: st.pts, help: st.help, helpAll: st.helpAll, rank: ranked.indexOf(st) + 1, of: ranked.length, final: last });
  SFX.play(last ? 'fanfare' : 'win', .8); startConfetti(last ? 1 : .5);
}
function clRenderRes(last) {
  const H = CL.h, ol = $('clResList'); ol.innerHTML = '';
  const rows = last ? clStuList().sort((a, b) => b.pts - a.pts || b.helpAll - a.helpAll).map((st, k) => ({ place: k + 1, name: st.name, col: clPaintHex(st.kart), a: st.pts + ' pts', b: st.helpAll + ' right' })) :
    H.lastRes.map(r => ({ place: r.place, name: r.name, col: r.col, a: '+' + r.gain, b: r.pts + ' pts' }));
  for (const r of rows) {
    const li = document.createElement('li'), p = document.createElement('b'), i = document.createElement('i'), n = document.createElement('span'), a = document.createElement('b'), b = document.createElement('em');
    p.textContent = clOrd(r.place); i.style.background = r.col; n.textContent = r.name; a.textContent = r.a; b.textContent = r.b; li.append(p, i, n, a, b); ol.appendChild(li);
  }
  const best = clStuList().sort((a, b) => (last ? b.helpAll - a.helpAll : b.help - a.help))[0];
  $('clResT').textContent = last ? 'Final results' : 'Round ' + H.round + ' results';
  $('clResSub').textContent = last ? 'Points from every race. Thank you for playing!' : 'Race points this round. Round ' + (H.round + 1) + ' of ' + H.cfg.rounds + ' is next, with a new chase.';
  $('clResHelp').textContent = best && (last ? best.helpAll : best.help) ? 'Most helpful in the chase: ' + best.name + ' (' + (last ? best.helpAll : best.help) + ' right answers)' : '';
  $('clResNext').hidden = last; $('clResEnd').textContent = last ? 'Back to lobby' : 'End game';
}
function clToLobby() {
  const H = CL.h; if (!H) return;
  clRaceEnd(); H.round = 0; H.mon.obj.visible = false; stopConfetti(); H.danger = 0;
  for (const st of clStuList()) { st.ready = false; st.late = false; st.place = 0; st.crush = 0; if (st.r) { st.r.obj.visible = true; st.r.body.scale.setScalar(1); } }
  for (const b of H.bots) b.readyAt = rr(.6, 3);
  clSetPhase('lobby'); clRenderLobby(); clSetRender();
}
function clEndNow() { // the teacher ends the game: show the standings so far
  const H = CL.h; if (!H) return;
  if (H.phase === 'final') { clToLobby(); return; }
  if (H.phase === 'lobby') return;
  if (!H.lastRes) H.lastRes = [];
  H.cfg.rounds = Math.min(H.cfg.rounds, Math.max(1, H.round)); // so the results screen is the last one
  if (H.phase === 'race' || H.phase === 'grid') { clRaceOver(); H.cfg = clLoadCfg(); H.cfg.track = TR.id; return; }
  const ranked = clStuList().sort((a, b) => b.pts - a.pts || b.helpAll - a.helpAll);
  clSetPhase('final'); clRenderRes(true); H.cfg = clLoadCfg(); H.cfg.track = TR.id;
  for (const st of clStuList()) clSendTo(st, { t: 'you', place: 0, gain: 0, pts: st.pts, help: st.help, helpAll: st.helpAll, rank: ranked.indexOf(st) + 1, of: ranked.length, final: true });
}
function clSkip() {
  const H = CL.h; if (!H) return;
  if (H.phase === 'ready') { H.phT = 99; }
  else if (H.phase === 'chase') clSafe(false);
  else if (H.phase === 'safe') H.phT = 99;
  else if (H.phase === 'grid') H.phT = 99;
  else if (H.phase === 'race') clRaceOver();
  else if (H.phase === 'results') clNextRound();
}

/* ---------- the host's frame ---------- */
function clHostUpdate(dt) {
  const H = CL.h, list = clStuList();
  for (const L of H.links) L.pump();
  clBotsTick(dt); H.phT += dt;
  // a kart per frame at most, so a class joining at once doesn't stall the screen
  let built = 0; for (const st of list) if ((!st.r || (st.look !== st.want && !st.inRace)) && built++ < 1) clBuildKart(st); // a kart in the race keeps its look until the race ends
  for (const st of list) if (!st.bot && st.link.kind === 'tabs' && t - st.lastT > 10 && !st.away) { st.away = true; H.dirty = true; }
  H.beat -= dt; if (H.beat <= 0) { H.beat = 2; clBroadcast({ t: 'beat', ph: H.phase }); }
  H.say -= dt; if (H.say <= 0 && H.lobby) { H.say = 1.5; H.lobby.say({ t: 'room', room: H.room, n: list.length, ph: H.phase }); }
  if (H.banner > 0) { H.banner -= dt; if (H.banner <= 0) $('clBanner').hidden = true; }
  const ph = H.phase;
  if (ph === 'lobby') clLobbyUpdate(dt, list);
  else if (ph === 'ready' || ph === 'chase' || ph === 'safe') clChaseUpdate(dt, list);
  else if (ph === 'grid' || ph === 'race') clRaceUpdate(dt, list);
  else clResUpdate(dt, list);
  for (const st of list) { if (st.hop > 0) st.hop = Math.max(0, st.hop - dt); if (st.spin > 0) st.spin = Math.max(0, st.spin - dt); }
  if (H.dirty && ph === 'lobby') { H.dirty = false; clRenderLobby(); }
  H.hud -= dt; if (H.hud <= 0) { H.hud = .25; clHudUpdate(list); }
  SFX.music(H.phase === 'ready' || H.phase === 'chase', H.danger); // the chase music speeds up as the monster gets close
  clCamApply(dt);
  updateConfetti(dt);
}
function clLobbyUpdate(dt, list) { // karts wait on the grid; the camera circles them
  const H = CL.h;
  list.forEach((st, k) => clPlace(st, -(6 + Math.floor(k / 4) * 4.6), ((k % 4) - 1.5) * 2.6, 0, dt));
  H.cam.a += dt * .12; const rows = Math.ceil(Math.max(1, list.length) / 4), c = trackAt(-(6 + rows * 2.3), iv1);
  const R = 18 + rows * 1.6; H.cam.pos.set(iv1.x + Math.cos(H.cam.a) * R, 8 + rows * .5, iv1.z + Math.sin(H.cam.a) * R); H.cam.look.copy(iv1).setY(1);
  CL.sunAt = CL.sunV.copy(iv1); void c;
}
function clChaseUpdate(dt, list) {
  const H = CL.h, ph = H.phase, plan = trackPlan(), mon = H.mon;
  if (ph === 'ready') { if (H.phT > 3) { clSetPhase('chase'); clBanner('RUN!', 'Answer together on your devices to get away from the monster', 1.8); SFX.play('go'); } }
  else if (ph === 'chase') {
    H.chaseT += dt;
    if (H.caught > 0) { H.caught -= dt; if (H.caught <= 0) clUncatch(); }
    else {
      if (H.bar >= H.need) { clSafe(false); return; }
      if (H.chaseT > CL_GAP.tired) { clSafe(true); return; } // a class that keeps getting caught still gets to the race in the end
      H.sinceT += dt; const dec = (.9 + H.sinceT / 120) * (1 - Math.min(.45, .15 * H.catchN)); // the monster speeds up the longer it chases; after each catch it starts slow again and tires a little, so a class that struggles still escapes in a few tries
      H.g = Math.max(-1, H.g - dec * dt);
      if (H.g <= 0 && H.gv <= .8) clCatch();
    }
  } else if (ph === 'safe') { mon.tired = Math.min(1, mon.tired + dt * .8); if (H.phT > 3.5) { clGrid(); return; } }
  // the monster runs along the track; each kart is its own gap ahead of it
  const idx = trackAt(mon.u + 12, iv1), vTop = H.caught > 0 ? 0 : ph === 'ready' ? 6 + H.phT * 3 : ph === 'safe' ? 22 : 15; // the monster stops while it holds the class
  H.pv += (Math.min(vTop, plan.vn[idx] * .75) - H.pv) * Math.min(1, dt * (H.caught > 0 ? 6 : 1.5));
  const mv = ph === 'safe' ? H.pv * (1 - mon.tired) : H.pv; mon.u += mv * dt; H.pu = mon.u;
  let head = mon.u;
  if (ph === 'safe') H.g += (H.pv - mv) * dt;
  const caught = H.caught > 0, dv = THREE.MathUtils.clamp((caught ? -1 : H.g) - H.gv, -7 * dt, 7 * dt); H.gv += dv; // the pack's gap, eased
  for (const st of list) {
    const base = (st.n % 5) * .8; st.lead += (base - st.lead) * Math.min(1, dt * .15); // each student's spot in the pack: helping puts you a little ahead
    const dl = THREE.MathUtils.clamp((caught ? 0 : st.lead) - st.lv, -5 * dt, 5 * dt); st.lv += dl;
    const lane = ((st.n % 5) - 2) * 2.2 + Math.sin(t * .7 + st.n) * .5; st.lat += (lane - st.lat) * Math.min(1, dt * 1.5);
    const u = mon.u + 3 + H.gv + st.lv; head = Math.max(head, u);
    clPlace(st, u, st.lat, caught ? mv : Math.max(0, H.pv + (dv + dl) / Math.max(dt, 1e-3)), dt);
  }
  H.danger = ph === 'chase' && !caught ? THREE.MathUtils.clamp(1 - H.g / CL_GAP.close, 0, 1) : 0;
  if (ph === 'chase') {
    H.bmsg -= dt; if (H.bmsg <= 0) { H.bmsg = .25; clBroadcast({ t: 'bar', f: H.bar / H.need, d: H.danger }); clBroadcast({ t: 'me', g: Math.round(H.g * 10) / 10, c: caught }); }
  }
  // the monster
  const mi = trackAt(mon.u, mon.obj.position, Math.sin(t * .6) * 1.5), mh = Math.atan2(T[mi].x, T[mi].z);
  mon.heading += wrapA(mh - mon.heading) * Math.min(1, dt * 4); mon.obj.rotation.y = mon.heading;
  clMonsterTick(mon, dt, mv);
  // camera: in front of the karts looking back at them and the monster, or from the side
  const cam = H.cam, plen = head - mon.u; cam.t += dt; if (cam.t > 8) { cam.t = 0; cam.view = (cam.view + 1) % 2; }
  const front = cam.view === 0 || ph === 'ready', si = trackAt(front ? head + 12 : (head + mon.u) / 2, iv2);
  cam.pos.copy(iv2).addScaledVector(S[si], front ? 6 : 20 + plen * .4).setY(front ? 6.5 + Math.max(0, plen - 20) * .12 : 10);
  trackAt((head + mon.u) / 2 + (front ? 4 : 0), iv3); cam.look.copy(iv3).setY(2);
  CL.sunAt = CL.sunV.copy(iv3);
}
function clRaceUpdate(dt, list) { // a normal race: every kart on the game's own engine, with items
  const H = CL.h, laps = H.cfg.laps, dist = laps * LEN;
  if (H.phase === 'grid') {
    const n = 3 - Math.floor(H.phT);
    if (n !== H.cd && n > 0) { H.cd = n; clBanner(String(n), null, .9); SFX.play('beep'); }
    if (H.phT >= 3) { H.cd = 0; clSetPhase('race'); race.time = 0; clBanner('GO!', 'Grab item boxes and use your power-ups!', 1.2); SFX.play('go'); }
  }
  const racing = H.phase === 'race'; if (racing) { race.time += dt; H.raceT = race.time; }
  const act = list.filter(s => s.inRace && s.r);
  for (const st of list) if (!st.inRace && st.r) st.r.obj.visible = false; // joined during the race: waits for the next chase
  for (const st of act) {
    const r = st.r, c = r.ai.c;
    if (racing) {
      aiControl(r, dt, c);
      const I = st.ins; // a student steering from their device takes the wheel while they hold a button
      if (!st.bot && I && !r.done && t - I.t < .7 && (I.s || I.d)) { c.steer = I.s; c.drift = I.d; c.gas = true; c.brake = false; }
    } else { c.gas = c.brake = c.drift = false; c.steer = 0; }
    stepKart(r, c, dt);
    if (racing) { if (st.bot) aiItemThink(r, dt); checkLaps(r); }
  }
  for (const r of racers) tickFx(r, dt);
  bumps(); boxesCollide(); updateLive(dt); updateShows(dt); updateBurst(dt);
  bubbleMat.uniforms.tm.value = t; IMAT.rainbow.color.setHSL((t * .5) % 1, .9, .58); IMAT.rainbow.emissive.copy(IMAT.rainbow.color);
  rankRacers();
  let lead = null;
  for (const st of act) { const r = st.r; poseAI(r, dt); st.place = act.length > 1 ? r.place : 1; if (!r.done && (!lead || r.s.prog > lead.r.s.prog)) lead = st; }
  if (H.mapT === undefined || (H.mapT -= dt) <= 0) {
    H.mapT = .2; if (H.mapK && H.raceList) { const M = H.mapK; clBroadcast({ t: 'map', p: H.raceList.map(st => st.inRace && st.r ? [Math.round((st.r.s.pos.x - M.x0) * M.k + M.ox), Math.round((st.r.s.pos.z - M.z0) * M.k + M.oz)] : null) }); }
    drawMini();
  }
  if ((H.rsT -= dt) <= 0) {
    H.rsT = 1 / 6;
    for (const st of act) if (!st.bot) { const r = st.r; clSendTo(st, { t: 'rs', place: st.place, of: act.length, lap: Math.max(1, Math.min(laps, Math.floor(Math.max(0, r.s.prog) / LEN) + 1)), laps, item: r.item || '', uses: r.uses | 0, roll: !!(r.rolling || r.pending), fin: !!r.done, me: H.raceList ? H.raceList.indexOf(st) : -1 }); }
  }
  if (racing && (!act.length || H.finN >= act.length || (H.firstFin && race.time - H.firstFin > 25) || race.time > 75 + dist / 12)) { clRaceOver(); return; }
  // camera: behind and above the leader
  const f = lead || act[0]; if (f && f.r) {
    const s = f.r.s; iv1.set(Math.sin(s.heading), 0, Math.cos(s.heading));
    H.cam.pos.copy(s.pos).addScaledVector(iv1, H.phase === 'grid' ? -16 : -11).setY(H.phase === 'grid' ? 9 : 6.5);
    H.cam.look.copy(s.pos).addScaledVector(iv1, 6).setY(1.2); CL.sunAt = CL.sunV.copy(s.pos);
  }
}
function clResUpdate(dt, list) { // results: the karts roll gently; the camera circles the winner
  const H = CL.h; H.resT += dt;
  for (const st of list) { if (st.late || !st.r) continue; st.spd = Math.max(0, st.spd - dt * 6); st.u += st.spd * dt; clPlace(st, st.u, st.lat, st.spd, dt); }
  const w = list.find(s => s.place === 1) || list[0];
  if (w && w.r) { H.cam.a += dt * .25; const p = w.r.s.pos; H.cam.pos.set(p.x + Math.cos(H.cam.a) * 9, 4, p.z + Math.sin(H.cam.a) * 9); H.cam.look.copy(p).setY(1); CL.sunAt = CL.sunV.copy(p); }
}
function clCamApply(dt) {
  const H = CL.h, c = H.cam, k = 1 - Math.exp(-dt * 2.5);
  if (c.first !== false) { c.first = false; camera.position.copy(c.pos); c.lk = c.look.clone(); }
  camera.position.lerp(c.pos, k); c.lk.lerp(c.look, Math.min(1, k * 1.6));
  if (c.shake > 0) { c.shake = Math.max(0, c.shake - dt); const a = c.shake * .5; camera.position.x += rr(-a, a); camera.position.y += rr(-a, a); }
  camera.lookAt(c.lk);
  if (camera.fov !== 55) { camera.fov = 55; camera.updateProjectionMatrix(); }
}
function clHudUpdate(list) {
  const H = CL.h, ph = H.phase;
  if (ph === 'lobby' || ph === 'results' || ph === 'final') return;
  $('clPh').textContent = CL_PH[ph]; $('clRnd').textContent = 'Round ' + H.round + ' of ' + H.cfg.rounds;
  const bar = $('clBar'), race = ph === 'grid' || ph === 'race';
  bar.classList.toggle('race', race);
  if (race) { const lead = Math.max(0, ...list.filter(s => s.inRace && s.r).map(s => s.r.s.prog)), dist = H.cfg.laps * LEN; $('clBarFill').style.width = Math.min(100, lead / dist * 100) + '%'; $('clBarTxt').textContent = H.cfg.laps > 1 ? 'Lap ' + Math.min(H.cfg.laps, Math.floor(lead / LEN) + 1) + ' of ' + H.cfg.laps : 'Leader: ' + Math.round(Math.min(100, lead / dist * 100)) + '% of the lap'; }
  else { const f = H.bar / H.need; $('clBarFill').style.width = (f * 100) + '%'; $('clBarTxt').textContent = ph === 'safe' ? 'Everyone is safe!' : H.caught > 0 ? 'Caught! Everyone starts again' : 'Safety bar: ' + H.bar + ' of ' + H.need + ' right answers'; }
  $('clDangerFill').style.width = (H.danger * 100) + '%'; $('clDanger').classList.toggle('hot', H.danger > .75);
  const ol = $('clList'); ol.innerHTML = '';
  const h4 = document.createElement('h4'); ol.appendChild(h4);
  let rows;
  if (race) { h4.textContent = 'Race'; rows = list.filter(s => s.inRace).sort((a, b) => a.place - b.place).slice(0, 10).map(s => [s, clOrd(s.place || 0) + (s.fin ? ' ✓' : '')]); }
  else { h4.textContent = 'Helping the class'; rows = list.slice().sort((a, b) => b.help - a.help || a.n - b.n).slice(0, 10).map(s => [s, s.crush > 0 ? '💥' : s.help + ' ✓']); }
  for (const [s, v] of rows) { const li = document.createElement('li'), i = document.createElement('i'), n = document.createElement('span'), b = document.createElement('b'); i.style.background = clPaintHex(s.kart); n.textContent = s.name; b.textContent = v; li.append(i, n, b); ol.appendChild(li); }
}

/* =========================================================
   STUDENT (their own device, a tab of this browser, or the test phone)
   ========================================================= */
function clStuNew(root, phone) {
  return { root, phone, id: clId(), name: '', room: '', link: null, rooms: null, found: {}, scr: '', ph: 'join', q: null, qcfg: null, qpool: null, run: null, fb: 0, ok: false, bar: 0, danger: 0, you: null, late: false, ready: false,
    hostT: 0, ping: 0, sent: '', qitems: [], qi: 0, crushT: 0, g: 14, gc: false, rs: null, trk: null, mapP: null, inp: { l: 0, r: 0, d: 0 }, inSent: '', inT: 0, char: phone ? pick(CHARS).id : myCharId, kart: phone ? { ...KART_DEFAULT, paint: pick(KART_SLOTS[3].list).id } : { ...myKart }, edit: false, round: 0, rounds: 0, err: '', lost: false, ansN: 0 };
}
function clJoinStart(room) { // this device becomes a student
  if (!CL.on) showClassPick();
  if (CL.phone) clPhoneOff();
  if (CL.role === 'host') clHostOff();
  CL.role = 'student'; CL.home = { char: myCharId, kart: { ...myKart } };
  clHideAll(); clHud0();
  const S = CL.s = clStuNew($('clStuRoot'), false);
  if (/^\d{4}$/.test(String(room || ''))) S.room = String(room);
  S.rooms = CLASS_NET.lobby(o => { const had = S.found[o.room] && t - S.found[o.room].at < 5; S.found[o.room] = { n: o.n, at: t }; if (!had && S.scr === 'join') clStuRender(S, true); });
  $('clStuFull').hidden = false; clStuRender(S);
  return S;
}
function clStuOff() {
  const S = CL.s; if (S) { clStuLeave(S); if (S.rooms) S.rooms.close(); }
  if (GAR.open) garClose(false); if (CS.open) csClose();
  if (CL.home) { // a test tab doesn't keep its picks: the device's own racer and kart come back
    if (myCharId !== CL.home.char) setPlayerChar(CL.home.char);
    if (JSON.stringify(myKart) !== JSON.stringify(CL.home.kart)) { myKart = kartCfg(CL.home.kart); applyKart(myKart); updateKartUI(); }
    CL.home = null;
  }
  CL.s = null;
}
function clStuJoin(S) {
  const nm = S.root.querySelector('#' + (S.phone ? 'clpName' : 'clsName')), rm = S.root.querySelector('#' + (S.phone ? 'clpRoom' : 'clsRoom'));
  const name = clName(nm ? nm.value : S.name), room = String(rm ? rm.value : S.room).replace(/\D/g, '').slice(0, 4);
  S.name = name; S.room = room;
  if (room.length !== 4) { S.err = 'Type the 4-number room code from the big screen.'; clStuRender(S, true); return; }
  clStuLeave(S); S.err = '';
  const onMsg = m => clStuMsg(S, m);
  // a game on this page (the test phone, or a tab that also hosts) is on the page bus; another tab is reached by BroadcastChannel
  S.link = S.phone || (CL.h && CL.h.room === room) ? CLASS_NET.page(room, S.id, onMsg) : CLASS_NET.tabs(room, S.id, onMsg);
  if (!S.link) { S.err = 'This browser can\'t join from another tab. Try the test phone on the teacher\'s screen.'; clStuRender(S, true); return; }
  S.hostT = t; S.joining = t; S.link.send('host', { t: 'join', name, char: S.char, kart: S.kart });
  S.scr = 'wait'; S.waitTxt = 'Joining room ' + room + '…'; clStuRender(S, true);
}
function clStuLeave(S) { if (S.link) { S.link.send('host', { t: 'bye' }); S.link.close(); S.link = null; } S.q = null; }
function clStuMsg(S, m) {
  if (m.from !== 'host') return;
  S.hostT = t; S.lost = false;
  if (m.t === 'nope') { S.err = String(m.why || 'Could not join.').slice(0, 120); clStuLeave(S); S.scr = ''; S.ph = 'join'; clStuRender(S); return; }
  if (m.t === 'welcome') { S.joined = true; S.name = clName(m.name); SFX.play('cljoin', .5); }
  if (m.t === 'welcome' || m.t === 'phase') {
    const was = S.ph; S.ph = CL_PH[m.ph] ? m.ph : 'lobby'; S.round = m.round | 0; S.rounds = m.rounds | 0;
    if (m.t === 'welcome') S.late = !!m.late;
    if (S.ph === 'lobby') { S.late = false; S.you = null; }
    if ((S.ph === 'chase' || S.ph === 'ready') && was !== S.ph) S.late = false;
    if ((S.ph === 'chase' || S.ph === 'ready') && was !== 'chase' && was !== 'ready') { S.qitems = []; S.qi = 0; S.crushT = 0; S.q = null; S.fb = 0; S.g = 14; S.gc = false; } // a new chase: new questions
    if (S.ph !== 'chase') { S.q = null; S.fb = 0; S.crushT = 0; }
    if (S.ph === 'grid' && was !== 'grid') { S.rs = null; S.mapP = null; }
    if (S.ph !== 'race') { S.inp.l = S.inp.r = S.inp.d = 0; }
    if (clQcfgOk(m.q) && JSON.stringify(m.q) !== JSON.stringify(S.qcfg)) { S.qcfg = m.q; S.run = null; S.q = null; }
    if (S.qcfg && S.qcfg.level === 'nh' && !S.phone && S.ph === 'lobby') nhLoad(); // a student's own device reads NH Interactive too (read only), before the chase
    if ((S.ph === 'chase' || S.ph === 'race') && GAR.open) { garClose(false); toast('The game started!'); }
    if ((S.ph === 'chase' || S.ph === 'race') && CS.open) { csClose(); toast('The game started!'); }
    if (S.ph === 'ready' || S.ph === 'grid') S.bar = 0;
    clStuRender(S); return;
  }
  if (m.t === 'bar') { S.bar = +m.f || 0; S.danger = +m.d || 0; clStuStrip(S); return; }
  if (m.t === 'me') { S.g = Number.isFinite(+m.g) ? +m.g : 14; S.gc = !!m.c; clStuStrip(S); return; }
  if (m.t === 'caught') { // the monster caught the class: this round's questions start again from the first one
    if (S.ph !== 'chase') return;
    S.qi = 0; S.q = null; S.fb = 0; S.crushT = 2.6; S.bar = 0; S.crushN = (S.crushN || 0) + 1; if (!S.phone) SFX.play('crush', .7); clStuRender(S, true); return;
  }
  if (m.t === 'trk') { if (Array.isArray(m.pts) && m.pts.length <= 400 && m.pts.every(Number.isFinite) && Array.isArray(m.cols) && m.cols.length <= CL_MAX) { S.trk = { pts: m.pts, cols: m.cols.map(c => /^#[0-9a-f]{3,8}$/i.test(String(c)) ? String(c) : '#888888') }; clStuDrive(S); } return; }
  if (m.t === 'map') { if (Array.isArray(m.p) && m.p.length <= CL_MAX) { S.mapP = m.p.map(q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]) ? [q[0], q[1]] : null); clStuMap(S); } return; }
  if (m.t === 'rs') { S.rs = { place: m.place | 0, of: m.of | 0, lap: m.lap | 0, laps: m.laps | 0, item: ITEM[m.item] ? m.item : '', uses: m.uses | 0, roll: !!m.roll, fin: !!m.fin, me: m.me | 0 }; clStuDrive(S); return; }
  if (m.t === 'you') { S.you = m; if (m.late) S.late = true; if (S.ph === 'race' && !m.final && m.place === undefined) return; if (S.ph === 'results' || S.ph === 'final' || m.final || m.late) clStuRender(S); else clStuStrip(S); return; }
  if (m.t === 'closed') { clStuLeave(S); S.scr = ''; S.ph = 'join'; S.err = 'The teacher closed the game.'; clStuRender(S); }
}
function clQcfgOk(q) {
  if (!q || typeof q !== 'object' || !EN_LEVELS[q.level]) return false;
  if (q.level !== 'nh') return true;
  const n = q.nh; return !!n && NH_BOOKS.includes(n.book) && Array.isArray(n.units) && n.units.length > 0 && n.units.length <= 40 && n.units.every(u => typeof u === 'string' && /^[ux]\d{1,2}$/.test(u)) && !!NH_KINDS[n.kind];
}
function clWithQ(S, fn) { // make questions with the game's settings, without touching the device's own English Challenge picks
  const save = { level: EN.level, topic: EN.topic, pool: NH.pool, sel: NH.sel, on: SFX.on }, q = S.qcfg || { level: 'es' };
  try {
    if (q.level === 'nh') { nhLoadSel(); if (!nhReady()) return null; NH.sel = { book: q.nh.book, units: q.nh.units.slice(), kind: q.nh.kind }; NH.pool = S.qpool; }
    EN.level = q.level; EN.topic = 'all'; enPacks();
    if (S.phone) SFX.on = false; // the test phone shares the big screen's speakers, so it gets no listening questions
    return fn();
  } finally { EN.level = save.level; EN.topic = save.topic; NH.pool = save.pool; NH.sel = save.sel; SFX.on = save.on; }
}
function clNextQ(S) { // the round's questions are kept in order, so a crushed student can start again from the first one
  if (S.qi < S.qitems.length) return S.qitems[S.qi++]; // the very same question, options in the same order
  const q = clWithQ(S, () => {
    if (!S.run || !S.run.bag.length || S.nhFrom !== NH.from) { S.run = newEnRun(); S.nhFrom = NH.from; if (S.qcfg && S.qcfg.level === 'nh') S.qpool = NH.pool; } // new words arrived: a new run, so no question points at a word that moved
    const it = S.run.bag.shift(); return it ? enMake(it[0], it[1]) : null;
  });
  if (q) { S.qitems.push(q); S.qi++; }
  return q;
}
function clStuAnswer(S, k) {
  if (!S.q || S.fb > 0 || !S.link || S.ph !== 'chase' || S.crushT > 0) return;
  const ok = k === S.q.ans; S.ok = ok; S.fb = ok ? .9 : 1.8; S.pickK = k; S.ansN++;
  S.link.send('host', { t: 'ans', ok });
  SFX.play(ok ? 'eright' : 'ewrong', .7);
  if (ok && !S.phone && S.q.sayAfter) enSay(S.q.sayAfter);
  clStuRender(S, true);
}
function clStuUpdate(S, dt) {
  if (S.link) S.link.pump();
  if (!S.link) return;
  S.ping -= dt; if (S.ping <= 0) { S.ping = 3; S.link.send('host', { t: 'ping' }); }
  if (t - S.hostT > 9 && !S.lost) { S.lost = true; S.err = 'Lost the teacher\'s game. Check the room code and join again.'; clStuLeave(S); S.ph = 'join'; S.scr = ''; clStuRender(S); return; }
  if (S.joined && !S.phone) { // a tab: send the racer and kart picked in the 3D garage
    const lo = myCharId + '|' + JSON.stringify(myKart);
    if (lo !== S.sent && !GAR.open && !CS.open) { S.sent = lo; S.char = myCharId; S.kart = { ...myKart }; S.link.send('host', { t: 'loadout', char: S.char, kart: S.kart }); if (S.scr === 'lobby') clStuRender(S, true); }
  }
  if (S.crushT > 0) { S.crushT -= dt; if (S.crushT <= 0) clStuRender(S, true); }
  if (S.ph === 'race' && S.joined && !S.late) clStuSendIn(S, dt);
  if (S.fb > 0) { S.fb -= dt; if (S.fb <= 0) { S.q = null; clStuRender(S); } }
}
function clStuSendIn(S, dt) { // steering: send when it changes, and keep reminding the host while a button is held
  const s = (S.inp.l ? 1 : 0) - (S.inp.r ? 1 : 0), d = !!S.inp.d, key = s + '|' + d; S.inT -= dt;
  if (key !== S.inSent || ((s || d) && S.inT <= 0)) { S.inSent = key; S.inT = .2; S.link.send('host', { t: 'in', s, d }); }
}
function clStuInput(S, s, d) { S.inp.l = s > 0 ? 1 : 0; S.inp.r = s < 0 ? 1 : 0; S.inp.d = d ? 1 : 0; } // for tests and keys
function clStuUse(S) {
  if (!S || !S.link || S.ph !== 'race') return false;
  S.link.send('host', { t: 'use' }); const b = S.root.querySelector('.use'); if (b && b.classList) { b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 150); }
  return true;
}
function clStuCam(dt) { // a student tab: the camera circles your own kart on the grid
  const S = CL.s; if (!S) return;
  S.camA = (S.camA || 0) + dt * .25; fwd.set(Math.sin(K.heading), 0, Math.cos(K.heading));
  camera.position.set(K.pos.x + Math.cos(S.camA) * 6.5, 2.6, K.pos.z + Math.sin(S.camA) * 6.5); camera.lookAt(K.pos.x, .9, K.pos.z);
  updateConfetti(dt);
}

/* ---------- the student's screens ---------- */
function clEl(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function clBtn(text, fn, cls) { const b = clEl('button', cls, text); b.type = 'button'; b.onclick = fn; return b; }
function clStuStrip(S) { // the bars at the top of the question screen
  const bar = S.root.querySelector('.mbar i'), em = S.root.querySelector('.strip em'), mon = S.root.querySelector('.mon i'), ml = S.root.querySelector('.mon b');
  if (bar && bar.style) bar.style.width = Math.min(1, S.bar) * 100 + '%';
  if (em) em.textContent = clStripTxt(S);
  const near = Math.max(0, Math.min(1, 1 - S.g / CL_GAP.close));
  if (mon && mon.style) mon.style.width = near * 100 + '%';
  if (ml) ml.textContent = near > .65 ? 'The monster is close! Answer!' : 'Monster';
}
function clStripTxt(S) { return 'Safety ' + Math.round(Math.min(1, S.bar) * 100) + '%'; }
function clDriveTxt(S) { const r = S.rs; if (S.ph === 'grid') return 'Starting soon'; if (!r || !r.place) return 'Racing'; return (r.fin ? 'Finished ' : 'Lap ' + r.lap + ' of ' + r.laps + ', ') + clOrd(r.place) + ' of ' + r.of; }
function clStuDrive(S) { // the race controller: place, lap, item and the map (updated in place, so held buttons stay held)
  if (S.scr !== 'drive') return;
  const R = S.root, rs = S.rs || {}, em = R.querySelector('.strip em'); if (em) em.textContent = clDriveTxt(S);
  const box = R.querySelector('.item'), id = ITEM[rs.item] ? rs.item : '';
  if (box) {
    const img = box.querySelector('.ic'), nm = box.querySelector('.nm'), sb = box.querySelector('.sb');
    if (img) { img.hidden = !id || rs.roll; if (id && img.src !== ITEM[id].icon) img.src = ITEM[id].icon; }
    if (nm) nm.textContent = rs.roll ? 'Spinning…' : id ? ITEM[id].name + (rs.uses > 1 ? ' ×' + rs.uses : '') : rs.fin ? 'Finished!' : 'No item';
    if (sb) sb.textContent = rs.roll ? 'Getting an item' : id ? 'Tap Use item' : rs.fin ? 'Well done!' : 'Drive through an item box';
    if (box.classList) box.classList.toggle('has', !!id && !rs.roll);
  }
  const ub = R.querySelector('.use'); if (ub) ub.disabled = !id || rs.roll || S.ph !== 'race';
  clStuMap(S);
}
function clStuMap(S) {
  if (S.scr !== 'drive') return;
  const cv = S.root.querySelector('.map'); if (!cv || !cv.getContext) return;
  const g = cv.getContext('2d'), w = cv.width || 220, k = (w - 24) / 1000; if (!g) return;
  g.clearRect(0, 0, w, w);
  const T0 = S.trk; if (!T0) return;
  g.beginPath(); for (let i = 0; i < T0.pts.length; i += 2) { const x = 12 + T0.pts[i] * k, y = 12 + T0.pts[i + 1] * k; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath();
  g.lineJoin = 'round'; g.strokeStyle = '#ffffff'; g.lineWidth = 14; g.stroke(); g.strokeStyle = '#50545f'; g.lineWidth = 8; g.stroke();
  const P0 = S.mapP || [], me = S.rs ? S.rs.me : -1;
  const dot = (p, col, big) => { g.beginPath(); g.arc(12 + p[0] * k, 12 + p[1] * k, big ? 8 : 5, 0, TAU); g.fillStyle = col; g.fill(); g.lineWidth = big ? 3 : 2; g.strokeStyle = big ? '#1d2340' : '#ffffff'; g.stroke(); };
  P0.forEach((p, i) => { if (p && i !== me) dot(p, T0.cols[i] || '#888888', false); });
  if (P0[me]) dot(P0[me], T0.cols[me] || '#ff5a36', true);
}
function clStuRender(S, force) {
  const ph = S.ph;
  let scr = !S.link && !S.joined ? 'join' : !S.link ? 'join' : !S.joined ? 'wait' : ph === 'lobby' ? 'lobby' : ph === 'chase' && !S.late ? (S.crushT > 0 ? 'crush' : 'q') : (ph === 'race' || ph === 'grid') && !S.late ? 'drive' : ph === 'results' || ph === 'final' ? 'res' : 'wait';
  if (scr === 'join' && S.link) scr = 'wait';
  if (scr === 'q' && !S.q && S.fb <= 0) { S.q = clNextQ(S); if (S.q && !S.phone && S.q.sayFirst && S.q.type !== 'pic') setTimeout(() => { if (CL.s === S && S.q) enSay(S.q.sayFirst); }, 250); }
  if (scr === S.scr && scr !== 'q' && scr !== 'res' && scr !== 'wait' && !force) return;
  S.scr = scr; const R = S.root; R.innerHTML = '';
  const p = S.phone ? 'clp' : 'cls';
  if (scr === 'join') {
    R.append(clEl('h3', null, 'Join the class game'), clEl('p', null, 'Type your name and the room code on the big screen.'));
    const l1 = clEl('label', null, 'Your name'), i1 = clEl('input'); i1.id = p + 'Name'; i1.maxLength = 14; i1.autocomplete = 'off'; if (!S.name && S.phone) S.name = pick(CL_NAMES.slice(20)); i1.value = S.name; l1.htmlFor = i1.id;
    const l2 = clEl('label', null, 'Room code'), i2 = clEl('input', 'code'); i2.id = p + 'Room'; i2.inputMode = 'numeric'; i2.maxLength = 4; i2.autocomplete = 'off'; i2.value = S.room; l2.htmlFor = i2.id;
    i1.oninput = () => { S.name = i1.value; }; i2.oninput = () => { S.room = i2.value.replace(/\D/g, '').slice(0, 4); };
    R.append(l1, i1, l2, i2);
    const open = Object.keys(S.found).filter(k => t - S.found[k].at < 5);
    if (!S.phone && open.length) { const rw = clEl('div', 'rooms'); rw.appendChild(clEl('span', null, 'Open rooms:')); for (const k of open) rw.appendChild(clBtn(k + ' (' + S.found[k].n + ')', () => { i2.value = k; S.room = k; })); R.appendChild(rw); }
    if (S.err) R.appendChild(clEl('p', 'fb no', S.err));
    const bs = clEl('div', 'btns'); bs.append(clBtn('Join', () => clStuJoin(S), 'go'));
    if (!S.phone) bs.prepend(clBtn('Back', () => { clOff(true); }));
    R.appendChild(bs);
    const go = e => { if (e.key === 'Enter') { e.preventDefault(); clStuJoin(S); } }; i1.onkeydown = i2.onkeydown = go;
    setTimeout(() => { if (S.scr === 'join' && R.contains(i1)) (i1.value ? i2 : i1).focus({ preventScroll: true }); }, 30);
    return;
  }
  if (scr === 'wait') {
    const msg = !S.joined ? (S.waitTxt || 'Joining…') : S.late ? 'You\'ll join the next round.' : ph === 'ready' ? 'Get ready! The monster is coming.' : ph === 'safe' ? 'Safe! Race time is next.' : ph === 'grid' ? 'The race is about to start!' : 'Waiting…';
    const big = clEl('div', 'big'); big.append(clEl('i', null, ph === 'safe' ? '🎉' : ph === 'grid' ? '🏁' : '⏳'), clEl('b', null, msg)); R.appendChild(big);
    if (S.joined && S.late) R.appendChild(clEl('p', null, 'The race already started, so you\'ll start in the next chase.'));
    const bs = clEl('div', 'btns'); bs.appendChild(clBtn('Leave', () => clStuQuit(S))); R.appendChild(bs);
    return;
  }
  if (scr === 'lobby') {
    R.append(clEl('h3', null, 'You\'re in, ' + S.name + '!'), clEl('p', null, 'Wait for your teacher to start. You can change your racer and kart now.'));
    const me = clEl('div', 'me'), dot = clEl('i'), d = CHAR_BY[S.char] || CHAR_BY[DEFAULT_CHAR], kc = kartCfg(S.kart), tx = clEl('div');
    dot.style.background = clPaintHex(kc); tx.append(clEl('b', null, d.name), clEl('small', null, KART_ITEM[kc.body].name + ', ' + KART_ITEM[kc.paint].name));
    me.append(dot, tx); R.appendChild(me);
    if (S.phone) { // the test phone has quick pickers (the 3D garage belongs to the big screen here)
      const mk = (label, list, val, set) => { const l = clEl('label', null, label), s = clEl('select'); for (const it of list) { const o = clEl('option', null, it.name); o.value = it.id; if (it.id === val) o.selected = true; s.appendChild(o); } s.onchange = () => { set(s.value); S.link.send('host', { t: 'loadout', char: S.char, kart: S.kart }); clStuRender(S, true); }; return [l, s]; };
      R.append(...mk('Racer', CHARS, S.char, v => S.char = v), ...mk('Kart', KART_SLOTS[0].list, kc.body, v => S.kart = { ...S.kart, body: v }), ...mk('Paint', KART_SLOTS[3].list, kc.paint, v => S.kart = { ...S.kart, paint: v }));
    }
    const bs = clEl('div', 'btns');
    if (!S.phone) bs.append(clBtn('Change racer', () => openCharSelect()), clBtn('Change kart', () => openGarage()));
    bs.append(clBtn(S.ready ? 'Ready ✓' : 'I\'m ready', () => { S.ready = !S.ready; S.link.send('host', { t: 'ready', on: S.ready }); clStuRender(S, true); }, S.ready ? 'on' : 'go'), clBtn('Leave', () => clStuQuit(S)));
    R.appendChild(bs);
    return;
  }
  if (scr === 'crush') {
    const big = clEl('div', 'big crush'); big.append(clEl('i', null, '💥'), clEl('b', null, 'Caught!')); R.appendChild(big);
    R.append(clEl('p', null, 'The monster caught the whole class.'), clEl('p', null, 'Everyone starts again from question 1. Answer together to escape!'));
    return;
  }
  if (scr === 'drive') {
    const strip = clEl('div', 'strip'); strip.append(clEl('span', null, ph === 'grid' ? 'Get ready' : 'Race!'), clEl('em', null, clDriveTxt(S))); R.appendChild(strip);
    const top = clEl('div', 'drv'), cv = clEl('canvas', 'map'), box = clEl('div', 'item'), img = clEl('img', 'ic');
    cv.width = cv.height = 220; cv.setAttribute('aria-label', 'Map of the race'); img.alt = ''; img.hidden = true;
    box.append(img, clEl('b', 'nm', 'No item'), clEl('small', 'sb', 'Drive through an item box')); top.append(cv, box); R.appendChild(top);
    const pad = clEl('div', 'pad');
    const hold = (txt, key, cls, label) => {
      const b = clBtn(txt, null, cls); b.setAttribute('aria-label', label);
      const set = v => e => { S.inp[key] = v; if (b.classList) b.classList.toggle('on', !!v); if (e && e.cancelable) e.preventDefault(); };
      b.onpointerdown = e => { try { b.setPointerCapture(e.pointerId); } catch (x) { } set(1)(e); };
      b.onpointerup = b.onpointercancel = b.onlostpointercapture = set(0); b.oncontextmenu = e => e.preventDefault();
      return b;
    };
    pad.append(hold('◀', 'l', 'lt', 'Steer left'), hold('Drift', 'd', 'dr', 'Drift'), hold('▶', 'r', 'rt', 'Steer right'));
    const use = clBtn('Use item', () => clStuUse(S), 'use'); use.disabled = true;
    R.append(pad, use, clEl('p', 'hint', S.phone ? 'Your kart drives itself. Hold ◀ or ▶ to steer, Drift to slide round corners, and tap Use item.' : 'Your kart drives itself. Steer with ◀ ▶ or the arrow keys, drift with Drift or Shift, and use items with Use item or E.'));
    const bs = clEl('div', 'btns'); bs.appendChild(clBtn('Leave', () => clStuQuit(S))); R.appendChild(bs);
    clStuDrive(S); return;
  }
  if (scr === 'res') {
    const y = S.you || {}, fin = ph === 'final' || y.final, big = clEl('div', 'big');
    if (fin) big.append(clEl('i', null, y.rank === 1 ? '🏆' : y.rank <= 3 ? '🥇🥈🥉'.slice((y.rank - 1) * 2, y.rank * 2) : '⭐'), clEl('b', null, y.rank ? clOrd(y.rank) + ' place overall' : 'Game over'));
    else big.append(clEl('i', null, '🏁'), clEl('b', null, y.place ? 'You finished ' + clOrd(y.place) + '!' : 'Round over'));
    R.appendChild(big);
    if (fin) R.appendChild(clEl('p', null, (y.pts || 0) + ' points. You helped the class with ' + (y.helpAll || 0) + ' right answers.'));
    else if (y.place) R.appendChild(clEl('p', null, '+' + (y.gain || 0) + ' points (' + (y.pts || 0) + ' in all). You helped the class ' + (y.help || 0) + ' times in the chase.'));
    else R.appendChild(clEl('p', null, 'You\'ll race in the next round.'));
    R.appendChild(clEl('p', null, fin ? 'Thanks for playing!' : 'The next chase starts soon.'));
    const bs = clEl('div', 'btns'); bs.appendChild(clBtn('Leave', () => clStuQuit(S))); R.appendChild(bs);
    return;
  }
  // a question
  const strip = clEl('div', 'strip'); strip.append(clEl('span', null, 'Escape!'), clEl('em', null, clStripTxt(S)));
  const bar = clEl('div', 'mbar'), bi = clEl('i'); bar.appendChild(bi); bi.style.width = Math.min(1, S.bar) * 100 + '%';
  const mon = clEl('div', 'mon'), mb = clEl('div'), mi = clEl('i'); mb.appendChild(mi); mon.append(clEl('b', null, 'Monster'), mb);
  R.append(strip, bar, mon); clStuStrip(S);
  const q = S.q;
  if (!q) { R.appendChild(clEl('p', null, 'No questions found for these settings.')); return; }
  R.appendChild(clEl('div', 'qlabel', (q.label || 'Question') + ' · ' + S.qi));
  R.appendChild(clEl('div', 'qprompt', q.prompt));
  if (q.pic) { const pc = clEl('div', 'qpic'); pc.appendChild(enPicEl(q.pic)); R.appendChild(pc); }
  if (q.big) R.appendChild(clEl('div', 'qprompt', q.big));
  const opts = clEl('div', 'qopts');
  q.opts.forEach((o, k) => {
    const b = clBtn(o.t != null ? o.t : '', () => clStuAnswer(S, k), o.pic ? 'pic' : '');
    if (o.pic) b.appendChild(enPicEl(o.pic)), b.setAttribute('aria-label', 'Picture ' + (k + 1));
    if (S.fb > 0) { b.disabled = true; if (k === q.ans) b.classList.add('right'); else if (k === S.pickK) b.classList.add('wrong'); }
    opts.appendChild(b);
  });
  R.appendChild(opts);
  const fb = clEl('div', 'fb' + (S.fb > 0 ? (S.ok ? ' ok' : ' no') : ''));
  if (S.fb > 0) fb.textContent = S.ok ? 'Right! +1 for the class!' : 'Not quite. It was “' + (q.answer || '') + '”. The monster got closer!';
  R.appendChild(fb);
  if (S.fb <= 0) setTimeout(() => { const b = R.querySelector('.qopts button'); if (b && S.scr === 'q' && !S.phone) b.focus({ preventScroll: true }); }, 20);
}
function clStuQuit(S) {
  clStuLeave(S); S.joined = false; S.ph = 'join'; S.scr = ''; S.err = '';
  if (S.phone) clStuRender(S); else clOff(true);
}

/* ---------- the test phone: a student's screen beside the teacher's view ---------- */
function clPhoneOn() {
  if (CL.phone || !CL.h) return;
  const S = clStuNew($('clPhoneRoot'), true); S.room = CL.h.room; CL.phone = { S };
  $('clPhone').hidden = false; clStuRender(S, true);
  if (CL.h.phase === 'lobby') clRenderLobby();
}
function clPhoneOff() {
  if (!CL.phone) return; const S = CL.phone.S; clStuLeave(S); CL.phone = null; $('clPhone').hidden = true;
  if (CL.h && CL.h.phase === 'lobby') clRenderLobby();
}

/* ---------- the frame (called by the game's frame instead of the race) ---------- */
function clUpdate(dt) {
  if (CL.role === 'host') clHostUpdate(dt);
  else if (CL.role === 'student') { clStuUpdate(CL.s, dt); clStuCam(dt); }
  else { menuCam(dt); updateConfetti(dt); } // the pick screen
  if (CL.phone) clStuUpdate(CL.phone.S, dt);
}
function clBackground(dt) { // the garage or racer screen is open on a student tab: keep listening to the game
  if (CL.role === 'student' && CL.s) clStuUpdate(CL.s, dt);
}

/* ---------- buttons and keys ---------- */
$('clHostBtn').onclick = () => clHostStart();
$('clJoinBtn').onclick = () => clJoinStart();
$('clPickBack').onclick = () => clOff(true);
$('clBack').onclick = () => clOff(true);
$('clBots').onclick = () => clAddBots(5);
$('clPhoneBtn').onclick = () => { if (CL.phone) clPhoneOff(); else clPhoneOn(); };
$('clPhoneX').onclick = () => clPhoneOff();
$('clTabBtn').onclick = () => { if (!CL.h) return; let w = null; try { w = window.open(location.href.split('#')[0].split('?')[0] + '?class=join&room=' + CL.h.room, '_blank'); } catch (e) { } if (!w) toast('Open this page in a new tab, pick Class Game, then Join, and type ' + CL.h.room + '.'); };
$('clStart').onclick = () => clStartGame();
$('clSkip').onclick = () => clSkip();
$('clEnd').onclick = () => clEndNow();
$('clResNext').onclick = () => clNextRound();
$('clResEnd').onclick = () => { if (CL.h && CL.h.phase === 'final') clToLobby(); else clEndNow(); };
on(window, 'keydown', e => {
  if (!CL.on || e.defaultPrevented || GAR.open || CS.open) return;
  if (e.code === 'Escape' && (CL.role === 'pick' || (CL.role === 'host' && CL.h && CL.h.phase === 'lobby'))) { clOff(true); e.preventDefault(); }
  if (CL.role === 'student' && CL.s && CL.s.scr === 'drive' && !(e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName || ''))) {
    const k = CL_KEYS[e.code]; if (k) { CL.s.inp[k] = 1; e.preventDefault(); } else if (e.code === 'KeyE' && !e.repeat) { clStuUse(CL.s); e.preventDefault(); }
  }
});
const CL_KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ShiftLeft: 'd', ShiftRight: 'd', Space: 'd' };
on(window, 'keyup', e => { const k = CL_KEYS[e.code]; if (k && CL.s) CL.s.inp[k] = 0; });
on(window, 'blur', () => { if (CL.s) CL.s.inp.l = CL.s.inp.r = CL.s.inp.d = 0; });
function clFromUrl() { // ?class=host, or ?class=join&room=1234 (how "Open a student tab" opens a tab)
  let p = null; try { p = new URLSearchParams(location.search); } catch (e) { return; }
  const c = p.get('class'); if (c !== 'host' && c !== 'join') return;
  setMode('race'); showClassPick();
  if (c === 'host') clHostStart(); else clJoinStart(p.get('room'));
}
const clState = () => {
  if (!CL.on) return null;
  if (CL.role === 'host') { const H = CL.h; return { role: 'host', room: H.room, phase: H.phase, round: H.round, rounds: H.cfg.rounds, students: clStuList().length, bar: H.bar, need: H.need, danger: H.danger, racing: H.inRace, caught: H.caught > 0, catches: H.catchN || 0 }; }
  if (CL.role === 'student') { const S = CL.s; return { role: 'student', room: S.room, phase: S.ph, joined: !!S.joined }; }
  return { role: CL.role };
};
if (window.__pinoTest) Object.defineProperties(window.__pinoTest, Object.getOwnPropertyDescriptors({ CL, CLASS_NET, CL_BAR, CL_POINTS, showClassPick, clHostStart, clJoinStart, clOff, clAddBots, clStartGame, clNextRound, clSkip, clEndNow, clToLobby, clPhoneOn, clPhoneOff, clStuList, clStuAnswer, clStuJoin, clWithQ, clNextQ, clQcfgOk, clMakeMonster, clFreeMonster, clState, clLoadTrack, clStuRender, clFromUrl, clCatch, clUnits, clNhSrc, CL_GRADE, clRaceEnd, clOnFinish, clStuInput, clStuUse, clStuDrive, CL_GAP, giveItem, SFX, get racers() { return racers; }, get live() { return live; }, get boxes() { return boxes; }, get kart() { return kart; }, get scene() { return scene; } }));
