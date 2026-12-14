// Phase 16: Class Game test, third version (the monster chases the class as one group and can catch everyone; chase music; a normal race with items).
// Run: node build.mjs out.html game.mjs && node t-class16.mjs out.html
import { clockStep, $el as $, fireKey } from './env.mjs';
import fs from 'fs';
import * as THREE from 'three';
const html = fs.readFileSync(process.argv[2] || 'out.html', 'utf8');
$('nhSnap').textContent = html.match(/<script type="application\/json" id="nhSnap">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g, '</');
globalThis.location = { href: 'https://example.school/pino/', origin: 'https://example.school', search: '' };
// NH Interactive's portal-data.js, made from the bundled copy (full field names, as the site writes it); the network starts down, as on the private demo page
const snap = JSON.parse($('nhSnap').textContent), siteData = {};
for (const [b, d] of Object.entries(snap.books)) siteData[b] = { title: d.title, label: d.label, units: Object.fromEntries(Object.entries(d.units).map(([k, u]) => [k, { subtitle: u.t, words: u.w.map(w => ({ english: w[0], japanese: w[1] })) }])), extras: d.extras.map(e => ({ title: e.t, subtitle: e.s, words: e.w.map(w => ({ english: w[0], japanese: w[1] })) })) };
siteData.nh2.units['15'] = { subtitle: 'New on the site', words: [{ english: 'spaceship', japanese: '宇宙船' }, { english: 'planet', japanese: '惑星' }, { english: 'astronaut', japanese: '宇宙飛行士' }] };
const portalText = 'const PORTAL_DATA = ' + JSON.stringify(siteData) + ';';
const fetches = []; let netMode = 'down';
globalThis.fetch = async (url, opt) => { fetches.push(url); if (netMode === 'down') throw new TypeError('Failed to fetch'); return { ok: true, status: 200, text: async () => portalText }; };
const disposed = new Set();
for (const C of [THREE.BufferGeometry, THREE.Material, THREE.Texture]) { const d = C.prototype.dispose; C.prototype.dispose = function () { disposed.add(this); return d.call(this); }; }
const { R, STATS } = await import('./shim.mjs');
const errs = []; const oe = console.error, ow = console.warn; console.error = (...a) => { errs.push(a.join(' ')); oe(...a); }; console.warn = (...a) => { errs.push('W ' + a.join(' ')); ow(...a); };
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart, CL = T.CL, NET = T.CLASS_NET;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
let fail = 0; const ok = () => {};
const race = () => T.race();
step(10);
const save0 = JSON.stringify([localStorage.getItem('pinoKart.chars.v1'), localStorage.getItem('pinoKart.garage.v1')]);
const myChar0 = PK.state.character, myKart0 = JSON.stringify(PK.kart);
const PKs = globalThis.PinoKart;
async function trial(nb, bar) {
  T.setMode('race'); step(2); T.pickMode('class'); step(2); $('clHostBtn').click(); step(3); const H = CL.h; H.cfg.bar = bar; H.cfg.level = 'es'; H.qcfg = { level: 'es' };
  for (let i = 0; i < nb / 5; i++) $('clBots').click(); for (let k = 0; k < 200; k++) { step(1); await (k % 20 === 0 ? wait(1) : null); }
  for (let k = 0; k < 120; k++) { step(1); if (k % 10 === 0) await wait(1); } $('clStart').click(); step(100);
  let maxD = 0, k = 0; for (; k < 30 * 300 && H.phase === 'chase'; k++) { step(1); maxD = Math.max(maxD, H.danger); }
  const r = [nb, bar, H.catchN, Math.round(H.chaseT), H.phase, maxD.toFixed(2)];
  T.clOff(true); step(5); await wait(5); return r;
}
for (const [nb, bar] of [[5, 'normal'], [5, 'normal'], [5, 'normal'], [5, 'short'], [5, 'short'], [20, 'normal'], [20, 'normal'], [35, 'normal'], [5, 'long']]) console.log('bots,bar,catches,chaseT,phase,maxDanger', JSON.stringify(await trial(nb, bar)));
process.exit(0);
