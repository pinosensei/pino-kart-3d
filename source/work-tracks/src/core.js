/* =========================================================
   TRACKS
   Each track is a list of control points plus a theme and a build function.
   Only the chosen track is built. loadTrack() first disposes every geometry,
   material and texture the previous track made; parts that several tracks use
   (marked SHARED) are kept and reused.
   ========================================================= */
const N = 720;
let W = 14, LEN = 0, SEG = 1;
const P = [], T = [], S = [], D = [];
const SURF = new Uint8Array(N); // road surface per track point: 0 tarmac or dirt, 1 ice
let SC = null;                    // optional shortcut path (Jungle Adventure)
let OFF = [0, 0];                 // shifts a track's design coordinates so it sits around the origin
const SHARED = new WeakSet(), SG = {};
const shared = o => { SHARED.add(o); if (o && o.isMaterial) for (const k in o) if (o[k] && o[k].isTexture) SHARED.add(o[k]); return o; };
[grassTex, roadTex, curbTex, checkTex, padTex].forEach(shared); // textures the circuit has always used
const sg = (k, f) => SG[k] || (SG[k] = shared(f()));
let trackRoot = new THREE.Group(); scene.add(trackRoot);
let TR = null; // the loaded track's definition
const trackFx = []; // per-frame animations of the loaded track
const TRACKS = [];  // filled in below

function makePath(def) {
  const pts = def.pts;
  let off = def.off;
  if (!off) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } off = [-Math.round((x0 + x1) / 2), -Math.round((z0 + z1) / 2)]; }
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new V3(x + off[0], 0, z + off[1])), true, 'centripetal');
  const p = curve.getSpacedPoints(N); p.pop();
  const t = [], s = [], d = []; let len = 0;
  for (let i = 0; i < N; i++) {
    const tt = p[(i + 1) % N].clone().sub(p[(i - 1 + N) % N]).normalize();
    t.push(tt); s.push(new V3(-tt.z, 0, tt.x)); d.push(len);
    len += p[i].distanceTo(p[(i + 1) % N]);
  }
  return { P: p, T: t, S: s, D: d, LEN: len, off };
}
// fast "how far is the nearest piece of road" lookups (a grid of buckets)
let TG = null;
function buildTrackGrid() {
  const cell = 24, m = new Map();
  for (let i = 0; i < N; i++) { const k = Math.floor(P[i].x / cell) + ',' + Math.floor(P[i].z / cell); if (!m.has(k)) m.set(k, []); m.get(k).push(i); }
  TG = { cell, m };
}
function nearestFast(x, z, maxR = 96) { // returns [index, distance]; distance is capped at maxR
  const c = TG.cell, cx = Math.floor(x / c), cz = Math.floor(z / c), R = Math.ceil(maxR / c);
  let best = -1, bd = maxR * maxR;
  for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) {
    const l = TG.m.get((cx + a) + ',' + (cz + b)); if (!l) continue;
    for (const i of l) { const dx = P[i].x - x, dz = P[i].z - z, dd = dx * dx + dz * dz; if (dd < bd) { bd = dd; best = i; } }
  }
  return [best, Math.sqrt(bd)];
}
function setPath(def) {
  const r = makePath(def);
  P.length = T.length = S.length = D.length = 0; P.push(...r.P); T.push(...r.T); S.push(...r.S); D.push(...r.D);
  LEN = r.LEN; SEG = LEN / N; OFF = r.off; W = def.W || 14; SURF.fill(0); SC = null;
  buildTrackGrid();
}
setPath({ pts: [[0, 0], [60, -5], [110, 10], [140, 50], [130, 95], [90, 115], [55, 100], [35, 70], [0, 75], [-40, 105], [-90, 100], [-120, 60], [-115, 15], [-80, -20], [-40, -25]], off: [-10, -45], W: 14 });

// a strip that follows the track between lateral offsets a and b (from track point i0 to i1)
function ribbon(a, b, y, vLen, i0 = 0, i1 = N) {
  const pos = [], uv = [], nor = [], idx = [], n = i1 - i0;
  for (let k = 0; k <= n; k++) {
    const i = (i0 + k) % N, d = D[i0 % N] + (k ? D[i] - D[i0 % N] + (D[i] < D[i0 % N] ? LEN : 0) : 0) + (i0 === 0 && k === N ? LEN - D[i] : 0);
    const pa = P[i].clone().addScaledVector(S[i], a), pb = P[i].clone().addScaledVector(S[i], b);
    pos.push(pa.x, y, pa.z, pb.x, y, pb.z); uv.push(0, d / vLen, 1, d / vLen); nor.push(0, 1, 0, 0, 1, 0);
    if (k < n) { const o = k * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
// an upright strip at lateral offset `off`, from height y0 to y1 (walls, tunnel sides)
function wallRibbon(off, y0, y1, i0, i1, vLen = 4, face = 1) {
  const pos = [], uv = [], nor = [], idx = [], n = i1 - i0;
  for (let k = 0; k <= n; k++) {
    const i = (i0 + k) % N, p = P[i].clone().addScaledVector(S[i], off), u = k * SEG / vLen;
    pos.push(p.x, y0, p.z, p.x, y1, p.z); uv.push(u, 0, u, (y1 - y0) / vLen);
    nor.push(-S[i].x * face, 0, -S[i].z * face, -S[i].x * face, 0, -S[i].z * face);
    if (k < n) { const o = k * 2; face * off > 0 ? idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3) : idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
function nearestIdx(x, z, from = -1, win = 30) {
  let best = 0, bd = Infinity;
  const lo = from < 0 ? 0 : from - win, hi = from < 0 ? N - 1 : from + win, step = from < 0 ? 2 : 1;
  for (let k = lo; k <= hi; k += step) { const i = (k + N) % N, dx = P[i].x - x, dz = P[i].z - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = i; } }
  return best;
}
const distToTrack = (x, z) => nearestFast(x, z, 400)[1];

/* ---------- shortcut support: a side path that joins the main road at both ends ---------- */
// While a kart is on it, its place along the main road is taken from the shortcut's own
// progress, so laps and positions stay continuous and a shortcut can never skip a checkpoint.
function makeShortcut(i0, i1, w, k0 = 28, k1 = 28) {
  const a = P[i0], b = P[i1], ta = T[i0], tb = T[i1];
  const c = new THREE.CubicBezierCurve3(a.clone(), a.clone().addScaledVector(ta, k0), b.clone().addScaledVector(tb, -k1), b.clone());
  const M = 90, pts = c.getSpacedPoints(M), tan = [], side = [], map = [];
  const span = (i1 - i0 + N) % N;
  for (let k = 0; k <= M; k++) {
    const tt = pts[Math.min(M, k + 1)].clone().sub(pts[Math.max(0, k - 1)]).normalize();
    tan.push(tt); side.push(new V3(-tt.z, 0, tt.x)); map.push(i0 + span * k / M);
  }
  let len = 0; for (let k = 0; k < M; k++) len += pts[k].distanceTo(pts[k + 1]);
  SC = { i0, i1, w, pts, tan, side, map, M, len, road: D[i1] - D[i0] + (i1 < i0 ? LEN : 0) };
  return SC;
}
// where is (x,z) on the shortcut? returns sample index and lateral offset, or null when well away from it
const scOut = { k: 0, lat: 0, along: 0 };
function onShortcut(x, z, margin = 3) {
  if (!SC) return null;
  let best = -1, bd = Infinity;
  for (let k = 0; k <= SC.M; k += 3) { const q = SC.pts[k], d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd) { bd = d; best = k; } }
  for (let k = Math.max(0, best - 3); k <= Math.min(SC.M, best + 3); k++) { const q = SC.pts[k], d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd) { bd = d; best = k; } }
  const q = SC.pts[best], dx = x - q.x, dz = z - q.z, lat = dx * SC.side[best].x + dz * SC.side[best].z, al = dx * SC.tan[best].x + dz * SC.tan[best].z;
  if (Math.abs(lat) > SC.w / 2 + margin || (best === 0 && al < -1) || (best === SC.M && al > 1)) return null;
  scOut.k = best; scOut.lat = lat; scOut.along = al; return scOut;
}
const distToShortcut = (x, z) => { if (!SC) return 1e9; let bd = 1e18; for (let k = 0; k <= SC.M; k++) { const q = SC.pts[k], d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd) bd = d; } return Math.sqrt(bd); };

/* ---------- shared helpers for building scenery ---------- */
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), C = new THREE.Color(), EU0 = new THREE.Euler();
// instanced props: one draw call per part, however many copies
function instParts(parts, mats, count, cast = true, root = trackRoot) {
  // parts: [{geo, mat, colors?}] ; returns setter(i, matrix, colorIndex)
  const meshes = parts.map(p => { const m = new THREE.InstancedMesh(p.geo, p.mat, count); m.castShadow = cast; m.receiveShadow = true; root.add(m); return m; });
  return { meshes, set(i, mat4, cols) { meshes.forEach((m, k) => { m.setMatrixAt(i, mat4); if (cols && cols[k]) m.setColorAt(i, cols[k]); }); } };
}
// many different static shapes merged into one mesh (one draw call per material), colored per shape
function batch() {
  const list = [];
  const api = {
    list,
    add(geo, x = 0, y = 0, z = 0, ry = 0, s = 1, col = '#ffffff', rx = 0, rz = 0) {
      const sc = typeof s === 'number' ? [s, s, s] : s;
      M4.compose(new V3(x, y, z), Q.setFromEuler(EU0.set(rx, ry, rz, 'YXZ')), new V3(...sc));
      list.push({ geo, m: M4.clone(), col: new THREE.Color(col) });
      return api;
    },
    addM(geo, m4, col = '#ffffff') { list.push({ geo, m: m4.clone(), col: new THREE.Color(col) }); return api; },
    geometry(keepUV = false) {
      if (!list.length) return null;
      const parts = list.map(({ geo, m, col }) => {
        const g = geo.index ? geo.toNonIndexed() : geo.clone();
        for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal' && !(keepUV && a === 'uv')) g.deleteAttribute(a);
        if (keepUV && !g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        g.applyMatrix4(m);
        const n = g.attributes.position.count, c = new Float32Array(n * 3);
        for (let k = 0; k < n; k++) { c[k * 3] = col.r; c[k * 3 + 1] = col.g; c[k * 3 + 2] = col.b; }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3));
        return g;
      });
      const merged = mergeGeometries(parts); parts.forEach(g => g.dispose());
      const seen = new Set(); for (const { geo } of list) if (!seen.has(geo) && !SHARED.has(geo)) { seen.add(geo); geo.dispose(); }
      list.length = 0; merged.computeBoundingSphere(); return merged;
    }
  };
  return api;
}
// shared materials (white, tinted per instance or per vertex)
const matLam = () => sg('m:lam', () => lam(0xffffff));
const matLamV = () => sg('m:lamV', () => lam(0xffffff, { vertexColors: true }));
const matLamVD = () => sg('m:lamVD', () => lam(0xffffff, { vertexColors: true, side: THREE.DoubleSide }));
const matStdV = () => sg('m:stdV', () => std('#ffffff', { vertexColors: true, roughness: .35, metalness: .1 }));
const matGlowV = () => sg('m:glowV', () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
// shared primitive shapes (unit sizes, scaled where used)
const G = {
  sphere: () => sg('g:sph', () => new THREE.SphereGeometry(1, 14, 10)),
  sphereLo: () => sg('g:sphLo', () => new THREE.SphereGeometry(1, 9, 6)),
  dome: () => sg('g:dome', () => new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2)),
  box: () => sg('g:box', () => new THREE.BoxGeometry(1, 1, 1)),
  rbox: () => sg('g:rbox', () => new RoundedBoxGeometry(1, 1, 1, 2, .12)),
  cyl: () => sg('g:cyl', () => new THREE.CylinderGeometry(1, 1, 1, 14)),
  cylLo: () => sg('g:cylLo', () => new THREE.CylinderGeometry(1, 1, 1, 7)),
  cone: () => sg('g:cone', () => new THREE.ConeGeometry(1, 1, 14)),
  cone4: () => sg('g:cone4', () => new THREE.ConeGeometry(1, 1, 4)),
  torus: () => sg('g:torus', () => new THREE.TorusGeometry(1, .28, 10, 28)),
  plane: () => sg('g:plane', () => new THREE.PlaneGeometry(1, 1)),
  rock: () => sg('g:rock', () => { const g = new THREE.DodecahedronGeometry(1, 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), f = 1 + .18 * Math.sin(x * 5.1 + z * 3.3) + .12 * Math.sin(y * 7.7 + x * 2); p.setXYZ(k, x * f, y * f * .8, z * f); } g.computeVertexNormals(); return g; }),
  canopy: () => sg('g:canopy', () => mergeGeometries([[0, 4.3, 0, 2.1], [1.25, 3.7, .3, 1.5], [-1.15, 3.8, -.4, 1.55], [.2, 3.6, 1.15, 1.4], [0, 5.35, -.2, 1.45]].map(([x, y, z, r]) => new THREE.SphereGeometry(r, 10, 7).translate(x, y, z)))),
  trunk: () => sg('g:trunk', () => new THREE.CylinderGeometry(.32, .48, 3.2, 8).translate(0, 1.6, 0)),
  pine: () => sg('g:pine', () => { const tier = (r, h, y) => new THREE.LatheGeometry([new V3(.001, h, 0), new V3(r * .45, h * .62, 0), new V3(r, h * .1, 0), new V3(r * .92, 0, 0), new V3(.001, h * .05, 0)], 12).translate(0, y, 0); return mergeGeometries([tier(2.4, 2.6, 1.6), tier(1.9, 2.3, 3.1), tier(1.35, 2.1, 4.5)]); }),
  pineTrunk: () => sg('g:pineTrunk', () => new THREE.CylinderGeometry(.25, .35, 2, 7).translate(0, 1, 0)),
  bush: () => sg('g:bush', () => mergeGeometries([[0, 4.3, 0, 2.1], [1.25, 3.7, .3, 1.5], [-1.15, 3.8, -.4, 1.55], [0, 5.2, -.2, 1.4]].map(([x, y, z, r]) => new THREE.SphereGeometry(r, 8, 6).translate(x, y - 3.35, z)))),
  flower: () => sg('g:flower', () => mergeGeometries([...Array(5)].map((_, k) => new THREE.SphereGeometry(.13, 6, 4).scale(1, .45, 1).translate(Math.cos(k * 1.2566) * .14, .12, Math.sin(k * 1.2566) * .14)).concat([new THREE.SphereGeometry(.08, 6, 4).translate(0, .16, 0)])))
};
// place instanced copies from a list of {x, z, y, s|sx,sy,sz, ry, c}
function inst(root, geo, mat, items, { cast = true, receive = true, detail = false } = {}) {
  if (!items.length) return null;
  const m = new THREE.InstancedMesh(geo, mat, items.length), v = new V3(), sv = new V3();
  items.forEach((it, k) => {
    Q.setFromEuler(EU0.set(it.rx || 0, it.ry || 0, it.rz || 0, 'YXZ'));
    const s = it.s || 1; sv.set(it.sx || s, it.sy || s, it.sz || s);
    M4.compose(v.set(it.x, it.y || 0, it.z), Q, sv); m.setMatrixAt(k, M4);
    if (it.c) m.setColorAt(k, C.set(it.c));
  });
  m.castShadow = cast; m.receiveShadow = receive; m.userData.detail = detail; m.computeBoundingSphere(); root.add(m); return m;
}

/* ---------- ground, road, curbs, start line, boost pads, arch, fences, lamps ---------- */
function groundTex(base, specks, size = 3, n = 2600, repeat = 290, extra) {
  return canvasTex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); speckle(g, w, h, n, specks, size); if (extra) extra(g, w, h); }, { repeat: [repeat, repeat] });
}
function buildGround(ctx, { tex, a = '#ffffff', b = '#cfe8a8', size = 2400, seg = 60, height = null, color = null, mat = null }) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2);
  const pos = g.attributes.position, col = [], A = new THREE.Color(a), B = new THREE.Color(b), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    if (height) pos.setY(i, height(x, z));
    const n = (Math.sin(x * .021) + Math.sin(z * .017 + 1.3) + Math.sin((x + z) * .011 + 2)) / 3 * .5 + .5;
    c.copy(A).lerp(B, n * .8); if (color) color(x, z, c, pos.getY(i));
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  if (height) g.computeVertexNormals();
  const ground = new THREE.Mesh(g, mat || lam(0xffffff, { map: tex, vertexColors: true }));
  ground.receiveShadow = true; ctx.root.add(ground);
  return ground;
}
// road textures for each kind of world
function roadTexOf(k) {
  const R = {
    asphalt: ['#50545f', ['#5d616c', '#464a54', '#666a75', '#3f434c'], '#f4f4f0', '#ffd23f'],
    stone: ['#77737a', ['#86828a', '#6a666e', '#8f8a92', '#625e66'], '#fdf5f7', '#ffffff'],
    sand: ['#6b6a6c', ['#7b7a7a', '#5e5d60', '#8a8478', '#9c9280'], '#fff6dc', '#ffffff'],
    snow: ['#5b6170', ['#68707f', '#4f5563', '#7a8291', '#e9f1ff'], '#ffffff', '#ff5a5a'],
    neon: ['#1f2032', ['#262840', '#191a2a', '#2c2e48', '#3a2c55'], '#38e8ff', '#ff3fd2'],
    dirt: ['#9a6a45', ['#a8774f', '#875a3a', '#b8875c', '#7a5034'], null, null],
    candy: ['#8a5236', ['#9a5d3e', '#7a4730', '#a8684a', '#6d3e29'], '#ffb3dc', '#ffffff']
  }[k];
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = R[0]; g.fillRect(0, 0, w, h); speckle(g, w, h, 2200, R[1], 2);
    if (k === 'dirt') { // tyre grooves and pebbles instead of painted lines
      g.globalAlpha = .28; g.fillStyle = '#6e4529'; for (const x of [54, 76, 180, 202]) g.fillRect(x, 0, 12, h);
      g.globalAlpha = 1; speckle(g, w, h, 260, ['#c9b08a', '#8d8478', '#d8c49e'], 5);
      const e = g.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(90,120,50,.75)'); e.addColorStop(.07, 'rgba(90,120,50,0)'); e.addColorStop(.93, 'rgba(90,120,50,0)'); e.addColorStop(1, 'rgba(90,120,50,.75)'); g.fillStyle = e; g.fillRect(0, 0, w, h);
      return;
    }
    if (k === 'stone') { g.strokeStyle = 'rgba(60,56,64,.35)'; g.lineWidth = 2; for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 32 % 2) * 24; x < w; x += 48) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } } }
    if (k === 'snow') { g.fillStyle = 'rgba(240,246,255,.85)'; g.fillRect(0, 0, 12, h); g.fillRect(w - 12, 0, 12, h); speckle(g, 24, h, 160, ['#ffffff', '#dfe9f8'], 4); }
    if (k === 'candy') { for (let y = 0; y < h; y += 64) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(24, y + 4, w - 48, 56); } }
    g.fillStyle = R[2]; g.fillRect(10, 0, 9, h); g.fillRect(w - 19, 0, 9, h);
    g.fillStyle = R[3]; g.fillRect(w / 2 - 5, 0, 10, h / 2);
  });
}
function curbTexOf(a, b) { return canvasTex(32, 64, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h / 2); g.fillStyle = b; g.fillRect(0, h / 2, w, h / 2); }); }
function buildRoad(ctx, { road, curb, roadMat, curbMat }) {
  const root = ctx.root;
  const rd = new THREE.Mesh(ribbon(-W / 2, W / 2, .03, W), roadMat || lam(0xffffff, { map: road, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const cm = curbMat || lam(0xffffff, { map: curb, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const curbs = new THREE.Mesh(mergeGeometries([ribbon(W / 2, W / 2 + 1.5, .045, 3), ribbon(-W / 2 - 1.5, -W / 2, .045, 3)]), cm);
  rd.receiveShadow = curbs.receiveShadow = true;
  const line = new THREE.Mesh(new THREE.PlaneGeometry(W, 2.4).rotateX(-Math.PI / 2), sg('m:check', () => lam(0xffffff, { map: checkTex, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })));
  line.position.copy(P[0]).setY(.05); line.rotation.y = Math.atan2(T[0].x, T[0].z); line.receiveShadow = true;
  root.add(rd, curbs, line);
  return rd;
}
// boost pads on the straightest parts of the track
const pads = [];
function buildPads(ctx, avoid = () => false) {
  pads.length = 0;
  const curv = P.map((_, i) => T[(i + N - 14) % N].angleTo(T[(i + 14) % N]));
  const order = [...Array(N).keys()].filter(i => i > 36 && i < N - 30 && !avoid(i)).sort((a, b) => curv[a] - curv[b]);
  for (const i of order) {
    if (pads.length >= 4) break;
    if (pads.every(p => { const d = Math.abs(p.i - i); return Math.min(d, N - d) > N / 6; })) pads.push({ i });
  }
  pads.sort((a, b) => a.i - b.i);
  const tops = [], frames = [];
  const ring = rrect(-2.6, -3.6, 2.6, 3.6, .7); ring.holes.push(rrect(-2.2, -3.2, 2.2, 3.2, .4));
  const ringGeo = planExtrude(ring, .05, .03);
  pads.forEach((pd, k) => {
    const off = [-3.1, 3.1, 0, -3.1][k];
    pd.c = P[pd.i].clone().addScaledVector(S[pd.i], off); pd.t = T[pd.i]; pd.s = S[pd.i]; pd.hit = false;
    const h = Math.atan2(pd.t.x, pd.t.z);
    tops.push(new THREE.PlaneGeometry(4.4, 6.4).rotateX(-Math.PI / 2).rotateY(Math.PI + h).translate(pd.c.x, .085, pd.c.z));
    frames.push(ringGeo.clone().rotateY(h).translate(pd.c.x, .02, pd.c.z));
  });
  ringGeo.dispose();
  if (pads.length) {
    const top = new THREE.Mesh(mergeGeometries(tops), sg('m:pad', () => new THREE.MeshBasicMaterial({ map: padTex, toneMapped: false })));
    const frame = new THREE.Mesh(mergeGeometries(frames.map(g => g.index ? g.toNonIndexed() : g)), sg('m:padFrame', () => std('#ffc531', { roughness: .35, emissive: '#ff9a1f', emissiveIntensity: .25 })));
    tops.forEach(g => g.dispose()); frames.forEach(g => g.dispose());
    frame.receiveShadow = true; ctx.root.add(top, frame);
  }
}
// start arch (the approved design; colors and text change per track)
function buildArch(ctx, o = {}) {
  const A = Object.assign({ banner: ['#ff5a36', '#ff8f2e', '#ff5a36'], text: 'PINO KART', pillar: '#ffffff', beam: '#1d2340', band: '#ff5a36', balls: ['#2f7bff', '#ffc531'], textCol: '#fff', ink: '#1d2340', glow: false }, o);
  const arch = new THREE.Group();
  const bannerTex = canvasTex(1024, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, A.banner[0]); gr.addColorStop(.5, A.banner[1]); gr.addColorStop(1, A.banner[2]);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let x = 0; x < 3; x++) for (let y = 0; y < 8; y++) { g.fillStyle = (x + y) % 2 ? A.ink : '#fff'; g.fillRect(x * 16, y * 16, 16, 16); g.fillRect(w - 48 + x * 16, y * 16, 16, 16); }
    g.font = '800 86px "Baloo 2", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 12; g.strokeStyle = A.ink; g.lineJoin = 'round'; g.strokeText(A.text, w / 2, 70); g.fillStyle = A.textCol; g.fillText(A.text, w / 2, 70);
  });
  bannerTex.wrapS = bannerTex.wrapT = THREE.ClampToEdgeWrapping;
  const span = W + 7.2;
  const em = A.glow ? { emissive: A.band, emissiveIntensity: .8 } : {};
  const pillarMat = std(A.pillar, { roughness: .45 }), navy = std(A.beam, { roughness: .5 }), red = std(A.band, { roughness: .4, ...em });
  const pGeo = new RoundedBoxGeometry(1.3, 8, 1.3, 3, .3), bGeo = new RoundedBoxGeometry(1.45, .7, 1.45, 3, .25), sGeo = new THREE.SphereGeometry(.95, 24, 16);
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(pGeo, pillarMat); p.position.set(s * span / 2, 4, 0);
    const band = new THREE.Mesh(bGeo, red); band.position.set(s * span / 2, 1.2, 0);
    const band2 = band.clone(); band2.position.y = 3.2;
    const ball = new THREE.Mesh(sGeo, std(s > 0 ? A.balls[1] : A.balls[0], { roughness: .3, ...(A.glow ? { emissive: s > 0 ? A.balls[1] : A.balls[0], emissiveIntensity: .9 } : {}) })); ball.position.set(s * span / 2, 9.85, 0); ball.scale.y = 1.12;
    for (const m of [p, band, band2, ball]) { m.castShadow = m.receiveShadow = true; arch.add(m); }
  }
  const beam = new THREE.Mesh(new RoundedBoxGeometry(span + 1.4, 2.1, .9, 3, .35), navy); beam.position.y = 7.6; beam.castShadow = true; arch.add(beam);
  const bMat = new THREE.MeshBasicMaterial({ map: bannerTex, toneMapped: !A.glow });
  const bGeo2 = new THREE.PlaneGeometry(span - .6, 1.7);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(bGeo2, bMat); b.position.set(0, 7.6, s * .46); if (s < 0) b.rotation.y = Math.PI; arch.add(b); }
  arch.position.copy(P[0]); arch.rotation.y = Math.atan2(T[0].x, T[0].z);
  ctx.root.add(arch);
  return arch;
}
// a gate in the style of a shrine gate, for Sakura Town
function buildToriiArch(ctx) {
  const span = W + 7.2, b = batch(), red = '#e0442e', ink = '#262230';
  for (const s of [-1, 1]) {
    b.add(G.cyl(), s * span / 2, 4.6, 0, 0, [.62, 9.2, .62], red);
    b.add(G.cyl(), s * span / 2, .35, 0, 0, [.85, .7, .85], ink);
  }
  b.add(G.rbox(), 0, 7.2, 0, 0, [span + 1.2, .7, .7], red);
  const top = new THREE.Shape(); top.moveTo(-(span / 2 + 3.2), .55); top.quadraticCurveTo(0, -.25, span / 2 + 3.2, .55); top.lineTo(span / 2 + 3.0, 1.05); top.quadraticCurveTo(0, .35, -(span / 2 + 3.0), 1.05); top.closePath();
  b.add(new THREE.ExtrudeGeometry(top, { depth: 1.1, bevelEnabled: false }).translate(0, 0, -.55), 0, 8.6, 0, 0, 1, ink);
  b.add(G.box(), 0, 9.05, 0, 0, [span + 4.6, .45, 1.0], red);
  b.add(G.box(), 0, 8.0, 0, 0, [.5, 1.2, .5], ink);
  const m = new THREE.Mesh(b.geometry(), matLamV()); m.castShadow = m.receiveShadow = true;
  const plaque = canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#262230'; rp(g, 0, 0, w, h, 18); g.fill(); g.strokeStyle = '#f2c14e'; g.lineWidth = 8; rp(g, 8, 8, w - 16, h - 16, 12); g.stroke(); g.font = '800 70px "Baloo 2", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffe9b0'; g.fillText('PINO KART', w / 2, 70); });
  plaque.wrapS = plaque.wrapT = THREE.ClampToEdgeWrapping;
  const pm = new THREE.MeshBasicMaterial({ map: plaque }), pg = new THREE.PlaneGeometry(6.4, 1.6);
  const grp = new THREE.Group(); grp.add(m);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(pg, pm); p.position.set(0, 8.0, s * .31); if (s < 0) p.rotation.y = Math.PI; grp.add(p); }
  grp.position.copy(P[0]); grp.rotation.y = Math.atan2(T[0].x, T[0].z); ctx.root.add(grp);
}
// fence posts and rails along both sides; skip(i, side) leaves gaps (start, bridges, tunnels, shortcut)
function buildFence(ctx, o = {}) {
  const F = Object.assign({ post: 'white', rails: [.5, .95], railR: .055, postCol: '#fbfbf7', railCol: '#fbfbf7', spacing: 3.2, off: W / 2 + 3.2, skip: () => false, cap: null, capCol: '#ffffff', railMat: null, postScale: 1 }, o);
  const spacing = LEN / N, every = Math.max(2, Math.round(F.spacing / spacing));
  const posts = [], rails = [];
  for (const s of [-1, 1]) {
    let prev = null;
    for (let i = 0; i < N; i += every) {
      if (i < 8 || i > N - 8 || ctx.fenceSkip(i, s) || F.skip(i, s)) { prev = null; continue; }
      const p = P[i].clone().addScaledVector(S[i], s * F.off);
      if (SC && distToShortcut(p.x, p.z) < SC.w / 2 + 2) { prev = null; continue; }
      posts.push(p);
      if (prev && prev.distanceTo(p) < F.spacing * 2.2) rails.push([prev, p]);
      prev = p;
    }
  }
  const postGeo = {
    white: () => sg('g:post', () => new THREE.LatheGeometry([new THREE.Vector2(.001, 0), new THREE.Vector2(.12, 0), new THREE.Vector2(.11, 1.0), new THREE.Vector2(.08, 1.13), new THREE.Vector2(.001, 1.18)], 7)),
    wood: () => sg('g:postWood', () => new RoundedBoxGeometry(.26, 1.25, .26, 1, .05).translate(0, .62, 0)),
    log: () => sg('g:postLog', () => new THREE.CylinderGeometry(.17, .2, 1.3, 7).translate(0, .65, 0)),
    bamboo: () => sg('g:postBamboo', () => mergeGeometries([new THREE.CylinderGeometry(.1, .1, 1.5, 7).translate(0, .75, 0), new THREE.CylinderGeometry(.115, .115, .06, 7).translate(0, .5, 0), new THREE.CylinderGeometry(.115, .115, .06, 7).translate(0, 1.05, 0)])),
    cane: () => sg('g:postCane', () => { const c = new THREE.CatmullRomCurve3([new V3(0, 0, 0), new V3(0, 1.1, 0), new V3(0, 1.45, .12), new V3(0, 1.4, .38), new V3(0, 1.18, .44)]); return new THREE.TubeGeometry(c, 10, .11, 6, false); })
  }[F.post]();
  const railGeo = sg('g:rail', () => new THREE.CylinderGeometry(1, 1, 1, 6, 1, true));
  const postMat = F.post === 'cane' ? sg('m:cane', () => lam(0xffffff, { map: canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#ef2b3c'; for (let y = -64; y < 64; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 40); g.lineTo(w, y + 52); g.lineTo(0, y + 12); g.fill(); } }, { repeat: [1, 3] }) })) : lam(F.postCol);
  const railMat = F.railMat || lam(F.railCol);
  const pm = new THREE.InstancedMesh(postGeo, postMat, posts.length), rm = new THREE.InstancedMesh(railGeo, railMat, Math.max(1, rails.length * F.rails.length));
  const tg = new V3();
  posts.forEach((p, i) => { Q.setFromAxisAngle(UP, F.post === 'cane' ? Math.atan2(...(() => { const j = nearestIdx(p.x, p.z); return [T[j].x, T[j].z]; })()) : 0); M4.compose(p, Q, tg.setScalar(F.postScale)); pm.setMatrixAt(i, M4); });
  const dir = new V3();
  rails.forEach(([a, b], i) => {
    dir.subVectors(b, a); const len = dir.length(); Q.setFromUnitVectors(UP, dir.normalize());
    F.rails.forEach((h, k) => { M4.compose(new V3((a.x + b.x) / 2, h, (a.z + b.z) / 2), Q, new V3(F.railR, len, F.railR)); rm.setMatrixAt(i * F.rails.length + k, M4); });
  });
  if (!rails.length) rm.count = 0;
  pm.castShadow = rm.castShadow = true; ctx.root.add(pm, rm);
  if (F.cap) { const cm = new THREE.InstancedMesh(F.cap, lam(F.capCol), posts.length); posts.forEach((p, i) => { M4.makeTranslation(p.x, 1.25 * F.postScale, p.z); cm.setMatrixAt(i, M4); }); cm.castShadow = true; ctx.root.add(cm); }
  return posts;
}
// lamp posts every `every` metres, alternating sides; parts are [{geo, mat}] in lamp space (+z points at the road)
function buildLamps(ctx, parts, { every = 42, off = W / 2 + 4.8, both = false, skip = () => false } = {}) {
  const step = Math.max(4, Math.round(every / SEG)), list = [];
  for (let j = 0, i = step / 2 | 0; i < N; i += step, j++) {
    for (const s of both ? [-1, 1] : [j % 2 ? 1 : -1]) {
      if (ctx.fenceSkip(i, s) || skip(i, s)) continue;
      const q = P[i].clone().addScaledVector(S[i], s * off);
      if (SC && distToShortcut(q.x, q.z) < SC.w / 2 + 3) continue;
      list.push([i, s]);
    }
  }
  const L = instParts(parts, null, list.length, true, ctx.root);
  parts.forEach((p, k) => { if (p.noShadow) L.meshes[k].castShadow = false; });
  const at = [];
  list.forEach(([i, s], k) => {
    const p = P[i].clone().addScaledVector(S[i], s * off), d = S[i].clone().multiplyScalar(-s);
    Q.setFromAxisAngle(UP, Math.atan2(d.x, d.z)); M4.compose(p, Q, new V3(1, 1, 1)); L.set(k, M4); at.push({ p, d });
  });
  return at;
}

/* ---------- falling petals, snow, sprinkles and fireflies around the camera ---------- */
function buildWeather(ctx, kind, { count = 420, box = [90, 46, 90], col = ['#ffffff'], size = 1, fall = 2, sway = 1, spin = 2, glow = false } = {}) {
  const geo = {
    petal: () => sg('g:petal', () => { const s = new THREE.Shape(); s.moveTo(0, -.11); s.quadraticCurveTo(.12, -.02, .05, .1); s.lineTo(0, .07); s.lineTo(-.05, .1); s.quadraticCurveTo(-.12, -.02, 0, -.11); return new THREE.ShapeGeometry(s, 4); }),
    snow: () => sg('g:flake', () => new THREE.IcosahedronGeometry(.07, 0)),
    sprinkle: () => sg('g:sprinkle', () => new THREE.CapsuleGeometry(.035, .16, 2, 5)),
    firefly: () => sg('g:firefly', () => new THREE.SphereGeometry(.07, 6, 4)),
    leaf: () => sg('g:leafBit', () => { const s = new THREE.Shape(); s.moveTo(0, -.16); s.quadraticCurveTo(.12, 0, 0, .16); s.quadraticCurveTo(-.12, 0, 0, -.16); return new THREE.ShapeGeometry(s, 4); })
  }[kind]();
  const mat = glow ? new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }) : lam(0xffffff, { side: THREE.DoubleSide });
  const m = new THREE.InstancedMesh(geo, mat, count); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false;
  const parts = [...Array(count)].map((_, k) => ({ p: new V3(rr(-1, 1) * box[0] / 2, rr(0, box[1]), rr(-1, 1) * box[2] / 2), ph: rr(0, 6.3), sp: rr(.6, 1.4), r: new V3(rr(0, 6), rr(0, 6), rr(0, 6)) }));
  parts.forEach((q, k) => m.setColorAt(k, C.set(col[k % col.length])));
  ctx.root.add(m);
  const v = new V3(), sv = new V3();
  ctx.update((dt) => {
    const n = isFastQ() ? Math.round(count * .45) : count; m.count = n;
    const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
    for (let k = 0; k < n; k++) {
      const q = parts[k];
      q.ph += dt * q.sp;
      if (kind === 'firefly') { q.p.x += Math.sin(q.ph * 1.3) * dt * 1.2; q.p.z += Math.cos(q.ph) * dt * 1.2; q.p.y += Math.sin(q.ph * 2.1) * dt * .6; }
      else { q.p.y -= fall * q.sp * dt; q.p.x += (Math.sin(q.ph) * sway + .6) * dt; q.p.z += Math.cos(q.ph * .8) * sway * .6 * dt; }
      q.r.x += dt * spin * q.sp; q.r.z += dt * spin * .7;
      // keep every particle inside a box that travels with the camera
      let x = q.p.x - cx, z = q.p.z - cz;
      if (x > box[0] / 2) q.p.x -= box[0]; else if (x < -box[0] / 2) q.p.x += box[0];
      if (z > box[2] / 2) q.p.z -= box[2]; else if (z < -box[2] / 2) q.p.z += box[2];
      if (kind === 'firefly') { if (q.p.y < .4) q.p.y = .4; if (q.p.y > 9) q.p.y = 9; }
      else if (q.p.y < 0) { q.p.y += box[1]; } else if (q.p.y > Math.max(box[1], cy + box[1] * .6)) q.p.y -= box[1];
      const tw = kind === 'firefly' ? (.55 + .45 * Math.sin(q.ph * 4)) : 1;
      M4.compose(q.p, Q.setFromEuler(EU0.set(q.r.x, q.r.y, q.r.z)), sv.setScalar(size * tw)); m.setMatrixAt(k, M4);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return m;
}
const isFastQ = () => quality !== 'high';

/* ---------- moving water: a wavy surface with foam where it meets the shore ---------- */
function waterMaterial({ deep = '#0b6fb0', shallow = '#35e0d0', foam = '#ffffff', amp = .22, flow = 0 } = {}) {
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, deep: { value: new THREE.Color(deep) }, shallow: { value: new THREE.Color(shallow) }, foamC: { value: new THREE.Color(foam) }, amp: { value: amp }, flow: { value: flow }, sunD: { value: new V3(.4, .8, .3).normalize() } }]);
  const m = new THREE.ShaderMaterial({
    uniforms: u, fog: true, transparent: false,
    vertexShader: `uniform float uTime; uniform float amp; attribute float shore; varying float vShore; varying vec3 vW; varying float vH;
      #include <fog_pars_vertex>
      void main(){ vec3 p = position; vec4 w0 = modelMatrix*vec4(p,1.0);
        float h = sin(w0.x*.09 + uTime*1.3)*.5 + sin(w0.z*.11 - uTime*1.1)*.35 + sin((w0.x+w0.z)*.21 + uTime*2.1)*.15;
        p.y += h*amp*(1.0 - shore*.6); vH = h; vShore = shore;
        vec4 w = modelMatrix*vec4(p,1.0); vW = w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uTime; uniform vec3 deep; uniform vec3 shallow; uniform vec3 foamC; uniform float flow; uniform vec3 sunD; varying float vShore; varying vec3 vW; varying float vH;
      #include <fog_pars_fragment>
      void main(){ vec3 c = mix(deep, shallow, smoothstep(.0, .9, vShore));
        float rip = sin(vW.x*.7 + vW.z*.4 + uTime*2.0 + vH*2.0)*sin(vW.z*.6 - vW.x*.3 - uTime*1.6 - flow*uTime*3.0);
        c += vec3(.10,.14,.16)*smoothstep(.55,1.0,rip);
        float band = sin(vShore*34.0 - uTime*2.2 + sin(vW.x*.05)*3.0);
        float f = smoothstep(.78, .98, vShore)*smoothstep(.2,.9,band) + smoothstep(.95,1.0,vShore);
        c = mix(c, foamC, clamp(f,0.0,1.0)*.85);
        vec3 V = normalize(cameraPosition - vW); float sp = pow(max(dot(reflect(-sunD, vec3(0.,1.,0.)), V), 0.0), 60.0);
        c += vec3(1.0,.95,.8)*sp*.6;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  });
  return m;
}
// a flat sheet of water; shoreFn(x,z) gives 0 in open water and 1 at the shore (foam)
function buildWaterSheet(ctx, { size = 2400, seg = 120, y = -.4, shoreFn = () => 0, cx = 0, cz = 0, ...look } = {}) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2).translate(cx, y, cz), p = g.attributes.position, sh = new Float32Array(p.count);
  for (let k = 0; k < p.count; k++) sh[k] = shoreFn(p.getX(k), p.getZ(k));
  g.setAttribute('shore', new THREE.BufferAttribute(sh, 1));
  const mat = waterMaterial(look), m = new THREE.Mesh(g, mat); m.receiveShadow = false; ctx.root.add(m);
  ctx.update(dt => { mat.uniforms.uTime.value += dt; });
  return m;
}
// a scrolling water texture for rivers and waterfalls
function flowTex(a = '#3fb7e8', b = '#8fe3ff', streak = false) {
  return canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = a; g.fillRect(0, 0, w, h);
    for (let k = 0; k < (streak ? 70 : 40); k++) { g.fillStyle = k % 3 ? b : '#ffffff'; g.globalAlpha = rr(.2, .6); const x = rr(0, w), y = rr(0, h); if (streak) g.fillRect(x, y, rr(2, 5), rr(30, 90)); else { g.beginPath(); g.ellipse(x, y, rr(6, 18), rr(2, 4), 0, 0, 7); g.fill(); } }
    g.globalAlpha = 1;
  });
}

/* ---------- the environment: sky, fog, light, clouds ---------- */
const SKY = { stars: { value: 0 }, glare: { value: 1 } };
function applyEnv(e) {
  SKY_TOP.set(e.top); HORIZON.set(e.hor);
  scene.fog.color.set(e.fog[0]); scene.fog.near = e.fog[1]; scene.fog.far = e.fog[2];
  hemi.color.set(e.hemi[0]); hemi.groundColor.set(e.hemi[1]); hemi.intensity = e.hemi[2];
  sun.color.set(e.sun[0]); sun.intensity = e.sun[1];
  SUN_OFF.set(...(e.sunOff || [45, 80, 30])); sunDir.copy(SUN_OFF).normalize();
  SKY.stars.value = e.stars || 0; SKY.glare.value = e.glare === undefined ? 1 : e.glare;
  clouds.visible = e.clouds !== false; if (e.cloudCol) { clouds.material.color.set(e.cloudCol); clouds.material.emissive.set(e.cloudCol); } else { clouds.material.color.set('#ffffff'); clouds.material.emissive.set('#ffffff'); }
  clouds.material.emissiveIntensity = e.cloudGlow === undefined ? .35 : e.cloudGlow;
  renderer.toneMappingExposure = e.exposure || 1;
  ENV_I = e.envI || [.6, .75]; scene.environmentIntensity = quality === 'high' ? ENV_I[0] : ENV_I[1];
  document.body.style.background = e.hor;
}
let ENV_I = [.6, .75];

/* ---------- loading a track: dispose the old one, build the new one ---------- */
function disposeTree(root) {
  const seen = new Set(); let n = 0;
  root.traverse(o => {
    if (o.geometry && !SHARED.has(o.geometry) && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); n++; }
    for (const m of [].concat(o.material || [])) {
      if (SHARED.has(m) || seen.has(m)) continue; seen.add(m);
      for (const k in m) { const v = m[k]; if (v && v.isTexture && !SHARED.has(v) && !seen.has(v)) { seen.add(v); v.dispose(); n++; } }
      if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k].value; if (v && v.isTexture && !SHARED.has(v) && !seen.has(v)) { seen.add(v); v.dispose(); n++; } }
      m.dispose(); n++;
    }
  });
  return n;
}
let lastDisposed = 0;
function buildTrack(def) {
  // 1. release everything the previous track made
  if (trackRoot) { scene.remove(trackRoot); lastDisposed = disposeTree(trackRoot); }
  trackFx.length = 0; trackRoot = new THREE.Group(); trackRoot.name = 'track:' + def.id; scene.add(trackRoot);
  // 2. the road's shape
  setPath(def); seed = def.seed || 1234;
  const ctx = {
    def, root: trackRoot, reserved: [], blocks: [], skips: [],
    o: (x, z) => new V3(x + OFF[0], 0, z + OFF[1]),
    update: f => trackFx.push(f),
    reserve(x, z, r) { this.reserved.push([x, z, r]); },
    free(x, z, clear = W / 2 + 8, r = 0) {
      if (distToTrack(x, z) < clear + r) return false;
      if (SC && distToShortcut(x, z) < SC.w / 2 + 5 + r) return false;
      for (const [a, b, rr2] of this.reserved) if ((a - x) ** 2 + (b - z) ** 2 < (rr2 + r) ** 2) return false;
      for (const f of this.blocks) if (f(x, z, r)) return false;
      return true;
    },
    fenceSkip(i, s) { for (const f of this.skips) if (f(i, s)) return true; return false; },
    scatter(n, { R = 320, clear = W / 2 + 8, r = 0, tries = 8, fn = null, cx = 0, cz = 0, rMin = 0 } = {}) {
      const out = [];
      for (let k = 0; k < n * tries && out.length < n; k++) {
        const a = rnd() * Math.PI * 2, d = rMin + Math.sqrt(rnd()) * (R - rMin), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
        if (!this.free(x, z, clear, r) || (fn && !fn(x, z))) continue;
        out.push([x, z]);
      }
      return out;
    },
    // points beside the road (side -1, 1 or 0 for either), at distance off from the centre line
    roadside(n, { off = [W / 2 + 5, W / 2 + 12], side = 0, r = 0, clear = W / 2 + 3.5 } = {}) {
      const out = [];
      for (let k = 0; k < n * 8 && out.length < n; k++) {
        const i = Math.floor(rnd() * N), s = side || (rnd() < .5 ? 1 : -1), p = P[i].clone().addScaledVector(S[i], s * rr(off[0], off[1]));
        if (!this.free(p.x, p.z, clear, r)) continue;
        out.push([p.x, p.z, i, s]);
      }
      return out;
    }
  };
  // 3. its world
  def.build(ctx);
  applyEnv(def.env);
  setDetail();
  TR = def;
  return ctx;
}
// in Fast mode draw only the first part of a dense scatter; scatter lists come in random order, so the thinning is even
function thin(ms, f = .55) { for (const m of [].concat(ms)) if (m && m.isInstancedMesh) { m.userData.full = m.count; m.userData.thinN = Math.max(1, Math.round(m.count * f)); } return ms; }
function setDetail() { const hi = quality === 'high'; trackRoot.traverse(o => { if (o.userData.detail) o.visible = hi; if (o.userData.thinN != null) o.count = hi ? o.userData.full : o.userData.thinN; }); }
