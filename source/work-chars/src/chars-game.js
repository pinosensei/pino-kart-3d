/* =========================================================
   CHARACTERS IN THE GAME (phase 7)
   Your chosen racer sits in your kart; the seven rivals get their new looks.
   The choice is saved in this browser only, under pinoKart.chars.v1. It is a
   look, not a stat: it never changes speed, handling or items, and it never
   touches NH Interactive student data.
   ========================================================= */
const CHAR_KEY = 'pinoKart.chars.v1';
const CharStore = Object.freeze({
  read() { try { const v = JSON.parse(localStorage.getItem(CHAR_KEY)); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } },
  write(v) { try { localStorage.setItem(CHAR_KEY, JSON.stringify(v)); return true; } catch (e) { return false; } }
});
const CHAR_SAVED = CharStore.read();
let myCharId = CHAR_SAVED && CHAR_BY[CHAR_SAVED.selected] ? CHAR_SAVED.selected : DEFAULT_CHAR;
// who you may pick: every starter is free for now. Later the dashboard can pass an
// inventory (bought, seasonal or limited characters) through the host bridge.
const charOwned = def => !!def && (def.tier === 'starter' || (CHAR_SAVED && Array.isArray(CHAR_SAVED.owned) && CHAR_SAVED.owned.includes(def.id)));
function saveCharChoice(id) {
  const prev = CharStore.read() || {};
  return CharStore.write({ v: 1, selected: id, owned: Array.isArray(prev.owned) ? prev.owned : [], updated: new Date().toISOString() });
}
const rivalDef = name => { const R = RIVAL_LOOKS[name]; return R ? { id: 'rival-' + name.toLowerCase(), name, kind: R.kind, tag: R.tag, look: R.look } : CHAR_BY[DEFAULT_CHAR]; };

// the old one-piece driver is retired; your character sits on the seat instead
driver.visible = false;
const charSlot = new THREE.Group(); charSlot.name = 'character'; charSlot.position.copy(CH_SEAT); chassis.add(charSlot);
let myChar = null;
const CHP = { boosting: false, next: null };
function setPlayerChar(id) {
  const def = CHAR_BY[id] || CHAR_BY[DEFAULT_CHAR];
  if (myChar && myChar.id === def.id) return myChar;
  if (myChar) { const old = new Set(myChar.mats); player.mats = player.mats.filter(m => !old.has(m)); myChar.dispose(); }
  myChar = makeCharacter(def, 'full'); charSlot.add(myChar.root); myCharId = def.id;
  player.mats.push(...myChar.mats); player.charName = def.name;
  if (typeof updateCharUI === 'function') updateCharUI();
  return myChar;
}

const charOf = r => r === player ? myChar : r && r.char;
function charLater(C, loop, secs) { if (C) C.next = { loop, at: t + secs }; }
function charsReset() {
  for (const C of [myChar, ...aiRacers.map(r => r.char)]) if (C) { charLoop(C, null); C.an.act = null; C.next = null; }
  CHP.boosting = false;
}
function charHit(r) { const C = charOf(r); if (C) { charPlay(C, 'hit'); C.next = null; } }
// your racer: called every frame from updateKart
function playerCharTick(dt) {
  if (!myChar) return;
  const sp = Math.min(1, Math.abs(K.speed) / MAXS), drv = driving() && !PODIUM, bo = Math.min(1, K.boostAmt || 0);
  if (drv && bo > .45 && !CHP.boosting) { CHP.boosting = true; if (!myChar.an.act) charPlay(myChar, 'turbo'); } else if (bo < .2) CHP.boosting = false;
  if (myChar.next && t >= myChar.next.at) { charLoop(myChar, myChar.next.loop); myChar.next = null; }
  charUpdate(myChar, dt, drv ? { steer: K.steer, drift: K.drift || 0, boost: bo, speed: sp, driving: true } : { steer: mode === 'preview' ? K.steer * .6 : 0 });
}
// rivals while racing: called from poseAI (only when close enough to see them)
function aiCharTick(r, dt, dCam) {
  const C = r.char; if (!C) return;
  if (dCam > (isFast() ? 30 : 44) || !r.obj.visible) return;
  r.charT = t;
  if (C.next && t >= C.next.at) { charLoop(C, C.next.loop); C.next = null; }
  const s = r.s, sp = Math.min(1, Math.abs(s.speed) / MAXS);
  charUpdate(C, dt, r.done ? { speed: sp * .3 } : { steer: s.steer * .55, drift: s.drift || 0, boost: Math.min(1, s.boost || 0), speed: sp, driving: true });
}
// rivals in screens where poseAI does not run (results, podium): idle and celebrate
function charsAfter(dt) {
  for (const r of aiRacers) {
    const C = r.char; if (!C || r.charT === t || !r.obj.visible) continue;
    if (camera.position.distanceTo(r.obj.position) > 44) continue;
    if (C.next && t >= C.next.at) { charLoop(C, C.next.loop); C.next = null; }
    charUpdate(C, dt, {});
  }
}
function charsOnFinish(r) {
  const C = charOf(r); if (!C) return;
  if (r.isPlayer) { if (r.place <= 3) { charLoop(C, 'victory'); charPlay(C, 'cheer'); } else { charLoop(C, 'sad'); charLater(C, 'clap', 2.6); } }
  else if (r.place <= 3) charLoop(C, 'victory'); else charLoop(C, 'clap');
}
function charsIntro() { // a little wave on the start grid
  charsReset();
  if (myChar) setTimeout(() => { if (myChar && race.state === 'intro') charPlay(myChar, 'wave'); }, 350);
  aiRacers.forEach((r, k) => { if (r.char && k % 2 === 0) setTimeout(() => { if (r.char && race.state === 'intro') charPlay(r.char, 'wave'); }, 500 + k * 120); });
}

/* ---------- character selection screen ---------- */
const CS = { open: false, built: false, view: myCharId, pick: myCharId, yaw: -.35, vy: 0, idle: 0, drag: null, scene: null, cam: null, pivot: null, C: null, kart: null, kartOwn: [], inKart: false, move: null, moveT: 0,
  pics: {}, queue: [myCharId], pScene: null, pCam: null, pC: null, closeT: 0, tiles: [] };
const CS_MOVES = [
  { id: 'wave', label: 'Wave' }, { id: 'celebrate', label: 'Cheer' }, { id: 'victory', label: 'Victory' }, { id: 'sad', label: 'Aww' }, { id: 'hit', label: 'Ouch' },
  { id: 'drive', label: 'Steer', kart: true }, { id: 'drift', label: 'Drift', kart: true }, { id: 'turbo', label: 'Turbo', kart: true }
];
const csCol = (hex, l) => new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), l);
function csBuildScene() {
  if (CS.scene) return;
  const S0 = new THREE.Scene(); S0.environment = scene.environment; S0.background = new THREE.Color('#cfeaff');
  S0.add(new THREE.HemisphereLight('#ffffff', '#8fb6d8', 1.6));
  const key = new THREE.DirectionalLight('#fff4e0', 2.3); key.position.set(3, 6, 5); S0.add(key);
  const rim = new THREE.DirectionalLight('#bfe0ff', 1.2); rim.position.set(-4, 3, -4); S0.add(rim);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#e9f6ff' })); S0.add(floor);
  CS.table = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, .22, 48), std('#ffffff', { roughness: .45 })); CS.table.position.y = .11; S0.add(CS.table);
  CS.ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, .05, 8, 64).rotateX(Math.PI / 2), std('#ffffff', { roughness: .3 })); CS.ring.position.y = .2; S0.add(CS.ring);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: .5 })); sh.position.y = .225; S0.add(sh); CS.shadow = sh;
  CS.pivot = new THREE.Group(); CS.pivot.position.y = .22; S0.add(CS.pivot);
  CS.cam = new THREE.PerspectiveCamera(30, 1, .1, 60);
  CS.scene = S0;
  // portrait studio (one character at a time, drawn into a small corner of the canvas)
  const P1 = new THREE.Scene(); P1.environment = scene.environment;
  P1.add(new THREE.HemisphereLight('#ffffff', '#9fb8d0', 1.7));
  const k2 = new THREE.DirectionalLight('#fff4e0', 2.2); k2.position.set(2, 3, 5); P1.add(k2);
  CS.pScene = P1; CS.pCam = new THREE.PerspectiveCamera(24, 1, .1, 20); CS.pCam.position.set(.35, 1.5, 3.0); CS.pCam.lookAt(0, 1.36, 0);
}
// a simple copy of your kart (no driver) for the in-kart moves
function csBuildKart() {
  if (CS.kart) return CS.kart;
  const T0 = kartTemplate(), own = CS.kartOwn, pal = T0.roles.map(k => k === 'tire' ? new THREE.Color('#2e313c') : k === 'rim' ? new THREE.Color('#eef1f6') : k && k.color ? k.color.clone() : new THREE.Color('#ffffff'));
  const geo = part => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', part.g.attributes.position); g.setAttribute('normal', part.g.attributes.normal);
    if (part.rid) { const a = new Float32Array(part.rid.length * 3); for (let k = 0; k < part.rid.length; k++) { const c = pal[part.rid[k]]; a[k * 3] = c.r; a[k * 3 + 1] = c.g; a[k * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    g.boundingSphere = part.g.boundingSphere; own.push(g); return g;
  };
  const mats = { paint: std('#' + paint.color.getHexString(), { roughness: .3, metalness: .12 }), rest: std('#ffffff', { vertexColors: true, roughness: .55, metalness: .05 }), metal: std('#ffffff', { vertexColors: true, roughness: .18, metalness: .9 }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  own.push(...Object.values(mats));
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  for (const [p, m] of [[T0.paint, mats.paint], [T0.rest, mats.rest], [T0.metal, mats.metal], [T0.glow, mats.glow]]) body.add(new THREE.Mesh(geo(p), m));
  CS.wheels = [];
  const wf = geo(T0.wheelF);
  for (const x of [.96, -.96]) { const pv = new THREE.Group(); pv.position.set(x, .4, 1.05); const w = new THREE.Mesh(wf, mats.rest); pv.add(w); g.add(pv); CS.wheels.push({ pv, w, r: .4, front: true }); }
  { const pv = new THREE.Group(); pv.position.set(0, .48, -.95); const w = new THREE.Mesh(geo(T0.wheelR), mats.rest); pv.add(w); g.add(pv); CS.wheels.push({ pv, w, r: .48 }); }
  CS.kartBody = body; CS.seat = new THREE.Group(); CS.seat.position.copy(CH_SEAT); body.add(CS.seat);
  g.scale.setScalar(.8); g.visible = false; CS.pivot.add(g); CS.kart = g; return g;
}
function csShow(id) {
  const def = CHAR_BY[id]; if (!def) return;
  CS.view = id;
  if (CS.C) CS.C.dispose();
  CS.C = makeCharacter(def, 'full', { seated: CS.inKart }); (CS.inKart ? CS.seat : CS.pivot).add(CS.C.root);
  CS.table.material.color.copy(csCol(def.color, .25)); CS.ring.material.color.set(def.color); CS.scene.background.copy(csCol(def.color, .78));
  $('csName').textContent = def.name; $('csTag').textContent = def.tag; $('csBio').textContent = def.bio; $('csLine').textContent = '“' + def.line + '”';
  CS.tiles.forEach(b => { const on = b.dataset.id === id; b.classList.toggle('view', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  csButtons();
}
function csButtons() {
  const def = CHAR_BY[CS.view], picked = CS.pick === CS.view;
  $('csSelect').textContent = picked ? 'Selected ✓' : 'Select ' + def.name; $('csSelect').classList.toggle('done', picked);
  $('csConfirm').textContent = 'Race as ' + CHAR_BY[CS.pick].name;
  CS.tiles.forEach(b => b.classList.toggle('pick', b.dataset.id === CS.pick));
}
function csSetKart(on) {
  if (on === CS.inKart) return;
  CS.inKart = on; csBuildKart(); CS.kart.visible = on; CS.table.visible = CS.ring.visible = CS.shadow.visible = !on;
  if (CS.C) { CS.C.seated = on; (on ? CS.seat : CS.pivot).add(CS.C.root); charLoop(CS.C, null); CS.C.an.act = null; }
}
function csMove(id) {
  const m = CS_MOVES.find(x => x.id === id); if (!m || !CS.C) return;
  csSetKart(!!m.kart); CS.move = id; CS.moveT = 0; const C = CS.C;
  charLoop(C, null); C.an.act = null;
  if (id === 'wave' || id === 'celebrate' || id === 'hit') charPlay(C, id);
  else if (id === 'victory' || id === 'sad') charLoop(C, id);
  else if (id === 'drive') charLoop(C, 'drivedemo');
  else if (id === 'turbo') { charPlay(C, 'turbo'); SFX.play('nitro', .5); }
  if (id === 'celebrate') SFX.play('cheer', .7); else if (id === 'hit') SFX.play('boing', .6); else if (id === 'victory') SFX.play('lap', .7);
  document.querySelectorAll('#csMoves button').forEach(b => b.classList.toggle('on', b.dataset.m === id));
  CS.idle = 0;
}
function csView(id, quiet) {
  if (!CHAR_BY[id] || (CS.view === id && CS.C)) return;
  const kart = CS.inKart; csShow(id);
  if (kart) { CS.inKart = false; csSetKart(true); csMove(CS.move || 'drive'); }
  else { CS.move = null; document.querySelectorAll('#csMoves button').forEach(b => b.classList.remove('on')); if (!quiet) charPlay(CS.C, 'wave'); }
  if (!quiet) SFX.play('pick');
}
function csSelect() {
  if (CS.pick === CS.view) return;
  CS.pick = CS.view; csButtons(); csSetKart(false); charPlay(CS.C, 'celebrate'); SFX.play('select');
  document.querySelectorAll('#csMoves button').forEach(b => b.classList.remove('on')); CS.move = null;
}
function csConfirm() {
  const id = CS.pick, def = CHAR_BY[id]; if (!charOwned(def)) return;
  saveCharChoice(id); setPlayerChar(id); SFX.play('confirm');
  toast('You are racing as ' + def.name + '!'); logEvent({ type: 'character', id });
  csClose();
}
function canPickChar() { return !PODIUM && !(mode === 'race' && race.state !== 'off' && race.state !== 'menu'); }
function openCharSelect() {
  if (CS.open) return true;
  if (!canPickChar()) { toast('You can change your racer between races.'); return false; }
  csBuildScene(); csBuildTiles();
  CS.open = true; CS.pick = myCharId; CS.yaw = -.35; CS.vy = 0; CS.idle = 0; CS.inKart = false; if (CS.kart) CS.kart.visible = false;
  CS.table.visible = CS.ring.visible = CS.shadow.visible = true; CS.move = null;
  for (const c of CHARS) if (!CS.pics[c.id] && !CS.queue.includes(c.id)) CS.queue.push(c.id);
  if (CS.C) { CS.C.dispose(); CS.C = null; }
  csShow(myCharId); charPlay(CS.C, 'wave');
  document.querySelectorAll('#csMoves button').forEach(b => b.classList.remove('on'));
  $('charSel').hidden = false; SFX.engineOff(); document.body.classList.add('csopen');
  for (const k in input) if (typeof input[k] === 'boolean') input[k] = false;
  setTimeout(() => { const b = CS.tiles.find(x => x.dataset.id === CS.view); if (b && CS.open) b.focus({ preventScroll: true }); }, 30);
  return true;
}
function csClose() {
  if (!CS.open) return;
  CS.open = false; $('charSel').hidden = true; document.body.classList.remove('csopen');
  if (CS.C) { CS.C.dispose(); CS.C = null; }
  renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight);
  clock.getDelta(); canvas.focus({ preventScroll: true });
}
function csFree() { // gives the studio's memory back (also called on exit)
  if (CS.C) { CS.C.dispose(); CS.C = null; }
  if (CS.pC) { CS.pC.dispose(); CS.pC = null; }
  for (const o of CS.kartOwn) o.dispose(); CS.kartOwn.length = 0; if (CS.kart && CS.kart.parent) CS.kart.parent.remove(CS.kart); CS.kart = null;
  if (CS.scene) { CS.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); CS.scene = null; }
  if (CS.pScene) { CS.pScene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); CS.pScene = null; }
}
// portraits: drawn one per frame into the bottom-left corner, copied out straight away, then painted over by the normal frame
const CS_PIC = 112;
function csPortraitStep() {
  if (!CS.queue.length || !renderer.getContext) return;
  const id = CS.queue.shift(), def = CHAR_BY[id]; if (!def || CS.pics[id]) return;
  csBuildScene();
  const C = makeCharacter(def, 'full', { seated: false }); CS.pScene.add(C.root); C.root.rotation.y = -.25;
  C.an.blink = 9; charUpdate(C, .016, {}); C.pose.mS = 1.35; charApply(C, C.pose, 0);
  CS.pScene.background = csCol(def.color, .55);
  const pr = renderer.getPixelRatio(), cnv = renderer.domElement, px = Math.round(CS_PIC * pr);
  renderer.setScissorTest(true); renderer.setViewport(0, 0, CS_PIC, CS_PIC); renderer.setScissor(0, 0, CS_PIC, CS_PIC);
  CS.pCam.aspect = 1; CS.pCam.updateProjectionMatrix();
  renderer.render(CS.pScene, CS.pCam);
  const pic = document.createElement('canvas'); pic.width = pic.height = 160;
  const g = pic.getContext('2d'); if (g && cnv.height) g.drawImage(cnv, 0, cnv.height - px, px, px, 0, 0, 160, 160);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight);
  C.dispose(); CS.pics[id] = pic; csPaintPic(id);
}
function csPaintPic(id) {
  const pic = CS.pics[id]; if (!pic) return;
  const draw = c => { if (!c) return; const g = c.getContext('2d'); if (g) { g.clearRect(0, 0, c.width, c.height); g.drawImage(pic, 0, 0, c.width, c.height); } };
  CS.tiles.forEach(b => { if (b.dataset.id === id) draw(b.querySelector('canvas')); });
  if (id === myCharId) for (const k of ['cBtnPic', 'mmCharPic', 'rmCharPic']) draw($(k));
}
function csBuildTiles() {
  if (CS.built) return; CS.built = true;
  const grid = $('csGrid'); grid.innerHTML = '';
  for (const def of CHARS) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'cst'; b.dataset.id = def.id; b.setAttribute('role', 'option'); b.style.setProperty('--cc', def.color);
    b.innerHTML = '<canvas width="160" height="160" aria-hidden="true"></canvas><b>' + esc(def.name) + '</b><span class="ok" aria-hidden="true">✓</span>';
    b.setAttribute('aria-label', def.name + ', ' + def.tag);
    on(b, 'click', () => csView(def.id)); on(b, 'dblclick', () => { csView(def.id, true); csSelect(); });
    grid.appendChild(b); CS.tiles.push(b);
  }
  for (const s of CHAR_SLOTS) {
    const d = document.createElement('button'); d.type = 'button'; d.className = 'cst lock'; d.setAttribute('aria-disabled', 'true'); d.tabIndex = -1;
    d.innerHTML = '<span class="lk" aria-hidden="true">' + ({ paw: '🐾', snow: '❄', star: '★', coin: '●' }[s.icon] || '?') + '</span><b>Coming soon</b><small>' + esc(s.label) + '</small>';
    on(d, 'click', () => toast(s.label + ' are coming soon.')); grid.appendChild(d);
  }
  for (const id in CS.pics) csPaintPic(id);
  const mv = $('csMoves'); mv.innerHTML = '';
  for (const m of CS_MOVES) { const b = document.createElement('button'); b.type = 'button'; b.dataset.m = m.id; b.textContent = m.label; if (m.kart) b.classList.add('k'); on(b, 'click', () => csMove(m.id)); mv.appendChild(b); }
}
const _csI = {};
function csFrame(dt) {
  const st = $('csStage'), r = st.getBoundingClientRect(), H = innerHeight;
  if (!CS.drag) { CS.idle += dt; if (CS.idle > 3) CS.vy += (.35 - CS.vy) * Math.min(1, dt * 1.5); else CS.vy *= Math.exp(-dt * 3); CS.yaw += CS.vy * dt; }
  CS.pivot.rotation.y = CS.yaw;
  const C = CS.C;
  if (C) {
    CS.moveT += dt; const mt = CS.moveT, I = _csI; for (const k in I) delete I[k];
    if (CS.inKart) {
      I.driving = true; I.speed = .8;
      if (CS.move === 'drift') { const sg = Math.sin(mt * .9) >= 0 ? 1 : -1; I.steer = .75 * sg; I.drift = sg; I.speed = 1; }
      else if (CS.move === 'turbo') { I.boost = mt < 2.2 ? 1 : 0; I.speed = 1; if (mt > 2.6) { CS.moveT = 0; charPlay(C, 'turbo'); } }
      for (const w of CS.wheels) { w.w.rotation.x += dt * (I.boost ? 26 : 16); if (w.front) w.pv.rotation.y = (CS.move === 'drift' ? -(I.drift || 0) * .3 : C.an.sm.steer * .42); }
      CS.kartBody.rotation.z = (C.an.sm.steer * .07 + C.an.sm.drift * .06); CS.kartBody.position.y = .01 * Math.sin(t * 38);
      CS.kart.rotation.y = CS.move === 'drift' ? C.an.sm.drift * .35 : 0;
    }
    charUpdate(C, dt, I);
  }
  // camera framing: standing shows the whole body, the kart needs a wider view
  const k = CS.inKart ? 1 : 0; CS.camK = (CS.camK === undefined ? k : CS.camK + (k - CS.camK) * Math.min(1, dt * 4));
  const ck = CS.camK, w = Math.max(1, r.width), h = Math.max(1, r.height), asp = w / h, fit = asp < .75 ? .75 / asp : 1;
  CS.cam.aspect = asp; CS.cam.position.set(0, 1.55 + ck * .6, (5.4 + ck * 2.4) * fit); CS.cam.lookAt(0, 1.0 + ck * -.1, 0); CS.cam.updateProjectionMatrix();
  csPortraitStep();
  renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight); renderer.setClearColor('#ffffff', 1); renderer.clear();
  if (w > 2 && h > 2) {
    renderer.setScissorTest(true); renderer.setViewport(r.left, H - r.bottom, w, h); renderer.setScissor(r.left, H - r.bottom, w, h);
    renderer.render(CS.scene, CS.cam);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight);
  }
}
function updateCharUI() {
  const def = CHAR_BY[myCharId]; if (!def) return;
  const set = (id, v) => { const e = $(id); if (e) e.textContent = v; };
  set('cBtnName', def.name); set('mmCharName', def.name); set('mmCharTag', def.tag + ' · tap to change'); set('rmCharName', def.name); set('rmCharTag', def.tag);
  const rb = $('roster') && $('roster').querySelector('div b'); if (rb) rb.textContent = 'You (' + def.name + ')';
  if (CS.pics[myCharId]) csPaintPic(myCharId); else if (!CS.queue.includes(myCharId)) CS.queue.unshift(myCharId);
}
// stage: drag (mouse or finger) to turn the racer around
{
  const st = $('csStage');
  on(st, 'pointerdown', e => { if (e.target !== st) return; CS.drag = { x: e.clientX, t: performance.now() }; CS.vy = 0; CS.idle = 0; try { st.setPointerCapture(e.pointerId); } catch (_) { } });
  on(st, 'pointermove', e => { if (!CS.drag) return; const dx = e.clientX - CS.drag.x, now = performance.now(), ddt = Math.max(1, now - CS.drag.t) / 1000; CS.yaw += dx * .012; CS.vy = dx * .012 / ddt * .5; CS.drag.x = e.clientX; CS.drag.t = now; });
  const up = () => { CS.drag = null; CS.idle = 0; }; on(st, 'pointerup', up); on(st, 'pointercancel', up);
  on($('csRotL'), 'click', () => { CS.vy = -4; CS.idle = 0; }); on($('csRotR'), 'click', () => { CS.vy = 4; CS.idle = 0; });
  on($('csSelect'), 'click', csSelect); on($('csConfirm'), 'click', csConfirm); on($('csClose'), 'click', csClose);
  for (const id of ['cBtn', 'mmCharBtn', 'rmCharBtn']) { const b = $(id); if (b) on(b, 'click', openCharSelect); }
  // keyboard: arrows move between racers, Enter selects, Escape goes back. Other game keys wait while this screen is open.
  on(window, 'keydown', e => {
    if (!CS.open) return;
    if (e.stopPropagation) e.stopPropagation();
    if (e.code === 'Escape') { e.preventDefault(); csClose(); return; }
    const inGrid = e.target && e.target.classList && e.target.classList.contains('cst');
    if (inGrid && /^Arrow/.test(e.code)) {
      e.preventDefault();
      const i = CS.tiles.indexOf(e.target), cols = Math.max(1, Math.round($('csGrid').clientWidth / Math.max(1, e.target.offsetWidth + 8)));
      const n = e.code === 'ArrowRight' ? i + 1 : e.code === 'ArrowLeft' ? i - 1 : e.code === 'ArrowDown' ? i + cols : i - cols;
      const b = CS.tiles[Math.max(0, Math.min(CS.tiles.length - 1, n))]; if (b) { b.focus(); csView(b.dataset.id); }
    } else if (!inGrid && (e.code === 'ArrowLeft' || e.code === 'ArrowRight') && e.target === $('csStage')) { CS.vy = e.code === 'ArrowLeft' ? -4 : 4; CS.idle = 0; }
  }, true);
}
setPlayerChar(myCharId);
updateCharUI();
