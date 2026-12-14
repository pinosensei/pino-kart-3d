
/* =========================================================
   ENGLISH BATTLE (phase 17, Solo): drive free in a battle arena, drive into question crystals,
   answer English questions from the chosen grade and units, then pick one of three items.
   Three hearts, respawn after 5 seconds, points for answers and hits, most points wins.
   Classic Battle (balloons, item boxes) is untouched: every hook checks EBX() first.
   No Practice Coins, no Firebase, no student data. The record stays on this device (english-battle.v1).
   ========================================================= */
const EB_KEY = 'ebattle.v1', EB_HEARTS = 3, EB_RESPAWN = 5, EB_SPAWN_SAFE = 3;
const EB_ACC = { easy: .6, normal: .75, hard: .9 }; // how often computer karts answer right
const EB_CRYSTAL = { blue: { n: 8, back: 6, col: '#38bdf8', name: 'Blue' }, purple: { n: 3, back: 12, col: '#a855f7', name: 'Purple' }, gold: { n: 1, back: 45, col: '#ffc531', name: 'Golden' } };
const EB_TIER = { blue: ['ball', 'shield', 'repair', 'bomb', 'magnet'], purple: ['rocket', 'freeze', 'ghost'], gold: ['lightning', 'star'] };
const EB_PTS = { right: 10, hit: 5, ko: 15, block: 5 };
// EB, EBX() and ebMenuOn() are declared near the top of the script, so hooks that run early can read them

/* ---------- the six new items (only English Battle hands them out; Classic Battle and races never see them) ---------- */
const EB_NEW_ITEMS = [
  { id: 'shield', name: 'Shield', col: '#0fa3b8', desc: 'Blocks the next attack', emo: '🛡️' },
  { id: 'repair', name: 'Repair', col: '#22b35e', desc: 'Get one heart back', emo: '💚' },
  { id: 'magnet', name: 'Magnet', col: '#e11d48', desc: 'Pulls crystals to you', emo: '🧲' },
  { id: 'freeze', name: 'Freeze', col: '#38bdf8', desc: 'Stops the kart in front', emo: '❄️' },
  { id: 'lightning', name: 'Lightning', col: '#e09200', desc: 'Shrinks and slows 3 karts', emo: '⚡' },
  { id: 'star', name: 'Super Star', col: '#f5b400', desc: 'No damage, bump to hit', emo: '⭐' }
];
const EB_NEW = new Set(EB_NEW_ITEMS.map(x => x.id));
const EB_NAME = { ball: 'Bouncy Ball', rocket: 'Rocket', bomb: 'Bomb', ghost: 'Ghost' }; // the names Moe uses for the items English Battle shares
const EB_DESC = { ball: 'Bounces off the walls', rocket: 'Chases the kart in front', bomb: 'Goes boom after 3 seconds', ghost: 'Invisible for 4 seconds' };
for (const it of EB_NEW_ITEMS) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.beginPath(); g.arc(64, 64, 52, 0, TAU); g.fillStyle = it.col; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  g.font = '64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(it.emo, 64, 70);
  it.icon = c.toDataURL();
  it.tex = canvasTex(128, 128, (b) => { b.beginPath(); b.arc(64, 64, 62, 0, TAU); b.fillStyle = '#ffffff'; b.fill(); b.lineWidth = 6; b.strokeStyle = it.col; b.beginPath(); b.arc(64, 64, 58, 0, TAU); b.stroke(); b.drawImage(c, 18, 18, 92, 92); });
  it.tex.wrapS = it.tex.wrapT = THREE.ClampToEdgeWrapping;
  ITEM[it.id] = it; // in the item table, but not in ITEM_LIST, so item boxes and odds never pick them
}
const ebName = id => EB_NAME[id] || ITEM[id].name, ebDesc = id => EB_DESC[id] || ITEM[id].desc;

/* ---------- crystals: one shared shape, three colours ---------- */
const ebWorld = new THREE.Group(); ebWorld.visible = false; itemWorld.add(ebWorld); EB.world = ebWorld;
let ebGeo = null, ebRingGeo = null, ebBubGeo = null;
const ebMat = {}, ebRingMat = {}, ebBubMat = {};
function ebGeos() {
  if (ebGeo) return;
  ebGeo = new THREE.OctahedronGeometry(.85, 0).scale(1, 1.45, 1);
  ebRingGeo = new THREE.RingGeometry(1.05, 1.55, 28).rotateX(-Math.PI / 2);
  ebBubGeo = new THREE.SphereGeometry(2.1, 20, 14);
  for (const k in EB_CRYSTAL) {
    const col = EB_CRYSTAL[k].col;
    ebMat[k] = std(col, { roughness: .15, metalness: .1, emissive: col, emissiveIntensity: .55, transparent: true, opacity: .92 });
    ebRingMat[k] = fxMat({ color: col, opacity: .6, side: THREE.DoubleSide });
    ebBubMat[k] = fxMat({ color: col, opacity: .22, side: THREE.DoubleSide });
  }
}
function ebNewCrystal(tier) {
  ebGeos();
  const m = new THREE.Mesh(ebGeo, ebMat[tier]), ring = new THREE.Mesh(ebRingGeo, ebRingMat[tier]);
  m.castShadow = true; ebWorld.add(m, ring);
  return { tier, p: new THREE.Vector3(), state: 'gone', t: 0, back: 0, m, ring, spawn: 1 };
}
function ebSpot(minGap = 8) { // a free spot on the floor, away from karts and other crystals
  const A = ARENA; let best = null, bd = -1;
  for (let n = 0; n < 12; n++) {
    const a = rr(0, TAU), d = Math.sqrt(Math.random()) * A.R * .78, [x, z] = arenaSpot(Math.cos(a) * d, Math.sin(a) * d, 2.6);
    let near = Infinity;
    for (const r of BT.field) if (!r.bt.out) near = Math.min(near, Math.hypot(r.s.pos.x - x, r.s.pos.z - z));
    for (const c of EB.crystals) if (c.state === 'up') near = Math.min(near, Math.hypot(c.p.x - x, c.p.z - z) * 1.5);
    if (near >= minGap) return [x, z];
    if (near > bd) { bd = near; best = [x, z]; }
  }
  return best;
}
function ebPlace(c) { const [x, z] = ebSpot(); c.p.set(x, 0, z); c.state = 'up'; c.spawn = 0; c.t = 0; }
function ebCrystalsReset() {
  if (!EB.crystals.length) for (const k in EB_CRYSTAL) for (let n = 0; n < EB_CRYSTAL[k].n; n++) EB.crystals.push(ebNewCrystal(k));
  for (const c of EB.crystals) { c.state = 'gone'; c.t = 0; c.back = 0; }
  for (const c of EB.crystals) if (c.tier !== 'gold') ebPlace(c);
  EB.goldT = 40; // the first golden crystal comes after 40 seconds, then 45 seconds after each one is taken
}
function ebAnimCrystals(dt) {
  for (let k = 0; k < EB.crystals.length; k++) {
    const c = EB.crystals[k], up = c.state === 'up';
    c.m.visible = c.ring.visible = up; if (!up) continue;
    c.spawn = Math.min(1, c.spawn + dt * 2.5);
    const s = Math.max(.01, easeBack(c.spawn)) * (c.tier === 'gold' ? 1.35 : c.tier === 'purple' ? 1.12 : 1);
    c.m.position.set(c.p.x, 1.5 + .22 * Math.sin(t * 2.4 + k), c.p.z); c.m.rotation.set(0, t * 1.6 + k, 0); c.m.scale.setScalar(s);
    c.ring.position.set(c.p.x, .08, c.p.z); c.ring.scale.setScalar(s * (1 + .08 * Math.sin(t * 3 + k)));
    if (c.tier === 'gold' && Math.random() < dt * (isFast() ? 6 : 14)) emitSpark(iv1.set(c.p.x + rr(-1, 1), rr(.5, 2.6), c.p.z + rr(-1, 1)), iv2.set(0, rr(1, 3), 0), IC.set('#ffe27a'), .35);
  }
}

/* ---------- per-kart state ---------- */
const newEb = () => ({ hp: EB_HEARTS, pts: 0, right: 0, wrong: 0, att: 0, ko: 0, blocks: 0, outs: 0, down: 0, prot: 0, cool: 0, ans: null, frozen: 0, mag: 0, star: null });
const ebAnswering = r => !!(r.eb && r.eb.ans);
const ebBusy = r => !!(r.eb && (r.eb.ans || r.eb.frozen > 0));
const ebSafe = r => !!(r.eb && (r.eb.ans || r.eb.prot > 0 || r.eb.down > 0));
function ebHold(r, c) { c.gas = c.brake = c.drift = false; c.steer = 0; r.s.speed = 0; r.s.boost = 0; }
function ebBubble(r, tier) {
  ebGeos();
  if (!r.ebB) { r.ebB = new THREE.Mesh(ebBubGeo, ebBubMat.blue); r.ebB.position.y = 1; r.ebB.renderOrder = 3; r.obj.add(r.ebB); }
  r.ebB.material = ebBubMat[tier || 'blue']; r.ebB.visible = !!tier;
}

/* ---------- the question deck: no repeats until every question was asked; a miss comes back 4 to 6 questions later ---------- */
function ebDeck() { enPacks(); const run = newEnRun(); EB.deck = run.bag; return run; }
function ebDraw(test) {
  if (!EB.deck.length) ebDeck();
  if (test) {
    for (let pass = 0; pass < 2; pass++) {
      for (let k = 0; k < EB.deck.length; k++) if (test(EB.deck[k])) return EB.deck.splice(k, 1)[0];
      if (pass) break;
      const old = EB.deck, have = new Set(old.map(x => x[0] + '|' + x[1])); // none left of this kind: add a fresh round of the ones already asked
      ebDeck(); EB.deck = old.concat(EB.deck.filter(x => !have.has(x[0] + '|' + x[1])));
    }
    return null;
  }
  return EB.deck.shift();
}
function ebMissed(it) { EB.deck.splice(Math.min(EB.deck.length, 4 + Math.floor(Math.random() * 3)), 0, it); }
function ebSpellWord(pk) { // a word that can be spelt with letter tiles: one word, 3 to 9 letters
  const [pid, k] = pk, p = EN.byId[pid] || NH.byId[pid]; if (!p) return null;
  let w = null, pic = null, ja = null;
  if (NH.byId[pid]) { const v = p.vocab[k]; w = v.en; ja = v.ja; } else if (p.words) { w = p.words[k][0]; pic = p.words[k][1]; }
  if (typeof w !== 'string') return null;
  w = w.trim(); if (!/^[A-Za-z]{3,9}$/.test(w)) return null;
  return { word: w.toLowerCase(), shown: w, pic, ja };
}
function ebQuestion(tier) {
  if (tier === 'gold') { // spell the word with letter tiles
    const pk = ebDraw(x => !!ebSpellWord(x));
    if (pk) {
      const s = ebSpellWord(pk), talk = enSpeechOK(), letters = s.word.split(''), abc = 'abcdefghijklmnopqrstuvwxyz'.split('').filter(l => !letters.includes(l));
      const tiles = enShuffle(letters.concat(enShuffle(abc).slice(0, 2)));
      const q = { pid: pk[0], k: pk[1], type: 'spell', label: 'Spelling', word: s.word, answer: s.shown, tiles, typed: [], sayAfter: s.shown, ja: s.ja, en: s.ja ? s.shown : null };
      if (s.ja) return { ...q, prompt: 'Spell the English word.', big: s.ja, sayFirst: talk ? s.shown : null };
      if (s.pic) return { ...q, prompt: talk ? 'Listen and spell the word.' : 'Spell the word.', pic: s.pic, answerPic: s.pic, sayFirst: talk ? s.shown : null };
      return { ...q, prompt: 'Listen and spell the word.', sayFirst: s.shown };
    }
    tier = 'purple'; // nothing in these units can be spelt with tiles: a purple question instead
  }
  if (tier === 'purple') { // the harder kinds: 日本語 → English with close choices, or a sentence
    const nh = EN.level === 'nh', pk = nh ? ebDraw() : (ebDraw(x => { const p = EN.byId[x[0]]; return !!(p && (p.fill || p.reply)); }) || ebDraw());
    if (!pk) return null;
    const P = NH.pool, k0 = P ? P.kind : null;
    if (nh && P) P.kind = 'jp2en';
    try { return enMake(pk[0], pk[1]); } finally { if (nh && P) P.kind = k0; }
  }
  const pk = ebDraw(); return pk ? enMake(pk[0], pk[1]) : null;
}

/* ---------- a kart drives into a crystal ---------- */
function ebTouch(c, r) {
  c.state = 'gone'; c.t = 0; c.back = c.tier === 'gold' ? 0 : EB_CRYSTAL[c.tier].back;
  if (c.tier === 'gold') EB.goldT = race.time + EB_CRYSTAL.gold.back;
  iv2.copy(c.p).setY(1.4); const col = EB_CRYSTAL[c.tier].col;
  burstChunks(iv2, 16, [col, '#ffffff', col], 6); flashAt(iv2, col, 4.5, .3); ringAt(c.p, col, 3.6, .4);
  sfxAt('box', c.p, r.isPlayer ? 1 : .6);
  r.s.speed = 0; r.s.boost = 0; endDrift(r, false);
  r.eb.ans = { tier: c.tier, at: race.time };
  ebBubble(r, c.tier);
  if (r.isPlayer) { if (!ebOpen(c.tier)) { r.eb.ans = null; ebBubble(r, null); } }
  else { const d = { blue: [2, 4.5], purple: [3, 6], gold: [4, 8] }[c.tier]; r.eb.ans.wait = rr(d[0], d[1]) * (race.diff === 'hard' ? .8 : race.diff === 'easy' ? 1.25 : 1); }
  logEvent({ type: 'crystal', who: r.name, tier: c.tier });
}
function ebRewards(r, tier) { // three different items to choose from
  const hurt = r.eb.hp < EB_HEARTS, ok = id => id !== 'repair' || hurt;
  const blue = EB_TIER.blue.filter(ok), purple = EB_TIER.purple, gold = EB_TIER.gold, pick = (list, n, not) => enShuffle(list.filter(x => !not.includes(x))).slice(0, n);
  let out;
  if (tier === 'gold') { const g = pick(gold, 1, []); out = g.concat(pick(blue.concat(purple, gold), 2, g)); }
  else if (tier === 'purple') { const p = pick(purple, 1, []); out = p.concat(pick(blue.concat(purple), 2, p)); }
  else out = pick(blue, 3, []);
  return enShuffle(out);
}
function ebAnswer(r, ok, q) { // right: points then a reward; wrong: no points, a short wait
  const e = r.eb;
  if (ok) { e.right++; e.pts += EB_PTS.right; } else { e.wrong++; e.cool = 3; }
  if (r.isPlayer && EB.run) {
    const run = EB.run; run.asked++;
    if (ok) { run.right++; run.streak++; run.best = Math.max(run.best, run.streak); }
    else { run.streak = 0; if (q) run.missed.push({ pid: q.pid, k: q.k, type: q.type, pic: q.answerPic || q.pic || null, prompt: q.prompt, answer: q.answer, full: q.full || null, say: q.sayAfter, en: q.en || null, ja: q.ja || null }); }
    if (q) run.log.push(Object.freeze({ pack: q.pid, item: q.k, type: q.type, tier: e.ans ? e.ans.tier : null, right: ok }));
  }
  if (!ok && q && q.pid) ebMissed([q.pid, q.k]);
  logEvent({ type: 'answer', who: r.name, right: ok, mode: 'ebattle' });
}
function ebFinish(r, id) { // the bubble opens: the chosen item, then one second of protection
  const e = r.eb; e.ans = null; ebBubble(r, null); e.prot = Math.max(e.prot, 1);
  if (id && !r.item && !r.rolling && !r.pending) landItem(r, id);
}

/* ---------- hits, blocks, knock-outs and respawn ---------- */
function ebHit(r, kind, from, label) { // from battleHit: a spin-out or a blast takes one heart
  const e = r.eb; if (!e || e.down > 0) return;
  const by = from && from !== r && from.eb ? from : null;
  if (by && by.fx.rainbow > 0 && by.eb.star) { if (by.eb.star.has(r)) return; by.eb.star.add(r); } // Super Star: each kart only once
  e.hp = Math.max(0, e.hp - 1); popBalloon(r, e.hp);
  if (by) { by.eb.att++; by.eb.pts += EB_PTS.hit; }
  logEvent({ type: 'heart', who: r.name, by: by ? by.name : null, item: label || null, left: e.hp });
  if (e.hp <= 0) ebKO(r, by);
  else if (r.isPlayer) pop(e.hp === 1 ? 'Last heart!' : e.hp + ' hearts left', '#ff4f6d');
  else if (by && by.isPlayer) pop('+' + EB_PTS.hit, '#22b35e');
  battleRank(); battleHud(true);
}
function ebBlock(r, from) { if (r.eb && from && from !== r) { r.eb.blocks++; r.eb.pts += EB_PTS.block; if (r.isPlayer) pop('Blocked! +' + EB_PTS.block, '#0fa3b8'); } }
function ebKO(r, by) {
  const e = r.eb; e.down = EB_RESPAWN; e.outs++; r.bt.out = true; r.done = true;
  if (by) { by.eb.ko++; by.eb.pts += EB_PTS.ko; }
  r.item = null; r.uses = 0; r.pending = null;
  if (r.isPlayer) { if (player.rolling) { clearTimeout(rollTimer); player.rolling = false; } refreshSlot(); ebClose(); } else refreshBadge(r);
  iv1.copy(r.s.pos).setY(1.2);
  burstChunks(iv1, 22, [racerColor(r), '#ffffff', '#ffd23f'], 9); burstSparks(iv1, 18, '#ffffff', 8); ringAt(iv3.copy(r.s.pos).setY(.2), '#ffffff', 7, .5); flashAt(iv1, '#fff3c4', 7, .35);
  sfxAt('out', r.s.pos, r.isPlayer ? 1.2 : 1);
  r.obj.visible = false;
  for (const o of live) if (!o.dead && o.target === r) popProj(o, '#ffffff');
  BT.due.push(r);
  if (r.isPlayer) {
    pop('Knocked out!', '#ff5a36'); toast((by ? by.name + ' took your last heart.' : 'Your last heart is gone.') + ' You come back in ' + EB_RESPAWN + ' seconds.');
    BT.spect = by && !by.bt.out ? by : null; camOverride = true; $('ihud').hidden = true;
  } else if (by && by.isPlayer) { pop('Knock-out! +' + (EB_PTS.hit + EB_PTS.ko), '#22b35e'); toast('You knocked out ' + r.name + '!'); }
  logEvent({ type: 'out', who: r.name, by: by ? by.name : null, mode: 'ebattle' });
}
function ebRespawn(r) {
  const e = r.eb, [x, z] = ebSpot(14), s = r.s, pos = s.pos;
  Object.assign(s, newKart(), { pos }); pos.set(x, 0, z); s.heading = s.mv = Math.atan2(-x, -z); s.idx = arenaIdx(x, z); s.prog = 0;
  clearRacerFx(r); r.item = null; r.uses = 0; r.pending = null; r.rolling = false;
  e.hp = EB_HEARTS; e.down = 0; e.prot = EB_SPAWN_SAFE; e.ans = null; e.frozen = 0; e.mag = 0; e.star = null; e.cool = 0;
  r.bt.out = false; r.done = false; r.obj.visible = true; ebBubble(r, null);
  if (r.balls) for (const b of r.balls) b.visible = true;
  if (r.bb) { r.bb.foe = null; r.bb.goalT = 0; }
  poseKart(r); if (!r.isPlayer) refreshBadge(r);
  ringAt(iv1.set(x, .2, z), '#ffffff', 5, .45); sfxAt('land', pos, r.isPlayer ? 1 : .5);
  if (r.isPlayer) { camOverride = false; $('ihud').hidden = false; refreshSlot(); pop('Back in!', '#22b35e'); }
}

/* ---------- using the items ---------- */
function ebUse(r, id) { // called first by useItem; true means English Battle handled the item
  const e = r.eb; if (e) e.prot = 0; // using an item ends the protection after a respawn
  if (!EB_NEW.has(id)) return false;
  const F = r.fx, pos = r.s.pos;
  logEvent({ type: 'use', who: r.name, item: id });
  if (r.isPlayer || r.human) mpPop(r, ebName(id) + '!', ITEM[id].col);
  switch (id) {
    case 'shield': F.shield = 20; sfxAt('shield', pos); ringAt(pos, '#38e1ff', 8, .5); break;
    case 'repair':
      if (e && e.hp < EB_HEARTS) { const b = r.balls && r.balls[e.hp]; e.hp++; if (b) b.visible = true; }
      sfxAt('shield', pos, .8); burstSparks(iv1.copy(pos).setY(1.6), 16, '#4ade80', 6); ringAt(pos, '#22b35e', 5, .45);
      if (r.isPlayer) { pop('+1 heart', '#22b35e'); battleHud(true); }
      break;
    case 'magnet': if (e) e.mag = 6; sfxAt('zap', pos, .7); ringAt(pos, '#e11d48', 18, .7); if (r.isPlayer) toast('Magnet: blue and purple crystals come to you for 6 seconds'); break;
    case 'freeze': {
      const tg = battleTarget(r, 'rocket');
      if (tg && tg.s.pos.distanceTo(pos) < 60) {
        burstSparks(iv1.copy(pos).setY(1.2), 10, '#bfeaff', 6);
        if (hitRacer(tg, 'freeze', r, 'Freeze') === 'hit' && tg.eb) {
          tg.eb.frozen = 1.5; tg.s.speed = 0; ringAt(iv1.copy(tg.s.pos).setY(.2), '#7dd3fc', 5, .5); burstSparks(iv1.copy(tg.s.pos).setY(1.3), 22, '#e0f6ff', 7); sfxAt('zap', tg.s.pos);
        }
      } else if (r.isPlayer) toast('Freeze: nobody close enough');
      break;
    }
    case 'lightning': {
      const near = BT.field.filter(x => x !== r && !x.bt.out && x.s.pos.distanceTo(pos) < 25).sort((a, b) => a.s.pos.distanceToSquared(pos) - b.s.pos.distanceToSquared(pos)).slice(0, 3);
      SFX.play('thunder', r.isPlayer || near.includes(player) ? 1 : .5); if (r.isPlayer || near.includes(player)) flashScreen();
      for (const x of near) { strike(x.s.pos); if (hitRacer(x, 'slow', r, 'Lightning') === 'hit') x.fx.slow = 2.5; }
      if (r.isPlayer && !near.length) toast('Lightning: nobody within reach');
      break;
    }
    case 'star':
      if (F.rainbow <= 0) r.baseCol.copy(r.paint.color);
      F.rainbow = 5; r.s.boostLvl = 3; if (e) e.star = new Set();
      sfxAt('rainbow', pos); ringAt(pos, '#ffc531', 5, .5); break;
  }
  return true;
}
function ebAIGo(r, nd) { // when a computer kart uses one of the new items
  const s = r.s, a = r.ai;
  switch (r.item) {
    case 'repair': return r.eb.hp < EB_HEARTS;
    case 'shield': return threatened(r) || a.itemT > 15;
    case 'magnet': return EB.crystals.some(c => c.state === 'up' && c.tier !== 'gold' && c.p.distanceTo(s.pos) < 18) || a.itemT > 6;
    case 'freeze': return nd < 40;
    case 'lightning': return BT.field.some(x => x !== r && !x.bt.out && !ebAnswering(x) && x.s.pos.distanceTo(s.pos) < 22);
    case 'star': return nd < 24;
  }
  return true;
}

/* ---------- the computer karts go for crystals when their hands are empty ---------- */
function ebGoal(r) {
  if (r.eb.cool > 0) return false;
  const s = r.s; let best = null, bd = Infinity;
  for (const c of EB.crystals) {
    if (c.state !== 'up' || c.spawn < .5) continue;
    const dx = c.p.x - s.pos.x, dz = c.p.z - s.pos.z, cost = (Math.hypot(dx, dz) + 10 * Math.abs(wrapA(Math.atan2(dx, dz) - s.heading))) * (c.tier === 'gold' ? .5 : c.tier === 'purple' ? .8 : 1);
    if (cost < bd) { bd = cost; best = c; }
  }
  if (!best) return false;
  r.bb.gx = best.p.x; r.bb.gz = best.p.z; r.bb.foe = null; return true;
}

/* ---------- one English Battle frame (after the karts moved) ---------- */
function ebUpdate(dt) {
  for (const b of boxes) { b.state = 'gone'; b.t = 0; } // no item boxes in English Battle
  for (const c of EB.crystals) if (c.state === 'gone' && c.tier !== 'gold' && (c.back -= dt) <= 0) ebPlace(c);
  const gold = EB.crystals.find(c => c.tier === 'gold');
  if (gold && gold.state === 'gone' && race.state === 'racing' && race.time >= EB.goldT && EB.dur - race.time > 15) {
    ebPlace(gold); pop('Golden crystal!', '#ffc531'); toast('A golden crystal appeared. Spell the word to win a golden item!'); SFX.play('eask', .8);
  }
  for (const r of BT.field) {
    const e = r.eb; if (!e) continue;
    if (e.down > 0) { if ((e.down -= dt) <= 0 && race.state === 'racing') ebRespawn(r); continue; }
    if (e.prot > 0) { e.prot = Math.max(0, e.prot - dt); r.obj.visible = e.prot <= 0 || e.ans || Math.sin(t * 22) > -.3; }
    if (e.cool > 0) e.cool -= dt;
    if (e.frozen > 0) { e.frozen -= dt; r.s.speed = 0; if (Math.random() < dt * 14) emitSpark(iv1.copy(r.s.pos).add(iv2.set(rr(-1, 1), rr(.2, 1.8), rr(-1, 1))), iv2.set(0, rr(.5, 1.5), 0), IC.set('#cdefff'), .3); }
    if (e.mag > 0) {
      e.mag -= dt;
      for (const c of EB.crystals) if (c.state === 'up' && c.tier !== 'gold') { iv1.subVectors(r.s.pos, c.p); iv1.y = 0; const d = iv1.length(); if (d < 18 && d > .5) c.p.addScaledVector(iv1, Math.min(1, 16 * dt / d)); }
    }
    if (e.ans) {
      r.s.speed = 0;
      if (!r.isPlayer && race.time - e.ans.at >= e.ans.wait) { const ok = Math.random() < (EB_ACC[race.diff] || .75); ebAnswer(r, ok, null); ebFinish(r, ok ? ebRewards(r, e.ans.tier)[0] : null); }
      continue;
    }
    if (race.state !== 'racing' || r.bt.out) continue;
    for (const c of EB.crystals) {
      if (c.state !== 'up' || c.spawn < .5) continue;
      iv1.subVectors(r.s.pos, c.p); iv1.y = 0; if (iv1.lengthSq() > 5.8) continue;
      if (r.item || r.rolling || r.pending || e.cool > 0) { if (r.isPlayer && race.time > EB.hintT) { EB.hintT = race.time + 4; toast(e.cool > 0 ? 'Wait a moment before the next crystal' : 'Use your item first, then grab a crystal'); } break; }
      ebTouch(c, r); break;
    }
  }
  if (EB.card) ebCardFrame();
  ebAnimCrystals(dt);
}

/* ---------- your question card: the battle goes on around you while you answer (you are safe in the bubble) ---------- */
function ebOpen(tier) {
  const q = ebQuestion(tier); if (!q) return false;
  const lim = EB.qt ? EB.qt + (q.type === 'spell' ? 10 : 0) : 0;
  EB.card = { phase: 'q', q, tier, at: race.time, lim, fbT: 0, opts: null, sel: -1, openT: performance.now() };
  EB.run.qn++;
  for (const k in input) input[k] = false;
  SFX.play('eask'); ebRenderQ(); $('ebAsk').hidden = false;
  $('ebCard').focus({ preventScroll: true });
  if (q.sayFirst) enSay(q.sayFirst);
  logEvent({ type: 'question', pack: q.pid, item: q.k, kind: q.type, mode: 'ebattle', tier });
  return true;
}
function ebTag(tier, extra) { return EB_CRYSTAL[tier].name + ' crystal · ' + extra; }
function ebRenderQ() {
  const C = EB.card, q = C.q, pk = EN.byId[q.pid] || NH.byId[q.pid], card = $('ebCard');
  card.className = 'ecard ebcard t-' + C.tier;
  $('ebTag').textContent = ebTag(C.tier, q.label + (pk ? ' · ' + pk.name : ''));
  const pic = $('ebPic'); pic.innerHTML = '';
  if (q.pic) pic.appendChild(enPicEl(q.pic));
  else if (q.type === 'word') pic.appendChild(enSpan('eword', q.word));
  else if (q.big) pic.appendChild(enSpan('eword nhbig' + (q.big.length > 12 ? ' long' : ''), q.big));
  else if (q.sayFirst) { const b = document.createElement('button'); b.type = 'button'; b.className = 'eabig'; b.textContent = '🔊'; b.setAttribute('aria-label', 'Hear it again'); b.onclick = () => enSay(q.sayFirst); pic.appendChild(b); }
  pic.hidden = !pic.children.length && !pic.firstChild;
  const h = $('ebQt'); h.innerHTML = '';
  if (q.type === 'fill') { const [a, b] = q.prompt.split('___'); h.appendChild(enSpan('', a)); h.appendChild(enSpan('blank', '___')); h.appendChild(enSpan('', b)); }
  else h.textContent = q.prompt;
  const box = $('ebOpts'); box.innerHTML = ''; EB.btns = [];
  $('ebSpell').hidden = q.type !== 'spell';
  if (q.type === 'spell') { ebRenderSpell(); box.hidden = true; }
  else {
    box.hidden = false;
    const long = q.opts.some(o => o.t && o.t.length > 14);
    box.className = 'eaopts' + (long ? ' long' : q.opts.length === 3 ? ' three' : '');
    q.opts.forEach((o, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'eaopt' + (o.pic ? ' pic' : '');
      b.appendChild(o.pic ? enPicEl(o.pic) : enSpan('', o.t));
      b.setAttribute('aria-label', (i + 1) + ': ' + (o.t || 'picture ' + (i + 1)));
      b.onclick = () => ebChoose(i);
      box.appendChild(b); EB.btns.push(b);
    });
  }
  $('ebFb').textContent = ''; $('ebSay').hidden = !(q.sayFirst && enSpeechOK());
  $('ebKeys').textContent = q.type === 'spell' ? (isTouch ? 'Tap the letters in order.' : 'Type the word or tap the letters.') : isTouch ? 'Tap an answer. You are safe in the bubble.' : 'Press ' + q.opts.map((_, i) => i + 1).join(', ').replace(/, (\d)$/, ' or $1') + ', or click an answer. You are safe in the bubble.';
  ebTimer();
}
function ebRenderSpell() {
  const q = EB.card.q, slots = $('ebSlots'), tiles = $('ebTiles'); slots.innerHTML = ''; tiles.innerHTML = ''; EB.tiles = [];
  for (let k = 0; k < q.word.length; k++) slots.appendChild(enSpan('ebslot' + (k < q.typed.length ? ' on' : ''), q.typed[k] ? q.typed[k].l : ''));
  q.tiles.forEach((l, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ebtile'; b.textContent = l;
    b.disabled = q.typed.some(x => x.i === i); b.setAttribute('aria-label', 'Letter ' + l);
    b.onclick = () => ebTile(i); tiles.appendChild(b); EB.tiles.push(b);
  });
}
function ebTile(i) {
  const C = EB.card; if (!C || C.phase !== 'q' || C.q.type !== 'spell') return false;
  const q = C.q; if (q.typed.some(x => x.i === i) || q.typed.length >= q.word.length) return false;
  q.typed.push({ i, l: q.tiles[i] }); SFX.play('tick', .5); ebRenderSpell();
  if (q.typed.length === q.word.length) ebChoose(q.typed.map(x => x.l).join('') === q.word ? 0 : -1, true);
  return true;
}
function ebTypeLetter(l) { const q = EB.card.q, i = q.tiles.findIndex((x, k) => x === l && !q.typed.some(y => y.i === k)); return i >= 0 ? ebTile(i) : false; }
function ebUndo() { const C = EB.card; if (C && C.phase === 'q' && C.q.typed.length) { C.q.typed.pop(); ebRenderSpell(); } }
function ebTimer() {
  const C = EB.card; if (!C) return;
  const bar = $('ebBar'), lim = C.phase === 'reward' ? 10 : C.lim, left = lim ? Math.max(0, lim - (race.time - C.at)) : 0;
  $('ebTime').textContent = lim && C.phase !== 'fb' ? Math.ceil(left) + ' s' : '';
  bar.style.width = lim && C.phase !== 'fb' ? (left / lim * 100).toFixed(1) + '%' : '0%';
  bar.parentNode && bar.parentNode.classList && bar.parentNode.classList.toggle('low', !!lim && left < 4);
}
function ebChoose(i, force) { // an answer (for spelling: 0 is right, -1 wrong); a missing answer is a time-out
  const C = EB.card; if (!C || C.phase !== 'q') return false;
  if (!force && performance.now() - C.openT < 300) return false;
  const q = C.q, spell = q.type === 'spell', ok = spell ? i === 0 : i === q.ans;
  if (!spell && i !== null && !(i >= 0 && i < q.opts.length)) return false;
  ebAnswer(player, ok, q);
  C.phase = 'fb'; C.ok = ok; C.fbT = race.time + (ok ? 1.1 : 2.8);
  if (!spell) EB.btns.forEach((b, k) => { b.disabled = true; b.classList.remove('sel'); if (k === q.ans) b.classList.add('good'); else if (k === i) b.classList.add('bad'); });
  else { for (const b of EB.tiles) b.disabled = true; const slots = $('ebSlots'); slots.innerHTML = ''; for (const l of q.word) slots.appendChild(enSpan('ebslot on ' + (ok ? 'good' : 'show'), l)); }
  $('ebCard').classList.add(ok ? 'right' : 'wrong');
  if (q.type === 'listen' || q.type === 'word') { const pic = $('ebPic'); pic.innerHTML = ''; pic.appendChild(enPicEl(q.answerPic)); pic.appendChild(enSpan('eword small', q.answer)); pic.hidden = false; }
  else if (q.en && q.ja) { const pic = $('ebPic'); pic.innerHTML = ''; pic.appendChild(enSpan('eword small', q.en)); pic.appendChild(enSpan('nhja', q.ja)); pic.hidden = false; }
  if (q.type === 'fill') { const h = $('ebQt'), [a, b] = q.prompt.split('___'); h.innerHTML = ''; h.appendChild(enSpan('', a)); h.appendChild(enSpan('blank done', q.answer)); h.appendChild(enSpan('', b)); }
  $('ebFb').textContent = ok ? EN_PRAISE[Math.floor(Math.random() * EN_PRAISE.length)] + ' +' + EB_PTS.right + ' points'
    : (i === null ? 'Time is up. ' : 'Nice try! ') + (q.type === 'reply' ? 'The best answer is “' + q.answer + '”.' : 'The answer is “' + q.answer + '”.');
  $('ebSay').hidden = !enSpeechOK(); $('ebKeys').textContent = ok ? 'Now pick your item.' : 'No item this time. Keep going!';
  SFX.play(ok ? 'eright' : 'ewrong'); enSay(q.sayAfter); ebTimer();
  if (ok) pop('+' + EB_PTS.right, '#22b35e');
  return true;
}
function ebRewardCard() {
  const C = EB.card; C.phase = 'reward'; C.at = race.time; C.opts = ebRewards(player, C.tier); C.openT = performance.now();
  $('ebCard').classList.remove('right', 'wrong');
  $('ebTag').textContent = ebTag(C.tier, 'Pick one item');
  $('ebPic').innerHTML = ''; $('ebPic').hidden = true; $('ebSpell').hidden = true;
  $('ebQt').textContent = 'Great! Choose your item.'; $('ebFb').textContent = ''; $('ebSay').hidden = true;
  const box = $('ebOpts'); box.innerHTML = ''; box.hidden = false; box.className = 'eaopts three ebitems'; EB.btns = [];
  C.opts.forEach((id, i) => {
    const it = ITEM[id], b = document.createElement('button'); b.type = 'button'; b.className = 'eaopt ebitem' + (EB_TIER.gold.includes(id) ? ' gold' : EB_TIER.purple.includes(id) ? ' purple' : '');
    const img = document.createElement('img'); img.src = it.icon; img.alt = ''; b.appendChild(img);
    const tx = document.createElement('span'); tx.appendChild(enSpan('ebin', ebName(id))); tx.appendChild(enSpan('ebid', ebDesc(id))); b.appendChild(tx);
    b.setAttribute('aria-label', (i + 1) + ': ' + ebName(id) + '. ' + ebDesc(id));
    b.onclick = () => ebPick(i); box.appendChild(b); EB.btns.push(b);
  });
  $('ebKeys').textContent = isTouch ? 'Tap an item.' : 'Press 1, 2 or 3, or click an item.';
  ebTimer(); setTimeout(() => { if (EB.card && EB.card.phase === 'reward' && EB.btns[0]) EB.btns[0].focus({ preventScroll: true }); }, 0);
}
function ebPick(i, force) {
  const C = EB.card; if (!C || C.phase !== 'reward' || !(i >= 0 && i < C.opts.length)) return false;
  if (!force && performance.now() - C.openT < 250) return false;
  const id = C.opts[i]; ebClose(); ebFinish(player, id); return true;
}
function ebCardFrame() {
  const C = EB.card;
  if (!player.eb || !player.eb.ans) { ebClose(); return; }
  if (EB.auto && performance.now() - C.openT > 350) {
    if (C.phase === 'q') { const right = EB.auto === 'right' || (EB.auto === 'mix' && Math.random() < .7); C.q.type === 'spell' ? ebChoose(right ? 0 : -1, true) : ebChoose(right ? C.q.ans : (C.q.ans + 1) % C.q.opts.length, true); }
    else if (C.phase === 'reward') ebPick(0, true);
  }
  if (!EB.card) return;
  if (C.phase === 'q' && C.lim && race.time - C.at >= C.lim) ebChoose(null, true);
  else if (C.phase === 'fb' && race.time >= C.fbT) { if (C.ok) ebRewardCard(); else { ebClose(); ebFinish(player, null); } }
  else if (C.phase === 'reward' && race.time - C.at >= 10) ebPick(0, true);
  else ebTimer();
}
function ebClose() { if (!EB.card) return; EB.card = null; $('ebAsk').hidden = true; enHush(); canvas.focus({ preventScroll: true }); }

/* keys while your card is up: 1 to 4 answer, letters spell, Backspace undoes, Enter goes on; driving keys wait */
on(window, 'keydown', e => {
  if (!EB.card || !EBX() || e.code === 'Tab' || e.code === 'Escape') return;
  const C = EB.card, act = document.activeElement, enter = e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space';
  if (enter && act && act.tagName === 'BUTTON' && act !== canvas) return; // a focused button works as a button
  e.stopImmediatePropagation(); e.preventDefault();
  if (e.repeat) return;
  if (C.phase === 'fb') { if (enter) C.fbT = Math.min(C.fbT, race.time); return; }
  const d = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
  if (C.phase === 'reward') { if (d) ebPick(+d[1] - 1); return; }
  if (C.q.type === 'spell') { const m = /^Key([A-Z])$/.exec(e.code); if (m) ebTypeLetter(m[1].toLowerCase()); else if (e.code === 'Backspace') ebUndo(); return; }
  if (d && +d[1] <= C.q.opts.length) ebChoose(+d[1] - 1);
}, true);
$('ebSay').onclick = () => { const C = EB.card; if (C) enSay(C.phase === 'q' ? C.q.sayFirst : C.q.sayAfter); };
$('ebDel').onclick = () => ebUndo();

/* ---------- start, rank, HUD, minimap and the end ---------- */
function ebBegin() { // from beginBattle, after the karts are on the floor
  for (const r of BT.field) { r.eb = newEb(); ebBubble(r, null); }
  EB.run = ebDeck(); EB.run.qn = 0; EB.hud = ''; EB.hp = -1; EB.hintT = 0; EB.result = null; ebClose();
  for (const b of boxes) { b.state = 'gone'; b.t = 0; }
  ebCrystalsReset(); ebWorld.visible = true; ebAnimCrystals(0);
}
function ebRank() {
  const f = BT.field; for (const r of racers) r.place = 1;
  if (!f.length || !f[0].eb) { BT.rank = f.slice(); return; }
  const sorted = f.slice().sort((a, b) => b.eb.pts - a.eb.pts || b.eb.right - a.eb.right || b.eb.ko - a.eb.ko);
  let prev = null;
  sorted.forEach((r, k) => { r.bt.place = prev && prev.eb.pts === r.eb.pts && prev.eb.right === r.eb.right && prev.eb.ko === r.eb.ko ? prev.bt.place : k + 1; prev = r; });
  BT.rank = sorted;
}
function ebHud(force) {
  const e = player.eb, left = EB.dur - race.time, txt = clockStr(left) + '|' + (e ? e.pts + ':' + e.right + ':' + player.bt.place : '');
  if (txt !== EB.hud || force) {
    EB.hud = txt; $('bTime').textContent = clockStr(left);
    $('bLeft').textContent = e ? e.pts + ' point' + (e.pts === 1 ? '' : 's') + ' · ' + ord(player.bt.place) : '';
    const fin = race.state === 'racing' && left <= 10; $('bBox').classList.toggle('final', fin);
    const n = Math.ceil(left); if (fin && n !== BT.beepN && n > 0) { BT.beepN = n; SFX.play('beep', .7); }
  }
  const hp = e ? (e.down > 0 ? -Math.ceil(e.down) : e.hp) : EB_HEARTS;
  if (hp !== EB.hp || force) {
    EB.hp = hp; const n = Math.max(0, hp);
    $('balIcons').innerHTML = [0, 1, 2].map(k => '<i class="ebh' + (k < n ? ' on' : '') + '">❤</i>').join('');
    $('balTxt').textContent = hp < 0 ? 'Back in ' + -hp : n + ' heart' + (n === 1 ? '' : 's');
    if (BT.field.length) bump($('balBox'));
  }
}
function ebMini(g, c, k) { for (const x of EB.crystals) if (x.state === 'up') { g.beginPath(); g.arc(c + x.p.x * k, c + x.p.z * k, x.tier === 'gold' ? 8 : 5, 0, TAU); g.fillStyle = EB_CRYSTAL[x.tier].col; g.fill(); g.lineWidth = 2; g.strokeStyle = '#ffffff'; g.stroke(); } }
function ebEnd(why) { // time is up: most points wins
  ebClose();
  for (const r of BT.field) if (r.eb && r.eb.ans) { r.eb.ans = null; ebBubble(r, null); }
  battleRank();
  race.state = 'finish'; race.finishT = 0; race.camA = K.heading + Math.PI * .75;
  for (const r of BT.field) { r.done = true; r.place = r.bt.place; }
  const firsts = BT.rank.filter(r => r.bt.place === 1);
  BT.winner = firsts.find(r => !r.bt.out) || (!player.bt.out ? player : null) || firsts[0];
  raceUI('finish'); camOverride = true;
  for (const r of BT.field) if (!r.bt.out) charsOnFinish(r);
  const me = player.bt.place, draw = me === 1 && firsts.length > 1;
  pop(draw ? "It's a draw!" : me === 1 ? 'You win!' : 'Time up! ' + ord(me), me === 1 ? '#ffc531' : '#2f7bff');
  toast('Time is up. The most points wins.');
  SFX.play('finish'); race.musicT = 1; startConfetti(me === 1 ? 1 : .45);
  if (player.rolling) { clearTimeout(rollTimer); player.rolling = false; }
  logEvent({ type: 'battleEnd', why, place: me, mode: 'ebattle' });
}

/* ---------- results, awards and the practice record (this device only) ---------- */
const ebStats = () => { const s = PracticeStore.read(EB_KEY, null); return s && s.v === 1 && typeof s.arenas === 'object' ? s : { v: 1, played: 0, wins: 0, asked: 0, right: 0, best: 0, arenas: {}, last: null }; };
function saveEBattle(win, pts, run) {
  const s = ebStats(), a = s.arenas[ARENA.id] || (s.arenas[ARENA.id] = { played: 0, wins: 0 });
  s.played++; a.played++; if (win) { s.wins++; a.wins++; }
  s.asked += run.asked; s.right += run.right; s.best = Math.max(s.best, pts);
  s.last = { arena: ARENA.id, level: run.level, topic: run.topic, dur: EB.dur, qt: EB.qt };
  PracticeStore.write(EB_KEY, s); return s;
}
function ebAwards() {
  const f = BT.field.filter(r => r.eb), top = (score, tie) => f.slice().sort((a, b) => score(b) - score(a) || (tie ? tie(b) - tie(a) : 0))[0];
  const acc = r => { const n = r.eb.right + r.eb.wrong; return n ? r.eb.right / n : 0; };
  const nm = r => r.isPlayer ? 'You' : r.name;
  const out = [];
  const em = top(r => r.eb.right, acc); if (em && em.eb.right) out.push({ id: 'english', icon: '📚', name: 'English Master', who: nm(em), why: em.eb.right + ' right answer' + (em.eb.right === 1 ? '' : 's') });
  const bd = top(r => r.eb.att + r.eb.ko, r => r.eb.ko); if (bd && bd.eb.att) out.push({ id: 'driver', icon: '🏎️', name: 'Best Driver', who: nm(bd), why: bd.eb.att + ' heart' + (bd.eb.att === 1 ? '' : 's') + ' taken' });
  const df = top(r => r.eb.blocks, r => -r.eb.outs); if (df) out.push({ id: 'defender', icon: '🛡️', name: 'Best Defender', who: nm(df), why: df.eb.blocks ? df.eb.blocks + ' attack' + (df.eb.blocks === 1 ? '' : 's') + ' blocked' : df.eb.outs ? 'knocked out the fewest times' : 'never knocked out' });
  const mvp = BT.rank[0]; if (mvp && mvp.eb) out.push({ id: 'mvp', icon: '🏆', name: 'Battle MVP', who: nm(mvp), why: mvp.eb.pts + ' points' });
  return out;
}
function ebResults() {
  battleRank(); race.state = 'bres';
  const e = player.eb, me = player.bt.place, firsts = BT.rank.filter(r => r.bt.place === 1).length, win = me === 1 && firsts === 1, draw = me === 1 && firsts > 1;
  const run = EB.run || { asked: 0, right: 0, missed: [], log: [], level: EN.level, topic: EN.topic, best: 0 }, stats = saveEBattle(win, e.pts, run), asked = e.right + e.wrong;
  $('ebrTitle').textContent = win ? 'You win!' : draw ? "It's a draw!" : 'You finished ' + ord(me) + '!';
  $('ebrSub').textContent = DIFF[race.diff].label + ' English Battle in ' + ARENA.name + ' · ' + EN_LEVELS[run.level] + ', ' + enTopicName(run.level, run.topic) + ' · ' + clockStr(EB.dur);
  const cell = (n, l) => '<div><b>' + n + '</b><small>' + l + '</small></div>';
  $('ebrStats').innerHTML = cell(e.pts, 'points') + cell(e.right, 'right') + cell(e.wrong, 'wrong') + cell(asked ? Math.round(e.right / asked * 100) + '%' : '–', 'accuracy') + cell(e.att, 'attacks') + cell(e.ko, 'knock-outs') + cell(e.blocks, 'blocks');
  $('ebrAwards').innerHTML = ebAwards().map(a => '<li class="' + (a.who === 'You' ? 'me' : '') + '"><span class="ai">' + a.icon + '</span><b>' + a.name + '</b><span>' + esc(a.who) + '</span><small>' + esc(a.why) + '</small></li>').join('');
  $('ebrList').innerHTML = BT.rank.map(r => `<li class="${r.isPlayer ? 'me' : ''}"><b>${ord(r.bt.place)}</b><i style="background:${racerColor(r)}"></i><span>${r.isPlayer ? 'You' : esc(r.name)}</span><span>${r.eb.pts} pts</span><small>${r.eb.right} right · ${r.eb.ko} KO</small></li>`).join('');
  const ul = $('ebrMiss'); ul.innerHTML = ''; const seen = new Set();
  for (const m of run.missed) {
    const key = m.pid + ':' + m.k; if (seen.has(key) || seen.size >= 8) continue; seen.add(key);
    const li = document.createElement('li'); if (m.pic) li.appendChild(enPicEl(m.pic));
    const tx = document.createElement('span');
    if (m.full) { const [a, b] = m.prompt.split('___'); tx.appendChild(enSpan('', a)); tx.appendChild(enSpan('ans', m.answer)); tx.appendChild(enSpan('', b)); }
    else if (m.type === 'reply') { tx.appendChild(enSpan('', m.prompt + ' ')); tx.appendChild(enSpan('ans', m.answer)); }
    else if (m.en && m.ja) { tx.appendChild(enSpan('ans', m.en)); tx.appendChild(enSpan('nhja', ' ' + m.ja)); }
    else tx.appendChild(enSpan('ans', m.answer));
    li.appendChild(tx);
    if (enSpeechOK()) { const b = document.createElement('button'); b.type = 'button'; b.textContent = '🔊'; b.setAttribute('aria-label', 'Hear: ' + m.say); b.onclick = () => enSay(m.say); li.appendChild(b); }
    ul.appendChild(li);
  }
  $('ebrMissBox').hidden = !seen.size;
  $('ebrRec').textContent = 'On this device: ' + stats.wins + ' win' + (stats.wins === 1 ? '' : 's') + ' in ' + stats.played + ' English Battle' + (stats.played === 1 ? '' : 's') + ', ' + stats.right + ' of ' + stats.asked + ' questions right. Best score: ' + stats.best + ' points.';
  EB.result = Object.freeze({ arena: ARENA.id, place: me, win, draw, points: e.pts, right: e.right, wrong: e.wrong, attacks: e.att, kos: e.ko, blocks: e.blocks, level: run.level, topic: run.topic });
  Host.call('reportRaceResult', Object.freeze({ practice: true, mode: 'englishBattle', arena: ARENA.id, place: me, points: e.pts, difficulty: race.diff, rivals: BT.field.length - 1, time: EB.dur, coins: 0 }));
  Host.call('reportLearning', Object.freeze({ practice: true, mode: 'englishBattle', level: run.level, topic: run.topic, asked: run.asked, right: run.right, bestStreak: run.best, answers: Object.freeze(run.log.slice()) }));
  raceUI('bres');
  setTimeout(() => { if (race.state === 'bres') $('ebrAgain').focus({ preventScroll: true }); }, 50);
}

/* ---------- the English Battle menu: arena, questions (the same picker as English Challenge), rivals, difficulty, time ---------- */
const EBQ = { moved: false, home: null };
function ebQHost(here) { // the level, topic and grade-and-unit picker move into this menu while it is open
  const lvl = $('eLnh').parentNode && $('eLnh').parentNode.parentNode, slot = $('ebQ'), menu = $('eMenu');
  const parts = [lvl, $('eTopicsH'), $('eTopics'), $('eNH'), $('eVoiceRow')];
  if (!lvl || !slot || here === EBQ.moved) return;
  if (here) { EBQ.home = lvl.parentNode; for (const el of parts) slot.appendChild(el); }
  else {
    const rules = menu.querySelector('.rules');
    if (EBQ.home) EBQ.home.insertBefore(lvl, EBQ.home.firstChild);
    for (const el of parts.slice(1)) menu.insertBefore(el, rules);
  }
  EBQ.moved = here;
}
function ebSeg(ids, on) { for (const [id, v] of ids) { const b = $(id); if (!b) continue; const yes = v === on; b.classList.toggle('on', yes); b.setAttribute('aria-checked', yes); } }
function ebRenderMenu() {
  ebQHost(true); renderEnglishMenu();
  if (!ARENA_BY[BT.sel]) BT.sel = 'plaza';
  ebSeg(ARENAS.map(A => ['ebA_' + A.id, A.id]), BT.sel);
  for (const A of ARENAS) { const b = $('ebA_' + A.id); if (b) b.querySelector('small').textContent = A.blurb; }
  ebSeg([3, 5, 7].map(n => ['ebR' + n, n]), BT.rivals); setDiff(race.diff);
  ebSeg([180, 300, 420].map(n => ['ebT' + n / 60, n]), EB.dur); ebSeg([10, 20, 0].map(n => ['ebQ' + n, n]), EB.qt);
  const blocked = $('eStart').disabled, go = $('ebGo');
  go.disabled = blocked; go.textContent = blocked ? $('eStart').textContent : 'Start English Battle';
  const st = ebStats();
  $('ebRec').textContent = st.played ? 'On this device: ' + st.wins + ' win' + (st.wins === 1 ? '' : 's') + ' in ' + st.played + ' English Battle' + (st.played === 1 ? '' : 's') + '. Best score: ' + st.best + ' points.' : 'Answer right to get items. English and driving both win points!';
}
function showEBattleMenu() {
  clearGhost(); RM.kind = 'battle'; RM.tt = null; RM.gp = null; EB.on = true; enDrop(); ebClose();
  enPacks();
  if (!EN.ready) { const s = enStats(); if (s.last && EN_LEVELS[s.last.level]) { EN.level = s.last.level; EN.topic = s.last.topic || 'all'; } else if (nhReady()) EN.level = 'nh'; EN.ready = true; }
  const st = ebStats(); if (!EB.built && st.last) { if ([180, 300, 420].includes(st.last.dur)) EB.dur = st.last.dur; if ([0, 10, 20].includes(st.last.qt)) EB.qt = st.last.qt; } EB.built = true;
  const id = ARENA_BY[BT.sel] ? BT.sel : st.last && ARENA_BY[st.last.arena] ? st.last.arena : 'plaza'; BT.sel = id;
  const enter = () => {
    if (mode !== 'race' || RM.kind !== 'battle' || !ARENA || !EB.on) return;
    parkInArena(); enterMenuState('bmenu'); ebRenderMenu();
    setTimeout(() => { if (race.state === 'bmenu' && EB.on) $('ebGo').focus({ preventScroll: true }); }, 50);
  };
  if (ARENA) enter();
  else showLoading('Building ' + ARENA_BY[id].name + '…', () => { if (mode === 'race' && RM.kind === 'battle' && EB.on) { buildArena(ARENA_BY[id]); enter(); } });
}
function ebUI(st, bt, driving) { // from battleUI
  const eb = bt && ebMenuOn();
  $('ebMenu').hidden = !(eb && st === 'bmenu'); $('ebRes').hidden = !(eb && st === 'bres');
  if (EB.world) EB.world.visible = !!(EBX() && (driving || st === 'bres'));
  if (EB.card && !(EBX() && st === 'racing')) ebClose();
  if (!EBX()) for (const r of racers) if (r.ebB) r.ebB.visible = false;
}
$('ebGo').onclick = () => { if (!$('ebGo').disabled) startBattleFromMenu(); };
$('ebExit').onclick = () => showModes();
$('ebrAgain').onclick = () => { BT.sel = ARENA ? ARENA.id : BT.sel; startBattleFromMenu(); };
$('ebrSet').onclick = () => showEBattleMenu();
$('ebrModes').onclick = () => showModes();
for (const A of ARENAS) $('ebA_' + A.id).onclick = () => { BT.sel = A.id; ebRenderMenu(); };
for (const n of [3, 5, 7]) $('ebR' + n).onclick = () => { setRivals(n); ebRenderMenu(); };
for (const n of [3, 5, 7]) $('ebT' + n).onclick = () => { EB.dur = n * 60; ebRenderMenu(); };
for (const n of [10, 20, 0]) $('ebQ' + n).onclick = () => { EB.qt = n; ebRenderMenu(); };
if (window.__pinoTest) Object.assign(window.__pinoTest, { EB, EBX, EB_TIER, EB_CRYSTAL, EB_PTS, EB_KEY, showEBattleMenu, ebStats, ebQuestion, ebSpellWord, ebRewards, ebUse, ebHit, ebKO, ebRespawn, ebTouch, ebChoose, ebPick, ebTile, ebTypeLetter, ebAwards, ebRank, ebSafe, ebBusy, ebQHost, battleAlive, ebOpen, ebClose, ebDeck, ebUpdate });
