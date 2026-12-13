/* ---------- Jungle Adventure ---------- */
function fernGeo() {
  return sg('g:fern', () => {
    const leaves = [];
    for (let f = 0; f < 9; f++) {
      const a = f / 9 * Math.PI * 2 + (f % 2) * .25, L = 2.4 + (f % 3) * .45, pos = [], idx = [], S2 = 8;
      for (let k = 0; k <= S2; k++) {
        const u = k / S2, r = u * L, y = Math.sin(u * Math.PI * .75) * 1.6 - u * u * .7, w = Math.sin(Math.min(1, u * 1.2) * Math.PI) * .42 + .03;
        const cx = Math.cos(a) * r, cz = Math.sin(a) * r, sx = -Math.sin(a) * w, sz = Math.cos(a) * w;
        pos.push(cx + sx, y - .12 * w, cz + sz, cx, y + .06, cz, cx - sx, y - .12 * w, cz - sz);
        if (k < S2) { const o = k * 3; idx.push(o, o + 3, o + 1, o + 1, o + 3, o + 4, o + 1, o + 4, o + 2, o + 2, o + 4, o + 5); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); leaves.push(g.toNonIndexed());
    }
    return mergeGeometries(leaves);
  });
}
TRACKS.push({
  id: 'jungle', name: 'Jungle Adventure', diff: 'Hard', tag: 'Dense jungle, a waterfall, ruins and a secret shortcut',
  W: 11, seed: 7517, pts: [[0, 0], [60, 0], [100, -18], [112, -55], [90, -85], [52, -90], [28, -115], [40, -150], [80, -160], [110, -185], [95, -220], [50, -225], [10, -205], [-25, -215], [-65, -200], [-80, -160], [-60, -125], [-85, -90], [-95, -50], [-70, -12], [-35, 2]],
  card: ['#2f8f4e', '#a7e07a'], ink: '#9a6a45',
  env: { top: '#4fa9d6', hor: '#d9f0cf', fog: ['#cfe6c3', 80, 620], hemi: ['#e8ffe0', '#4c6a2f', 1.3], sun: ['#fff1cf', 2.5], sunOff: [35, 85, 40], exposure: 1.0, envI: [.55, .7], cloudCol: '#f4fbf2' },
  build(ctx) {
    const root = ctx.root;
    const idxAt = (x, z) => { const o = ctx.o(x, z); return nearestIdx(o.x, o.z); };
    // the shortcut: a narrow path through the old ruins that cuts across the hairpin
    const sc = makeShortcut(idxAt(62, -157), idxAt(57, -226), 7.5, 15, 15);
    // a stream from the waterfall, crossed by a rope bridge
    const stream = makeStream(ctx, [[-45, -262], [-46, -238], [-44, -206], [-38, -176], [-30, -150], [-24, -136]], 8);
    const fall = ctx.o(-45, -262), pond = ctx.o(-24, -134), pyr = ctx.o(-12, -78);
    ctx.blocks.push((x, z, r) => stream.dist(x, z) < stream.w / 2 + 2.5 + r);
    ctx.reserve(fall.x, fall.z, 22); ctx.reserve(pond.x, pond.z, 12); ctx.reserve(pyr.x, pyr.z, 26);
    const bridges = crossings((x, z) => stream.dist(x, z) < stream.w / 2 + 1.5, 4);
    ctx.skips.push(i => inRun(bridges, i));
    const grass = groundTex('#4f9a3a', ['#3f8a2f', '#5fae45', '#3a7d2c', '#6bb84f', '#2f6f28'], 3, 2600, 290);
    buildGround(ctx, { tex: grass, a: '#ffffff', b: '#a9c98a' });
    hillRing(ctx, { cols: ['#2f7d3a', '#3a8f45', '#276b33', '#4a9a4a'], h: [30, 60], r: [60, 110] });
    mountainRing(ctx, { low: '#2f6f35', rock: '#4f7a45', rock2: '#3d6a3c', top: '#5f8f55', snowAt: 2, rockAt: .6, H: [140, 260] });
    buildRoad(ctx, { road: roadTexOf('dirt'), curb: curbTexOf('#7d8a66', '#9aa184') });
    // the shortcut path itself, edged with crumbling stone walls
    {
      const pos = [], uv = [], idx = [], nor = []; let d = 0;
      for (let k = 0; k <= sc.M; k++) {
        const p = sc.pts[k], s = sc.side[k]; if (k) d += p.distanceTo(sc.pts[k - 1]);
        for (const l of [-sc.w / 2, sc.w / 2]) { pos.push(p.x + s.x * l, .036, p.z + s.z * l); nor.push(0, 1, 0); }
        uv.push(0, d / sc.w, 1, d / sc.w);
        if (k < sc.M) { const o = k * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      const slab = canvasTex(128, 128, (g2, w, h) => { g2.fillStyle = '#8b7d66'; g2.fillRect(0, 0, w, h); g2.strokeStyle = 'rgba(60,50,40,.6)'; g2.lineWidth = 3; for (let y = 0; y < h; y += 32) { g2.beginPath(); g2.moveTo(0, y); g2.lineTo(w, y); g2.stroke(); for (let x = (y / 32 % 2) * 21; x < w; x += 42) { g2.beginPath(); g2.moveTo(x, y); g2.lineTo(x, y + 32); g2.stroke(); } } speckle(g2, w, h, 400, ['#6f8a45', '#a39478', '#5f7a3a'], 4); });
      const m = new THREE.Mesh(g, lam(0xffffff, { map: slab, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.receiveShadow = true; root.add(m);
      const wall = batch();
      for (let k = 6; k <= sc.M - 6; k += 2) for (const s of [-1, 1]) {
        const p = sc.pts[k], sd = sc.side[k], h = rr(.6, 1.6) * (Math.sin(k * .7 + s) > -.4 ? 1 : .35);
        wall.add(G.rbox(), p.x + sd.x * s * (sc.w / 2 + 1.3), h / 2, p.z + sd.z * s * (sc.w / 2 + 1.3), Math.atan2(sc.tan[k].x, sc.tan[k].z) + rr(-.1, .1), [1.3, h, 2.3], pick(['#8b8270', '#7c735f', '#978d78', '#6f7a55']));
      }
      // a stone gateway over the entrance, and broken pillars along the way
      const kg = 12, gp = sc.pts[kg], gs = sc.side[kg], gh = Math.atan2(sc.tan[kg].x, sc.tan[kg].z);
      for (const s of [-1, 1]) wall.add(G.rbox(), gp.x + gs.x * s * (sc.w / 2 + 1.4), 3.4, gp.z + gs.z * s * (sc.w / 2 + 1.4), gh, [1.8, 6.8, 1.8], '#8f8672');
      wall.add(G.rbox(), gp.x, 7.4, gp.z, gh, [sc.w + 5, 1.4, 2.2], '#8f8672');
      wall.add(G.rbox(), gp.x, 8.6, gp.z, gh, [3, 1.2, 2.4], '#6f7a55');
      for (let k = 30; k < sc.M - 10; k += 14) for (const s of [-1, 1]) { const p = sc.pts[k], sd = sc.side[k]; wall.add(G.cyl(), p.x + sd.x * s * (sc.w / 2 + 3.4), 2, p.z + sd.z * s * (sc.w / 2 + 3.4), 0, [.8, rr(2.5, 5.5), .8], '#9a917c'); }
      const wm = new THREE.Mesh(wall.geometry(), matLamV()); wm.castShadow = wm.receiveShadow = true; root.add(wm);
      // arrows that point the way in
      const arrow = canvasTex(128, 128, (g2, w, h) => { g2.fillStyle = '#ffd23f'; rp(g2, 4, 4, w - 8, h - 8, 18); g2.fill(); g2.lineWidth = 8; g2.strokeStyle = '#1d2340'; g2.stroke(); g2.fillStyle = '#1d2340'; g2.beginPath(); g2.moveTo(30, 48); g2.lineTo(70, 48); g2.lineTo(70, 28); g2.lineTo(104, 64); g2.lineTo(70, 100); g2.lineTo(70, 80); g2.lineTo(30, 80); g2.closePath(); g2.fill(); });
      arrow.wrapS = arrow.wrapT = THREE.ClampToEdgeWrapping;
      const i0 = (sc.i0 - 30 + N) % N, side = Math.sign(S[sc.i0].dot(new V3().subVectors(sc.pts[20], P[sc.i0]))) || 1, ap = P[i0].clone().addScaledVector(S[i0], side * (W / 2 + 3.5));
      const am = new THREE.Mesh(sg('g:arrowP', () => new THREE.PlaneGeometry(2.2, 2.2)), new THREE.MeshBasicMaterial({ map: arrow, side: THREE.DoubleSide }));
      am.position.set(ap.x, 2.6, ap.z); am.rotation.y = Math.atan2(-T[i0].x, -T[i0].z); am.scale.x = side < 0 ? -1 : 1; root.add(am);
      const amPost = new THREE.Mesh(sg('g:arrowPost', () => new THREE.CylinderGeometry(.1, .1, 2, 6).translate(0, 1, 0)), lam('#6d4a2f')); amPost.position.set(ap.x, 0, ap.z); root.add(amPost);
    }
    // the stream, its rope bridge, the waterfall and its pool
    const wt = flowTex('#2f9fb8', '#8ee6e0'); scroll(ctx, wt, 0, -.25);
    root.add(Object.assign(new THREE.Mesh(streamRibbon(stream, -stream.w / 2, stream.w / 2, .02, 10), lam(0xffffff, { map: wt, emissive: '#0f4f5a', emissiveIntensity: .25, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })), { receiveShadow: true }));
    for (const [a, b] of bridges) { plankDeck(ctx, a, b, { col: '#8a6240', col2: '#6d4a2f', wide: 1.8 }); sideRails(ctx, a, b, { off: W / 2 + 2.2, col: '#6d4a2f', rail: '#c9a86a', rails: [1.1, .6], railR: .06 }); }
    {
      const pondTex = flowTex('#2a8fae', '#9be9e2'); pondTex.repeat.set(2, 2); scroll(ctx, pondTex, .03, .02);
      for (const [c, r] of [[fall, 13], [pond, 10]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32).rotateX(-Math.PI / 2).translate(c.x, .02, c.z), lam(0xffffff, { map: pondTex, emissive: '#0f4f5a', emissiveIntensity: .25, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); root.add(m); }
      const rocks = []; for (let k = 0; k < 22; k++) { const a = Math.PI * (1.05 + k / 21 * .9) + rr(-.05, .05), d = rr(14, 20); rocks.push({ x: fall.x + Math.cos(a) * d, z: fall.z + Math.sin(a) * d, y: rr(2, 8), s: rr(5, 9), sy: rr(.9, 1.6), ry: rnd() * 6 }); }
      for (let k = 0; k < 8; k++) rocks.push({ x: fall.x + rr(-12, 12), z: fall.z - rr(16, 24), y: rr(12, 18), s: rr(6, 9), sy: rr(.8, 1.3), ry: rnd() * 6 });
      inst(root, G.rock(), lam('#6f7465'), rocks.map(r => ({ ...r, c: pick(['#ffffff', '#e9f0e0', '#d8e3d0']) })));
      const fallT = flowTex('#bff4ff', '#ffffff', true); fallT.repeat.set(2, 1); scroll(ctx, fallT, 0, 1.2);
      const wf = new THREE.Mesh(new THREE.PlaneGeometry(9, 19, 1, 6).translate(0, 9.5, 0), new THREE.MeshBasicMaterial({ map: fallT, transparent: true, opacity: .9, side: THREE.DoubleSide }));
      wf.position.set(fall.x, 0, fall.z - 9); root.add(wf);
      const mist = new THREE.InstancedMesh(G.sphereLo(), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .35, depthWrite: false }), 10); mist.frustumCulled = false; root.add(mist);
      let mt = 0; ctx.update(dt => { mt += dt; for (let k = 0; k < 10; k++) { const ph = mt * .8 + k * .63, s = 1.6 + Math.sin(ph) * .7 + k % 3 * .4; M4.compose(new V3(fall.x + Math.cos(k * 2.4) * 4, 1 + (ph % 3) * .6, fall.z - 7 + Math.sin(k * 2.4) * 3), Q.identity(), new V3(s, s * .7, s)); mist.setMatrixAt(k, M4); } mist.instanceMatrix.needsUpdate = true; });
    }
    buildPads(ctx, i => inRun(bridges, i) || ((sc.i0 - i) % N + N) % N < 70 || ((i - sc.i0) % N + N) % N < 30 || Math.abs(((i - sc.i1 + N / 2) % N + N) % N - N / 2) < 20);
    buildArch(ctx, { banner: ['#2f8f4e', '#6abf47', '#2f8f4e'], band: '#e9a23b', beam: '#3d2b1c', pillar: '#a39478', balls: ['#ffd23f', '#ff7a45'], ink: '#2a1d12' });
    buildFence(ctx, { post: 'bamboo', postCol: '#b9a35a', railCol: '#8a7a45', rails: [.5, 1.0], railR: .05 });
    const tikiPole = sg('g:tiki', () => mergeGeometries([new THREE.CylinderGeometry(.09, .12, 3.2, 6).translate(0, 1.6, 0), new THREE.CylinderGeometry(.28, .18, .55, 8).translate(0, 3.35, 0)].map(g => g.toNonIndexed())));
    const flame = sg('g:flame', () => new THREE.ConeGeometry(.22, .7, 8).translate(0, 3.95, 0));
    const fmat = new THREE.MeshBasicMaterial({ color: '#ffb02e', toneMapped: false });
    buildLamps(ctx, [{ geo: tikiPole, mat: lam('#5c3d24') }, { geo: flame, mat: fmat, noShadow: true }], { every: 28, skip: i => inRun(bridges, i) });
    let ft = 0; ctx.update(dt => { ft += dt; fmat.color.setHSL(.08 + .02 * Math.sin(ft * 9), 1, .55 + .05 * Math.sin(ft * 13)); });
    // a stepped temple in the middle of the jungle, and carved stone heads
    {
      const b = batch();
      for (let k = 0; k < 6; k++) { const s = 30 - k * 4.6; b.add(G.box(), pyr.x, k * 2.6 + 1.3, pyr.z, .4, [s, 2.6, s], k % 2 ? '#8f8672' : '#a39a84'); }
      b.add(G.box(), pyr.x, 17.6, pyr.z, .4, [5, 3.6, 5], '#7c735f');
      b.add(G.box(), pyr.x + Math.sin(.4) * 2.55, 17.2, pyr.z + Math.cos(.4) * 2.55, .4, [2, 2.4, .3], '#2a2418');
      for (let k = 0; k < 12; k++) b.add(G.box(), pyr.x + Math.sin(.4) * (15 - k * 1.1), k * 1.3 + .6, pyr.z + Math.cos(.4) * (15 - k * 1.1), .4, [4.5, .5, 1.2], '#b0a78f');
      for (const [dx, dz] of [[22, 8], [-18, 14], [10, -22]]) {
        const x = pyr.x + dx, z = pyr.z + dz, ry = Math.atan2(-dx, -dz);
        if (!ctx.free(x, z, W / 2 + 8, 3)) continue;
        b.add(G.rbox(), x, 2.6, z, ry, [3.4, 5.2, 3], '#8a8f75'); b.add(G.rbox(), x, 5.6, z, ry, [3.8, .9, 3.4], '#6f7a55');
        const fx = Math.sin(ry) * 1.52, fz = Math.cos(ry) * 1.52; for (const s of [-1, 1]) b.add(G.box(), x + fx + Math.cos(ry) * s * .75, 3.6, z + fz - Math.sin(ry) * s * .75, ry, [.7, .45, .1], '#2a2418');
        b.add(G.box(), x + fx, 1.7, z + fz, ry, [1.6, .35, .1], '#2a2418');
      }
      const m = new THREE.Mesh(b.geometry(), matLamV()); m.castShadow = m.receiveShadow = true; root.add(m);
    }
    // the jungle: tall broadleaf trees, palms, ferns and bushes, packed close to the road
    const big = [], small = [], ferns = [];
    for (const [x, z] of ctx.roadside(150, { off: [W / 2 + 5, W / 2 + 9], r: 1.6, clear: W / 2 + 4 })) (rnd() < .5 ? ferns : small).push([x, z]);
    for (const [x, z] of ctx.scatter(290, { R: 340, r: 3, clear: W / 2 + 9 })) big.push([x, z]);
    for (const [x, z] of ctx.scatter(160, { R: 340, r: 1, clear: W / 2 + 6 })) ferns.push([x, z]);
    const R = instParts([{ geo: sg('g:jTrunk', () => new THREE.CylinderGeometry(.45, .8, 9, 8).translate(0, 4.5, 0)), mat: lam('#6b4a32') }, { geo: G.canopy(), mat: lam(0xffffff) }], null, big.length, true, root);
    const jg = ['#1f6b32', '#2a7d3a', '#18592b', '#3b8f3f', '#24733a', '#2f8a46'];
    big.forEach(([x, z], k) => { const s = rr(1.4, 2.2); Q.setFromAxisAngle(UP, rnd() * 6.3); M4.compose(new V3(x, 0, z), Q, new V3(s, s * rr(1.1, 1.5), s)); R.set(k, M4, [null, C.set(pick(jg))]); });
    // big trees use the canopy raised high on a tall trunk
    R.meshes[1].geometry = sg('g:jCanopy', () => mergeGeometries([[0, 4.3, 0, 2.1], [1.25, 3.7, .3, 1.5], [-1.15, 3.8, -.4, 1.55], [.2, 3.6, 1.15, 1.4], [0, 5.35, -.2, 1.45]].map(([x, y, z, r]) => new THREE.SphereGeometry(r, 8, 5).translate(x, y + 4.2, z))));
    thin(R.meshes, .55);
    palms(ctx, small.map(([x, z]) => [x, z, rr(.7, 1.1)]));
    { const fg = fernGeo(); if (!fg.attributes.color) fg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(fg.attributes.position.count * 3).fill(1), 3)); thin(inst(root, fg, matLamVD(), ferns.map(([x, z]) => ({ x, z, s: rr(.9, 1.6), ry: rnd() * 6, c: pick(['#2f8f3f', '#3fa04a', '#4fb455', '#257a35']) }))), .6); }
    thin(inst(root, G.bush(), matLam(), ctx.scatter(120, { R: 320, r: 1, clear: W / 2 + 5 }).map(([x, z]) => ({ x, z, s: rr(.35, .7), sy: rr(.3, .5), ry: rnd() * 6, c: pick(jg) }))), .5);
    // bright jungle flowers by the road
    inst(root, G.flower(), matLam(), ctx.roadside(140, { off: [W / 2 + 3.6, W / 2 + 6], clear: W / 2 + 3.4 }).map(([x, z]) => ({ x, z, s: rr(1.4, 2.4), c: pick(['#ff4f6d', '#ffb02e', '#ff7ad9', '#fff36b']) })), { detail: true, cast: false });
    buildWeather(ctx, 'leaf', { count: 220, col: ['#4fb455', '#7cc95c', '#c9d65a', '#e0a33b'], size: 2.6, fall: 1.1, sway: 1.8, spin: 1.8 });
    buildWeather(ctx, 'firefly', { count: 90, col: ['#e6ff8a', '#fff3a0'], size: 1.1, glow: true, box: [70, 10, 70] });
  }
});

/* ---------- Candy Kingdom ---------- */
function swirlTex(a, b) {
  const t = canvasTex(256, 256, (g, w, h) => { g.fillStyle = a; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.strokeStyle = b; g.lineWidth = 16; g.beginPath(); for (let k = 0; k < 220; k++) { const an = k * .16, r = k * .55; const x = 128 + Math.cos(an) * r, y = 128 + Math.sin(an) * r; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 5; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.stroke(); });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
TRACKS.push({
  id: 'candy', name: 'Candy Kingdom', diff: 'Normal', tag: 'Chocolate mountains, lollipops and cupcake houses',
  W: 13, seed: 8623, pts: [[0, 0], [55, 0], [95, -22], [140, -12], [170, 28], [162, 72], [125, 88], [105, 122], [62, 140], [22, 118], [-18, 138], [-62, 135], [-95, 105], [-88, 68], [-108, 35], [-85, 5], [-42, -3]],
  card: ['#ff8fd0', '#ffe3a6'], ink: '#8a5236',
  env: { top: '#7cc6ff', hor: '#ffe1f3', fog: ['#ffe1f3', 170, 950], hemi: ['#fff0fa', '#d98fb8', 1.4], sun: ['#fff3ea', 2.5], sunOff: [40, 80, 45], exposure: 1.02, envI: [.65, .8], cloudCol: '#fff0fa' },
  build(ctx) {
    const root = ctx.root;
    const mint = groundTex('#b9f0d6', ['#a6e8c8', '#ff8fc8', '#ffd96b', '#8fd8ff', '#ffffff', '#c9a0ff'], 2.4, 3000, 290);
    buildGround(ctx, { tex: mint, a: '#ffffff', b: '#ffd2ea' });
    hillRing(ctx, { cols: ['#ff8fc8', '#9fe6c4', '#ffd96b', '#b49cff', '#ff9e7a'], h: [20, 40] });
    mountainRing(ctx, { low: '#7a4a2c', rock: '#5c3420', rock2: '#8a5634', top: '#fff2f8', snowAt: .68, rockAt: .3, H: [120, 240], mat: std('#ffffff', { vertexColors: true, roughness: .45 }) });
    buildRoad(ctx, { road: roadTexOf('candy'), curb: curbTexOf('#ff4fa3', '#ffffff') });
    buildPads(ctx);
    buildArch(ctx, { banner: ['#ff4fa3', '#ff8fd0', '#ff4fa3'], band: '#ffd23f', beam: '#6b3a24', pillar: '#ffffff', balls: ['#8fd8ff', '#ffd23f'], ink: '#5a2a18' });
    buildFence(ctx, { post: 'cane', rails: [], spacing: 3.4 });
    // lollipop street lights that glow in candy colours
    const stick = sg('g:lolliStick', () => new THREE.CylinderGeometry(.12, .12, 5.6, 8).translate(0, 2.8, 0));
    const ball = sg('g:lolliBall', () => new THREE.SphereGeometry(.85, 16, 12).translate(0, 6.3, 0));
    buildLamps(ctx, [{ geo: stick, mat: lam('#ffffff') }, { geo: ball, mat: new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), noShadow: true }], { every: 30 });
    { const m = root.children[root.children.length - 1]; if (m.isInstancedMesh) for (let k = 0; k < m.count; k++) m.setColorAt(k, C.set(['#ff7ac8', '#8fe0ff', '#fff07a', '#b9ff9a'][k % 4])); }
    // donut arches over the road
    {
      const donutI = [.27, .55, .8].map(f => Math.round(f * N)), dough = batch(), icing = batch(), sprinkles = [];
      for (const i of donutI) {
        const p = P[i], h = Math.atan2(T[i].x, T[i].z), R2 = W / 2 + 5.2;
        dough.addM(sg('g:donut', () => new THREE.TorusGeometry(1, .2, 14, 48)), M4.compose(p.clone(), Q.setFromEuler(EU0.set(0, h, 0)), new V3(R2, R2, R2 * 1.4)), '#e0a96d');
        icing.addM(sg('g:donutIce', () => new THREE.TorusGeometry(1, .21, 12, 40, Math.PI)), M4.compose(p.clone().setY(.15), Q.setFromEuler(EU0.set(0, h, 0)), new V3(R2, R2, R2 * 1.45)), pick(['#ff7ac8', '#8a4b2a', '#fff0f6', '#8fd8ff']));
        for (let k = 0; k < 40; k++) { const a = rr(.15, Math.PI - .15), r = R2 * 1.2, x = Math.cos(a) * r, y = Math.sin(a) * r + .15; sprinkles.push({ x: p.x + Math.cos(h) * x + Math.sin(h) * rr(-1.2, 1.2), y, z: p.z - Math.sin(h) * x + Math.cos(h) * rr(-1.2, 1.2), s: 1.4, rx: rr(0, 6), ry: rr(0, 6), c: pick(['#ff4d4d', '#ffd23f', '#3ddc84', '#4da3ff', '#ffffff']) }); }
        ctx.reserve(p.x, p.z, R2 + 3);
      }
      const dm = new THREE.Mesh(dough.geometry(), matStdV()), im = new THREE.Mesh(icing.geometry(), matStdV()); dm.castShadow = im.castShadow = true; root.add(dm, im);
      inst(root, sg('g:sprinkle', () => new THREE.CapsuleGeometry(.035, .16, 2, 5)), matLam(), sprinkles, { cast: false, detail: true });
    }
    // cupcake houses
    const houses = [];
    for (let j = 0; j < 16; j++) for (let tries = 0; tries < 30; tries++) {
      const i = Math.floor(j * N / 16 + rr(0, N / 16 * .7)) % N, s = rnd() < .5 ? 1 : -1, p = P[i].clone().addScaledVector(S[i], s * (W / 2 + rr(14, 26)));
      if (!ctx.free(p.x, p.z, W / 2 + 12, 5) || houses.some(h => h.p.distanceTo(p) < 15)) continue;
      const to = P[i].clone().sub(p); houses.push({ p, rot: Math.atan2(to.x, to.z) }); ctx.reserve(p.x, p.z, 8); break;
    }
    {
      const cup = sg('g:cup', () => { const pts = []; for (let k = 0; k <= 48; k++) { const a = k / 48 * Math.PI * 2; pts.push(a); } const g = new THREE.CylinderGeometry(4.2, 3.4, 4.4, 48, 1, false).translate(0, 2.2, 0), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k), a = Math.atan2(z, x), f = 1 + .05 * Math.cos(a * 16); p.setX(k, x * f); p.setZ(k, z * f); } g.computeVertexNormals(); return g; });
      const frost = sg('g:frost', () => mergeGeometries([new THREE.TorusGeometry(3.7, 1.0, 12, 40).rotateX(Math.PI / 2).translate(0, 4.7, 0), new THREE.TorusGeometry(2.6, .95, 12, 36).rotateX(Math.PI / 2).translate(0, 5.9, 0), new THREE.TorusGeometry(1.4, .85, 12, 30).rotateX(Math.PI / 2).translate(0, 7.0, 0), new THREE.SphereGeometry(1.1, 16, 10).translate(0, 7.7, 0)].map(g => g.toNonIndexed()).map(g => { g.deleteAttribute('uv'); return g; })));
      const cherry = sg('g:cherry', () => new THREE.SphereGeometry(.65, 14, 10).translate(0, 9.2, 0));
      const door = sg('g:cupDoor', () => mergeGeometries([new THREE.CylinderGeometry(.85, .85, .3, 16, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(0).translate(0, 2.2, 3.85).toNonIndexed(), new THREE.BoxGeometry(1.7, 2.2, .3).translate(0, 1.1, 3.85).toNonIndexed(), new THREE.CylinderGeometry(.55, .55, .25, 16).rotateX(Math.PI / 2).translate(-2.2, 2.6, 3.55).toNonIndexed(), new THREE.CylinderGeometry(.55, .55, .25, 16).rotateX(Math.PI / 2).translate(2.2, 2.6, 3.55).toNonIndexed()].map(g => { g.deleteAttribute('uv'); return g; })));
      const H = instParts([{ geo: cup, mat: std('#ffffff', { roughness: .6 }) }, { geo: frost, mat: std('#ffffff', { roughness: .35 }) }, { geo: cherry, mat: std('#e8223a', { roughness: .2 }) }, { geo: door, mat: lam('#6b3a24') }], null, houses.length, true, root);
      houses.forEach((h, k) => { Q.setFromAxisAngle(UP, h.rot); M4.compose(h.p, Q, new V3(1, 1, 1)); H.set(k, M4, [new THREE.Color(pick(['#ff9ec8', '#8fd8ff', '#ffd96b', '#b9f0d6', '#c9a0ff'])), new THREE.Color(pick(['#fff4f9', '#ffc2e2', '#8a4b2a', '#fff0b3', '#d9f7ff']))]); });
    }
    // giant lollipops, candy trees, gumdrops, ice cream cones and candy canes
    const swirls = [swirlTex('#ff4fa3', '#ffffff'), swirlTex('#3fc6ff', '#fff3a0'), swirlTex('#ffd23f', '#ff7a45'), swirlTex('#7dde8a', '#ffffff')];
    const lol = ctx.roadside(28, { off: [W / 2 + 6, W / 2 + 10], r: 2 });
    swirls.forEach((tex, k) => {
      const mine = lol.filter((_, j) => j % 4 === k); if (!mine.length) return;
      const disc = new THREE.InstancedMesh(sg('g:lolDisc', () => new THREE.CylinderGeometry(2.2, 2.2, .5, 32).rotateX(Math.PI / 2).translate(0, 7.2, 0)), std('#ffffff', { map: tex, roughness: .25 }), mine.length);
      const st = new THREE.InstancedMesh(sg('g:lolStick', () => new THREE.CylinderGeometry(.16, .16, 6, 8).translate(0, 3, 0)), lam('#ffffff'), mine.length);
      mine.forEach(([x, z, i, s], j) => { Q.setFromAxisAngle(UP, Math.atan2(S[i].x, S[i].z) + rr(-.3, .3)); M4.compose(new V3(x, 0, z), Q, new V3(1, 1, 1).multiplyScalar(rr(.9, 1.25))); disc.setMatrixAt(j, M4); st.setMatrixAt(j, M4); });
      disc.castShadow = st.castShadow = true; root.add(disc, st);
    });
    const trees = ctx.scatter(150, { R: 330, r: 2.5, clear: W / 2 + 8 });
    const T2 = instParts([{ geo: sg('g:caneTrunk', () => new THREE.CylinderGeometry(.35, .45, 3.4, 10).translate(0, 1.7, 0)), mat: sg('m:caneTrunk', () => lam(0xffffff, { map: canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff6fae'; for (let y = -64; y < 64; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 40); g.lineTo(w, y + 52); g.lineTo(0, y + 12); g.fill(); } }, { repeat: [1, 2] }) })) }, { geo: G.canopy(), mat: std('#ffffff', { roughness: .8 }) }], null, trees.length, true, root);
    trees.forEach(([x, z], k) => { const s = rr(.8, 1.4); Q.setFromAxisAngle(UP, rnd() * 6.3); M4.compose(new V3(x, 0, z), Q, new V3(s, s, s)); T2.set(k, M4, [null, C.set(pick(['#ffb3dc', '#b3e5ff', '#fff0a8', '#d9c2ff', '#c2ffe0']))]); });
    thin(T2.meshes, .55);
    thin(inst(root, G.dome(), std('#ffffff', { roughness: .22 }), ctx.scatter(120, { R: 320, r: 1.2, clear: W / 2 + 4.5 }).map(([x, z]) => ({ x, z, s: rr(.8, 1.8), sy: rr(1, 1.5), c: pick(['#ff4f6d', '#ffb02e', '#3ddc84', '#4da3ff', '#c77dff', '#ff7ac8']) }))), .55);
    {
      const b = batch();
      for (const [x, z] of ctx.scatter(14, { R: 280, r: 3, clear: W / 2 + 10 })) { const s = rr(1.4, 2.4); b.add(G.cone(), x, 2.5 * s, z, 0, [1.1 * s, 5 * s, 1.1 * s], '#e0a96d', Math.PI); b.add(G.sphere(), x, 5.4 * s, z, 0, 1.25 * s, pick(['#ffc2e2', '#fff4d6', '#8a4b2a', '#b9f0d6'])); b.add(G.sphere(), x, 6.9 * s, z, 0, 1.0 * s, pick(['#ff9ec8', '#fff0a8', '#c9a0ff'])); b.add(G.sphere(), x, 7.9 * s, z, 0, .3 * s, '#e8223a'); }
      for (const [x, z] of ctx.scatter(12, { R: 300, r: 2, clear: W / 2 + 9 })) { const ry = rnd() * 6, s = rr(1.4, 2.2); b.addM(sg('g:bigCane', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(0, 0, 0), new V3(0, 6, 0), new V3(0, 7.6, .7), new V3(0, 7.2, 1.9), new V3(0, 6.4, 2.1)]), 24, .35, 10, false)), M4.compose(new V3(x, 0, z), Q.setFromAxisAngle(UP, ry), new V3(s, s, s)), pick(['#ff4f6d', '#ffffff', '#3ddc84'])); }
      if (b.list.length) { const m = new THREE.Mesh(b.geometry(), matStdV()); m.castShadow = true; root.add(m); }
    }
    buildWeather(ctx, 'sprinkle', { count: 380, col: ['#ff4d4d', '#ffd23f', '#3ddc84', '#4da3ff', '#ffffff', '#ff7ac8'], size: 1.5, fall: 2.2, sway: .6, spin: 4 });
  }
});
