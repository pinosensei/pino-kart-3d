#!/usr/bin/env python3
"""Builds the kart garage version (phase 8) of Pino Kart from the approved characters version
(v7-characters/index.html) plus src/garage-*.js, src/garage.css and src/garage.html.
Usage: python3 assemble8.py v7-characters/index.html out.html"""
import sys, re, os
HERE = os.path.dirname(os.path.abspath(__file__))
s = open(sys.argv[1]).read()
out_path = sys.argv[2]
rd = lambda n: open(os.path.join(HERE, 'src', n)).read()
CORE = rd('garage-data.js') + '\n' + rd('garage-build.js') + '\n' + rd('garage-game.js')
CSS, HTML = rd('garage.css'), rd('garage.html')

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        raise SystemExit('expected %d match(es), found %d for:\n%s' % (count, n, old[:300]))
    s = s.replace(old, new)

# ---------- head ----------
s, n = re.subn(r'<title>[^<]*</title>', '<title>Pino Kart racing demo: kart garage</title>', s, count=1); assert n == 1
s, n = re.subn(r'(<meta name="claude:search" content=")[^"]*(")',
           r'\1A 3D cartoon kart racing game prototype built with Three.js. Build your kart in a 3D garage from ten original kart bodies, wheels, spoilers, paints, decals, exhaust effects and underglow, choose one of ten original racers, then race in Quick Race, Grand Prix, Time Trial or Free Drive on seven original tracks against seven rival racers.\2', s, count=1); assert n == 1

# ---------- CSS and HTML ----------
rep('</style>', CSS + '</style>')
rep('<div class="pop" id="pop" aria-live="polite"></div>', HTML + '<div class="pop" id="pop" aria-live="polite"></div>')
rep('<div class="right"><button id="cBtn"',
    '<div class="right"><button id="gBtn" class="gbtn" title="Open the kart garage (K)"><canvas id="gBtnPic" width="72" height="72" aria-hidden="true"></canvas><span id="gBtnName">Garage</span></button><button id="cBtn"')
rep('<div class="swatches pill" id="swatches"><span>Paint</span></div>',
    '<button type="button" class="dockgar pill" id="dockGarage" title="Open the kart garage (K)"><canvas id="dockKartPic" width="80" height="80" aria-hidden="true"></canvas>Customize your kart</button>')
rep('<button type="button" id="mmCharBtn">Choose racer</button></div>',
    '<button type="button" id="mmCharBtn">Choose racer</button></div>\n'
    '  <div class="trk cpick"><canvas id="mmKartPic" width="130" height="130" aria-hidden="true"></canvas><div><b id="mmKartName"></b><small id="mmKartTag"></small></div><button type="button" id="mmKartBtn">Kart garage</button></div>')
rep('<button type="button" id="rmCharBtn">Change racer</button></div>',
    '<button type="button" id="rmCharBtn">Change racer</button></div>\n'
    '  <div class="trk cpick"><canvas id="rmKartPic" width="130" height="130" aria-hidden="true"></canvas><div><b id="rmKartName"></b><small id="rmKartTag"></small></div><button type="button" id="rmKartBtn">Change kart</button></div>')
rep('<button type="button" id="ttTBtn">Change track</button></div>',
    '<button type="button" id="ttTBtn">Change track</button></div>\n'
    '  <div class="trk cpick"><canvas id="ttKartPic" width="130" height="130" aria-hidden="true"></canvas><div><b id="ttKartName"></b><small id="ttKartTag"></small></div><button type="button" id="ttKartBtn">Change kart</button></div>')

# ---------- the old paint swatches make way for the garage ----------
s, n = re.subn(r"// paint swatches\nconst PAINTS = .*?\n\}\);\n", '', s, count=1, flags=re.S); assert n == 1
rep("  $('swatches').hidden = m !== 'preview';", "  $('dockGarage').hidden = m !== 'preview';")

# ---------- exhaust puffs can be tinted by the exhaust part ----------
rep("function emitPuff(at, vel, size = 1, max = rr(.6, 1.0)) { const q = puffs[puffI++ % PUFFS]; q.p.copy(at); q.v.copy(vel); q.life = 0; q.max = max; q.size = size; }",
    "function emitPuff(at, vel, size = 1, max = rr(.6, 1.0), col = null) { const k = puffI++ % PUFFS, q = puffs[k]; q.p.copy(at); q.v.copy(vel); q.life = 0; q.max = max; q.size = size; if (puffMesh.instanceColor) { puffMesh.setColorAt(k, col || PUFF_W); puffMesh.instanceColor.needsUpdate = true; } }")
rep("      emitPuff(tmp, tmp2.copy(fwd).multiplyScalar(-1.2 + K.speed * .55).add(new V3(rr(-.3, .3), rr(.6, 1.1), rr(-.3, .3))));",
    "      emitPuff(tmp, tmp2.copy(fwd).multiplyScalar(-1.2 + K.speed * .55).add(new V3(rr(-.3, .3), rr(.6, 1.1), rr(-.3, .3))), 1, rr(.6, 1.0), garPuffCol());")

# ---------- garage sounds ----------
rep("    select: v => {", """    clunk: v => { tone('square', 180, 90, .09, .12 * v); noise(.12, .2 * v, 'bandpass', 900, 500, 0, 2); tone('triangle', 1250, 1250, .08, .06 * v, .05); },
    spray: v => { noise(.42, .16 * v, 'highpass', 2500, 5200, 0, .8, .03); tone('sine', 880, 1320, .12, .05 * v, .3); },
    glow: v => { tone('sine', 330, 990, .4, .1 * v); tone('triangle', 1320, 1760, .3, .05 * v, .12); },
    select: v => {""")

# ---------- kart stats: only the body changes how a kart drives (AI karts use the even Classic numbers) ----------
rep("function stepKart(r, c, dt) {\n  const s = r.s,", "function stepKart(r, c, dt) {\n  const KS = r.kst || KST0;\n  const s = r.s,")
rep("F.rainbow <= 0, top = offroad ? 13 : MAXS;", "F.rainbow <= 0, top = offroad ? 13 * (.6 + .4 * KS.grip) : MAXS * KS.top;")
rep("else if (gas) s.speed += (s.speed < 0 ? 26 : 15 * Math.max(0,", "else if (gas) s.speed += (s.speed < 0 ? 26 : 15 * KS.acc * Math.max(0,")
rep("s.speed -= s.speed * (offroad && !boosting ? 1.6 : .18) * dt;", "s.speed -= s.speed * (offroad && !boosting ? 1.6 / KS.grip : .18) * dt;")
rep("const cap = F.rocket > 0 ? ROCKET_TOP : F.rainbow > 0 ? RAINBOW_TOP : MAXS;", "const cap = F.rocket > 0 ? ROCKET_TOP : F.rainbow > 0 ? RAINBOW_TOP : MAXS * KS.top;")
rep("if (s.drift) s.heading += s.drift * (1.2 + .6 * s.steer * s.drift) * dt;", "if (s.drift) s.heading += s.drift * (1.2 + .6 * s.steer * s.drift) * (.5 + .5 * KS.turn) * dt;")
rep("else s.heading += s.steer * 1.9 * grip *", "else s.heading += s.steer * 1.9 * KS.turn * grip *")
rep("Math.min(1, dt * 1.8); s.slip = .6; }", "Math.min(1, dt * 1.8 * KS.grip); s.slip = .6; }")
rep("multiplyScalar(s.drift * s.speed * .09 * dt)); // slide", "multiplyScalar(s.drift * s.speed * .09 / KS.grip * dt)); // slide")
rep("    const push = (2.3 - dist) * .5; iv1.multiplyScalar(1 / dist);\n    A.s.pos.addScaledVector(iv1, push); B.s.pos.addScaledVector(iv1, -push);",
    "    const ma = (A.kst || KST0).mass, mb = (B.kst || KST0).mass, push = 2.3 - dist; iv1.multiplyScalar(1 / dist); // heavier karts get pushed less\n    A.s.pos.addScaledVector(iv1, push * mb / (ma + mb)); B.s.pos.addScaledVector(iv1, -push * ma / (ma + mb));")

# ---------- rival, racer-screen and ghost karts use the part-built templates ----------
s, n = re.subn(r"/\* ---------- AI kart models: one shared template, recolored per racer ---------- \*/\nlet KT = null;\nfunction kartTemplate\(\) \{.*?\nfunction disposeTemplate\(\) \{[^\n]*\n",
               "/* ---------- AI kart models: shared templates (kartTemplate, in the garage code), recolored per racer ---------- */\n", s, count=1, flags=re.S); assert n == 1
rep("function aiPalette(ch) {", "function aiPalette(ch, T0 = kartTemplate()) {")
rep("  return KT.roles.map(key => map.has(key)", "  return T0.roles.map(key => map.has(key)")
rep("  const T0 = kartTemplate(), pal = aiPalette(ch), own = [];", "  const T0 = kartTemplate(ch.kartCfg), pal = aiPalette(ch, T0), own = [], WF = T0.body.wf, WR = T0.body.wr;")
rep("rc.root.position.copy(CH_SEAT); near.add(rc.root);", "rc.root.position.copy(T0.seat); near.add(rc.root);")
rep("  for (const x of [.96, -.96]) { const pv = new THREE.Group(); pv.position.set(x, .4, 1.05); near.add(pv); wheelsA.push({ pivot: pv, spin: mesh(wf, mats.rest, pv), r: .4, front: true }); }\n  { const pv = new THREE.Group(); pv.position.set(0, .48, -.95); near.add(pv); wheelsA.push({ pivot: pv, spin: mesh(geo(T0.wheelR), mats.rest, pv), r: .48, front: false }); }",
    "  for (const x of [WF[0], -WF[0]]) { const pv = new THREE.Group(); pv.position.set(x, WF[1], WF[2]); near.add(pv); wheelsA.push({ pivot: pv, spin: mesh(wf, mats.rest, pv), r: WF[3], front: true }); }\n  { const pv = new THREE.Group(); pv.position.set(0, WR[1], WR[2]); near.add(pv); wheelsA.push({ pivot: pv, spin: mesh(geo(T0.wheelR), mats.rest, pv), r: WR[3], front: false }); }")
rep("  r.mats.push(...rc.mats);\n  addRacerVis(r);", "  r.mats.push(...rc.mats); r.kst = ch.kartCfg ? kartStatMul(T0.body) : null; // future: a friend's kart in multiplayer\n  addRacerVis(r);")
# racer selection screen
rep("  const T0 = kartTemplate(), own = CS.kartOwn, pal = T0.roles.map(k => k === 'tire' ? new THREE.Color('#2e313c') : k === 'rim' ? new THREE.Color('#eef1f6') : k && k.color ? k.color.clone() : new THREE.Color('#ffffff'));",
    "  const T0 = kartTemplate(myKart), own = CS.kartOwn, WF = T0.body.wf, WR = T0.body.wr, pal = T0.roles.map(k => k === 'tire' ? new THREE.Color('#2e313c') : k === 'rim' ? new THREE.Color('#eef1f6') : k === MAT.accent ? KMAT.trim.color.clone() : k === KT_NEON ? KMAT.neon.color.clone() : k && k.color ? k.color.clone() : new THREE.Color('#ffffff'));")
rep("  for (const x of [.96, -.96]) { const pv = new THREE.Group(); pv.position.set(x, .4, 1.05); const w = new THREE.Mesh(wf, mats.rest); pv.add(w); g.add(pv); CS.wheels.push({ pv, w, r: .4, front: true }); }\n  { const pv = new THREE.Group(); pv.position.set(0, .48, -.95); const w = new THREE.Mesh(geo(T0.wheelR), mats.rest); pv.add(w); g.add(pv); CS.wheels.push({ pv, w, r: .48 }); }",
    "  for (const x of [WF[0], -WF[0]]) { const pv = new THREE.Group(); pv.position.set(x, WF[1], WF[2]); const w = new THREE.Mesh(wf, mats.rest); pv.add(w); g.add(pv); CS.wheels.push({ pv, w, r: WF[3], front: true }); }\n  { const pv = new THREE.Group(); pv.position.set(0, WR[1], WR[2]); const w = new THREE.Mesh(geo(T0.wheelR), mats.rest); pv.add(w); g.add(pv); CS.wheels.push({ pv, w, r: WR[3] }); }")
rep("CS.seat = new THREE.Group(); CS.seat.position.copy(CH_SEAT); body.add(CS.seat);", "CS.seat = new THREE.Group(); CS.seat.position.copy(T0.seat); body.add(CS.seat);")
# ghost: the kart you set the record with
rep("  const T0 = kartTemplate(), obj = new THREE.Group();\n  const mat = new THREE.MeshStandardMaterial({ color: '#bff3ff'",
    "  const T0 = kartTemplate(rec.kart), obj = new THREE.Group(), WF = T0.body.wf, WR = T0.body.wr;\n  const mat = new THREE.MeshStandardMaterial({ color: '#bff3ff'")
rep("add(cg, CH_SEAT.x, CH_SEAT.y, CH_SEAT.z);\n  for (const x of [.96, -.96]) add(T0.wheelF.g, x, .4, 1.05); add(T0.wheelR.g, 0, .48, -.95);",
    "add(cg, T0.seat.x, T0.seat.y, T0.seat.z);\n  for (const x of [WF[0], -WF[0]]) add(T0.wheelF.g, x, WF[1], WF[2]); add(T0.wheelR.g, 0, WR[1], WR[2]);")

# ---------- Time Trial: one record per track and kart body (Classic keeps the old records) ----------
rep("const ttKey = id => id + '|' + TT_SIG;", "const ttKey = (id, b = myKart.body) => id + '|' + TT_SIG + (b && b !== 'body-classic' ? '|' + b : '');")
rep("ghost: encodeGhost(run.frames), runs: 0, char: myCharId };", "ghost: encodeGhost(run.frames), runs: 0, char: myCharId, body: myKart.body, kart: { ...myKart } };")
rep("if (r && r.sig === TT_SIG) o[r.track]", "if (r && r.sig === TT_SIG && k === ttKey(r.track)) o[r.track]")
rep("  const rec = ttRecord(def.id); return rec ? 'Record ' + fmt2(rec.total) : 'No time trial record yet';",
    "  const rec = ttRecord(def.id); return rec ? 'Record ' + fmt2(rec.total) : 'No record with this kart yet';")

# ---------- API (no purchases, no coins: the shop comes in a later phase) ----------
rep("  version: '0.7.0-characters',", """  version: '0.8.0-garage',
  get kart() { return { ...myKart }; },
  get kartCatalog() { return KART_SLOTS.map(sl => Object.freeze({ slot: sl.key, name: sl.tab, items: sl.list.map(it => Object.freeze({ id: it.id, name: it.name, rarity: it.rarity, tier: it.tier, price: it.price || 0, owned: kartItemOwned(it), equipped: myKart[sl.key] === it.id, stats: it.stats ? { ...it.stats } : undefined })) })); },
  kartStats: cfg => ({ ...kartBody(kartCfg(cfg || myKart)).stats }),
  setKart: cfg => {
    if (!canEditKart()) throw new Error('change the kart between races');
    const c = kartCfg({ ...myKart, ...(cfg || {}) });
    for (const sl of KART_SLOTS) if (!kartItemOwned(KART_ITEM[c[sl.key]])) throw new Error(c[sl.key] + ' is not unlocked');
    myKart = c; saveKart(); applyKart(myKart); csDropKart(); GAR.needPic = true; updateKartUI(); return { ...myKart };
  },
  openGarage: () => openGarage(),""")
rep("character: myCharId, quality, connected: Host.live }; }", "character: myCharId, kart: { ...myKart }, garageOpen: GAR.open, quality, connected: Host.live }; }")

# ---------- between races: the mode, cup and Time Trial menus and the results screens count too
# (the phase 7 rule only allowed the Quick Race menu, so "Choose racer" on the mode menu showed "between races") ----------
rep("function canPickChar() { return !PODIUM && !(mode === 'race' && race.state !== 'off' && race.state !== 'menu'); }",
    "const PICK_STATES = new Set(['off', 'menu', 'modes', 'cups', 'ttmenu', 'results', 'ttres']);\nfunction canPickChar() { return !PODIUM && !(mode === 'race' && !PICK_STATES.has(race.state)); }")
rep("e.target.closest('input,textarea')) && (mode !== 'race' || race.state === 'off' || race.state === 'menu')) { e.preventDefault(); openCharSelect(); } });",
    "e.target.closest('input,textarea')) && canPickChar()) { e.preventDefault(); openCharSelect(); } });")

# ---------- main loop, keys, cleanup ----------
rep("  if (CS.open) { csFrame(dt); frames++; return; }", "  if (GAR.open) { garFrame(dt); frames++; return; } // the garage pauses the game too\n  if (CS.open) { csFrame(dt); frames++; return; }")
rep("  updateKart(dt); charsAfter(dt);\n  csPortraitStep();", "  updateKart(dt); garTick(dt); charsAfter(dt);\n  csPortraitStep(); garPortraitStep();")
rep("on(window, 'keydown', e => { if (!CS.open && e.code === 'KeyC'", "on(window, 'keydown', e => { if (!CS.open && !GAR.open && e.code === 'KeyC'")
rep("  csFree(); if (myChar) {", "  if (GAR.open) garClose(false); garFreeScene(); if (DECAL.map.value) DECAL.map.value.dispose();\n  csFree(); if (myChar) {")
rep("if (window.__pinoTest) Object.defineProperties(window.__pinoTest, Object.getOwnPropertyDescriptors({ CS,",
    "if (window.__pinoTest) Object.defineProperties(window.__pinoTest, Object.getOwnPropertyDescriptors({ GAR, GK, KTS, DECAL, GarageStore, KART_BODIES, KART_SLOTS, KART_ITEM, KART_DEFAULT, kartCfg, kartBody, kartParts, kartStatMul, kartTemplate, applyKart, openGarage, garClose, garConfirm, garReset, garPick, garTab, garFrame, ttKey, get myKart() { return myKart; }, set myKart(v) { myKart = v; }, CS,")

# ---------- the garage code: after your kart, your racer and the racer screen exist ----------
rep("setPlayerChar(myCharId);\nupdateCharUI();\n", "setPlayerChar(myCharId);\nupdateCharUI();\n\n" + CORE + "\n")

open(out_path, 'w').write(s)
print('wrote', out_path, len(s), 'chars')
