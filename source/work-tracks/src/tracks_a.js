/* ---------- scenery shared by several worlds ---------- */
function hillRing(ctx, { n = 14, d = [360, 430], r = [45, 90], h = [14, 30], cols = ['#62b34a', '#71c255', '#5aa846', '#7ccb5d'], y = -2 } = {}) {
  const hills = new THREE.InstancedMesh(G.dome(), matLam(), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + rr(-.15, .15), dd = rr(d[0], d[1]), rad = rr(r[0], r[1]);
    m.compose(new V3(Math.cos(a) * dd, y, Math.sin(a) * dd), q, new V3(rad, rr(h[0], h[1]), rad * rr(.8, 1.3)));
    hills.setMatrixAt(i, m); hills.setColorAt(i, c.set(pick(cols)));
  }
  ctx.root.add(hills); return hills;
}
function mountainRing(ctx, { n = 16, R = [90, 170], H = [110, 250], d = [560, 700], low = '#5f9e49', rock = '#9a9585', rock2 = '#7f8a78', top = '#ffffff', snowAt = .74, rockAt = .45, y = -4, mat = null, only = null } = {}) {
  const mtns = [], green = new THREE.Color(low), rk = new THREE.Color(rock), rk2 = new THREE.Color(rock2), snow = new THREE.Color(top);
  for (let i = 0; i < n; i++) {
    const Rr = rr(R[0], R[1]), Hh = rr(H[0], H[1]), sd = rr(0, 10);
    const g = new THREE.ConeGeometry(Rr, Hh, 32, 12, true).translate(0, Hh / 2, 0);
    const p = g.attributes.position, col = [], c = new THREE.Color();
    for (let k = 0; k < p.count; k++) {
      let x = p.getX(k), yy = p.getY(k), z = p.getZ(k);
      const h = yy / Hh, an = Math.atan2(z, x);
      const f = 1 + .16 * Math.sin(an * 3 + sd) + .09 * Math.sin(an * 7 + sd * 2) + .07 * Math.sin(h * 11 + an * 2 + sd);
      x *= f; z *= f; yy += Hh * .04 * Math.sin(an * 5 + sd) * (1 - h);
      p.setXYZ(k, x, yy, z);
      const sn = h + .05 * Math.sin(an * 6 + sd);
      if (sn > snowAt) c.copy(snow); else if (sn > rockAt) c.copy(rk).lerp(rk2, Math.sin(an * 4) * .5 + .5); else c.copy(green).lerp(rk, Math.max(0, sn - .3) * 3);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const a = i / n * Math.PI * 2 + rr(-.12, .12), dd = rr(d[0], d[1]);
    g.rotateY(rnd() * 6.3).translate(Math.cos(a) * dd, y, Math.sin(a) * dd);
    if (!only || only(a)) mtns.push(g); else g.dispose();
  }
  const merged = mergeGeometries(mtns); mtns.forEach(g => g.dispose());
  const m = new THREE.Mesh(merged, mat || lam(0xffffff, { vertexColors: true })); ctx.root.add(m); return m;
}
// a gentle curve of points along a river or stream, with its distance function
function makeStream(ctx, pts, w) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => ctx.o(x, z)), false, 'centripetal');
  const sp = curve.getSpacedPoints(Math.max(40, Math.round(curve.getLength() / 4)));
  const dist = (x, z) => { let bd = 1e18; for (const q of sp) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < bd) bd = d; } return Math.sqrt(bd); };
  return { curve, sp, w, dist };
}
function streamRibbon(st, a, b, y, vLen) { // a strip along a stream between lateral offsets a and b
  const pos = [], uv = [], nor = [], idx = [], n = st.sp.length; let d = 0;
  for (let k = 0; k < n; k++) {
    const p = st.sp[k], q = st.sp[Math.min(n - 1, k + 1)], o = st.sp[Math.max(0, k - 1)], t = q.clone().sub(o).normalize(), s = new V3(-t.z, 0, t.x);
    if (k) d += p.distanceTo(st.sp[k - 1]);
    const pa = p.clone().addScaledVector(s, a), pb = p.clone().addScaledVector(s, b);
    pos.push(pa.x, y, pa.z, pb.x, y, pb.z); uv.push(0, d / vLen, 1, d / vLen); nor.push(0, 1, 0, 0, 1, 0);
    if (k < n - 1) { const o2 = k * 2; idx.push(o2, o2 + 1, o2 + 2, o2 + 1, o2 + 3, o2 + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
// which runs of track points pass over a stream (for bridges)
function crossings(test, pad = 3) {
  const on = [...Array(N)].map((_, i) => test(P[i].x, P[i].z)), runs = [];
  for (let i = 0; i < N; i++) if (on[i] && !on[(i + N - 1) % N]) { let j = i; while (on[(j + 1) % N] && j - i < N) j++; runs.push([i - pad, j + pad]); }
  return runs;
}
const inRun = (runs, i) => runs.some(([a, b]) => { const k = ((i - a) % N + N) % N; return k <= b - a; });
// a wooden plank deck over a run of track (drawn just above the road)
function plankDeck(ctx, a, b, { col = '#b07a4a', col2 = '#8a5a35', wide = 1.6, y = .075 } = {}) {
  const tex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? col2 : col; g.globalAlpha = .55; g.fillRect(0, k * 16, w, 15); g.globalAlpha = .9; g.fillStyle = 'rgba(40,24,12,.55)'; g.fillRect(0, k * 16 + 15, w, 1.5); } g.globalAlpha = 1; speckle(g, w, h, 300, ['#6e4527', '#c99363'], 2); }, { repeat: [1, 1] });
  const m = new THREE.Mesh(ribbon(-W / 2 - wide, W / 2 + wide, y, 4, a, b), lam(0xffffff, { map: tex, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }));
  m.receiveShadow = true; ctx.root.add(m); return m;
}
// posts and rails along both edges of a run of track
function sideRails(ctx, a, b, { off = W / 2 + 2.1, every = 2.4, postH = 1.25, col = '#d8402e', rail = '#d8402e', knob = null, postR = .16, railR = .09, rails = [1.1, .55], postGeo = null, deepTo = 0 } = {}) {
  const bt = batch(), step = Math.max(1, Math.round(every / SEG));
  for (const s of [-1, 1]) {
    let prev = null;
    for (let k = a; k <= b; k += step) {
      const i = (k + N) % N, p = P[i].clone().addScaledVector(S[i], s * off);
      bt.add(postGeo || G.cylLo(), p.x, (postH - deepTo) / 2 + deepTo * 0, p.z, 0, [postR, postH + deepTo, postR], col);
      if (deepTo) bt.add(G.cylLo(), p.x, -deepTo / 2, p.z, 0, [postR * 1.3, deepTo, postR * 1.3], col);
      if (knob && (k === a || k + step > b)) bt.add(knob, p.x, postH + .15, p.z, 0, .28, '#e9c46a');
      if (prev) for (const h of rails) { const mid = prev.clone().add(p).multiplyScalar(.5), d = p.clone().sub(prev), len = d.length(); Q.setFromUnitVectors(UP, d.normalize()); M4.compose(mid.setY(h), Q, new V3(railR, len, railR)); bt.addM(G.cylLo(), M4, rail); }
      prev = p;
    }
  }
  const m = new THREE.Mesh(bt.geometry(), matLamV()); m.castShadow = true; ctx.root.add(m); return m;
}
// a scrolling texture (rivers, waterfalls, tunnel lights)
function scroll(ctx, tex, sx, sy) { ctx.update(dt => { tex.offset.x = (tex.offset.x + dt * sx) % 1; tex.offset.y = (tex.offset.y + dt * sy) % 1; }); }

/* ---------- Pino Circuit: the approved beginner track, rebuilt exactly as before ---------- */
TRACKS.push({
  id: 'circuit', name: 'Pino Circuit', diff: 'Easy', tag: 'The sunny home circuit with houses, flowers and hills',
  W: 14, pts: [[0, 0], [60, -5], [110, 10], [140, 50], [130, 95], [90, 115], [55, 100], [35, 70], [0, 75], [-40, 105], [-90, 100], [-120, 60], [-115, 15], [-80, -20], [-40, -25]], off: [-10, -45],
  card: ['#5fb8ff', '#8fd16a'], ink: '#50545f',
  env: { top: '#3f9bff', hor: '#cdeBff', fog: ['#cdeBff', 200, 1100], hemi: ['#d8ecff', '#6f9a4c', 1.35], sun: ['#fff0d6', 2.7], sunOff: [45, 80, 30], exposure: 1, envI: [.6, .75] },
  build(ctx) {
    seed = MEADOW_SEED; // the same random numbers as the approved version, so every tree stands where it did
    const root = ctx.root;
    const distOld = (x, z) => { const i = nearestIdx(x, z); return Math.hypot(P[i].x - x, P[i].z - z); };
    buildGround(ctx, { tex: grassTex, a: '#ffffff', b: '#cfe8a8' });
    hillRing(ctx);
    mountainRing(ctx);
    buildRoad(ctx, { road: roadTex, curb: curbTex });
    buildPads(ctx);
    buildArch(ctx);
    buildFence(ctx);
    {
      const arm = new THREE.QuadraticBezierCurve3(new V3(0, 7.2, 0), new V3(0, 8.4, .3), new V3(0, 8.05, 2.0));
      const metal = sg('g:lampMetal', () => mergeGeometries([
        new THREE.CylinderGeometry(.42, .55, .45, 14).translate(0, .22, 0), new THREE.CylinderGeometry(.13, .19, 7, 10).translate(0, 3.9, 0),
        new THREE.TubeGeometry(arm, 16, .09, 6), new THREE.SphereGeometry(.17, 10, 6).translate(0, 7.45, 0),
        new THREE.LatheGeometry([new V3(.03, .32, 0), new V3(.16, .3, 0), new V3(.3, .16, 0), new V3(.45, -.02, 0), new V3(.42, -.06, 0)], 16).translate(0, 7.85, 2.05)
      ].map(g => g.index ? g.toNonIndexed() : g)));
      const bulb = sg('g:lampBulb', () => new THREE.SphereGeometry(.26, 12, 8).scale(1, .55, 1).translate(0, 7.83, 2.05));
      buildLamps(ctx, [{ geo: metal, mat: lam('#2c4a7a', { side: THREE.DoubleSide }) }, { geo: bulb, mat: new THREE.MeshBasicMaterial({ color: 0xfff3c4 }), noShadow: true }]);
    }
    const houseSpots = [];
    {
      const count = 12;
      for (let j = 0; j < count; j++) {
        for (let tries = 0; tries < 30; tries++) {
          const i = (Math.floor(j * N / count + rr(0, N / count * .6))) % N, s = rnd() < .5 ? 1 : -1;
          const p = P[i].clone().addScaledVector(S[i], s * (W / 2 + rr(17, 30)));
          if (distOld(p.x, p.z) < W / 2 + 13 || houseSpots.some(h => h.p.distanceTo(p) < 16)) continue;
          const toward = P[i].clone().sub(p); houseSpots.push({ p, rot: Math.atan2(toward.x, toward.z) }); break;
        }
      }
      const roofShape = new THREE.Shape(); roofShape.moveTo(-3.7, 0); roofShape.lineTo(3.7, 0); roofShape.lineTo(0, 2.7); roofShape.closePath();
      const parts = [
        { geo: sg('g:hWall', () => new RoundedBoxGeometry(6, 4.2, 5, 3, .4).translate(0, 2.1, 0)), mat: lam(0xffffff) },
        { geo: sg('g:hRoof', () => crease(new THREE.ExtrudeGeometry(roofShape, { depth: 5.6, bevelEnabled: true, bevelThickness: .18, bevelSize: .16, bevelSegments: 3 }).translate(0, 4.05, -2.8))), mat: lam(0xffffff) },
        { geo: sg('g:hDoor', () => new RoundedBoxGeometry(1.3, 2.3, .3, 2, .12).translate(0, 1.15, 2.5)), mat: lam('#8a5a3b') },
        { geo: sg('g:hWin', () => mergeGeometries([new RoundedBoxGeometry(1.25, 1.25, .25, 2, .1).translate(-1.75, 2.45, 2.5), new RoundedBoxGeometry(1.25, 1.25, .25, 2, .1).translate(1.75, 2.45, 2.5), new RoundedBoxGeometry(1.1, 1.1, .25, 2, .1).translate(0, 5.0, 2.62)])), mat: lam('#bfe6ff', { emissive: '#6fb8ff', emissiveIntensity: .25 }) },
        { geo: sg('g:hChim', () => new RoundedBoxGeometry(.85, 2.2, .85, 2, .15).translate(1.7, 5.4, -1.1)), mat: lam('#c96f4a') }
      ];
      const H = instParts(parts, null, houseSpots.length, true, root);
      const walls = ['#fff3d6', '#ffe0e9', '#dff3ff', '#e9ffd9', '#fff9b8', '#f1e6ff'], roofs = ['#ff5a36', '#2f7bff', '#ff9f1c', '#1fb37a', '#b5179e', '#e63946'];
      houseSpots.forEach((h, k) => { Q.setFromAxisAngle(UP, h.rot); M4.compose(h.p, Q, new V3(1, 1, 1)); H.set(k, M4, [new THREE.Color(pick(walls)), new THREE.Color(pick(roofs))]); });
    }
    {
      const trees = [], pines = [], bushes = [];
      for (let n = 0; n < 900 && trees.length + pines.length < 230; n++) {
        const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 320, x = Math.cos(a) * d, z = Math.sin(a) * d;
        if (distOld(x, z) < W / 2 + 8 || houseSpots.some(h => Math.hypot(h.p.x - x, h.p.z - z) < 9)) continue;
        (rnd() < .64 ? trees : pines).push([x, z, rr(.75, 1.45), rnd() * 6.3]);
      }
      houseSpots.forEach(h => { for (let k = 0; k < 4; k++) { const a = rnd() * 6.3, x = h.p.x + Math.cos(a) * rr(5, 7), z = h.p.z + Math.sin(a) * rr(5, 7); if (distOld(x, z) > W / 2 + 6) bushes.push([x, z, rr(.35, .55), a]); } });
      for (let n = 0; n < 200 && bushes.length < 110; n++) { const x = rr(-300, 300), z = rr(-300, 300); if (distOld(x, z) > W / 2 + 6.5) bushes.push([x, z, rr(.3, .6), rnd() * 6]); }
      const greens = ['#4caf50', '#5cc35a', '#3f9e48', '#79c95b', '#2f9e55', '#62b84a'], extras = ['#ffa83a', '#ff9ccf', '#ffd23f'];
      const R = instParts([{ geo: G.trunk(), mat: lam('#8a5a3b') }, { geo: G.canopy(), mat: lam(0xffffff) }], null, trees.length, true, root);
      trees.forEach(([x, z, s, r], k) => { Q.setFromAxisAngle(UP, r); M4.compose(new V3(x, 0, z), Q, new V3(s, s * rr(.9, 1.15), s)); R.set(k, M4, [null, C.set(rnd() < .1 ? pick(extras) : pick(greens))]); });
      const Pn = instParts([{ geo: G.pineTrunk(), mat: lam('#7a4f33') }, { geo: G.pine(), mat: lam(0xffffff) }], null, pines.length, true, root);
      pines.forEach(([x, z, s, r], k) => { Q.setFromAxisAngle(UP, r); M4.compose(new V3(x, 0, z), Q, new V3(s, s * rr(1, 1.3), s)); Pn.set(k, M4, [null, C.set(pick(['#2f8f4e', '#3a9c58', '#27824a', '#46a862']))]); });
      const B = instParts([{ geo: G.bush(), mat: lam(0xffffff) }], null, bushes.length, true, root);
      bushes.forEach(([x, z, s, r], k) => { Q.setFromAxisAngle(UP, r); M4.compose(new V3(x, 0, z), Q, new V3(s, s * .8, s)); B.set(k, M4, [C.set(pick(greens))]); });
    }
    {
      const list = [];
      for (let n = 0; n < 900 && list.length < 220; n++) {
        let x, z;
        if (rnd() < .45) { const i = Math.floor(rnd() * N), s = rnd() < .5 ? 1 : -1, p = P[i].clone().addScaledVector(S[i], s * rr(W / 2 + 4, W / 2 + 7)); x = p.x; z = p.z; }
        else { x = rr(-280, 280); z = rr(-280, 280); }
        if (distOld(x, z) > W / 2 + 3.8) list.push([x, z]);
      }
      const m = new THREE.InstancedMesh(G.flower(), lam(0xffffff), list.length);
      list.forEach(([x, z], k) => { const s = rr(.8, 1.5); M4.compose(new V3(x, 0, z), Q.identity(), new V3(s, s, s)); m.setMatrixAt(k, M4); m.setColorAt(k, C.set(pick(['#ff5fa2', '#ffd23f', '#ffffff', '#9b6bff', '#ff7a45']))); });
      m.userData.detail = true; root.add(m);
    }
  }
});

/* ---------- Sakura Town ---------- */
// a Japanese-style roof: a gentle curve with the eaves turned up at both ends
function curvedRoof(w, h, depth, lip = .35) {
  const s = new THREE.Shape(), hw = w / 2;
  s.moveTo(-hw - .2, lip); s.quadraticCurveTo(-hw * .55, -.05, 0, h); s.quadraticCurveTo(hw * .55, -.05, hw + .2, lip);
  s.lineTo(hw + .05, lip + .32); s.quadraticCurveTo(hw * .5, .3, 0, h + .35); s.quadraticCurveTo(-hw * .5, .3, -hw - .05, lip + .32); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -depth / 2);
}
TRACKS.push({
  id: 'sakura', name: 'Sakura Town', diff: 'Easy', tag: 'Cherry blossoms, temples, lanterns and red bridges',
  W: 16, seed: 3101, pts: [[0, 0], [80, 0], [150, -10], [205, 15], [220, 65], [190, 105], [130, 110], [85, 90], [40, 100], [0, 130], [-50, 140], [-100, 120], [-125, 75], [-110, 30], [-60, 5]],
  card: ['#ffb7d5', '#ffe9f2'], ink: '#77737a',
  env: { top: '#6fb2ff', hor: '#ffe6f0', fog: ['#ffe6f0', 180, 980], hemi: ['#fff0f6', '#86a06a', 1.35], sun: ['#fff1e4', 2.55], sunOff: [-40, 75, 35], exposure: 1.02, envI: [.6, .75], cloudCol: '#fff4f8' },
  build(ctx) {
    const root = ctx.root;
    // the river that runs through town, crossed twice on red bridges
    const river = makeStream(ctx, [[70, -380], [52, -200], [64, -60], [52, 30], [64, 130], [46, 250], [60, 420]], 12);
    ctx.blocks.push((x, z, r) => river.dist(x, z) < river.w / 2 + 3 + r);
    const bridges = crossings((x, z) => river.dist(x, z) < river.w / 2 + 1.2, 4);
    ctx.skips.push((i) => inRun(bridges, i));
    const grass = groundTex('#8fcf6a', ['#7cc25a', '#a3db7c', '#ffc6dd', '#ffb0cf', '#86c964'], 3, 2600, 290);
    buildGround(ctx, { tex: grass, a: '#ffffff', b: '#f3e2ea' });
    hillRing(ctx, { cols: ['#7cbf5e', '#8fcf6a', '#f2b8cf', '#6fb357'] });
    mountainRing(ctx, { low: '#7a9a6a', rock: '#8f8aa6', rock2: '#7a7894', top: '#ffffff', snowAt: .7 });
    { // one tall snowy peak in the distance
      const g = new THREE.ConeGeometry(260, 340, 40, 8, true).translate(0, 170, 0), p = g.attributes.position, col = [], c = new THREE.Color();
      for (let k = 0; k < p.count; k++) { const h = p.getY(k) / 340, an = Math.atan2(p.getZ(k), p.getX(k)), sn = h + .04 * Math.sin(an * 9); c.set(sn > .72 ? '#ffffff' : sn > .45 ? '#8c8aa8' : '#6f8a68'); if (sn > .66 && sn <= .72) c.set('#dfe3f3'); col.push(c.r, c.g, c.b); p.setY(k, p.getY(k) * (h > .9 ? .97 : 1)); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); g.translate(-520, -6, -620);
      root.add(new THREE.Mesh(g, lam(0xffffff, { vertexColors: true })));
    }
    buildRoad(ctx, { road: roadTexOf('stone'), curb: curbTexOf('#e0442e', '#fff6ee') });
    // river water, stone banks and the bridges
    const wt = flowTex('#3e9fd8', '#9ee2ff'); wt.repeat.set(1, 1);
    const water = new THREE.Mesh(streamRibbon(river, -river.w / 2, river.w / 2, .02, 12), lam(0xffffff, { map: wt, emissive: '#1b4f7a', emissiveIntensity: .25, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    scroll(ctx, wt, 0, -.12);
    const bankT = groundTex('#a8a29a', ['#8f8a82', '#bdb7ae', '#77736d'], 4, 900, 1);
    const banks = new THREE.Mesh(mergeGeometries([streamRibbon(river, -river.w / 2 - 1.6, -river.w / 2, .025, 3), streamRibbon(river, river.w / 2, river.w / 2 + 1.6, .025, 3)]), lam(0xffffff, { map: bankT, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    water.receiveShadow = banks.receiveShadow = true; root.add(water, banks);
    for (const [a, b] of bridges) {
      plankDeck(ctx, a, b, { col: '#9a6a45', col2: '#7d5236', wide: 1.8 });
      sideRails(ctx, a, b, { off: W / 2 + 2.2, col: '#d8402e', rail: '#d8402e', knob: G.sphereLo(), rails: [1.15, .6] });
    }
    buildPads(ctx, i => inRun(bridges, i));
    buildToriiArch(ctx);
    buildFence(ctx, { post: 'bamboo', postCol: '#c9b26a', railCol: '#8d7a45', rails: [.45, 1.0], railR: .05 });
    // stone lanterns along the road
    const stone = sg('g:toro', () => mergeGeometries([
      new THREE.CylinderGeometry(.55, .65, .3, 8).translate(0, .15, 0), new THREE.CylinderGeometry(.2, .26, 1.3, 8).translate(0, .95, 0),
      new THREE.CylinderGeometry(.55, .45, .25, 6).translate(0, 1.7, 0), new THREE.BoxGeometry(.62, .6, .62).translate(0, 2.12, 0).toNonIndexed(),
      new THREE.ConeGeometry(.85, .55, 6).translate(0, 2.7, 0), new THREE.SphereGeometry(.15, 8, 6).translate(0, 3.05, 0)
    ].map(g => g.index ? g.toNonIndexed() : g)));
    const glow = sg('g:toroGlow', () => new THREE.BoxGeometry(.66, .38, .4).translate(0, 2.12, 0));
    buildLamps(ctx, [{ geo: stone, mat: lam('#bdb6aa') }, { geo: glow, mat: new THREE.MeshBasicMaterial({ color: '#ffcf7a' }), noShadow: true }], { every: 34, off: W / 2 + 4.6 });
    // the temple grounds in the middle of town: a five-storey pagoda and a hall
    const temple = ctx.o(-45, 72); ctx.reserve(temple.x, temple.z, 34);
    {
      const b = batch(), x = temple.x + 10, z = temple.z - 6;
      b.add(G.box(), x, .6, z, 0, [11, 1.2, 11], '#b9b0a2');
      for (let k = 0; k < 5; k++) {
        const s = 7 - k * 1.05, y = 1.2 + k * 3.6;
        b.add(G.box(), x, y + 1.15, z, 0, [s, 2.3, s], '#f4eadb');
        for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.add(G.box(), x + dx * s / 2, y + 1.15, z + dz * s / 2, 0, [.45, 2.3, .45], '#c8402f');
        b.add(G.cone4(), x, y + 2.75, z, Math.PI / 4, [s * 1.05, 1.0, s * 1.05], '#3f4a5e');
        b.add(G.box(), x, y + 2.3, z, 0, [s + 1.6, .25, s + 1.6], '#2f3646');
      }
      b.add(G.cyl(), x, 21.5, z, 0, [.12, 5, .12], '#d9a63a');
      for (let k = 0; k < 6; k++) b.add(G.torus(), x, 19.5 + k * .55, z, 0, [.55 - k * .04, .55 - k * .04, .55], '#e3b341', Math.PI / 2);
      // the hall
      const hx = temple.x - 9, hz = temple.z + 8;
      b.add(G.box(), hx, .5, hz, .3, [16, 1, 11], '#b9b0a2');
      b.add(G.box(), hx, 3, hz, .3, [13, 4.2, 8.5], '#f4eadb');
      for (const dx of [-6, -2, 2, 6]) b.add(G.box(), hx + Math.cos(.3) * dx, 3, hz - Math.sin(.3) * dx, .3, [.6, 4.2, 9], '#c8402f');
      b.add(curvedRoof(17, 4.2, 12), hx, 5, hz, .3 + Math.PI / 2, 1, '#3f4a5e');
      b.add(G.box(), hx, 9.2, hz, .3, [.6, .6, 18], '#2f3646');
      const m = new THREE.Mesh(b.geometry(), matLamV()); m.castShadow = m.receiveShadow = true; root.add(m);
      // a gate and a path of stone lanterns leading to it
      const g2 = batch(), gx = temple.x + 18, gz = temple.z + 22;
      for (const s of [-1, 1]) g2.add(G.cyl(), gx + s * 3.2, 3.2, gz, 0, [.35, 6.4, .35], '#e0442e');
      g2.add(G.box(), gx, 5.2, gz, 0, [8, .45, .45], '#e0442e'); g2.add(G.box(), gx, 6.3, gz, 0, [9.6, .5, .7], '#262230');
      const gm = new THREE.Mesh(g2.geometry(), matLamV()); gm.castShadow = true; root.add(gm);
    }
    // town houses: white walls, dark wood and curved tile roofs
    const houses = [];
    for (let j = 0; j < 22; j++) {
      for (let tries = 0; tries < 30; tries++) {
        const i = Math.floor(j * N / 22 + rr(0, N / 22 * .7)) % N, s = rnd() < .5 ? 1 : -1, p = P[i].clone().addScaledVector(S[i], s * (W / 2 + rr(14, 26)));
        if (!ctx.free(p.x, p.z, W / 2 + 12, 4) || houses.some(h => h.p.distanceTo(p) < 15)) continue;
        const to = P[i].clone().sub(p); houses.push({ p, rot: Math.atan2(to.x, to.z) }); ctx.reserve(p.x, p.z, 8); break;
      }
    }
    {
      const wood = sg('g:jhWood', () => mergeGeometries([
        new THREE.BoxGeometry(7.4, .35, 5.8).translate(0, .17, 0), new THREE.BoxGeometry(7.3, .3, 5.6).translate(0, 3.45, 0),
        ...[[-3.5, 2.6], [3.5, 2.6], [-3.5, -2.6], [3.5, -2.6], [-1.2, 2.65], [1.2, 2.65]].map(([x, z]) => new THREE.BoxGeometry(.3, 3.4, .3).translate(x, 1.8, z)),
        new THREE.BoxGeometry(7.6, .18, 1.6).translate(0, .55, 3.4)
      ].map(g => g.toNonIndexed())));
      const parts = [
        { geo: sg('g:jhWall', () => new THREE.BoxGeometry(7, 3.4, 5.2).translate(0, 1.85, 0)), mat: lam(0xffffff) },
        { geo: sg('g:jhRoof', () => crease(curvedRoof(9.4, 2.7, 6.6).rotateY(Math.PI / 2).rotateY(Math.PI / 2).translate(0, 3.5, 0))), mat: lam(0xffffff) },
        { geo: wood, mat: lam('#5a3b2a') },
        { geo: sg('g:jhShoji', () => mergeGeometries([new THREE.BoxGeometry(1.9, 1.7, .12).translate(-2.3, 1.95, 2.62), new THREE.BoxGeometry(1.9, 1.7, .12).translate(2.3, 1.95, 2.62), new THREE.BoxGeometry(1.4, 1.2, .12).translate(0, 2.4, -2.62)])), mat: lam('#fff4d8', { emissive: '#ffd59a', emissiveIntensity: .35 }) },
        { geo: sg('g:jhNoren', () => new THREE.BoxGeometry(1.8, 1.2, .1).translate(0, 2.4, 2.75)), mat: lam(0xffffff) }
      ];
      const H = instParts(parts, null, houses.length, true, root);
      houses.forEach((h, k) => { Q.setFromAxisAngle(UP, h.rot); M4.compose(h.p, Q, new V3(1, rr(.95, 1.15), 1)); H.set(k, M4, [new THREE.Color(pick(['#fbf4e6', '#f6efe4', '#fff8ee', '#efe6d6'])), new THREE.Color(pick(['#3f4a5e', '#4a4f63', '#5b4a3f', '#34404f'])), null, null, new THREE.Color(pick(['#2f4f8f', '#c73b3b', '#3a7a5a', '#6b3fa0']))]); });
    }
    // cherry trees everywhere, with pink petals on the ground under them
    const trees = [];
    for (const [x, z, i, s] of ctx.roadside(70, { off: [W / 2 + 6, W / 2 + 11], r: 2.5 })) trees.push([x, z, rr(.85, 1.2)]);
    for (const [x, z] of ctx.scatter(190, { R: 330, r: 3, clear: W / 2 + 9 })) if (!trees.some(t => (t[0] - x) ** 2 + (t[1] - z) ** 2 < 30)) trees.push([x, z, rr(.8, 1.45)]);
    for (let k = 0; k < 10; k++) { const a = rnd() * 6.3, d = rr(18, 30); trees.push([temple.x + Math.cos(a) * d, temple.z + Math.sin(a) * d, rr(1, 1.3)]); }
    const pinks = ['#ffb7d5', '#ff9ec8', '#ffd1e6', '#ffc2dc', '#ffa9cf', '#ffe1ee'];
    const R = instParts([{ geo: G.trunk(), mat: lam('#5a3a30') }, { geo: G.canopy(), mat: lam(0xffffff) }], null, trees.length, true, root);
    trees.forEach(([x, z, s], k) => { Q.setFromAxisAngle(UP, rnd() * 6.3); M4.compose(new V3(x, 0, z), Q, new V3(s * 1.1, s * rr(.85, 1.05), s * 1.1)); R.set(k, M4, [null, C.set(rnd() < .1 ? '#fff4f8' : pick(pinks))]); });
    thin(R.meshes, .6);
    const disc = sg('g:disc', () => new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2));
    inst(root, disc, lam(0xffffff, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), trees.filter(t => distToTrack(t[0], t[1]) > W / 2 + 4).map(([x, z, s]) => ({ x, y: .015, z, s: s * rr(2.6, 3.6), ry: rnd() * 6, c: pick(['#ffd3e4', '#ffc4db', '#ffe0ec']) })), { cast: false });
    // green bushes and a few pine trees for contrast
    inst(root, G.bush(), matLam(), ctx.scatter(90, { R: 300, r: 1 }).map(([x, z]) => ({ x, z, s: rr(.3, .55), sy: rr(.25, .4), ry: rnd() * 6, c: pick(['#5aa846', '#4f9d42', '#6cb552']) })));
    // picket of bamboo along the river banks and stepping stones
    inst(root, G.rock(), lam('#a8a29a'), river.sp.filter((_, k) => k % 3 === 0).flatMap(q => [-1, 1].map(s => ({ x: q.x + s * (river.w / 2 + rr(1.5, 3)), z: q.z + rr(-2, 2), y: .1, s: rr(.5, 1.1), sy: rr(.4, .7), ry: rnd() * 6 }))).filter(o => distToTrack(o.x, o.z) > W / 2 + 4));
    buildWeather(ctx, 'petal', { count: 460, col: ['#ffc2dc', '#ffb0d0', '#ffe0ee', '#ff9ec8'], size: 2.2, fall: 1.4, sway: 1.6, spin: 2.2 });
  }
});

/* ---------- Tropical Island ---------- */
function palmParts() {
  return sg('g:palm', () => {
    const curve = new THREE.CatmullRomCurve3([new V3(0, 0, 0), new V3(.25, 2.6, 0), new V3(.95, 5.4, 0), new V3(2.1, 7.9, 0)]);
    const TS = 18, RS = 8, trunk = new THREE.TubeGeometry(curve, TS, .34, RS, false), p = trunk.attributes.position, col = [], c = new THREE.Color();
    for (let i = 0; i <= TS; i++) { const cp = curve.getPointAt(i / TS), f = 1 - .42 * i / TS; for (let j = 0; j <= RS; j++) { const k = i * (RS + 1) + j; p.setXYZ(k, cp.x + (p.getX(k) - cp.x) * f, cp.y + (p.getY(k) - cp.y) * f, cp.z + (p.getZ(k) - cp.z) * f); c.set(i % 2 ? '#9c7048' : '#b8895c'); col.push(c.r, c.g, c.b); } }
    trunk.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); trunk.computeVertexNormals(); trunk.deleteAttribute('uv');
    const nuts = [0, 2.1, 4.2].map(a => { const g = new THREE.SphereGeometry(.28, 8, 6).translate(2.1 + Math.cos(a) * .35, 7.6, Math.sin(a) * .35).toNonIndexed(); const cc = new Float32Array(g.attributes.position.count * 3); for (let k = 0; k < cc.length; k += 3) { cc[k] = .36; cc[k + 1] = .22; cc[k + 2] = .1; } g.setAttribute('color', new THREE.BufferAttribute(cc, 3)); g.deleteAttribute('uv'); return g; });
    const tr = mergeGeometries([trunk.toNonIndexed(), ...nuts]);
    // fronds: drooping leaves with a raised middle rib
    const leaves = [];
    for (let f = 0; f < 8; f++) {
      const a = f / 8 * Math.PI * 2 + (f % 2) * .2, L = 4.6 + (f % 3) * .5, pos = [], idx = [], S2 = 10;
      for (let k = 0; k <= S2; k++) {
        const u = k / S2, r = u * L, y = 7.9 + Math.sin(u * Math.PI * .8) * 1.1 - u * u * 2.6, w = Math.sin(Math.min(1, u * 1.25) * Math.PI) * .95 + .05;
        const cx = 2.1 + Math.cos(a) * r, cz = Math.sin(a) * r, sx = -Math.sin(a) * w, sz = Math.cos(a) * w;
        pos.push(cx + sx, y - .25 * w, cz + sz, cx, y + .12, cz, cx - sx, y - .25 * w, cz - sz);
        if (k < S2) { const o = k * 3; idx.push(o, o + 3, o + 1, o + 1, o + 3, o + 4, o + 1, o + 4, o + 2, o + 2, o + 4, o + 5); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); leaves.push(g.toNonIndexed());
    }
    return { trunk: tr, fronds: mergeGeometries(leaves) };
  });
}
function palms(ctx, list) { // list of [x, z, scale]
  const pp = palmParts();
  const L = instParts([{ geo: pp.trunk, mat: matLamV() }, { geo: pp.fronds, mat: matLamVD() }], null, list.length, true, ctx.root);
  const fr = pp.fronds;
  if (!fr.attributes.color) { const cc = new Float32Array(fr.attributes.position.count * 3).fill(1); fr.setAttribute('color', new THREE.BufferAttribute(cc, 3)); }
  list.forEach(([x, z, s], k) => { Q.setFromAxisAngle(UP, rnd() * 6.3); M4.compose(new V3(x, 0, z), Q, new V3(s, s * rr(.9, 1.15), s)); L.set(k, M4, [null, C.set(pick(['#2fae4e', '#3cbf58', '#27a046', '#4cc463', '#2b9a49']))]); });
  return L;
}
TRACKS.push({
  id: 'tropical', name: 'Tropical Island', diff: 'Easy', tag: 'Beaches, palm trees, a lighthouse and a wooden bridge',
  W: 15, seed: 4207, pts: [[0, 0], [72, 0], [135, -7], [180, -36], [194, -85], [225, -117], [261, -103], [261, -63], [230, -31], [221, 18], [185, 63], [126, 77], [72, 63], [27, 81], [-27, 82], [-75, 70], [-100, 38], [-90, 8], [-50, -2]],
  card: ['#2fc6ff', '#ffe6a6'], ink: '#6b6a6c',
  env: { top: '#1f9dff', hor: '#c9f4ff', fog: ['#c9f4ff', 220, 1300], hemi: ['#e6fbff', '#c9b27a', 1.4], sun: ['#fff4dc', 2.9], sunOff: [50, 85, -25], exposure: 1.03, envI: [.65, .8] },
  build(ctx) {
    const root = ctx.root;
    // the island: land follows the road and fills the middle; a lagoon inlet cuts across the west side
    let cx = 0, cz = 0; for (const p of P) { cx += p.x; cz += p.z; } cx /= N; cz /= N;
    const inside = (x, z) => { let c = false; for (let i = 0, j = N - 1; i < N; j = i++) { const a = P[i], b = P[j]; if (((a.z > z) !== (b.z > z)) && (x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x)) c = !c; } return c; };
    const inletA = ctx.o(-150, 30), inletB = ctx.o(-40, 40), lagoon = ctx.o(-30, 42);
    const segD = (x, z, a, b) => { const abx = b.x - a.x, abz = b.z - a.z, t = THREE.MathUtils.clamp(((x - a.x) * abx + (z - a.z) * abz) / (abx * abx + abz * abz), 0, 1); return Math.hypot(x - a.x - abx * t, z - a.z - abz * t); };
    const inlet = (x, z) => Math.max(1 - THREE.MathUtils.smoothstep(segD(x, z, inletA, inletB), 6, 13), 1 - THREE.MathUtils.smoothstep(Math.hypot(x - lagoon.x, z - lagoon.z), 10, 22));
    const SZ = 760, RES = 152, land = new Float32Array((RES + 1) * (RES + 1));
    for (let b = 0; b <= RES; b++) for (let a = 0; a <= RES; a++) {
      const x = cx - SZ / 2 + a * SZ / RES, z = cz - SZ / 2 + b * SZ / RES, d = nearestFast(x, z, 120)[1];
      let l = inside(x, z) ? 1 : 1 - THREE.MathUtils.smoothstep(d, 24 + 10 * Math.sin(x * .03 + z * .02), 52);
      l = Math.min(l, 1 - inlet(x, z) * (d < W / 2 + 3 ? 0 : 1)); if (d < W / 2 + 2) l = Math.max(l, inlet(x, z) > .5 ? 0 : 1);
      land[b * (RES + 1) + a] = l;
    }
    const landAt = (x, z) => { const fa = (x - cx + SZ / 2) / SZ * RES, fb = (z - cz + SZ / 2) / SZ * RES; if (fa < 0 || fb < 0 || fa > RES || fb > RES) return 0; const a = Math.min(RES - 1, fa | 0), b = Math.min(RES - 1, fb | 0), u = fa - a, v = fb - b, L = (i, j) => land[j * (RES + 1) + i]; return (L(a, b) * (1 - u) + L(a + 1, b) * u) * (1 - v) + (L(a, b + 1) * (1 - u) + L(a + 1, b + 1) * u) * v; };
    const bridges = crossings((x, z) => inlet(x, z) > .45, 3);
    ctx.skips.push(i => inRun(bridges, i));
    const sand = groundTex('#f3dca0', ['#e8cf8c', '#fbe9b9', '#dcc07c', '#fff3cf'], 3, 2600, 1);
    sand.repeat.set(95, 95);
    const ground = new THREE.PlaneGeometry(SZ, SZ, RES, RES).rotateX(-Math.PI / 2).translate(cx, 0, cz), gp = ground.attributes.position, gc = [], c = new THREE.Color();
    for (let k = 0; k < gp.count; k++) {
      const x = gp.getX(k), z = gp.getZ(k), l = land[k], d = nearestFast(x, z, 120)[1];
      const inl = inside(x, z) && inlet(x, z) < .3;
      gp.setY(k, l >= .999 ? (inl && d > 18 ? Math.min(2.2, (d - 18) * .06) * (1 + .3 * Math.sin(x * .05) * Math.cos(z * .06)) : 0) : -4.2 * (1 - l) - .02 + 0 * l);
      if (l < .999 && d < W / 2 + 2) gp.setY(k, -3.6);
      c.set('#ffffff'); if (inl && d > 13) c.lerp(new THREE.Color('#8ed46a'), THREE.MathUtils.smoothstep(d, 13, 24) * .85);
      if (l < .98) c.lerp(new THREE.Color('#e9c98a'), .4);
      gc.push(c.r, c.g, c.b);
    }
    ground.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); ground.computeVertexNormals();
    const gm = new THREE.Mesh(ground, lam(0xffffff, { map: sand, vertexColors: true })); gm.receiveShadow = true; root.add(gm);
    // the sea, with foam where it meets the sand
    const mask = new Uint8Array(256 * 256);
    for (let b = 0; b < 256; b++) for (let a = 0; a < 256; a++) { const x = cx - SZ / 2 + (a + .5) * SZ / 256, z = cz - SZ / 2 + (b + .5) * SZ / 256; mask[b * 256 + a] = (a < 2 || b < 2 || a > 253 || b > 253) ? 0 : Math.round(landAt(x, z) * 255); }
    const mt = new THREE.DataTexture(mask, 256, 256, THREE.RedFormat); mt.magFilter = mt.minFilter = THREE.LinearFilter; mt.needsUpdate = true;
    const wm = waterMaterial({ deep: '#0a7fc4', shallow: '#3fe6d6', amp: .3 });
    wm.uniforms.mask = { value: mt }; wm.uniforms.mOrg = { value: new THREE.Vector2(cx - SZ / 2, cz - SZ / 2) }; wm.uniforms.mSize = { value: SZ };
    wm.fragmentShader = wm.fragmentShader.replace('varying float vShore;', 'varying float vShore; uniform sampler2D mask; uniform vec2 mOrg; uniform float mSize;').replace('vec3 c = mix(deep, shallow, smoothstep(.0, .9, vShore));', 'float sh = texture2D(mask, (vW.xz - mOrg)/mSize).r; float vS = smoothstep(.0, .55, sh); vec3 c = mix(deep, shallow, vS);').replace(/vShore\*34\.0/, 'vS*30.0').replace('smoothstep(.78, .98, vShore)', 'smoothstep(.45, .8, vS)').replace('smoothstep(.95,1.0,vShore)', 'smoothstep(.9,1.0,vS)');
    const sea = new THREE.PlaneGeometry(2600, 2600, 90, 90).rotateX(-Math.PI / 2).translate(cx, -.55, cz);
    sea.setAttribute('shore', new THREE.BufferAttribute(new Float32Array(sea.attributes.position.count), 1));
    root.add(new THREE.Mesh(sea, wm)); ctx.update(dt => { wm.uniforms.uTime.value += dt; });
    buildRoad(ctx, { road: roadTexOf('sand'), curb: curbTexOf('#1fb5c9', '#fff6dc') });
    for (const [a, b] of bridges) {
      plankDeck(ctx, a, b, { col: '#b98552', col2: '#9b6a3e', wide: 1.8 });
      sideRails(ctx, a, b, { off: W / 2 + 2.2, col: '#8a5a35', rail: '#d9c08a', rails: [1.05, .55], railR: .07, deepTo: 4 });
    }
    buildPads(ctx, i => inRun(bridges, i));
    buildArch(ctx, { banner: ['#16b3c9', '#3fd9c6', '#16b3c9'], band: '#ff8a3d', beam: '#0f5f74', balls: ['#ffd23f', '#ff6f91'], ink: '#0f3f52' });
    buildFence(ctx, { post: 'log', postCol: '#a8774f', railCol: '#d9c08a', rails: [.55, 1.0], railR: .045, skip: (i, s) => { const p = P[i].clone().addScaledVector(S[i], s * (W / 2 + 3.2)); return landAt(p.x, p.z) < .98; } });
    // tiki torches with flickering flames
    const tikiPole = sg('g:tiki', () => mergeGeometries([new THREE.CylinderGeometry(.09, .12, 3.2, 6).translate(0, 1.6, 0), new THREE.CylinderGeometry(.28, .18, .55, 8).translate(0, 3.35, 0)].map(g => g.toNonIndexed())));
    const flame = sg('g:flame', () => new THREE.ConeGeometry(.22, .7, 8).translate(0, 3.95, 0));
    const fl = buildLamps(ctx, [{ geo: tikiPole, mat: lam('#7a5232') }, { geo: flame, mat: new THREE.MeshBasicMaterial({ color: '#ffb02e', toneMapped: false }), noShadow: true }], { every: 30, off: W / 2 + 4.4, skip: (i, s) => inRun(bridges, i) });
    // the lighthouse on the far peninsula
    const lhI = nearestIdx(...(() => { const o = ctx.o(250, -112); return [o.x, o.z]; })());
    const lh = P[lhI].clone().addScaledVector(S[lhI], -(W / 2 + 22)); if (!ctx.free(lh.x, lh.z, W / 2 + 12)) lh.copy(P[lhI]).addScaledVector(S[lhI], W / 2 + 22);
    ctx.reserve(lh.x, lh.z, 10);
    {
      const b = batch();
      b.add(G.cyl(), lh.x, .8, lh.z, 0, [5, 1.6, 5], '#b3aa9a');
      for (let k = 0; k < 6; k++) b.add(G.cylLo(), lh.x, 1.6 + k * 2.4 + 1.2, lh.z, 0, [2.6 - k * .16, 2.4, 2.6 - k * .16], k % 2 ? '#ffffff' : '#e8413a');
      b.add(G.cyl(), lh.x, 16.3, lh.z, 0, [2.4, .5, 2.4], '#2b3450');
      b.add(G.cone(), lh.x, 20.2, lh.z, 0, [2.0, 1.8, 2.0], '#e8413a');
      for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; b.add(G.box(), lh.x + Math.cos(a) * 1.3, 17.7, lh.z + Math.sin(a) * 1.3, -a, [.12, 2.2, .12], '#2b3450'); }
      const m = new THREE.Mesh(b.geometry(), matLamV()); m.castShadow = true; root.add(m);
      const lamp = new THREE.Mesh(sg('g:lhLamp', () => new THREE.CylinderGeometry(1.1, 1.1, 2.1, 12)), new THREE.MeshBasicMaterial({ color: '#fff3b0', toneMapped: false })); lamp.position.set(lh.x, 17.7, lh.z); root.add(lamp);
      const beamM = new THREE.MeshBasicMaterial({ color: '#fff6c8', transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
      const beam = new THREE.Mesh(new THREE.ConeGeometry(4, 60, 16, 1, true).rotateZ(Math.PI / 2).translate(30, 0, 0), beamM); beam.position.set(lh.x, 17.7, lh.z); root.add(beam);
      ctx.update(dt => { beam.rotation.y += dt * .6; });
    }
    // beach huts on stilts with thatched roofs, umbrellas, towels and surfboards
    const huts = [];
    for (let j = 0; j < 12; j++) for (let tries = 0; tries < 30; tries++) {
      const i = Math.floor(j * N / 12 + rr(0, N / 12 * .7)) % N, s = rnd() < .5 ? 1 : -1, p = P[i].clone().addScaledVector(S[i], s * (W / 2 + rr(13, 22)));
      if (!ctx.free(p.x, p.z, W / 2 + 11, 4) || landAt(p.x, p.z) < .98 || huts.some(h => h.p.distanceTo(p) < 14)) continue;
      const to = P[i].clone().sub(p); huts.push({ p, rot: Math.atan2(to.x, to.z) }); ctx.reserve(p.x, p.z, 7); break;
    }
    {
      const stilts = sg('g:stilts', () => mergeGeometries([[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]].map(([x, z]) => new THREE.CylinderGeometry(.16, .2, 1.6, 6).translate(x, .8, z).toNonIndexed()).concat([new THREE.BoxGeometry(5.6, .25, 6.2).translate(0, 1.6, .3).toNonIndexed(), new THREE.BoxGeometry(1.6, .18, 1.6).translate(0, .8, 3.9).toNonIndexed()])));
      const walls = sg('g:hutWall', () => new THREE.BoxGeometry(4.6, 2.6, 4.6).translate(0, 3.0, 0));
      const roof = sg('g:hutRoof', () => new THREE.ConeGeometry(4.4, 3.2, 4, 1).rotateY(Math.PI / 4).translate(0, 5.7, 0));
      const win = sg('g:hutWin', () => mergeGeometries([new THREE.BoxGeometry(1.2, 1.6, .1).translate(0, 2.6, 2.33), new THREE.BoxGeometry(1.1, .9, .1).translate(-1.4, 3.3, 2.33), new THREE.BoxGeometry(1.1, .9, .1).translate(1.4, 3.3, 2.33)]));
      const H = instParts([{ geo: stilts, mat: lam('#8a5a35') }, { geo: walls, mat: lam(0xffffff) }, { geo: roof, mat: lam('#d8b26a') }, { geo: win, mat: lam('#2b4f63') }], null, huts.length, true, root);
      huts.forEach((h, k) => { Q.setFromAxisAngle(UP, h.rot); M4.compose(h.p, Q, new V3(1, 1, 1)); H.set(k, M4, [null, new THREE.Color(pick(['#7fd8e6', '#ffd08a', '#ff9db0', '#b6e88a', '#ffffff']))]); });
      const um = []; const towels = [];
      for (const [x, z] of ctx.scatter(26, { R: 360, clear: W / 2 + 6, r: 2, fn: (x, z) => { const l = landAt(x, z); return l > .99 && nearestFast(x, z)[1] > W / 2 + 8 && !inside(x, z); } })) { um.push({ x, z, c: pick(['#ff5a36', '#ffd23f', '#2fb8ff', '#ff4fa3', '#22b35e']) }); towels.push({ x: x + rr(-2, 2), z: z + rr(1.5, 2.5), y: .03, sx: 1.1, sz: 2, ry: rnd() * 6, c: pick(['#ffffff', '#ff7aa8', '#6fd3ff', '#ffe66b']) }); }
      inst(root, sg('g:umbPole', () => new THREE.CylinderGeometry(.06, .06, 3, 6).translate(0, 1.5, 0)), lam('#f4f1e8'), um.map(u => ({ ...u, c: null })));
      inst(root, sg('g:umbTop', () => new THREE.ConeGeometry(1.9, .8, 12, 1, true).translate(0, 3.1, 0)), lam(0xffffff, { side: THREE.DoubleSide }), um);
      inst(root, G.plane(), lam(0xffffff, { side: THREE.DoubleSide }), towels.map(t => ({ ...t, rx: -Math.PI / 2 })), { cast: false });
      inst(root, sg('g:surf', () => new THREE.CapsuleGeometry(.35, 2.2, 4, 10).scale(1, 1, .18).translate(0, 1.4, 0)), lam(0xffffff), huts.map(h => ({ x: h.p.x + Math.cos(h.rot) * 3.4, z: h.p.z - Math.sin(h.rot) * 3.4, ry: h.rot, rz: .15, c: pick(['#ff5a36', '#2fb8ff', '#ffd23f', '#ff4fa3']) })));
    }
    // palm trees along the beach and in the middle of the island
    const pl = [];
    for (const [x, z] of ctx.roadside(60, { off: [W / 2 + 5, W / 2 + 10], r: 2 })) pl.push([x, z, rr(.8, 1.2)]);
    for (const [x, z] of ctx.scatter(120, { R: 380, cx, cz, r: 2, clear: W / 2 + 7, fn: (x, z) => landAt(x, z) > .99 })) if (!pl.some(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 < 25)) pl.push([x, z, rr(.8, 1.35)]);
    palms(ctx, pl.filter(([x, z]) => landAt(x, z) > .99));
    inst(root, G.bush(), matLam(), ctx.scatter(70, { R: 360, cx, cz, r: 1, fn: (x, z) => inside(x, z) && landAt(x, z) > .99 }).map(([x, z]) => ({ x, z, s: rr(.3, .6), sy: rr(.3, .45), ry: rnd() * 6, c: pick(['#2fae4e', '#45c06a', '#ff7aa8', '#2b9a49']) })));
    inst(root, G.rock(), lam('#9b927f'), ctx.scatter(40, { R: 380, cx, cz, r: 2, clear: W / 2 + 6, fn: (x, z) => { const l = landAt(x, z); return l > .1 && l < .9; } }).map(([x, z]) => ({ x, z, y: -.6, s: rr(1, 2.6), sy: rr(.6, 1), ry: rnd() * 6 })));
    // little boats bobbing out on the water
    const boats = [];
    for (let k = 0; k < 9; k++) { const a = rnd() * 6.3, d = rr(250, 420), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (landAt(x, z) < .02) boats.push({ x, z, a: rnd() * 6, c: pick(['#ffffff', '#ff5a36', '#ffd23f', '#2f7bff']) }); }
    if (boats.length) {
      const bg = sg('g:boat', () => { const parts = [new THREE.CapsuleGeometry(1, 4, 4, 10).rotateZ(Math.PI / 2).scale(1, .5, .6).translate(0, .2, 0), new THREE.CylinderGeometry(.08, .08, 5, 6).translate(0, 2.8, 0), new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 5.2, 0, 0, 1, 0, 2.4, 1, 0], 3))].map(g => { g = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(g.attributes)) if (a !== 'position') g.deleteAttribute(a); return g; }); const g = mergeGeometries(parts); g.computeVertexNormals(); return g; });
      const bm = new THREE.InstancedMesh(bg, lam(0xffffff, { side: THREE.DoubleSide }), boats.length); boats.forEach((b, k) => bm.setColorAt(k, C.set(b.c))); root.add(bm);
      let bt = 0; ctx.update(dt => { bt += dt; boats.forEach((b, k) => { M4.compose(new V3(b.x, -.5 + Math.sin(bt * 1.4 + k) * .25, b.z), Q.setFromEuler(EU0.set(Math.sin(bt * 1.1 + k) * .08, b.a, Math.sin(bt * 1.3 + k * 2) * .1)), new V3(1, 1, 1)); bm.setMatrixAt(k, M4); }); bm.instanceMatrix.needsUpdate = true; });
    }
    // torch flames flicker
    let ft = 0; ctx.update(dt => { ft += dt; const m = root.children.find(o => o.isInstancedMesh && o.geometry === flame); if (m) m.material.color.setHSL(.08 + .02 * Math.sin(ft * 9), 1, .55 + .05 * Math.sin(ft * 13)); });
  }
});
