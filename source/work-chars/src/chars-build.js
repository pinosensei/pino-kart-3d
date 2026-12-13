
/* ---------- shared skeleton ----------
   One rig for everyone. Limb bones are children of the chest (arms) or pelvis (legs) and are
   placed by a small two-bone solver each frame, so arms can reach the wheel and wave freely. */
const CB = { root: 0, pelvis: 1, chest: 2, head: 3, eyes: 4, browL: 5, browR: 6, mouth: 7, uaL: 8, faL: 9, hdL: 10, uaR: 11, faR: 12, hdR: 13, thL: 14, shL: 15, ftL: 16, thR: 17, shR: 18, ftR: 19, tailA: 20, tailB: 21, tailC: 22 };
const C_PARENT = [-1, 0, 1, 2, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 3, 20, 3];
const C_HC = new V3(0, .30, 0);           // head centre, in head-bone space
const C_ARM = [.28, .26], C_LEG = [.30, .28], C_LEGH = .665; // limb lengths, pelvis height when standing
const C_SH = [new V3(.25, .34, 0), new V3(-.25, .34, 0)], C_HIP = [new V3(.11, -.03, 0), new V3(-.11, -.03, 0)];
// rest positions relative to each bone's parent (tails are set per hairstyle)
function charRest(tails) {
  const R = [[0, 0, 0], [0, 0, 0], [0, .1, 0], [0, .42, 0], [0, .28, 0], [.12, .415, .3], [-.12, .415, .3], [0, .16, .305],
    [.25, .34, 0], [.25, .06, 0], [.25, -.2, 0], [-.25, .34, 0], [-.25, .06, 0], [-.25, -.2, 0],
    [.11, -.03, 0], [.11, -.33, 0], [.11, -.61, 0], [-.11, -.03, 0], [-.11, -.33, 0], [-.11, -.61, 0],
    tails.A || [0, .3, -.3], tails.B || [0, -.2, 0], tails.C || [0, .3, 0]];
  return R.map(a => new V3(...a));
}
function charRestWorld(rest) { const W = []; rest.forEach((p, k) => W.push(C_PARENT[k] < 0 ? p.clone() : p.clone().add(W[C_PARENT[k]]))); return W; }

/* ---------- shared shape cache (every character reuses the same basic shapes) ---------- */
const CGEO = new Map();
function cgeo(key, make) {
  let g = CGEO.get(key);
  if (!g) {
    g = make();
    for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
    if (!g.index) { const n = g.attributes.position.count, ix = new (n > 65535 ? Uint32Array : Uint16Array)(n); for (let k = 0; k < n; k++) ix[k] = k; g.setIndex(new THREE.BufferAttribute(ix, 1)); }
    CGEO.set(key, g);
  }
  return g;
}
const CSEG = { full: 1, lite: .5 };
const cS = (q, w, h) => cgeo('s' + Math.round(w * q) + 'x' + Math.round(h * q), () => new THREE.SphereGeometry(1, Math.max(6, Math.round(w * q)), Math.max(4, Math.round(h * q))));
const cSp = (q, w, h, ps, pl, ts, tl) => cgeo('sp' + [Math.round(w * q), Math.round(h * q), ps, pl, ts, tl].map(v => +(+v).toFixed(3)).join(','), () => new THREE.SphereGeometry(1, Math.max(8, Math.round(w * q)), Math.max(4, Math.round(h * q)), ps, pl, ts, tl));
const cCap = (q, r, len) => cgeo('c' + r + ',' + len + ',' + q, () => new THREE.CapsuleGeometry(r, len, Math.max(2, Math.round(4 * q)), Math.max(6, Math.round(14 * q))));
const cCyl = (q, rt, rb, h, open = false) => cgeo('y' + [rt, rb, h, open, q].join(','), () => new THREE.CylinderGeometry(rt, rb, h, Math.max(8, Math.round(20 * q)), 1, open));
const cCone = (q, r, h, rs = 12) => cgeo('k' + [r, h, Math.round(rs * q)].join(','), () => new THREE.ConeGeometry(r, h, Math.max(5, Math.round(rs * q))));
const cTor = (q, r, tube, arc = TAU, rs = 8, ts = 24) => cgeo('t' + [r, tube, +arc.toFixed(3), Math.round(rs * q), Math.round(ts * q)].join(','), () => new THREE.TorusGeometry(r, tube, Math.max(4, Math.round(rs * q)), Math.max(8, Math.round(ts * q)), arc));
const cBox = (q, x, y, z, r) => cgeo('b' + [x, y, z, r, q].join(','), () => new RoundedBoxGeometry(x, y, z, q < 1 ? 1 : 2, r));
const cCirc = (q, r, s0 = 0, len = TAU) => cgeo('o' + [r, s0, +len.toFixed(3), q].join(','), () => new THREE.CircleGeometry(r, Math.max(8, Math.round(20 * q)), s0, len));
function cShape(name) { // flat emblems, extruded a little
  return cgeo('e:' + name, () => {
    const s = new THREE.Shape(), P2 = (pts, close = true) => { s.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) s.lineTo(pts[k][0], pts[k][1]); if (close) s.closePath(); };
    if (name === 'bolt') P2([[.15, 1], [-.45, -.05], [-.02, -.05], [-.2, -1], [.45, .15], [.02, .15], [.3, 1]]);
    else if (name === 'heart') { s.moveTo(0, -.85); s.bezierCurveTo(-.2, -.6, -1, -.2, -1, .3); s.bezierCurveTo(-1, .85, -.35, 1, 0, .55); s.bezierCurveTo(.35, 1, 1, .85, 1, .3); s.bezierCurveTo(1, -.2, .2, -.6, 0, -.85); }
    else if (name === 'flame') { s.moveTo(0, -1); s.bezierCurveTo(.75, -1, .9, -.2, .45, .35); s.bezierCurveTo(.5, .05, .25, -.05, .2, .1); s.bezierCurveTo(.4, .55, .1, .9, -.05, 1); s.bezierCurveTo(0, .6, -.35, .45, -.55, .15); s.bezierCurveTo(-.85, -.3, -.7, -1, 0, -1); }
    else if (name === 'star') { for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? .45 : 1; k ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); }
    else s.absarc(0, 0, 1, 0, TAU, false);
    const g = new THREE.ExtrudeGeometry(s, { depth: .35, bevelEnabled: true, bevelThickness: .12, bevelSize: .1, bevelSegments: 2, curveSegments: 10 });
    return g.translate(0, 0, -.2);
  });
}

const CTMP = { m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), s: new V3(), p: new V3(), c: new THREE.Color() };
const shade = (hex, f) => '#' + new THREE.Color(hex).multiplyScalar(f).getHexString();
const mixC = (a, b, f) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), f).getHexString();

/* Parts: collects shapes per material kind (m matte, h hair, g gloss, s shine), each tied to one bone */
class CParts {
  constructor(lod, restW) { this.lod = lod; this.q = CSEG[lod]; this.full = lod === 'full'; this.W = restW; this.k = { m: [], h: [], g: [], s: [] }; }
  // pos is relative to the bone's rest position (or to the head centre when hc is true)
  add(kind, geo, bone, col, pos, scl = 1, rot, quat) {
    const T = CTMP, g = geo.clone(), base = this.W[bone];
    T.p.set(pos[0] + base.x, pos[1] + base.y, pos[2] + base.z);
    if (quat) T.q.copy(quat); else T.q.setFromEuler(T.e.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0, rot && rot[3] || 'XYZ'));
    if (typeof scl === 'number') T.s.setScalar(scl); else T.s.set(scl[0], scl[1], scl[2]);
    g.applyMatrix4(T.m.compose(T.p, T.q, T.s));
    const n = g.attributes.position.count, c = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    T.c.set(col);
    for (let i = 0; i < n; i++) { c[i * 3] = T.c.r; c[i * 3 + 1] = T.c.g; c[i * 3 + 2] = T.c.b; si[i * 4] = bone; sw[i * 4] = 1; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    this.k[kind].push(g); return g;
  }
  // a shape that points from a base point along a direction (cones, capsules, spikes)
  along(kind, geo, bone, col, base, dir, dist, scl = 1, roll = 0) {
    const d = CTMP.p.set(...dir).normalize(), q = new THREE.Quaternion().setFromUnitVectors(UP, d);
    if (roll) q.multiply(new THREE.Quaternion().setFromAxisAngle(UP, roll));
    return this.add(kind, geo, bone, col, [base[0] + d.x * dist, base[1] + d.y * dist, base[2] + d.z * dist], scl, null, q);
  }
  // head-centre relative helpers
  hc(p, bone = CB.head) { const a = this.W[CB.head], b = this.W[bone]; return [p[0] + C_HC.x + a.x - b.x, p[1] + C_HC.y + a.y - b.y, p[2] + C_HC.z + a.z - b.z]; }
  merge() {
    const out = {};
    for (const key of Object.keys(this.k)) {
      const list = this.k[key]; if (!list.length) continue;
      out[key] = mergeGeometries(list); list.forEach(g => g.dispose());
    }
    return out;
  }
}

/* ---------- hairstyles (head-bone space; head centre is C_HC, radius about .34) ---------- */
const C_TAILS = {
  pigtails: { A: [.32, .42, -.12], C: [-.32, .42, -.12] }, puffs: { A: [.22, .54, -.04], C: [-.22, .54, -.04] }, ponytail: { A: [0, .55, -.33], B: [0, -.1, -.2] },
  braid: { A: [.22, .22, -.2], B: [.06, -.24, .08] }, long: { A: [0, .36, -.22] }, curlylong: { A: [0, .36, -.22] }, cap: { C: [0, .64, -.02] }, beanie: { C: [0, .7, 0] }
};
function hairCrown(P, col, edgeY = .13, R = .362, fw = 1, dz = -.012) {
  const th = Math.acos(THREE.MathUtils.clamp(edgeY / R, -1, 1));
  P.add('h', cSp(P.q, 32, 18, 0, TAU, 0, th), CB.head, col, P.hc([0, .012, dz]), [R * fw, R * .97, R * 1.01]);
}
function hairBack(P, col, bottomY = -.18, gap = 1.05, R = .368, fw = 1, top = .29) {
  const t0 = Math.PI * top, t1 = Math.acos(THREE.MathUtils.clamp(bottomY / R, -1, 1));
  P.add('h', cSp(P.q, 30, 12, Math.PI / 2 + gap, TAU - 2 * gap, t0, t1 - t0), CB.head, col, P.hc([0, 0, -.016]), [R * fw, R * .97, R * 1.02]);
}
const hdir = (x, y, z) => new V3(x, y, z).normalize();
function hairOnHead(P, kind, geo, col, dir, dist, scl, roll = 0) { const d = hdir(...dir); return P.along(kind, geo, CB.head, col, P.hc([0, 0, 0]), [d.x, d.y, d.z], dist, scl, roll); }
function fringe(P, col, n, y, span, r, scl, z = .3) {
  for (let k = 0; k < n; k++) {
    const u = n === 1 ? 0 : k / (n - 1) * 2 - 1, x = u * span, d = hdir(x, y, z);
    P.add('h', cS(P.q, 14, 10), CB.head, k % 2 ? shade(col, 1.08) : col, P.hc([d.x * .335, d.y * .335, d.z * .335]), [r * scl[0], r * scl[1], r * scl[2]], [-.4 + Math.abs(u) * .2, u * .5, -u * .35]);
  }
}
function buildHair(P, look) {
  const H = look.hair, c = H.col, c2 = H.col2 || shade(c, 1.25), fw = look.fw || 1, q = P.q, full = P.full;
  const sph = cS(q, 16, 12);
  switch (H.style) {
    case 'spiky': {
      hairCrown(P, c, .17, .36, fw); hairBack(P, c, -.17, 1.15, .366, fw);
      const dirs = [[0, 1, -.15], [.48, .85, -.15], [-.48, .85, -.15], [0, .72, -.72], [.55, .58, -.6], [-.55, .58, -.6], [.86, .42, -.2], [-.86, .42, -.2], [0, .3, -.95], [.3, .95, .25], [-.3, .95, .25]];
      const cone = cCone(q, .105, .32, 10), tip = cCone(q, .056, .14, 8);
      for (const d of dirs) { const n = hdir(...d); hairOnHead(P, 'h', cone, c, d, .27 + .16, 1); P.along('h', tip, CB.head, c2, P.hc([0, 0, 0]), [n.x, n.y, n.z], .27 + .25, 1); }
      for (const x of [-.13, 0, .13]) { const b = P.hc([x, .2, .26]); P.along('h', cCone(q, .075, .21, 8), CB.head, c, b, [x * .9, -.55, .75], .07, 1); }
      break;
    }
    case 'fauxhawk': {
      hairCrown(P, c, .1, .356, fw); hairBack(P, c, -.12, 1.2, .362, fw);
      const cone = cCone(q, .11, .34, 10), tip = cCone(q, .05, .13, 8);
      for (let k = 0; k < 7; k++) { const a = .75 - k * .36, d = [0, Math.cos(a), Math.sin(a)], n = hdir(...d), sc = k ? 1 - k * .06 : 1.1; P.along('h', cone, CB.head, k % 2 ? shade(c, 1.15) : c, P.hc([0, 0, 0]), [n.x, n.y, n.z], .28 + .17 * sc, [1, sc, .7]); P.along('h', tip, CB.head, c2, P.hc([0, 0, 0]), [n.x, n.y, n.z], .28 + .3 * sc, [1, sc, .7]); }
      break;
    }
    case 'sidepart': {
      hairCrown(P, c, .15, .362, fw); hairBack(P, c, -.2, 1.1, .368, fw);
      P.add('h', sph, CB.head, c, P.hc([.06, .25, .17]), [.25 * fw, .1, .16], [-.35, 0, -.22]);
      P.add('h', sph, CB.head, shade(c, 1.12), P.hc([.17, .2, .2]), [.14, .08, .12], [-.5, .3, -.5]);
      P.add('h', sph, CB.head, c, P.hc([-.19, .19, .18]), [.11, .08, .12], [-.4, -.4, .2]);
      for (const s of [-1, 1]) P.add('h', sph, CB.head, c, P.hc([s * .31 * fw, .0, .02]), [.06, .13, .11]);
      break;
    }
    case 'curly': case 'curlylong': {
      hairCrown(P, c, .14, .36, fw); hairBack(P, c, H.style === 'curly' ? -.13 : -.28, 1.1, .366, fw);
      const n = full ? 34 : 18, curl = cS(q, 12, 9);
      for (let k = 0; k < n; k++) {
        const y = 1 - (k + .5) / n * 1.15, r = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.39996;
        const d = new V3(Math.cos(a) * r, y, Math.sin(a) * r); if (d.y < .25 && d.z > .2) continue; if (d.y < -.1) continue;
        P.add('h', curl, CB.head, k % 3 ? c : shade(c, 1.18), P.hc([d.x * .36 * fw, d.y * .36 + .02, d.z * .36 - .01]), .095 + (k % 2) * .015);
      }
      for (const x of [-.16, -.05, .07, .17]) { const d = hdir(x, .38, .3); P.add('h', curl, CB.head, shade(c, 1.1), P.hc([d.x * .34, d.y * .34, d.z * .34]), .08); }
      if (H.style === 'curlylong') {
        for (let row = 0; row < (full ? 4 : 3); row++) for (let k = -2; k <= 2; k++) {
          const y = -.02 - row * .12, x = k * .11 * (1 - row * .06);
          P.add('h', curl, CB.tailA, (k + row) % 2 ? c : shade(c, 1.15), [x, y - .1, -.03 - Math.abs(k) * .03 + row * .01], .1 - row * .006);
        }
        // flower
        const fc = H.flower || '#ff7a2e', f0 = P.hc([-.27 * fw, .2, .14]);
        for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; P.add('m', cS(q, 10, 8), CB.head, fc, [f0[0] + Math.cos(a) * .055 * .3, f0[1] + Math.sin(a) * .055, f0[2] + Math.cos(a) * .055 * .9], .045); }
        P.add('m', cS(q, 10, 8), CB.head, H.flower2 || '#ffd23f', [f0[0] - .02, f0[1], f0[2] + .03], .035);
      }
      break;
    }
    case 'hightop': {
      hairCrown(P, c, .06, .352, fw, -.006);
      P.add('h', cS(q, 26, 18), CB.head, c, P.hc([0, .19, -.03]), [.325 * fw, .3, .32]);
      const bump = cS(q, 10, 8);
      for (let k = 0; k < (full ? 26 : 12); k++) { const y = 1 - (k + .5) / (full ? 26 : 12) * 1.1, r = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.39996, d = new V3(Math.cos(a) * r, y, Math.sin(a) * r); if (d.y < .1 && d.z > .3) continue; P.add('h', bump, CB.head, k % 2 ? shade(c, 1.35) : shade(c, 1.15), P.hc([d.x * .31 * fw, .19 + d.y * .285, -.03 + d.z * .305]), .055); }
      // hairline edge
      P.add('h', cTor(q, .25, .018, Math.PI * 1.1, 6, 20), CB.head, c, P.hc([0, .17, .02]), [fw, 1, .95], [Math.PI / 2 + .25, 0, -.05 + Math.PI * -.05]);
      break;
    }
    case 'mop': case 'messy': {
      hairCrown(P, c, .14, .362, fw); hairBack(P, c, -.16, 1.1, .368, fw);
      const tuft = cS(q, 12, 9), dirs = [[0, 1, 0], [.6, .75, .1], [-.6, .75, .1], [.3, .8, -.5], [-.35, .8, -.5], [0, .55, -.85], [.8, .4, -.4], [-.8, .4, -.4], [.85, .35, .3], [-.85, .35, .3]];
      dirs.forEach((d, k) => { const n = hdir(...d); P.add('h', tuft, CB.head, k % 2 ? c : shade(c, 1.15), P.hc([n.x * .34, n.y * .34 + .02, n.z * .34]), [.15, .09, .13], [n.z * .9 + (k % 3) * .2, k * .7, -n.x * .9]); });
      for (const [x, r] of [[-.18, .5], [-.06, -.3], [.07, .35], [.18, -.4]]) { const d = hdir(x, .38, .32); P.add('h', tuft, CB.head, c, P.hc([d.x * .33, d.y * .33 - .01, d.z * .33]), [.07, .12, .06], [-.4, 0, r]); }
      if (H.style === 'messy') { // cat-ear headband
        P.add('m', cTor(q, .37, .022, Math.PI, 6, 28), CB.head, '#2a2f3d', P.hc([0, .02, -.04]), [fw, 1, 1], [-.35, 0, 0]);
        for (const s of [-1, 1]) {
          const b = P.hc([s * .22 * fw, .32, -.12]);
          P.along('m', cCone(q, .11, .2, 4), CB.head, H.ears || '#22c55e', b, [s * .45, 1, -.15], .08, [1, 1, .55], Math.PI / 4);
          P.along('m', cCone(q, .06, .12, 4), CB.head, '#ffd0e4', [b[0], b[1], b[2] + .03], [s * .45, 1, -.15], .07, [1, 1, .5], Math.PI / 4);
        }
      }
      break;
    }
    case 'pigtails': {
      hairCrown(P, c, .14, .362, fw); hairBack(P, c, -.12, 1.15, .368, fw);
      fringe(P, c, 5, .32, .22, .085, [1.1, .85, .55]);
      for (const s of [-1, 1]) P.add('h', sph, CB.head, c, P.hc([s * .31 * fw, -.06, .1]), [.06, .15, .08], [0, 0, s * .1]);
      for (const [bone, s] of [[CB.tailA, 1], [CB.tailC, -1]]) {
        P.add('m', cTor(q, .06, .026, TAU, 6, 16), bone, H.tie || '#ff4f9a', [0, 0, 0], 1, [0, 0, Math.PI / 2]);
        P.add('h', cCap(q, .095, .24), bone, c, [s * .045, -.18, -.02], [1, 1, .9], [0, 0, s * .16]);
        P.add('h', sph, bone, shade(c, 1.12), [s * .08, -.35, -.03], [.07, .09, .07]);
        if (full) P.add('m', cS(q, 10, 8), bone, H.tie || '#ff4f9a', [s * .02, .05, .02], .035);
      }
      break;
    }
    case 'long': {
      hairCrown(P, c, .15, .362, fw); hairBack(P, c, -.28, 1.1, .368, fw);
      P.add('h', cSp(q, 24, 14, 0, Math.PI, 0, Math.PI), CB.tailA, c, [0, -.25, -.03], [.31 * fw, .46, .13], [0, Math.PI, 0]); // hanging sheet behind
      P.add('h', cS(q, 20, 14), CB.tailA, shade(c, .92), [0, -.28, -.02], [.3 * fw, .44, .12]);
      for (const s of [-1, 1]) P.add('h', sph, CB.head, c, P.hc([s * .3 * fw, -.12, .1]), [.07, .2, .08], [0, 0, s * .06]);
      P.add('h', sph, CB.head, c, P.hc([.07, .21, .22]), [.21, .085, .12], [-.45, .1, -.2]);
      P.add('h', sph, CB.head, shade(c, 1.12), P.hc([-.13, .2, .23]), [.12, .07, .1], [-.45, -.3, .35]);
      P.add('m', cTor(q, .366, .026, Math.PI * 1.04, 6, 30), CB.head, H.band || '#9d7bff', P.hc([0, .0, .0]), [fw, 1.02, 1], [-.62, 0, -.02]);
      break;
    }
    case 'ponytail': {
      hairCrown(P, c, .14, .362, fw); hairBack(P, c, -.13, 1.1, .368, fw);
      for (const s of [-1, 1]) P.add('h', sph, CB.head, s > 0 ? c : shade(c, 1.12), P.hc([s * .17, .19, .24]), [.13, .08, .09], [-.5, s * .35, s * -.45]);
      P.add('h', sph, CB.head, c, P.hc([0, .25, .18]), [.17, .09, .12], [-.6, 0, 0]);
      P.add('h', cS(q, 14, 10), CB.head, c, P.hc([0, .21, -.27]), [.12, .1, .1]);
      P.add('m', cTor(q, .07, .036, TAU, 6, 16), CB.tailA, H.tie || '#ffd23f', [0, 0, 0], 1, [.35, 0, 0]);
      P.add('h', cS(q, 16, 12), CB.tailA, shade(c, 1.12), [0, -.04, -.1], [.11, .11, .14], [.5, 0, 0]);
      P.add('h', cCap(q, .095, .17), CB.tailB, c, [0, -.12, -.02], 1, [.1, 0, 0]);
      P.add('h', cCap(q, .06, .1), CB.tailB, shade(c, 1.25), [0, -.14, -.07], 1, [.1, 0, 0]);
      P.add('h', cCone(q, .095, .2, 12), CB.tailB, shade(c, 1.1), [0, -.32, -.03], 1, [Math.PI + .12, 0, 0]);
      break;
    }
    case 'puffs': {
      hairCrown(P, c, .1, .352, fw, -.006); hairBack(P, c, -.08, 1.2, .356, fw);
      const lump = cS(q, 12, 9);
      for (const [bone, s] of [[CB.tailA, 1], [CB.tailC, -1]]) {
        P.add('m', cTor(q, .1, .032, TAU, 6, 18), bone, H.tie || '#2fc4b2', [0, 0, 0], 1, [0, 0, s * -.75 + Math.PI / 2]);
        P.add('h', cS(q, 20, 14), bone, c, [s * .1, .13, 0], .19);
        for (let k = 0; k < (full ? 9 : 5); k++) { const a = k * 2.4, y = .25 - k * .05; P.add('h', lump, bone, k % 2 ? shade(c, 1.2) : c, [s * .1 + Math.cos(a) * .15, .13 + y * .5, Math.sin(a) * .15], .09); }
      }
      break;
    }
    case 'braid': {
      hairCrown(P, c, .15, .362, fw); hairBack(P, c, -.16, 1.1, .368, fw);
      P.add('h', sph, CB.head, c, P.hc([-.05, .22, .22]), [.22, .085, .12], [-.5, -.15, .28]);
      P.add('h', sph, CB.head, shade(c, 1.1), P.hc([.15, .2, .21]), [.13, .07, .1], [-.5, .3, -.3]);
      for (const s of [-1, 1]) P.add('h', sph, CB.head, c, P.hc([s * .3 * fw, -.07, .08]), [.06, .14, .08]);
      const seg = cS(q, 14, 10);
      for (let k = 0; k < 3; k++) P.add('h', seg, CB.tailA, k % 2 ? shade(c, 1.15) : c, [.02 * k, -.07 - k * .085, .03 * k], [.085, .065, .08], [0, 0, k % 2 ? .3 : -.3]);
      for (let k = 0; k < 3; k++) P.add('h', seg, CB.tailB, k % 2 ? shade(c, 1.15) : c, [.01 * k, -.04 - k * .08, .02 * k], [.075 - k * .006, .06, .07], [0, 0, k % 2 ? .3 : -.3]);
      P.add('m', cTor(q, .045, .02, TAU, 6, 14), CB.tailB, '#7cc8ff', [.03, -.25, .06], 1, [Math.PI / 2, 0, 0]);
      P.add('h', cCone(q, .06, .14, 10), CB.tailB, shade(c, 1.1), [.035, -.33, .07], 1, [Math.PI, 0, 0]);
      // snowflake clip
      const sc = P.hc([-.21 * fw, .2, .22]), w = H.clip || '#ffffff';
      for (let k = 0; k < 3; k++) P.add('m', cBox(q, .13, .022, .022, .008), CB.head, w, sc, 1, [-.4, -.55, k * Math.PI / 3, 'YXZ']);
      P.add('g', cS(q, 8, 6), CB.head, '#9fdcff', [sc[0] + .01, sc[1], sc[2] + .015], .024);
      break;
    }
    case 'bob': {
      hairCrown(P, c, .15, .362, fw); hairBack(P, c, -.22, .95, .385, fw * 1.02, .3);
      fringe(P, c, 5, .3, .24, .09, [1.15, .8, .5]);
      const b0 = P.hc([0, .35, -.06]), bc = H.bow || '#ffffff';
      for (const s of [-1, 1]) P.add('m', cCone(q, .11, .23, 10), CB.head, bc, [b0[0] + s * .12, b0[1], b0[2]], [1, 1, .55], [0, 0, s * Math.PI / 2]);
      P.add('m', cS(q, 12, 9), CB.head, H.bow2 || '#ff4fa3', b0, .065);
      break;
    }
    case 'cap': {
      hairCrown(P, c, .02, .352, fw, -.006); hairBack(P, c, -.14, 1.25, .358, fw);
      const cc = H.cap || '#ff5a36';
      P.add('m', cSp(q, 30, 12, 0, TAU, 0, Math.PI * .44), CB.head, cc, P.hc([0, .03, -.01]), [.372 * fw, .37, .38]);
      P.add('m', cBox(q, .3, .03, .24, .014), CB.head, cc, P.hc([0, .16, -.42]), 1, [.28, 0, 0]);
      P.add('m', cTor(q, .37, .02, Math.PI * .55, 6, 16), CB.head, H.cap2 || '#ffffff', P.hc([0, .14, -.01]), [fw, 1, 1.02], [-Math.PI / 2, 0, Math.PI * .225]);
      P.add('m', cS(q, 10, 8), CB.head, H.cap2 || '#ffffff', P.hc([0, .38, 0]), .035);
      P.add('h', sph, CB.head, c, P.hc([0, .15, .3]), [.15, .06, .06], [-.4, 0, 0]);
      P.add('m', cCyl(q, .012, .012, .26), CB.tailC, '#2a2f3d', [0, .13, 0]);
      P.add('m', cS(q, 12, 9), CB.tailC, H.cap2 || '#ffffff', [0, .28, 0], .065);
      break;
    }
    case 'pixie': {
      hairCrown(P, c, .15, .358, fw); hairBack(P, c, -.05, 1.15, .362, fw);
      P.add('h', sph, CB.head, c, P.hc([.11, .23, .19]), [.21, .08, .13], [-.45, .25, -.38]);
      P.add('h', sph, CB.head, shade(c, 1.15), P.hc([-.14, .21, .2]), [.11, .07, .09], [-.4, -.4, .3]);
      for (const [x, z] of [[.18, -.25], [-.18, -.25], [0, -.32]]) P.add('h', cCone(q, .07, .16, 8), CB.head, c, P.hc([x, .02, z]), 1, [-2.4, 0, -x * 2]);
      P.add('m', cShape('star'), CB.head, H.clip || '#ff4fa3', P.hc([-.23 * fw, .19, .21]), .06, [-.3, -.6, .2]);
      break;
    }
    case 'beanie': {
      hairCrown(P, c, .02, .352, fw, -.006); hairBack(P, c, -.15, 1.2, .358, fw);
      P.add('m', cSp(q, 30, 14, 0, TAU, 0, Math.PI * .45), CB.head, H.hat || '#ffc531', P.hc([0, .05, -.01]), [.375 * fw, .4, .38]);
      P.add('m', cTor(q, .36, .045, TAU, 8, 32), CB.head, H.hat2 || '#c0392b', P.hc([0, .12, -.01]), [fw, 1, 1.04], [Math.PI / 2 - .08, 0, 0]);
      P.add('m', cTor(q, .3, .028, TAU, 6, 28), CB.head, H.hat2 || '#c0392b', P.hc([0, .27, -.01]), [fw, 1, 1.03], [Math.PI / 2 - .06, 0, 0]);
      P.add('m', cCyl(q, .02, .02, .1), CB.tailC, '#2a2f3d', [0, .03, 0]);
      P.add('m', cBox(q, .56, .022, .085, .01), CB.tailC, H.hat2 || '#c0392b', [0, .085, 0], 1, [.12, 0, 0]);
      P.add('m', cS(q, 10, 8), CB.tailC, H.hat || '#ffc531', [0, .1, 0], .04);
      break;
    }
  }
}

/* ---------- face, body and outfit ---------- */
function buildFace(P, look) {
  const q = P.q, full = P.full, fw = look.fw || 1, sk = look.skin, E = look.eyes || {}, sz = E.size || 1;
  // head, ears, neck
  P.add('m', cS(q, 32, 24), CB.head, sk, P.hc([0, 0, 0]), [.34 * fw, .32, .328]);
  for (const s of [-1, 1]) P.add('m', cS(q, 12, 9), CB.head, sk, P.hc([s * .33 * fw, -.04, -.01]), [.04, .075, .06]);
  P.add('m', cCyl(q, .078, .085, .16), CB.chest, sk, [0, .44, 0]);
  // nose
  const nose = { button: [.034, 1, .85], small: [.026, 1, .8], round: [.044, 1, .85], wide: [.042, 1.4, .8] }[look.nose || 'button'];
  P.add('m', cS(q, 12, 9), CB.head, new THREE.Color(sk).getHSL({}).l > .55 ? mixC(sk, '#d9806e', .2) : shade(sk, .86), P.hc([0, -.075, .322]), [nose[0] * nose[1], nose[0] * .85, nose[0] * nose[2]]);
  // cheeks and freckles
  if (look.cheeks > 0) for (const s of [-1, 1]) P.add('m', cS(q, 12, 8), CB.head, mixC(sk, '#ff6f8a', .25 + .3 * look.cheeks), P.hc([s * .195 * fw, -.115, .262]), [.058, .036, .02], [0, s * .62, 0]);
  if (look.freckles && full) for (const s of [-1, 1]) for (const [x, y] of [[.15, -.075], [.19, -.06], [.225, -.085], [.175, -.1]]) {
    const z = Math.sqrt(Math.max(0, .328 * .328 - x * x - y * y)) + .004; P.add('m', cS(q, 6, 4), CB.head, look.freckles, P.hc([s * x * fw, y, z]), .011);
  }
  if (look.plaster) P.add('m', cBox(q, .1, .036, .02, .008), CB.head, '#fff0d8', P.hc([.205 * fw, -.06, .262]), 1, [0, .62, -.35]);
  if (look.earrings) for (const s of [-1, 1]) P.add('g', cS(q, 8, 6), CB.head, look.earrings, P.hc([s * .335 * fw, -.13, .0]), .022);
  // eyes (one bone, so a blink squashes both)
  const shp = { round: [1, 1.14], soft: [1, 1.02], bold: [1.02, 1.0], sharp: [1.06, .86] }[E.shape || 'round'];
  for (const s of [-1, 1]) {
    const yaw = s * .33, n = new V3(Math.sin(yaw), 0, Math.cos(yaw)), c0 = P.hc([s * .125 * fw, -.02, .287], CB.eyes);
    const at = d => [c0[0] + n.x * d, c0[1], c0[2] + n.z * d], rot = [0, yaw, 0];
    P.add('g', cS(q, 18, 14), CB.eyes, '#ffffff', at(0), [.086 * sz * shp[0], .086 * sz * shp[1], .044], rot);
    P.add('g', cS(q, 16, 12), CB.eyes, E.col || '#3a2a1a', at(.016), [.058 * sz, .058 * sz * shp[1], .036], rot);
    P.add('g', cS(q, 12, 9), CB.eyes, '#14111c', at(.026), [.034 * sz, .036 * sz * shp[1], .028], rot);
    P.add('s', cS(q, 8, 6), CB.eyes, '#ffffff', [at(.05)[0] + s * -.006 + .016, at(.05)[1] + .025 * sz, at(.05)[2]], [.019 * sz, .021 * sz, .01], rot);
    if (full) P.add('s', cS(q, 6, 4), CB.eyes, '#ffffff', [at(.05)[0] - .02, at(.05)[1] - .025 * sz, at(.05)[2]], [.009, .009, .006], rot);
    if (E.shape === 'sharp' || E.shape === 'bold') P.add('m', cCap(q, .012, .12 * sz), CB.eyes, '#2a1f2a', [c0[0] + n.x * .02, c0[1] + .074 * sz * shp[1], c0[2] + n.z * .02], 1, [0, yaw, Math.PI / 2 + s * .12, 'YXZ']);
    if (E.lashes) for (const k of [0, 1]) P.add('m', cCap(q, .009, .045), CB.eyes, '#231a26', [c0[0] + s * (.07 + k * .015) * sz, c0[1] + (.06 - k * .022) * sz, c0[2] + .01 - k * .012], 1, [0, yaw, s * (-.9 - k * .45)]);
  }
  // brows
  const B = look.brows || {}, bt = B.thick || 1;
  for (const [bone, s] of [[CB.browL, 1], [CB.browR, -1]]) P.add('h', cCap(q, .017 * bt, .07), bone, B.col || look.hair.col, [0, 0, 0], [1, 1, .7], [0, s * .32, Math.PI / 2 + s * (B.tilt || 0), 'YXZ']);
  // mouth
  const M = look.mouth || 'smile', mc = '#7a2a38';
  if (M === 'grin') {
    P.add('m', cCirc(q, .07, Math.PI, Math.PI), CB.mouth, mc, [0, .012, .012], [1, .9, 1], [-.2, 0, 0]);
    P.add('m', cBox(q, .1, .02, .01, .004), CB.mouth, '#ffffff', [0, -.002, .016], 1, [-.2, 0, 0]);
    if (full) P.add('m', cS(q, 10, 6), CB.mouth, '#ff8a8a', [0, -.035, .006], [.03, .014, .008]);
  } else {
    const [r, tb, arc, rz, dx] = { smile: [.06, .014, Math.PI, Math.PI, 0], small: [.042, .012, Math.PI, Math.PI, 0], wide: [.078, .016, Math.PI, Math.PI, 0], smirk: [.05, .014, Math.PI * .8, Math.PI + .5, .015] }[M] || [.06, .014, Math.PI, Math.PI, 0];
    P.add('m', cTor(q, r, tb, arc, 6, 16), CB.mouth, mc, [dx, .02, .005], [1, .9, 1], [-.22, 0, rz]);
  }
  // accessories on the face
  if (look.glasses) {
    for (const s of [-1, 1]) P.add('g', cTor(q, .085, .013, TAU, 6, 22), CB.head, look.glasses, P.hc([s * .125 * fw, -.02, .34]), 1, [0, s * .3, 0]);
    P.add('g', cTor(q, .04, .011, Math.PI, 6, 10), CB.head, look.glasses, P.hc([0, -.005, .345]), 1, [0, 0, 0]);
    for (const s of [-1, 1]) P.add('g', cCap(q, .01, .16), CB.head, look.glasses, P.hc([s * .318 * fw, 0, .13]), 1, [Math.PI / 2, s * .35, 0]);
  }
  if (look.goggles) {
    const [gc, lc] = look.goggles;
    P.add('m', cTor(q, .366, .024, TAU, 6, 30), CB.head, '#2a2f3d', P.hc([0, .09, 0]), [fw, 1, 1], [Math.PI / 2 - .5, 0, 0]);
    for (const s of [-1, 1]) {
      const p = P.hc([s * .11, .22, .27]);
      P.add('m', cTor(q, .068, .02, TAU, 6, 18), CB.head, gc, p, 1, [-.62, s * .25, 0]);
      P.add('g', cCirc(q, .066), CB.head, lc, [p[0], p[1] + .005, p[2] - .006], 1, [-.62, s * .25, 0]);
    }
  }
}
function buildBody(P, look) {
  const q = P.q, full = P.full, O = look.outfit, st = O.style, main = O.main, sec = O.second, trim = O.trim;
  const sleeve = st === 'vest' || st === 'overalls' ? sec : main, pants = O.pants || main, torsoCol = st === 'overalls' ? sec : main;
  // torso and hips
  P.add('m', cCap(q, .2, .16), CB.chest, torsoCol, [0, .2, 0], [1.1, 1, .84]);
  P.add('m', cS(q, 20, 14), CB.pelvis, pants, [0, -.01, 0], [.21, .15, .18]);
  for (const s of [-1, 1]) P.add('m', cS(q, 14, 10), CB.chest, sleeve, [s * .215, .33, 0], .1);
  P.add('m', cTor(q, .2, .028, TAU, 6, 28), CB.chest, st === 'overalls' ? main : trim, [0, .03, 0], [1.1, .84, 1], [Math.PI / 2, 0, 0]);
  if (st === 'suit') {
    P.add('m', cCyl(q, .223, .223, .075, true), CB.chest, sec, [0, .29, 0], [1.1, 1, .845]);
    P.add('m', cTor(q, .1, .034, TAU, 6, 20), CB.chest, trim, [0, .41, 0], 1, [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) P.add('m', cCap(q, .03, .2), CB.chest, sec, [s * .218, .17, 0], [.55, 1, 1]);
    P.add('m', cBox(q, .018, .2, .012, .005), CB.chest, trim, [0, .17, .168], 1, [-.05, 0, 0]);
  } else if (st === 'jacket') {
    P.add('m', cBox(q, .1, .3, .02, .008), CB.chest, sec, [0, .2, .163], 1, [-.05, 0, 0]);
    for (const s of [-1, 1]) P.add('m', cBox(q, .02, .3, .02, .006), CB.chest, trim, [s * .055, .2, .17], 1, [-.05, 0, 0]);
    P.add('m', cTor(q, .11, .045, TAU, 6, 20), CB.chest, trim, [0, .405, -.01], [1, 1, 1], [Math.PI / 2 + .25, 0, 0]);
    for (const s of [-1, 1]) P.add('m', cCap(q, .026, .2), CB.chest, sec, [s * .219, .17, 0], [.55, 1, 1]);
  } else if (st === 'hoodie') {
    P.add('m', cTor(q, .14, .065, TAU, 8, 22), CB.chest, shade(main, .9), [0, .42, -.06], [1, 1, 1], [Math.PI / 2 - .45, 0, 0]);
    P.add('m', cBox(q, .22, .09, .03, .012), CB.chest, sec, [0, .07, .158], 1, [.08, 0, 0]);
    for (const s of [-1, 1]) P.add('m', cCap(q, .01, .1), CB.chest, trim, [s * .045, .3, .17], 1);
  } else if (st === 'vest') {
    P.add('m', cBox(q, .07, .34, .02, .008), CB.chest, sec, [0, .2, .162], 1, [-.04, 0, 0]);
    for (const s of [-1, 1]) P.add('m', cTor(q, .1, .02, TAU, 6, 18), CB.chest, trim, [s * .2, .32, 0], 1, [0, 0, Math.PI / 2 + s * .15]);
    P.add('m', cTor(q, .1, .03, TAU, 6, 20), CB.chest, sec, [0, .41, 0], 1, [Math.PI / 2, 0, 0]);
  } else if (st === 'overalls') {
    P.add('m', cBox(q, .27, .2, .05, .02), CB.chest, main, [0, .15, .145], 1);
    for (const s of [-1, 1]) {
      P.add('m', cCap(q, .026, .2), CB.chest, main, [s * .1, .3, .1], 1, [-.45, 0, 0]);
      P.add('m', cCap(q, .026, .26), CB.chest, main, [s * .1, .3, -.12], 1, [.5, 0, 0]);
      P.add('m', cS(q, 8, 6), CB.chest, trim, [s * .095, .23, .172], .022);
    }
    P.add('m', cTor(q, .1, .03, TAU, 6, 20), CB.chest, sec, [0, .41, 0], 1, [Math.PI / 2, 0, 0]);
  }
  // emblem on the chest
  if (O.emblem) buildEmblem(P, O.emblem, O.emblemCol || '#ffffff', st === 'overalls' ? [0, .17, .174] : [.085, .27, .162]);
  // arms
  for (const [ua, fa, hd, s] of [[CB.uaL, CB.faL, CB.hdL, 1], [CB.uaR, CB.faR, CB.hdR, -1]]) {
    P.add('m', cCap(q, .064, .18), ua, sleeve, [0, -.14, 0]);
    P.add('m', cS(q, 12, 9), fa, sleeve, [0, 0, 0], .066);
    P.add('m', cCap(q, .058, .16), fa, sleeve, [0, -.12, 0]);
    if (st === 'suit' || st === 'jacket') P.add('m', cTor(q, .062, .018, TAU, 6, 16), ua, sec, [0, -.06, 0], 1, [Math.PI / 2, 0, 0]);
    P.add('m', cTor(q, .059, .02, TAU, 6, 16), fa, st === 'vest' || st === 'overalls' ? sec : trim, [0, -.22, 0], 1, [Math.PI / 2, 0, 0]);
    P.add('m', cS(q, 14, 10), hd, O.gloves || '#ffffff', [0, -.065, .005], [.078, .085, .088]);
    P.add('m', cS(q, 10, 8), hd, O.gloves || '#ffffff', [s * -.02, -.045, .06], [.032, .042, .034]);
    if (O.bands) P.add('m', cTor(q, .06, .022, TAU, 6, 16), hd, O.bands, [0, -.012, 0], 1, [Math.PI / 2, 0, 0]);
  }
  // legs
  for (const [th, sh, ft] of [[CB.thL, CB.shL, CB.ftL], [CB.thR, CB.shR, CB.ftR]]) {
    P.add('m', cCap(q, .088, .16), th, pants, [0, -.15, 0]);
    P.add('m', cS(q, 12, 9), sh, pants, [0, 0, 0], .085);
    P.add('m', cCap(q, .077, .15), sh, pants, [0, -.13, 0]);
    P.add('m', cBox(q, .155, .11, .26, .05), ft, O.shoes || '#ffffff', [0, -.03, .055]);
    P.add('m', cBox(q, .16, .035, .27, .015), ft, O.sole || '#ffffff', [0, -.085, .055]);
    if (full) P.add('m', cTor(q, .075, .018, TAU, 6, 16), sh, O.shoes || '#ffffff', [0, -.25, 0], 1, [Math.PI / 2, 0, 0]);
  }
  // around the neck
  if (look.headphones) {
    const [hc, hc2] = look.headphones;
    P.add('m', cTor(q, .15, .026, Math.PI * 1.25, 6, 22), CB.chest, hc2, [0, .44, .01], 1, [Math.PI / 2 - .35, 0, Math.PI * .875 + Math.PI]);
    for (const s of [-1, 1]) { P.add('m', cCyl(q, .072, .072, .05), CB.chest, hc, [s * .15, .43, .045], 1, [0, 0, Math.PI / 2 - s * .3]); P.add('m', cCyl(q, .05, .05, .055), CB.chest, hc2, [s * .172, .425, .045], 1, [0, 0, Math.PI / 2 - s * .3]); }
  }
}
function buildEmblem(P, name, col, at) {
  const q = P.q, b = CB.chest, rot = [-.12, .25, 0];
  if (name === 'bolt' || name === 'heart' || name === 'flame' || name === 'star') { P.add('m', cShape(name), b, col, at, .055, rot); return; }
  if (name === 'gear') { P.add('m', cTor(q, .035, .014, TAU, 6, 16), b, col, at, 1, rot); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; P.add('m', cBox(q, .022, .022, .018, .005), b, col, [at[0] + Math.cos(a) * .05, at[1] + Math.sin(a) * .05, at[2] - Math.cos(a) * .012], 1, [rot[0], rot[1], a]); } return; }
  if (name === 'smile') { P.add('m', cCirc(q, .055), b, col, [at[0], at[1], at[2] + .006], 1, rot); P.add('m', cTor(q, .03, .007, Math.PI, 4, 10), b, '#2a2f3d', [at[0], at[1] - .005, at[2] + .012], 1, [rot[0], rot[1], Math.PI]); for (const s of [-1, 1]) P.add('m', cS(q, 6, 4), b, '#2a2f3d', [at[0] + s * .018, at[1] + .018, at[2] + .012], .008); return; }
  if (name === 'note') { P.add('m', cS(q, 10, 8), b, col, [at[0] - .015, at[1] - .03, at[2]], [.026, .02, .012], [0, 0, -.4]); P.add('m', cBox(q, .012, .08, .012, .004), b, col, [at[0] + .007, at[1] + .01, at[2]], 1); P.add('m', cBox(q, .035, .012, .012, .004), b, col, [at[0] + .022, at[1] + .046, at[2]], 1, [0, 0, -.35]); return; }
  if (name === 'wrench') { P.add('m', cBox(q, .018, .08, .014, .005), b, col, at, 1, [rot[0], rot[1], .6]); P.add('m', cTor(q, .022, .009, Math.PI * 1.5, 4, 10), b, col, [at[0] - .026, at[1] + .036, at[2]], 1, [rot[0], rot[1], -.2]); return; }
  if (name === 'palette') { P.add('m', cCirc(q, .055), b, col, [at[0], at[1], at[2] + .006], [1, .82, 1], rot); ['#ff5a36', '#2fb8ff', '#ffd23f', '#22b35e'].forEach((c, k) => P.add('m', cS(q, 6, 4), b, c, [at[0] - .025 + k * .017, at[1] + .012 - (k % 2) * .02, at[2] + .012], .011)); return; }
  if (name === 'sun') { P.add('m', cCirc(q, .03), b, col, [at[0], at[1], at[2] + .008], 1, rot); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; P.add('m', cBox(q, .012, .022, .01, .004), b, col, [at[0] + Math.cos(a) * .047, at[1] + Math.sin(a) * .047, at[2] + .004], 1, [rot[0], rot[1], a - Math.PI / 2]); } return; }
  if (name === 'snow') { for (let k = 0; k < 3; k++) P.add('m', cBox(q, .1, .014, .012, .005), b, col, [at[0], at[1], at[2] + .004], 1, [rot[0], rot[1], k * Math.PI / 3]); return; }
}
