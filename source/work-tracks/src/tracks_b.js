/* ---------- Snowy Village ---------- */
function snowPines(ctx, list) { // pine trees with snow on every tier
  const cap = sg('g:pineSnow', () => { const tier = (r, h, y) => new THREE.LatheGeometry([new V3(.001, h + .05, 0), new V3(r * .47, h * .66, 0), new V3(r * .62, h * .5, 0), new V3(.001, h * .45, 0)], 12).translate(0, y, 0); return mergeGeometries([tier(2.4, 2.6, 1.6), tier(1.9, 2.3, 3.1), tier(1.35, 2.1, 4.5)]); });
  const L = instParts([{ geo: G.pineTrunk(), mat: lam('#6b4630') }, { geo: G.pine(), mat: lam(0xffffff) }, { geo: cap, mat: lam('#f7fbff') }], null, list.length, true, ctx.root);
  list.forEach(([x, z, s], k) => { Q.setFromAxisAngle(UP, rnd() * 6.3); M4.compose(new V3(x, 0, z), Q, new V3(s, s * rr(1.1, 1.45), s)); L.set(k, M4, [null, C.set(pick(['#1f6b48', '#256f4c', '#1b5e42', '#2f7a55']))]); });
  thin(L.meshes, .55);
}
TRACKS.push({
  id: 'snowy', name: 'Snowy Village', diff: 'Normal', tag: 'Snow, pine forests, chalets and slippery ice',
  W: 13, seed: 5309, pts: [[0, 0], [70, 0], [125, -15], [160, -55], [158, -105], [125, -135], [82, -130], [60, -100], [60, -70], [38, -50], [3, -60], [-24, -90], [-62, -112], [-110, -105], [-135, -65], [-125, -25], [-80, -2]],
  card: ['#9fd0ff', '#ffffff'], ink: '#5b6170',
  env: { top: '#7fa9dd', hor: '#eaf3fc', fog: ['#e4eef9', 130, 760], hemi: ['#eef6ff', '#9fb3c9', 1.45], sun: ['#fff6ea', 2.1], sunOff: [-55, 60, -40], exposure: 1.0, envI: [.7, .85], cloudCol: '#f2f6fb', cloudGlow: .2 },
  build(ctx) {
    const root = ctx.root;
    // the frozen lake the road crosses, and a second icy stretch on the north straight
    const lake = ctx.o(-46, -102), lakeR = [44, 26], lakeA = -.45;
    const inLake = (x, z, m = 0) => { const dx = x - lake.x, dz = z - lake.z, ca = Math.cos(lakeA), sa = Math.sin(lakeA), u = dx * ca + dz * sa, v = -dx * sa + dz * ca; return (u / (lakeR[0] + m)) ** 2 + (v / (lakeR[1] + m)) ** 2 < 1; };
    const ice2a = nearestIdx(...(() => { const o = ctx.o(60, -96); return [o.x, o.z]; })()), ice2b = nearestIdx(...(() => { const o = ctx.o(60, -72); return [o.x, o.z]; })());
    for (let i = 0; i < N; i++) if (inLake(P[i].x, P[i].z, -2)) SURF[i] = 1;
    for (let i = Math.min(ice2a, ice2b); i <= Math.max(ice2a, ice2b); i++) SURF[i] = 1;
    const iceRuns = crossings((x, z) => false); { let i = 0; while (i < N) { if (SURF[i]) { let j = i; while (j + 1 < N && SURF[j + 1]) j++; iceRuns.push([i, j]); i = j + 1; } else i++; } }
    ctx.blocks.push((x, z, r) => inLake(x, z, 3 + r));
    const snowT = groundTex('#f4f8fd', ['#e3ecf7', '#ffffff', '#d7e3f2', '#edf3fb'], 3, 2600, 290);
    buildGround(ctx, { tex: snowT, a: '#ffffff', b: '#dbe7f5', height: (x, z) => { const d = distToTrack(x, z); return d < 30 ? 0 : Math.min(1, (d - 30) / 60) * (2.5 + 2 * Math.sin(x * .02) * Math.cos(z * .025)); } });
    hillRing(ctx, { cols: ['#f3f7fc', '#e7eef8', '#dfe9f5', '#ffffff'], h: [20, 40] });
    mountainRing(ctx, { low: '#5f7f6a', rock: '#8792a6', rock2: '#6f7a90', top: '#ffffff', snowAt: .5, rockAt: .3, H: [160, 300], n: 18 });
    buildRoad(ctx, { road: roadTexOf('snow'), curb: curbTexOf('#2b6fd6', '#ffffff') });
    // the lake: glassy ice with cracks and snow drifts at the edge
    {
      const iceTex = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(128, 128, 10, 128, 128, 180); gr.addColorStop(0, '#bfe6ff'); gr.addColorStop(1, '#8fc9ee'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5; for (let k = 0; k < 26; k++) { g.beginPath(); let x = rr(0, w), y = rr(0, h); g.moveTo(x, y); for (let s = 0; s < 5; s++) { x += rr(-30, 30); y += rr(-30, 30); g.lineTo(x, y); } g.stroke(); } speckle(g, w, h, 200, ['#ffffff', '#d8f1ff'], 3); }, { repeat: [3, 3] });
      const lg = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2).scale(lakeR[0], 1, lakeR[1]).rotateY(-lakeA).translate(lake.x, .015, lake.z);
      const lm = new THREE.Mesh(lg, std('#ffffff', { map: iceTex, roughness: .08, metalness: .15, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); lm.receiveShadow = true; root.add(lm);
      const rim = new THREE.Mesh(new THREE.RingGeometry(.97, 1.12, 48).rotateX(-Math.PI / 2).scale(lakeR[0], 1, lakeR[1]).rotateY(-lakeA).translate(lake.x, .02, lake.z), lam('#ffffff', { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); root.add(rim);
      // the ice on the road itself: shiny and pale blue, so you can see where grip is low
      const iceRoad = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#d6efff'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.2; for (let k = 0; k < 14; k++) { g.beginPath(); let x = rr(0, w), y = rr(0, h); g.moveTo(x, y); for (let s = 0; s < 4; s++) { x += rr(-22, 22); y += rr(-22, 22); g.lineTo(x, y); } g.stroke(); } speckle(g, w, h, 120, ['#ffffff', '#b9e2fb'], 3); });
      const im = std('#ffffff', { map: iceRoad, roughness: .06, metalness: .2, transparent: true, opacity: .88, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      for (const [a, b] of iceRuns) { const m = new THREE.Mesh(ribbon(-W / 2 - 1.5, W / 2 + 1.5, .05, 10, a, b + 1), im); m.receiveShadow = true; root.add(m); }
      // warning signs before each icy stretch
      const sign = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(64, 6); g.lineTo(122, 64); g.lineTo(64, 122); g.lineTo(6, 64); g.closePath(); g.fill(); g.lineWidth = 7; g.strokeStyle = '#1d2340'; g.stroke(); g.fillStyle = '#1d2340'; g.font = '800 58px "Baloo 2", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('*', 64, 70); g.font = '800 20px "Baloo 2", sans-serif'; g.fillText('ICE', 64, 98); });
      sign.wrapS = sign.wrapT = THREE.ClampToEdgeWrapping;
      const sm = new THREE.MeshBasicMaterial({ map: sign, side: THREE.DoubleSide, transparent: true, alphaTest: .5 }), sb = batch();
      for (const [a] of iceRuns) for (const s of [-1, 1]) { const i = (a - 22 + N) % N, p = P[i].clone().addScaledVector(S[i], s * (W / 2 + 4)); sb.add(G.cylLo(), p.x, 1.2, p.z, 0, [.08, 2.4, .08], '#9aa3b5'); const pl = new THREE.Mesh(sg('g:signPl', () => new THREE.PlaneGeometry(1.8, 1.8)), sm); pl.position.set(p.x, 2.7, p.z); pl.rotation.y = Math.atan2(-T[i].x, -T[i].z); root.add(pl); }
      root.add(new THREE.Mesh(sb.geometry(), matLamV()));
    }
    buildPads(ctx, i => SURF[i] === 1 || SURF[(i + 20) % N] === 1 || SURF[(i + N - 20) % N] === 1);
    buildArch(ctx, { banner: ['#2b6fd6', '#5aa0ff', '#2b6fd6'], band: '#e63946', beam: '#18305f', balls: ['#ffffff', '#ff5a5a'] });
    buildFence(ctx, { post: 'log', postCol: '#7a5232', railCol: '#8a5d3a', rails: [.5, .95], railR: .07, cap: sg('g:snowCap', () => new THREE.SphereGeometry(.24, 8, 5).scale(1, .55, 1)), capCol: '#ffffff', skip: i => SURF[i] === 1 && inLake(P[i].x, P[i].z) });
    // old lantern lamps with a warm light
    const post = sg('g:lanternPost', () => mergeGeometries([new THREE.CylinderGeometry(.35, .45, .4, 8).translate(0, .2, 0), new THREE.CylinderGeometry(.1, .13, 4.6, 8).translate(0, 2.7, 0), new THREE.BoxGeometry(.75, .12, .75).translate(0, 5.0, 0).toNonIndexed(), new THREE.ConeGeometry(.6, .5, 4).rotateY(Math.PI / 4).translate(0, 6.15, 0), new THREE.SphereGeometry(.16, 8, 6).scale(1, .55, 1).translate(0, 6.42, 0)].map(g => g.index ? g.toNonIndexed() : g)));
    const lampGlow = sg('g:lanternGlow', () => new THREE.BoxGeometry(.55, .8, .55).translate(0, 5.5, 0));
    buildLamps(ctx, [{ geo: post, mat: lam('#2d3446') }, { geo: lampGlow, mat: new THREE.MeshBasicMaterial({ color: '#ffd38a', toneMapped: false }), noShadow: true }], { every: 36, skip: i => SURF[i] === 1 });
    // chalets: wooden walls, steep snowy roofs and warm windows
    const huts = [];
    for (let j = 0; j < 20; j++) for (let tries = 0; tries < 30; tries++) {
      const i = Math.floor(j * N / 20 + rr(0, N / 20 * .7)) % N, s = rnd() < .5 ? 1 : -1, p = P[i].clone().addScaledVector(S[i], s * (W / 2 + rr(14, 26)));
      if (!ctx.free(p.x, p.z, W / 2 + 12, 4) || huts.some(h => h.p.distanceTo(p) < 15)) continue;
      const to = P[i].clone().sub(p); huts.push({ p, rot: Math.atan2(to.x, to.z) }); ctx.reserve(p.x, p.z, 8); break;
    }
    {
      const roofShape = new THREE.Shape(); roofShape.moveTo(-4.1, 0); roofShape.lineTo(4.1, 0); roofShape.lineTo(0, 4.2); roofShape.closePath();
      const logTex = canvasTex(128, 128, (g, w, h) => { for (let k = 0; k < 8; k++) { const gr = g.createLinearGradient(0, k * 16, 0, k * 16 + 16); gr.addColorStop(0, '#a8714a'); gr.addColorStop(.5, '#c48a5c'); gr.addColorStop(1, '#7d4f31'); g.fillStyle = gr; g.fillRect(0, k * 16, w, 16); } speckle(g, w, h, 160, ['#6d4329', '#d29a6b'], 3); }, { repeat: [2, 1.5] });
      const parts = [
        { geo: sg('g:chWall', () => new THREE.BoxGeometry(6.4, 3.8, 5.6).translate(0, 1.9, 0)), mat: lam(0xffffff, { map: logTex }) },
        { geo: sg('g:chRoof', () => crease(new THREE.ExtrudeGeometry(roofShape, { depth: 6.6, bevelEnabled: true, bevelThickness: .2, bevelSize: .2, bevelSegments: 2 }).translate(0, 3.7, -3.3))), mat: lam('#ffffff') },
        { geo: sg('g:chEave', () => mergeGeometries([new THREE.BoxGeometry(.35, .35, 7.2).translate(0, 7.95, 0), new THREE.BoxGeometry(8.8, .3, .3).translate(0, 3.65, 3.3), new THREE.BoxGeometry(8.8, .3, .3).translate(0, 3.65, -3.3)])), mat: lam('#5a3a24') },
        { geo: sg('g:chWin', () => mergeGeometries([new THREE.BoxGeometry(1.2, 1.2, .12).translate(-1.7, 2.2, 2.82), new THREE.BoxGeometry(1.2, 1.2, .12).translate(1.7, 2.2, 2.82), new THREE.BoxGeometry(1.1, 1.3, .12).translate(0, 5.0, 2.85), new THREE.BoxGeometry(1.2, 2.2, .12).translate(0, 1.1, 2.83).translate(0, 0, .02)])), mat: lam('#ffd27a', { emissive: '#ffb347', emissiveIntensity: .9 }) },
        { geo: sg('g:chChim', () => mergeGeometries([new THREE.BoxGeometry(.9, 2.4, .9).translate(1.9, 6.6, -1.2), new THREE.BoxGeometry(1.1, .3, 1.1).translate(1.9, 7.9, -1.2)])), mat: lam('#8d8a93') }
      ];
      const H = instParts(parts, null, huts.length, true, root);
      huts.forEach((h, k) => { Q.setFromAxisAngle(UP, h.rot); M4.compose(h.p, Q, new V3(1, 1, 1)); H.set(k, M4); });
      // strings of coloured lights under the eaves
      const bulbs = [];
      huts.forEach(h => { for (let k = 0; k < 9; k++) { const x = -3.6 + k * .9, y = 3.55 - Math.sin(k / 8 * Math.PI) * .35, ca = Math.cos(h.rot), sa = Math.sin(h.rot), lx = x, lz = 3.5; bulbs.push({ x: h.p.x + lx * ca + lz * sa, y, z: h.p.z - lx * sa + lz * ca, s: .13, c: ['#ff4d4d', '#ffd23f', '#3ddc84', '#4da3ff'][k % 4] }); } });
      inst(root, G.sphereLo(), sg('m:bulb', () => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })), bulbs, { cast: false });
    }
    // snowy pine forest, snowmen, sleds and snow drifts
    const trees = [];
    for (const [x, z] of ctx.roadside(55, { off: [W / 2 + 6, W / 2 + 12], r: 2.2 })) trees.push([x, z, rr(.85, 1.2)]);
    for (const [x, z] of ctx.scatter(300, { R: 340, r: 2.4, clear: W / 2 + 8 })) if (!trees.some(t => (t[0] - x) ** 2 + (t[1] - z) ** 2 < 20)) trees.push([x, z, rr(.8, 1.6)]);
    snowPines(ctx, trees);
    const men = ctx.scatter(9, { R: 220, clear: W / 2 + 7, r: 2 });
    { const b = batch(); for (const [x, z] of men) { const ry = rnd() * 6; b.add(G.sphere(), x, .9, z, 0, 1.1, '#ffffff'); b.add(G.sphere(), x, 2.4, z, 0, .78, '#ffffff'); b.add(G.sphere(), x, 3.5, z, 0, .55, '#ffffff'); b.add(G.cone(), x + Math.sin(ry) * .55, 3.5, z + Math.cos(ry) * .55, 0, [.1, .55, .1], '#ff8a2e', Math.PI / 2 * Math.cos(ry), 0); b.add(G.cyl(), x, 4.05, z, 0, [.45, .5, .45], '#1d2340'); b.add(G.cyl(), x, 3.8, z, 0, [.65, .06, .65], '#1d2340'); b.add(G.torus(), x, 2.95, z, 0, [.62, .62, .7], pick(['#e63946', '#2b6fd6', '#22b35e']), Math.PI / 2); } if (men.length) { const m = new THREE.Mesh(b.geometry(), matLamV()); m.castShadow = true; root.add(m); } }
    inst(root, G.dome(), lam('#ffffff'), ctx.scatter(110, { R: 330, r: 2, clear: W / 2 + 4 }).map(([x, z]) => ({ x, z, y: -.2, sx: rr(2, 6), sy: rr(.6, 1.4), sz: rr(2, 5), ry: rnd() * 6 })), { cast: false });
    inst(root, G.rock(), lam('#7c8597'), ctx.scatter(40, { R: 330, r: 2 }).map(([x, z]) => ({ x, z, s: rr(.8, 2.2), sy: rr(.5, .9), ry: rnd() * 6 })));
    buildWeather(ctx, 'snow', { count: 700, col: ['#ffffff', '#eef6ff'], size: 1.5, fall: 3.2, sway: .8, spin: 1, box: [100, 50, 100] });
  }
});

/* ---------- Neon City ---------- */
function windowTex(cols, seedOff) { // lit windows on dark walls (emissive map)
  return canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 4; x++) { if (rnd() < .38) continue; g.fillStyle = pick(cols); g.globalAlpha = rr(.55, 1); g.fillRect(x * 32 + 5, y * 16 + 4, 22, 9); }
    g.globalAlpha = 1;
  }, { srgb: true });
}
function neonSign(text, col, bg = 'rgba(10,8,30,.92)', w = 512, h = 160, icon = null) {
  const t = canvasTex(w, h, (g) => {
    g.fillStyle = bg; rp(g, 4, 4, w - 8, h - 8, 26); g.fill();
    g.shadowColor = col; g.shadowBlur = 24; g.strokeStyle = col; g.lineWidth = 8; rp(g, 14, 14, w - 28, h - 28, 20); g.stroke();
    g.font = '800 ' + Math.round(h * .5) + 'px "Baloo 2", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffffff'; g.shadowBlur = 30; g.fillText(text, w / 2, h / 2 + 6); g.shadowBlur = 0;
    g.lineWidth = 3; g.strokeStyle = col; g.strokeText(text, w / 2, h / 2 + 6);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
TRACKS.push({
  id: 'neon', name: 'Neon City', diff: 'Hard', tag: 'Night streets, glowing signs, tunnels and sharp corners',
  W: 12.5, seed: 6421, pts: [[45, 0], [95, 0], [112, 5], [118, 22], [118, 78], [112, 94], [96, 100], [46, 100], [31, 106], [26, 122], [26, 168], [20, 184], [4, 190], [-84, 190], [-100, 184], [-106, 168], [-106, 112], [-100, 97], [-84, 91], [-46, 91], [-33, 84], [-28, 68], [-28, 22], [-22, 6], [0, 0]],
  card: ['#2a1250', '#0b1a3a'], ink: '#1f2032', dark: true,
  env: { top: '#050616', hor: '#2b1752', fog: ['#1d1238', 90, 620], hemi: ['#6f7cff', '#2a1640', .75], sun: ['#9fb4ff', .9], sunOff: [-30, 90, 45], exposure: 1.12, envI: [.25, .3], stars: 1, glare: 0, clouds: false },
  build(ctx) {
    const root = ctx.root;
    // two tunnels: the east straight and the long south straight
    const idxAt = (x, z) => { const o = ctx.o(x, z); return nearestIdx(o.x, o.z); };
    const tunnels = [[idxAt(118, 30), idxAt(118, 70)], [idxAt(-4, 190), idxAt(-76, 190)]].map(([a, b]) => a < b ? [a, b] : [b, a]);
    ctx.skips.push(i => tunnels.some(([a, b]) => i >= a - 3 && i <= b + 3));
    const tile = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#23243a'; g.fillRect(0, 0, w, h); speckle(g, w, h, 900, ['#2b2c45', '#1c1d30', '#30314d'], 3); g.strokeStyle = 'rgba(120,130,200,.18)'; g.lineWidth = 2; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, k * 64); g.lineTo(w, k * 64); g.stroke(); } }, { repeat: [400, 400] });
    buildGround(ctx, { tex: tile, a: '#ffffff', b: '#c9c6e6' });
    const road = roadTexOf('neon');
    buildRoad(ctx, { road, curbMat: new THREE.MeshBasicMaterial({ map: curbTexOf('#25e6ff', '#ff3fd2'), toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }) });
    // glowing lines along the road edge
    const edge = new THREE.Mesh(mergeGeometries([ribbon(W / 2 + 1.5, W / 2 + 1.9, .05, 4), ribbon(-W / 2 - 1.9, -W / 2 - 1.5, .05, 4)]), new THREE.MeshBasicMaterial({ color: '#7a5cff', toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    root.add(edge);
    buildPads(ctx, i => tunnels.some(([a, b]) => i >= a - 8 && i <= b + 8));
    buildArch(ctx, { banner: ['#ff3fd2', '#7a5cff', '#25e6ff'], band: '#25e6ff', beam: '#120f2a', balls: ['#ff3fd2', '#25e6ff'], pillar: '#2a2946', glow: true, textCol: '#ffffff', ink: '#120f2a' });
    buildFence(ctx, { post: 'white', postCol: '#3a3a58', railMat: new THREE.MeshBasicMaterial({ color: '#25e6ff', toneMapped: false }), rails: [.55, 1.0], railR: .05, spacing: 4 });
    // street lamps with coloured heads
    const pole = sg('g:neonPole', () => mergeGeometries([new THREE.CylinderGeometry(.3, .4, .4, 10).translate(0, .2, 0), new THREE.CylinderGeometry(.11, .14, 7.6, 8).translate(0, 4, 0), new THREE.BoxGeometry(.18, .18, 2.6).translate(0, 7.7, 1.2).toNonIndexed()].map(g => g.index ? g.toNonIndexed() : g)));
    const head = sg('g:neonHead', () => new THREE.BoxGeometry(.5, .14, 1.6).translate(0, 7.58, 2.0));
    buildLamps(ctx, [{ geo: pole, mat: lam('#2c2c44') }, { geo: head, mat: new THREE.MeshBasicMaterial({ color: '#c9f6ff', toneMapped: false }), noShadow: true }], { every: 26, both: true });
    // tunnels: walls, a roof with strip lights and glowing portals
    {
      const wallTex = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#2a2b40'; g.fillRect(0, 0, w, h); g.fillStyle = '#34354f'; for (let x = 0; x < w; x += 32) g.fillRect(x + 2, 2, 28, h - 4); }, { repeat: [1, 1] });
      const wm = lam(0xffffff, { map: wallTex, side: THREE.DoubleSide }), stripM = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, side: THREE.DoubleSide });
      const glowT = canvasTex(16, 128, (g, w, h) => { g.fillStyle = '#1b0f3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff3fd2'; g.fillRect(0, 0, w, 40); g.fillStyle = '#25e6ff'; g.fillRect(0, 64, w, 40); }, { repeat: [1, 1] });
      const sideM = new THREE.MeshBasicMaterial({ map: glowT, toneMapped: false, side: THREE.DoubleSide }); scroll(ctx, glowT, 0, 0);
      ctx.update(dt => { glowT.offset.x = (glowT.offset.x + dt * .8) % 1; });
      const pb = batch();
      for (const [a, b] of tunnels) {
        const off = W / 2 + 2.9, H = 7.4;
        for (const s of [-1, 1]) {
          const wg = wallRibbon(s * off, 0, H, a, b, 4); root.add(Object.assign(new THREE.Mesh(wg, wm), { castShadow: true, receiveShadow: true }));
          const sg2 = wallRibbon(s * (off - .05), 1.0, 1.35, a, b, 2); root.add(new THREE.Mesh(sg2, sideM));
        }
        const roof = ribbon(-off - .4, off + .4, H, 6, a, b); const rm = new THREE.Mesh(roof, wm); rm.castShadow = true; root.add(rm);
        root.add(new THREE.Mesh(ribbon(-.4, .4, H - .05, 6, a, b), stripM));
        for (const s of [-1, 1]) root.add(new THREE.Mesh(ribbon(s * 3 - .2, s * 3 + .2, H - .05, 6, a, b), stripM));
        for (const i of [a, b]) {
          const p = P[i], h = Math.atan2(T[i].x, T[i].z), cs = Math.cos(h), sn = Math.sin(h);
          for (const s of [-1, 1]) pb.add(G.box(), p.x + cs * s * (off + 1), H / 2 + .5, p.z - sn * s * (off + 1), h, [2.2, H + 1, 2.2], '#26263d');
          pb.add(G.box(), p.x, H + 1.6, p.z, h, [2 * off + 4.4, 3.2, 2.2], '#26263d');
          const sgn = new THREE.Mesh(sg('g:tunSign', () => new THREE.PlaneGeometry(9, 2.2)), new THREE.MeshBasicMaterial({ map: neonSign('TUNNEL', i === a ? '#25e6ff' : '#ff3fd2', 'rgba(10,8,30,1)', 512, 128), toneMapped: false, side: THREE.DoubleSide }));
          sgn.position.set(p.x, H + 1.6, p.z); sgn.rotation.y = h; root.add(sgn);
          // a glowing frame around each portal
          const fr = new THREE.Mesh(sg('g:portal', () => { const s2 = new THREE.Shape(); const hw = W / 2 + 3.4; s2.moveTo(-hw - .5, 0); s2.lineTo(-hw - .5, 7.9); s2.lineTo(hw + .5, 7.9); s2.lineTo(hw + .5, 0); s2.lineTo(hw, 0); s2.lineTo(hw, 7.4); s2.lineTo(-hw, 7.4); s2.lineTo(-hw, 0); s2.closePath(); return new THREE.ShapeGeometry(s2); }), new THREE.MeshBasicMaterial({ color: i === a ? '#25e6ff' : '#ff3fd2', toneMapped: false, side: THREE.DoubleSide }));
          fr.position.set(p.x - Math.sin(h) * 1.15 * (i === a ? 1 : -1), 0, p.z - Math.cos(h) * 1.15 * (i === a ? 1 : -1)); fr.rotation.y = h; root.add(fr);
        }
        // keep the city blocks off the tunnels
        for (let i = a; i <= b; i += 6) ctx.reserve(P[i].x, P[i].z, W / 2 + 6);
      }
      const pm = new THREE.Mesh(pb.geometry(), matLamV()); pm.castShadow = true; root.add(pm);
    }
    // the city: towers with lit windows, in three window colours
    const winSets = [['#ffd48a', '#ffe9b8', '#ffc061'], ['#7ff3ff', '#bff9ff', '#4fd8ff'], ['#ff8fe6', '#ffc2f2', '#c77dff']];
    const winTex = winSets.map(c => windowTex(c));
    const bat = [batch(), batch(), batch()], spots = [];
    const tryTower = (x, z, wmax, ry) => {
      const w = rr(10, wmax), d = rr(10, wmax), h = rr(14, 70) * (rnd() < .15 ? 1.6 : 1);
      if (!ctx.free(x, z, W / 2 + 7, Math.max(w, d) * .72)) return false;
      if (spots.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < (r + Math.max(w, d) * .6) ** 2)) return false;
      spots.push([x, z, Math.max(w, d) * .6]);
      const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, nr = g.attributes.normal;
      for (let k = 0; k < uv.count; k++) { const ax = Math.abs(nr.getX(k)) > .5 ? d : w, top = Math.abs(nr.getY(k)) > .5; uv.setXY(k, top ? 0 : uv.getX(k) * ax / 8, top ? 0 : uv.getY(k) * h / 16); }
      const k = Math.floor(rnd() * 3); bat[k].add(g, x, h / 2, z, ry, 1, pick(['#2f3050', '#35365a', '#2a2b46', '#3b3560']));
      if (rnd() < .55) bat[k].add(G.box(), x, h + .9, z, ry, [w * .6, 1.8, d * .6], '#272844');
      if (h > 50 && rnd() < .7) bat[k].add(G.cylLo(), x, h + 6, z, 0, [.25, 12, .25], '#555a7a');
      return true;
    };
    // a ring of blocks hugging the roads, then the rest of the city
    for (const [x, z, i, s] of ctx.roadside(140, { off: [W / 2 + 14, W / 2 + 30], r: 9, clear: W / 2 + 12 })) tryTower(x, z, 18, Math.atan2(T[i].x, T[i].z));
    for (const [x, z] of ctx.scatter(260, { R: 420, r: 9, clear: W / 2 + 12 })) tryTower(x, z, 24, Math.round(rnd() * 4) * Math.PI / 2 + rr(-.1, .1));
    bat.forEach((b, k) => { const g = b.geometry(true); if (!g) return; const m = new THREE.Mesh(g, lam(0xffffff, { vertexColors: true, emissive: '#ffffff', emissiveMap: winTex[k], emissiveIntensity: 1.25 })); winTex[k].repeat.set(1, 1); m.castShadow = m.receiveShadow = true; root.add(m); });
    // far skyline silhouettes
    { const b = batch(); for (let k = 0; k < 90; k++) { const a = k / 90 * 6.283 + rr(-.03, .03), d = rr(520, 700), w = rr(20, 50), h = rr(40, 170); b.add(G.box(), Math.cos(a) * d, h / 2 - 2, Math.sin(a) * d, -a, [w, h, w * .8], pick(['#1a1534', '#20193e', '#171230'])); } root.add(new THREE.Mesh(b.geometry(), matLamV())); }
    // neon signs facing the road
    const words = [['PINO', '#ff3fd2'], ['ZOOM', '#25e6ff'], ['GO!', '#ffd23f'], ['TURBO', '#7aff7a'], ['STAR', '#ff7a45'], ['KART', '#25e6ff'], ['DRIFT', '#ff3fd2'], ['WIN', '#ffd23f'], ['24H', '#7a5cff'], ['SNACK', '#ff7a45']];
    const signs = [];
    for (const [x, z, i, s] of ctx.roadside(22, { off: [W / 2 + 9, W / 2 + 12], r: 3, clear: W / 2 + 8 })) {
      const [txt, col] = words[signs.length % words.length], tex = neonSign(txt, col);
      const m = new THREE.Mesh(sg('g:signP', () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide, transparent: true }));
      m.scale.set(8, 2.5, 1); m.position.set(x, rr(6, 11), z); m.rotation.y = Math.atan2(-S[i].x * s, -S[i].z * s); root.add(m);
      const st = batch(); for (const d of [-3, 3]) st.add(G.cylLo(), x + Math.cos(m.rotation.y) * d, m.position.y / 2, z - Math.sin(m.rotation.y) * d, 0, [.12, m.position.y, .12], '#3a3a58');
      root.add(new THREE.Mesh(st.geometry(), matLamV()));
      signs.push({ m, base: m.material.color.clone(), ph: rnd() * 6, flick: rnd() < .3 });
    }
    // glowing hoops over the road
    const hoops = [];
    for (let k = 0; k < 6; k++) {
      const i = Math.floor((k + .5) / 6 * N); if (tunnels.some(([a, b]) => i >= a - 10 && i <= b + 10)) continue;
      const m = new THREE.Mesh(sg('g:hoop', () => new THREE.TorusGeometry(W / 2 + 3.6, .28, 8, 48, Math.PI)), new THREE.MeshBasicMaterial({ color: k % 2 ? '#25e6ff' : '#ff3fd2', toneMapped: false }));
      m.position.copy(P[i]); m.rotation.y = Math.atan2(T[i].x, T[i].z); m.position.y = 0; root.add(m); hoops.push(m);
    }
    let nt = 0; ctx.update(dt => { nt += dt; for (const s of signs) { const f = s.flick ? (Math.sin(nt * 23 + s.ph) > .92 ? .35 : 1) : 1; s.m.material.color.copy(s.base).multiplyScalar(f); } hoops.forEach((h, k) => h.material.color.setHSL(((nt * .08 + k * .17) % 1), 1, .6)); });
    // floating glow specks in the night air
    buildWeather(ctx, 'firefly', { count: 160, col: ['#25e6ff', '#ff3fd2', '#7a5cff'], size: 1.6, glow: true, box: [90, 14, 90] });
  }
});
