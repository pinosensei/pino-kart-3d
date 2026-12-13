
/* ---------- character geometry: built once per character and detail level, then shared ---------- */
const CHAR_GEOS = new Map(); // key -> { geo: {m,h,g,s} | {all}, refs }
function charDef(idOrDef) { return typeof idOrDef === 'string' ? (CHAR_BY[idOrDef] || CHAR_BY[DEFAULT_CHAR]) : idOrDef; }
function charGeometry(def, lod) {
  const key = def.id + '|' + lod; let e = CHAR_GEOS.get(key);
  if (!e) {
    const look = def.look, tails = C_TAILS[look.hair.style] || {}, rest = charRest(tails), P = new CParts(lod, charRestWorld(rest));
    buildFace(P, look); buildHair(P, look); buildBody(P, look);
    let geo = P.merge();
    if (lod === 'lite') { const all = mergeGeometries(['m', 'h', 'g', 's'].filter(k => geo[k]).map(k => geo[k])); for (const k in geo) geo[k].dispose(); geo = { all }; }
    for (const k in geo) geo[k].computeBoundingSphere();
    e = { geo, rest, tails, refs: 0 }; CHAR_GEOS.set(key, e);
  }
  e.refs++; return e;
}
function releaseCharGeometry(def, lod) {
  const key = def.id + '|' + lod, e = CHAR_GEOS.get(key); if (!e) return;
  if (--e.refs <= 0) { for (const k in e.geo) e.geo[k].dispose(); CHAR_GEOS.delete(key); }
}
function disposeCharCaches() { for (const e of CHAR_GEOS.values()) for (const k in e.geo) e.geo[k].dispose(); CHAR_GEOS.clear(); for (const g of CGEO.values()) g.dispose(); CGEO.clear(); }
const C_SPHERE = new THREE.Sphere(new V3(0, .45, .1), 1.45);
const charMat = (o = {}) => std('#ffffff', Object.assign({ vertexColors: true, roughness: .6 }, o));
/* makeCharacter(id, 'full' | 'lite') -> a character you can place anywhere (its origin is the seat point,
   or the floor when standing) and animate with charUpdate. dispose() frees everything it owns. */
function makeCharacter(idOrDef, lod = 'full', o = {}) {
  const def = charDef(idOrDef), G = charGeometry(def, lod), root = new THREE.Group();
  const bones = G.rest.map((p, k) => { const b = new THREE.Bone(); b.position.copy(p); return b; });
  bones.forEach((b, k) => { if (C_PARENT[k] >= 0) bones[C_PARENT[k]].add(b); });
  root.add(bones[0]); root.updateMatrixWorld(true);
  const skel = new THREE.Skeleton(bones), mats = [], meshes = [];
  const kinds = lod === 'lite' ? [['all', charMat({ roughness: .55, side: THREE.DoubleSide })]] : [
    ['m', charMat({ roughness: .62 })], ['h', charMat({ roughness: .4, side: THREE.DoubleSide })], ['g', charMat({ roughness: .1, metalness: 0 })], ['s', new THREE.MeshBasicMaterial({ vertexColors: true })]];
  for (const [k, mat] of kinds) {
    if (!G.geo[k]) { mat.dispose(); continue; }
    const m = new THREE.SkinnedMesh(G.geo[k], mat); m.bind(skel); m.boundingSphere = C_SPHERE;
    m.castShadow = k === 'm' || k === 'h' || k === 'all'; m.receiveShadow = false; root.add(m); meshes.push(m); mats.push(mat);
  }
  const C = { def, id: def.id, lod, root, bones, skel, meshes, mats, rest: G.rest, tails: G.tails, seated: o.seated !== false,
    an: { t: Math.random() * 10, blink: 1 + Math.random() * 2, bt: 0, act: null, loop: null, loopW: 0, spin: 0, sm: { steer: 0, drift: 0, boost: 0, sp: 0 } },
    pose: newCharPose(), disposed: false };
  C.dispose = () => { if (C.disposed) return; C.disposed = true; if (root.parent) root.parent.remove(root); mats.forEach(m => m.dispose()); skel.dispose(); releaseCharGeometry(def, lod); };
  charUpdate(C, 0, {});
  return C;
}
// a static copy of a character in its seated pose (used for the Time Trial ghost)
function charStaticGeometry(idOrDef) {
  const C = makeCharacter(idOrDef, 'lite'); C.root.updateMatrixWorld(true); C.skel.update();
  const src = C.meshes[0], g = new THREE.BufferGeometry(), pos = src.geometry.attributes.position, n = pos.count, out = new Float32Array(n * 3), v = new V3();
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i); src.applyBoneTransform(i, v); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; }
  g.setAttribute('position', new THREE.BufferAttribute(out, 3)); g.setIndex(src.geometry.index.clone()); g.computeVertexNormals(); g.computeBoundingSphere();
  C.dispose(); return g;
}

/* ---------- motion ---------- */
function newCharPose() {
  return { spin: 0, pY: 0, pZ: 0, pRx: 0, pRy: 0, pRz: 0, cRx: 0, cRy: 0, cRz: 0, hRx: 0, hRy: 0, hRz: 0, eyes: 1, browY: 0, browT: 0, mS: 1, mW: 1, frown: 0, tRx: 0, tRz: 0,
    hand: [new V3(), new V3()], hPole: [new V3(), new V3()], foot: [new V3(), new V3()], fPole: [new V3(), new V3()], wrist: [0, 0] };
}
// moves you can ask for: one-shots end by themselves, loops keep going until charLoop(C, null)
const CHAR_MOVES = { wave: 2.4, celebrate: 1.7, hit: 1.25, turbo: .9, cheer: 2.2 };
function charPlay(C, name) { if (!C || C.disposed) return; C.an.act = { name, t: 0, dur: CHAR_MOVES[name] || 1.5 }; }
function charLoop(C, name) { if (!C || C.disposed) return; if (C.an.loop !== name) { C.an.loop = name; C.an.loopT = 0; if (name) C.an.loopW = Math.min(C.an.loopW, .2); } }
const CW = { // the steering wheel in seat space (the seat point is kart (0, .70, -.48))
  c: new V3(0, .30, .67), tilt: .64, grip: [new V3(.2, -.02, .03), new V3(-.2, -.02, .03)]
};
const CH_SEAT = new V3(0, .70, -.48);
const _cq = new THREE.Quaternion(), _ce = new THREE.Euler(), _cv = new V3(), _cv2 = new V3(), _cv3 = new V3(), _cm = new THREE.Matrix4(), _cm2 = new THREE.Matrix4(), CDOWN = new V3(0, -1, 0);
function wheelGrip(i, steer, out) {
  _ce.set(CW.tilt, 0, -steer * 1.5, 'XYZ'); return out.copy(CW.grip[i]).applyEuler(_ce).add(CW.c);
}
const lerpK = (P, k, v, w) => { P[k] += (v - P[k]) * w; };
const env = (f, a = .15, b = .2) => Math.min(1, f / a, (1 - f) / b);
/* I: { steer, drift, boost, speed (0..1), driving } (all optional) */
function charUpdate(C, dt, I = {}) {
  if (!C || C.disposed) return;
  const A = C.an, P = C.pose, sm = A.sm, seated = C.seated; A.t += dt; const t = A.t;
  const k = 1 - Math.exp(-dt * 10);
  sm.steer += ((I.steer || 0) - sm.steer) * k; sm.drift += ((I.drift || 0) - sm.drift) * (1 - Math.exp(-dt * 6)); sm.boost += ((I.boost || 0) - sm.boost) * (1 - Math.exp(-dt * 5)); sm.sp += ((I.speed || 0) - sm.sp) * k;
  const s = sm.steer, d = sm.drift, b = sm.boost, sp = sm.sp, breath = Math.sin(t * 1.9);
  // ---- base pose ----
  if (seated) {
    P.pY = .004 * breath; P.pZ = 0; P.pRx = 0; P.pRy = 0; P.pRz = 0;
    P.cRx = .2 - .22 * b + .01 * breath; P.cRy = s * .12 + d * .1; P.cRz = -(s * .1 + d * .16);
    P.hRx = -.16 + .05 * b; P.hRy = s * .34 + d * .22 + (I.driving ? 0 : Math.sin(t * .55) * .2); P.hRz = -s * .07 - d * .05;
    for (let i = 0; i < 2; i++) { wheelGrip(i, s, P.hand[i]); P.hPole[i].set(i ? -.8 : .8, -.55, -.3); P.foot[i].set(i ? -.15 : .15, -.08, .5); P.fPole[i].set(i ? -.2 : .2, .7, .7); P.wrist[i] = 0; }
    P.tRx = -sp * .45 - b * .5 + Math.sin(t * (3 + sp * 9)) * (.05 + sp * .08); P.tRz = -s * .25 - d * .2;
  } else {
    const sway = Math.sin(t * .8);
    P.pY = C_LEGH - .012 + .006 * breath; P.pZ = 0; P.pRx = 0; P.pRy = sway * .05; P.pRz = sway * .02;
    P.cRx = .03 * breath; P.cRy = -sway * .04; P.cRz = -sway * .02;
    P.hRx = -.05 + Math.sin(t * .37) * .04; P.hRy = Math.sin(t * .5) * .22; P.hRz = Math.sin(t * .7) * .05;
    for (let i = 0; i < 2; i++) { const sg = i ? -1 : 1; P.hand[i].set(sg * .3, .02 + .008 * breath, .05); P.hPole[i].set(sg * .6, 0, -1); P.foot[i].set(sg * .125, -C_LEGH + .07, .02); P.fPole[i].set(0, 0, 1); P.wrist[i] = 0; }
    P.tRx = Math.sin(t * 1.3) * .06; P.tRz = Math.sin(t * .9) * .08;
  }
  P.spin = 0;
  P.eyes = d > .3 ? 1 - d * .25 : 1 + b * .12; P.browY = b * .012; P.browT = d * .2; P.mS = 1 + b * .5; P.mW = 1; P.frown = 0;
  // ---- loops (victory, sad, clap, drive demo) ----
  if (A.loop) { A.loopT = (A.loopT || 0) + dt; A.loopW = Math.min(1, A.loopW + dt * 3); } else A.loopW = Math.max(0, A.loopW - dt * 3);
  const lw = A.loopW * A.loopW * (3 - 2 * A.loopW), L = A.loop || A.lastLoop; if (A.loop) A.lastLoop = A.loop;
  if (lw > 0 && L) charLoopPose(C, P, L, lw, t, seated);
  // ---- one-shots ----
  if (A.act) {
    const a = A.act; a.t += dt; const f = a.t / a.dur;
    if (f >= 1) A.act = null; else charActPose(C, P, a.name, a.t, f, seated);
  }
  // ---- blink ----
  if ((A.blink -= dt) < 0) { A.bt = .16; A.blink = 2 + Math.random() * 3.5; if (Math.random() < .15) A.blink = .25; }
  if (A.bt > 0) { A.bt -= dt; const f = 1 - Math.abs(A.bt / .16 - .5) * 2; P.eyes = Math.min(P.eyes, 1 - f * .92); }
  charApply(C, P, dt);
}
function charLoopPose(C, P, L, w, t, seated) {
  if (L === 'victory') {
    for (let i = 0; i < 2; i++) { const sg = i ? -1 : 1, ph = Math.sin(t * 7 + i * Math.PI); _cv.set(sg * (.36 + .04 * ph), (seated ? .9 : 1.04) + .08 * ph, .1); P.hand[i].lerp(_cv, w); P.hPole[i].lerp(_cv2.set(sg, -.3, -.5), w); }
    lerpK(P, 'pY', P.pY + Math.abs(Math.sin(t * 7)) * (seated ? .03 : .12), w); lerpK(P, 'hRz', Math.sin(t * 3.5) * .16, w); lerpK(P, 'hRx', -.25, w); lerpK(P, 'cRx', seated ? .02 : -.08, w);
    lerpK(P, 'eyes', .38, w); lerpK(P, 'browY', .022, w); lerpK(P, 'mS', 1.9, w); lerpK(P, 'mW', 1.15, w); lerpK(P, 'browT', -.1, w);
  } else if (L === 'sad') {
    lerpK(P, 'cRx', seated ? .3 : .3, w); lerpK(P, 'hRx', .3, w); lerpK(P, 'hRy', Math.sin(t * .8) * .14, w); lerpK(P, 'hRz', .06, w);
    for (let i = 0; i < 2; i++) { const sg = i ? -1 : 1; P.hand[i].lerp(seated ? _cv.set(sg * .13, .03, .32) : _cv.set(sg * .14, -.05, .14), w); P.hPole[i].lerp(_cv2.set(sg, -.5, -.2), w); }
    lerpK(P, 'eyes', .62, w); lerpK(P, 'browT', -.38, w); lerpK(P, 'browY', -.006, w); lerpK(P, 'frown', 1, w); lerpK(P, 'mS', .8, w); lerpK(P, 'tRx', .25, w); lerpK(P, 'pY', P.pY - (seated ? .02 : .02), w);
  } else if (L === 'clap') {
    const c = Math.max(0, Math.sin(t * 9)); for (let i = 0; i < 2; i++) { const sg = i ? -1 : 1; P.hand[i].lerp(_cv.set(sg * (.035 + .09 * c), .44, .3), w); P.hPole[i].lerp(_cv2.set(sg, -.6, 0), w); }
    lerpK(P, 'mS', 1.5, w); lerpK(P, 'eyes', .55, w); lerpK(P, 'hRx', -.12 + Math.sin(t * 9) * .03, w); lerpK(P, 'cRx', .05, w);
  } else if (L === 'drivedemo') { // in the selection screen: steer left and right, then drift, on a loop
    const ph = (t % 6) / 6, st = Math.sin(t * 1.3) * .9, dr = ph > .55 && ph < .9 ? Math.sin((ph - .55) / .35 * Math.PI) : 0;
    const sgd = Math.sin(t * 1.3) >= 0 ? 1 : -1;
    lerpK(P, 'cRz', -(st * .1 + dr * sgd * .2), w); lerpK(P, 'hRy', st * .34 + dr * sgd * .2, w); lerpK(P, 'cRy', st * .12, w);
    for (let i = 0; i < 2; i++) P.hand[i].lerp(wheelGrip(i, st, _cv), w);
    lerpK(P, 'eyes', 1 - dr * .3, w); lerpK(P, 'browT', dr * .25, w); lerpK(P, 'tRz', -st * .3, w); lerpK(P, 'tRx', -.3, w);
  }
}
function charActPose(C, P, name, at, f, seated) {
  if (name === 'wave') {
    const w = env(f, .14, .16), sw = Math.sin(at * 11);
    P.hand[1].lerp(_cv.set(-.36 + sw * .07, (seated ? .8 : .96) + Math.abs(sw) * .03, .14), w); P.hPole[1].lerp(_cv2.set(-1, -.4, -.2), w); P.wrist[1] = sw * .5 * w;
    if (!seated) { P.hand[0].lerp(_cv.set(.27, .1, .12), w * .6); }
    lerpK(P, 'hRz', .14, w); lerpK(P, 'hRy', -.15, w); lerpK(P, 'mS', 1.5, w); lerpK(P, 'browY', .014, w); lerpK(P, 'cRz', .06, w);
  } else if (name === 'celebrate' || name === 'cheer') {
    const w = env(f, .08, .2);
    if (!seated && name === 'celebrate') {
      const j = at < .28 ? -Math.sin(at / .28 * Math.PI / 2) * .1 : at < .98 ? Math.sin((at - .28) / .7 * Math.PI) * .42 - .1 * Math.max(0, 1 - (at - .28) / .15) : -Math.sin(Math.min(1, (at - .98) / .3) * Math.PI) * .07;
      P.pY += j * w; P.spin = at > .28 && at < .98 ? (1 - Math.cos((at - .28) / .7 * Math.PI)) * Math.PI : 0;
      for (let i = 0; i < 2; i++) { const sg = i ? -1 : 1, up = at > .2 ? 1 : 0; P.hand[i].lerp(_cv.set(sg * (.26 + .06 * up), .1 + .72 * up, .1), w); P.hPole[i].lerp(_cv2.set(sg, -.3, -.4), w); P.foot[i].y += Math.max(0, j) * .9 * w; P.fPole[i].set(0, .2, 1); }
    } else {
      const ph = Math.sin(at * 9);
      for (let i = 0; i < 2; i++) { const sg = i ? -1 : 1; P.hand[i].lerp(_cv.set(sg * (.3 + .03 * ph), .74 + .08 * ph * (i ? -1 : 1), .12), w); P.hPole[i].lerp(_cv2.set(sg, -.3, -.4), w); }
      P.pY += Math.abs(ph) * .025 * w;
    }
    lerpK(P, 'eyes', .4, w); lerpK(P, 'mS', 1.9, w); lerpK(P, 'mW', 1.12, w); lerpK(P, 'browY', .022, w); lerpK(P, 'hRx', -.25, w);
  } else if (name === 'hit') {
    const w = env(f, .05, .35), dec = 1 - f;
    for (let i = 0; i < 2; i++) { const sg = i ? -1 : 1; P.hand[i].lerp(_cv.set(sg * (.36 + Math.sin(at * 23 + i) * .06), .62 + Math.sin(at * 19 + i * 2) * .08, .16), w); P.hPole[i].lerp(_cv2.set(sg, -.2, -.3), w); }
    lerpK(P, 'hRy', Math.sin(at * 24) * .55 * dec, w); lerpK(P, 'hRz', Math.sin(at * 17) * .2 * dec, w); lerpK(P, 'cRx', -.18, w);
    lerpK(P, 'eyes', .12, w); lerpK(P, 'mS', 1.7, w); lerpK(P, 'mW', .6, w); lerpK(P, 'browY', .02, w); lerpK(P, 'browT', -.25, w);
  } else if (name === 'turbo') {
    const w = env(f, .06, .5);
    lerpK(P, 'cRx', -.25, w); lerpK(P, 'hRx', -.12, w); lerpK(P, 'eyes', 1.25, w); lerpK(P, 'mS', 1.8, w); lerpK(P, 'mW', .75, w); lerpK(P, 'browY', .025, w); lerpK(P, 'tRx', -1, w);
  }
}
// two-bone reach: places the upper and lower bones of one limb (all in the parent's space)
function charLimb(C, ua, fa, hd, S, T, pole, a, b, wrist) {
  const B = C.bones, dv = _cv3.subVectors(T, S); let dist = dv.length(); if (dist < 1e-4) return;
  dv.divideScalar(dist);
  let k = 1; const max = (a + b) * 1.32;
  if (dist > a + b) { k = Math.min(dist, max) / (a + b); dist = Math.min(dist, max); }
  const A2 = a * k, B2 = b * k, dmin = Math.abs(A2 - B2) + .02; if (dist < dmin) dist = dmin;
  const x = (A2 * A2 - B2 * B2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, A2 * A2 - x * x));
  const pp = _cv2.copy(pole).addScaledVector(dv, -pole.dot(dv)); if (pp.lengthSq() < 1e-6) pp.set(0, 0, 1); pp.normalize();
  const E = _cv.copy(S).addScaledVector(dv, x).addScaledVector(pp, h), W = new V3().copy(S).addScaledVector(dv, dist);
  const u = B[ua], l = B[fa], hb = B[hd];
  u.position.copy(S); u.quaternion.setFromUnitVectors(CDOWN, _cv2.subVectors(E, S).normalize()); u.scale.set(1, k, 1);
  l.position.copy(E); l.quaternion.setFromUnitVectors(CDOWN, _cv2.subVectors(W, E).normalize()); l.scale.set(1, k, 1);
  hb.position.copy(W); hb.quaternion.copy(l.quaternion); if (wrist) hb.quaternion.multiply(_cq.setFromAxisAngle(_cv2.set(0, 0, 1), wrist));
}
function charApply(C, P, dt) {
  const B = C.bones, A = C.an, R = C.rest;
  B[CB.root].rotation.y = P.spin;
  B[CB.pelvis].position.set(0, P.pY, P.pZ); B[CB.pelvis].rotation.set(P.pRx, P.pRy, P.pRz);
  B[CB.chest].rotation.set(P.cRx, P.cRy, P.cRz);
  B[CB.head].rotation.set(P.hRx, P.hRy, P.hRz);
  B[CB.eyes].scale.set(1, Math.max(.06, P.eyes), 1);
  B[CB.browL].position.copy(R[CB.browL]).y += P.browY; B[CB.browR].position.copy(R[CB.browR]).y += P.browY;
  B[CB.browL].rotation.z = P.browT; B[CB.browR].rotation.z = -P.browT;
  B[CB.mouth].scale.set(P.mW, P.mS, 1); B[CB.mouth].rotation.z = P.frown * Math.PI; B[CB.mouth].position.copy(R[CB.mouth]).y += P.frown * .025;
  // hair tails
  const st = C.def.look.hair.style;
  if (st === 'pigtails' || st === 'puffs') { B[CB.tailA].rotation.set(P.tRx * .6, 0, .25 + P.tRz * .5); B[CB.tailC].rotation.set(P.tRx * .6, 0, -.25 + P.tRz * .5); }
  else if (st === 'ponytail') { B[CB.tailA].rotation.set(.35 + P.tRx * .5, 0, P.tRz * .6); B[CB.tailB].rotation.set(.4 + P.tRx * .4, 0, P.tRz * .5); }
  else if (st === 'braid') { B[CB.tailA].rotation.set(P.tRx * .3, 0, P.tRz * .3); B[CB.tailB].rotation.set(P.tRx * .25, 0, P.tRz * .3); }
  else if (st === 'long' || st === 'curlylong') { B[CB.tailA].rotation.set(Math.min(0, P.tRx) * .4 - P.hRx * .5, 0, P.tRz * .15 - P.hRz * .4); }
  else if (st === 'cap') { B[CB.tailC].rotation.set(P.tRx * .5 + Math.sin(A.t * 6) * .08, 0, P.tRz * .6 + Math.sin(A.t * 4.3) * .1); }
  else if (st === 'beanie') { A.spin += dt * (3 + A.sm.sp * 24 + A.sm.boost * 20); B[CB.tailC].rotation.set(0, A.spin, 0); }
  // limbs: targets are in root space; solve in the chest (arms) and pelvis (legs) spaces
  const pel = B[CB.pelvis], ch = B[CB.chest];
  pel.updateMatrix(); ch.updateMatrix();
  _cm.copy(pel.matrix).invert();                       // root -> pelvis
  _cm2.multiplyMatrices(pel.matrix, ch.matrix).invert(); // root -> chest
  const T = new V3(), Pl = new V3(), oy = C.seated ? 0 : C_LEGH; // targets are in seat space (standing: the pelvis rest height is added)
  for (let i = 0; i < 2; i++) {
    T.copy(P.hand[i]); T.y += oy; T.applyMatrix4(_cm2); Pl.copy(P.hPole[i]).transformDirection(_cm2);
    charLimb(C, i ? CB.uaR : CB.uaL, i ? CB.faR : CB.faL, i ? CB.hdR : CB.hdL, C_SH[i], T, Pl, C_ARM[0], C_ARM[1], P.wrist[i]);
    T.copy(P.foot[i]); T.y += oy; T.applyMatrix4(_cm); Pl.copy(P.fPole[i]).transformDirection(_cm);
    charLimb(C, i ? CB.thR : CB.thL, i ? CB.shR : CB.shL, i ? CB.ftR : CB.ftL, C_HIP[i], T, Pl, C_LEG[0], C_LEG[1], 0);
    const ft = B[i ? CB.ftR : CB.ftL]; ft.quaternion.identity(); // feet stay level
    if (C.seated) ft.quaternion.setFromEuler(_ce.set(-.5, 0, 0));
  }
}
