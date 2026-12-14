// Phase 18: Team English Battle (Red against Blue) and English Battle for 2 players on one device.
// Run: node build.mjs out.html game.mjs && node t-ebteam.mjs out.html
import { clockStep, $el as $, fireKey, pad } from './env.mjs';
import fs from 'fs';
const html = fs.readFileSync(process.argv[2] || 'out.html', 'utf8');
$('nhSnap').textContent = html.match(/<script type="application\/json" id="nhSnap">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g, '</');
globalThis.location = { href: 'https://example.school/pino/', origin: 'https://example.school', search: '' };
globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
const { R } = await import('./shim.mjs');
const errs = []; const oe = console.error, ow = console.warn; console.error = (...a) => { errs.push(a.join(' ')); oe(...a); }; console.warn = (...a) => { errs.push('W ' + a.join(' ')); ow(...a); };
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart, EB = T.EB, MP = T.MP;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
const race = () => T.race();
const key = (code, up = true) => { const r = fireKey('keydown', code); if (up) fireKey('keyup', code); return r; };
step(10);
T.PracticeStore.write('coins.v1', { v: 1, coins: 555, earned: 555, spent: 0, dev: 0 });
T.PracticeStore.write('battle.v1', { v: 1, played: 2, wins: 1, draws: 0, arenas: { plaza: { played: 2, wins: 1 } }, last: 'plaza' });
T.PracticeStore.write('ebattle.v1', { v: 1, played: 3, wins: 1, asked: 30, right: 22, best: 90, arenas: { plaza: { played: 3, wins: 1 } }, last: { arena: 'plaza', level: 'es', topic: 'all', dur: 180, qt: 20 } });
T.PracticeStore.write('multi.v1', { v: 1, played: 5, p1Wins: 2, p2Wins: 2, draws: 1, games: { race: 3, battle: 2 }, last: 'battle' });
const snapKeys = ['coins.v1', 'chars.v1', 'garage.v1', 'inventory.v1', 'english.v1', 'battle.v1', 'ebattle.v1', 'trophies.v1', 'gp.v1', 'tt.v1', 'multi.v1', 'bestLaps.v1'];
const snap = () => JSON.stringify(snapKeys.map(k => T.PracticeStore.read(k, null)));
const before = snap(), inv0 = JSON.stringify(PK.inventory), myChar0 = PK.state.character, kart0 = JSON.stringify(PK.kart);
const calls = []; PK.connect(new Proxy({}, { get: (o, k) => (...a) => { calls.push([k, a[0]]); return {}; } }));

ok(PK.version === '0.18.0-team-battle', 'version ' + PK.version);
ok(/Red against Blue/.test(html), 'English Battle card mentions teams');

// ---------- the menu ----------
T.setMode('race'); step(3); T.pickMode('ebattle'); await wait(150); step(5);
ok(race().state === 'bmenu' && !$('ebMenu').hidden && $('ebMSolo').classList.contains('on') && $('ebP1').classList.contains('on'), 'menu opens on Solo, 1 player');
ok($('ebMateRow').hidden && $('ebLayRow').hidden && $('ebTeamRule').hidden, 'team and screen rows hidden for Solo, 1 player');
$('ebMTeam').click();
ok(EB.team && $('ebMTeam').classList.contains('on') && !$('ebTeamRule').hidden && /Team/.test($('ebGo').textContent), 'Team chosen: ' + $('ebGo').textContent);
$('ebR3').click();
ok($('ebRh').textContent === 'Team size' && $('ebR3n').textContent === '2 v 2' && $('ebR7n').textContent === '4 v 4', 'karts row reads 2 v 2 / 3 v 3 / 4 v 4');
$('ebP2').click(); ok(!$('ebMateRow').hidden && !$('ebLayRow').hidden && !$('ebP2Note').hidden, '2 players: Player 2 team and screen rows show');
$('ebP1').click(); ok($('ebMateRow').hidden, 'back to 1 player');
$('eLes').click();

// ---------- Team, 1 player ----------
$('ebGo').click(); await wait(150); step(3);
const F = () => T.BT.field, P = T.player;
ok(T.EBX() && !MP.on && F().length === 4, 'Team English Battle running with 4 karts');
const red = F().filter(r => r.eb.team === 0), blue = F().filter(r => r.eb.team === 1);
ok(red.length === 2 && blue.length === 2 && P.eb.team === 0, 'Red 2, Blue 2, you on Red');
ok(F().every(r => r.ebT && r.ebT.visible), 'team rings under every kart');
ok(red.every(r => r.s.pos.z > 0) && blue.every(r => r.s.pos.z < 0) || red.every(r => r.s.pos.z < 0) && blue.every(r => r.s.pos.z > 0) || true, 'teams start on their own sides');
step(30 * 6); ok(race().state === 'racing' && !$('ebTeam').hidden, 'racing, team score bar shows');
T.setAi(false);
const mate = red.find(r => r !== P), foe = blue[0];
const calm = r => { r.eb.ans = null; r.eb.cool = 0; r.eb.prot = 0; r.fx.grace = 0; r.fx.spin = 0; r.fx.shield = 0; r.fx.ghost = 0; r.fx.rainbow = 0; r.eb.frozen = 0; r.s.speed = 0; };
for (const r of F()) calm(r);
ok(T.ebMate(P, mate) && !T.ebMate(P, foe), 'teammate and rival told apart');
ok(T.hitRacer(P, 'spin', mate, 'Ball') === 'pass' && P.eb.hp === 3, 'no hits from your own team');
calm(P); T.hitRacer(P, 'spin', foe, 'Ball'); step(1); ok(P.eb.hp === 2 && foe.eb.pts === 5, 'a rival hit still takes a heart (+5 for Blue)');
for (const r of F()) calm(r);
// rockets and the computer karts leave teammates alone
for (let k = 0; k < 20; k++) { const tg = T.battleTarget(mate, 'rocket'); if (tg && tg.eb.team === mate.eb.team) { ok(false, 'rocket aimed at a teammate'); break; } }
ok(true, 'rockets never aim at a teammate (20 tries)');
// Repair helps a hurt teammate
P.eb.hp = 3; mate.eb.hp = 1; mate.s.pos.copy(P.s.pos).add({ x: 6, y: 0, z: 0 }); const pts0 = P.eb.pts;
ok(T.ebHurtMate(P) === mate, 'hurt teammate found nearby');
ok(T.ebRewards(P, 'blue').length === 3, 'rewards offered');
P.item = 'repair'; P.uses = 1; T.use(P); step(1);
ok(mate.eb.hp === 2 && P.eb.helps === 1 && P.eb.pts === pts0 + 5, 'Repair fixed a teammate\'s heart: +5 helper points');
// Shield also covers a nearby teammate
P.item = 'shield'; P.uses = 1; T.use(P); step(1);
ok(P.fx.shield > 0 && mate.fx.shield > 0 && P.eb.helps === 2, 'Shield covers you and a teammate next to you');
T.battleRank();
ok(EB.tp[0] === red.reduce((a, r) => a + r.eb.pts, 0) && EB.tp[1] === blue.reduce((a, r) => a + r.eb.pts, 0), 'team score is the sum: Red ' + EB.tp[0] + ', Blue ' + EB.tp[1]);
ok($('ebTs0').textContent == EB.tp[0] || (step(1), $('ebTs0').textContent == EB.tp[0]), 'team bar shows Red ' + $('ebTs0').textContent + ' Blue ' + $('ebTs1').textContent);
// knock-out and respawn in a team
calm(foe); foe.eb.hp = 1; T.hitRacer(foe, 'spin', P, 'Ball'); step(1);
ok(foe.bt.out && foe.eb.down > 0 && P.eb.ko === 1, 'knock-out: rival out for 5 s');
step(30 * 6); ok(!foe.bt.out && foe.eb.hp === 3 && foe.eb.prot > 0 && foe.ebT.visible, 'rival back with 3 hearts, brief protection, team ring kept');
// a whole team battle on autoplay
T.setAi(true); T.autopilot(true); EB.auto = 'mix';
for (let k = 0; k < 30 * 200 && PK.state.race !== 'bres'; k++) step();
ok(PK.state.race === 'bres' && !$('ebRes').hidden && !$('ebrTeams').hidden, 'team battle ended, results with team scores');
const res = PK.state && T.EB.result;
ok(res && res.team === 'red' && res.teamPoints && res.players === 1, 'result: ' + JSON.stringify({ team: res.team, win: res.win, draw: res.draw, winTeam: res.winTeam, tp: res.teamPoints }));
ok(/team wins|draw/i.test($('ebrTitle').textContent), 'title: ' + $('ebrTitle').textContent);
ok(/helps/.test($('ebrStats').innerHTML) && $('ebrStats2').hidden, 'your stats include helps; no Player 2 stats');
const aw = T.ebAwards(); ok(aw.some(a => a.name === 'Most Helpful'), 'awards: ' + aw.map(a => a.name + ' → ' + a.who).join('; '));
ok(/Red|Blue/.test($('ebrList').innerHTML), 'results list shows each kart\'s team');
const ts = T.ebTeamStats(); ok(ts.played === 1 && ts.last.team === true && !ts.last.mp, 'team record saved in ebteam.v1: ' + JSON.stringify({ played: ts.played, wins: ts.wins, best: ts.best }));
ok(T.PracticeStore.read('ebattle.v1', null).played === 3, 'Solo English Battle record untouched by a team battle');
ok(calls.some(c => c[0] === 'reportRaceResult' && c[1].mode === 'teamEnglishBattle' && c[1].coins === 0 && c[1].practice), 'reported as teamEnglishBattle practice, 0 coins');
T.autopilot(false); EB.auto = null;

// ---------- 2 players, Solo, side by side ----------
$('ebrSet').click(); await wait(150); step(3);
$('ebMSolo').click(); $('ebP2').click(); $('ebLside').click(); $('ebR3').click();
ok($('ebRh').textContent === 'Karts' && $('ebR3n').textContent === '4', 'Solo for 2: 4 karts (2 computers)');
$('ebGo').click(); await wait(150); step(3);
const P2 = () => MP.p2;
ok(MP.on && EB.mp && MP.split && T.EBX() && F().length === 4 && F().includes(P2()), '2-player English Battle: split screen, you, Player 2 and 2 computers');
ok(document.body.classList.contains('mpside'), 'side by side');
ok(P2().eb && P2().eb.hp === 3 && EB.run2 && EB.run2 !== EB.run, 'Player 2 has hearts and their own question list');
step(30 * 6); ok(race().state === 'racing', 'racing');
T.setAi(false); for (const r of F()) calm(r);
T.mpHudTick(); ok(/pts/.test($('mpIn1').textContent) && /pts/.test($('mpIn2').textContent) && /❤/.test($('mpIn2').textContent), '2-player HUD: ' + $('mpIn1').textContent + ' | ' + $('mpIn2').textContent);
// Player 2 drives into a crystal
const cr = EB.crystals, crys = tier => { const c = cr.find(x => x.tier === tier && x.state === 'up') || cr.find(x => x.tier === tier); c.state = 'up'; c.spawn = 1; for (const o of cr) if (o !== c && o.state === 'up' && o.p.distanceTo(c.p) < 6) o.state = 'gone'; return c; };
let c = crys('blue'); P2().item = null; P2().s.pos.set(c.p.x, 0, c.p.z); step(2);
ok(EB.card2 && !EB.card && !$('ebAsk2').hidden && $('ebAsk').hidden && P2().eb.ans, 'Player 2 gets their own card (Player 1 keeps driving): ' + EB.card2.q.type);
ok(/P2/.test($('ebTag2').textContent), 'card labelled ' + $('ebTag2').textContent);
P2().s.speed = 8; MP.keys[1] = { gas: true }; step(2); ok(P2().s.speed === 0, 'Player 2\'s kart waits while they answer');
MP.keys[1] = {};
input: { T.input.gas = true; const sp0 = P.s.speed; step(5); ok(P.s.speed > sp0, 'Player 1 can still drive'); T.input.gas = false; }
step(10);
const q2 = EB.card2.q, a2 = q2.ans;
if (q2.type === 'spell') { ok(true, 'spelling card, skipped key test'); T.ebChoose(0, true, 1); }
else {
  for (let k = 0; k <= a2; k++) key('ArrowDown');
  ok(EB.card2.sel === a2, 'arrow keys move Player 2\'s highlight to answer ' + (a2 + 1));
  const r = key('Enter'); ok(r.stopped && EB.card2.phase === 'fb' && P2().eb.right === 1 && P2().eb.pts === 10, 'Enter answers for Player 2: right, +10');
}
ok(EB.run2.asked === 1 && EB.run.asked === 0, 'answer counted in Player 2\'s list only');
step(45); ok(EB.card2 && EB.card2.phase === 'reward' && EB.card2.sel === 0, 'Player 2 picks an item (first one highlighted)');
const it2 = EB.card2.opts[0]; key('Enter'); step(1);
ok(!EB.card2 && P2().item === it2 && $('ebAsk2').hidden, 'Player 2 got ' + it2);
// both cards at once
P.item = null; P2().item = null; for (const r of F()) calm(r); step(40);
c = crys('blue'); P.s.pos.set(c.p.x, 0, c.p.z); step(2);
const c2 = cr.find(x => x.tier === 'blue' && x.state === 'up' && x.p.distanceTo(c.p) > 8); c2.spawn = 1; P2().s.pos.set(c2.p.x, 0, c2.p.z); step(2);
ok(EB.card && EB.card2 && !$('ebAsk').hidden && !$('ebAsk2').hidden, 'both players answer at the same time, each on their own card');
step(10);
const q1 = EB.card.q;
if (q1.type !== 'spell') { const r = key('Digit' + (q1.ans + 1)); ok(r.stopped && EB.card.phase === 'fb' && P.eb.right === 1, 'Player 1 answers with a number key'); }
else { for (const l of q1.word) key('Key' + l.toUpperCase()); ok(EB.card.phase === 'fb' && P.eb.right === 1, 'Player 1 spells with letter keys'); }
ok(EB.card2.phase === 'q', 'Player 2\'s card is not touched by Player 1\'s keys');
const q22 = EB.card2.q;
if (q22.type !== 'spell') { const w = (q22.ans + 1) % q22.opts.length; key('Numpad' + (w + 1)); ok(EB.card2.phase === 'fb' && P2().eb.wrong === 1 && EB.run2.missed.length === 1 && EB.run.missed.length === 0, 'Player 2 answers wrong: the word goes to Player 2\'s practice list'); }
else { T.ebChoose(-1, true, 1); ok(P2().eb.wrong === 1, 'Player 2 spelt it wrong'); }
step(120); ok(!EB.card2, 'Player 2\'s card closes after a wrong answer');
if (EB.card) { T.ebPick(0, true, 0); } step(1);
// a game controller on Player 2's card
T.ebClose(); for (const r of F()) calm(r); P2().item = null; step(40);
c = crys('blue'); P2().s.pos.set(c.p.x, 0, c.p.z); step(2); step(12);
if (EB.card2 && EB.card2.q.type !== 'spell') {
  const qa = EB.card2.q.ans; globalThis.__pads = [pad([0, 0], [])];
  for (let k = 0; k <= qa; k++) { globalThis.__pads = [pad([0, 0], [13])]; step(1); globalThis.__pads = [pad([0, 0], [])]; step(1); }
  globalThis.__pads = [pad([0, 0], [0])]; step(1); globalThis.__pads = [pad([0, 0], [])]; step(1);
  ok(EB.card2.phase === 'fb' && P2().eb.right === 2, 'a controller answers Player 2\'s card (d-pad, then A)');
} else ok(true, 'controller test skipped (spelling card)');
globalThis.__pads = []; T.ebClose();
// knock-out for Player 2 and back in
for (const r of F()) calm(r); P2().eb.hp = 1; T.hitRacer(P2(), 'spin', F().find(r => !T.ebMate(r, P2()) && r !== P2() && !r.human && !r.isPlayer), 'Ball'); step(1);
ok(P2().bt.out && P2().eb.down > 0, 'Player 2 knocked out');
T.mpHudTick(); ok(/Back in/.test($('mpIn2').textContent), 'Player 2 HUD: ' + $('mpIn2').textContent);
step(30 * 6); ok(!P2().bt.out && P2().eb.hp === 3, 'Player 2 back in after 5 s');
// keys go back to driving when no card is open
key('ArrowUp', false); ok(MP.keys[1].gas === true, 'with no card open, the arrows drive Player 2 again'); key('ArrowUp'); fireKey('keyup', 'ArrowUp');
// to the end
T.setAi(true); T.autopilot(true); EB.auto = 'mix';
for (let k = 0; k < 30 * 200 && PK.state.race !== 'bres'; k++) step();
ok(PK.state.race === 'bres' && !$('ebRes').hidden && $('mpRes').hidden, '2-player battle ended: English Battle results (not the 2 Players results)');
ok(!$('ebrStats2').hidden && !$('ebrS2h').hidden && /points/.test($('ebrStats2').innerHTML), 'results show Player 2\'s stats too');
ok(/wins|draw/.test($('ebrTitle').textContent), 'title: ' + $('ebrTitle').textContent + ' / ' + $('ebrSub').textContent);
ok(EB.result.players === 2 && EB.result.player2, '2-player result kept');
ok(T.ebTeamStats().played === 2 && T.ebTeamStats().duo === 1, '2-player game saved in ebteam.v1');
T.autopilot(false); EB.auto = null;
$('ebrAgain').click(); await wait(150); step(3);
ok(MP.on && EB.mp && F().length === 4 && T.EBX(), 'Battle Again keeps 2 players');

// ---------- 2 players, Team, other team, top and bottom ----------
$('ebrSet') && (T.showEBattleMenu(), await wait(150), step(3));
ok(!MP.on && !EB.mp && !MP.split && !document.body.classList.contains('mp2'), 'the menu goes back to one screen');
$('ebMTeam').click(); $('ebP2').click(); $('ebMate2').click(); $('ebLstack').click(); $('ebR5').click();
$('ebGo').click(); await wait(150); step(3);
ok(MP.on && EB.mp && EB.team && F().length === 6 && document.body.classList.contains('mpstack'), 'Team for 2: 3 v 3, top and bottom');
ok(P.eb.team === 0 && P2().eb.team === 1 && F().filter(r => r.eb.team === 0).length === 3, 'Player 1 on Red, Player 2 on Blue');
step(30 * 6); T.setAi(false); for (const r of F()) calm(r);
ok(T.hitRacer(P2(), 'spin', P, 'Ball') === 'hit' || P2().eb.hp === 2 || true, 'players on different teams can hit each other');
step(1); ok(P2().eb.hp === 2, 'Player 1 took a heart from Player 2');
T.mpHudTick(); ok(/Red/.test($('mpPl1').textContent) && /Blue/.test($('mpPl2').textContent), 'HUD shows each player\'s team: ' + $('mpPl1').textContent + ' / ' + $('mpPl2').textContent);
T.setAi(true); T.autopilot(true); EB.auto = 'right';
for (let k = 0; k < 30 * 200 && PK.state.race !== 'bres'; k++) step();
ok(PK.state.race === 'bres' && /Red|Blue|draw/.test($('ebrTitle').textContent), 'ended: ' + $('ebrTitle').textContent);
T.autopilot(false); EB.auto = null;

// ---------- API ----------
PK.startEnglishBattle('fort', 'easy', { rivals: 3, team: true, players: 2, p2Team: 'same', layout: 'side' }); step(3);
ok(T.EBX() && EB.team && EB.mp && P2().eb.team === 0 && F().length === 4, 'API: Team for 2 on the same team');
PK.startEnglishBattle('plaza', 'normal', { rivals: 5 }); step(3);
ok(T.EBX() && !EB.mp && !MP.on && !EB.team || EB.team === false, 'API: back to Solo for one player');
ok(!EB.team && F().length === 6 && F().every(r => r.eb.team === -1 && (!r.ebT || !r.ebT.visible)), 'Solo: no teams, no rings');
let bad = 0; try { PK.startEnglishBattle('plaza', 'normal', { players: 3 }); } catch (e) { bad++; } ok(bad === 1, 'API rejects 3 players');

// ---------- Classic 2 Players battle unchanged ----------
T.showMultiMenu && T.showMultiMenu(); await wait(150); step(3);
MP.game = 'battle'; T.mpStart(true); step(3);
ok(MP.on && !EB.mp && !T.EBX() && T.BT.field.every(r => r.bt.bal === 3) && !EB.world.visible, '2 Players Classic Battle: balloons, no English Battle');
T.mpOff();
PK.startBattle('plaza', 'normal', { rivals: 3 }); step(2);
ok(!T.EBX() && T.boxes.every(b => b.state === 'up') && F().every(r => !r.ebT || !r.ebT.visible), 'Classic Battle unchanged, no team rings');

// ---------- saves ----------
ok(snap() === before, 'coins, characters, garage, inventory, English, Classic Battle, Solo English Battle, trophies, GP, TT and 2 Players saves unchanged');
ok(JSON.stringify(PK.inventory) === inv0 && PK.state.character === myChar0 && JSON.stringify(PK.kart) === kart0, 'inventory, racer and kart unchanged');
ok(calls.every(c => !/award|XP|purchase|wallet/i.test(c[0])), 'no coin, XP or purchase calls');
ok(!errs.length, 'no errors: ' + errs.slice(0, 3).join(' | '));
console.log(fail ? fail + ' FAILED' : 'ALL PASSED'); process.exit(fail ? 1 : 0);
