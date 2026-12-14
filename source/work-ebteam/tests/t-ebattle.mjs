// Phase 17: English Battle, Phase 1 (Solo against computer karts).
// Run: node build.mjs out.html game.mjs && node t-ebattle.mjs out.html
import { clockStep, $el as $, fireKey } from './env.mjs';
import fs from 'fs';
const html = fs.readFileSync(process.argv[2] || 'out.html', 'utf8');
$('nhSnap').textContent = html.match(/<script type="application\/json" id="nhSnap">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g, '</');
globalThis.location = { href: 'https://example.school/pino/', origin: 'https://example.school', search: '' };
globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
const { R, STATS } = await import('./shim.mjs');
const errs = []; const oe = console.error, ow = console.warn; console.error = (...a) => { errs.push(a.join(' ')); oe(...a); }; console.warn = (...a) => { errs.push('W ' + a.join(' ')); ow(...a); };
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart, EB = T.EB;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
const race = () => T.race();
step(10);
// saved data that must not change
T.PracticeStore.write('coins.v1', { v: 1, coins: 777, earned: 777, spent: 0, dev: 0 });
T.PracticeStore.write('battle.v1', { v: 1, played: 4, wins: 2, draws: 0, arenas: { plaza: { played: 4, wins: 2 } }, last: 'plaza' });
const keys = () => Object.keys(localStorage.store || localStorage).filter ? null : null;
const snapKeys = ['coins.v1', 'practice.coins.v1', 'chars.v1', 'garage.v1', 'inventory.v1', 'english.v1', 'battle.v1', 'trophies.v1', 'gp.v1', 'tt.v1', 'multi.v1', 'bestLaps.v1'];
const snap = () => JSON.stringify(snapKeys.map(k => T.PracticeStore.read(k, null)));
const before = snap(), inv0 = JSON.stringify(PK.inventory), myChar0 = PK.state.character, kart0 = JSON.stringify(PK.kart);
const calls = []; PK.connect(new Proxy({}, { get: (o, k) => (...a) => { calls.push([k, a[0]]); return {}; } }));

ok(PK.version === '0.18.0-team-battle', 'version ' + PK.version);
const cards = PK.modes.map(m => m.id + ':' + m.name);
ok(cards.includes('battle:Classic Battle') && cards.includes('ebattle:English Battle'), 'mode cards: ' + cards.join(', '));

// ---------- the menu ----------
T.setMode('race'); step(3); T.pickMode('ebattle'); await wait(150); step(5);
ok(race().state === 'bmenu' && EB.on && !$('ebMenu').hidden && $('bMenu').hidden, 'English Battle menu opens (Classic menu stays hidden)');
ok($('ebGo').textContent.length > 0, 'start button: ' + $('ebGo').textContent);
$('ebT5').click(); ok(EB.dur === 300, 'battle time 5 minutes'); $('ebT3').click();
$('ebQ10').click(); ok(EB.qt === 10, 'answer time 10 s'); $('ebQ20').click();
$('ebR3').click(); ok(T.BT.rivals === 3, '3 rivals');
$('eLes').click(); ok(T.EN.level === 'es' && race().state === 'bmenu' && !$('ebMenu').hidden, 'level Elementary chosen from inside the English Battle menu');
$('ebGo').click(); await wait(150); step(3);
ok(T.EBX() && PK.state.gameMode === 'ebattle', 'English Battle running: ' + PK.state.gameMode + ' ' + race().state);
ok(T.BT.field.length === 4 && T.BT.field.every(r => r.eb && r.eb.hp === 3 && r.eb.pts === 0), 'you and 3 rivals, 3 hearts each');
ok(T.boxes.every(b => b.state !== 'up'), 'no item boxes in English Battle');
const cr = EB.crystals;
ok(cr.length === 12 && cr.filter(c => c.tier === 'blue').length === 8 && cr.filter(c => c.tier === 'purple').length === 3 && cr.filter(c => c.tier === 'gold').length === 1, '8 blue, 3 purple, 1 golden crystal');
ok(cr.filter(c => c.state === 'up').length === 11 && cr.find(c => c.tier === 'gold').state === 'gone', 'golden crystal waits; 11 others on the floor');
step(30 * 6); ok(race().state === 'racing', 'racing after the countdown');

// ---------- a blue crystal: right answer, reward ----------
T.setAi(false);
const P = T.player, foe = T.BT.field[1];
const calm = r => { if (r.isPlayer && EB.card) T.ebClose(); r.eb.ans = null; if (!r.isPlayer) { r.item = null; r.uses = 0; } r.eb.cool = 0; r.eb.prot = 0; r.fx.grace = 0; r.fx.spin = 0; r.fx.shield = 0; r.fx.ghost = 0; r.fx.rainbow = 0; r.eb.frozen = 0; r.s.speed = 0; };
const park = () => { let k = 0; for (const r of T.BT.field) if (r !== P) { const a = P.s.heading + Math.PI + (k++ - 1) * .5; r.s.pos.set(P.s.pos.x + Math.sin(a) * 18, 0, P.s.pos.z + Math.cos(a) * 18); r.s.speed = 0; } };
const touch = tier => { const c = cr.find(x => x.tier === tier && x.state === 'up') || cr.find(x => x.tier === tier); if (c.state !== 'up') { c.state = 'up'; c.spawn = 1; } c.spawn = 1; for (const o of cr) if (o !== c && o.state === 'up' && o.p.distanceTo(c.p) < 6) o.state = 'gone'; P.s.pos.set(c.p.x, 0, c.p.z); P.s.speed = 10; step(2); return c; };
P.item = null; P.eb.cool = 0; P.eb.prot = 0;
const c1 = touch('blue');
ok(EB.card && EB.card.phase === 'q' && P.eb.ans && !$('ebAsk').hidden && c1.state === 'gone', 'driving into a blue crystal opens a question card: ' + (EB.card && EB.card.q.type) + ' "' + (EB.card && EB.card.q.prompt) + '"');
ok(P.s.speed === 0 && T.ebSafe(P), 'your kart stops in the answer bubble and is safe');
ok(T.hitRacer(P, 'spin', foe, 'test') === 'pass' && P.eb.hp === 3, 'attacks pass through the bubble');
ok(!T.battleAlive().includes(P), 'computer karts ignore you while you answer');
step(10); ok(race().time > 0 && T.race().state === 'racing', 'the battle goes on while you answer');
T.give('ball'); const usedWhile = T.use(); P.item = null; P.uses = 0;
ok(!usedWhile, 'you cannot attack from inside the bubble');
T.ebChoose(EB.card.q.ans, true); step(1);
ok(EB.card.phase === 'fb' && P.eb.pts === 10 && P.eb.right === 1, 'right answer: +10 points');
step(40);
ok(EB.card && EB.card.phase === 'reward' && EB.card.opts.length === 3 && new Set(EB.card.opts).size === 3, 'then pick one of 3 items: ' + EB.card.opts.join(', '));
ok(EB.card.opts.every(id => T.EB_TIER.blue.includes(id)) && !EB.card.opts.includes('repair'), 'blue crystal: blue items, no Repair at full hearts');
const pick = EB.card.opts[1]; T.ebPick(1, true); step(1);
ok(!EB.card && $('ebAsk').hidden && P.item === pick && !P.eb.ans && P.eb.prot > 0, 'chosen item in your slot (' + pick + '), 1 s of protection');
step(40); ok(P.eb.prot === 0, 'protection ends');

// ---------- wrong answer and time-out ----------
P.item = null; P.uses = 0;
touch('blue'); const q2 = EB.card.q; T.ebChoose((q2.ans + 1) % q2.opts.length, true); step(1);
ok(P.eb.wrong === 1 && P.eb.pts === 10 && P.eb.cool > 2 && EB.run.missed.length === 1, 'wrong answer: no points, 3 s wait, word saved for practice');
step(100); ok(!EB.card && !P.item && !P.eb.ans, 'wrong answer: card closes, no item');
const deckHas = EB.deck.slice(0, 7).some(x => x[0] === q2.pid && x[1] === q2.k);
ok(deckHas, 'the missed question comes back after 4 to 6 others');
P.eb.cool = 0; EB.qt = 10; touch('blue'); step(30 * 11);
ok(P.eb.wrong === 2 && (!EB.card || EB.card.phase === 'fb'), 'no answer in 10 s counts as wrong');
step(100); EB.qt = 20; P.eb.cool = 0;

// ---------- no repeats ----------
{ const seen = new Set(); let dup = 0; const n = EB.deck.length; for (let k = 0; k < Math.min(30, n); k++) { const q = T.ebQuestion('blue'); const key = q.pid + ':' + q.k; if (seen.has(key)) dup++; seen.add(key); } ok(dup === 0, 'no repeated questions in 30 draws (deck of ' + n + ')'); }

// ---------- purple and golden ----------
P.item = null; touch('purple');
ok(EB.card && EB.card.tier === 'purple', 'purple crystal question: ' + EB.card.q.type + ' "' + EB.card.q.prompt + '"');
T.ebChoose(EB.card.q.ans, true); step(40);
ok(EB.card.opts.some(id => T.EB_TIER.purple.includes(id)), 'purple rewards include a purple item: ' + EB.card.opts.join(', '));
T.ebPick(0, true); step(1); P.item = null; P.uses = 0; step(40);
const gold = cr.find(c => c.tier === 'gold'); EB.goldT = race().time; step(2);
ok(gold.state === 'up' && Math.hypot(gold.p.x, gold.p.z) > 7, 'golden crystal appears on a free spot');
touch('gold');
const gq = EB.card.q;
ok(gq.type === 'spell' && /^[a-z]{3,9}$/.test(gq.word) && gq.tiles.length === gq.word.length + 2, 'golden crystal: spell "' + gq.word + '" with ' + gq.tiles.length + ' letter tiles');
for (const l of gq.word) T.ebTypeLetter(l);
step(1); ok(P.eb.right === 3 && EB.card.phase === 'fb' && EB.card.ok, 'spelling right by typing the letters');
step(40); ok(EB.card.opts.some(id => T.EB_TIER.gold.includes(id)), 'golden rewards include a golden item: ' + EB.card.opts.join(', '));
T.ebPick(0, true); step(1); P.item = null; P.uses = 0;
ok(T.EB.goldT > race().time + 40, 'next golden crystal in 45 s');

// ---------- hearts, points, knock-out, respawn ----------
park(); step(40);
for (const r of T.BT.field) { r.eb.prot = 0; r.fx.grace = 0; }
foe.eb.hp = 3; foe.balls.forEach(b => b.visible = true); const pts0 = P.eb.pts;
const hit = () => { calm(foe); return T.hitRacer(foe, 'spin', P, 'Bouncy Ball'); };
hit();
ok(foe.eb.hp === 2 && P.eb.pts === pts0 + 5 && P.eb.att === 1, 'a hit takes 1 heart and gives +5');
calm(foe); T.hitRacer(foe, 'slow', P, 'Lightning'); ok(foe.eb.hp === 2, 'a slow-down takes no heart');
hit(); hit(); step(1);
ok(foe.eb.down > 0 && foe.bt.out && !foe.obj.visible && P.eb.ko === 1 && P.eb.pts === pts0 + 30, 'knock-out: +15 more (' + (P.eb.pts - pts0) + ' for 3 hits and the KO)');
step(30 * 5.3);
ok(!foe.bt.out && foe.eb.hp === 3 && foe.obj.visible !== undefined && foe.eb.prot > 0 && Math.hypot(foe.s.pos.x, foe.s.pos.z) < T.arenaNow().R, 'respawn after 5 s with 3 hearts and protection');
ok(T.hitRacer(foe, 'spin', P, 'x') === 'pass', 'protected after respawn');
foe.item = 'ball'; foe.uses = 1; T.use(foe); ok(foe.eb.prot === 0, 'using an item ends the respawn protection');
step(60);

// ---------- the new items ----------
calm(P);
P.eb.hp = 2; P.balls[2].visible = false; T.give('repair'); T.use(); ok(P.eb.hp === 3 && P.balls[2].visible, 'Repair: +1 heart');
T.give('shield'); T.use(); ok(P.fx.shield === 20, 'Shield lasts up to 20 s');
const b0 = P.eb.blocks, pb = P.eb.pts; foe.eb.prot = 0;
ok(T.hitRacer(P, 'spin', foe, 'Rocket') === 'blocked' && P.eb.blocks === b0 + 1 && P.eb.pts === pb + 5 && P.eb.hp === 3, 'Shield blocks one attack: +5');
// freeze: the kart in front
park();
foe.s.pos.set(P.s.pos.x + Math.sin(P.s.heading) * 10, 0, P.s.pos.z + Math.cos(P.s.heading) * 10); calm(P); calm(foe); foe.fx.shield = 0;
const hp0 = foe.eb.hp; T.give('freeze'); T.use(); ok(foe.eb.frozen > 1 && foe.eb.hp === hp0, 'Freeze stops the kart in front for 1.5 s, no heart lost');
step(50); ok(foe.eb.frozen <= 0, 'freeze wears off');
calm(P); calm(foe); T.give('lightning'); T.use(); ok(foe.fx.slow > 0 && foe.fx.slow <= 2.5 && foe.eb.hp === hp0, 'Lightning shrinks and slows nearby karts, no heart lost');
step(80);
calm(P); T.give('ghost'); const gh = T.BT.field[2]; gh.item = 'rocket'; gh.uses = 1; T.use();
ok(P.fx.ghost > 3.9 && P.fx.ghost <= 4 && gh.item === 'rocket', 'Ghost: 4 s invisible, takes no item');
step(130);
const cm = cr.find(c => c.state === 'up' && c.tier === 'blue'); cm.p.set(P.s.pos.x + 12, 0, P.s.pos.z); const d0 = cm.p.distanceTo(P.s.pos);
calm(P); T.give('magnet'); T.use(); P.item = 'ball'; step(10); P.item = null;
ok(cm.p.distanceTo(P.s.pos) < d0 - 3, 'Magnet pulls crystals towards you');
step(200);
calm(P); T.give('star'); T.use(); ok(P.fx.rainbow === 5 && P.eb.star, 'Super Star: 5 s');
calm(foe); foe.fx.shield = 0; const fh = foe.eb.hp;
T.hitRacer(foe, 'spin', P, 'Rainbow Power'); foe.fx.grace = 0; foe.fx.spin = 0; T.hitRacer(foe, 'spin', P, 'Rainbow Power');
ok(foe.eb.hp === fh - 1, 'Super Star takes one heart per kart');
ok(T.hitRacer(P, 'spin', foe, 'x') === 'blocked', 'Super Star: no damage');
step(200);

// ---------- a whole battle on autopilot ----------
T.setAi(true);
PK.startEnglishBattle('dome', 'normal', { rivals: 5, minutes: 3, answerTime: 20, level: 'es' }); step(2);
ok(T.EBX() && T.arenaNow().id === 'dome' && T.BT.field.length === 6, 'API: English Battle in Neon Dome with 5 rivals');
T.autopilot(true); EB.auto = 'mix';
STATS.frames = 0; STATS.sumCalls = 0; STATS.maxCalls = 0; globalThis.__countRender = true;
const t0 = Date.now(); let maxCard = 0, outs = 0;
for (let k = 0; k < 30 * 200 && PK.state.race !== 'bres'; k++) { step(); if (T.BT.field.some(r => r.bt.out)) outs++; }
globalThis.__countRender = false;
const f = T.BT.field, ans = f.reduce((s, r) => s + r.eb.right + r.eb.wrong, 0), aiAns = f.slice(1).reduce((s, r) => s + r.eb.right + r.eb.wrong, 0), kos = f.reduce((s, r) => s + r.eb.ko, 0), atts = f.reduce((s, r) => s + r.eb.att, 0);
ok(PK.state.race === 'bres' && !$('ebRes').hidden && $('bRes').hidden, `3-minute battle ended, results show (${((Date.now() - t0) / 1000).toFixed(1)} s real)`);
ok(P.eb.right + P.eb.wrong >= 5, `you answered ${P.eb.right + P.eb.wrong} questions (${P.eb.right} right), ${P.eb.pts} points`);
ok(aiAns >= 10, `computer karts answered ${aiAns} (accuracy ${(f.slice(1).reduce((s, r) => s + r.eb.right, 0) / Math.max(1, aiAns) * 100).toFixed(0)}%)`);
ok(atts >= 2, `hearts taken: ${atts}, knock-outs: ${kos}`);
ok(f.every(r => Math.hypot(r.s.pos.x, r.s.pos.z) < T.arenaNow().R || r.bt.out), 'karts stayed inside the wall');
console.log('      draw calls: avg', (STATS.sumCalls / Math.max(1, STATS.frames)).toFixed(0), 'max', STATS.maxCalls);
console.log('     ', $('ebrTitle').textContent, '|', $('ebrSub').textContent);
ok(/points/.test($('ebrStats').innerHTML) && /accuracy/.test($('ebrStats').innerHTML) && /knock-outs/.test($('ebrStats').innerHTML), 'results: points, right, wrong, accuracy, attacks, knock-outs');
const aw = T.ebAwards(); ok(aw.length >= 3 && aw.some(a => a.name === 'Battle MVP') && !aw.some(a => /Helpful/.test(a.name)), 'awards: ' + aw.map(a => a.name + ' → ' + a.who).join('; '));
ok($('ebrList').innerHTML.split('<li').length - 1 === 6, 'results list every kart');
const st = T.ebStats(); ok(st.played === 1 && st.asked > 0 && st.last.arena === 'dome', 'record saved on this device: ' + JSON.stringify({ played: st.played, wins: st.wins, asked: st.asked, right: st.right, best: st.best }));
T.autopilot(false); EB.auto = null;

// ---------- New Horizon words ----------
PK.startEnglishBattle('fort', 'hard', { rivals: 3, minutes: 3, level: 'nh', book: 'nh2', units: [1, 2] }); step(2);
ok(T.EBX() && T.EN.level === 'nh', 'API: English Battle with NH2 units 1 and 2');
const nq = T.ebQuestion('blue'), pq = T.ebQuestion('purple'), sq = T.ebQuestion('gold');
ok(/^(jp2en|en2jp|nhlisten)$/.test(nq.type) && pq.type === 'jp2en' && sq.type === 'spell', `NH questions: blue ${nq.type} "${nq.big || nq.prompt}", purple ${pq.type}, golden spell "${sq.word}" (${sq.big})`);
ok(T.NH.byId[nq.pid] && nq.pid.includes('nh2'), 'questions come from NH2: ' + nq.pid);

// ---------- Classic Battle unchanged ----------
PK.startBattle('plaza', 'normal', { rivals: 3 }); step(2);
ok(!T.EBX() && PK.state.gameMode === 'battle' && T.boxes.every(b => b.state === 'up'), 'Classic Battle: item boxes back, no English Battle');
ok(T.BT.field.every(r => r.bt.bal === 3) && EB.crystals.every(c => c.state === 'up' || c.state === 'gone') && !T.EB.world.visible, 'Classic Battle: balloons, crystals hidden');
step(30 * 6); T.battleHit(T.BT.field[0], 'spin', T.BT.field[1], 'Ball'); ok(T.BT.field[0].bt.bal === 2, 'Classic Battle: a hit still pops a balloon');
T.pickMode('battle'); await wait(150); step(3); ok(!$('bMenu').hidden && $('ebMenu').hidden && !EB.on, 'Classic Battle menu from its card');
// English Challenge still has its own picker
T.pickMode('english'); step(3); ok(race().state === 'emenu' && !$('eMenu').hidden, 'English Challenge menu still opens');

// ---------- saves ----------
ok(snap() === before, 'coins, characters, garage, inventory, English, Classic Battle, trophies, Grand Prix, Time Trial and 2 Players saves unchanged');
ok(JSON.stringify(PK.inventory) === inv0 && PK.state.character === myChar0 && JSON.stringify(PK.kart) === kart0, 'inventory, racer and kart unchanged');
const rep = calls.filter(c => c[0] === 'reportRaceResult' && c[1].mode === 'englishBattle');
ok(rep.length >= 1 && rep.every(c => c[1].practice === true && c[1].coins === 0), 'English Battle reported as practice with 0 coins');
ok(calls.every(c => !/award|XP|purchase|wallet/i.test(c[0])), 'no coin, XP or purchase calls: ' + [...new Set(calls.map(c => c[0]))].join(','));
ok(!errs.length, 'no errors: ' + errs.slice(0, 3).join(' | '));
console.log(fail ? fail + ' FAILED' : 'ALL PASSED'); process.exit(fail ? 1 : 0);
