/* =========================================================
   PHASE 8: KART GARAGE
   Your kart is built from parts (body, wheels, spoiler, paint, decal,
   exhaust, underglow). Only the body changes how it drives; every
   other part is for looks. The choice is saved in this browser under
   pinoKart.garage.v1 and never sent anywhere.
   ========================================================= */
const GarageStore = Object.freeze({
  KEY: 'pinoKart.garage.v1',
  read() { try { const v = JSON.parse(localStorage.getItem(this.KEY) || 'null'); return v && v.v === 1 && typeof v === 'object' ? v : null; } catch (e) { return null; } },
  write(o) { try { localStorage.setItem(this.KEY, JSON.stringify(o)); return true; } catch (e) { return false; } },
  drop() { try { localStorage.removeItem(this.KEY); } catch (e) { } }
});
const GARAGE_SAVED = GarageStore.read();
let myKart = kartCfg(GARAGE_SAVED && GARAGE_SAVED.equipped);
// shop preparation: what this device owns. In this test build every part is free (GARAGE_ALL_FREE),
// so nothing is ever bought or paid for, and no coins are taken.
const garageOwned = new Set(GARAGE_SAVED && Array.isArray(GARAGE_SAVED.owned) ? GARAGE_SAVED.owned.filter(id => KART_ITEM[id]) : []);
const kartItemOwned = it => !!it && (GARAGE_ALL_FREE || (it.tier === 'starter' && !it.price) || garageOwned.has(it.id));
function saveKart() { return GarageStore.write({ v: 1, equipped: { ...myKart }, owned: [...garageOwned], updated: new Date().toISOString() }); }

/* ---------- materials for your kart ---------- */
const KMAT = {
  trim: std('#ffc531', { roughness: .38, metalness: .05 }),
  tip: new THREE.MeshStandardMaterial({ color: '#eef2f7', roughness: .14, metalness: 1, side: THREE.DoubleSide }),
  neon: new THREE.MeshBasicMaterial({ color: '#5ee6ff', toneMapped: false }),
  white: std('#ffffff', { roughness: .35 }),
  gold: std('#f5c542', { roughness: .25, metalness: .8 })
};
const kRoleMat = role => role === 'paint' ? paint : KMAT[role] || MAT[role] || MAT.dark;
// decals are drawn on the paint by a small addition to its shader (one picture, mapped by the 'duv' coordinates)
const DECAL = { map: { value: canvasTex(4, 4, () => { }) }, on: { value: 0 }, id: 'decal-none' };
paint.onBeforeCompile = sh => {
  sh.uniforms.decalMap = DECAL.map; sh.uniforms.decalOn = DECAL.on;
  sh.vertexShader = 'attribute vec2 duv;\nvarying vec2 vDuv;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vDuv = duv;');
  sh.fragmentShader = 'uniform sampler2D decalMap;\nuniform float decalOn;\nvarying vec2 vDuv;\n' + sh.fragmentShader.replace('#include <color_fragment>',
    '#include <color_fragment>\n  if (decalOn > 0.001 && vDuv.x >= 0.0) { vec4 dk = texture2D(decalMap, vDuv); diffuseColor.rgb = mix(diffuseColor.rgb, dk.rgb, dk.a * decalOn); }');
};
paint.customProgramCacheKey = () => 'pino-decal';

/* ---------- the ten decal designs (original, no text) ---------- */
function decalDraw(id) {
  return canvasTex(1024, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.lineJoin = 'round'; g.lineCap = 'round';
    let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const side = fn => { g.save(); g.beginPath(); g.rect(4, 4, 504, 504); g.clip(); fn(0, 512); g.restore(); }; // front of the kart is on the right
    const top = fn => { g.save(); g.beginPath(); g.rect(516, 4, 504, 504); g.clip(); g.translate(512, 0); fn(0, 512); g.restore(); };
    const star = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr2 = k % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } g.closePath(); g.fill(); };
    const heart = (x, y, s, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, y + s * .9); g.bezierCurveTo(x - s * 1.4, y, x - s * .7, y - s, x, y - s * .35); g.bezierCurveTo(x + s * .7, y - s, x + s * 1.4, y, x, y + s * .9); g.fill(); };
    const flower = (x, y, s, rot) => { g.fillStyle = '#ffb3cf'; for (let k = 0; k < 5; k++) { const a = rot + k * Math.PI * 2 / 5; g.beginPath(); g.ellipse(x + Math.cos(a) * s * .55, y + Math.sin(a) * s * .55, s * .5, s * .34, a, 0, Math.PI * 2); g.fill(); } g.fillStyle = '#fff2a8'; g.beginPath(); g.arc(x, y, s * .24, 0, Math.PI * 2); g.fill(); };
    const paw = (x, y, s, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y + s * .25, s * .5, s * .42, 0, 0, Math.PI * 2); g.fill(); for (const [dx, dy] of [[-.5, -.35], [-.18, -.62], [.18, -.62], [.5, -.35]]) { g.beginPath(); g.ellipse(x + dx * s, y + dy * s, s * .17, s * .22, 0, 0, Math.PI * 2); g.fill(); } };
    const flames = (len, y0, y1) => { // tongues of fire from the front (right) toward the back
      for (const [col, k] of [['#ff6a1a', 1], ['#ffd23f', .62]]) {
        g.fillStyle = col; g.beginPath(); g.moveTo(512, y0 + (1 - k) * (y1 - y0) / 2);
        const n = 5, hh = (y1 - y0) * k, top0 = y0 + (1 - k) * (y1 - y0) / 2;
        for (let i = 0; i <= n; i++) { const yy = top0 + hh * i / n, tip = 512 - len * k * (.55 + .45 * Math.sin(i * 2.1 + 1)); g.quadraticCurveTo(tip + 90, yy - hh / n * .5, tip, yy); g.quadraticCurveTo(tip + 70, yy + hh / n * .15, 512 - 40, yy + hh / n * .5); }
        g.lineTo(512, top0 + hh); g.closePath(); g.fill();
      }
    };
    if (id === 'decal-flames') { side(() => flames(360, 170, 420)); top(() => flames(300, 130, 382)); }
    else if (id === 'decal-stars') { for (let k = 0; k < 16; k++) { const x = 30 + R() * 450, y = 140 + R() * 300, r = 14 + R() * 22; side(() => star(x, y, r, k % 3 ? '#ffffff' : '#ffe066')); top(() => star(x, 60 + R() * 390, r, k % 3 ? '#ffffff' : '#ffe066')); } }
    else if (id === 'decal-bolt') {
      const bolt = (y, s) => { g.beginPath(); const P2 = [[490, -1], [330, .5], [300, -.2], [120, 1.1], [200, .15], [230, .7], [470, -.9]]; P2.forEach(([x, f], i) => i ? g.lineTo(x, y + f * s) : g.moveTo(x, y + f * s)); g.closePath(); g.fillStyle = '#ffe14d'; g.fill(); g.lineWidth = 10; g.strokeStyle = '#2a2f3d'; g.stroke(); };
      side(() => bolt(300, 60)); top(() => bolt(256, 55));
    }
    else if (id === 'decal-stripes') {
      side(() => { g.fillStyle = '#ffffff'; g.fillRect(0, 250, 512, 26); g.fillRect(0, 300, 512, 26); });
      top(() => { g.fillStyle = '#ffffff'; g.fillRect(0, 186, 512, 46); g.fillRect(0, 280, 512, 46); });
    }
    else if (id === 'decal-checker') {
      const ch = (x0, y0, cols, rows, s) => { for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { g.fillStyle = (i + j) % 2 ? '#ffffff' : '#1d2130'; g.fillRect(x0 + i * s, y0 + j * s, s, s); } };
      side(() => ch(20, 230, 8, 3, 34)); top(() => ch(10, 154, 6, 6, 34));
    }
    else if (id === 'decal-hearts') { for (let k = 0; k < 12; k++) { const x = 40 + R() * 430, s = 18 + R() * 20; side(() => heart(x, 160 + R() * 250, s, k % 2 ? '#ffffff' : '#ff7ab8')); top(() => heart(x, 80 + R() * 350, s, k % 2 ? '#ffffff' : '#ff7ab8')); } }
    else if (id === 'decal-sakura') { for (let k = 0; k < 10; k++) { const x = 40 + R() * 430, s = 26 + R() * 22, rot = R() * 3; side(() => flower(x, 170 + R() * 230, s, rot)); top(() => flower(x, 80 + R() * 350, s, rot)); } }
    else if (id === 'decal-paws') { for (let k = 0; k < 6; k++) { side(() => paw(470 - k * 78, k % 2 ? 250 : 320, 30, '#2a2f3d')); top(() => paw(470 - k * 78, k % 2 ? 210 : 300, 32, '#2a2f3d')); } }
    else if (id === 'decal-waves') {
      const waves = (y0, n) => { for (let j = 0; j < n; j++) { g.strokeStyle = j % 2 ? '#bfe9ff' : '#ffffff'; g.lineWidth = 16; g.beginPath(); for (let x = -20; x <= 540; x += 8) g.lineTo(x, y0 + j * 34 + Math.sin(x / 38 + j) * 14); g.stroke(); } };
      side(() => waves(300, 4)); top(() => waves(150, 7));
    }
    else if (id === 'decal-tiger') {
      const stripe = (x, y0, y1, wd) => { g.fillStyle = '#1d1f26'; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + wd, y0 + (y1 - y0) * .35); g.lineTo(x + wd * .2, y0 + (y1 - y0) * .55); g.lineTo(x + wd * .9, y1); g.lineTo(x - wd * .5, y0 + (y1 - y0) * .6); g.lineTo(x + wd * .1, y0 + (y1 - y0) * .4); g.closePath(); g.fill(); };
      for (let k = 0; k < 7; k++) { side(() => stripe(40 + k * 66, 150, 440, 26)); top(() => { stripe(40 + k * 66, 10, 200, 24); stripe(40 + k * 66, 502, 312, 24); }); }
    }
  }, { srgb: true });
}
function setDecal(id) {
  if (DECAL.id === id && DECAL.map.value) return;
  const old = DECAL.map.value; DECAL.id = id;
  DECAL.map.value = id === 'decal-none' ? canvasTex(4, 4, () => { }) : decalDraw(id);
  DECAL.map.value.wrapS = DECAL.map.value.wrapT = THREE.ClampToEdgeWrapping; DECAL.map.value.anisotropy = 4;
  if (old) old.dispose(); DECAL.on.value = id === 'decal-none' ? 0 : 1;
}

/* ---------- putting the parts on your kart ---------- */
const GK = { root: null, sp: null, wheelGeos: [], under: null, underMat: null, cfg: null, ex: KART_EXHAUSTS[0], glowCol: null, sparkAcc: 0, puffCol: new THREE.Color('#ffffff'), demo: 0 };
const I4 = new THREE.Matrix4();
for (const w of wheels) w.side = Math.sign(w.pivot.position.x) || 1;
function kMeshes(entries, parent, matFor, decal) {
  const by = new Map();
  for (const e of entries) { if (!by.has(e.role)) by.set(e.role, []); by.get(e.role).push(e); }
  for (const [role, es] of by) {
    let g;
    if (role === 'paint' && decal) {
      const dec = es.filter(e => e.decal), plain = es.filter(e => !e.decal), parts = [];
      if (dec.length) parts.push(kbDecalUV(kbMerge(dec, ['position', 'normal'])));
      if (plain.length) parts.push(kbNoDecal(kbMerge(plain, ['position', 'normal'])));
      g = parts.length > 1 ? mergeGeometries(parts) : parts[0]; if (parts.length > 1) parts.forEach(x => x.dispose()); g.computeBoundingSphere();
    } else g = kbMerge(es, role === 'tire' ? ['position', 'normal', 'uv'] : ['position', 'normal']);
    const m = new THREE.Mesh(g, matFor(role)); m.castShadow = m.receiveShadow = true; m.userData.role = role; parent.add(m);
  }
}
const kFree = grp => { if (!grp) return; grp.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); if (grp.parent) grp.parent.remove(grp); };
let kFirst = true;
function kBuildBody(cfg) {
  if (kFirst) { // the original single-piece kart body makes way for the part system
    kFirst = false;
    for (const o of [...chassis.children]) if (o.isMesh) { chassis.remove(o); o.geometry.dispose(); if (o.material !== paint && !Object.values(MAT).includes(o.material)) o.material.dispose(); }
    for (const o of steerWheel.children) if (o.material === MAT.accent) o.material = KMAT.trim;
  }
  kFree(GK.root); kFree(GK.sp);
  const { body, list, spoilerFrom } = kartParts(cfg);
  GK.root = new THREE.Group(); GK.root.name = 'kartBody'; GK.sp = new THREE.Group(); GK.sp.name = 'spoiler';
  kMeshes(list.slice(0, spoilerFrom), GK.root, kRoleMat, true);
  kMeshes(list.slice(spoilerFrom), GK.sp, kRoleMat, true);
  chassis.add(GK.root, GK.sp);
  // the seat, steering wheel and your racer move together
  const [dy, dz] = body.cockpit;
  steerTilt.position.set(0, 1.0 + dy, .19 + dz); charSlot.position.set(CH_SEAT.x, CH_SEAT.y + dy, CH_SEAT.z + dz);
  // exhaust mouths and boost flames
  const e = body.ex[0];
  exhaustTips.forEach((m, k) => {
    const s = k ? 1 : -1, dir = new V3(e[3] * s, e[4], e[5]).normalize(), f = flames[k];
    m.position.set(e[0] * s, e[1], e[2]); f.g.position.copy(m.position).addScaledVector(dir, -.06); f.g.quaternion.setFromUnitVectors(UP, dir); m.userData.dir = dir;
  });
  // shadow, drift glows and underglow follow the body's size
  blob.scale.set(body.glow[0] / 2.3, 1, body.glow[1] / 3.9);
  glows.forEach((g, k) => g.position.set((k ? 1 : -1) * (body.wr[0] + .15), .16, body.wr[2] - .05));
  if (!GK.under) {
    GK.underMat = fxMat({ map: glowTex, color: '#38e1ff', opacity: 0 });
    GK.under = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), GK.underMat); GK.under.position.y = .045; GK.under.renderOrder = 1; GK.under.visible = false; kart.add(GK.under);
  }
  GK.under.scale.set(body.glow[0] * 1.45, 1, body.glow[1] * 1.25);
  player.kst = kartStatMul(body);
  return body;
}
function kBuildWheels(cfg) {
  const body = kartBody(cfg), old = GK.wheelGeos; GK.wheelGeos = [];
  const make = spec => {
    const by = {}; for (const p of KART_WHEEL_BUILD[cfg.wheels](spec[3], spec[4])) (by[p.role] ||= []).push({ geo: p.geo, role: p.role, m: I4 });
    return Object.entries(by).map(([role, es]) => { const g = kbMerge(es, role === 'tire' ? ['position', 'normal', 'uv'] : ['position', 'normal']); GK.wheelGeos.push(g); return [role, g]; });
  };
  const F = make(body.wf), R = make(body.wr), seen = new Set();
  for (const w of wheels) {
    const spec = w.front ? body.wf : body.wr, holder = w.spin.children[0];
    w.pivot.position.set(w.side * spec[0], spec[1], spec[2]); w.r = spec[3];
    for (const c of [...holder.children]) { holder.remove(c); if (c.isMesh && !old.includes(c.geometry) && !seen.has(c.geometry)) { seen.add(c.geometry); c.geometry.dispose(); } }
    for (const [role, g] of (w.front ? F : R)) { const m = new THREE.Mesh(g, kRoleMat(role)); m.castShadow = m.receiveShadow = true; holder.add(m); }
  }
  for (const g of old) g.dispose();
}
function kApplyLook(cfg) {
  const p = KART_ITEM[cfg.paint], fin = PAINT_FINISH[p.finish] || PAINT_FINISH.gloss;
  paint.color.set(p.hex); paint.roughness = fin.roughness; paint.metalness = fin.metalness;
  KMAT.trim.color.set(p.trim);
  player.baseCol.copy(paint.color); player.col = p.hex;
  setDecal(cfg.decal);
  GK.ex = KART_ITEM[cfg.exhaust] || KART_EXHAUSTS[0];
  const ex = GK.ex; GK.puffCol.set(ex.puff === 'rainbow' ? '#ffffff' : ex.puff);
  if (ex.id === 'exhaust-classic') { flameOut.color.set('#ff7a2e'); flameIn.color.set('#fff3c4'); }
  const gl = KART_ITEM[cfg.glow];
  GK.glowCol = gl && gl.col ? gl.col : null; GK.under.visible = !!GK.glowCol;
  if (GK.glowCol) { GK.underMat.color.set(GK.glowCol); GK.underMat.opacity = .85; KMAT.neon.color.set(GK.glowCol); } else KMAT.neon.color.set(p.trim === '#ffffff' ? '#5ee6ff' : p.trim);
}
// rebuild only what changed, then refresh the material list used by hit and ghost effects
function applyKart(cfg, force) {
  cfg = kartCfg(cfg); const was = GK.cfg;
  if (force || !was || was.body !== cfg.body) { kBuildBody(cfg); kBuildWheels(cfg); }
  else {
    if (was.spoiler !== cfg.spoiler) { kFree(GK.sp); const { list, spoilerFrom } = kartParts(cfg); for (const e of list.slice(0, spoilerFrom)) e.geo.dispose(); GK.sp = new THREE.Group(); kMeshes(list.slice(spoilerFrom), GK.sp, kRoleMat, true); chassis.add(GK.sp); }
    if (was.wheels !== cfg.wheels) kBuildWheels(cfg);
  }
  kApplyLook(cfg); GK.cfg = cfg;
  const mats = new Set(); kart.traverse(o => { if (o.isMesh && !o.material.transparent && !charSlot.children.includes(o)) mats.add(o.material); });
  if (myChar) for (const m of myChar.mats) mats.delete(m);
  player.mats = [...mats, ...(myChar ? myChar.mats : [])];
  return cfg;
}
// called every frame after updateKart: exhaust colours, sparkles and the underglow pulse
const _gk = new V3(), _gk2 = new V3(), GSPARK = new THREE.Color();
function garTick(dt) {
  const ex = GK.ex, fb = driving() ? K.boostAmt : 0, demo = GK.demo > 0;
  if (demo) GK.demo -= dt;
  if (ex.id !== 'exhaust-classic' && (fb > .03 || demo)) {
    if (ex.outer === 'rainbow') flameOut.color.setHSL((t * .9) % 1, 1, .6); else flameOut.color.set(ex.outer);
    flameIn.color.set(ex.inner);
    if (ex.puff === 'rainbow') GK.puffCol.setHSL((t * .7) % 1, .9, .8);
  }
  if (demo) for (const f of flames) { f.g.visible = true; const len = (.7 + .5 * Math.sin(t * 9)) * (.85 + .3 * Math.random()); f.outer.scale.set(1.1, len, 1.1); f.inner.scale.set(.6, len * .62, .6); }
  // sparkles from the pipes while boosting
  if (ex.sparks && fb > .3 && !GAR.open) {
    GK.sparkAcc += dt * (isFast() ? 18 : 34);
    GSPARK.set(ex.sparks);
    while (GK.sparkAcc > 1) {
      GK.sparkAcc -= 1;
      for (const m of exhaustTips) { m.getWorldPosition(_gk); fwdOf(player, _gk2); emitSpark(_gk, new V3(rr(-1, 1), rr(.8, 2.2), rr(-1, 1)).addScaledVector(_gk2, K.speed * .6 - rr(3, 6)), GSPARK, rr(.25, .5)); }
    }
  }
  if (GK.glowCol && GK.under.visible) GK.underMat.opacity = (GAR.open ? .95 : .8) + .12 * Math.sin(t * 3.1);
}
// a puff colour for the exhaust (white unless the exhaust part tints it)
const garPuffCol = () => GK.ex.id === 'exhaust-classic' ? null : GK.puffCol;
const PUFF_W = new THREE.Color('#ffffff');
for (let k = 0; k < PUFFS; k++) puffMesh.setColorAt(k, PUFF_W);

/* ---------- light copies for rivals, ghosts and the racer screen ---------- */
// one set of shapes per body and spoiler; all rivals share the Classic one
let KT = null; const KTS = new Map();
const KT_NEON = { color: new THREE.Color('#5ee6ff') }, KT_WHITE = { color: new THREE.Color('#ffffff') }, KT_GOLD = { color: new THREE.Color('#f5c542') };
const KT_KEY = { trim: MAT.accent, dark: MAT.dark, chrome: MAT.chrome, tip: MAT.chrome, rim: MAT.rim, barrel: MAT.barrel, seat: MAT.seat, badge: MAT.badge, lens: MAT.lens, tail: MAT.tail, tire: 'tire', glass: MAT.glass, neon: KT_NEON, white: KT_WHITE, gold: KT_GOLD };
const KT_CLS = { lens: 'glow', tail: 'glow', neon: 'glow', chrome: 'metal', tip: 'metal', rim: 'metal', barrel: 'metal', gold: 'metal' };
function kartTemplate(cfg) {
  cfg = kartCfg(cfg); const key = cfg.body + '|' + cfg.spoiler;
  if (KTS.has(key)) return KTS.get(key);
  const roles = [], parts = { paint: [], rest: [], metal: [], glow: [] };
  const role = k => { let i = roles.indexOf(k); if (i < 0) { i = roles.length; roles.push(k); } return i; };
  const prep = (geo, mat4, rid) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); geo.dispose();
    for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
    if (mat4) g.applyMatrix4(mat4);
    g.userData.rid = new Uint8Array(g.attributes.position.count).fill(rid); return g;
  };
  const { body, list } = kartParts(cfg, { steer: true });
  for (const e of list) parts[e.role === 'paint' ? 'paint' : KT_CLS[e.role] || 'rest'].push(prep(e.geo, e.m, role(KT_KEY[e.role] || MAT.dark)));
  const merge = L => {
    const g = mergeGeometries(L), rid = new Uint8Array(g.attributes.position.count); let o = 0;
    for (const x of L) { rid.set(x.userData.rid, o); o += x.userData.rid.length; x.dispose(); }
    g.computeBoundingSphere(); return { g, rid };
  };
  // low-detail wheels (the full ones are the most detailed part of your kart)
  const wheel = (r, w, xs) => {
    const prof = [[r * .62, -w / 2], [r - .07, -w / 2], [r, -w / 2 + .07], [r, w / 2 - .07], [r - .07, w / 2], [r * .62, w / 2]].map(([a, b]) => new THREE.Vector2(a, b));
    const L = [];
    for (const x of xs) {
      L.push(prep(new THREE.LatheGeometry(prof, 16).rotateZ(Math.PI / 2).translate(x, 0, 0), null, role('tire')));
      for (const sd of [-1, 1]) L.push(prep(new THREE.CircleGeometry(r * .63, 12).rotateY(sd * Math.PI / 2).translate(x + sd * w * .42, 0, 0), null, role('rim')));
      L.push(prep(new THREE.SphereGeometry(r * .18, 8, 4).translate(x + Math.sign(x || 1) * w * .45, 0, 0), null, role(MAT.accent)));
    }
    return merge(L);
  };
  const [dy, dz] = body.cockpit, seat = new V3(CH_SEAT.x, CH_SEAT.y + dy, CH_SEAT.z + dz);
  const wf = body.wf, wr = body.wr, len = wf[2] - wr[2] + 1.9, mid = (wf[2] + wr[2]) / 2;
  // far-away version: a handful of simple shapes
  const fp = [prep(new RoundedBoxGeometry(1.75, .5, len, 2, .2), new THREE.Matrix4().makeTranslation(0, .5 + Math.max(0, dy) * .8, mid), 0)];
  if (cfg.spoiler !== 'spoiler-none' && body.spoiler) fp.push(prep(new RoundedBoxGeometry(body.spoiler.span * .93, .1, .4, 1, .04), new THREE.Matrix4().makeTranslation(0, body.spoiler.y + .05, body.spoiler.z), 0));
  const fr = [prep(new THREE.SphereGeometry(.38, 12, 8), new THREE.Matrix4().makeTranslation(0, 1.63 + dy, -.6 + dz), role(MAT.helmet)), prep(new THREE.CapsuleGeometry(.26, .3, 3, 8), new THREE.Matrix4().makeTranslation(0, 1.05 + dy, -.65 + dz), role(MAT.suit)),
    prep(new RoundedBoxGeometry(.7, .7, .2, 1, .08), new THREE.Matrix4().makeTranslation(0, 1.0 + dy, -1.0 + dz), role(MAT.seat))];
  for (const [x, y, z, r, w] of [wf, [-wf[0], ...wf.slice(1)], wr, [-wr[0], ...wr.slice(1)]]) fr.push(prep(new THREE.CylinderGeometry(r, r, w * 1.1, 12).rotateZ(Math.PI / 2), new THREE.Matrix4().makeTranslation(x, y, z), role('tire')));
  const paintM = mergeGeometries(parts.paint); paintM.computeBoundingSphere(); parts.paint.forEach(g => g.dispose());
  const farPaint = mergeGeometries(fp); farPaint.computeBoundingSphere(); fp.forEach(g => g.dispose());
  const T0 = { key, body, seat, roles, paint: { g: paintM }, rest: merge(parts.rest), metal: merge(parts.metal), glow: merge(parts.glow), wheelF: wheel(wf[3], wf[4], [0]), wheelR: wheel(wr[3], wr[4], [wr[0], -wr[0]]), farPaint: { g: farPaint }, farRest: merge(fr) };
  KTS.set(key, T0); if (key === 'body-classic|spoiler-classic') KT = T0;
  return T0;
}
function disposeTemplate() { for (const T0 of KTS.values()) for (const v of [T0.paint, T0.rest, T0.metal, T0.glow, T0.wheelF, T0.wheelR, T0.farPaint, T0.farRest]) v.g.dispose(); KTS.clear(); KT = null; }
function csDropKart() { // the racer screen's kart copy is rebuilt with your new parts next time
  if (CS.open || !CS.kart) return;
  for (const o of CS.kartOwn) o.dispose(); CS.kartOwn.length = 0; if (CS.kart.parent) CS.kart.parent.remove(CS.kart); CS.kart = null;
}

/* =========================================================
   THE GARAGE: a workshop with a turning platform, your kart on it,
   and a panel of tabs. It pauses the game like the racer screen.
   ========================================================= */
const GAR = { open: false, scene: null, cam: null, table: null, ring: null, cfg: null, saved: null, tab: 'body', yaw: -.7, vy: 0, pitch: .3, dist: 8.4, goal: { yaw: -.7, pitch: .3, dist: 8.4, ty: .85 }, ty: .85, drag: null, pinch: null, idle: 0, fx: [], home: null, cards: [], tabs: [], pic: null, needPic: true, lights: null };
const GAR_VIEW = { body: [-.7, .3, 8.4, .85], wheels: [-1.25, .14, 6.0, .55], spoiler: [-2.55, .36, 6.6, 1.0], paint: [-.9, .32, 7.6, .85], decal: [-1.5, .22, 7.2, .7], exhaust: [-2.85, .22, 6.3, .8], glow: [-.6, .06, 7.2, .35] };
const garTex = (w, h, draw, rep) => { const tx = canvasTex(w, h, draw, rep ? { repeat: rep } : undefined); return tx; };
function garBuildScene() {
  if (GAR.scene) return;
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#4a5878'); sc.fog = new THREE.Fog('#4a5878', 22, 46);
  const cam = new THREE.PerspectiveCamera(36, 1, .1, 80);
  const own = [];
  const M = (geo, mat, pos, rot, parent = sc) => { const m = new THREE.Mesh(geo, mat); if (pos) m.position.set(...pos); if (rot) m.rotation.set(...rot); parent.add(m); return m; };
  const S = (c, o) => std(c, o);
  // floor tiles, pegboard walls and a hazard ring around the platform
  const floorTex = garTex(256, 256, (g, w, h) => { g.fillStyle = '#c9ced8'; g.fillRect(0, 0, w, h); g.fillStyle = '#b9bfcb'; g.fillRect(0, 0, w / 2, h / 2); g.fillRect(w / 2, h / 2, w / 2, h / 2); g.strokeStyle = 'rgba(60,70,90,.25)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }, [10, 10]);
  M(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), S('#ffffff', { map: floorTex, roughness: .7 }), [0, -.3, 0]);
  const pegTex = garTex(256, 256, (g, w, h) => { g.fillStyle = '#7d93b8'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(30,40,60,.45)'; for (let x = 16; x < w; x += 32) for (let y = 16; y < h; y += 32) { g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill(); } }, [6, 2]);
  const wallM = S('#ffffff', { map: pegTex, roughness: .85 });
  M(new THREE.PlaneGeometry(30, 10), wallM, [0, 4.7, -11]);
  M(new THREE.PlaneGeometry(30, 10), wallM, [-13, 4.7, 0], [0, Math.PI / 2, 0]); M(new THREE.PlaneGeometry(30, 10), wallM, [13, 4.7, 0], [0, -Math.PI / 2, 0]);
  M(new THREE.BoxGeometry(30, .5, .4), S('#ffc531'), [0, .0, -10.8]);
  const hz = garTex(512, 32, (g, w, h) => { for (let x = -32; x < w + 32; x += 32) { g.fillStyle = (x / 32) % 2 ? '#ffd23f' : '#2a2f3d'; g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, 0); g.lineTo(x + 48, 0); g.lineTo(x + 32, h); g.fill(); } }, [6, 1]);
  M(new THREE.RingGeometry(4.0, 4.5, 64).rotateX(-Math.PI / 2), S('#ffffff', { map: hz, roughness: .6 }), [0, -.28, 0]);
  // the turning platform
  const table = new THREE.Group(); sc.add(table);
  M(new THREE.CylinderGeometry(3.6, 3.75, .3, 64), S('#3a3f4c', { roughness: .4, metalness: .5 }), [0, -.15, 0], null, table);
  M(new THREE.CylinderGeometry(3.45, 3.45, .02, 64), S('#5a6274', { roughness: .35, metalness: .4 }), [0, .005, 0], null, table);
  for (let k = 0; k < 12; k++) M(new THREE.BoxGeometry(.08, .03, 2.8), S('#6c7588', { roughness: .3, metalness: .5 }), [0, .02, 0], [0, k * Math.PI / 12, 0], table);
  const ring = M(new THREE.TorusGeometry(3.62, .05, 8, 96).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#38e1ff', toneMapped: false }), [0, 0, 0], null, table);
  const sh = M(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: .45 }), [0, .03, 0], null, table); sh.renderOrder = 1;
  const kartSpot = new THREE.Group(); table.add(kartSpot);
  // workshop things around the room
  const red = S('#e8473c', { roughness: .45 }), dark = S('#2a2f3d', { roughness: .6 }), steel = S('#c9d1dc', { roughness: .3, metalness: .7 }), wood = S('#b9874f', { roughness: .8 }), tireM = S('#2b2e33', { roughness: .9 });
  M(new RoundedBoxGeometry(2.2, 2.4, 1.1, 3, .1), red, [-8.5, .9, -9.6]); for (let k = 0; k < 5; k++) M(new THREE.BoxGeometry(1.9, .05, .02), dark, [-8.5, .2 + k * .44, -9.04]);
  M(new RoundedBoxGeometry(5, .18, 1.4, 2, .05), wood, [6.5, 1.0, -9.8]); for (const x of [4.3, 8.7]) M(new THREE.BoxGeometry(.18, 1.3, 1.2), dark, [x, .35, -9.8]);
  M(new RoundedBoxGeometry(1.1, .5, .6, 2, .08), S('#2f7bff'), [5.6, 1.35, -9.8]); M(new THREE.CylinderGeometry(.3, .3, .7, 16), S('#ffd23f'), [7.6, 1.45, -9.7]);
  for (const [x, z, n] of [[-10.8, -6, 4], [-10.8, -3.6, 3], [10.6, -7.2, 5]]) for (let k = 0; k < n; k++) M(new THREE.TorusGeometry(.6, .26, 10, 24).rotateX(Math.PI / 2), tireM, [x, -.04 + k * .5, z]);
  for (const [x, z, c] of [[9.8, -3.6, '#2f7bff'], [10.6, -2.2, '#22b35e']]) { M(new THREE.CylinderGeometry(.62, .62, 1.7, 20), S(c, { roughness: .5 }), [x, .55, z]); M(new THREE.TorusGeometry(.62, .05, 6, 24).rotateX(Math.PI / 2), dark, [x, .9, z]); }
  for (const [x, z] of [[-6, 5.5], [-6.9, 4.6], [6.4, 5.2]]) { M(new THREE.ConeGeometry(.32, .9, 16), S('#ff7a2e'), [x, .15, z]); M(new THREE.BoxGeometry(.7, .08, .7), S('#ff7a2e'), [x, -.26, z]); M(new THREE.CylinderGeometry(.22, .26, .14, 16), S('#ffffff'), [x, .2, z]); }
  for (const y of [3.0, 4.6]) { M(new THREE.BoxGeometry(6, .12, 1), wood, [-4.5, y, -10.5]); for (let k = 0; k < 4; k++) M(new RoundedBoxGeometry(.9, .7, .7, 2, .06), S(['#ff5a36', '#2f7bff', '#ffd23f', '#22b35e'][(k + (y > 4 ? 2 : 0)) % 4]), [-6.6 + k * 1.4, y + .42, -10.4]); }
  for (let k = 0; k < 6; k++) M(new THREE.CylinderGeometry(.05, .05, .9, 8), steel, [1.2 + k * .5, 3.4, -10.9], [0, 0, (k % 2 ? .1 : -.1)]);
  const signTex = canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = '#2a2f3d'; rp(g, 8, 8, w - 16, h - 16, 60); g.fill(); g.strokeStyle = '#ffc531'; g.lineWidth = 12; rp(g, 20, 20, w - 40, h - 40, 50); g.stroke();
    g.fillStyle = '#ffffff'; g.font = '800 120px "Baloo 2", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PINO GARAGE', w / 2, h / 2 + 8);
  });
  M(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false }), [0, 7.2, -10.9]);
  // ceiling lamps with soft beams of light
  const beam = fxMat({ map: glowTex, color: '#fff2c8', opacity: .16, side: THREE.DoubleSide });
  for (const x of [-5, 0, 5]) {
    M(new THREE.CylinderGeometry(.9, 1.2, .4, 20, 1, true), S('#3a3f4c', { side: THREE.DoubleSide }), [x, 9, -2]);
    M(new THREE.CircleGeometry(.85, 20).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff6d8', toneMapped: false }), [x, 8.82, -2]);
    M(new THREE.ConeGeometry(4, 9, 24, 1, true), beam, [x, 4.4, -2]).renderOrder = 2;
  }
  const hemi = new THREE.HemisphereLight('#fff6e8', '#3b4660', 1.5), key = new THREE.DirectionalLight('#ffffff', 2.2), rim = new THREE.DirectionalLight('#9fd2ff', 1.2), top = new THREE.PointLight('#ffe2b0', 40, 18, 1.6);
  key.position.set(5, 8, 7); rim.position.set(-6, 5, -8); top.position.set(0, 7, 0); sc.add(hemi, key, rim, top);
  Object.assign(GAR, { scene: sc, cam, table, ring, kartSpot, shadow: sh, own });
}
function garFreeScene() {
  if (!GAR.scene) return;
  const seen = new Set();
  GAR.scene.traverse(o => {
    if (o === kart || (o.parent && isKartPart(o))) return;
    if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
    for (const m of [].concat(o.material || [])) { if (seen.has(m)) continue; seen.add(m); if (m.map && m.map !== blobTex && m.map !== glowTex) m.map.dispose(); m.dispose(); }
  });
  GAR.scene = null; GAR.table = null; GAR.kartSpot = null;
}
function isKartPart(o) { for (let p = o; p; p = p.parent) if (p === kart) return true; return false; }

/* ---------- open, close, confirm ---------- */
const canEditKart = () => canPickChar();
function openGarage() {
  if (GAR.open) return true;
  if (CS.open) csClose();
  if (!canEditKart()) { toast('You can change your kart between races.'); return false; }
  garBuildScene(); garBuildUI();
  GAR.open = true; GAR.saved = { ...myKart }; GAR.cfg = { ...myKart }; GAR.fx.length = 0; GAR.idle = 0; GAR.vy = 0;
  // borrow your kart: it moves onto the platform while the garage is open
  GAR.home = { parent: kart.parent, pos: kart.position.clone(), rot: kart.rotation.clone(), cr: chassis.rotation.clone(), cy: chassis.position.y, fl: flames.map(f => f.g.visible), gl: glows.map(g => g.visible) };
  GAR.kartSpot.add(kart); kart.position.set(0, 0, 0); kart.rotation.set(0, 0, 0); chassis.rotation.set(0, 0, 0); chassis.position.y = 0;
  flames.forEach(f => f.g.visible = false); glows.forEach(g => g.visible = false);
  for (const w of wheels) if (w.front) w.pivot.rotation.y = 0;
  const b = kartBody(GAR.cfg); GAR.shadow.scale.set(b.glow[0] * 1.2, 1, b.glow[1] * 1.15);
  garTab(GAR.tab || 'body', true); garSnap();
  $('garage').hidden = false; SFX.engineOff(); document.body.classList.add('csopen');
  for (const k in input) if (typeof input[k] === 'boolean') input[k] = false;
  garRender();
  setTimeout(() => { if (!GAR.open) return; const tb = GAR.tabs.find(x => x.dataset.t === GAR.tab); if (tb) tb.focus({ preventScroll: true }); }, 30);
  return true;
}
function garClose(keep) {
  if (!GAR.open) return;
  if (!keep) applyKart(GAR.saved); // Back: nothing changes
  GAR.open = false; GAR.fx.length = 0; GK.demo = 0;
  const H = GAR.home; H.parent.add(kart); kart.position.copy(H.pos); kart.rotation.copy(H.rot); kart.scale.setScalar(1); chassis.rotation.copy(H.cr); chassis.position.y = H.cy;
  flames.forEach((f, k) => f.g.visible = H.fl[k]); glows.forEach((g, k) => g.visible = H.gl[k]);
  for (const w of wheels) w.spin.children[0].scale.setScalar(1); if (GK.sp) { GK.sp.position.set(0, 0, 0); GK.sp.scale.setScalar(1); }
  $('garage').hidden = true; document.body.classList.remove('csopen');
  garFreeScene(); // the workshop's memory goes back before the next race
  renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight);
  clock.getDelta(); canvas.focus({ preventScroll: true });
  GAR.needPic = true; updateKartUI();
}
function garConfirm() {
  const cfg = kartCfg(GAR.cfg);
  for (const s of KART_SLOTS) if (!kartItemOwned(KART_ITEM[cfg[s.key]])) { toast(KART_ITEM[cfg[s.key]].name + ' is locked.'); return; }
  myKart = cfg; const ok = saveKart(); applyKart(myKart); csDropKart();
  SFX.play('confirm'); logEvent({ type: 'kart', body: cfg.body });
  toast(ok ? 'Your ' + kartBody(cfg).name + ' is ready to race!' : 'Your kart is ready, but this browser could not save it.');
  garClose(true);
  if (mode === 'race' && race.state === 'ttmenu') showTTMenu(); // your record and ghost for this kart body
}
function garReset() { garSet({ ...KART_DEFAULT }, 'reset'); }
// try a part on (nothing is saved until Confirm)
function garPick(slot, id) {
  const it = KART_ITEM[id]; if (!it || it.slot !== slot) return;
  if (!kartItemOwned(it)) { toast(it.name + ' is locked. It will be in the shop later.'); SFX.play('block', .5); return; }
  if (GAR.cfg[slot] === id) return;
  const next = { ...GAR.cfg, [slot]: id };
  garSet(next, slot);
}
function garSet(next, why) {
  const prev = GAR.cfg, oldCol = paint.color.clone();
  GAR.cfg = applyKart(next);
  const b = kartBody(GAR.cfg); GAR.shadow.scale.set(b.glow[0] * 1.2, 1, b.glow[1] * 1.15);
  const A = (dur, fn) => GAR.fx.push({ t: 0, dur, fn });
  if (why === 'body' || why === 'reset') { A(.75, f => { const e = f < .45 ? 1 - (f / .45) ** 2 : Math.abs(Math.sin((f - .45) / .55 * Math.PI * 2)) * .18 * (1 - f); kart.position.y = e * 1.4; }); GAR.ringFlash = 1; SFX.play('clunk'); SFX.play('select', .7); }
  if (why === 'wheels') { SFX.play('clunk', .8); wheels.forEach((w, k) => A(.55, f => { const g = Math.max(0, Math.min(1, f * 1.6 - k * .15)); w.spin.children[0].scale.setScalar(.15 + .85 * easeBack(g)); })); }
  if (why === 'spoiler') { SFX.play('clunk', .8); A(.55, f => { GK.sp.position.y = (1 - easeBack(f)) * .9; GK.sp.scale.setScalar(.4 + .6 * easeBack(f)); }); }
  if (why === 'paint') { SFX.play('spray'); const nc = paint.color.clone(); A(.5, f => paint.color.copy(oldCol).lerp(nc, f * f * (3 - 2 * f))); }
  if (why === 'decal') { SFX.play('spray', .8); A(.5, f => { DECAL.on.value = DECAL.id === 'decal-none' ? 0 : f; }); }
  if (why === 'exhaust') { SFX.play('nitro', .45); GK.demo = 1.8; }
  if (why === 'glow') { SFX.play('glow'); if (GK.glowCol) A(.6, f => { GK.underMat.opacity = f; }); }
  if (why !== 'body' && why !== 'reset' && why !== 'exhaust' && why !== 'glow') SFX.play('pick', .5);
  garRender();
}
/* ---------- camera, input and drawing ---------- */
function garTab(tab, quiet) {
  GAR.tab = tab; const v = GAR_VIEW[tab] || GAR_VIEW.body;
  GAR.goal = { yaw: v[0], pitch: v[1], dist: v[2], ty: v[3] }; GAR.focus = 1.2; GAR.vy = 0; GAR.idle = 0;
  if (!quiet) SFX.play('tick', .6);
  garRender();
}
function garSnap() { const g = GAR.goal; GAR.yaw = g.yaw; GAR.pitch = g.pitch; GAR.dist = g.dist; GAR.ty = g.ty; }
const _gI = {};
function garFrame(dt) {
  const st = $('gStage'), r = st.getBoundingClientRect(), H = innerHeight;
  // the platform turns to show the part you are looking at, then slowly on its own; drag to spin it
  if (GAR.focus > 0) { GAR.focus -= dt; const d = wrapA(GAR.goal.yaw - GAR.yaw); GAR.yaw += d * Math.min(1, dt * 4); }
  else if (!GAR.drag) { GAR.idle += dt; if (GAR.idle > 4) GAR.vy += (.25 - GAR.vy) * Math.min(1, dt * 1.2); else GAR.vy *= Math.exp(-dt * 3); GAR.yaw += GAR.vy * dt; }
  const k = Math.min(1, dt * 4); GAR.pitch += ((GAR.focus > 0 ? GAR.goal.pitch : GAR.pitch) - GAR.pitch) * k; GAR.ty += (GAR.goal.ty - GAR.ty) * k;
  if (GAR.focus > 0) GAR.dist += (GAR.goal.dist - GAR.dist) * k;
  GAR.table.rotation.y = GAR.yaw;
  if (GAR.ringFlash > 0) GAR.ringFlash = Math.max(0, GAR.ringFlash - dt * 1.5);
  GAR.ring.material.color.set('#38e1ff').lerp(new THREE.Color('#ffffff'), GAR.ringFlash || 0);
  // part animations
  for (let i = GAR.fx.length - 1; i >= 0; i--) { const a = GAR.fx[i]; a.t += dt; const f = Math.min(1, a.t / a.dur); a.fn(f); if (f >= 1) GAR.fx.splice(i, 1); }
  // the racer sits in the kart and looks around; the wheels turn a little
  if (myChar) { const I = _gI; I.steer = Math.sin(t * .7) * .25; charUpdate(myChar, dt, I); }
  steerWheel.rotation.z = -Math.sin(t * .7) * .25 * 1.5;
  for (const w of wheels) { w.spin.rotation.x += dt * 1.2 / w.r; if (w.front) w.pivot.rotation.y = Math.sin(t * .7) * .12; }
  if (GK.demo <= 0) flames.forEach(f => f.g.visible = false);
  garTick(dt);
  const w = Math.max(1, r.width), h = Math.max(1, r.height), asp = w / h, fit = asp < .8 ? .8 / asp : 1;
  const c = GAR.cam, D = GAR.dist * fit; c.aspect = asp; c.position.set(0, GAR.ty + Math.sin(GAR.pitch) * D, Math.cos(GAR.pitch) * D); c.lookAt(0, GAR.ty, 0); c.updateProjectionMatrix();
  renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight); renderer.setClearColor('#ffffff', 1); renderer.clear();
  if (w > 2 && h > 2) {
    renderer.setScissorTest(true); renderer.setViewport(r.left, H - r.bottom, w, h); renderer.setScissor(r.left, H - r.bottom, w, h);
    renderer.render(GAR.scene, c);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight);
  }
}
// a small picture of your kart for the buttons (drawn in the bottom-left corner, copied, then painted over)
const KPIC = 120;
function garPortraitStep() {
  if (!GAR.needPic || GAR.open || CS.open || !renderer.getContext) return;
  GAR.needPic = false;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 40), hemi = new THREE.HemisphereLight('#ffffff', '#8090b0', 1.8), key = new THREE.DirectionalLight('#ffffff', 2);
  key.position.set(4, 6, 5); sc.add(hemi, key); sc.background = new THREE.Color('#e8f2ff');
  const H = { parent: kart.parent, pos: kart.position.clone(), rot: kart.rotation.clone(), cr: chassis.rotation.clone(), fl: flames.map(f => f.g.visible), gv: glows.map(g => g.visible) };
  sc.add(kart); kart.position.set(0, 0, 0); kart.rotation.set(0, -.75, 0); chassis.rotation.set(0, 0, 0); flames.forEach(f => f.g.visible = false); glows.forEach(g => g.visible = false);
  cam.position.set(0, 2.6, 7.4); cam.lookAt(0, .8, 0);
  const pr = renderer.getPixelRatio(), cnv = renderer.domElement, px = Math.round(KPIC * pr);
  renderer.setScissorTest(true); renderer.setViewport(0, 0, KPIC, KPIC); renderer.setScissor(0, 0, KPIC, KPIC);
  renderer.render(sc, cam);
  const pic = document.createElement('canvas'); pic.width = pic.height = 160;
  const g = pic.getContext('2d'); if (g && cnv.height) g.drawImage(cnv, 0, cnv.height - px, px, px, 0, 0, 160, 160);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight);
  H.parent.add(kart); kart.position.copy(H.pos); kart.rotation.copy(H.rot); chassis.rotation.copy(H.cr); flames.forEach((f, k) => f.g.visible = H.fl[k]); glows.forEach((x, k) => x.visible = H.gv[k]);
  hemi.dispose(); key.dispose();
  GAR.pic = pic; garPaintPics();
}
function garPaintPics() {
  if (!GAR.pic) return;
  for (const id of ['gBtnPic', 'dockKartPic', 'mmKartPic', 'rmKartPic', 'ttKartPic']) { const c = $(id); if (!c) continue; const g = c.getContext('2d'); if (g) { g.clearRect(0, 0, c.width, c.height); g.drawImage(GAR.pic, 0, 0, c.width, c.height); } }
}
function updateKartUI() {
  const b = kartBody(myKart), p = KART_ITEM[myKart.paint], set = (id, v) => { const e = $(id); if (e) e.textContent = v; };
  set('gBtnName', 'Garage'); set('mmKartName', b.name); set('rmKartName', b.name); set('ttKartName', b.name);
  const tag = b.tag + ' · ' + p.name + ' paint'; set('mmKartTag', tag + ' · tap to change'); set('rmKartTag', tag); set('ttKartTag', 'Records are kept for each kart body');
  garPaintPics();
}

/* ---------- the panel ---------- */
const RARITY_COL = { common: '#7a829b', rare: '#2f7bff', epic: '#8a4dff', legendary: '#d98a00' };
function garBuildUI() {
  if (GAR.built) return; GAR.built = true;
  const tabs = $('gTabs'); tabs.innerHTML = '';
  for (const s of KART_SLOTS) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.t = s.key; b.setAttribute('role', 'tab'); b.textContent = s.tab;
    on(b, 'click', () => garTab(s.key)); tabs.appendChild(b); GAR.tabs.push(b);
  }
}
function garCard(slot, it) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'gcard'; b.dataset.id = it.id; b.setAttribute('role', 'option');
  const owned = kartItemOwned(it); if (!owned) b.classList.add('lock');
  let sw = '';
  if (slot === 'paint') sw = '<i class="gsw" style="background:' + it.hex + ';box-shadow:inset 0 0 0 5px ' + it.trim + '"></i>';
  else if (slot === 'glow') sw = '<i class="gsw glow" style="--gc:' + (it.col || 'transparent') + '">' + (it.col ? '' : '–') + '</i>';
  else if (slot === 'exhaust') sw = '<i class="gsw" style="background:' + (it.outer === 'rainbow' ? 'conic-gradient(#ff5a36,#ffd23f,#22b35e,#2f7bff,#8a4dff,#ff5a36)' : 'radial-gradient(circle,' + it.inner + ' 25%,' + it.outer + ' 70%)') + '"></i>';
  else if (slot === 'body') sw = '<i class="gbar" aria-hidden="true">' + KART_STAT_KEYS.map(k => '<span style="height:' + it.stats[k] * 10 + '%"></span>').join('') + '</i>';
  const sub = slot === 'body' ? it.tag : slot === 'paint' ? (PAINT_FINISH[it.finish] || PAINT_FINISH.gloss).name : '';
  b.innerHTML = sw + '<b>' + esc(it.name) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '<em style="--rc:' + RARITY_COL[it.rarity] + '">' + esc(RARITY[it.rarity] ? RARITY[it.rarity].name : it.rarity) + '</em><span class="ok" aria-hidden="true">✓</span>' + (owned ? '' : '<span class="lk" aria-hidden="true">🔒</span>');
  b.setAttribute('aria-label', it.name + ', ' + it.rarity + (owned ? '' : ', locked'));
  on(b, 'click', () => garPick(slot, it.id));
  return b;
}
function garRender() {
  if (!GAR.open && !GAR.built) return;
  const slot = KART_SLOTS.find(s => s.key === GAR.tab) || KART_SLOTS[0], grid = $('gGrid');
  for (const b of GAR.tabs) { const onT = b.dataset.t === slot.key; b.classList.toggle('on', onT); b.setAttribute('aria-selected', onT); }
  if (grid.dataset.slot !== slot.key) { grid.dataset.slot = slot.key; grid.className = 'ggrid ' + slot.key; grid.innerHTML = ''; GAR.cards = slot.list.map(it => { const c = garCard(slot.key, it); grid.appendChild(c); return c; }); }
  for (const c of GAR.cards) { const sel = GAR.cfg[slot.key] === c.dataset.id; c.classList.toggle('on', sel); c.setAttribute('aria-selected', sel); c.tabIndex = sel ? 0 : -1; }
  const b = kartBody(GAR.cfg), sb = kartBody(GAR.saved);
  $('gName').textContent = b.name; $('gTag').textContent = b.tag;
  // stats: five bars, with the change from your saved kart
  $('gStats').innerHTML = '<div class="gsh"><b>Stats</b><small>' + (slot.perf ? 'The body sets how your kart drives' : 'This part is just for looks') + '</small></div>' + KART_STAT_KEYS.map(k => {
    const v = b.stats[k], d = v - sb.stats[k];
    return '<div class="gst"><span>' + KART_STAT_NAMES[k] + '</span><i>' + [...Array(10)].map((_, j) => '<u class="' + (j < v ? 'f' : '') + (j >= Math.min(v, sb.stats[k]) && j < Math.max(v, sb.stats[k]) ? (d > 0 ? ' up' : ' dn') : '') + '"></u>').join('') + '</i><b class="' + (d > 0 ? 'up' : d < 0 ? 'dn' : '') + '">' + (d ? (d > 0 ? '+' : '−') + Math.abs(d) : v) + '</b></div>';
  }).join('');
  const changed = kartCfgKey(GAR.cfg) !== kartCfgKey(GAR.saved);
  $('gConfirm').textContent = changed ? 'Confirm' : 'Done'; $('gConfirm').classList.toggle('go', true);
}
// stage input: drag to spin, scroll or pinch to zoom, two buttons for each
{
  const st = $('gStage'), pts = new Map();
  on(st, 'pointerdown', e => { if (e.target !== st) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); GAR.focus = 0; GAR.vy = 0; GAR.idle = 0;
    if (pts.size === 1) GAR.drag = { x: e.clientX, y: e.clientY, t: performance.now() }; else if (pts.size === 2) { const [a, b] = [...pts.values()]; GAR.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), dist: GAR.dist }; GAR.drag = null; }
    try { st.setPointerCapture(e.pointerId); } catch (_) { } });
  on(st, 'pointermove', e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (GAR.pinch && pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); GAR.dist = THREE.MathUtils.clamp(GAR.pinch.dist * GAR.pinch.d / Math.max(20, d), 4.2, 12); return; }
    if (!GAR.drag) return;
    const dx = e.clientX - GAR.drag.x, dy = e.clientY - GAR.drag.y, now = performance.now(), ddt = Math.max(1, now - GAR.drag.t) / 1000;
    GAR.yaw += dx * .012; GAR.vy = dx * .012 / ddt * .5; GAR.pitch = THREE.MathUtils.clamp(GAR.pitch + dy * .006, .02, 1.1); GAR.goal.pitch = GAR.pitch;
    GAR.drag = { x: e.clientX, y: e.clientY, t: now };
  });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) GAR.pinch = null; if (!pts.size) GAR.drag = null; GAR.idle = 0; };
  on(st, 'pointerup', up); on(st, 'pointercancel', up);
  on(st, 'wheel', e => { e.preventDefault(); GAR.focus = 0; GAR.dist = THREE.MathUtils.clamp(GAR.dist * (1 + Math.sign(e.deltaY) * .08), 4.2, 12); }, { passive: false });
  const zoom = f => { GAR.focus = 0; GAR.dist = THREE.MathUtils.clamp(GAR.dist * f, 4.2, 12); SFX.play('tick', .4); };
  on($('gZoomIn'), 'click', () => zoom(.85)); on($('gZoomOut'), 'click', () => zoom(1.18));
  on($('gView'), 'click', () => garTab(GAR.tab));
  on($('gRotL'), 'click', () => { GAR.focus = 0; GAR.vy = -3; GAR.idle = 0; }); on($('gRotR'), 'click', () => { GAR.focus = 0; GAR.vy = 3; GAR.idle = 0; });
  on($('gConfirm'), 'click', garConfirm); on($('gReset'), 'click', garReset); on($('gBack'), 'click', () => garClose(false));
  for (const id of ['gBtn', 'mmKartBtn', 'rmKartBtn', 'ttKartBtn', 'dockGarage']) { const b = $(id); if (b) on(b, 'click', openGarage); }
  on(window, 'keydown', e => {
    if (!GAR.open) return;
    if (e.stopPropagation) e.stopPropagation();
    if (e.code === 'Escape') { e.preventDefault(); garClose(false); return; }
    const tg = e.target, inGrid = tg && tg.classList && tg.classList.contains('gcard'), inTabs = tg && tg.parentNode === $('gTabs');
    if (inTabs && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { e.preventDefault(); const i = GAR.tabs.indexOf(tg), n = GAR.tabs[(i + (e.code === 'ArrowRight' ? 1 : GAR.tabs.length - 1)) % GAR.tabs.length]; n.focus(); garTab(n.dataset.t); }
    else if (inGrid && /^Arrow/.test(e.code)) {
      e.preventDefault();
      const i = GAR.cards.indexOf(tg), cols = Math.max(1, Math.round($('gGrid').clientWidth / Math.max(1, tg.offsetWidth + 8)));
      const n = e.code === 'ArrowRight' ? i + 1 : e.code === 'ArrowLeft' ? i - 1 : e.code === 'ArrowDown' ? i + cols : i - cols;
      const c = GAR.cards[Math.max(0, Math.min(GAR.cards.length - 1, n))]; if (c) { c.focus(); garPick(GAR.tab, c.dataset.id); }
    } else if (tg === $('gStage') && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { GAR.focus = 0; GAR.vy = e.code === 'ArrowLeft' ? -3 : 3; GAR.idle = 0; }
    else if (tg === $('gStage') && (e.code === 'Equal' || e.code === 'Minus')) zoom(e.code === 'Equal' ? .85 : 1.18);
  }, true);
  on(window, 'keydown', e => { if (!GAR.open && !CS.open && e.code === 'KeyK' && !e.repeat && !(e.target && e.target.closest && e.target.closest('input,textarea')) && canEditKart()) { e.preventDefault(); openGarage(); } });
}
applyKart(myKart, true);
updateKartUI();
