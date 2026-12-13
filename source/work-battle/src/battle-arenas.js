/* =========================================================
   BATTLE MODE (phase 10): balloon battles in small round arenas.
   Arenas are built with the same track builder as the race tracks (buildTrack),
   so switching away disposes them like any track. Only the chosen arena is built,
   and only when Battle Mode is opened. Leaving Battle Mode reloads your race track.
   ========================================================= */
// an arena is a round floor with a wall around it and round obstacles: [x, z, radius]
const ARENA_ENV = {
  day: { top: '#3f9bff', hor: '#d6efff', fog: ['#d6efff', 170, 900], hemi: ['#d8ecff', '#6f9a4c', 1.35], sun: ['#fff0d6', 2.7], sunOff: [45, 80, 30], exposure: 1, envI: [.6, .75] },
  neon: { top: '#050616', hor: '#2b1752', fog: ['#1d1238', 110, 640], hemi: ['#7c86ff', '#2a1640', .85], sun: ['#9fb4ff', 1.0], sunOff: [-30, 90, 45], exposure: 1.12, envI: [.25, .3], stars: 1, glare: 0, clouds: false },
  snow: { top: '#7fa9dd', hor: '#eaf3fc', fog: ['#e4eef9', 130, 760], hemi: ['#eef6ff', '#9fb3c9', 1.45], sun: ['#fff6ea', 2.1], sunOff: [-55, 60, -40], exposure: 1.0, envI: [.7, .85], cloudCol: '#f2f6fb', cloudGlow: .2 }
};
const ringObs = (n, rad, r, a0 = 0) => [...Array(n)].map((_, k) => { const a = a0 + k * TAU / n; return [+(Math.cos(a) * rad).toFixed(2), +(Math.sin(a) * rad).toFixed(2), r]; });
const ARENAS = [
  { id: 'plaza', name: 'Sunny Plaza', blurb: 'A sunny town square. Race round the fountain and hide behind the tree planters.', R: 46, card: ['#8fd3ff', '#ffd27a'], floor: '#eadcc3', rim: '#ff8a5c', obsCol: '#6fbf52',
    obs: [[0, 0, 6.2], ...ringObs(4, 25, 2.7, Math.PI / 4)], env: ARENA_ENV.day, build: buildPlaza },
  { id: 'dome', name: 'Neon Dome', blurb: 'A glowing night arena with five light pillars and a wide open middle.', R: 44, card: ['#2b1752', '#ff3fd2'], floor: '#24203f', rim: '#38e8ff', obsCol: '#ff3fd2',
    obs: ringObs(5, 20, 2.3, -Math.PI / 2), env: ARENA_ENV.neon, build: buildDome },
  { id: 'fort', name: 'Snowball Fort', blurb: 'A snowy yard with four snow forts and a big snowman in the middle.', R: 44, card: ['#bfe3ff', '#ffffff'], floor: '#f1f6fc', rim: '#9cc7ef', obsCol: '#ffffff',
    obs: [[0, 0, 2.7], ...ringObs(4, 21, 4, Math.PI / 4)], env: ARENA_ENV.snow, build: buildFort }
];
const ARENA_BY = Object.fromEntries(ARENAS.map(a => [a.id, a]));
for (const A of ARENAS) { // the builder needs a closed path: a circle inside the arena (used only for look-ups)
  const rr2 = A.R * .55; A.pts = [...Array(16)].map((_, k) => [Math.cos(k * TAU / 16) * rr2, Math.sin(k * TAU / 16) * rr2]); A.off = [0, 0]; A.W = 14; A.seed = 4242 + A.id.length;
  A.spawnR = A.R - 6; A.diff = 'Battle'; A.arena = true;
}

/* ---------- shared pieces of every arena ---------- */
function arenaFloor(ctx, A, tex, opt = {}) {
  const m = lam(0xffffff, { map: tex, ...opt }), g = new THREE.CircleGeometry(A.R + 1.6, 72).rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(g, m); floor.position.y = .025; floor.receiveShadow = true; ctx.root.add(floor);
  return floor;
}
function arenaWall(ctx, A, cols, { h = 1, d = 1.4, len = 3 } = {}) { // a ring of soft rounded bumper blocks
  const b = batch(), rad = A.R + .75, n = Math.round(TAU * rad / len);
  for (let k = 0; k < n; k++) { const a = k / n * TAU; b.add(G.rbox(), Math.cos(a) * rad, h / 2, Math.sin(a) * rad, -a - Math.PI / 2, [len * .97, h, d], cols[k % cols.length]); }
  const m = new THREE.Mesh(b.geometry(), matLamV()); m.castShadow = m.receiveShadow = true; ctx.root.add(m);
  return m;
}
function arenaTex(draw) { return canvasTex(512, 512, draw, { repeat: [1, 1] }); }

/* ---------- Sunny Plaza ---------- */
function buildPlaza(ctx) {
  const A = ctx.def, root = ctx.root;
  buildGround(ctx, { tex: grassTex, a: '#ffffff', b: '#cfe8a8', size: 1600, seg: 24 });
  arenaFloor(ctx, A, arenaTex((g, w, h) => {
    const c = w / 2; g.fillStyle = '#eadcc3'; g.fillRect(0, 0, w, h); speckle(g, w, h, 3200, ['#e0cfb2', '#f4eadb', '#d8c6a6'], 3);
    g.strokeStyle = 'rgba(140,110,80,.3)'; g.lineWidth = 2;
    for (let r = 26; r < c; r += 20) { g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke(); }
    for (let k = 0; k < 40; k++) { const a = k * TAU / 40; g.beginPath(); g.moveTo(c + Math.cos(a) * 70, c + Math.sin(a) * 70); g.lineTo(c + Math.cos(a) * c, c + Math.sin(a) * c); g.stroke(); }
    g.globalAlpha = .8; g.lineWidth = 9;
    for (const [r, col] of [[.93, '#ff8a5c'], [.66, '#5cc8ff'], [.4, '#ffd23f']]) { g.strokeStyle = col; g.beginPath(); g.arc(c, c, r * c, 0, TAU); g.stroke(); }
    g.globalAlpha = 1;
  }));
  arenaWall(ctx, A, ['#ff8a5c', '#ffffff', '#5cc8ff', '#ffffff', '#ffd23f', '#ffffff']);
  // the fountain in the middle
  const b = batch();
  b.add(G.cyl(), 0, .45, 0, 0, [6.2, .9, 6.2], '#efe3cf'); b.add(G.torus(), 0, .92, 0, 0, [5.9, 5.9, 1.1], '#f7eddc', Math.PI / 2);
  b.add(G.cyl(), 0, 1.6, 0, 0, [.9, 2.6, .9], '#efe3cf'); b.add(G.cone(), 0, 2.85, 0, 0, [2.1, .9, 2.1], '#f7eddc', Math.PI);
  b.add(G.sphere(), 0, 3.5, 0, 0, .45, '#ffd23f');
  // four planters with round trees
  for (const [x, z, r] of A.obs.slice(1)) {
    b.add(G.cyl(), x, .55, z, 0, [r, 1.1, r], '#e0784e'); b.add(G.cyl(), x, 1.12, z, 0, [r * .92, .08, r * .92], '#7a5236');
    b.add(G.trunk(), x, 1.1, z, 0, [.8, .7, .8], '#8a5a3a'); b.add(G.canopy(), x, .2, z, rr(0, 6), .9, pick(['#5cc451', '#6fd15c', '#4fb544']));
    for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + .3; b.add(G.sphere(), x + Math.cos(a) * r * .8, 1.25, z + Math.sin(a) * r * .8, 0, .26, pick(['#ff5a8a', '#ffd23f', '#ffffff', '#b07bff'])); }
  }
  // bunting poles on the wall
  for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + TAU / 16, x = Math.cos(a) * (A.R + 1.4), z = Math.sin(a) * (A.R + 1.4); b.add(G.cyl(), x, 3, z, 0, [.18, 6, .18], '#ffffff'); b.add(G.sphere(), x, 6.1, z, 0, .35, '#ffd23f'); }
  const m = new THREE.Mesh(b.geometry(), matLamV()); m.castShadow = m.receiveShadow = true; root.add(m);
  // bunting flags between the poles
  const fl = batch(), cols = ['#ff5a36', '#ffd23f', '#22b35e', '#2fb8ff', '#ff4fa3', '#8a4dff'];
  for (let k = 0; k < 8; k++) {
    const a0 = k * TAU / 8 + TAU / 16, a1 = a0 + TAU / 8, n = 9;
    for (let j = 1; j < n; j++) { const f = j / n, a = a0 + (a1 - a0) * f, x = Math.cos(a) * (A.R + 1.4), z = Math.sin(a) * (A.R + 1.4), y = 5.8 - Math.sin(f * Math.PI) * 1.2; fl.add(G.cone4(), x, y - .35, z, -a, [.35, .7, .08], cols[(k + j) % cols.length], Math.PI); }
  }
  const fm = new THREE.Mesh(fl.geometry(), matLamVD()); root.add(fm);
  // water and a little splashing spray
  const wat = new THREE.Mesh(new THREE.CircleGeometry(5.5, 40).rotateX(-Math.PI / 2), std('#56c3ff', { roughness: .08, metalness: .1, emissive: '#2a8fd0', emissiveIntensity: .25 }));
  wat.position.y = .82; root.add(wat);
  const spray = new THREE.Mesh(new THREE.ConeGeometry(.75, 1.6, 16, 1, true).translate(0, .8, 0), new THREE.MeshBasicMaterial({ color: '#d8f3ff', transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide }));
  spray.position.y = 3.5; root.add(spray);
  ctx.update((dt, tt) => { spray.scale.set(1 + .08 * Math.sin(tt * 7), 1 + .25 * Math.sin(tt * 3.1), 1 + .08 * Math.cos(tt * 6)); });
  // trees and houses around the square
  const trees = [];
  for (let k = 0; k < 46; k++) { const a = k / 46 * TAU + rr(-.04, .04), d = rr(A.R + 7, A.R + 24); trees.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, s: rr(.8, 1.25), ry: rr(0, 6), c: pick(['#5cc451', '#6fd15c', '#4fb544', '#82d65f']) }); }
  inst(root, G.trunk(), matLam(), trees.map(t0 => ({ ...t0, c: '#8a5a3a' })));
  inst(root, G.canopy(), matLam(), trees);
  const hb = batch();
  for (let k = 0; k < 16; k++) {
    const a = k / 16 * TAU + .1, d = rr(A.R + 34, A.R + 48), x = Math.cos(a) * d, z = Math.sin(a) * d, w = rr(7, 11), hh = rr(6, 10), ry = -a + Math.PI / 2;
    hb.add(G.box(), x, hh / 2, z, ry, [w, hh, w * .8], pick(['#fff3d6', '#ffd9c2', '#d9f0ff', '#e6ffd9', '#ffe0f0']));
    hb.add(G.cone4(), x, hh + 2, z, ry + Math.PI / 4, [w * .78, 4, w * .66], pick(['#ff6b4a', '#4a8cff', '#ff9f1c', '#22b35e']));
    hb.add(G.box(), x + Math.cos(a) * -.1, 1.4, z, ry, [1.6, 2.8, w * .82], '#8a5a3a');
  }
  const hm = new THREE.Mesh(hb.geometry(), matLamV()); hm.castShadow = true; root.add(hm);
  hillRing(ctx);
}

/* ---------- Neon Dome ---------- */
function buildDome(ctx) {
  const A = ctx.def, root = ctx.root;
  buildGround(ctx, { tex: groundTex('#191a2a', ['#22243a', '#15162a', '#2a2140'], 2, 1500, 160), a: '#ffffff', b: '#d8d0ff', size: 1600, seg: 24 });
  const ft = arenaTex((g, w, h) => {
    const c = w / 2; g.fillStyle = '#1c1a33'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1500, ['#232042', '#171530', '#2b2550'], 2);
    g.lineWidth = 3;
    for (let r = 40; r < c; r += 42) { g.strokeStyle = (r / 42) % 2 < 1 ? '#38e8ff' : '#ff3fd2'; g.globalAlpha = .55; g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke(); }
    g.lineWidth = 2; g.strokeStyle = '#8f7bff'; g.globalAlpha = .35;
    for (let k = 0; k < 24; k++) { const a = k * TAU / 24; g.beginPath(); g.moveTo(c + Math.cos(a) * 40, c + Math.sin(a) * 40); g.lineTo(c + Math.cos(a) * c, c + Math.sin(a) * c); g.stroke(); }
    g.globalAlpha = .9; g.lineWidth = 6; g.strokeStyle = '#ffd23f'; g.beginPath(); g.arc(c, c, 22, 0, TAU); g.stroke(); g.globalAlpha = 1;
  });
  arenaFloor(ctx, A, ft, { emissive: '#ffffff', emissiveMap: ft, emissiveIntensity: .55 });
  arenaWall(ctx, A, ['#2a2c4a', '#34305a']);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(A.R + .75, .16, 6, 160).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#38e8ff', toneMapped: false }));
  rail.position.y = 1.05; root.add(rail);
  // light pillars and a crown of arches overhead
  const b = batch(), gl = batch();
  for (const [x, z, r] of A.obs) {
    b.add(G.cyl(), x, 3.5, z, 0, [r, 7, r], '#2a2c4a'); b.add(G.cyl(), x, .2, z, 0, [r + .35, .4, r + .35], '#3a3466');
    for (const [y, col] of [[1.3, '#38e8ff'], [3.6, '#ff3fd2'], [5.9, '#38e8ff']]) gl.add(new THREE.TorusGeometry(1, .06, 6, 40), x, y, z, 0, r + .04, col, Math.PI / 2);
    gl.add(G.sphere(), x, 7.4, z, 0, .7, '#ffd23f');
  }
  for (let k = 0; k < 3; k++) gl.add(new THREE.TorusGeometry(1, .006, 4, 64, Math.PI), 0, 0, 0, k * Math.PI / 3, A.R + 1.5, k % 2 ? '#ff3fd2' : '#38e8ff');
  // a city of glowing towers far away
  for (let k = 0; k < 44; k++) {
    const a = k / 44 * TAU + rr(-.03, .03), d = rr(150, 260), w = rr(14, 30), hh = rr(30, 120), x = Math.cos(a) * d, z = Math.sin(a) * d;
    b.add(G.box(), x, hh / 2 - 1, z, -a, [w, hh, w], pick(['#1d1f3a', '#241f44', '#1a2540']));
    for (let j = 0; j < 3; j++) gl.add(G.box(), x - Math.cos(a) * (w / 2 + .1), hh * (.35 + j * .2), z - Math.sin(a) * (w / 2 + .1), -a, [.3, .5, w * .7], pick(['#38e8ff', '#ff3fd2', '#ffd23f', '#8f7bff']));
  }
  const m = new THREE.Mesh(b.geometry(), matLamV()); m.castShadow = m.receiveShadow = true; root.add(m);
  root.add(new THREE.Mesh(gl.geometry(), matGlowV()));
  ctx.update((dt, tt) => { rail.material.color.setHSL((.52 + .08 * Math.sin(tt * .8)) % 1, 1, .6); });
}

/* ---------- Snowball Fort ---------- */
function buildFort(ctx) {
  const A = ctx.def, root = ctx.root;
  buildGround(ctx, { tex: groundTex('#eef4fb', ['#dfe9f6', '#ffffff', '#d3e1f2'], 3, 2600, 200), a: '#ffffff', b: '#e3eefa', size: 1600, seg: 24 });
  arenaFloor(ctx, A, arenaTex((g, w, h) => {
    const c = w / 2; g.fillStyle = '#f1f6fc'; g.fillRect(0, 0, w, h); speckle(g, w, h, 2600, ['#e3edf8', '#ffffff', '#dbe7f5'], 3);
    g.strokeStyle = 'rgba(120,160,210,.25)'; g.lineWidth = 7;
    for (let k = 0; k < 7; k++) { const a = k * 1.3, r0 = 60 + k * 22; g.beginPath(); g.arc(c + Math.cos(a) * 30, c + Math.sin(a) * 30, r0, a, a + 2.2); g.stroke(); }
    g.strokeStyle = 'rgba(80,140,210,.5)'; g.lineWidth = 8; g.beginPath(); g.arc(c, c, c * .93, 0, TAU); g.stroke();
  }));
  // a soft bank of snow around the yard
  const b = batch(), rad = A.R + 1.1, n = Math.round(TAU * rad / 2.2);
  for (let k = 0; k < n; k++) { const a = k / n * TAU; b.add(G.sphereLo(), Math.cos(a) * rad, .2, Math.sin(a) * rad, rr(0, 6), [rr(1.6, 2.1), rr(1.1, 1.5), rr(1.6, 2.1)], k % 2 ? '#ffffff' : '#eef5ff'); }
  // four snow forts with flags
  const flags = ['#ff5a36', '#2f7bff', '#22b35e', '#ffd23f'];
  A.obs.slice(1).forEach(([x, z, r], k) => {
    b.add(G.cyl(), x, 1.2, z, 0, [r, 2.4, r], '#f4f8ff');
    for (let j = 0; j < 10; j++) { const a = j * TAU / 10; b.add(G.rbox(), x + Math.cos(a) * (r - .4), 2.75, z + Math.sin(a) * (r - .4), -a, [1.1, .9, .9], '#ffffff'); }
    b.add(G.cyl(), x, 4.4, z, 0, [.1, 4.2, .1], '#8a5a3a'); b.add(G.box(), x + .8, 5.9, z, 0, [1.5, .9, .08], flags[k]);
    for (let j = 0; j < 5; j++) { const a = j * 1.4 + k; b.add(G.sphere(), x + Math.cos(a) * (r + .9), .35, z + Math.sin(a) * (r + .9), 0, .42, '#ffffff'); }
  });
  // the snowman in the middle
  b.add(G.sphere(), 0, 2.1, 0, 0, [2.7, 2.3, 2.7], '#ffffff'); b.add(G.sphere(), 0, 4.9, 0, 0, 1.8, '#ffffff'); b.add(G.sphere(), 0, 7.1, 0, 0, 1.25, '#ffffff');
  b.add(G.cone(), 0, 7.1, 1.5, 0, [.22, 1.1, .22], '#ff8a2e', Math.PI / 2); b.add(G.cyl(), 0, 8.5, 0, 0, [.95, 1.2, .95], '#2b2f4a'); b.add(G.cyl(), 0, 7.95, 0, 0, [1.4, .12, 1.4], '#2b2f4a');
  b.add(G.torus(), 0, 6.15, 0, 0, [1.35, 1.35, 1.2], '#ff4f6a', Math.PI / 2);
  for (const sx of [-.42, .42]) b.add(G.sphere(), sx, 7.45, 1.1, 0, .14, '#1d2340');
  for (let j = 0; j < 3; j++) b.add(G.sphere(), 0, 4.6 + j * .5, 1.75 - j * .05, 0, .16, '#1d2340');
  const m = new THREE.Mesh(b.geometry(), matLamV()); m.castShadow = m.receiveShadow = true; root.add(m);
  // pine trees and mountains around
  const pines = [];
  for (let k = 0; k < 52; k++) { const a = k / 52 * TAU + rr(-.04, .04), d = rr(A.R + 7, A.R + 30); pines.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, s: rr(.9, 1.5), ry: rr(0, 6), c: pick(['#2f7d4f', '#3a8f5a', '#2a6e47']) }); }
  inst(root, G.pineTrunk(), matLam(), pines.map(p => ({ ...p, c: '#7a5236' })));
  inst(root, G.pine(), matLam(), pines.map(p => ({ ...p, y: 1.2 * p.s })));
  mountainRing(ctx);
}
