#!/usr/bin/env python3
"""Builds the tracks version of Pino Kart from the approved racing version plus src/*.js."""
import sys, re, os
HERE = os.path.dirname(os.path.abspath(__file__))
orig = open(sys.argv[1]).read()
out_path = sys.argv[2]
src = {k: open(os.path.join(HERE, 'src', k + '.js')).read() for k in ['core', 'tracks_a', 'tracks_b', 'tracks_c']}
s = orig

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        raise SystemExit('expected %d match(es), found %d for:\n%s' % (count, n, old[:300]))
    s = s.replace(old, new)

# ---------- head ----------
rep('<title>Pino Kart visual prototype</title>', '<title>Pino Kart racing demo: seven tracks</title>')
s = re.sub(r'(<meta name="claude:search" content=")[^"]*(")',
           r'\1A 3D cartoon kart racing game prototype built with Three.js. Pick one of seven original tracks (Pino Circuit, Sakura Town, Tropical Island, Snowy Village, Neon City, Jungle Adventure and Candy Kingdom), then race seven AI racers over three laps on Easy, Normal or Hard with drifting turbos, 14 power-ups, item boxes, boost pads, a minimap and best lap records, or drive freely.\2', s, count=1)

# ---------- CSS ----------
CSS = r'''
.panel.wide{width:min(980px,96vw)}
.tgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px;margin-top:4px;padding:4px}
.tcard{position:relative;display:flex;flex-direction:column;align-items:stretch;text-align:left;padding:0;border-radius:20px;background:#f5f7fc;overflow:hidden;min-height:0;box-shadow:0 2px 0 rgba(29,35,64,.1);transition:transform .2s cubic-bezier(.3,1.6,.5,1),box-shadow .2s ease}
.tcard canvas{display:block;width:100%;height:auto;aspect-ratio:16/10}
.tcard .tb{padding:8px 12px 12px;display:grid;gap:1px}
.tcard .tn{font-size:19px;line-height:1.1}
.tcard small{font-size:13px;color:#56607e;font-weight:500;line-height:1.25}
.tcard .best{font-weight:700;color:var(--ink)}
.tcard .chip{position:absolute;top:9px;left:9px;font-size:13px;line-height:1;padding:5px 10px;border-radius:999px;background:#fff;color:var(--dc);box-shadow:0 2px 6px rgba(0,0,0,.15)}
.tcard .tick{position:absolute;top:8px;right:8px;width:30px;height:30px;border-radius:50%;background:var(--accent);color:var(--ink);display:grid;place-items:center;font-size:17px;opacity:0;transform:scale(.3);transition:opacity .2s,transform .25s cubic-bezier(.3,1.8,.5,1)}
.tcard:hover{transform:translateY(-3px);box-shadow:0 10px 22px rgba(20,40,90,.18)}
.tcard.on{background:#fff6dc;box-shadow:0 0 0 4px var(--accent),0 12px 26px rgba(20,40,90,.25);transform:translateY(-4px) scale(1.025)}
.tcard.on .tick{opacity:1;transform:scale(1)}
.tcard.on canvas{animation:tpop .5s ease-out}
@keyframes tpop{0%{filter:brightness(1)}35%{filter:brightness(1.18)}100%{filter:brightness(1)}}
.trk{display:flex;align-items:center;gap:12px;background:#f5f7fc;border-radius:16px;padding:8px;margin:0 0 12px}
.trk canvas{width:104px;height:65px;border-radius:10px;flex:none}
.trk div{flex:1;min-width:0}
.trk b{display:block;font-size:19px;line-height:1.1}
.trk small{display:block;font-size:13px;color:#56607e}
.trk button{background:#fff;flex:none}
@media (max-width:600px){.tgrid{grid-template-columns:repeat(2,1fr);gap:8px}.tcard .tn{font-size:16px}.tcard small{font-size:12px}.tcard .tag{display:none}.trk canvas{width:80px;height:50px}}
@media (prefers-reduced-motion:reduce){.tcard,.tcard .tick{transition:none}.tcard.on canvas{animation:none}.tcard:hover,.tcard.on{transform:none}}
'''
rep('</style>\n<script type="importmap">', CSS.strip('\n') + '\n</style>\n<script type="importmap">')

# ---------- HTML ----------
rep('<button id="itemsBtn" title="Pick any item to try (I)">Items</button>\n</div>',
    '<button id="itemsBtn" title="Pick any item to try (I)">Items</button>\n  <button id="trackBtn" title="Choose another track (T)" hidden>Track</button>\n</div>')
rep('<h2 id="rmTitle">Race</h2><p>Three laps around the circuit against seven racers. You start at the back of the grid.</p>',
    '<h2 id="rmTitle">Race</h2><p id="rmDesc">Three laps around the circuit against seven racers. You start at the back of the grid.</p>\n'
    '  <div class="trk" id="rmTrack"><canvas id="rmThumb" width="208" height="130" aria-hidden="true"></canvas><div><b id="rmTName">Pino Circuit</b><small id="rmTInfo"></small></div><button type="button" id="rmTBtn">Change track</button></div>')
rep('<div class="panel" id="results" role="dialog"',
    '<div class="panel wide" id="trackMenu" role="dialog" aria-labelledby="tmTitle" hidden>\n'
    '  <h2 id="tmTitle">Choose a track</h2><p id="tmSub">Seven worlds to race in. Your best lap on each one is saved on this device only.</p>\n'
    '  <div class="tgrid" id="tGrid" role="radiogroup" aria-label="Tracks"></div>\n'
    '  <div class="row"><button type="button" class="go" id="tmGo">Next: choose difficulty</button><button type="button" id="tmBack">Back</button></div>\n'
    '</div>\n<div class="panel" id="results" role="dialog"')
rep('<ol class="res" id="resList"></ol>', '<ol class="res" id="resList"></ol>\n  <p class="tip" id="resBest"></p>')

# ---------- sky: stars at night, and a switch for the sun's glare ----------
rep("const sunDir = SUN_OFF.clone().normalize();",
    "const sunDir = SUN_OFF.clone().normalize();\nconst SKY = { stars: { value: 0 }, glare: { value: 1 } };")
rep("uniforms: { top: { value: SKY_TOP }, hor: { value: HORIZON }, sunDir: { value: sunDir } },",
    "uniforms: { top: { value: SKY_TOP }, hor: { value: HORIZON }, sunDir: { value: sunDir }, stars: SKY.stars, glare: SKY.glare },")
rep("fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; varying vec3 vW;",
    "fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform float stars; uniform float glare; varying vec3 vW;")
rep("c += vec3(1.0,0.86,0.6) * (pow(s, 24.0)*0.35 + pow(s, 600.0)*1.2);",
    "c += vec3(1.0,0.86,0.6) * (pow(s, 24.0)*0.35 + pow(s, 600.0)*1.2) * glare;\n"
    "      if (stars > 0.0) { vec3 q = floor(d * 240.0); float r = fract(sin(dot(q, vec3(12.9898, 78.233, 45.164))) * 43758.5453);\n"
    "        c += vec3(0.85, 0.9, 1.0) * step(0.996, r) * smoothstep(0.02, 0.3, d.y) * stars * (0.5 + 0.5 * fract(r * 91.7)); }")
rep("clouds.frustumCulled = false;\nscene.add(clouds);",
    "clouds.frustumCulled = false;\nscene.add(clouds);\nconst MEADOW_SEED = seed; // the approved circuit's scenery uses the random numbers from here on")

# ---------- replace the single built-in track with the track system ----------
a = s.index('/* ---------- ground, hills, mountains ---------- */')
b = s.index('/* =========================================================\n   KART')
old = s[a:b]
pm = re.search(r"const padTex = canvasTex\(128, 128, \(g, w, h\) => \{.*?\}, \{ repeat: \[1, 2\] \}\);\n", old, re.S)
assert pm, 'padTex not found'
core = src['core'].replace("const SKY = { stars: { value: 0 }, glare: { value: 1 } };\n", "")
assert 'const SKY' not in core
block = ('/* =========================================================\n'
         '   TRACKS: seven worlds. Only the selected one is built; switching disposes the old one.\n'
         '   ========================================================= */\n'
         '/* ---------- boost pad texture (shared by every track) ---------- */\n' + pm.group(0) + '\n' +
         core + '\n' + src['tracks_a'] + '\n' + src['tracks_b'] + '\n' + src['tracks_c'] + '\n')
s = s[:a] + block + s[b:]

# ---------- kart state: ice sliding and the shortcut ----------
rep("pads: 0, stall: 0, gas: false, offroad: false });\nconst K = newKart();",
    "pads: 0, stall: 0, gas: false, offroad: false, mv: 0, slip: 0, sc: false, scK: 0, onIce: false });\nconst K = newKart();")
rep("s.pos.copy(P[i]).addScaledVector(S[i], lat); s.heading = Math.atan2(T[i].x, T[i].z); s.speed = 0; s.steer = 0; s.accel = 0;",
    "s.pos.copy(P[i]).addScaledVector(S[i], lat); s.heading = s.mv = Math.atan2(T[i].x, T[i].z); s.speed = 0; s.steer = 0; s.accel = 0; s.slip = 0; s.sc = false;")
rep("K.prog = D[N - 10] - LEN; placeAt(N - 12);", "K.prog = D[N - 10] - LEN; placeAt(N - 12); K.lapProg0 = K.prog;")
rep("K.lapStart = t; K.lapHW = Math.floor(K.prog / LEN); canvas.focus({ preventScroll: true });",
    "K.lapStart = t; K.lapHW = Math.floor(K.prog / LEN); K.lapProg0 = K.prog; canvas.focus({ preventScroll: true });")
rep("  $('hud').hidden = m !== 'drive';\n", "  $('hud').hidden = m !== 'drive'; $('trackBtn').hidden = m !== 'drive';\n")

# quality: per-track detail and light
rep("  flowers.visible = q === 'high';\n  scene.environmentIntensity = q === 'high' ? .6 : .75;",
    "  setDetail();\n  scene.environmentIntensity = q === 'high' ? ENV_I[0] : ENV_I[1];")

# physics
rep("""  const lat = tmp.subVectors(s.pos, P[i]).dot(S[i]);
  const offroad = s.offroad = Math.abs(lat) > W / 2 + 1.5 && F.rocket <= 0 && F.rainbow <= 0, top = offroad ? 13 : MAXS;""",
"""  const lat = tmp.subVectors(s.pos, P[i]).dot(S[i]);
  const offroad = s.offroad = Math.abs(lat) > W / 2 + 1.5 && !s.sc && F.rocket <= 0 && F.rainbow <= 0, top = offroad ? 13 : MAXS;
  // icy road (Snowy Village): less grip, slower to speed up and to stop
  const ice = SURF[i] === 1 && !s.sc && Math.abs(lat) < W / 2 + 1.5;
  if (ice && !s.onIce && r.isPlayer && mode !== 'preview') pop('Icy road!', '#38b6ff');
  s.onIce = ice;""")
rep("else if (gas) s.speed += (s.speed < 0 ? 26 : 15 * Math.max(0, 1 - Math.max(0, s.speed) / (top + 4))) * dt;\n  else if (brake) s.speed -= (s.speed > 0 ? 28 : 9) * dt;",
    "else if (gas) s.speed += (s.speed < 0 ? 26 : 15 * Math.max(0, 1 - Math.max(0, s.speed) / (top + 4))) * dt * (ice ? .7 : 1);\n  else if (brake) s.speed -= (s.speed > 0 ? 28 : 9) * dt * (ice ? .55 : 1);")
rep("if (F.rocket > 0) { const ai = (i + 16) % N; s.heading += wrapA(Math.atan2(P[ai].x - s.pos.x, P[ai].z - s.pos.z) - s.heading) * Math.min(1, dt * 5); }\n  const fw = tmp2.set(Math.sin(s.heading), 0, Math.cos(s.heading));\n  s.pos.addScaledVector(fw, s.speed * dt);",
    "if (F.rocket > 0) { const tp = s.sc && SC ? SC.pts[Math.min(SC.M, s.scK + 10)] : P[(i + 16) % N]; s.heading += wrapA(Math.atan2(tp.x - s.pos.x, tp.z - s.pos.z) - s.heading) * Math.min(1, dt * 5); }\n"
    "  // on ice the kart keeps sliding the way it was going and only slowly follows where it points\n"
    "  if (ice) { s.mv += wrapA(s.heading - s.mv) * Math.min(1, dt * 1.8); s.slip = .6; }\n"
    "  else if (s.slip > 0) { s.slip -= dt; s.mv += wrapA(s.heading - s.mv) * Math.min(1, dt * 6); }\n"
    "  else s.mv = s.heading;\n"
    "  const fw = tmp2.set(Math.sin(s.heading), 0, Math.cos(s.heading));\n"
    "  s.pos.x += Math.sin(s.mv) * s.speed * dt; s.pos.z += Math.cos(s.mv) * s.speed * dt;")
rep("""function keepOnTrack(s, dt) {
  const j = nearestIdx(s.pos.x, s.pos.z, s.idx, 8), lat2 = tmp.subVectors(s.pos, P[j]).dot(S[j]), lim = W / 2 + 2.6;
  if (Math.abs(lat2) > lim) {""",
"""function keepOnTrack(s, dt) {
  if (SC && shortcutStep(s, dt)) return;
  const j = nearestIdx(s.pos.x, s.pos.z, s.idx, 8), lat2 = tmp.subVectors(s.pos, P[j]).dot(S[j]), lim = W / 2 + 2.6;
  if (Math.abs(lat2) > lim) {""")
rep("""    const th = Math.atan2(T[j].x, T[j].z) + (s.speed < 0 ? Math.PI : 0);
    s.heading += wrapA(th - s.heading) * Math.min(1, dt * 3);
  }
  const ni = nearestIdx(s.pos.x, s.pos.z, s.idx), dd = wrapD(D[ni] - D[s.idx]);
  if (Math.abs(dd) < 40) s.prog += dd;
  s.idx = ni;
}""",
"""    const th = Math.atan2(T[j].x, T[j].z) + (s.speed < 0 ? Math.PI : 0);
    s.heading += wrapA(th - s.heading) * Math.min(1, dt * 3); s.mv += wrapA(th - s.mv) * Math.min(1, dt * 3);
  }
  const ni = nearestIdx(s.pos.x, s.pos.z, s.idx), dd = wrapD(D[ni] - D[s.idx]);
  if (Math.abs(dd) < 40) s.prog += dd;
  s.idx = ni;
}
// the Jungle shortcut: its own side walls, and race progress taken from the matching part of the main road
function shortcutStep(s, dt) {
  const near = i => Math.abs(wrapD(D[i] - D[SC.i0])) < 45 || Math.abs(wrapD(D[i] - D[SC.i1])) < 45;
  if (!s.sc) {
    const j = nearestIdx(s.pos.x, s.pos.z, s.idx, 8), lat = tmp.subVectors(s.pos, P[j]).dot(S[j]);
    if (Math.abs(lat) <= W / 2 + 1.5 || !near(j)) return false;
    const o = onShortcut(s.pos.x, s.pos.z, .5); if (!o) return false;
    s.sc = true; s.scK = o.k;
  }
  const o = onShortcut(s.pos.x, s.pos.z, 60), [mi, md] = nearestFast(s.pos.x, s.pos.z, 40);
  // back on the main road at either end
  if (!o || (mi >= 0 && md < W / 2 + 1 && near(mi) && (o.k > SC.M * .7 || o.k < SC.M * .3))) {
    s.sc = false;
    if (mi >= 0) { const dd = wrapD(D[mi] - D[s.idx]); if (Math.abs(dd) < 40) s.prog += dd; s.idx = mi; }
    return false;
  }
  s.scK = o.k;
  const lim2 = SC.w / 2 + 1.2;
  if (Math.abs(o.lat) > lim2 && md > W / 2 + 2.6) {
    s.pos.addScaledVector(SC.side[o.k], -(Math.abs(o.lat) - lim2) * Math.sign(o.lat));
    s.speed *= 1 - Math.min(.9, 2.5 * dt);
    const th = Math.atan2(SC.tan[o.k].x, SC.tan[o.k].z) + (s.speed < 0 ? Math.PI : 0);
    s.heading += wrapA(th - s.heading) * Math.min(1, dt * 3); s.mv += wrapA(th - s.mv) * Math.min(1, dt * 3);
  }
  const mapI = Math.round(SC.map[o.k]) % N, dd = wrapD(D[mapI] - D[s.idx]);
  if (Math.abs(dd) < 40) s.prog += dd;
  s.idx = mapI;
  return true;
}""")

# free drive: lap records per track (only full laps count)
rep("""    K.lapHW = hw; const lt = t - K.lapStart; K.best = K.best ? Math.min(K.best, lt) : lt; K.lap++; K.lapStart = t;
    toast('Lap time ' + fmt(lt) + (K.best === lt ? ' · best!' : '')); SFX.play('lap');""",
"""    K.lapHW = hw; const lt = t - K.lapStart, full = K.prog - K.lapProg0 > LEN - 30; K.lapStart = t; K.lapProg0 = K.prog;
    if (full) {
      K.best = K.best ? Math.min(K.best, lt) : lt; K.lap++;
      const rec = saveBest(TR.id, lt);
      toast('Lap time ' + fmt(lt) + (rec ? ' · new best lap on ' + TR.name + '!' : K.best === lt ? ' · best!' : '')); SFX.play('lap');
    } else toast('Lap timer started. Drive a full lap of ' + TR.name + ' to set a best lap.');""")

# items
rep("const TAU = Math.PI * 2, SEG = LEN / N, ROCKET_TOP = 46,", "const TAU = Math.PI * 2, ROCKET_TOP = 46,")
rep("""const BOX_LAT = [-4.5, -1.5, 1.5, 4.5], boxes = [];
for (const f of [.12, .38, .62, .86]) {
  let i = Math.round(f * N);
  for (let k = 0; k < 20 && pads.some(p => { const d = Math.abs(p.i - i); return Math.min(d, N - d) < 26; }); k++) i = (i + 9) % N;
  for (const lat of BOX_LAT) boxes.push({ i, p: P[i].clone().addScaledVector(S[i], lat), state: 'up', t: 0, spawn: 1 });
}""",
"""const BOX_LAT = [-4.5, -1.5, 1.5, 4.5], boxes = [];
for (let n = 0; n < 16; n++) boxes.push({ i: 0, p: new V3(), state: 'up', t: 0, spawn: 1 });
function placeBoxes() { // four rows of boxes, kept away from the boost pads (called again for each track)
  let n = 0;
  for (const f of [.12, .38, .62, .86]) {
    let i = Math.round(f * N);
    for (let k = 0; k < 20 && pads.some(p => { const d = Math.abs(p.i - i); return Math.min(d, N - d) < 26; }); k++) i = (i + 9) % N;
    for (const lat of BOX_LAT) { const b = boxes[n++]; b.i = i; b.p.copy(P[i]).addScaledVector(S[i], lat); b.state = 'up'; b.t = 0; b.spawn = 1; }
  }
}
placeBoxes();""")
rep("""function wallBounce(o) {
  o.idx = nearestIdx(o.p.x, o.p.z, o.idx, 10);""", """function wallBounce(o) {
  o.idx = nearestIdx(o.p.x, o.p.z, o.idx, 10);
  if (SC && onShortcut(o.p.x, o.p.z, 1)) return false; // items fly along the shortcut too""")

# race
rep("const RACE_LAPS = 3, CP = 8, CP_LEN = LEN / CP, VTOP =", "let CP_LEN = LEN / 8;\nconst RACE_LAPS = 3, CP = 8, VTOP =")
rep("for (let i = 0; i < N; i++) { const a = Math.abs(k1[i]); vn[i] = Math.min(MAXS, 1.9 * .9 / (a * .85 + .019 * .9)); vd[i] = Math.min(MAXS, 1.65 / Math.max(a, 1e-3)); }",
    "for (let i = 0; i < N; i++) { const a = Math.abs(k1[i]); vn[i] = Math.min(MAXS, 1.9 * .9 / (a * .85 + .019 * .9)); vd[i] = Math.min(MAXS, 1.65 / Math.max(a, 1e-3)); }\n"
    "  for (let i = 0; i < N; i++) if (SURF[i]) { vn[i] *= .8; vd[i] *= .8; } // careful on ice")
rep("s.idx = trackAt(u, pos, lat); s.prog = u; s.heading = Math.atan2(T[s.idx].x, T[s.idx].z);",
    "s.idx = trackAt(u, pos, lat); s.prog = u; s.heading = s.mv = Math.atan2(T[s.idx].x, T[s.idx].z);")
rep("Object.assign(r, { cp: -1, done: false, finish: 0, lapTimes: [], lapT0: 0 });",
    "Object.assign(r, { cp: -1, done: false, finish: 0, lapTimes: [], lapT0: 0, newBest: false });")
rep("  $('raceMenu').hidden = st !== 'menu'; $('results').hidden = st !== 'results';",
    "  $('raceMenu').hidden = st !== 'menu' || trackUI.open; $('results').hidden = st !== 'results'; $('trackBtn').hidden = true;")
rep("""function showMenu() {
  setupGrid(); race.state = 'menu'; raceUI('menu'); stopConfetti(); SFX.engineOff();
  camera.fov = 50; camera.updateProjectionMatrix();
  setTimeout(() => { if (race.state === 'menu') $('startRace').focus({ preventScroll: true }); }, 50);
}
function beginRace() {
  setupGrid();""",
"""function showMenu(pick) {
  setupGrid(); race.state = 'menu'; raceUI('menu'); stopConfetti(); SFX.engineOff();
  camera.fov = 50; camera.updateProjectionMatrix();
  if (pick) { openTracks('race'); return; }
  renderTrackSummary();
  setTimeout(() => { if (race.state === 'menu' && !trackUI.open) $('startRace').focus({ preventScroll: true }); }, 50);
}
function beginRace() {
  if (trackUI.open) { trackUI.open = false; $('trackMenu').hidden = true; }
  setupGrid();""")
rep("""  race.state = 'off'; clearAI(); stopConfetti(); SFX.engineOff(); camOverride = false;""",
    """  race.state = 'off'; clearAI(); stopConfetti(); SFX.engineOff(); camOverride = false;
  if (trackUI.open) { trackUI.open = false; $('trackMenu').hidden = true; }""")
rep("  if (m === 'race') showMenu();\n", "  if (m === 'race') showMenu(true);\n")

# AI: take the Jungle shortcut sometimes (more often on Hard), and follow it once on it
rep("""  const tx = P[ti].x + S[ti].x * a.lat - s.pos.x, tz = P[ti].z + S[ti].z * a.lat - s.pos.z, dist = Math.hypot(tx, tz);""",
"""  let tx = P[ti].x + S[ti].x * a.lat - s.pos.x, tz = P[ti].z + S[ti].z * a.lat - s.pos.z, dist = Math.hypot(tx, tz), scDrive = false;
  if (SC) {
    const lapN = Math.floor(s.prog / LEN);
    if (a.scLap !== lapN) { a.scLap = lapN; a.takeSC = r.isPlayer ? !!race.forceSC : Math.random() < ({ easy: 0, normal: .3, hard: .65 })[race.diff] * (.6 + .4 * ch.aggro); }
    let tp = null;
    if (s.sc) tp = SC.pts[Math.min(SC.M, s.scK + 6 + Math.round(Math.max(0, s.speed) * .22))];
    else if (a.takeSC) {
      const toEntry = (SC.i0 - i + N) % N, past = (i - SC.i0 + N) % N;
      if (toEntry > 0 && toEntry < 45) { // line up on the shortcut's side of the road and slow down for the turn in
        const sg = Math.sign((SC.pts[20].x - P[SC.i0].x) * S[SC.i0].x + (SC.pts[20].z - P[SC.i0].z) * S[SC.i0].z) || 1;
        a.lat += (sg * (W / 2 - 1.2) - a.lat) * Math.min(1, dt * 8); scDrive = 'prep';
        tx = P[ti].x + S[ti].x * a.lat - s.pos.x; tz = P[ti].z + S[ti].z * a.lat - s.pos.z; dist = Math.hypot(tx, tz);
      } else if (past < 30) { const o = onShortcut(s.pos.x, s.pos.z, 8); if (o && o.k < SC.M * .5) tp = SC.pts[Math.min(SC.M, o.k + 12)]; }
    }
    if (tp) { tx = tp.x - s.pos.x; tz = tp.z - s.pos.z; dist = Math.hypot(tx, tz); scDrive = true; }
  }""")
rep("""  if (s.drift && wantDrift) c.steer = THREE.MathUtils.clamp(s.drift * (omega * s.drift - 1.2) / .6, -1, 1);""",
"""  if (scDrive === true) wantDrift = false;
  if (s.drift && wantDrift) c.steer = THREE.MathUtils.clamp(s.drift * (omega * s.drift - 1.2) / .6, -1, 1);""")
rep("""  if (Math.abs(err) > 1.2) vt = Math.min(vt, 9);""",
"""  if (scDrive === true) vt = Math.min(VTOP * df.cap * ch.pace * a.ease, 26); else if (scDrive) vt = Math.min(vt, 22);
  if (Math.abs(err) > 1.2) vt = Math.min(vt, 9);
  if (scDrive && s.speed > vt + 2.5 && !s.drift) { c.gas = false; c.brake = true; return c; }""")

# laps: best lap per track, saved in this browser only
rep("const lap = r.cp / CP, lt = race.time - r.lapT0; r.lapTimes.push(lt); r.lapT0 = race.time;",
    "const lap = r.cp / CP, lt = race.time - r.lapT0; r.lapTimes.push(lt); r.lapT0 = race.time;\n"
    "      if (r.isPlayer && !race.autoplay && saveBest(TR.id, lt)) r.newBest = true;")
rep("""  $('resSub').textContent = DIFF[race.diff].label + ' race · your time '""", """  $('resSub').textContent = DIFF[race.diff].label + ' race on ' + TR.name + ' · your time '""")
rep("""  Host.call('reportRaceResult', Object.freeze({ practice: true, place: mine, time: +player.finish.toFixed(2), difficulty: race.diff, laps: RACE_LAPS, coins: player.coins }));""",
"""  const rec = bestLaps()[TR.id];
  $('resBest').textContent = player.newBest ? 'New best lap on ' + TR.name + ': ' + fmt(rec) + '!' : rec ? 'Best lap on ' + TR.name + ': ' + fmt(rec) : '';
  Host.call('reportRaceResult', Object.freeze({ practice: true, track: TR.id, place: mine, time: +player.finish.toFixed(2), difficulty: race.diff, laps: RACE_LAPS, coins: player.coins }));""")

# coins: placed again for each track, plus a trail of coins along the Jungle shortcut
rep("""const trackCoins = [];
{
  for (const f of [.045, .2, .3, .47, .55, .71, .79, .94]) {
    let i = Math.round(f * N);
    for (let k = 0; k < 20 && pads.some(p => { const d = Math.abs(p.i - i); return Math.min(d, N - d) < 22; }); k++) i = (i + 7) % N;
    const lat = [-3.5, 0, 3.5][trackCoins.length % 3];
    for (let n = 0; n < 5; n++) { const j = (i + n * 5) % N; trackCoins.push({ p: P[j].clone().addScaledVector(S[j], lat).setY(1), gone: 0 }); }
  }
}
const coinMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(.5, .5, .14, 20).rotateX(Math.PI / 2), IMAT.gold, trackCoins.length);""",
"""const trackCoins = [];
function placeCoins() {
  trackCoins.length = 0;
  for (const f of [.045, .2, .3, .47, .55, .71, .79, .94]) {
    let i = Math.round(f * N);
    for (let k = 0; k < 20 && pads.some(p => { const d = Math.abs(p.i - i); return Math.min(d, N - d) < 22; }); k++) i = (i + 7) % N;
    const lat = [-3.5, 0, 3.5][trackCoins.length % 3];
    for (let n = 0; n < 5; n++) { const j = (i + n * 5) % N; trackCoins.push({ p: P[j].clone().addScaledVector(S[j], lat).setY(1), gone: 0 }); }
  }
  if (SC) for (let n = 0; n < 5; n++) trackCoins.push({ p: SC.pts[Math.round(SC.M * (.35 + n * .07))].clone().setY(1), gone: 0 });
}
placeCoins();
const coinMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(.5, .5, .14, 20).rotateX(Math.PI / 2), IMAT.gold, 45);
coinMesh.count = trackCoins.length;""")

# minimap: draw the shortcut too
rep("""    const p0 = P[0], s0 = S[0]; b.strokeStyle = '#ffffff'; b.lineWidth = 6;""",
"""    if (SC) { b.beginPath(); SC.pts.forEach((p, k) => k ? b.lineTo(p.x * miniK + miniX, p.z * miniK + miniZ) : b.moveTo(p.x * miniK + miniX, p.z * miniK + miniZ)); b.strokeStyle = '#ffffff'; b.lineWidth = 16; b.stroke(); b.strokeStyle = '#a4825a'; b.lineWidth = 9; b.setLineDash([10, 7]); b.stroke(); b.setLineDash([]); }
    const p0 = P[0], s0 = S[0]; b.strokeStyle = '#ffffff'; b.lineWidth = 6;""")

# track selection menu, loading a track, best laps
MENU = r'''
/* ---------- tracks: choosing, loading and best laps ---------- */
const BEST_KEY = 'pinoKart.bestLaps.v1', TRACK_KEY = 'pinoKart.track';
function bestLaps() { try { const b = JSON.parse(localStorage.getItem(BEST_KEY)); return b && typeof b === 'object' ? b : {}; } catch (e) { return {}; } }
function saveBest(id, secs) { // best laps stay in this browser only; nothing is sent anywhere
  if (!(secs > 5) || !TRACKS.some(d => d.id === id)) return false;
  const b = bestLaps(); if (b[id] && b[id] <= secs) return false;
  b[id] = +secs.toFixed(3); try { localStorage.setItem(BEST_KEY, JSON.stringify(b)); } catch (e) {}
  return true;
}
function savedTrack() { try { const id = localStorage.getItem(TRACK_KEY); return TRACKS.some(d => d.id === id) ? id : 'circuit'; } catch (e) { return 'circuit'; } }
function loadTrack(id) {
  const def = TRACKS.find(d => d.id === id) || TRACKS[0];
  for (const o of live) release(o); live.length = 0; clearFx();
  buildTrack(def);
  PLAN = null; miniBase = null; CP_LEN = LEN / CP;
  placeBoxes(); placeCoins(); coinMesh.count = trackCoins.length;
  K.idx = N - 10; K.prog = D[N - 10] - LEN; placeAt(N - 12);
  K.lap = 1; K.best = 0; K.lapStart = t; K.lapHW = Math.floor(K.prog / LEN); K.lapProg0 = K.prog;
  if (mode === 'race' && race.state !== 'off') setupGrid();
  else if (mode === 'drive' || mode === 'preview') setMode(mode);
  try { localStorage.setItem(TRACK_KEY, def.id); } catch (e) {}
  return def;
}
const trackUI = { open: false, purpose: 'race', sel: 'circuit' };
const DIFF_COL = { Easy: '#1f9d55', Normal: '#c77700', Hard: '#e0452b' };
function trackMeta(def) {
  if (!def.meta) { const r = makePath(def); def.meta = { len: r.LEN, pts: r.P.filter((_, k) => k % 4 === 0).map(p => [p.x, p.z]) }; }
  return def.meta;
}
function drawTrackThumb(cv, def) {
  const g = cv.getContext('2d'), w = cv.width, h = cv.height, m = trackMeta(def);
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, def.card[0]); gr.addColorStop(1, def.card[1]);
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.16)'; for (let k = 0; k < 24; k++) { g.beginPath(); g.arc((k * 97 + 13) % w, (k * 53 + 7) % h, w * (.012 + (k % 4) * .01), 0, 7); g.fill(); }
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of m.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const pad = w * .09, k = Math.min((w - pad * 2) / (x1 - x0), (h - pad * 2) / (z1 - z0)), ox = (w - (x1 - x0) * k) / 2 - x0 * k, oz = (h - (z1 - z0) * k) / 2 - z0 * k;
  const path = () => { g.beginPath(); m.pts.forEach(([x, z], i) => i ? g.lineTo(x * k + ox, z * k + oz) : g.moveTo(x * k + ox, z * k + oz)); g.closePath(); };
  const lw = w / 320;
  g.lineJoin = 'round'; path(); g.strokeStyle = 'rgba(20,30,60,.22)'; g.lineWidth = 15 * lw; g.stroke();
  path(); g.strokeStyle = '#ffffff'; g.lineWidth = 11 * lw; g.stroke();
  path(); g.strokeStyle = def.ink; g.lineWidth = 5.5 * lw; g.stroke();
  const [sx, sz] = m.pts[0]; g.beginPath(); g.arc(sx * k + ox, sz * k + oz, 7 * lw, 0, 7); g.fillStyle = '#ffd23f'; g.fill(); g.lineWidth = 3 * lw; g.strokeStyle = '#1d2340'; g.stroke();
}
const trackInfo = (def, best) => def.diff + ' · ' + Math.round(trackMeta(def).len) + ' m · ' + (best ? 'best lap ' + fmt(best) : 'no best lap yet');
function renderTrackSummary() {
  if (!TR) return;
  drawTrackThumb($('rmThumb'), TR);
  $('rmTName').textContent = TR.name; $('rmTInfo').textContent = trackInfo(TR, bestLaps()[TR.id]);
  $('rmDesc').textContent = 'Three laps of ' + TR.name + ' against seven racers. You start at the back of the grid.';
}
function renderTrackCards() {
  const best = bestLaps(), grid = $('tGrid'); grid.innerHTML = '';
  for (const def of TRACKS) {
    const b = document.createElement('button'), len = Math.round(trackMeta(def).len), bl = best[def.id];
    b.type = 'button'; b.className = 'tcard'; b.dataset.id = def.id; b.setAttribute('role', 'radio'); b.style.setProperty('--dc', DIFF_COL[def.diff]);
    b.innerHTML = '<canvas width="320" height="200" aria-hidden="true"></canvas><span class="chip">' + def.diff + '</span><span class="tick" aria-hidden="true">✓</span>' +
      '<span class="tb"><b class="tn">' + def.name + '</b><small>' + len + ' m · ' + RACE_LAPS + ' laps</small><small class="best">' + (bl ? 'Best lap ' + fmt(bl) : 'No best lap yet') + '</small><small class="tag">' + def.tag + '</small></span>';
    b.setAttribute('aria-label', def.name + ', ' + def.diff + ', ' + len + ' metres, ' + (bl ? 'best lap ' + fmt(bl) : 'no best lap yet') + '. ' + def.tag);
    drawTrackThumb(b.querySelector('canvas'), def);
    b.onclick = () => pickTrack(def.id, true);
    b.ondblclick = () => { pickTrack(def.id); confirmTrack(); };
    grid.appendChild(b);
  }
  pickTrack(trackUI.sel);
}
function pickTrack(id, focus) {
  trackUI.sel = id;
  for (const c of document.querySelectorAll('.tcard')) {
    const on = c.dataset.id === id; c.classList.toggle('on', on); c.setAttribute('aria-checked', on); c.tabIndex = on ? 0 : -1;
    if (on && focus) c.focus({ preventScroll: true });
    if (on && c.scrollIntoView) c.scrollIntoView({ block: 'nearest' });
  }
  const def = TRACKS.find(d => d.id === id);
  $('tmGo').textContent = trackUI.purpose === 'race' ? 'Next: choose difficulty' : 'Drive on ' + def.name;
}
function openTracks(purpose) {
  trackUI.open = true; trackUI.purpose = purpose; trackUI.sel = TR ? TR.id : 'circuit';
  for (const k in input) input[k] = false;
  $('raceMenu').hidden = true; $('trackMenu').hidden = false;
  $('tmBack').textContent = purpose === 'race' ? 'Back' : 'Cancel';
  $('tmSub').textContent = purpose === 'race' ? 'Pick where to race. Your best lap on each track is saved on this device only.' : 'Pick a track to drive on. Your best lap on each track is saved on this device only.';
  if (purpose === 'drive') { $('hud').hidden = $('ihud').hidden = $('touch').hidden = true; K.speed = 0; }
  renderTrackCards();
  setTimeout(() => { const c = document.querySelector('.tcard.on'); if (c && trackUI.open) c.focus({ preventScroll: true }); }, 50);
}
function closeTracks() {
  if (!trackUI.open) return;
  trackUI.open = false; $('trackMenu').hidden = true;
  if (mode === 'race' && race.state === 'menu') { raceUI('menu'); renderTrackSummary(); setTimeout(() => $('startRace').focus({ preventScroll: true }), 50); }
  else if (mode === 'drive') { $('hud').hidden = false; $('ihud').hidden = false; $('touch').hidden = !isTouch; canvas.focus({ preventScroll: true }); }
}
function showLoading(msg, fn) {
  const el = $('loading'); $('loadMsg').textContent = msg;
  el.style.transition = 'none'; el.classList.remove('done'); void el.offsetWidth; el.style.transition = '';
  setTimeout(() => { try { fn(); } finally { requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('done'))); } }, 60);
}
function confirmTrack() {
  const id = trackUI.sel;
  if (TR && id === TR.id) { closeTracks(); return; }
  const def = TRACKS.find(d => d.id === id);
  showLoading('Building ' + def.name + '…', () => { loadTrack(id); closeTracks(); toast(def.name + ' is ready'); });
}
$('tmGo').onclick = () => confirmTrack();
$('tmBack').onclick = () => closeTracks();
$('rmTBtn').onclick = () => openTracks('race');
$('trackBtn').onclick = () => { if (mode === 'drive') openTracks('drive'); };
$('tGrid').addEventListener('keydown', e => {
  const i = TRACKS.findIndex(d => d.id === trackUI.sel), cols = Math.max(1, Math.round($('tGrid').clientWidth / 212));
  const mv = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.code];
  if (mv !== undefined) { pickTrack(TRACKS[Math.max(0, Math.min(TRACKS.length - 1, i + mv))].id, true); e.preventDefault(); e.stopPropagation(); }
  else if (e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); confirmTrack(); }
});
on(window, 'keydown', e => {
  if (e.code === 'Escape' && trackUI.open) { closeTracks(); e.preventDefault(); }
  if (e.code === 'KeyT' && mode === 'drive' && !trackUI.open && !e.repeat) { openTracks('drive'); e.preventDefault(); }
});
'''
rep("""/* ---------- race menu ---------- */""", MENU.strip('\n') + "\n\n/* ---------- race menu ---------- */")

# API
rep("version: '0.4.0-ai-racing',", "version: '0.5.0-tracks',")
rep("""  startRace: (difficulty = 'normal') => { if (!DIFF[difficulty]) throw new RangeError('difficulty must be easy, normal or hard'); setMode('race'); setDiff(difficulty); beginRace(); },""",
"""  startRace: (difficulty = 'normal', track) => {
    if (!DIFF[difficulty]) throw new RangeError('difficulty must be easy, normal or hard');
    if (track !== undefined && !TRACKS.some(d => d.id === track)) throw new RangeError('track must be one of: ' + TRACKS.map(d => d.id).join(', '));
    if (track && track !== TR.id) loadTrack(track);
    setMode('race'); setDiff(difficulty); beginRace();
  },
  get tracks() { return TRACKS.map(d => Object.freeze({ id: d.id, name: d.name, difficulty: d.diff, length: Math.round(trackMeta(d).len) })); },""")
rep("get state() { return { mode, race: race.state, difficulty: race.diff, quality, connected: Host.live }; }",
    "get state() { return { mode, race: race.state, difficulty: race.diff, track: TR && TR.id, quality, connected: Host.live }; }")
rep("hitRacer, K, plan: () => trackPlan(), LEN, SEG,\n  race: () => race, startRace: d => { setMode('race'); setDiff(d || race.diff); beginRace(); },",
    "hitRacer, K, plan: () => trackPlan(), get LEN() { return LEN; }, get SEG() { return SEG; },\n"
    "  loadTrack, TRACKS, get TR() { return TR; }, get SC() { return SC; }, get lastDisposed() { return lastDisposed; }, SURF, P, D, S, get W() { return W; }, trackRoot: () => trackRoot, isShared: o => SHARED.has(o), bestLaps, trackUI, openTracks, confirmTrack, pickTrack, coins: trackCoins,\n"
    "  race: () => race, startRace: (d, track) => { if (track && track !== TR.id) loadTrack(track); setMode('race'); setDiff(d || race.diff); beginRace(); },")
rep("""onModeHook = (m, was) => {
  $('ihud').hidden = m !== 'drive';""", """onModeHook = (m, was) => {
  if (trackUI.open && !(m === 'race' && was === 'race')) { trackUI.open = false; $('trackMenu').hidden = true; }
  $('ihud').hidden = m !== 'drive';""")

# frame loop
rep("  if (mode === 'drive') { updateDrive(dt); updateItems(dt);", "  if (mode === 'drive') { if (!trackUI.open) { updateDrive(dt); updateItems(dt); }")
rep("  if (mode === 'drive') { if (!trackUI.open) { updateDrive(dt); updateItems(dt); } if (!(frames % 3)) SFX.engine(0, 46 + Math.abs(K.speed) * 4.2 + K.boostAmt * 30, .05); }",
    "  if (mode === 'drive') { if (!trackUI.open) { updateDrive(dt); updateItems(dt); } if (!(frames % 3)) SFX.engine(0, 46 + Math.abs(K.speed) * 4.2 + K.boostAmt * 30, trackUI.open ? 0 : .05); }")
rep("  padTex.offset.y = (padTex.offset.y - dt * 1.4) % 1;\n",
    "  padTex.offset.y = (padTex.offset.y - dt * 1.4) % 1;\n  for (let k = 0; k < trackFx.length; k++) trackFx[k](dt, t);\n")
rep("setQuality('high');\nsetMode('preview');", "loadTrack(savedTrack());\nsetQuality('high');\nsetMode('preview');")

open(out_path, 'w').write(s)
print('wrote', out_path, len(s))
