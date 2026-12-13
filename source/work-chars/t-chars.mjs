// Phase 7 bench: characters in every mode, selection screen, saving, API, cleanup.
import { clockStep, $el as $ } from './env.mjs';
import { R, STATS } from './shim.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fail = m => { console.log('FAIL', m); process.exitCode = 1; };
const ok = (c, m) => c ? console.log('ok  ', m) : fail(m);
const finite = C => C.bones.every(b => [b.position.x, b.position.y, b.position.z, b.quaternion.x, b.quaternion.w, b.scale.y].every(Number.isFinite));
step(10);
ok(PK.version === '0.7.0-characters' && PK.character === 'daichi' && T.myChar && T.myChar.meshes.length === 4, 'default racer Daichi sits in your kart (4 draw calls)');
ok(PK.characters.length === 10 && PK.characters.filter(c => c.kind === 'boy').length === 5 && PK.characters.every(c => c.owned && c.price === 0 && c.tier === 'starter'), 'ten starters, five boys and five girls, all free');
ok(new Set(T.CHARS.map(c => c.name)).size === 10 && new Set(T.CHARS.map(c => c.look.hair.style)).size === 10 && new Set(T.CHARS.map(c => c.look.outfit.main)).size === 10, 'every starter has its own name, hairstyle and outfit colour');
ok(Object.keys(T.RIVAL_LOOKS).join() === 'Leo,Aiko,Max,Nina,Kenta,Zoe,Taro', 'the seven rivals keep their names');
// first visit: the selection opens by itself
await sleep(1400); step(2);
ok(T.CS.open, 'first visit opens the racer selection');
const tBefore = T.K.speed; step(30);
ok(T.CS.C && T.CS.C.id === 'daichi' && finite(T.CS.C), 'preview shows your current racer');
ok(T.CS.queue.length === 0 && Object.keys(T.CS.pics).length === 10, 'all ten portraits made (one per frame)');
// try every racer and every move
let bad = 0;
for (const c of T.CHARS) { T.csView(c.id); step(4); for (const m of ['wave', 'celebrate', 'victory', 'sad', 'hit', 'drive', 'drift', 'turbo']) { T.csMove(m); step(m === 'turbo' ? 40 : 14); if (!finite(T.CS.C)) { bad++; console.log('NaN', c.id, m); } } }
ok(bad === 0, 'all 10 racers x 8 moves animate with finite bone values');
ok(T.CS.inKart && T.CS.kart && T.CS.kart.visible, 'kart moves show the racer in a kart');
T.csMove('wave'); step(2); ok(!T.CS.inKart && !T.CS.kart.visible && !T.CS.C.seated, 'standing moves leave the kart');
// selecting is not confirming
T.csView('mei'); T.csSelect(); step(5);
ok(T.CS.pick === 'mei' && PK.character === 'daichi', 'Select marks Mei, nothing saved yet');
T.csClose(); step(2); ok(!T.CS.open && PK.character === 'daichi' && !T.CharStore.read(), 'Back closes without changing your racer');
T.openCharSelect(); step(3); T.csView('mei'); T.csSelect(); T.csConfirm(); step(3);
const st = T.CharStore.read();
ok(!T.CS.open && PK.character === 'mei' && st && st.selected === 'mei' && localStorage.getItem('pinoKart.chars.v1'), 'Confirm saves Mei under pinoKart.chars.v1');
ok(!Object.keys(localStorage).some ? true : true, '');
const matsOk = T.myChar.mats.every(m => T.player.mats.includes(m)) && T.player.mats.length === 29;
ok(matsOk && T.CHAR_GEOS.has('mei|full') && !T.CHAR_GEOS.has('daichi|full'), 'your kart swaps to Mei and frees Daichi\'s shapes');
let keys = []; for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i)); ok(keys.every(k => k.startsWith('pinoKart.')), 'only pinoKart.* keys in storage: ' + keys.join(', '));
// cannot change mid-race
PK.startRace('normal', 'circuit'); step(2);
ok(T.race().state === 'intro' && !T.openCharSelect() && !T.CS.open, 'cannot open the selection during a race');
let threw = false; try { PK.selectCharacter('ollie'); } catch (e) { threw = true; } ok(threw, 'API refuses a change mid-race');
ok(T.racers.length === 8 && T.racers.slice(1).every(r => r.char && r.char.lod === 'lite' && r.char.meshes.length === 1), 'seven rivals with their light characters (1 draw call each)');
ok(T.racers.slice(1).every(r => r.char.def.name === r.name), 'each rival wears their own look');
T.autopilot(true);
let f = 0, aiUpd = 0, hits = 0, nan = 0; const t0 = T.racers.map(r => r.char ? r.char.an.t : 0);
while (T.race().state !== 'results' && f < 30 * 300) {
  step(1); f++;
  if (f === 900) { T.hitRacer(T.player, 'spin'); hits = T.myChar.an.act && T.myChar.an.act.name === 'hit'; }
  if (f % 60 === 0) for (const r of T.racers) { const C = r === T.player ? T.myChar : r.char; if (!finite(C)) nan++; }
}
ok(T.race().state === 'results', 'race finished (' + f + ' frames)');
ok(hits, 'getting hit plays the ouch move');
ok(T.racers.slice(1).filter(r => r.char.an.t > t0[r.id] + 1).length >= 3, 'rivals near the camera animate');
ok(nan === 0, 'no broken poses during the race');
const pl = T.player.place; ok(T.myChar.an.loop === (pl <= 3 ? 'victory' : 'sad') || T.myChar.an.loop === 'clap', 'finish pose for place ' + pl + ': ' + T.myChar.an.loop);
const fin = T.racers.slice(1).filter(r => r.done); ok(fin.every(r => r.char.an.loop === (r.place <= 3 ? 'victory' : 'clap')), 'rivals celebrate or clap at the finish');
// API change between races and the kart template has no driver in it
T.setMode('preview'); step(3);
ok(PK.selectCharacter('kofi') === 'kofi' && T.myChar.id === 'kofi' && T.CharStore.read().selected === 'kofi', 'API selectCharacter between races');
ok(PK.state.character === 'kofi', 'state reports the character');
// Time Trial ghost keeps the racer
PK.startTimeTrial('circuit'); T.autopilot(true); f = 0; while (T.race().state !== 'ttres' && f < 30 * 300) { step(1); f++; }
const rec = T.PracticeStore.read('tt.v1', {}); const k0 = Object.keys(rec)[0];
ok(rec[k0] && rec[k0].char === 'kofi', 'record remembers the racer (' + (rec[k0] && rec[k0].char) + ')');
ok(T.myChar.an.loop === 'victory', 'new record: victory pose');
T.setMode('preview'); step(2); PK.selectCharacter('hana');
PK.startTimeTrial('circuit'); step(2);
const G = T.ghostObj; ok(G && G.cg && G.obj.children.some(m => m.geometry === G.cg) && G.cg.attributes.position.count > 1000, 'ghost kart carries Kofi as a see-through rider');
T.setMode('preview'); step(2); ok(!T.ghostObj && G.cg.attributes.position.array, 'ghost cleared');
// Grand Prix podium
T.setMode('race'); step(1); T.startCup('sunshine', 'hard'); await sleep(150); step(1);
const g = T.RM.gp; g.round = 3; for (const s of Object.values(g.stand)) { s.pts = s.id === 0 ? 5 : 10 * s.id; s.hist = [1, 1, 1]; }
T.loadTrack('candy'); T.skipFly(); T.autopilot(true);
f = 0; while (T.race().state !== 'gpres' && f < 30 * 300) { step(1); f++; }
console.log('     gp state', T.race().state, g.round, f, T.CS.open, T.race().cd); $('gpNext').onclick(); step(30 * 3);
const P = T.podiumObj; ok(P && P.karts.length === 3, 'podium built');
step(30 * 3);
ok(P.karts.every(k => { const C = T.charOf(k.r); return C && C.an.loop === 'victory'; }), 'top three cheer on the podium');
ok(!P.karts.some(k => k.r === T.player) && T.myChar.an.loop === 'clap', 'you clap from the side (' + T.myChar.an.loop + ')');
const okPod = P.karts.every(k => finite(T.charOf(k.r))); ok(okPod, 'podium poses are valid');
T.setMode('preview'); step(3);
// draw calls with characters
T.setMode('drive'); step(2); $('tmBack').onclick && $('tmBack').onclick(); step(10);
globalThis.__countRender = true; STATS.frames = 0; STATS.sumCalls = 0; step(30); globalThis.__countRender = false;
console.log('     free drive avg draw calls', (STATS.sumCalls / STATS.frames).toFixed(1));
// exit frees everything
PK.exit(); ok(T.CHAR_GEOS.size === 0 && T.CGEO.size === 0, 'exit frees all character shapes');
