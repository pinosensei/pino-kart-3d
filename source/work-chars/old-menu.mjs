import { clockStep } from './env.mjs';
import { R } from './shim.mjs';
await import('./game.mjs');
const T = globalThis.__pinoTest;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const $ = id => document.getElementById(id);
step(10);
console.log('start track', T.TR.id, 'saved', localStorage.getItem('pinoKart.track'));
T.setMode('race'); step(2);
console.log('race tab -> picker open', T.trackUI.open, 'trackMenu hidden', $('trackMenu').hidden, 'raceMenu hidden', $('raceMenu').hidden, 'cards', document.querySelectorAll('.tcard').length);
T.pickTrack('snowy'); T.confirmTrack(); await wait(250); step(3);
console.log('after confirm: track', T.TR.id, 'open', T.trackUI.open, 'raceMenu hidden', $('raceMenu').hidden, 'summary', $('rmTName').textContent, '|', $('rmTInfo').textContent, 'saved', localStorage.getItem('pinoKart.track'));
// race lap record with the player driving on the last stretch
T.startRace('easy'); T.autopilot(true);
let f = 0; while (T.player.lapTimes.length < 1 && f < 30 * 200) { const p = T.player.s.prog, L = T.LEN; if (T.race().state === 'racing' && p > L - 25 && p < L) T.autopilot(false); step(1); f++; }
console.log('lap1', T.player.lapTimes, 'autoplay', T.race().autoplay, 'best', JSON.stringify(T.bestLaps()), 'newBest', T.player.newBest);
T.autopilot(true); while (T.race().state !== 'results' && f < 30 * 400) { step(1); f++; }
console.log('results', T.race().state, 'resBest', $('resBest') && $('resBest').textContent, '| track line', ($('results') || {}).textContent?.slice(0, 160).replace(/\s+/g, ' '));
// free drive: picker via T key
T.setMode('drive'); step(2);
T.openTracks('drive'); step(1);
console.log('drive picker -> open', T.trackUI.open, 'purpose', T.trackUI.purpose);
T.pickTrack('candy'); T.confirmTrack(); await wait(250); step(3);
console.log('drive track now', T.TR.id, 'open', T.trackUI.open, 'hud hidden', $('hud').hidden);
// API
const api = window.PinoKart || window.pinoKart; console.log('api', api && api.version, api && JSON.stringify(api.tracks).slice(0, 200));
