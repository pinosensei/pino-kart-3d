
/* =========================================================
   ENGLISH BATTLE (phase 17 Solo, phase 18 Team): drive free in a battle arena, drive into question crystals,
   answer English questions from the chosen grade and units, then pick one of three items.
   Three hearts, respawn after 5 seconds, points for answers and hits, most points wins.
   Phase 18 adds Team English Battle (Red against Blue, computer teammates, no hits on your own team,
   Repair and Shield can help a teammate, the team with most points wins) and 2 players on one device
   (the 2 Players split screen, each player with their own question card and question list).
   Classic Battle (balloons, item boxes) is untouched: every hook checks EBX() first.
   No Practice Coins, no Firebase, no student data. Records stay on this device (ebattle.v1 for Solo, ebteam.v1 for Team and 2 players).
   ========================================================= */
const EB_KEY = 'ebattle.v1', EB_HEARTS = 3, EB_RESPAWN = 5, EB_SPAWN_SAFE = 3;
const EB_ACC = { easy: .6, normal: .75, hard: .9 }; // how often computer karts answer right
const EB_CRYSTAL = { blue: { n: 8, back: 6, col: '#38bdf8', name: 'Blue' }, purple: { n: 3, back: 12, col: '#a855f7', name: 'Purple' }, gold: { n: 1, back: 45, col: '#ffc531', name: 'Golden' } };
const EB_TIER = { blue: ['ball', 'shield', 'repair', 'bomb', 'magnet'], purple: ['rocket', 'freeze', 'ghost'], gold: ['lightning', 'star'] };
const EB_PTS = { right: 10, hit: 5, ko: 15, block: 5, help: 5 }; // help: healing or shielding a teammate (Team only)
const EB_TEAM_KEY = 'ebteam.v1';
const EB_TEAMS = [{ id: 'red', name: 'Red', col: '#ef4444' }, { id: 'blue', name: 'Blue', col: '#3b82f6' }];
Object.assign(EB, { team: false, mp: false, mpWant: false, mates: 'same', layout: 'side', card2: null, run2: null, tp: [0, 0], winTeam: -1, padH: [{}, {}] });
Object.defineProperty(EB, 'deck', { configurable: true, get: () => EB.run ? EB.run.bag : [], set: v => { if (EB.run) EB.run.bag = v; } }); // Player 1's question list
const ebHuman = r => !!(r && (r.isPlayer || (r.human && MP.on && EB.mp))); // a person answers this kart's questions
const ebSlot = r => r && r.human ? 1 : 0; // 0: Player 1 (or you), 1: Player 2
const ebRacer = p => p ? MP.p2 : player;
const ebCard = p => p ? EB.card2 : EB.card;
function ebSetCard(p, c) { if (p) EB.card2 = c; else EB.card = c; }
const ebE = (p, id) => $(p ? id + '2' : id); // Player 2's card has the same parts, with a 2 after each id
const ebRunOf = r => r && r.human ? EB.run2 : EB.run;
const ebMate = (a, b) => !!(EB.team && a && b && a !== b && a.eb && b.eb && a.eb.team === b.eb.team); // no hits on your own team
const ebWho = r => EB.mp ? (r.isPlayer ? 'Player 1' : r.human ? 'Player 2' : r.name) : r.isPlayer ? 'You' : r.name;
function ebPop(r, msg, col) { if (r.human) { if (EB.mp) mpPop(r, msg, col); } else if (r.isPlayer) pop(msg, col); }
function ebToast(r, msg) { if (r.isPlayer && !MP.split) toast(msg); }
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
function ebSpot(minGap = 8, me = null) { // a free spot on the floor, away from karts (in Team: rival karts) and other crystals
  const A = ARENA; let best = null, bd = -1;
  for (let n = 0; n < 12; n++) {
    const a = rr(0, TAU), d = Math.sqrt(Math.random()) * A.R * .78, [x, z] = arenaSpot(Math.cos(a) * d, Math.sin(a) * d, 2.6);
    let near = Infinity;
    for (const r of BT.field) if (!r.bt.out && !(me && ebMate(me, r))) near = Math.min(near, Math.hypot(r.s.pos.x - x, r.s.pos.z - z));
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
const newEb = () => ({ hp: EB_HEARTS, pts: 0, right: 0, wrong: 0, att: 0, ko: 0, blocks: 0, outs: 0, down: 0, prot: 0, cool: 0, ans: null, frozen: 0, mag: 0, star: null, team: -1, helps: 0, hintT: 0 });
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
// each person has their own list (run.bag): Player 1's is EB.run, Player 2's is EB.run2
function ebDeck() { enPacks(); return newEnRun(); }
function ebDraw(test, run = EB.run) {
  if (!run) run = EB.run = ebDeck();
  if (!run.bag.length) run.bag = ebDeck().bag;
  if (test) {
    for (let pass = 0; pass < 2; pass++) {
      for (let k = 0; k < run.bag.length; k++) if (test(run.bag[k])) return run.bag.splice(k, 1)[0];
      if (pass) break;
      const old = run.bag, have = new Set(old.map(x => x[0] + '|' + x[1])); // none left of this kind: add a fresh round of the ones already asked
      run.bag = old.concat(ebDeck().bag.filter(x => !have.has(x[0] + '|' + x[1])));
    }
    return null;
  }
  return run.bag.shift();
}
function ebMissed(it, run = EB.run) { if (run) run.bag.splice(Math.min(run.bag.length, 4 + Math.floor(Math.random() * 3)), 0, it); }
function ebSpellWord(pk) { // a word that can be spelt with letter tiles: one word, 3 to 9 letters
  const [pid, k] = pk, p = EN.byId[pid] || NH.byId[pid]; if (!p) return null;
  let w = null, pic = null, ja = null;
  if (NH.byId[pid]) { const v = p.vocab[k]; w = v.en; ja = v.ja; } else if (p.words) { w = p.words[k][0]; pic = p.words[k][1]; }
  if (typeof w !== 'string') return null;
  w = w.trim(); if (!/^[A-Za-z]{3,9}$/.test(w)) return null;
  return { word: w.toLowerCase(), shown: w, pic, ja };
}
function ebQuestion(tier, run = EB.run) {
  if (tier === 'gold') { // spell the word with letter tiles
    const pk = ebDraw(x => !!ebSpellWord(x), run);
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
    const nh = EN.level === 'nh', pk = nh ? ebDraw(null, run) : (ebDraw(x => { const p = EN.byId[x[0]]; return !!(p && (p.fill || p.reply)); }, run) || ebDraw(null, run));
    if (!pk) return null;
    const P = NH.pool, k0 = P ? P.kind : null;
    if (nh && P) P.kind = 'jp2en';
    try { return enMake(pk[0], pk[1]); } finally { if (nh && P) P.kind = k0; }
  }
  const pk = ebDraw(null, run); return pk ? enMake(pk[0], pk[1]) : null;
}

/* ---------- a kart drives into a crystal ---------- */
function ebTouch(c, r) {
  c.state = 'gone'; c.t = 0; c.back = c.tier === 'gold' ? 0 : EB_CRYSTAL[c.tier].back;
  if (c.tier === 'gold') EB.goldT = race.time + EB_CRYSTAL.gold.back;
  iv2.copy(c.p).setY(1.4); const col = EB_CRYSTAL[c.tier].col;
  burstChunks(iv2, 16, [col, '#ffffff', col], 6); flashAt(iv2, col, 4.5, .3); ringAt(c.p, col, 3.6, .4);
  sfxAt('box', c.p, ebHuman(r) ? 1 : .6);
  r.s.speed = 0; r.s.boost = 0; endDrift(r, false);
  r.eb.ans = { tier: c.tier, at: race.time };
  ebBubble(r, c.tier);
  if (ebHuman(r)) { if (!ebOpen(c.tier, ebSlot(r))) { r.eb.ans = null; ebBubble(r, null); } }
  else { const d = { blue: [2, 4.5], purple: [3, 6], gold: [4, 8] }[c.tier]; r.eb.ans.wait = rr(d[0], d[1]) * (race.diff === 'hard' ? .8 : race.diff === 'easy' ? 1.25 : 1); }
  logEvent({ type: 'crystal', who: r.name, tier: c.tier });
}
function ebRewards(r, tier) { // three different items to choose from
  const hurt = r.eb.hp < EB_HEARTS || !!ebHurtMate(r), ok = id => id !== 'repair' || hurt;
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
  const run = ebHuman(r) ? ebRunOf(r) : null;
  if (run) {
    run.asked++;
    if (ok) { run.right++; run.streak++; run.best = Math.max(run.best, run.streak); }
    else { run.streak = 0; if (q) run.missed.push({ pid: q.pid, k: q.k, type: q.type, pic: q.answerPic || q.pic || null, prompt: q.prompt, answer: q.answer, full: q.full || null, say: q.sayAfter, en: q.en || null, ja: q.ja || null }); }
    if (q) run.log.push(Object.freeze({ pack: q.pid, item: q.k, type: q.type, tier: e.ans ? e.ans.tier : null, right: ok }));
  }
  if (!ok && q && q.pid) ebMissed([q.pid, q.k], run || EB.run);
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
  if (by && ebMate(r, by)) return; // a teammate never takes your hearts
  if (by && by.fx.rainbow > 0 && by.eb.star) { if (by.eb.star.has(r)) return; by.eb.star.add(r); } // Super Star: each kart only once
  e.hp = Math.max(0, e.hp - 1); popBalloon(r, e.hp);
  if (by) { by.eb.att++; by.eb.pts += EB_PTS.hit; }
  logEvent({ type: 'heart', who: r.name, by: by ? by.name : null, item: label || null, left: e.hp });
  if (e.hp <= 0) ebKO(r, by);
  else if (ebHuman(r)) ebPop(r, e.hp === 1 ? 'Last heart!' : e.hp + ' hearts left', '#ff4f6d');
  else if (by && ebHuman(by)) ebPop(by, '+' + EB_PTS.hit, '#22b35e');
  battleRank(); battleHud(true);
}
function ebBlock(r, from) { if (r.eb && from && from !== r) { r.eb.blocks++; r.eb.pts += EB_PTS.block; if (ebHuman(r)) ebPop(r, 'Blocked! +' + EB_PTS.block, '#0fa3b8'); } }
function ebKO(r, by) {
  const e = r.eb; e.down = EB_RESPAWN; e.outs++; r.bt.out = true; r.done = true;
  if (by) { by.eb.ko++; by.eb.pts += EB_PTS.ko; }
  r.item = null; r.uses = 0; r.pending = null;
  if (r.isPlayer) { if (player.rolling) { clearTimeout(rollTimer); player.rolling = false; } refreshSlot(); ebClose(0); } else { refreshBadge(r); if (r.human) ebClose(1); }
  iv1.copy(r.s.pos).setY(1.2);
  burstChunks(iv1, 22, [racerColor(r), '#ffffff', '#ffd23f'], 9); burstSparks(iv1, 18, '#ffffff', 8); ringAt(iv3.copy(r.s.pos).setY(.2), '#ffffff', 7, .5); flashAt(iv1, '#fff3c4', 7, .35);
  sfxAt('out', r.s.pos, ebHuman(r) ? 1.2 : 1);
  r.obj.visible = false;
  for (const o of live) if (!o.dead && o.target === r) popProj(o, '#ffffff');
  BT.due.push(r);
  if (r.isPlayer) {
    pop('Knocked out!', '#ff5a36'); ebToast(r, (by ? by.name + ' took your last heart.' : 'Your last heart is gone.') + ' You come back in ' + EB_RESPAWN + ' seconds.');
    BT.spect = by && !by.bt.out ? by : null; camOverride = true; $('ihud').hidden = true;
  } else if (ebHuman(r)) { ebPop(r, 'Knocked out! Back in ' + EB_RESPAWN, '#ff5a36'); MP.spect = by && !by.bt.out ? by : null; }
  if (by && ebHuman(by)) { ebPop(by, 'Knock-out! +' + (EB_PTS.hit + EB_PTS.ko), '#22b35e'); ebToast(by, 'You knocked out ' + r.name + '!'); }
  logEvent({ type: 'out', who: r.name, by: by ? by.name : null, mode: 'ebattle' });
}
function ebRespawn(r) {
  const e = r.eb, [x, z] = ebSpot(14, r), s = r.s, pos = s.pos;
  Object.assign(s, newKart(), { pos }); pos.set(x, 0, z); s.heading = s.mv = Math.atan2(-x, -z); s.idx = arenaIdx(x, z); s.prog = 0;
  clearRacerFx(r); r.item = null; r.uses = 0; r.pending = null; r.rolling = false;
  e.hp = EB_HEARTS; e.down = 0; e.prot = EB_SPAWN_SAFE; e.ans = null; e.frozen = 0; e.mag = 0; e.star = null; e.cool = 0;
  r.bt.out = false; r.done = false; r.obj.visible = true; ebBubble(r, null);
  if (r.balls) for (const b of r.balls) b.visible = true;
  if (r.bb) { r.bb.foe = null; r.bb.goalT = 0; }
  poseKart(r); if (!r.isPlayer) refreshBadge(r);
  ringAt(iv1.set(x, .2, z), EB.team ? EB_TEAMS[e.team].col : '#ffffff', 5, .45); sfxAt('land', pos, ebHuman(r) ? 1 : .5);
  if (r.isPlayer) { camOverride = false; $('ihud').hidden = false; refreshSlot(); pop('Back in!', '#22b35e'); }
  else if (ebHuman(r)) { MP.spect = null; ebPop(r, 'Back in!', '#22b35e'); }
}

/* ---------- teams: Red against Blue ---------- */
let ebTeamGeo = null; const ebTeamMat = [];
function ebTeamRing(r) { // a ring in the team colour under each kart
  if (!ebTeamGeo) { ebTeamGeo = new THREE.RingGeometry(1.7, 2.25, 32).rotateX(-Math.PI / 2); for (const T of EB_TEAMS) ebTeamMat.push(fxMat({ color: T.col, opacity: .75, side: THREE.DoubleSide })); }
  if (!r.ebT) { r.ebT = new THREE.Mesh(ebTeamGeo, ebTeamMat[0]); r.ebT.position.y = .07; r.ebT.renderOrder = 2; r.obj.add(r.ebT); }
  const on = EB.team && r.eb && r.eb.team >= 0; r.ebT.visible = on;
  if (on) r.ebT.material = ebTeamMat[r.eb.team];
}
function ebTeams() { // from ebBegin: share the karts out, colour them and put each team on its own side
  const f = BT.field, n = f.length, half = n / 2, size = [0, 0];
  for (const r of f) r.eb.team = -1;
  if (EB.team) {
    player.eb.team = 0; size[0]++;
    if (EB.mp && MP.p2 && MP.p2.eb) { const t = EB.mates === 'vs' ? 1 : 0; MP.p2.eb.team = t; size[t]++; }
    for (const r of f) if (r.eb.team < 0) { const t = size[0] < half ? 0 : 1; r.eb.team = t; size[t]++; }
    const A = ARENA, seen = [0, 0];
    for (const r of f) {
      const t = r.eb.team, j = seen[t]++, a = (t ? -Math.PI / 2 : Math.PI / 2) + (j - (size[t] - 1) / 2) * Math.min(.5, 2.4 / Math.max(1, size[t])), [x, z] = arenaSpot(Math.cos(a) * A.spawnR, Math.sin(a) * A.spawnR, 3);
      battleReset(r, x, z, Math.atan2(-x, -z));
      if (r.balMat) { r.balMat.color.set(EB_TEAMS[t].col); r.balMat.emissive.set(EB_TEAMS[t].col); } // the hearts above the kart take the team colour
      syncBalloons(r, 0);
    }
  }
  for (const r of racers) ebTeamRing(r);
}
function ebHurtMate(r) { // the nearest teammate who has lost a heart (within 40 m)
  if (!EB.team || !r.eb) return null;
  let best = null, bd = 40;
  for (const x of BT.field) if (ebMate(r, x) && !x.bt.out && x.eb.down <= 0 && x.eb.hp < EB_HEARTS) { const d = x.s.pos.distanceTo(r.s.pos); if (d < bd) { bd = d; best = x; } }
  return best;
}
function ebHelp(r, m, what) { // Repair or Shield used on a teammate: +5 for the helper
  r.eb.helps++; r.eb.pts += EB_PTS.help;
  ringAt(iv1.copy(m.s.pos).setY(.2), what === 'Repair' ? '#22b35e' : '#38e1ff', 5, .45);
  if (ebHuman(r)) ebPop(r, what + ' for ' + (ebHuman(m) ? ebWho(m) : m.name) + ' +' + EB_PTS.help, '#22b35e');
  if (ebHuman(m)) ebPop(m, (ebHuman(r) ? ebWho(r) : r.name) + (what === 'Repair' ? ' fixed a heart!' : ' shielded you!'), '#22b35e');
  logEvent({ type: 'help', who: r.name, to: m.name, item: what });
  battleRank(); battleHud(true);
}

/* ---------- using the items ---------- */
function ebUse(r, id) { // called first by useItem; true means English Battle handled the item
  const e = r.eb; if (e) e.prot = 0; // using an item ends the protection after a respawn
  if (!EB_NEW.has(id)) return false;
  const F = r.fx, pos = r.s.pos;
  logEvent({ type: 'use', who: r.name, item: id });
  if (r.isPlayer || r.human) mpPop(r, ebName(id) + '!', ITEM[id].col);
  switch (id) {
    case 'shield': {
      F.shield = 20; sfxAt('shield', pos); ringAt(pos, '#38e1ff', 8, .5);
      if (EB.team) { // Team: the nearest teammate within 15 m without a shield gets one too
        let m = null, md = 15;
        for (const x of BT.field) if (ebMate(r, x) && !x.bt.out && x.eb.down <= 0 && !(x.fx.shield > 0)) { const d = x.s.pos.distanceTo(pos); if (d < md) { md = d; m = x; } }
        if (m) { m.fx.shield = 20; ebHelp(r, m, 'Shield'); }
      }
      break;
    }
    case 'repair': { // your own heart first; at full hearts in Team, the nearest hurt teammate's
      const m = e && e.hp < EB_HEARTS ? r : ebHurtMate(r);
      if (m) { const me = m.eb, b = m.balls && m.balls[me.hp]; me.hp++; if (b) b.visible = true; }
      const at = m ? m.s.pos : pos;
      sfxAt('shield', at, .8); burstSparks(iv1.copy(at).setY(1.6), 16, '#4ade80', 6); ringAt(at, '#22b35e', 5, .45);
      if (m && m !== r) ebHelp(r, m, 'Repair');
      else if (m && ebHuman(r)) { ebPop(r, '+1 heart', '#22b35e'); battleHud(true); }
      break;
    }
    case 'magnet': if (e) e.mag = 6; sfxAt('zap', pos, .7); ringAt(pos, '#e11d48', 18, .7); ebToast(r, 'Magnet: blue and purple crystals come to you for 6 seconds'); break;
    case 'freeze': {
      const tg = battleTarget(r, 'rocket');
      if (tg && tg.s.pos.distanceTo(pos) < 60) {
        burstSparks(iv1.copy(pos).setY(1.2), 10, '#bfeaff', 6);
        if (hitRacer(tg, 'freeze', r, 'Freeze') === 'hit' && tg.eb) {
          tg.eb.frozen = 1.5; tg.s.speed = 0; ringAt(iv1.copy(tg.s.pos).setY(.2), '#7dd3fc', 5, .5); burstSparks(iv1.copy(tg.s.pos).setY(1.3), 22, '#e0f6ff', 7); sfxAt('zap', tg.s.pos);
        }
      } else ebToast(r, 'Freeze: nobody close enough');
      break;
    }
    case 'lightning': {
      const near = BT.field.filter(x => x !== r && !ebMate(r, x) && !x.bt.out && x.s.pos.distanceTo(pos) < 25).sort((a, b) => a.s.pos.distanceToSquared(pos) - b.s.pos.distanceToSquared(pos)).slice(0, 3);
      SFX.play('thunder', r.isPlayer || near.includes(player) ? 1 : .5); if (r.isPlayer || near.includes(player)) flashScreen();
      for (const x of near) { strike(x.s.pos); if (hitRacer(x, 'slow', r, 'Lightning') === 'hit') x.fx.slow = 2.5; }
      if (!near.length) ebToast(r, 'Lightning: nobody within reach');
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
    case 'repair': return r.eb.hp < EB_HEARTS || !!ebHurtMate(r);
    case 'shield': return threatened(r) || a.itemT > 15;
    case 'magnet': return EB.crystals.some(c => c.state === 'up' && c.tier !== 'gold' && c.p.distanceTo(s.pos) < 18) || a.itemT > 6;
    case 'freeze': return nd < 40;
    case 'lightning': return BT.field.some(x => x !== r && !ebMate(r, x) && !x.bt.out && !ebAnswering(x) && x.s.pos.distanceTo(s.pos) < 22);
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
      if (!ebHuman(r) && race.time - e.ans.at >= e.ans.wait) { const ok = Math.random() < (EB_ACC[race.diff] || .75); ebAnswer(r, ok, null); ebFinish(r, ok ? ebRewards(r, e.ans.tier)[0] : null); }
      continue;
    }
    if (race.state !== 'racing' || r.bt.out) continue;
    for (const c of EB.crystals) {
      if (c.state !== 'up' || c.spawn < .5) continue;
      iv1.subVectors(r.s.pos, c.p); iv1.y = 0; if (iv1.lengthSq() > 5.8) continue;
      if (r.item || r.rolling || r.pending || e.cool > 0) {
        if (ebHuman(r) && race.time > (r.isPlayer ? EB.hintT : e.hintT)) {
          if (r.isPlayer) EB.hintT = race.time + 4; else e.hintT = race.time + 4;
          const m = e.cool > 0 ? 'Wait a moment before the next crystal' : 'Use your item first, then grab a crystal';
          if (MP.split) ebPop(r, e.cool > 0 ? 'Wait a moment' : 'Use your item first', '#2f7bff'); else toast(m);
        }
        break;
      }
      ebTouch(c, r); break;
    }
  }
  if (EB.mp) ebPadCards();
  if (EB.card) ebCardFrame(0);
  if (EB.card2) ebCardFrame(1);
  ebAnimCrystals(dt);
}

/* ---------- your question card: the battle goes on around you while you answer (you are safe in the bubble) ----------
   p is 0 for Player 1 (or you) and 1 for Player 2; Player 2's card has the same parts with a 2 after each id. */
function ebOpen(tier, p = 0) {
  const r = ebRacer(p), run = p ? EB.run2 : EB.run; if (!r || !run) return false;
  const q = ebQuestion(tier, run); if (!q) return false;
  const lim = EB.qt ? EB.qt + (q.type === 'spell' ? 10 : 0) : 0;
  const C = { p, r, phase: 'q', q, tier, at: race.time, lim, fbT: 0, opts: null, sel: -1, openT: performance.now(), btns: [], tiles: [] };
  ebSetCard(p, C); run.qn++;
  if (p) MP.keys[1] = {}; else for (const k in input) input[k] = false;
  SFX.play('eask'); ebRenderQ(p); ebE(p, 'ebAsk').hidden = false;
  if (!EB.mp) ebE(p, 'ebCard').focus({ preventScroll: true });
  if (q.sayFirst) enSay(q.sayFirst);
  logEvent({ type: 'question', pack: q.pid, item: q.k, kind: q.type, mode: 'ebattle', tier, who: r.name });
  return true;
}
function ebTag(tier, extra) { return EB_CRYSTAL[tier].name + ' crystal · ' + extra; }
function ebKeysTxt(p, kind) { // the line under the card: how to answer
  const safe = ' You are safe in the bubble.';
  if (EB.mp) {
    if (kind === 'spell') return p ? 'Pick letters with the arrows and Enter.' : 'Type the word. Backspace undoes.';
    if (kind === 'reward') return p ? 'Pick with the arrows and Enter.' : 'Press 1, 2 or 3, or pick with W, S and E.';
    return (p ? 'Pick with the arrows and Enter, or a controller.' : 'Press a number, or pick with W, S and E.') + safe;
  }
  if (kind === 'spell') return isTouch ? 'Tap the letters in order.' : 'Type the word or tap the letters.';
  if (kind === 'reward') return isTouch ? 'Tap an item.' : 'Press 1, 2 or 3, or click an item.';
  const q = EB.card.q;
  return isTouch ? 'Tap an answer.' + safe : 'Press ' + q.opts.map((_, i) => i + 1).join(', ').replace(/, (\d)$/, ' or $1') + ', or click an answer.' + safe;
}
function ebRenderQ(p = 0) {
  const C = ebCard(p), q = C.q, pk = EN.byId[q.pid] || NH.byId[q.pid], card = ebE(p, 'ebCard');
  card.className = 'ecard ebcard t-' + C.tier + (EB.mp ? ' mpc p' + (p + 1) : '');
  ebE(p, 'ebTag').textContent = (EB.mp ? (p ? 'P2 · ' : 'P1 · ') : '') + ebTag(C.tier, q.label + (pk ? ' · ' + pk.name : ''));
  const pic = ebE(p, 'ebPic'); pic.innerHTML = '';
  if (q.pic) pic.appendChild(enPicEl(q.pic));
  else if (q.type === 'word') pic.appendChild(enSpan('eword', q.word));
  else if (q.big) pic.appendChild(enSpan('eword nhbig' + (q.big.length > 12 ? ' long' : ''), q.big));
  else if (q.sayFirst) { const b = document.createElement('button'); b.type = 'button'; b.className = 'eabig'; b.textContent = '🔊'; b.setAttribute('aria-label', 'Hear it again'); b.onclick = () => enSay(q.sayFirst); pic.appendChild(b); }
  pic.hidden = !pic.children.length && !pic.firstChild;
  const h = ebE(p, 'ebQt'); h.innerHTML = '';
  if (q.type === 'fill') { const [a, b] = q.prompt.split('___'); h.appendChild(enSpan('', a)); h.appendChild(enSpan('blank', '___')); h.appendChild(enSpan('', b)); }
  else h.textContent = q.prompt;
  const box = ebE(p, 'ebOpts'); box.innerHTML = ''; C.btns = []; if (!p) EB.btns = C.btns;
  ebE(p, 'ebSpell').hidden = q.type !== 'spell';
  if (q.type === 'spell') { ebRenderSpell(p); box.hidden = true; }
  else {
    box.hidden = false;
    const long = q.opts.some(o => o.t && o.t.length > 14);
    box.className = 'eaopts' + (long ? ' long' : q.opts.length === 3 ? ' three' : '');
    q.opts.forEach((o, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'eaopt' + (o.pic ? ' pic' : '');
      b.appendChild(o.pic ? enPicEl(o.pic) : enSpan('', o.t));
      b.setAttribute('aria-label', (i + 1) + ': ' + (o.t || 'picture ' + (i + 1)));
      b.onclick = () => ebChoose(i, false, p);
      box.appendChild(b); C.btns.push(b);
    });
  }
  ebE(p, 'ebFb').textContent = ''; ebE(p, 'ebSay').hidden = !(q.sayFirst && enSpeechOK());
  ebE(p, 'ebKeys').textContent = ebKeysTxt(p, q.type === 'spell' ? 'spell' : 'q');
  C.sel = -1; ebTimer(p);
}
function ebRenderSpell(p = 0) {
  const C = ebCard(p), q = C.q, slots = ebE(p, 'ebSlots'), tiles = ebE(p, 'ebTiles'); slots.innerHTML = ''; tiles.innerHTML = ''; C.tiles = []; if (!p) EB.tiles = C.tiles;
  for (let k = 0; k < q.word.length; k++) slots.appendChild(enSpan('ebslot' + (k < q.typed.length ? ' on' : ''), q.typed[k] ? q.typed[k].l : ''));
  q.tiles.forEach((l, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ebtile'; b.textContent = l;
    b.disabled = q.typed.some(x => x.i === i); b.setAttribute('aria-label', 'Letter ' + l);
    b.onclick = () => ebTile(i, p); tiles.appendChild(b); C.tiles.push(b);
  });
  ebMark(p);
}
function ebTile(i, p = 0) {
  const C = ebCard(p); if (!C || C.phase !== 'q' || C.q.type !== 'spell') return false;
  const q = C.q; if (q.typed.some(x => x.i === i) || q.typed.length >= q.word.length) return false;
  q.typed.push({ i, l: q.tiles[i] }); SFX.play('tick', .5); ebRenderSpell(p);
  if (q.typed.length === q.word.length) ebChoose(q.typed.map(x => x.l).join('') === q.word ? 0 : -1, true, p);
  return true;
}
function ebTypeLetter(l, p = 0) { const C = ebCard(p); if (!C || C.q.type !== 'spell') return false; const q = C.q, i = q.tiles.findIndex((x, k) => x === l && !q.typed.some(y => y.i === k)); return i >= 0 ? ebTile(i, p) : false; }
function ebUndo(p = 0) { const C = ebCard(p); if (C && C.phase === 'q' && C.q.typed.length) { C.q.typed.pop(); ebRenderSpell(p); } }
function ebTimer(p = 0) {
  const C = ebCard(p); if (!C) return;
  const bar = ebE(p, 'ebBar'), lim = C.phase === 'reward' ? 10 : C.lim, left = lim ? Math.max(0, lim - (race.time - C.at)) : 0;
  ebE(p, 'ebTime').textContent = lim && C.phase !== 'fb' ? Math.ceil(left) + ' s' : '';
  bar.style.width = lim && C.phase !== 'fb' ? (left / lim * 100).toFixed(1) + '%' : '0%';
  bar.parentNode && bar.parentNode.classList && bar.parentNode.classList.toggle('low', !!lim && left < 4);
}
function ebChoose(i, force, p = 0) { // an answer (for spelling: 0 is right, -1 wrong); a missing answer is a time-out
  const C = ebCard(p); if (!C || C.phase !== 'q') return false;
  if (!force && performance.now() - C.openT < 300) return false;
  const q = C.q, spell = q.type === 'spell', ok = spell ? i === 0 : i === q.ans;
  if (!spell && i !== null && !(i >= 0 && i < q.opts.length)) return false;
  ebAnswer(C.r, ok, q);
  C.phase = 'fb'; C.ok = ok; C.fbT = race.time + (ok ? 1.1 : 2.8); C.sel = -1;
  if (!spell) C.btns.forEach((b, k) => { b.disabled = true; b.classList.remove('sel', 'kfocus'); if (k === q.ans) b.classList.add('good'); else if (k === i) b.classList.add('bad'); });
  else { for (const b of C.tiles) { b.disabled = true; b.classList.remove('kfocus'); } const slots = ebE(p, 'ebSlots'); slots.innerHTML = ''; for (const l of q.word) slots.appendChild(enSpan('ebslot on ' + (ok ? 'good' : 'show'), l)); }
  ebE(p, 'ebCard').classList.add(ok ? 'right' : 'wrong');
  if (q.type === 'listen' || q.type === 'word') { const pic = ebE(p, 'ebPic'); pic.innerHTML = ''; pic.appendChild(enPicEl(q.answerPic)); pic.appendChild(enSpan('eword small', q.answer)); pic.hidden = false; }
  else if (q.en && q.ja) { const pic = ebE(p, 'ebPic'); pic.innerHTML = ''; pic.appendChild(enSpan('eword small', q.en)); pic.appendChild(enSpan('nhja', q.ja)); pic.hidden = false; }
  if (q.type === 'fill') { const h = ebE(p, 'ebQt'), [a, b] = q.prompt.split('___'); h.innerHTML = ''; h.appendChild(enSpan('', a)); h.appendChild(enSpan('blank done', q.answer)); h.appendChild(enSpan('', b)); }
  ebE(p, 'ebFb').textContent = ok ? EN_PRAISE[Math.floor(Math.random() * EN_PRAISE.length)] + ' +' + EB_PTS.right + ' points'
    : (i === null ? 'Time is up. ' : 'Nice try! ') + (q.type === 'reply' ? 'The best answer is “' + q.answer + '”.' : 'The answer is “' + q.answer + '”.');
  ebE(p, 'ebSay').hidden = !enSpeechOK(); ebE(p, 'ebKeys').textContent = ok ? 'Now pick your item.' : 'No item this time. Keep going!';
  SFX.play(ok ? 'eright' : 'ewrong'); enSay(q.sayAfter); ebTimer(p);
  if (ok) ebPop(C.r, '+' + EB_PTS.right, '#22b35e');
  return true;
}
function ebRewardCard(p = 0) {
  const C = ebCard(p); C.phase = 'reward'; C.at = race.time; C.opts = ebRewards(C.r, C.tier); C.openT = performance.now(); C.sel = -1;
  ebE(p, 'ebCard').classList.remove('right', 'wrong');
  ebE(p, 'ebTag').textContent = (EB.mp ? (p ? 'P2 · ' : 'P1 · ') : '') + ebTag(C.tier, 'Pick one item');
  ebE(p, 'ebPic').innerHTML = ''; ebE(p, 'ebPic').hidden = true; ebE(p, 'ebSpell').hidden = true;
  ebE(p, 'ebQt').textContent = 'Great! Choose your item.'; ebE(p, 'ebFb').textContent = ''; ebE(p, 'ebSay').hidden = true;
  const box = ebE(p, 'ebOpts'); box.innerHTML = ''; box.hidden = false; box.className = 'eaopts three ebitems'; C.btns = []; if (!p) EB.btns = C.btns;
  C.opts.forEach((id, i) => {
    const it = ITEM[id], b = document.createElement('button'); b.type = 'button'; b.className = 'eaopt ebitem' + (EB_TIER.gold.includes(id) ? ' gold' : EB_TIER.purple.includes(id) ? ' purple' : '');
    const img = document.createElement('img'); img.src = it.icon; img.alt = ''; b.appendChild(img);
    const tx = document.createElement('span'); tx.appendChild(enSpan('ebin', ebName(id))); tx.appendChild(enSpan('ebid', ebDesc(id))); b.appendChild(tx);
    b.setAttribute('aria-label', (i + 1) + ': ' + ebName(id) + '. ' + ebDesc(id));
    b.onclick = () => ebPick(i, false, p); box.appendChild(b); C.btns.push(b);
  });
  ebE(p, 'ebKeys').textContent = ebKeysTxt(p, 'reward');
  ebTimer(p);
  if (EB.mp) { C.sel = 0; ebMark(p); }
  else setTimeout(() => { if (EB.card && EB.card.phase === 'reward' && EB.card.btns[0]) EB.card.btns[0].focus({ preventScroll: true }); }, 0);
}
function ebPick(i, force, p = 0) {
  const C = ebCard(p); if (!C || C.phase !== 'reward' || !(i >= 0 && i < C.opts.length)) return false;
  if (!force && performance.now() - C.openT < 250) return false;
  const id = C.opts[i], r = C.r; ebClose(p); ebFinish(r, id); return true;
}
function ebCardFrame(p = 0) {
  const C = ebCard(p);
  if (!C.r || !C.r.eb || !C.r.eb.ans) { ebClose(p); return; }
  if (EB.auto && performance.now() - C.openT > 350) {
    if (C.phase === 'q') { const right = EB.auto === 'right' || (EB.auto === 'mix' && Math.random() < .7); C.q.type === 'spell' ? ebChoose(right ? 0 : -1, true, p) : ebChoose(right ? C.q.ans : (C.q.ans + 1) % C.q.opts.length, true, p); }
    else if (C.phase === 'reward') ebPick(0, true, p);
  }
  if (!ebCard(p)) return;
  if (C.phase === 'q' && C.lim && race.time - C.at >= C.lim) ebChoose(null, true, p);
  else if (C.phase === 'fb' && race.time >= C.fbT) { if (C.ok) ebRewardCard(p); else { const r = C.r; ebClose(p); ebFinish(r, null); } }
  else if (C.phase === 'reward' && race.time - C.at >= 10) ebPick(0, true, p);
  else ebTimer(p);
}
function ebClose(p) { // no p: close both cards
  if (p === undefined) { ebClose(1); ebClose(0); return; }
  if (!ebCard(p)) return;
  ebSetCard(p, null); ebE(p, 'ebAsk').hidden = true;
  if (!EB.card && !EB.card2) enHush();
  if (!p && !EB.mp) canvas.focus({ preventScroll: true });
}

/* ---------- picking on a card with keys or a controller (2 players): move a highlight, then press to choose ---------- */
function ebNav(p) { const C = ebCard(p); if (!C) return []; return C.phase === 'q' && C.q.type === 'spell' ? C.tiles.concat([ebE(p, 'ebDel')]) : C.btns; }
function ebMark(p) { const C = ebCard(p); if (!C) return; ebNav(p).forEach((b, k) => b.classList.toggle('kfocus', k === C.sel)); }
function ebMove(p, d) {
  const C = ebCard(p); if (!C || C.phase === 'fb') return;
  const L = ebNav(p), n = L.length; if (!n) return;
  let k = C.sel < 0 ? (d > 0 ? -1 : n) : C.sel;
  for (let m = 0; m < n; m++) { k = (k + d + n) % n; if (!L[k].disabled) break; }
  C.sel = k; ebMark(p); SFX.play('tick', .35);
}
function ebOk(p) {
  const C = ebCard(p); if (!C) return;
  if (C.phase === 'fb') { if (race.time - (C.fbT - (C.ok ? 1.1 : 2.8)) > .4) C.fbT = Math.min(C.fbT, race.time); return; }
  if (C.sel < 0) { ebMove(p, 1); return; }
  const el = ebNav(p)[C.sel]; if (el && !el.disabled && el.onclick) el.onclick({});
  if (ebCard(p) === C && C.phase === 'q' && C.q.type === 'spell') ebMark(p);
}
function ebNum(p, n) {
  const C = ebCard(p); if (!C) return;
  if (C.phase === 'fb') ebOk(p);
  else if (C.phase === 'reward') ebPick(n - 1, false, p);
  else if (C.q.type !== 'spell' && n <= C.q.opts.length) ebChoose(n - 1, false, p);
}
const EB_MV = [{ KeyW: -1, KeyA: -1, KeyS: 1, KeyD: 1 }, { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }];
const EB_OK = [['KeyE', 'KeyQ', 'Space', 'ShiftLeft'], ['Enter', 'NumpadEnter', 'Period', 'Slash', 'ShiftRight']];
function ebMpKey(e) { // first in the 2-player key listener: keys for an open card go to that card, the rest drive as usual
  if (!EB.mp || !EBX() || !(EB.card || EB.card2)) return false;
  const c = e.code, C1 = EB.card, C2 = EB.card2, sp1 = !!(C1 && C1.phase === 'q' && C1.q.type === 'spell'), sp2 = !!(C2 && C2.phase === 'q' && C2.q.type === 'spell');
  let p = -1, act = null, arg = 0;
  if (C2 && c in EB_MV[1]) { p = 1; act = 'mv'; arg = EB_MV[1][c]; }
  else if (C2 && EB_OK[1].includes(c)) { p = 1; act = 'ok'; }
  else if (C2 && /^Numpad[1-9]$/.test(c)) { p = 1; act = 'n'; arg = +c.slice(6); }
  else if (C1 && sp1 && /^Key[A-Z]$/.test(c)) { p = 0; act = 'l'; arg = c.slice(3).toLowerCase(); }
  else if (C1 && sp1 && c === 'Backspace') { p = 0; act = 'undo'; }
  else if (C1 && !sp1 && c in EB_MV[0]) { p = 0; act = 'mv'; arg = EB_MV[0][c]; }
  else if (C1 && EB_OK[0].includes(c) && !(sp1 && c.startsWith('Key'))) { p = 0; act = 'ok'; }
  else if (C1 && /^Digit[1-9]$/.test(c)) { p = 0; act = 'n'; arg = +c.slice(5); }
  else if (C2 && sp2 && c === 'Backspace') { p = 1; act = 'undo'; }
  if (p < 0) return false;
  e.stopImmediatePropagation(); e.preventDefault();
  if (e.repeat && act !== 'mv') return true;
  if (act === 'mv') ebMove(p, arg); else if (act === 'ok') ebOk(p); else if (act === 'n') ebNum(p, arg); else if (act === 'l') ebTypeLetter(arg, p); else ebUndo(p);
  return true;
}
function ebPadCards() { // game controllers on the cards: d-pad or stick to move, A to choose, B to undo a letter
  const gp = mpPadList(), map = gp.length >= 2 ? [gp[0], gp[1]] : [null, gp[0] || null];
  for (let p = 0; p < 2; p++) {
    const g = map[p], H = EB.padH[p], C = ebCard(p);
    if (!g) { EB.padH[p] = {}; continue; }
    const b = i => !!(g.buttons && g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > .5)), ax = (g.axes && g.axes[0]) || 0, ay = (g.axes && g.axes[1]) || 0;
    const mv = b(12) || b(14) || ax < -.6 || ay < -.6 ? -1 : b(13) || b(15) || ax > .6 || ay > .6 ? 1 : 0, ok = b(0), undo = b(1);
    if (C) { if (mv && mv !== H.mv) ebMove(p, mv); if (ok && !H.ok) ebOk(p); if (undo && !H.undo) ebUndo(p); }
    H.mv = mv; H.ok = ok; H.undo = undo;
  }
}

/* keys while your card is up (one player): 1 to 4 answer, letters spell, Backspace undoes, Enter goes on; driving keys wait */
on(window, 'keydown', e => {
  if (!EB.card || EB.mp || !EBX() || e.code === 'Tab' || e.code === 'Escape') return;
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
for (const p of [0, 1]) {
  ebE(p, 'ebSay').onclick = () => { const C = ebCard(p); if (C) enSay(C.phase === 'q' ? C.q.sayFirst : C.q.sayAfter); };
  ebE(p, 'ebDel').onclick = () => ebUndo(p);
}

/* ---------- start, rank, HUD, minimap and the end ---------- */
function ebBegin() { // from beginBattle, after the karts are on the floor
  for (const r of BT.field) { r.eb = newEb(); ebBubble(r, null); }
  EB.run = ebDeck(); EB.run.qn = 0;
  EB.run2 = EB.mp ? ebDeck() : null; if (EB.run2) EB.run2.qn = 0;
  EB.hud = ''; EB.hp = -1; EB.hintT = 0; EB.result = null; EB.tp = [0, 0]; EB.winTeam = -1; EB.padH = [{}, {}]; EB.thud = ''; ebClose();
  ebTeams();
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
  if (EB.team) { EB.tp = [0, 0]; for (const r of f) if (r.eb.team >= 0) EB.tp[r.eb.team] += r.eb.pts; }
}
const ebTeamOf = r => EB.team && r && r.eb && r.eb.team >= 0 ? EB_TEAMS[r.eb.team] : null;
function ebTeamLead() { const [a, b] = EB.tp; return a > b ? 0 : b > a ? 1 : -1; }
function ebHud(force) {
  const e = player.eb, left = EB.dur - race.time, T = ebTeamOf(player);
  const txt = clockStr(left) + '|' + (e ? e.pts + ':' + e.right + ':' + player.bt.place : '') + '|' + EB.tp.join(':');
  if (txt !== EB.hud || force) {
    EB.hud = txt; $('bTime').textContent = clockStr(left);
    $('bLeft').textContent = e ? e.pts + ' point' + (e.pts === 1 ? '' : 's') + ' · ' + (T ? T.name + ' team' : ord(player.bt.place)) : '';
    const fin = race.state === 'racing' && left <= 10; $('bBox').classList.toggle('final', fin);
    const n = Math.ceil(left); if (fin && n !== BT.beepN && n > 0) { BT.beepN = n; SFX.play('beep', .7); }
    if (EB.team) { // the team bar: both team scores, seen by both players
      const [a, b] = EB.tp, sum = Math.max(1, a + b), lead = ebTeamLead();
      $('ebTs0').textContent = a; $('ebTs1').textContent = b;
      $('ebTb0').style.width = (a / sum * 100).toFixed(1) + '%'; $('ebTb1').style.width = (b / sum * 100).toFixed(1) + '%';
      $('ebTeam').classList.toggle('l0', lead === 0); $('ebTeam').classList.toggle('l1', lead === 1);
      $('ebTeam').setAttribute('aria-label', 'Red ' + a + ' points, Blue ' + b + ' points');
    }
  }
  const hp = e ? (e.down > 0 ? -Math.ceil(e.down) : e.hp) : EB_HEARTS;
  if (hp !== EB.hp || force) {
    EB.hp = hp; const n = Math.max(0, hp);
    $('balIcons').innerHTML = [0, 1, 2].map(k => '<i class="ebh' + (k < n ? ' on' : '') + '">❤</i>').join('');
    $('balTxt').textContent = hp < 0 ? 'Back in ' + -hp : n + ' heart' + (n === 1 ? '' : 's');
    if (BT.field.length) bump($('balBox'));
  }
}
function ebMpInfo(r) { // the 2-player HUD line for one player: hearts, points and the clock
  const e = r.eb, T = ebTeamOf(r);
  if (!e) return null;
  const hearts = e.down > 0 ? 'Back in ' + Math.ceil(e.down) : '❤'.repeat(Math.max(0, e.hp)) + '♡'.repeat(Math.max(0, EB_HEARTS - e.hp));
  return { place: T ? T.name : ord(r.bt.place), of: T ? 'team' : 'of ' + BT.field.length, info: hearts + ' · ' + e.pts + ' pts · ' + clockStr(EB.dur - race.time) };
}
function ebMini(g, c, k) {
  for (const x of EB.crystals) if (x.state === 'up') { g.beginPath(); g.arc(c + x.p.x * k, c + x.p.z * k, x.tier === 'gold' ? 8 : 5, 0, TAU); g.fillStyle = EB_CRYSTAL[x.tier].col; g.fill(); g.lineWidth = 2; g.strokeStyle = '#ffffff'; g.stroke(); }
  if (EB.team) for (const r of BT.field) if (r.eb && r.eb.team >= 0 && !r.bt.out) { g.beginPath(); g.arc(c + r.s.pos.x * k, c + r.s.pos.z * k, 9, 0, TAU); g.lineWidth = 3; g.strokeStyle = EB_TEAMS[r.eb.team].col; g.stroke(); }
}
function ebEndMsg(r) { // the end-of-battle word for one player
  if (EB.team) {
    const w = EB.winTeam;
    if (w < 0) return ["It's a draw!", '#2f7bff', false];
    return r.eb.team === w ? [(EB.mp && EB.mates === 'vs' ? EB_TEAMS[w].name + ' team' : 'Your team') + ' wins!', '#ffc531', true] : [EB_TEAMS[w].name + ' team wins', '#2f7bff', false];
  }
  const me = r.bt.place, draw = me === 1 && BT.rank.filter(x => x.bt.place === 1).length > 1;
  return [draw ? "It's a draw!" : me === 1 ? 'You win!' : 'Time up! ' + ord(me), me === 1 ? '#ffc531' : '#2f7bff', me === 1];
}
function ebEnd(why) { // time is up: most points wins (in Team: the team with most points)
  ebClose();
  for (const r of BT.field) if (r.eb && r.eb.ans) { r.eb.ans = null; ebBubble(r, null); }
  battleRank();
  race.state = 'finish'; race.finishT = 0; race.camA = K.heading + Math.PI * .75;
  for (const r of BT.field) { r.done = true; r.place = r.bt.place; }
  const firsts = BT.rank.filter(r => r.bt.place === 1);
  EB.winTeam = EB.team ? ebTeamLead() : -1;
  const pool = EB.team && EB.winTeam >= 0 ? BT.rank.filter(r => r.eb.team === EB.winTeam) : firsts;
  BT.winner = pool.find(r => !r.bt.out) || (!player.bt.out && pool.includes(player) ? player : null) || pool[0] || firsts[0];
  raceUI('finish'); camOverride = true;
  for (const r of BT.field) if (!r.bt.out) charsOnFinish(r);
  const [m1, c1, good] = ebEndMsg(player);
  if (EB.mp && MP.p2 && MP.p2.eb) { mpPop(player, m1, c1); const [m2, c2] = ebEndMsg(MP.p2); mpPop(MP.p2, m2, c2); }
  else pop(m1, c1);
  toast(EB.team ? 'Time is up. The team with the most points wins.' : 'Time is up. The most points wins.');
  SFX.play('finish'); race.musicT = 1; startConfetti(good ? 1 : .45);
  if (player.rolling) { clearTimeout(rollTimer); player.rolling = false; }
  logEvent({ type: 'battleEnd', why, place: player.bt.place, mode: EB.team ? 'ebteam' : 'ebattle', winTeam: EB.team ? EB.winTeam : null, players: EB.mp ? 2 : 1 });
}

/* ---------- results, awards and the practice records (this device only) ---------- */
const ebStats = () => { const s = PracticeStore.read(EB_KEY, null); return s && s.v === 1 && typeof s.arenas === 'object' ? s : { v: 1, played: 0, wins: 0, asked: 0, right: 0, best: 0, arenas: {}, last: null }; };
function saveEBattle(win, pts, run) {
  const s = ebStats(), a = s.arenas[ARENA.id] || (s.arenas[ARENA.id] = { played: 0, wins: 0 });
  s.played++; a.played++; if (win) { s.wins++; a.wins++; }
  s.asked += run.asked; s.right += run.right; s.best = Math.max(s.best, pts);
  s.last = { arena: ARENA.id, level: run.level, topic: run.topic, dur: EB.dur, qt: EB.qt };
  PracticeStore.write(EB_KEY, s); return s;
}
const ebTeamStats = () => { const s = PracticeStore.read(EB_TEAM_KEY, null); return s && s.v === 1 ? s : { v: 1, played: 0, wins: 0, draws: 0, duo: 0, asked: 0, right: 0, best: 0, last: null }; };
function saveEBTeam(win, draw, pts, runs) { // Team English Battle and 2-player English Battle (Solo for one player keeps its own record)
  const s = ebTeamStats(); s.played++; if (win) s.wins++; if (draw) s.draws++; if (EB.mp) s.duo++;
  for (const run of runs) if (run) { s.asked += run.asked; s.right += run.right; }
  s.best = Math.max(s.best, pts);
  s.last = { arena: ARENA.id, team: EB.team, mp: EB.mp, mates: EB.mates, layout: EB.layout, level: EB.run ? EB.run.level : EN.level, topic: EB.run ? EB.run.topic : EN.topic, dur: EB.dur, qt: EB.qt, rivals: BT.rivals };
  PracticeStore.write(EB_TEAM_KEY, s); return s;
}
function ebAwards() {
  const f = BT.field.filter(r => r.eb), top = (score, tie) => f.slice().sort((a, b) => score(b) - score(a) || (tie ? tie(b) - tie(a) : 0))[0];
  const acc = r => { const n = r.eb.right + r.eb.wrong; return n ? r.eb.right / n : 0; };
  const nm = r => ebWho(r);
  const out = [];
  const em = top(r => r.eb.right, acc); if (em && em.eb.right) out.push({ id: 'english', icon: '📚', name: 'English Master', who: nm(em), why: em.eb.right + ' right answer' + (em.eb.right === 1 ? '' : 's') });
  const bd = top(r => r.eb.att + r.eb.ko, r => r.eb.ko); if (bd && bd.eb.att) out.push({ id: 'driver', icon: '🏎️', name: 'Best Driver', who: nm(bd), why: bd.eb.att + ' heart' + (bd.eb.att === 1 ? '' : 's') + ' taken' });
  const df = top(r => r.eb.blocks, r => -r.eb.outs); if (df) out.push({ id: 'defender', icon: '🛡️', name: 'Best Defender', who: nm(df), why: df.eb.blocks ? df.eb.blocks + ' attack' + (df.eb.blocks === 1 ? '' : 's') + ' blocked' : df.eb.outs ? 'knocked out the fewest times' : 'never knocked out' });
  if (EB.team) { const hp = top(r => r.eb.helps, r => r.eb.pts); if (hp && hp.eb.helps) out.push({ id: 'helper', icon: '🤝', name: 'Most Helpful', who: nm(hp), why: hp.eb.helps + ' teammate' + (hp.eb.helps === 1 ? '' : 's') + ' helped' }); }
  const mvp = BT.rank[0]; if (mvp && mvp.eb) out.push({ id: 'mvp', icon: '🏆', name: 'Battle MVP', who: nm(mvp), why: mvp.eb.pts + ' points' });
  return out;
}
function ebStatCells(e) {
  const cell = (n, l) => '<div><b>' + n + '</b><small>' + l + '</small></div>', asked = e.right + e.wrong;
  return cell(e.pts, 'points') + cell(e.right, 'right') + cell(e.wrong, 'wrong') + cell(asked ? Math.round(e.right / asked * 100) + '%' : '–', 'accuracy') + cell(e.att, 'attacks') + cell(e.ko, 'knock-outs') + cell(e.blocks, 'blocks') + (EB.team ? cell(e.helps, 'helps') : '');
}
function ebMissList(ul, run) { // up to 8 words to practise; returns how many
  ul.innerHTML = ''; const seen = new Set();
  for (const m of run ? run.missed : []) {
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
  return seen.size;
}
function ebResults() {
  battleRank(); race.state = 'bres';
  const e = player.eb, me = player.bt.place, firsts = BT.rank.filter(r => r.bt.place === 1).length;
  const run = EB.run || { asked: 0, right: 0, missed: [], log: [], level: EN.level, topic: EN.topic, best: 0 };
  const duo = !!(EB.mp && MP.p2 && MP.p2.eb), p2 = duo ? MP.p2 : null, run2 = duo ? EB.run2 : null, team = EB.team, w = EB.winTeam;
  let win, draw, stats;
  if (!team && !duo) { // Solo English Battle for one player: as in phase 17
    win = me === 1 && firsts === 1; draw = me === 1 && firsts > 1; stats = saveEBattle(win, e.pts, run);
    $('ebrTitle').textContent = win ? 'You win!' : draw ? "It's a draw!" : 'You finished ' + ord(me) + '!';
  } else {
    if (team) { draw = w < 0; win = !draw && player.eb.team === w; }
    else { const tops = BT.rank.filter(r => r.bt.place === 1); draw = tops.length > 1; win = !draw && ebHuman(tops[0]); }
    stats = saveEBTeam(win, draw, Math.max(e.pts, p2 ? p2.eb.pts : 0), [run, run2]);
    $('ebrTitle').textContent = team ? (draw ? "It's a draw!" : (duo && EB.mates === 'vs' ? EB_TEAMS[w].name + ' team wins!' : player.eb.team === w ? 'Your team wins!' : EB_TEAMS[w].name + ' team wins!'))
      : draw ? "It's a draw!" : ebWho(BT.rank[0]) + ' wins!';
  }
  $('ebrSub').textContent = DIFF[race.diff].label + (team ? ' Team' : '') + ' English Battle in ' + ARENA.name + ' · ' + EN_LEVELS[run.level] + ', ' + enTopicName(run.level, run.topic) + ' · ' + clockStr(EB.dur)
    + (duo ? ' · 2 players' : '') + (team && !duo ? ' · you were on ' + EB_TEAMS[player.eb.team].name : team && EB.mates === 'vs' ? ' · Player 1 on Red, Player 2 on Blue' : team ? ' · both players on Red' : '');
  const tb = $('ebrTeams'); tb.hidden = !team;
  if (team) tb.innerHTML = EB_TEAMS.map((T, k) => '<div class="ebrt t' + k + (w === k ? ' win' : '') + '"><b>' + EB.tp[k] + '</b><span>' + T.name + ' team</span><small>' + esc(BT.field.filter(r => r.eb.team === k).map(ebWho).join(', ')) + '</small></div>').join('');
  $('ebrS1h').hidden = !duo; $('ebrS2h').hidden = !duo; $('ebrStats2').hidden = !duo;
  $('ebrStats').innerHTML = ebStatCells(e); $('ebrStats2').innerHTML = duo ? ebStatCells(p2.eb) : '';
  const mine = a => a.who === 'You' || a.who === 'Player 1' || a.who === 'Player 2';
  $('ebrAwards').innerHTML = ebAwards().map(a => '<li class="' + (mine(a) ? 'me' : '') + '"><span class="ai">' + a.icon + '</span><b>' + a.name + '</b><span>' + esc(a.who) + '</span><small>' + esc(a.why) + '</small></li>').join('');
  $('ebrList').innerHTML = BT.rank.map(r => `<li class="${ebHuman(r) ? 'me' : ''}${team ? ' t' + r.eb.team : ''}"><b>${ord(r.bt.place)}</b><i style="background:${racerColor(r)}"></i><span>${esc(ebWho(r))}${team ? ' <em class="ebtt t' + r.eb.team + '">' + EB_TEAMS[r.eb.team].name + '</em>' : ''}</span><span>${r.eb.pts} pts</span><small>${r.eb.right} right · ${r.eb.ko} KO${team && r.eb.helps ? ' · ' + r.eb.helps + ' help' + (r.eb.helps === 1 ? '' : 's') : ''}</small></li>`).join('');
  const n1 = ebMissList($('ebrMiss'), run), n2 = duo ? ebMissList($('ebrMiss2'), run2) : 0;
  $('ebrMissH').textContent = duo ? 'Words to practice: Player 1' : 'Words to practice';
  $('ebrMissBox').hidden = !n1; $('ebrMissBox2').hidden = !n2;
  $('ebrRec').textContent = !team && !duo
    ? 'On this device: ' + stats.wins + ' win' + (stats.wins === 1 ? '' : 's') + ' in ' + stats.played + ' English Battle' + (stats.played === 1 ? '' : 's') + ', ' + stats.right + ' of ' + stats.asked + ' questions right. Best score: ' + stats.best + ' points.'
    : 'On this device: ' + stats.played + ' Team or 2-player English Battle' + (stats.played === 1 ? '' : 's') + ', ' + stats.wins + ' won, ' + stats.right + ' of ' + stats.asked + ' questions right. Best score: ' + stats.best + ' points.';
  EB.result = Object.freeze({
    arena: ARENA.id, place: me, win, draw, points: e.pts, right: e.right, wrong: e.wrong, attacks: e.att, kos: e.ko, blocks: e.blocks, level: run.level, topic: run.topic,
    team: team ? EB_TEAMS[player.eb.team].id : null, helps: e.helps, winTeam: team ? (w < 0 ? null : EB_TEAMS[w].id) : null, teamPoints: team ? Object.freeze({ red: EB.tp[0], blue: EB.tp[1] }) : null,
    players: duo ? 2 : 1, player2: duo ? Object.freeze({ place: p2.bt.place, points: p2.eb.pts, right: p2.eb.right, wrong: p2.eb.wrong, kos: p2.eb.ko, helps: p2.eb.helps, team: team ? EB_TEAMS[p2.eb.team].id : null }) : null
  });
  const md = team ? 'teamEnglishBattle' : 'englishBattle';
  Host.call('reportRaceResult', Object.freeze({ practice: true, mode: md, arena: ARENA.id, place: me, points: e.pts, difficulty: race.diff, rivals: BT.field.length - 1, time: EB.dur, coins: 0, players: duo ? 2 : 1, team: team ? EB_TEAMS[player.eb.team].id : null, won: !!win }));
  for (const [k, R] of [[1, run], [2, run2]]) if (R) Host.call('reportLearning', Object.freeze({ practice: true, mode: md, player: duo ? k : undefined, level: R.level, topic: R.topic, asked: R.asked, right: R.right, bestStreak: R.best, answers: Object.freeze(R.log.slice()) }));
  raceUI('bres');
  setTimeout(() => { if (race.state === 'bres') $('ebrAgain').focus({ preventScroll: true }); }, 50);
}

/* ---------- the English Battle menu: battle type, players, arena, questions (the same picker as English Challenge), karts, difficulty, time ---------- */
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
function ebKartsTxt() { // the karts row says what each choice means for this battle type and number of players
  const two = EB.mpWant, T = EB.team;
  $('ebRh').textContent = T ? 'Team size' : two ? 'Karts' : 'Rivals';
  for (const n of [3, 5, 7]) {
    const b = $('ebR' + n), all = n + 1;
    $('ebR' + n + 'n').textContent = T ? all / 2 + ' v ' + all / 2 : two ? String(all) : String(n);
    b.querySelector('small').textContent = T ? all + ' karts' : two ? all - 2 + ' computer' + (all - 2 === 1 ? '' : 's') : n === 3 ? 'Small' : n === 5 ? 'Busy' : 'Everyone';
  }
}
function ebRenderMenu() {
  ebQHost(true); renderEnglishMenu();
  if (!ARENA_BY[BT.sel]) BT.sel = 'plaza';
  ebSeg([['ebMSolo', false], ['ebMTeam', true]], EB.team);
  ebSeg([['ebP1', false], ['ebP2', true]], EB.mpWant);
  ebSeg([['ebMate1', 'same'], ['ebMate2', 'vs']], EB.mates);
  ebSeg([['ebLside', 'side'], ['ebLstack', 'stack']], EB.layout);
  $('ebMateRow').hidden = !(EB.mpWant && EB.team); $('ebLayRow').hidden = !EB.mpWant;
  $('ebP2Note').hidden = !EB.mpWant;
  ebSeg(ARENAS.map(A => ['ebA_' + A.id, A.id]), BT.sel);
  for (const A of ARENAS) { const b = $('ebA_' + A.id); if (b) b.querySelector('small').textContent = A.blurb; }
  ebSeg([3, 5, 7].map(n => ['ebR' + n, n]), BT.rivals); setDiff(race.diff); ebKartsTxt();
  ebSeg([180, 300, 420].map(n => ['ebT' + n / 60, n]), EB.dur); ebSeg([10, 20, 0].map(n => ['ebQ' + n, n]), EB.qt);
  $('ebTeamRule').hidden = !EB.team;
  const blocked = $('eStart').disabled, go = $('ebGo');
  go.disabled = blocked; go.textContent = blocked ? $('eStart').textContent : 'Start ' + (EB.team ? 'Team ' : '') + 'English Battle';
  if (EB.team || EB.mpWant) {
    const ts = ebTeamStats();
    $('ebRec').textContent = ts.played ? 'On this device: ' + ts.played + ' Team or 2-player English Battle' + (ts.played === 1 ? '' : 's') + ', ' + ts.wins + ' won. Best score: ' + ts.best + ' points.'
      : EB.team ? 'Red against Blue. Help your teammates and score together!' : 'Two players, one screen, each with their own questions.';
  } else {
    const st = ebStats();
    $('ebRec').textContent = st.played ? 'On this device: ' + st.wins + ' win' + (st.wins === 1 ? '' : 's') + ' in ' + st.played + ' English Battle' + (st.played === 1 ? '' : 's') + '. Best score: ' + st.best + ' points.' : 'Answer right to get items. English and driving both win points!';
  }
}
function showEBattleMenu() {
  if (EB.mp) mpOff(); // back from a 2-player battle: one screen again for the menu
  clearGhost(); RM.kind = 'battle'; RM.tt = null; RM.gp = null; EB.on = true; enDrop(); ebClose();
  enPacks();
  if (!EN.ready) { const s = enStats(); if (s.last && EN_LEVELS[s.last.level]) { EN.level = s.last.level; EN.topic = s.last.topic || 'all'; } else if (nhReady()) EN.level = 'nh'; EN.ready = true; }
  const st = ebStats(), ts = ebTeamStats();
  if (!EB.built) {
    if (st.last) { if ([180, 300, 420].includes(st.last.dur)) EB.dur = st.last.dur; if ([0, 10, 20].includes(st.last.qt)) EB.qt = st.last.qt; }
    if (ts.last) { if (ts.last.mates === 'vs' || ts.last.mates === 'same') EB.mates = ts.last.mates; if (ts.last.layout === 'side' || ts.last.layout === 'stack') EB.layout = ts.last.layout; }
  }
  EB.built = true;
  const id = ARENA_BY[BT.sel] ? BT.sel : st.last && ARENA_BY[st.last.arena] ? st.last.arena : 'plaza'; BT.sel = id;
  const enter = () => {
    if (mode !== 'race' || RM.kind !== 'battle' || !ARENA || !EB.on) return;
    parkInArena(); enterMenuState('bmenu'); ebRenderMenu();
    setTimeout(() => { if (race.state === 'bmenu' && EB.on) $('ebGo').focus({ preventScroll: true }); }, 50);
  };
  if (ARENA) enter();
  else showLoading('Building ' + ARENA_BY[id].name + '…', () => { if (mode === 'race' && RM.kind === 'battle' && EB.on) { buildArena(ARENA_BY[id]); enter(); } });
}
function ebMp2On() { // two players on this device: the 2 Players split screen, started from the English Battle menu
  mpLoad(); mpP2Def();
  if (ARENA) fieldReset();
  MP.layout = EB.layout === 'stack' ? 'stack' : 'side';
  MP.on = true; MP.result = null; MP.keys = [{}, {}]; MP.pad = [{}, {}]; MP.runs = null; MP.spect = null; player.name = 'Player 1';
  EB.mp = true;
  logEvent({ type: 'multiplayer', game: 'englishBattle', layout: MP.layout, team: EB.team });
}
function ebStart() {
  if (EB.mpWant) { if (!EB.mp) ebMp2On(); else MP.layout = EB.layout === 'stack' ? 'stack' : 'side'; }
  else if (EB.mp) mpOff();
  startBattleFromMenu();
}
function ebUI(st, bt, driving) { // from battleUI
  const eb = bt && ebMenuOn();
  $('ebMenu').hidden = !(eb && st === 'bmenu'); $('ebRes').hidden = !(eb && st === 'bres');
  $('ebTeam').hidden = !(EBX() && EB.team && driving);
  if (EB.world) EB.world.visible = !!(EBX() && (driving || st === 'bres'));
  if ((EB.card || EB.card2) && !(EBX() && st === 'racing')) ebClose();
  if (!EBX()) for (const r of racers) { if (r.ebB) r.ebB.visible = false; if (r.ebT) r.ebT.visible = false; }
}
$('ebGo').onclick = () => { if (!$('ebGo').disabled) ebStart(); };
$('ebExit').onclick = () => showModes();
$('ebrAgain').onclick = () => { BT.sel = ARENA ? ARENA.id : BT.sel; startBattleFromMenu(); };
$('ebrSet').onclick = () => showEBattleMenu();
$('ebrModes').onclick = () => showModes();
for (const A of ARENAS) $('ebA_' + A.id).onclick = () => { BT.sel = A.id; ebRenderMenu(); };
for (const n of [3, 5, 7]) $('ebR' + n).onclick = () => { setRivals(n); ebRenderMenu(); };
for (const n of [3, 5, 7]) $('ebT' + n).onclick = () => { EB.dur = n * 60; ebRenderMenu(); };
for (const n of [10, 20, 0]) $('ebQ' + n).onclick = () => { EB.qt = n; ebRenderMenu(); };
$('ebMSolo').onclick = () => { EB.team = false; ebRenderMenu(); };
$('ebMTeam').onclick = () => { EB.team = true; ebRenderMenu(); };
$('ebP1').onclick = () => { EB.mpWant = false; ebRenderMenu(); };
$('ebP2').onclick = () => { EB.mpWant = true; ebRenderMenu(); };
$('ebMate1').onclick = () => { EB.mates = 'same'; ebRenderMenu(); };
$('ebMate2').onclick = () => { EB.mates = 'vs'; ebRenderMenu(); };
$('ebLside').onclick = () => { EB.layout = 'side'; ebRenderMenu(); };
$('ebLstack').onclick = () => { EB.layout = 'stack'; ebRenderMenu(); };
if (window.__pinoTest) Object.assign(window.__pinoTest, { EB, EBX, EB_TIER, EB_CRYSTAL, EB_PTS, EB_KEY, EB_TEAM_KEY, EB_TEAMS, showEBattleMenu, ebStats, ebTeamStats, ebQuestion, ebSpellWord, ebRewards, ebUse, ebHit, ebKO, ebRespawn, ebTouch, ebChoose, ebPick, ebTile, ebTypeLetter, ebAwards, ebRank, ebSafe, ebBusy, ebQHost, battleAlive, ebOpen, ebClose, ebDeck, ebUpdate, ebMate, ebHurtMate, ebStart, ebMpKey, ebMpInfo, ebMove, ebOk, ebUndo, ebRenderMenu });
