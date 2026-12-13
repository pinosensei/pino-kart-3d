/* =========================================================
   KART GARAGE: shapes for the 10 kart bodies, 10 wheels, spoilers
   and exhaust tips. Every builder returns a list of simple shapes,
   each with a role (paint, trim, dark, chrome...) and a place.
   The same list feeds your detailed kart, the garage and the light
   copies used for rivals, ghosts and future online players.
   (+z is forward, +x is the kart's left, y is up)
   ========================================================= */
const KB_E = new THREE.Euler(), KB_Q = new THREE.Quaternion(), KB_P = new V3(), KB_S = new V3();
function kbList() {
  const list = [];
  const add = (geo, role, pos, rot, scl, o) => {
    const m = new THREE.Matrix4();
    if (rot && rot.isQuaternion) KB_Q.copy(rot); else { KB_E.set(...(rot || [0, 0, 0])); KB_Q.setFromEuler(KB_E); }
    m.compose(KB_P.set(...(pos || [0, 0, 0])), KB_Q, KB_S.set(...(scl || [1, 1, 1])));
    const e = { geo, role, m, decal: !!(o && o.decal) }; list.push(e); return e;
  };
  return { list, add };
}
const kbRB = (w, h, d, seg = 3, r = .08) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001));
const kbCyl = (rt, rb, h, s = 18, open = false) => new THREE.CylinderGeometry(rt, rb, h, s, 1, open);
const kbSph = (r, ws = 18, hs = 12) => new THREE.SphereGeometry(r, ws, hs);
const kbShape = (pts, smooth) => { // pts: [z, y] pairs of a side outline
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]);
  if (smooth) s.splineThru(pts.slice(1).map(p => new THREE.Vector2(p[0], p[1]))); else for (const p of pts.slice(1)) s.lineTo(p[0], p[1]);
  s.closePath(); return s;
};
// a smooth side outline: corners listed as [z, y, round] where round > 0 rounds that corner
function kbRound(pts) {
  const s = new THREE.Shape(), n = pts.length, P = k => pts[(k + n) % n];
  const lerp = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  for (let k = 0; k < n; k++) {
    const a = P(k - 1), b = P(k), c = P(k + 1), r = b[2] || 0;
    if (!r) { k === 0 ? s.moveTo(b[0], b[1]) : s.lineTo(b[0], b[1]); continue; }
    const la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const p0 = lerp(b, a, Math.min(.49, r / la)), p1 = lerp(b, c, Math.min(.49, r / lc));
    k === 0 ? s.moveTo(p0[0], p0[1]) : s.lineTo(p0[0], p0[1]); s.quadraticCurveTo(b[0], b[1], p1[0], p1[1]);
  }
  s.closePath(); return s;
}
const kbLatheZ = (prof, segs = 28) => new THREE.LatheGeometry(prof.map(([r, z]) => new THREE.Vector2(Math.max(0, r), z)), segs).rotateX(Math.PI / 2); // profile [radius, z] around the z axis
const kbArch = (R, tubeR, sx, arc = Math.PI) => new THREE.TorusGeometry(R, tubeR, 8, 22, arc).rotateY(Math.PI / 2).scale(sx, 1, 1); // half ring over a wheel, in the y-z plane
function kbHelix(x0, y0, z0, x1, y1, z1, turns, rad, r) { // a coil spring between two points
  const a = new V3(x0, y0, z0), b = new V3(x1, y1, z1), ax = b.clone().sub(a), L = ax.length(); ax.normalize();
  const u = new V3(1, 0, 0).cross(ax); if (u.lengthSq() < 1e-4) u.set(0, 0, 1).cross(ax); u.normalize(); const v = ax.clone().cross(u);
  const pts = []; const N = Math.round(turns * 10);
  for (let k = 0; k <= N; k++) { const f = k / N, an = f * turns * Math.PI * 2; pts.push(a.clone().addScaledVector(ax, f * L).addScaledVector(u, Math.cos(an) * rad).addScaledVector(v, Math.sin(an) * rad).toArray()); }
  return tube(pts, r, N * 2);
}
const kbTipGeo = () => new THREE.LatheGeometry([new V3(.06, 0, 0), new V3(.075, .06, 0), new V3(.1, .17, 0), new V3(.088, .18, 0), new V3(.055, .05, 0)], 16);
// the exhaust tip for a mount [x, y, z, dx, dy, dz] (the flame starts at x, y, z)
function kbExhaustTips(A, ex) {
  for (const e of ex) for (const s of [-1, 1]) {
    const d = new V3(e[3] * s, e[4], e[5]).normalize(), q = new THREE.Quaternion().setFromUnitVectors(UP, d);
    A(kbTipGeo(), 'tip', [e[0] * s - d.x * .18, e[1] - d.y * .18, e[2] - d.z * .18], q);
  }
}
// the seat and steering column (moved together with your racer by the body's cockpit offset)
function kbCockpit(A, body) {
  const [dy, dz] = body.cockpit;
  const s = new THREE.Shape();
  s.moveTo(-.2, .5); s.lineTo(-.8, .5); s.quadraticCurveTo(-.95, .5, -.97, .66); s.lineTo(-1.03, 1.3);
  s.quadraticCurveTo(-1.02, 1.4, -.93, 1.37); s.lineTo(-.86, 1.3); s.lineTo(-.82, .74); s.quadraticCurveTo(-.8, .63, -.68, .63);
  s.lineTo(-.22, .6); s.quadraticCurveTo(-.14, .57, -.2, .5);
  A(sideExtrude(s, .78, .05, 3), 'seat', [0, dy, dz]);
  A(tube([[0, .72 + dy, .5 + dz], [0, .87 + dy, .3 + dz], [0, .98 + dy, .2 + dz]], .03, 8), 'chrome');
}
// the steering wheel itself (your kart keeps its own moving copy; light copies get this still one)
function kbSteerWheel(A, body) {
  const [dy, dz] = body.cockpit, base = new THREE.Matrix4().compose(new V3(0, 1.0 + dy, .19 + dz), new THREE.Quaternion().setFromEuler(new THREE.Euler(.64, 0, 0)), new V3(1, 1, 1));
  const put = (geo, role, pos, rot) => { const e = A(geo, role, pos, rot); e.m.premultiply(base); };
  put(new THREE.TorusGeometry(.2, .036, 10, 36), 'dark');
  put(new THREE.CylinderGeometry(.07, .07, .06, 18).rotateX(Math.PI / 2), 'trim');
  for (const a of [Math.PI / 2 + Math.PI, Math.PI * 2 / 12, Math.PI * 10 / 12]) put(new THREE.CapsuleGeometry(.022, .14, 3, 6), 'dark', [Math.cos(a) * .11, Math.sin(a) * .11, 0], [0, 0, a - Math.PI / 2]);
}

/* ---------- the ten bodies ---------- */
const KART_BODY_BUILD = {
  // the approved original kart, shape for shape
  'body-classic'(A) {
    A(planExtrude(rrect(-.74, -1.45, .74, 1.5, .32), .06, .03), 'dark', [0, .14, 0]);
    const s = new THREE.Shape();
    s.moveTo(-1.0, .2); s.lineTo(1.25, .2); s.quadraticCurveTo(1.7, .22, 1.68, .5); s.quadraticCurveTo(1.62, .7, 1.2, .7); s.quadraticCurveTo(.7, .7, .45, .58);
    s.lineTo(-.6, .52); s.quadraticCurveTo(-.95, .52, -1.02, .7); s.quadraticCurveTo(-1.08, .4, -1.0, .2);
    A(sideExtrude(s, 1.2, .13, 5), 'paint', null, null, null, { decal: true });
    const c = new THREE.Shape(); c.moveTo(.32, .55); c.quadraticCurveTo(.42, .86, .62, .74); c.lineTo(.66, .6); c.closePath();
    A(sideExtrude(c, .95, .05, 3), 'dark');
    for (const sd of [-1, 1]) { const sh = new THREE.Shape(); sh.absellipse(0, 0, .2, .42, 0, Math.PI * 2, false); A(planExtrude(sh, .17, .08), 'trim', [sd * .86, .22, .1]); }
    A(new THREE.CircleGeometry(.17, 28), 'badge', [0, .842, 1.33], [-Math.PI / 2, 0, 0]);
    for (const sd of [-1, 1]) {
      A(new THREE.CylinderGeometry(.15, .12, .14, 20).rotateX(Math.PI / 2), 'chrome', [sd * .4, .6, 1.76]);
      A(new THREE.SphereGeometry(.125, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), 'lens', [sd * .4, .6, 1.82]);
    }
    A(tube([[-1.04, .34, 1.58], [-.92, .3, 1.86], [0, .3, 2.04], [.92, .3, 1.86], [1.04, .34, 1.58]], .07), 'dark');
    A(tube([[-1.12, .36, -1.56], [-1.0, .33, -1.73], [0, .33, -1.81], [1.0, .33, -1.73], [1.12, .36, -1.56]], .075), 'dark');
    for (const sd of [-1, 1]) {
      A(tube([[sd * .5, .25, 1.45], [sd * .56, .28, 1.78], [sd * .62, .3, 1.96]], .04, 10), 'dark');
      A(tube([[sd * .5, .25, -1.3], [sd * .54, .3, -1.6], [sd * .6, .33, -1.78]], .04, 10), 'dark');
      for (const p of [[sd * 1.04, .34, 1.58], [sd * 1.12, .36, -1.56]]) A(new THREE.SphereGeometry(.075, 12, 8), 'dark', p);
    }
    A(new RoundedBoxGeometry(.72, .44, .5, 3, .09), 'dark', [0, .47, -1.3]);
    A(new RoundedBoxGeometry(.54, .16, .4, 3, .06), 'chrome', [0, .74, -1.3]);
    for (let k = 0; k < 3; k++) A(new RoundedBoxGeometry(.6, .035, .44, 2, .015), 'dark', [0, .84 + k * .055, -1.3]);
    A(new THREE.CylinderGeometry(.13, .13, .22, 18).rotateZ(Math.PI / 2), 'trim', [.42, .6, -1.15]);
    for (const sd of [-1, 1]) {
      A(tube([[sd * .28, .48, -1.45], [sd * .34, .52, -1.68], [sd * .38, .74, -1.9]], .055, 16), 'chrome');
      A(kbTipGeo(), 'tip', [sd * .38, .74, -1.9], new THREE.Quaternion().setFromUnitVectors(UP, new V3(sd * .05, .55, -.6).normalize()));
      A(new RoundedBoxGeometry(.17, .1, .06, 2, .03), 'tail', [sd * .24, .42, -1.56]);
    }
    return { tips: false };
  },
  // long, low wedge with blade side fins
  'body-speed'(A) {
    A(planExtrude(rrect(-.7, -1.5, .7, 1.9, .3), .06, .03), 'dark', [0, .14, 0]);
    A(sideExtrude(kbRound([[-1.55, .22, .1], [2.3, .2, .12], [2.52, .3, .1], [1.3, .52, .5], [.45, .6, .15], [.18, .48, .1], [-.72, .44, .15], [-1.05, .58, .2], [-1.5, .66, .12], [-1.62, .44, .1]]), 1.15, .12, 5), 'paint', null, null, null, { decal: true });
    A(kbSph(.5, 24, 14), 'paint', [0, .62, -1.12], null, [.95, .5, 1.05], { decal: true }); // engine cover hump
    for (const sd of [-1, 1]) {
      const fin = new THREE.Shape(); fin.absellipse(0, 0, .13, 1.25, 0, Math.PI * 2, false);
      A(planExtrude(fin, .12, .06), 'trim', [sd * .8, .2, .3]);
      A(kbRB(.06, .16, .55, 2, .025), 'dark', [sd * .66, .42, .38]); // side intake
      A(kbRB(.3, .07, .12, 2, .03), 'lens', [sd * .38, .36, 2.28], [0, -sd * .25, 0]);
      A(kbRB(.32, .08, .05, 2, .02), 'tail', [sd * .36, .52, -1.67]);
      A(tube([[sd * .26, .36, -1.3], [sd * .3, .4, -1.55], [sd * .32, .48, -1.7]], .05, 12), 'chrome');
    }
    A(kbRB(.08, .05, 1.4, 2, .02), 'trim', [.16, .56, 1.45], [-.22, 0, 0]); A(kbRB(.08, .05, 1.4, 2, .02), 'trim', [-.16, .56, 1.45], [-.22, 0, 0]);
    A(kbRB(1.25, .12, .42, 2, .05), 'dark', [0, .26, -1.6], [.3, 0, 0]); // diffuser
    A(new THREE.CircleGeometry(.13, 24), 'badge', [0, .5, 1.95], [-1.33, 0, 0]);
  },
  // high-riding truck kart with big tyres, springs and a roll bar
  'body-monster'(A) {
    A(kbRB(1.2, .18, 3.2, 2, .06), 'dark', [0, .6, 0]); // frame
    for (const z of [1.12, -1.04]) A(kbCyl(.07, .07, 2.1, 10).rotateZ(Math.PI / 2), 'dark', [0, z > 0 ? .62 : .66, z]);
    A(kbRB(1.5, .56, 3.05, 4, .2), 'paint', [0, 1.06, .05], null, null, { decal: true });
    A(kbRB(1.12, .26, 1.1, 3, .12), 'paint', [0, 1.38, 1.0], null, null, { decal: true }); // hood bulge
    A(kbRB(.62, .1, .5, 2, .04), 'dark', [0, 1.54, 1.05]); // hood scoop
    for (const sd of [-1, 1]) {
      for (const [z, R] of [[1.12, .78], [-1.04, .82]]) {
        A(kbArch(R, .11, 2.6), 'trim', [sd * 1.08, z > 0 ? .62 : .66, z]);
        const y0 = z > 0 ? .62 : .66;
        A(tube([[sd * .62, 1.05, z + .18], [sd * .86, y0 + .02, z + .1]], .045, 4), 'chrome');
        A(kbHelix(sd * .64, 1.0, z + .18, sd * .84, y0 + .12, z + .11, 4, .075, .018), 'trim');
      }
      A(kbCyl(.14, .14, .08, 20).rotateX(Math.PI / 2), 'chrome', [sd * .5, 1.12, 1.6]);
      A(kbSph(.12, 16, 8), 'lens', [sd * .5, 1.12, 1.63], null, [1, 1, .5]);
      A(kbRB(.22, .12, .06, 2, .03), 'tail', [sd * .55, 1.1, -1.5]);
      A(tube([[sd * .62, 1.3, -1.0], [sd * .6, 2.22, -.96]], .06, 4), 'dark'); // roll bar legs
      A(tube([[sd * .58, 2.1, -.98], [sd * .56, 1.36, -1.48]], .05, 4), 'dark'); // braces
      A(tube([[sd * .44, 1.1, -1.32], [sd * .5, 1.5, -1.26], [sd * .52, 1.84, -1.2]], .06, 12), 'chrome'); // exhaust stacks
    }
    A(tube([[-.6, 2.22, -.96], [.6, 2.22, -.96]], .06, 4), 'dark');
    A(kbRB(1.0, .14, .14, 2, .05), 'dark', [0, 2.33, -.94]);
    for (const x of [-.36, -.12, .12, .36]) A(kbSph(.06, 12, 8), 'lens', [x, 2.33, -.86], null, [1, 1, .5]);
    A(tube([[-.62, .82, 1.62], [-.64, 1.3, 1.82], [.64, 1.3, 1.82], [.62, .82, 1.62]], .065, 24), 'dark'); // bull bar
    A(tube([[-.64, 1.05, 1.74], [.64, 1.05, 1.74]], .045, 4), 'dark');
    A(kbRB(.7, .28, .06, 2, .03), 'dark', [0, 1.06, 1.6]);
    A(new THREE.CircleGeometry(.12, 24), 'badge', [0, 1.52, 1.56], [-.2, 0, 0]);
  },
  // 1950s roadster: round body, pontoon fenders, chrome grille
  'body-retro'(A) {
    A(kbLatheZ([[0, 2.1], [.16, 2.06], [.32, 1.92], [.44, 1.6], [.5, 1.1], [.52, .4], [.5, -.4], [.46, -1.0], [.36, -1.5], [.2, -1.72], [0, -1.78]], 32), 'paint', [0, .5, 0], null, [1.22, .86, 1], { decal: true });
    A(new THREE.TorusGeometry(.28, .04, 8, 28).scale(1.3, .75, 1), 'chrome', [0, .44, 2.02]); // grille ring
    for (let k = -2; k <= 2; k++) A(kbCyl(.016, .016, .3, 6), 'chrome', [k * .09, .44, 2.0]);
    A(kbSph(.3, 20, 10), 'dark', [0, .44, 1.97], null, [1.2, .62, .12]);
    for (const sd of [-1, 1]) {
      A(kbSph(.5, 24, 14), 'paint', [sd * .86, .66, 1.18], null, [.56, .58, 1.1], { decal: true }); // front pontoon
      A(kbSph(.5, 24, 14), 'paint', [sd * .86, .66, -1.0], null, [.56, .58, 1.06], { decal: true }); // rear pontoon
      A(kbCyl(.12, .1, .1, 18).rotateX(Math.PI / 2), 'chrome', [sd * .86, .8, 1.7]);
      A(kbSph(.1, 16, 8), 'lens', [sd * .86, .8, 1.74], null, [1, 1, .55]);
      A(kbCyl(.08, .08, .06, 14).rotateX(Math.PI / 2), 'tail', [sd * .34, .6, -1.66]);
      A(tube([[sd * .6, .52, 1.4], [sd * .62, .52, .2], [sd * .61, .5, -1.2]], .022, 16), 'chrome'); // side strip
      A(tube([[sd * .55, .28, -.1], [sd * .6, .28, -.9], [sd * .62, .32, -1.6]], .05, 16), 'chrome'); // side pipes
      const fin = new THREE.Shape(); fin.moveTo(0, 0); fin.lineTo(-.55, 0); fin.quadraticCurveTo(-.62, .28, -.5, .3); fin.quadraticCurveTo(-.2, .12, 0, 0);
      A(sideExtrude(fin, .06, .02, 2), 'paint', [sd * .32, .86, -1.1], [0, 0, -sd * .2]);
    }
    A(kbRB(.95, .3, .04, 2, .015), 'glass', [0, 1.06, .48], [-.45, 0, 0]);
    A(tube([[-.47, .9, .52], [-.48, 1.2, .42], [.48, 1.2, .42], [.47, .9, .52]], .025, 16), 'chrome');
    A(new THREE.CircleGeometry(.12, 24), 'badge', [0, .84, 1.5], [-1.15, 0, 0]);
    A(kbRB(1.0, .08, .9, 2, .04), 'dark', [0, .97, -.5]); // cockpit rim
  },
  // short nose, wide hips and a big supercharged engine
  'body-turbo'(A) {
    A(planExtrude(rrect(-.7, -1.5, .7, 1.4, .3), .06, .03), 'dark', [0, .14, 0]);
    A(sideExtrude(kbRound([[-.7, .2, .08], [1.5, .2, .1], [1.66, .44, .14], [1.2, .6, .22], [.45, .6, .1], [-.55, .54, .1], [-.75, .4, .08]]), 1.1, .12, 4), 'paint', null, null, null, { decal: true });
    A(kbRB(1.7, .42, 1.25, 3, .16), 'paint', [0, .58, -1.05], null, null, { decal: true }); // rear deck
    for (const sd of [-1, 1]) {
      A(kbSph(.5, 24, 14), 'paint', [sd * 1.04, .86, -.98], null, [.74, .62, 1.42], { decal: true }); // hips
      A(kbCyl(.1, .1, .08, 16).rotateX(Math.PI / 2), 'chrome', [sd * .4, .48, 1.63]);
      A(kbSph(.085, 14, 8), 'lens', [sd * .4, .48, 1.66], null, [1, 1, .5]);
      A(kbRB(.24, .1, .05, 2, .02), 'tail', [sd * .5, .6, -1.68]);
      for (const [dx, dy] of [[0, 0], [.12, .14]]) A(tube([[sd * .36, .82, -1.4], [sd * (.48 + dx), .78 + dy, -1.6], [sd * (.58 + dx), .66 + dy, -1.78]], .05, 12), 'chrome');
      A(kbTipGeo(), 'tip', [sd * .7, .8, -1.75], new THREE.Quaternion().setFromUnitVectors(UP, new V3(sd * .25, .3, -.92).normalize()));
    }
    A(kbRB(.82, .5, .72, 3, .1), 'dark', [0, .98, -1.22]); // engine
    A(kbRB(.62, .3, .6, 3, .08), 'chrome', [0, 1.36, -1.2]); // supercharger
    for (let k = 0; k < 4; k++) A(kbRB(.66, .035, .64, 2, .015), 'dark', [0, 1.26 + k * .065, -1.2]);
    A(kbRB(.44, .32, .5, 3, .1), 'trim', [0, 1.66, -1.14]); // air scoop
    A(kbRB(.34, .2, .05, 2, .02), 'dark', [0, 1.68, -.88]);
    A(kbCyl(.12, .12, .08, 18).rotateX(Math.PI / 2), 'chrome', [0, .98, -.84]);
    A(tube([[-.9, .3, 1.5], [0, .28, 1.86], [.9, .3, 1.5]], .06), 'dark');
    A(new THREE.CircleGeometry(.13, 24), 'badge', [0, .73, 1.3], [-1.4, 0, 0]);
    return { tips: false };
  },
  // open-wheel single seater: thin nose, wings and side pods
  'body-formula'(A) {
    A(kbLatheZ([[0, 2.5], [.08, 2.46], [.16, 2.2], [.24, 1.6], [.32, .9], [.34, .3]], 24), 'paint', [0, .42, 0], null, [1.25, .82, 1], { decal: true });
    A(kbRB(.86, .5, 1.6, 4, .2), 'paint', [0, .48, -.25], null, null, { decal: true }); // tub
    A(kbLatheZ([[.36, -.3], [.36, -.9], [.28, -1.4], [.16, -1.78], [0, -1.86]], 24), 'paint', [0, .52, 0], null, [1.05, .9, 1], { decal: true }); // engine cover
    A(kbRB(.34, .48, .6, 3, .12), 'paint', [0, 1.12, -1.02], [.12, 0, 0], null, { decal: true }); // airbox
    A(kbRB(.22, .2, .05, 2, .03), 'dark', [0, 1.28, -.72]);
    A(kbRB(2.24, .05, .42, 2, .02), 'trim', [0, .18, 2.28]); // front wing
    A(kbRB(1.9, .04, .22, 2, .015), 'paint', [0, .26, 2.16], [.28, 0, 0]);
    A(kbRB(.14, .06, .5, 2, .02), 'dark', [0, .26, 2.3]);
    for (const sd of [-1, 1]) {
      A(kbRB(.05, .24, .5, 2, .02), 'paint', [sd * 1.12, .28, 2.28]);
      A(kbRB(.44, .38, 1.3, 3, .15), 'paint', [sd * .58, .4, -.2], null, null, { decal: true }); // side pod
      A(kbRB(.32, .22, .04, 2, .02), 'dark', [sd * .58, .44, .46]);
      A(tube([[sd * .26, .5, 1.62], [sd * .9, .44, 1.5]], .028, 4), 'dark'); A(tube([[sd * .26, .3, 1.4], [sd * .9, .32, 1.5]], .028, 4), 'dark');
      A(tube([[sd * .3, .62, -1.15], [sd * .86, .52, -1.15]], .03, 4), 'dark'); A(tube([[sd * .3, .34, -1.0], [sd * .86, .4, -1.15]], .03, 4), 'dark');
      A(kbRB(.06, .05, .3, 2, .02), 'lens', [sd * .16, .42, 2.2]);
    }
    A(kbRB(.16, .08, .05, 2, .02), 'tail', [0, .36, -1.9]);
    A(kbRB(1.0, .1, .3, 2, .04), 'dark', [0, .2, -1.6], [.3, 0, 0]);
    A(tube([[-.12, .55, -1.5], [-.12, .62, -1.8]], .06, 4), 'chrome'); A(tube([[.12, .55, -1.5], [.12, .62, -1.8]], .06, 4), 'chrome');
    A(new THREE.CircleGeometry(.11, 24), 'badge', [0, .58, 1.5], [-1.45, 0, 0]);
  },
  // compact street tuner: flared arches, hood scoop, big round lights
  'body-street'(A) {
    A(planExtrude(rrect(-.7, -1.6, .7, 1.7, .3), .06, .03), 'dark', [0, .14, 0]);
    A(sideExtrude(kbRound([[-1.7, .24, .1], [1.86, .24, .1], [1.98, .44, .1], [1.72, .64, .25], [.55, .72, .2], [.32, .62, .06], [-.6, .58, .1], [-1.35, .72, .22], [-1.76, .62, .12]]), 1.28, .14, 5), 'paint', null, null, null, { decal: true });
    for (const sd of [-1, 1]) {
      for (const [z, y, r] of [[1.12, .4, .4], [-.98, .44, .44]]) {
        A(kbArch(r + .12, .1, 1.9), 'paint', [sd * .92, y, z], null, null, { decal: true });
        A(kbArch(r + .2, .035, 2.6), 'trim', [sd * .92, y, z]);
      }
      A(kbRB(.08, .1, 1.3, 2, .03), 'trim', [sd * .78, .24, .06]); // side skirts
      A(kbRB(.36, .1, .06, 2, .03), 'lens', [sd * .5, .54, 1.95], [-.2, -sd * .15, 0]);
      for (const x of [.5, .28]) { A(kbCyl(.08, .08, .05, 16).rotateX(Math.PI / 2), 'tail', [sd * x, .56, -1.9]); A(kbCyl(.095, .095, .03, 16).rotateX(Math.PI / 2), 'chrome', [sd * x, .56, -1.88]); }
      A(tube([[sd * .3, .2, -1.2], [sd * .35, .3, -1.6], [sd * .38, .38, -1.8]], .06, 12), 'chrome');
    }
    A(kbRB(.52, .12, .55, 3, .05), 'dark', [0, .88, 1.08]); A(kbRB(.4, .07, .05, 2, .02), 'dark', [0, .9, 1.37]);
    A(kbRB(1.7, .05, .32, 2, .02), 'trim', [0, .2, 1.9]); // splitter
    A(kbRB(1.3, .12, .36, 2, .05), 'dark', [0, .26, -1.75], [.25, 0, 0]);
    A(tube([[-.5, .62, -1.08], [-.48, 1.42, -1.04], [.48, 1.42, -1.04], [.5, .62, -1.08]], .045, 24), 'chrome'); // roll hoop
    A(new THREE.CircleGeometry(.13, 24), 'badge', [0, .83, 1.62], [-1.38, 0, 0]);
  },
  // tube-frame dune buggy with a light bar and a spare tyre
  'body-buggy'(A) {
    A(kbRB(1.24, .12, 2.9, 2, .05), 'dark', [0, .52, 0]);
    A(sideExtrude(kbRound([[-1.05, .56, .05], [.42, .56, .05], [.5, .9, .1], [-.2, .86, .08], [-1.05, .98, .08]]), 1.1, .08, 3), 'paint', null, null, null, { decal: true }); // tub
    A(sideExtrude(kbRound([[.4, .5, .05], [1.78, .48, .1], [1.92, .64, .12], [1.42, .92, .2], [.52, .96, .1]]), 1.0, .1, 4), 'paint', null, null, null, { decal: true }); // nose
    A(kbRB(.92, .52, .82, 3, .1), 'dark', [0, .86, -1.28]); // engine
    A(kbRB(.6, .1, .5, 2, .04), 'chrome', [0, 1.16, -1.28]);
    A(kbRB(1.05, .05, .55, 2, .02), 'chrome', [0, .38, 1.84], [-.35, 0, 0]); // skid plate
    const cage = [[[-.58, .9, -1.0], [-.57, 2.38, -.98], [.57, 2.38, -.98], [.58, .9, -1.0]], [[-.5, .96, .56], [-.55, 2.1, -.2], [-.57, 2.38, -.98]], [[.5, .96, .56], [.55, 2.1, -.2], [.57, 2.38, -.98]],
      [[-.55, 2.18, -.32], [.55, 2.18, -.32]], [[-.58, 2.3, -1.0], [-.5, 1.0, -1.72]], [[.58, 2.3, -1.0], [.5, 1.0, -1.72]], [[-.66, .5, 1.6], [-.7, .92, 2.02], [.7, .92, 2.02], [.66, .5, 1.6]]];
    for (const c of cage) A(tube(c, .055, c.length > 2 ? 20 : 4), 'dark');
    A(kbRB(1.02, .14, .14, 2, .05), 'dark', [0, 2.3, -.32]);
    for (const x of [-.36, -.12, .12, .36]) { A(kbCyl(.075, .075, .06, 14).rotateX(Math.PI / 2), 'chrome', [x, 2.3, -.22]); A(kbSph(.065, 12, 8), 'lens', [x, 2.3, -.19], null, [1, 1, .5]); }
    A(new THREE.TorusGeometry(.3, .13, 10, 24), 'tire', [0, 1.12, -1.78]); A(new THREE.CircleGeometry(.2, 20), 'rim', [0, 1.12, -1.84], [0, Math.PI, 0]);
    for (const sd of [-1, 1]) {
      A(kbCyl(.1, .1, .07, 16).rotateX(Math.PI / 2), 'chrome', [sd * .42, .78, 1.72]); A(kbSph(.085, 14, 8), 'lens', [sd * .42, .78, 1.75], null, [1, 1, .5]);
      A(kbRB(.28, .3, .03, 2, .01), 'dark', [sd * 1.08, .3, -1.5]); // mud flaps
      A(kbRB(.16, .08, .05, 2, .02), 'tail', [sd * .4, .7, -1.7]);
      A(tube([[sd * .28, .9, -1.6], [sd * .32, .98, -1.62]], .05, 4), 'chrome');
    }
    A(new THREE.CircleGeometry(.12, 24), 'badge', [0, .95, 1.1], [-1.3, 0, 0]);
  },
  // sharp-edged future kart with glowing strips and hover pods
  'body-cyber'(A) {
    A(planExtrude(rrect(-.72, -1.55, .72, 1.8, .2), .06, .02), 'dark', [0, .14, 0]);
    A(sideExtrude(kbShape([[-1.72, .22], [1.95, .22], [2.22, .36], [1.4, .62], [.52, .68], [.3, .56], [-.7, .5], [-1.02, .66], [-1.78, .6]]), 1.2, .04, 1), 'paint', null, null, null, { decal: true });
    const pod = (z0, y0, r, w) => sideExtrude(kbShape([[z0 - r - .12, y0 - .02], [z0 - r * .55, y0 + r + .14], [z0 + r * .6, y0 + r + .14], [z0 + r + .18, y0 + .06], [z0 + r + .1, y0 - .06]]), w, .03, 1);
    for (const sd of [-1, 1]) {
      A(pod(1.22, .38, .38, .48), 'paint', [sd * .98, 0, 0], null, null, { decal: true });
      A(pod(-1.02, .44, .44, .58), 'paint', [sd * 1.02, 0, 0], null, null, { decal: true });
      A(kbRB(.03, .05, 3.1, 1, .01), 'neon', [sd * .645, .4, .08]);
      A(kbRB(.03, .04, .9, 1, .01), 'neon', [sd * 1.255, .78, 1.24]); A(kbRB(.03, .04, 1.0, 1, .01), 'neon', [sd * 1.33, .9, -1.0]);
      A(kbCyl(.16, .16, .44, 16).rotateX(Math.PI / 2), 'dark', [sd * .36, .62, -1.68]);
      A(new THREE.TorusGeometry(.15, .03, 8, 24), 'neon', [sd * .36, .62, -1.9]);
      A(kbRB(.3, .04, .06, 1, .01), 'lens', [sd * .4, .34, 2.08], [0, -sd * .3, 0]);
      const fin = kbShape([[0, 0], [-.5, 0], [-.6, .42], [-.35, .38]]);
      A(sideExtrude(fin, .05, .015, 1), 'paint', [sd * .5, .62, -1.05], [0, 0, -sd * .25]);
    }
    A(kbRB(.06, .04, .9, 1, .01), 'neon', [.2, .52, 1.6], [-.24, .35, 0]); A(kbRB(.06, .04, .9, 1, .01), 'neon', [-.2, .52, 1.6], [-.24, -.35, 0]);
    A(kbRB(1.0, .04, .5, 1, .015), 'glass', [0, .86, .66], [-.75, 0, 0]);
    A(kbRB(.6, .06, .05, 1, .02), 'tail', [0, .56, -1.79]);
    return { badge: false };
  },
  // a rocket on wheels: nose cone, big engine, fins and side boosters
  'body-rocket'(A) {
    A(planExtrude(rrect(-.7, -1.5, .7, 1.7, .3), .06, .03), 'dark', [0, .14, 0]);
    A(kbLatheZ([[0, 2.62], [.12, 2.52], [.26, 2.24], [.38, 1.8], [.44, 1.3], [.46, .6], [.44, .42], [0, .4]], 32), 'paint', [0, .55, 0], null, [1.18, 1, 1], { decal: true });
    A(kbRB(1.0, .42, 1.5, 3, .16), 'paint', [0, .46, -.28], null, null, { decal: true }); // cockpit tub
    A(kbLatheZ([[0, -1.04], [.5, -1.06], [.52, -1.2], [.52, -1.75], [.46, -1.86], [0, -1.88]], 32), 'paint', [0, .78, 0], null, null, { decal: true }); // engine
    for (const z of [-1.24, -1.66]) A(new THREE.TorusGeometry(.525, .035, 8, 36), 'trim', [0, .78, z]);
    A(kbLatheZ([[.26, -1.86], [.3, -1.95], [.38, -2.1], [.45, -2.22], [.42, -2.24], [.34, -2.12], [.24, -1.98]], 28), 'chrome', [0, .78, 0]); // nozzle
    A(kbCyl(.3, .3, .02, 24).rotateX(Math.PI / 2), 'dark', [0, .78, -2.0]);
    const fin = kbRound([[-1.1, 0, 0], [-1.86, 0, 0], [-2.02, .55, .06], [-1.7, .55, .06]]);
    A(sideExtrude(fin, .07, .02, 2), 'trim', [0, 1.26, 0]); // top fin
    for (const sd of [-1, 1]) {
      A(sideExtrude(fin, .07, .02, 2), 'trim', [sd * .48, .82, 0], [0, 0, -sd * Math.PI / 2 * .78]);
      A(kbCyl(.13, .13, 1.0, 16).rotateX(Math.PI / 2), 'trim', [sd * .7, .38, .2]); // side booster
      A(new THREE.ConeGeometry(.13, .3, 16).rotateX(Math.PI / 2), 'paint', [sd * .7, .38, .85]);
      A(kbCyl(.1, .14, .14, 16).rotateX(Math.PI / 2), 'dark', [sd * .7, .38, -.35]);
      A(new THREE.TorusGeometry(.11, .025, 8, 20).rotateY(Math.PI / 2), 'chrome', [sd * .5, .72, 1.25]); // porthole
      A(new THREE.CircleGeometry(.1, 20).rotateY(sd * Math.PI / 2), 'glass', [sd * .51, .72, 1.25]);
      A(kbCyl(.08, .08, .05, 14).rotateX(Math.PI / 2), 'lens', [sd * .3, .5, 2.08]);
      A(kbRB(.14, .1, .05, 2, .02), 'tail', [sd * .62, .66, -1.86]);
    }
    A(new THREE.CircleGeometry(.12, 24), 'badge', [0, 1.0, 1.15], [-1.5, 0, 0]);
    return { tips: false };
  }
};
// the rocket, the turbo and the classic place their own exhaust tips
/* ---------- spoilers (fit any body through its spoiler mount) ---------- */
const KART_SPOILER_BUILD = {
  'spoiler-none'() { },
  'spoiler-classic'(A, M) {
    const w = new THREE.Shape(); w.moveTo(.3, 0); w.quadraticCurveTo(.27, .1, .05, .12); w.quadraticCurveTo(-.26, .11, -.34, .02); w.quadraticCurveTo(-.05, -.04, .3, 0);
    A(sideExtrude(w, M.span, .03, 3), 'paint', [0, M.y, M.z]);
    const h = Math.max(.12, M.y - M.base + .04);
    for (const s of [-1, 1]) {
      A(sideExtrude(rrect(-.38, -.2, .34, .28, .1), .05, .02, 2), 'trim', [s * (M.span / 2 + .07), M.y, M.z - .02]);
      A(new RoundedBoxGeometry(.06, h, .18, 2, .025), 'dark', [s * M.span * .26, (M.y + M.base) / 2 - .02, M.z + .06], [-.15, 0, 0]);
    }
  },
  'spoiler-duck'(A, M) {
    A(sideExtrude(kbRound([[.3, 0, 0], [-.28, 0, 0], [-.4, .2, .04], [.18, .09, .1]]), M.span * .92, .04, 3), 'paint', [0, M.base - .04, M.z + .12]);
    A(kbRB(M.span * .92 + .08, .035, .05, 2, .015), 'trim', [0, M.base + .17, M.z - .29]);
  },
  'spoiler-gt'(A, M) {
    const y = M.y + .14, sp = M.span * 1.08;
    A(kbRB(sp, .06, .56, 2, .025), 'paint', [0, y, M.z - .04], [.14, 0, 0]);
    A(kbRB(sp, .11, .035, 2, .012), 'trim', [0, y + .07, M.z - .31]);
    for (const s of [-1, 1]) {
      A(sideExtrude(rrect(-.46, -.24, .4, .3, .08), .05, .02, 2), 'trim', [s * (sp / 2 + .03), y, M.z - .04]);
      A(tube([[s * M.span * .22, M.base - .02, M.z + .3], [s * M.span * .22, y - .04, M.z + .16], [s * M.span * .22, y + .06, M.z - .06]], .03, 10), 'dark');
    }
  },
  'spoiler-twin'(A, M) {
    const w = new THREE.Shape(); w.moveTo(.24, 0); w.quadraticCurveTo(.2, .08, 0, .09); w.quadraticCurveTo(-.22, .08, -.28, .02); w.quadraticCurveTo(-.04, -.03, .24, 0);
    A(sideExtrude(w, M.span, .025, 3), 'paint', [0, M.y - .06, M.z]);
    A(sideExtrude(w, M.span * .94, .025, 3), 'paint', [0, M.y + .24, M.z - .06]);
    for (const s of [-1, 1]) {
      A(sideExtrude(rrect(-.34, -.18, .3, .48, .08), .045, .02, 2), 'trim', [s * (M.span / 2 + .06), M.y, M.z - .02]);
      A(new RoundedBoxGeometry(.05, Math.max(.12, M.y - M.base + .3), .14, 2, .02), 'dark', [s * M.span * .24, (M.y + .24 + M.base) / 2, M.z + .02]);
    }
  },
  'spoiler-fin'(A, M) {
    A(sideExtrude(kbRound([[.36, 0, 0], [-.42, 0, 0], [-.52, .62, .1], [-.2, .56, .12]]), .07, .025, 3), 'paint', [0, M.base - .03, M.z + .12]);
    A(kbRB(M.span * .62, .04, .3, 2, .015), 'trim', [0, M.base + .1, M.z - .18]);
    for (const s of [-1, 1]) A(kbRB(.04, .14, .24, 2, .015), 'trim', [s * M.span * .31, M.base + .16, M.z - .2]);
  }
};

/* ---------- wheels: 10 designs, built for any size ---------- */
function kbTire(r, w, rInF = .6) { // the original rounded tyre, with an inner radius factor
  const rIn = r * rInF, hw = w / 2, c = Math.min(w * .32, (r - rIn) * .5), pts = [];
  for (let k = 0; k <= 3; k++) pts.push(new THREE.Vector2(rIn + (r - c - rIn) * k / 3, -hw - .02 * Math.sin(Math.PI * k / 3)));
  for (let k = 1; k <= 5; k++) { const a = -Math.PI / 2 + Math.PI / 2 * k / 5; pts.push(new THREE.Vector2(r - c + c * Math.cos(a), -hw + c + c * Math.sin(a))); }
  for (let k = 1; k <= 5; k++) pts.push(new THREE.Vector2(r + .012 * Math.sin(Math.PI * k / 6), -hw + c + (w - 2 * c) * k / 6));
  for (let k = 0; k <= 4; k++) { const a = Math.PI / 2 * k / 5; pts.push(new THREE.Vector2(r - c + c * Math.cos(a), hw - c + c * Math.sin(a))); }
  pts.push(new THREE.Vector2(r - c, hw));
  for (let k = 1; k <= 3; k++) pts.push(new THREE.Vector2(r - c - (r - c - rIn) * k / 3, hw + .02 * Math.sin(Math.PI * k / 3)));
  return new THREE.LatheGeometry(pts, 36).rotateX(Math.PI / 2);
}
const kbRimExtrude = (shape, w, depth) => crease(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: .025, bevelSize: .02, bevelSegments: 2, curveSegments: 24 }).translate(0, 0, w * .16));
function kbWedgeHoles(shape, n, r0, r1, gap, a0 = Math.PI / 2) { // n pie-shaped windows between spokes
  for (let k = 0; k < n; k++) {
    const a = a0 + (k + .5) / n * Math.PI * 2, half = Math.PI / n - gap / ((r0 + r1) / 2), h = new THREE.Path();
    h.absarc(0, 0, r1, a - half, a + half, false); h.lineTo(Math.cos(a + half * r1 / r0 * .7) * r0, Math.sin(a + half * r1 / r0 * .7) * r0);
    h.absarc(0, 0, r0, a + half * r1 / r0 * .7, a - half * r1 / r0 * .7, true); h.closePath(); shape.holes.push(h);
  }
}
const kbRoundHoles = (shape, n, rad, size, a0 = 0) => { for (let k = 0; k < n; k++) { const a = a0 + k / n * Math.PI * 2, h = new THREE.Path(); h.absellipse(Math.cos(a) * rad, Math.sin(a) * rad, size, size, 0, Math.PI * 2, true); shape.holes.push(h); } };
function kbTread(list, r, w, n, kind) { // knobby or chevron tread blocks on top of the tyre
  for (let k = 0; k < n; k++) {
    const a = k / n * Math.PI * 2;
    const place = (g, zOff, yaw) => { g.rotateY(yaw || 0).translate(0, r + .005, zOff).rotateZ(a); list.push({ geo: g, role: 'tire' }); };
    if (kind === 'knobby') { const off = (k % 2 ? 1 : -1) * w * .2; place(kbRB(.14, .08, w * .42, 2, .025), off); place(kbRB(.1, .06, w * .22, 2, .02), -off * 1.9); }
    else for (const s of [-1, 1]) place(kbRB(.07, .06, w * .42, 2, .02), s * w * .2, s * .5);
  }
}
const KART_WHEEL_BUILD = {
  'wheel-classic'(r, w) {
    const rr2 = r * .62, rim = new THREE.Shape(); rim.absarc(0, 0, rr2, 0, Math.PI * 2, false); kbRoundHoles(rim, 5, rr2 * .58, rr2 * .2, Math.PI / 2);
    const depth = w * .12;
    return [{ geo: kbTire(r, w), role: 'tire' }, { geo: kbRimExtrude(rim, w, depth), role: 'rim' },
      { geo: mergeGeometries([...Array(5)].map((_, k) => { const a = k / 5 * Math.PI * 2 + Math.PI / 2 + Math.PI / 5; return new THREE.CylinderGeometry(.022, .022, .05, 6).rotateX(Math.PI / 2).translate(Math.cos(a) * rr2 * .34, Math.sin(a) * rr2 * .34, w * .16 + depth + .02); })), role: 'chrome' },
      { geo: new THREE.CylinderGeometry(rr2 * .98, rr2 * .98, w * .86, 28, 1, true).rotateX(Math.PI / 2), role: 'barrel' }, { geo: new THREE.CircleGeometry(rr2 * .98, 28).translate(0, 0, -w * .15), role: 'barrel' },
      { geo: new THREE.SphereGeometry(rr2 * .28, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(0, 0, w * .16 + depth + .02), role: 'trim' }];
  },
  'wheel-star'(r, w) {
    const rr2 = r * .62, rim = new THREE.Shape(); rim.absarc(0, 0, rr2, 0, Math.PI * 2, false); kbWedgeHoles(rim, 5, rr2 * .3, rr2 * .82, rr2 * .13);
    return [{ geo: kbTire(r, w), role: 'tire' }, { geo: kbRimExtrude(rim, w, w * .12), role: 'rim' }, ...kbBarrel(rr2, w),
      { geo: kbCyl(rr2 * .24, rr2 * .28, .05, 5).rotateX(Math.PI / 2).translate(0, 0, w * .16 + w * .12 + .03), role: 'trim' }];
  },
  'wheel-sport'(r, w) {
    const rr2 = r * .7, rim = new THREE.Shape(); rim.absarc(0, 0, rr2, 0, Math.PI * 2, false); kbWedgeHoles(rim, 6, rr2 * .28, rr2 * .86, rr2 * .055);
    return [{ geo: kbTire(r, w, .68), role: 'tire' }, { geo: kbRimExtrude(rim, w, w * .1), role: 'rim' }, ...kbBarrel(rr2, w),
      { geo: new THREE.TorusGeometry(rr2 * .93, .018, 6, 32).translate(0, 0, w * .16 + w * .1 + .02), role: 'trim' },
      { geo: kbCyl(rr2 * .16, rr2 * .16, .05, 6).rotateX(Math.PI / 2).translate(0, 0, w * .16 + w * .1 + .03), role: 'chrome' }];
  },
  'wheel-monster'(r, w) {
    const rr2 = r * .55, rim = new THREE.Shape(); rim.absarc(0, 0, rr2, 0, Math.PI * 2, false); kbRoundHoles(rim, 8, rr2 * .62, rr2 * .14);
    const L = [{ geo: kbTire(r, w, .55), role: 'tire' }, { geo: kbRimExtrude(rim, w, w * .1).translate(0, 0, -w * .08), role: 'rim' }, ...kbBarrel(rr2, w),
      { geo: mergeGeometries([...Array(8)].map((_, k) => { const a = k / 8 * Math.PI * 2 + Math.PI / 8; return new THREE.CylinderGeometry(.026, .026, .05, 6).rotateX(Math.PI / 2).translate(Math.cos(a) * rr2 * .86, Math.sin(a) * rr2 * .86, w * .2); })), role: 'chrome' },
      { geo: kbCyl(rr2 * .3, rr2 * .34, .08, 18).rotateX(Math.PI / 2).translate(0, 0, w * .2), role: 'trim' }];
    kbTread(L, r, w, 16, 'knobby'); return L;
  },
  'wheel-retro'(r, w) {
    const rr2 = r * .6;
    return [{ geo: kbTire(r, w), role: 'tire' }, { geo: new THREE.RingGeometry(r * .7, r * .9, 36).translate(0, 0, w / 2 + .006), role: 'white' },
      { geo: kbLatheZ([[rr2, 0], [rr2 * .96, .04], [rr2 * .7, .09], [rr2 * .3, .13], [0, .14]], 28).translate(0, 0, w * .2), role: 'chrome' }, ...kbBarrel(rr2, w),
      { geo: kbCyl(rr2 * .2, rr2 * .2, .05, 16).rotateX(Math.PI / 2).translate(0, 0, w * .2 + .14), role: 'trim' }];
  },
  'wheel-mesh'(r, w) {
    const rr2 = r * .7, rim = new THREE.Shape(); rim.absarc(0, 0, rr2, 0, Math.PI * 2, false); kbRoundHoles(rim, 12, rr2 * .72, rr2 * .1); kbRoundHoles(rim, 6, rr2 * .44, rr2 * .1, Math.PI / 6);
    return [{ geo: kbTire(r, w, .68), role: 'tire' }, { geo: kbRimExtrude(rim, w, w * .1), role: 'rim' }, ...kbBarrel(rr2, w),
      { geo: new THREE.TorusGeometry(rr2 * .95, .022, 6, 32).translate(0, 0, w * .16 + w * .1 + .015), role: 'chrome' },
      { geo: kbSph(rr2 * .2, 14, 6).scale(1, 1, .5).translate(0, 0, w * .16 + w * .1 + .02), role: 'trim' }];
  },
  'wheel-turbine'(r, w) {
    const rr2 = r * .64, depth = w * .08, L = [{ geo: kbTire(r, w), role: 'tire' }, { geo: kbCyl(rr2, rr2, depth, 28).rotateX(Math.PI / 2).translate(0, 0, w * .2), role: 'dark' }, ...kbBarrel(rr2, w)];
    const blades = []; for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; blades.push(kbRB(rr2 * .62, .03, .05, 1, .012).translate(rr2 * .48, 0, 0).rotateX(.5).rotateZ(a).translate(0, 0, w * .2 + depth / 2 + .02)); }
    L.push({ geo: mergeGeometries(blades), role: 'rim' }, { geo: new THREE.TorusGeometry(rr2 * .96, .03, 6, 32).translate(0, 0, w * .2 + depth / 2), role: 'trim' },
      { geo: kbSph(rr2 * .22, 14, 6).scale(1, 1, .6).translate(0, 0, w * .2 + depth / 2 + .02), role: 'chrome' });
    return L;
  },
  'wheel-neon'(r, w) {
    const rr2 = r * .7, rim = new THREE.Shape(); rim.absarc(0, 0, rr2, 0, Math.PI * 2, false); kbWedgeHoles(rim, 3, rr2 * .26, rr2 * .78, rr2 * .16);
    return [{ geo: kbTire(r, w, .68), role: 'tire' }, { geo: kbRimExtrude(rim, w, w * .1), role: 'dark' }, ...kbBarrel(rr2, w),
      { geo: new THREE.TorusGeometry(rr2 * .88, .025, 6, 36).translate(0, 0, w * .16 + w * .1 + .025), role: 'neon' },
      { geo: new THREE.TorusGeometry(rr2 * .2, .02, 6, 20).translate(0, 0, w * .16 + w * .1 + .025), role: 'neon' }];
  },
  'wheel-daisy'(r, w) {
    const rr2 = r * .62, rim = new THREE.Shape(); rim.absarc(0, 0, rr2, 0, Math.PI * 2, false); kbRoundHoles(rim, 6, rr2 * .56, rr2 * .24, Math.PI / 2);
    return [{ geo: kbTire(r, w), role: 'tire' }, { geo: kbRimExtrude(rim, w, w * .12), role: 'white' }, ...kbBarrel(rr2, w),
      { geo: kbSph(rr2 * .3, 16, 8).scale(1, 1, .45).translate(0, 0, w * .16 + w * .12 + .02), role: 'gold' }];
  },
  'wheel-offroad'(r, w) {
    const rr2 = r * .56, rim = new THREE.Shape(); rim.absarc(0, 0, rr2, 0, Math.PI * 2, false);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, h = new THREE.Path(); h.absellipse(Math.cos(a) * rr2 * .55, Math.sin(a) * rr2 * .55, rr2 * .1, rr2 * .22, 0, Math.PI * 2, true, a); rim.holes.push(h); }
    const L = [{ geo: kbTire(r, w, .55), role: 'tire' }, { geo: kbRimExtrude(rim, w, w * .1), role: 'rim' }, ...kbBarrel(rr2, w),
      { geo: new THREE.TorusGeometry(rr2 * .95, .04, 8, 32).translate(0, 0, w * .16 + w * .1 + .02), role: 'dark' },
      { geo: mergeGeometries([...Array(10)].map((_, k) => { const a = k / 10 * Math.PI * 2; return new THREE.CylinderGeometry(.02, .02, .05, 6).rotateX(Math.PI / 2).translate(Math.cos(a) * rr2 * .95, Math.sin(a) * rr2 * .95, w * .16 + w * .1 + .05); })), role: 'chrome' },
      { geo: kbCyl(rr2 * .2, rr2 * .22, .06, 8).rotateX(Math.PI / 2).translate(0, 0, w * .16 + w * .1 + .03), role: 'trim' }];
    kbTread(L, r, w, 14, 'chevron'); return L;
  }
};
function kbBarrel(rr2, w) { return [{ geo: new THREE.CylinderGeometry(rr2 * .98, rr2 * .98, w * .86, 24, 1, true).rotateX(Math.PI / 2), role: 'barrel' }, { geo: new THREE.CircleGeometry(rr2 * .98, 24).translate(0, 0, -w * .15), role: 'barrel' }]; }

/* ---------- putting a kart together ---------- */
const KART_BODY_BY = Object.fromEntries(KART_BODIES.map(b => [b.id, b]));
const kartBody = cfg => KART_BODY_BY[cfg.body] || KART_BODIES[0];
// the shapes of a whole kart (body, cockpit, spoiler, exhaust tips); wheels are built separately
function kartParts(cfg, { steer = false } = {}) {
  const body = kartBody(cfg), L = kbList();
  const r = KART_BODY_BUILD[body.id](L.add) || {};
  if (r.tips !== false) kbExhaustTips(L.add, body.ex);
  kbCockpit(L.add, body);
  if (steer) kbSteerWheel(L.add, body);
  const spoilerFrom = L.list.length, sp = KART_SPOILER_BUILD[cfg.spoiler] || KART_SPOILER_BUILD['spoiler-none'];
  sp(L.add, body.spoiler);
  return { body, list: L.list, spoilerFrom };
}
// a flat geometry from many shapes (only the attributes the material needs)
function kbMerge(entries, keep) {
  const geos = entries.map(e => {
    const g = e.geo.index ? e.geo.toNonIndexed() : e.geo.clone();
    g.applyMatrix4(e.m);
    for (const a of Object.keys(g.attributes)) if (!keep.includes(a)) g.deleteAttribute(a);
    if (keep.includes('uv') && !g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    return g;
  });
  for (const e of entries) e.geo.dispose();
  const g = geos.length === 1 ? geos[0] : mergeGeometries(geos); if (geos.length > 1) for (const x of geos) x.dispose();
  g.computeBoundingSphere(); return g;
}
// decal coordinates: sides are mapped along the kart's length and height (left half of the decal picture),
// tops along its length and width (right half). Parts without a decal get -1 and show plain paint.
function kbDecalUV(g) {
  g.computeBoundingBox(); const box = g.boundingBox, p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 2);
  const L = Math.max(.01, box.max.z - box.min.z), H = Math.max(.01, box.max.y - box.min.y), Wd = Math.max(.01, box.max.x - box.min.x);
  for (let i = 0; i < p.count; i++) {
    const uz = (p.getZ(i) - box.min.z) / L;
    if (Math.abs(n.getY(i)) > .72) { a[i * 2] = .505 + uz * .49; a[i * 2 + 1] = .01 + (p.getX(i) - box.min.x) / Wd * .98; }
    else { a[i * 2] = .005 + uz * .49; a[i * 2 + 1] = .01 + (p.getY(i) - box.min.y) / H * .98; }
  }
  g.setAttribute('duv', new THREE.BufferAttribute(a, 2)); return g;
}
const kbNoDecal = g => { g.setAttribute('duv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2).fill(-1), 2)); return g; };
