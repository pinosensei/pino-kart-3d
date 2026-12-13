/* =========================================================
   GAME MODES (phase 6): mode menu, Grand Prix cups, podium, Time Trial
   Practice data (coins, trophies, cup progress, time trial records and ghosts)
   lives in this browser only, under pinoKart.practice.*. It is never sent to
   NH Interactive and never touches student XP, coins or rewards.
   ========================================================= */
const PRACTICE_NS = 'pinoKart.practice.', PRACTICE_KEYS = ['coins.v1', 'trophies.v1', 'gp.v1', 'tt.v1', 'prefs.v1'];
const PracticeStore = Object.freeze({
  read(key, fb) { try { const v = JSON.parse(localStorage.getItem(PRACTICE_NS + key)); return v === null || v === undefined ? fb : v; } catch (e) { return fb; } },
  write(key, v) { try { localStorage.setItem(PRACTICE_NS + key, JSON.stringify(v)); return true; } catch (e) { return false; } },
  drop(key) { try { localStorage.removeItem(PRACTICE_NS + key); } catch (e) { } },
  clear() { for (const k of PRACTICE_KEYS) PracticeStore.drop(k); }
});
const prefs = () => Object.assign({ ghost: true }, PracticeStore.read('prefs.v1', {}));
function setPref(k, v) { const p = prefs(); p[k] = v; PracticeStore.write('prefs.v1', p); }
const wallet = () => { const w = PracticeStore.read('coins.v1', {}); return { coins: Math.max(0, Math.floor(+w.coins || 0)) }; };
function bankCoins(n) { n = Math.max(0, Math.floor(n || 0)); if (!n) return 0; const w = wallet(); w.coins += n; PracticeStore.write('coins.v1', w); return w.coins; }
const fmt2 = s => Math.floor(s / 60) + ':' + (s % 60).toFixed(2).padStart(5, '0');
const r3 = x => Math.round(x * 1000) / 1000;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- shared mode state ---------- */
const RM = { kind: 'quick', gp: null, tt: null, cupSel: null, fly: 0, loading: false, dT: 0 };
const MENU_STATES = new Set(['modes', 'cups', 'ttmenu']);
const MODE_STATES = new Set(['modes', 'cups', 'ttmenu', 'flyover', 'podium', 'gpres', 'ttres']);
const MEDALS = { gold: { n: 3, label: 'Gold', col: '#ffcf33', deep: '#c98a00' }, silver: { n: 2, label: 'Silver', col: '#dfe6f0', deep: '#8d99ad' }, bronze: { n: 1, label: 'Bronze', col: '#e08a4f', deep: '#9a5226' } };

/* ---------- the mode list (data driven: add a mode here) ---------- */
const MODE_ICONS = {
  flag: '<path d="M12 6v38" stroke="#1d2340" stroke-width="4" stroke-linecap="round"/><path d="M14 8h26l-5 9 5 9H14z" fill="#fff"/><path d="M14 8h7v6h-7zm14 0h7v6h-7zm-7 6h7v6h-7zm14 0h5l-2 6h-3zm-21 6h7v6h-7zm14 0h7v6h-7z" fill="#1d2340"/>',
  trophy: '<path d="M15 8h18v9a9 9 0 0 1-18 0z" fill="#ffd23f" stroke="#1d2340" stroke-width="3"/><path d="M15 11H9a6 6 0 0 0 7 8M33 11h6a6 6 0 0 1-7 8" fill="none" stroke="#1d2340" stroke-width="3"/><path d="M22 26h4v6h-4z" fill="#1d2340"/><rect x="15" y="32" width="18" height="7" rx="2" fill="#8a4dff" stroke="#1d2340" stroke-width="3"/><path d="m24 11 1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill="#fff"/>',
  clock: '<circle cx="24" cy="27" r="14" fill="#fff" stroke="#1d2340" stroke-width="3"/><path d="M21 8h6M24 8v5" stroke="#1d2340" stroke-width="3" stroke-linecap="round"/><path d="M24 27V18" stroke="#ff5a36" stroke-width="3.5" stroke-linecap="round"/><path d="M24 27l6 4" stroke="#1d2340" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="27" r="2.5" fill="#1d2340"/>',
  wheel: '<circle cx="24" cy="24" r="15" fill="none" stroke="#1d2340" stroke-width="5"/><circle cx="24" cy="24" r="4.5" fill="#fff" stroke="#1d2340" stroke-width="3"/><path d="M10 21h28M24 28v10" stroke="#1d2340" stroke-width="4" stroke-linecap="round"/>',
  balloon: '<ellipse cx="18" cy="18" rx="8" ry="10" fill="#ff4fa3" stroke="#1d2340" stroke-width="3"/><ellipse cx="31" cy="20" rx="8" ry="10" fill="#2fb8ff" stroke="#1d2340" stroke-width="3"/><path d="M18 28c-1 6 3 8 4 14M31 30c1 5-3 7-6 12" fill="none" stroke="#1d2340" stroke-width="2.5"/>',
  people: '<circle cx="17" cy="17" r="6" fill="#ffd23f" stroke="#1d2340" stroke-width="3"/><circle cx="31" cy="17" r="6" fill="#4ade80" stroke="#1d2340" stroke-width="3"/><path d="M7 38c0-7 4-11 10-11s10 4 10 11zM21 38c0-7 4-11 10-11s10 4 10 11z" fill="#fff" stroke="#1d2340" stroke-width="3" stroke-linejoin="round"/>',
  abc: '<path d="M7 10h34a3 3 0 0 1 3 3v17a3 3 0 0 1-3 3H21l-9 7v-7H7a3 3 0 0 1-3-3V13a3 3 0 0 1 3-3z" fill="#fff" stroke="#1d2340" stroke-width="3" stroke-linejoin="round"/><text x="24" y="27" text-anchor="middle" font-size="12" font-weight="800" fill="#1d2340" font-family="sans-serif">ABC</text>'
};
const MODES = [
  { id: 'quick', name: 'Quick Race', desc: 'One race on any track against seven racers.', icon: 'flag', col: ['#ff8a4c', '#ff4d2e'] },
  { id: 'gp', name: 'Grand Prix', desc: 'Four races in a row. Score points and win a trophy.', icon: 'trophy', col: ['#ffd23f', '#ff9f1c'] },
  { id: 'tt', name: 'Time Trial', desc: 'Race the clock and your own ghost.', icon: 'clock', col: ['#5fd0ff', '#2f7bff'] },
  { id: 'free', name: 'Free Drive', desc: 'Explore any track at your own pace.', icon: 'wheel', col: ['#6ee7a0', '#16a34a'] },
  { id: 'battle', name: 'Battle Mode', desc: 'Pop balloons in an arena.', icon: 'balloon', col: ['#ff8fc8', '#c2387a'], soon: true },
  { id: 'multi', name: 'Multiplayer', desc: 'Race your classmates.', icon: 'people', col: ['#b8a4ff', '#6a4dff'], soon: true },
  { id: 'english', name: 'English Challenge', desc: 'Race while you practise English.', icon: 'abc', col: ['#9be15d', '#2f9e44'], soon: true }
];

/* ---------- cups (data driven: add a cup here, using any track ids) ---------- */
const CUP_POINTS = [15, 12, 10, 8, 6, 4, 2, 1];
const CUPS = [
  { id: 'sunshine', name: 'Sunshine Cup', emblem: 'sun', col: ['#ffd23f', '#ff7a2e'], tracks: ['circuit', 'sakura', 'tropical', 'candy'], blurb: 'Sunny roads, cherry blossoms, a beach and a sweet finale.' },
  { id: 'adventure', name: 'Adventure Cup', emblem: 'mountain', col: ['#4fc3ff', '#6a4dff'], tracks: ['snowy', 'jungle', 'neon', 'candy'], blurb: 'Snow, jungle vines, city lights and a sweet finale.' }
].filter(c => { const ok = c.tracks.length > 0 && c.tracks.every(id => TRACKS.some(d => d.id === id)); if (!ok) console.warn('Pino Kart: cup ' + c.id + ' names a missing track'); return ok; });
const CUP_BY = Object.fromEntries(CUPS.map(c => [c.id, c]));
const trackDef = id => TRACKS.find(d => d.id === id);
const racerName = id => id === 0 ? 'You' : AI_CHARS[id - 1].name;
const racerCol = id => id === 0 ? '#' + paint.color.getHexString(THREE.SRGBColorSpace) : AI_CHARS[id - 1].kart;

/* ---------- small canvas art: cup emblems and trophy icons ---------- */
function drawEmblem(cv, cup) {
  const g = cv.getContext('2d'), w = cv.width, c = w / 2, r = w * .46;
  g.clearRect(0, 0, w, w);
  const gr = g.createLinearGradient(0, 0, 0, w); gr.addColorStop(0, cup.col[0]); gr.addColorStop(1, cup.col[1]);
  g.beginPath(); g.arc(c, c, r, 0, TAU); g.fillStyle = gr; g.fill(); g.lineWidth = w * .05; g.strokeStyle = '#ffffff'; g.stroke();
  g.lineWidth = w * .025; g.strokeStyle = INK; g.beginPath(); g.arc(c, c, r + w * .02, 0, TAU); g.stroke();
  if (cup.emblem === 'sun') {
    g.fillStyle = '#fff6c9';
    for (let k = 0; k < 12; k++) { const a = k * TAU / 12; g.beginPath(); g.moveTo(c + Math.cos(a - .14) * r * .42, c + Math.sin(a - .14) * r * .42); g.lineTo(c + Math.cos(a) * r * .8, c + Math.sin(a) * r * .8); g.lineTo(c + Math.cos(a + .14) * r * .42, c + Math.sin(a + .14) * r * .42); g.fill(); }
    g.beginPath(); g.arc(c, c, r * .36, 0, TAU); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = w * .03; g.strokeStyle = INK; g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(c - r * .12, c - r * .04, r * .045, 0, TAU); g.arc(c + r * .12, c - r * .04, r * .045, 0, TAU); g.fill();
    g.beginPath(); g.arc(c, c + r * .04, r * .14, .2, Math.PI - .2); g.lineWidth = w * .022; g.stroke();
  } else {
    g.save(); g.beginPath(); g.arc(c, c, r * .9, 0, TAU); g.clip();
    g.fillStyle = '#2b2f8f'; g.beginPath(); g.moveTo(c - r, c + r * .55); g.lineTo(c - r * .35, c - r * .25); g.lineTo(c + r * .05, c + r * .2); g.lineTo(c + r * .4, c - r * .45); g.lineTo(c + r, c + r * .55); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(c + r * .4, c - r * .45); g.lineTo(c + r * .58, c - r * .18); g.lineTo(c + r * .46, c - r * .12); g.lineTo(c + r * .38, c - r * .22); g.lineTo(c + r * .26, c - r * .17); g.fill();
    g.beginPath(); g.moveTo(c - r * .35, c - r * .25); g.lineTo(c - r * .2, c - r * .03); g.lineTo(c - r * .33, c - r * .08); g.lineTo(c - r * .48, c - r * .05); g.fill();
    g.fillStyle = '#22b35e'; g.fillRect(c - r, c + r * .5, r * 2, r);
    g.fillStyle = '#ffe680'; g.beginPath(); g.arc(c - r * .45, c - r * .55, r * .14, 0, TAU); g.fill();
    g.restore();
  }
}
function drawTrophyIcon(cv, medal, empty) {
  const g = cv.getContext('2d'), w = cv.width, h = cv.height, m = MEDALS[medal] || MEDALS.gold;
  g.clearRect(0, 0, w, h);
  const col = empty ? '#d9deea' : m.col, deep = empty ? '#b7bfd1' : m.deep;
  const cx = w / 2, top = h * .12, cw = w * .5;
  g.lineWidth = Math.max(2, w * .06); g.strokeStyle = deep; g.beginPath(); g.arc(cx - cw * .55, top + h * .2, w * .15, Math.PI * .5, Math.PI * 1.5); g.stroke(); g.beginPath(); g.arc(cx + cw * .55, top + h * .2, w * .15, -Math.PI * .5, Math.PI * .5); g.stroke();
  const gr = g.createLinearGradient(cx - cw / 2, 0, cx + cw / 2, 0); gr.addColorStop(0, deep); gr.addColorStop(.45, col); gr.addColorStop(1, deep);
  g.fillStyle = gr; g.beginPath(); g.moveTo(cx - cw / 2, top); g.lineTo(cx + cw / 2, top); g.quadraticCurveTo(cx + cw / 2, top + h * .48, cx, top + h * .5); g.quadraticCurveTo(cx - cw / 2, top + h * .48, cx - cw / 2, top); g.fill();
  g.fillStyle = deep; g.fillRect(cx - w * .05, top + h * .48, w * .1, h * .14);
  g.fillStyle = empty ? '#c5ccdc' : INK; rp(g, cx - w * .24, top + h * .6, w * .48, h * .18, 3); g.fill();
  if (!empty) { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(cx - cw * .3, top + h * .05, w * .05, h * .25); }
}

/* ---------- the mode menu ---------- */
let clearArmed = 0;
function trophyCount() { const t = PracticeStore.read('trophies.v1', {}), n = { gold: 0, silver: 0, bronze: 0 }; for (const c in t) for (const d in t[c]) if (n[t[c][d]] !== undefined) n[t[c][d]]++; return n; }
function renderWallet() {
  const w = wallet(), t = trophyCount(), tro = t.gold + t.silver + t.bronze;
  $('wallet').innerHTML = '<span><b>' + w.coins + '</b> practice coin' + (w.coins === 1 ? '' : 's') + '</span><span><b>' + tro + '</b> troph' + (tro === 1 ? 'y' : 'ies') + (tro ? ' (' + ['gold', 'silver', 'bronze'].filter(k => t[k]).map(k => t[k] + ' ' + k).join(', ') + ')' : '') + '</span>';
}
function renderModes() {
  const grid = $('mGrid'); grid.innerHTML = '';
  MODES.forEach((m, k) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'mcard' + (m.soon ? ' soon' : ''); b.dataset.id = m.id;
    b.style.setProperty('--c0', m.col[0]); b.style.setProperty('--c1', m.col[1]); b.style.setProperty('--i', k);
    b.innerHTML = '<span class="mi"><svg viewBox="0 0 48 48" aria-hidden="true">' + MODE_ICONS[m.icon] + '</svg></span><b>' + m.name + '</b><small>' + m.desc + '</small>' + (m.soon ? '<span class="chip">Coming soon</span>' : '');
    if (m.soon) { b.disabled = true; b.setAttribute('aria-disabled', 'true'); b.setAttribute('aria-label', m.name + ', coming soon'); }
    else b.onclick = () => pickMode(m.id);
    grid.appendChild(b);
  });
  renderWallet(); clearArmed = 0; $('mmClear').textContent = 'Clear practice data';
}
function parkPlayer() { // the menus show your kart on the grid; the seven racers load only when a race needs them
  if (aiRacers.length && RM.kind !== 'tt') { setupGrid(); return; }
  for (const o of live) release(o); live.length = 0; clearFx();
  if (player.rolling) clearTimeout(rollTimer);
  racers.length = 1; resetRacer(player, -(6 + 7 * 4.4), 3); resetFx(); refreshSlot();
  Object.assign(race, { time: 0, cd: 3, lastN: 0, introT: 0, finishT: 0, pressAt: null, lapTxt: '', firstDone: false, musicT: 0 });
}
function enterMenuState(st) {
  endPodium(); stopConfetti(); SFX.engineOff();
  if (trackUI.open) { trackUI.open = false; $('trackMenu').hidden = true; }
  race.state = st; raceUI(st); camera.fov = 50; camera.updateProjectionMatrix();
}
function showModes() {
  clearGhost(); RM.kind = 'quick'; RM.tt = null;
  parkPlayer(); enterMenuState('modes'); renderModes();
  setTimeout(() => { if (race.state === 'modes' && !trackUI.open) { const b = document.querySelector('.mcard'); if (b) b.focus({ preventScroll: true }); } }, 50);
}
function pickMode(id) {
  if (id === 'quick') { RM.kind = 'quick'; openTracksFrom('race', 'modes'); }
  else if (id === 'gp') showCups();
  else if (id === 'tt') { clearGhost(); RM.kind = 'tt'; parkPlayer(); openTracksFrom('tt', 'modes'); }
  else if (id === 'free') { setMode('drive'); openTracks('drive'); }
}
function openTracksFrom(purpose, from) {
  trackUI.from = from; openTracks(purpose);
  for (const id of ['modeMenu', 'ttMenu', 'ttRes', 'results', 'cupMenu']) $(id).hidden = true;
}
function afterTracks(ok) { // where the track picker returns to in race mode
  const from = trackUI.from || 'menu'; trackUI.from = null;
  if (trackUI.purpose === 'tt') { if (ok || from === 'ttmenu' || from === 'ttres') showTTMenu(); else showModes(); return; }
  if (ok && race.state !== 'menu') { showMenu(); return; }
  if (from === 'menu' || race.state === 'menu') { race.state = 'menu'; raceUI('menu'); renderTrackSummary(); setTimeout(() => $('startRace').focus({ preventScroll: true }), 50); return; }
  showModes();
}

/* ---------- Grand Prix: cups, standings and points ---------- */
const newStanding = id => ({ id, pts: 0, wins: 0, places: [0, 0, 0, 0, 0, 0, 0, 0], time: 0, hist: [] });
function cmpStanding(a, b) { // points, then race wins, then better finishing positions, then total race time
  if (b.pts !== a.pts) return b.pts - a.pts;
  if (b.wins !== a.wins) return b.wins - a.wins;
  for (let k = 1; k < 8; k++) if (b.places[k] !== a.places[k]) return b.places[k] - a.places[k];
  if (Math.abs(a.time - b.time) > 1e-6) return a.time - b.time;
  return a.id - b.id;
}
const gpRanking = (g = RM.gp) => Object.values(g.stand).sort(cmpStanding).map(s => s.id);
function validGP(s) {
  if (!s || s.v !== 1 || !CUP_BY[s.cup] || !DIFF[s.diff]) return false;
  if (!(s.round > 0 && s.round < CUP_BY[s.cup].tracks.length)) return false;
  for (let id = 0; id < 8; id++) { const x = s.stand && s.stand[id]; if (!x || !Array.isArray(x.places) || x.places.length !== 8 || typeof x.pts !== 'number') return false; }
  return true;
}
const savedGP = () => { const s = PracticeStore.read('gp.v1', null); return validGP(s) ? s : null; };
function saveGP() { const g = RM.gp; PracticeStore.write('gp.v1', { v: 1, cup: g.cup, diff: g.diff, round: g.round, stand: g.stand, date: new Date().toISOString() }); }
function awardTrophy(cup, diff, medal) {
  const t = PracticeStore.read('trophies.v1', {}); t[cup] = t[cup] || {};
  const old = t[cup][diff]; if (old && MEDALS[old] && MEDALS[old].n >= MEDALS[medal].n) return false;
  t[cup][diff] = medal; PracticeStore.write('trophies.v1', t); return true;
}
function gridPlan() { // race 1: a random grid with you at the back; later races: reverse championship order
  if (RM.kind !== 'gp' || !RM.gp || RM.gp.round === 0) return null;
  const rank = gpRanking(), slot = {}; rank.forEach((id, k) => slot[id] = 7 - k);
  return { ai: aiRacers.map(r => slot[r.id]), ps: slot[0] };
}
function showCups() {
  clearGhost(); RM.kind = 'gp'; RM.gp = null;
  parkPlayer(); enterMenuState('cups'); renderCups();
}
function renderCups() {
  const tro = PracticeStore.read('trophies.v1', {}), grid = $('cGrid'), sv = savedGP();
  if (!RM.cupSel || !CUP_BY[RM.cupSel]) RM.cupSel = CUPS[0].id;
  grid.innerHTML = '';
  CUPS.forEach((cup, k) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ccard'; b.dataset.id = cup.id; b.setAttribute('role', 'radio'); b.style.setProperty('--c0', cup.col[0]); b.style.setProperty('--c1', cup.col[1]); b.style.setProperty('--i', k);
    const names = cup.tracks.map(id => trackDef(id).name);
    b.innerHTML = '<span class="ch"><canvas class="emb" width="112" height="112" aria-hidden="true"></canvas><span><b>' + cup.name + '</b><small>' + cup.blurb + '</small></span></span>' +
      '<span class="cthumbs">' + cup.tracks.map((id, i) => '<span><canvas width="160" height="100" aria-hidden="true"></canvas><small>' + (i + 1) + '. ' + names[i] + '</small></span>').join('') + '</span>' +
      '<span class="shelf">' + ['easy', 'normal', 'hard'].map(d => '<span title="' + DIFF[d].label + '"><canvas width="40" height="44" aria-hidden="true" data-d="' + d + '"></canvas><small>' + DIFF[d].label + '</small></span>').join('') + '</span>';
    b.setAttribute('aria-label', cup.name + ': ' + names.join(', '));
    drawEmblem(b.querySelector('canvas.emb'), cup);
    b.querySelectorAll('.cthumbs canvas').forEach((cv, i) => drawTrackThumb(cv, trackDef(cup.tracks[i])));
    b.querySelectorAll('.shelf canvas').forEach(cv => { const m = (tro[cup.id] || {})[cv.dataset.d]; drawTrophyIcon(cv, m || 'gold', !m); });
    b.onclick = () => selectCup(cup.id);
    grid.appendChild(b);
  });
  $('gpResume').hidden = !sv;
  if (sv) { const c = CUP_BY[sv.cup]; $('gpResTxt').textContent = c.name + ' (' + DIFF[sv.diff].label + '): ' + sv.round + ' of ' + c.tracks.length + ' races done. Next: ' + trackDef(c.tracks[sv.round]).name + '.'; }
  selectCup(RM.cupSel);
}
function selectCup(id) {
  RM.cupSel = id;
  for (const c of document.querySelectorAll('.ccard')) { const on = c.dataset.id === id; c.classList.toggle('on', on); c.setAttribute('aria-checked', on); }
  $('cupGo').textContent = 'Start ' + CUP_BY[id].name;
}
function startCup(id = RM.cupSel || CUPS[0].id, diff = race.diff) {
  if (!CUP_BY[id] || !DIFF[diff]) return false;
  setDiff(diff); RM.kind = 'gp'; RM.cupSel = id;
  const stand = {}; for (let k = 0; k < 8; k++) stand[k] = newStanding(k);
  RM.gp = { cup: id, diff, round: 0, stand, last: null, prev: null, view: 'race' };
  PracticeStore.drop('gp.v1');
  gpLoadRound(); return true;
}
function resumeCup() {
  const s = savedGP(); if (!s) { renderCups(); return false; }
  RM.kind = 'gp'; RM.cupSel = s.cup; setDiff(s.diff);
  RM.gp = { cup: s.cup, diff: s.diff, round: s.round, stand: s.stand, last: null, prev: null, view: 'table' };
  gpLoadRound(); return true;
}
function gpLoadRound() {
  if (RM.loading) return; RM.loading = true;
  const g = RM.gp, id = CUP_BY[g.cup].tracks[g.round], def = trackDef(id);
  for (const p of ['cupMenu', 'gpPanel']) $(p).hidden = true;
  showLoading('Building ' + def.name + '…', () => { try { if (!TR || TR.id !== id) loadTrack(id); gpBegin(); } finally { RM.loading = false; } });
}
function gpBegin() {
  const g = RM.gp, cup = CUP_BY[g.cup];
  clearGhost(); setupGrid(); stopConfetti(); closePanel();
  race.state = 'flyover'; RM.fly = 0; raceUI('flyover');
  $('count').classList.remove('go'); camera.fov = 50; camera.updateProjectionMatrix();
  drawEmblem($('giEmb'), cup);
  $('giCup').textContent = cup.name + ' · ' + DIFF[g.diff].label;
  $('giTrack').textContent = TR.name;
  $('giRound').textContent = 'Race ' + (g.round + 1) + ' of ' + cup.tracks.length;
  $('giProg').innerHTML = progChips(g);
  $('gpTag').textContent = cup.name + ' · Race ' + (g.round + 1) + '/' + cup.tracks.length;
  SFX.play('whoosh'); logEvent({ type: 'gpRace', cup: g.cup, round: g.round + 1, track: TR.id });
  canvas.focus({ preventScroll: true });
}
function progChips(g) {
  const cup = CUP_BY[g.cup], mine = g.stand[0].hist;
  return cup.tracks.map((id, k) => {
    const st = k < g.round ? 'done' : k === g.round ? 'now' : '';
    return '<span class="pc ' + st + '"><b>' + (k + 1) + '</b>' + trackDef(id).name + (k < mine.length ? ' <em>' + ord(mine[k]) + '</em>' : '') + '</span>';
  }).join('');
}
function flyCam(dt) {
  RM.fly += dt;
  const T = 4.6, f = Math.min(1, RM.fly / T), e = f * f * (3 - 2 * f);
  const u0 = -Math.min(LEN * .35, 380), u = u0 + (-58 - u0) * e, h = 16 - 9 * e, side = Math.sin(f * Math.PI) * 7;
  trackAt(u, iv2, side); camera.position.set(iv2.x, iv2.y + h, iv2.z);
  trackAt(u + 34, iv3, 0); iv3.y += 1.5; gridMid(iv4).setY(1);
  lookAt.lerpVectors(iv3, iv4, Math.max(0, (f - .45) / .55)); camera.lookAt(lookAt);
  if (RM.fly >= T) startCountdown();
}
function startCountdown() { race.state = 'countdown'; race.cd = 3; race.lastN = 0; raceUI('countdown'); canvas.focus({ preventScroll: true }); }
function skipFly() { if (race.state === 'flyover') startCountdown(); }
function gpRaceDone(rows, mine) {
  const g = RM.gp, cup = CUP_BY[g.cup], pts = cup.points || CUP_POINTS;
  g.prev = gpRanking();
  g.last = rows.map((x, k) => {
    const s = g.stand[x.r.id], p = pts[k] || 0;
    s.pts += p; s.places[k]++; if (k === 0) s.wins++; s.time = r3(s.time + x.time); s.hist.push(k + 1);
    return { id: x.r.id, place: k + 1, pts: p, time: x.time, est: x.est };
  });
  g.round++;
  const coins = player.coins; bankCoins(coins);
  if (g.round >= cup.tracks.length) {
    const rank = gpRanking(); g.final = rank.indexOf(0) + 1; g.medal = ['gold', 'silver', 'bronze'][g.final - 1] || null;
    g.trophyNew = g.medal ? awardTrophy(g.cup, g.diff, g.medal) : false;
    PracticeStore.drop('gp.v1');
  } else saveGP();
  const me = g.last.find(x => x.id === 0);
  Host.call('reportRaceResult', Object.freeze({ practice: true, mode: 'grandPrix', cup: g.cup, round: g.round, track: TR.id, place: mine, points: me.pts, time: +player.finish.toFixed(2), difficulty: g.diff, laps: RACE_LAPS, coins }));
  race.state = 'gpres'; g.view = 'race'; raceUI('gpres'); renderGP();
  setTimeout(() => { if (race.state === 'gpres') $('gpNext').focus({ preventScroll: true }); }, 50);
}
function renderGP() {
  const g = RM.gp, cup = CUP_BY[g.cup], done = g.round >= cup.tracks.length, me = g.last.find(x => x.id === 0);
  drawEmblem($('gpEmb'), cup);
  $('gpTitle').textContent = done ? cup.name + ': final standings' : 'Race ' + g.round + ' of ' + cup.tracks.length + ': ' + TR.name;
  $('gpSub').textContent = 'You finished ' + ord(me.place) + ' and scored ' + me.pts + ' point' + (me.pts === 1 ? '' : 's') + '. ' + (done ? (g.medal ? 'You won the ' + MEDALS[g.medal].label.toLowerCase() + ' trophy!' : 'You finished ' + ord(g.final) + ' overall.') : 'Total: ' + g.stand[0].pts + ' points, ' + ord(gpRanking().indexOf(0) + 1) + ' overall.');
  $('gpProg').innerHTML = progChips(g);
  for (const b of document.querySelectorAll('#gpTabs button')) { const on = b.dataset.v === g.view; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  const dot = id => '<i style="background:' + racerCol(id) + '"></i>';
  if (g.view === 'race') {
    $('gpList').innerHTML = g.last.map(x => '<li class="' + (x.id === 0 ? 'me' : '') + '"><b>' + ord(x.place) + '</b>' + dot(x.id) + '<span>' + racerName(x.id) + '</span><span>' + (x.est ? '<em title="Still racing: estimated time">≈</em>' : '') + fmt(x.time) + '</span><small class="pts">+' + x.pts + '</small></li>').join('');
  } else {
    const rank = gpRanking(), prev = g.prev || rank;
    $('gpList').innerHTML = rank.map((id, k) => {
      const s = g.stand[id], was = prev.indexOf(id), mv = was > k ? '<em class="up" title="Moved up">▲' + (was - k) + '</em>' : was < k ? '<em class="down" title="Moved down">▼' + (k - was) + '</em>' : '';
      return '<li class="' + (id === 0 ? 'me' : '') + '"><b>' + ord(k + 1) + '</b>' + dot(id) + '<span>' + racerName(id) + ' ' + mv + '</span><span>' + s.pts + ' pts</span><small>' + s.wins + ' win' + (s.wins === 1 ? '' : 's') + '</small></li>';
    }).join('');
  }
  $('gpNext').textContent = done ? 'Podium ceremony' : 'Next Race: ' + trackDef(cup.tracks[g.round]).name;
  $('gpLeave').textContent = done ? 'Skip ceremony' : 'Leave cup';
  $('gpNote').textContent = done ? 'Practice championship: trophies and coins stay on this device only.' : 'Your progress is saved on this device. You can leave and continue this cup later.';
}
function gpNext() {
  const g = RM.gp; if (!g || race.state !== 'gpres') return;
  if (g.round >= CUP_BY[g.cup].tracks.length) startPodium(); else gpLoadRound();
}

/* ---------- the podium ceremony (built when needed, disposed straight after) ---------- */
let PODIUM = null;
function worldVis(onTrack) {
  const tt = RM.kind === 'tt' && mode === 'race';
  trackRoot.visible = onTrack;
  for (const m of [boxShell, boxCore, boxRing]) m.visible = onTrack && !tt;
  coinMesh.visible = onTrack && !tt;
}
function makeTrophy(medal) {
  const m = MEDALS[medal], g = new THREE.Group();
  const metal = std(m.col, { roughness: .22, metalness: .85, emissive: m.col, emissiveIntensity: .12 }), dark = std('#3a2f7a', { roughness: .5 });
  const prof = [[0, 0], [.42, 0], [.42, .12], [.2, .2], [.12, .45], [.1, .7], [.18, .8], [.5, 1.05], [.6, 1.6], [.56, 1.62], [.46, 1.1], [0, .98]].map(([x, y]) => new THREE.Vector2(x, y));
  const cup = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), metal); cup.position.y = .42; cup.castShadow = true; g.add(cup);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.26, .06, 10, 24, Math.PI * 1.2), metal); h.position.set(s * .6, 1.75, 0); h.rotation.z = s > 0 ? -Math.PI * .6 : Math.PI * 1.6; g.add(h); }
  const base = new THREE.Mesh(new RoundedBoxGeometry(1, .42, 1, 2, .08), dark); base.position.y = .21; base.castShadow = true; g.add(base);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(.6, .2), std(m.col, { roughness: .3, metalness: .7 })); plate.position.set(0, .22, .505); g.add(plate);
  if (medal === 'gold') { const st = new THREE.Mesh(starGeo(.5, .12), std('#fff3a8', { emissive: '#ffd23f', emissiveIntensity: .6, roughness: .3 })); st.position.y = 2.45; g.add(st); g.userData.star = st; }
  return g;
}
function buildPodium(cup, rank) {
  const root = new THREE.Group(); root.name = 'podium'; scene.add(root);
  const P0 = { root, cup, rank, t: 0, steps: [], karts: [], trophies: [], shown: [false, false, false], fw: 0, panel: false, focusX: 0, extras: [] };
  const lam2 = c => new THREE.MeshLambertMaterial({ color: c });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(170, 48).rotateX(-Math.PI / 2), lam2('#79c552')); ground.receiveShadow = true; root.add(ground);
  const burst = canvasTex(512, 512, (g, w) => {
    const c = w / 2; for (let k = 0; k < 24; k++) { g.fillStyle = k % 2 ? cup.col[0] : '#fff7dd'; g.beginPath(); g.moveTo(c, c); g.arc(c, c, c, k * TAU / 24, (k + 1) * TAU / 24); g.fill(); }
    g.beginPath(); g.arc(c, c, c * .97, 0, TAU); g.lineWidth = 14; g.strokeStyle = cup.col[1]; g.stroke();
  });
  const stage = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 10, .7, 48), [lam2(cup.col[1]), new THREE.MeshLambertMaterial({ map: burst }), lam2(cup.col[1])]);
  stage.position.y = .35; stage.receiveShadow = true; root.add(stage);
  const STEP = [{ x: 0, h: 2.2, m: 'gold' }, { x: -3.6, h: 1.5, m: 'silver' }, { x: 3.6, h: 1.0, m: 'bronze' }];
  STEP.forEach((s, k) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(3.4, s.h, 3.4, 3, .25), std(MEDALS[s.m].col, { roughness: .45, metalness: .15 }));
    mesh.position.set(s.x, .7 + s.h / 2, 0); mesh.castShadow = mesh.receiveShadow = true; root.add(mesh);
    const num = canvasTex(128, 128, (g, w) => { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(64, 64, 58, 0, TAU); g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke(); g.fillStyle = INK; g.font = '800 84px "Baloo 2", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(k + 1), 64, 70); });
    const plq = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: num, transparent: true })); plq.position.set(s.x, .7 + s.h / 2, 1.72); root.add(plq);
    P0.steps.push({ x: s.x, top: .7 + s.h, medal: s.m });
  });
  // arch with the cup banner
  const pillarM = std('#ffffff', { roughness: .4 });
  for (const x of [-9, 9]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.45, .55, 9, 20), pillarM); p.position.set(x, 4.5, -5); p.castShadow = true; root.add(p); const ball = new THREE.Mesh(new THREE.SphereGeometry(.85, 20, 14), std(cup.col[0], { roughness: .3 })); ball.position.set(x, 9.4, -5); root.add(ball); }
  const banTex = canvasTex(1024, 220, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, cup.col[1]); gr.addColorStop(.5, cup.col[0]); gr.addColorStop(1, cup.col[1]);
    g.fillStyle = gr; rp(g, 6, 6, w - 12, h - 12, 60); g.fill(); g.lineWidth = 12; g.strokeStyle = '#ffffff'; g.stroke();
    g.fillStyle = '#ffffff'; g.font = '800 104px "Baloo 2", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 16; g.strokeStyle = INK; g.strokeText(cup.name, w / 2, h / 2 + 6); g.fillText(cup.name, w / 2, h / 2 + 6);
  });
  const banner = new THREE.Mesh(new RoundedBoxGeometry(16, 3.4, .5, 2, .2), [std('#ffffff'), std('#ffffff'), std('#ffffff'), std('#ffffff'), new THREE.MeshStandardMaterial({ map: banTex, roughness: .6 }), std('#ffffff')]);
  banner.position.set(0, 8.3, -5); banner.castShadow = true; root.add(banner);
  // bunting
  const flagGeo = new THREE.BufferGeometry().setFromPoints([new V3(-.35, 0, 0), new V3(.35, 0, 0), new V3(0, -.8, 0)]); flagGeo.computeVertexNormals();
  const nF = 22, bunt = new THREE.InstancedMesh(flagGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), nF * 2), M = new THREE.Matrix4(), cols = ['#ff5a36', '#ffd23f', '#22b35e', '#2fb8ff', '#ff4fa3', '#8a4dff'];
  for (let side = 0; side < 2; side++) for (let k = 0; k < nF; k++) {
    const f = (k + .5) / nF, x = side ? 9 + f * 14 : -9 - f * 14, y = 9.6 - Math.sin(f * Math.PI) * 2.2 - f * 4.5, z = -5 + f * 9;
    M.makeTranslation(x, y, z); bunt.setMatrixAt(side * nF + k, M); bunt.setColorAt(side * nF + k, IC.set(cols[k % cols.length]));
  }
  root.add(bunt);
  // spotlights
  const coneGeo = new THREE.ConeGeometry(2.4, 13, 28, 1, true).translate(0, -6.5, 0);
  const cones = STEP.map((s, k) => { const c = new THREE.Mesh(coneGeo, fxMat({ color: k ? '#fff3c4' : '#fff8dd', opacity: 0, side: THREE.DoubleSide })); c.position.set(s.x, 14, 1); root.add(c); return c; });
  P0.cones = cones;
  // balloons and hedges
  const nB = isFast() ? 18 : 30, balloons = new THREE.InstancedMesh(new THREE.SphereGeometry(.6, 16, 12).scale(1, 1.2, 1), std('#ffffff', { roughness: .35 }), nB);
  P0.balloons = []; for (let k = 0; k < nB; k++) { P0.balloons.push({ x: rr(-16, 16), z: rr(-14, -3), y: rr(-6, 10), v: rr(1.2, 2.4), ph: rr(0, 6) }); balloons.setColorAt(k, IC.set(cols[k % cols.length])); }
  balloons.frustumCulled = false; root.add(balloons); P0.bMesh = balloons;
  const nH = 34, hedge = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.6, 1), lam2('#3f9f3a'), nH);
  for (let k = 0; k < nH; k++) { const a = k / nH * TAU, r = 23 + (k % 3); M.compose(iv1.set(Math.cos(a) * r, .8, Math.sin(a) * r - 4), Q.identity(), iv2.setScalar(rr(.8, 1.3))); hedge.setMatrixAt(k, M); }
  root.add(hedge);
  // karts: the top three on the steps, everyone else hidden (you watch from the side if you are not on the podium)
  for (const r of aiRacers) r.obj.visible = false;
  rank.slice(0, 3).forEach((id, k) => {
    const r = id === 0 ? player : aiRacers.find(a => a.id === id), s = P0.steps[k];
    r.obj.visible = true; r.obj.position.set(s.x, s.top, 0); r.obj.rotation.set(0, 0, 0); r.obj.scale.setScalar(.001);
    if (r.label) r.label.visible = true;
    const tr = makeTrophy(s.medal); tr.position.set(s.x, s.top + 2.5, .4); tr.scale.setScalar(.001); root.add(tr); P0.trophies.push(tr);
    P0.karts.push({ r, k, x: s.x, y: s.top });
  });
  if (!rank.slice(0, 3).includes(0)) { player.obj.visible = true; player.obj.position.set(-8.5, 0, 6.5); player.obj.rotation.set(0, .5, 0); player.obj.scale.setScalar(1); }
  // a "You" tag over your kart
  P0.youTex = labelTex('You', racerCol(0)); P0.youMat = new THREE.SpriteMaterial({ map: P0.youTex, depthWrite: false }); P0.you = new THREE.Sprite(P0.youMat); P0.you.scale.set(2.6, .65, 1); P0.you.position.y = 3; player.obj.add(P0.you);
  K.speed = 0; K.steer = 0; K.drift = 0; K.boostAmt = 0;
  return P0;
}
const PODIUM_REVEAL = [4.0, 2.4, 1.0]; // 1st, 2nd, 3rd appear at these times
function startPodium() {
  const g = RM.gp; if (!g) return;
  endPodium();
  for (const o of live) release(o); live.length = 0; clearFx(); stopConfetti(); SFX.engineOff();
  const circuit = trackDef('circuit').env;
  applyEnv(Object.assign({}, circuit, { fog: [circuit.fog[0], 70, 320] }));
  race.state = 'podium'; PODIUM = buildPodium(CUP_BY[g.cup], gpRanking());
  raceUI('podium'); $('podiumPanel').hidden = true; renderPodiumPanel();
  camera.fov = 45; camera.updateProjectionMatrix();
  SFX.play('drumroll'); logEvent({ type: 'podium', cup: g.cup, place: g.final });
}
function revealPlace(k) {
  const P0 = PODIUM, kk = P0.karts[k]; if (!kk || P0.shown[k]) return; P0.shown[k] = true;
  iv1.set(kk.x, kk.y + 1, 0); burstSparks(iv1, 26, k === 0 ? '#ffd23f' : k === 1 ? '#dfe6f0' : '#e08a4f', 9); ringAt(iv1, '#ffffff', 3.4, .5); flashAt(iv1, '#fff3c4', 6);
  P0.focusX = kk.x * .6;
  if (k === 0) { SFX.play('fanfare'); startConfetti(1.4); P0.fw = .3; } else SFX.play(k === 1 ? 'lap' : 'land');
}
function podiumUpdate(dt) {
  const P0 = PODIUM; if (!P0) return;
  P0.t += dt; const t0 = P0.t;
  for (let k = 0; k < 3; k++) if (t0 >= PODIUM_REVEAL[k]) revealPlace(k);
  P0.karts.forEach(kk => {
    const since = t0 - PODIUM_REVEAL[kk.k];
    const s = since <= 0 ? .001 : Math.max(.001, Math.min(1, easeBack(Math.min(1, since / .55))));
    kk.r.obj.scale.setScalar(s); kk.r.obj.position.y = kk.y + (since > 0 && since < .55 ? Math.sin(since / .55 * Math.PI) * 1.2 : 0);
    kk.r.obj.rotation.y = since > 0 && since < .7 ? (1 - since / .7) * TAU : 0;
    const tr = P0.trophies[kk.k], ts = since <= .3 ? .001 : Math.min(1, easeBack(Math.min(1, (since - .3) / .6)));
    tr.scale.setScalar(Math.max(.001, ts) * (kk.k === 0 ? 1.15 : .95)); tr.rotation.y = t0 * 1.2 + kk.k; tr.position.y = kk.y + 2.5 + Math.sin(t0 * 2 + kk.k) * .12;
    if (tr.userData.star) tr.userData.star.rotation.z = t0 * 2;
    P0.cones[kk.k].material.opacity = since > 0 ? Math.min(.16, since * .3) : 0;
  });
  // balloons drift up
  P0.balloons.forEach((b, k) => { b.y += b.v * dt; if (b.y > 26) b.y = -4; M4.compose(iv1.set(b.x + Math.sin(t0 * .8 + b.ph) * .6, b.y, b.z), Q.identity(), iv2.setScalar(1)); P0.bMesh.setMatrixAt(k, M4); });
  P0.bMesh.instanceMatrix.needsUpdate = true;
  // fireworks after the winner appears
  if (P0.fw > 0 && (P0.fw -= dt) <= 0 && t0 < 14) {
    P0.fw = rr(.35, .8); const c = ['#ff5a36', '#ffd23f', '#22b35e', '#2fb8ff', '#ff4fa3', '#8a4dff'][Math.floor(rr(0, 6))];
    iv1.set(rr(-14, 14), rr(12, 20), rr(-12, -4)); burstSparks(iv1, 30, c, 11, 1.1); flashAt(iv1, c, 9, .45); SFX.play('boom', .25);
  }
  if (!P0.panel && t0 >= 6.2) { P0.panel = true; $('podiumPanel').hidden = false; setTimeout(() => { if (race.state === 'podium') $('ppAgain').focus({ preventScroll: true }); }, 50); }
  // camera: a slow, gentle sweep that settles on the podium
  const f = Math.min(1, t0 / 6), e = f * f * (3 - 2 * f), a = Math.sin(t0 * .25) * .32, rad = 27 - 10 * e, hgt = 10 - 4.5 * e;
  camGoal.set(Math.sin(a) * rad + P0.focusX * .4, hgt, Math.cos(a) * rad + 1);
  camera.position.lerp(camGoal, 1 - Math.exp(-dt * 2.5));
  lookAt.lerp(iv1.set(P0.focusX, 3 + 1.2 * (1 - e), 0), 1 - Math.exp(-dt * 3)); camera.lookAt(lookAt);
}
function skipPodium() { if (PODIUM && PODIUM.t < 6.2) { PODIUM.t = 6.2; for (let k = 0; k < 3; k++) revealPlace(k); } }
function renderPodiumPanel() {
  const g = RM.gp, cup = CUP_BY[g.cup], rank = gpRanking();
  $('ppTitle').textContent = g.final === 1 ? 'You won the ' + cup.name + '!' : g.medal ? ord(g.final) + ' place in the ' + cup.name + '!' : 'You finished ' + ord(g.final) + ' in the ' + cup.name;
  $('ppSub').textContent = DIFF[g.diff].label + ' cup · ' + g.stand[0].pts + ' points' + (g.medal ? (g.trophyNew ? ' · a new ' + MEDALS[g.medal].label.toLowerCase() + ' trophy for your shelf' : ' · ' + MEDALS[g.medal].label.toLowerCase() + ' trophy') : '');
  const box = $('pp3'); box.innerHTML = '';
  rank.slice(0, 3).forEach((id, k) => {
    const d = document.createElement('div'); d.className = 'ppi' + (id === 0 ? ' me' : '');
    d.innerHTML = '<canvas width="44" height="48" aria-hidden="true"></canvas><span><b>' + ord(k + 1) + ' ' + esc(racerName(id)) + '</b><small>' + g.stand[id].pts + ' pts · ' + g.stand[id].wins + ' win' + (g.stand[id].wins === 1 ? '' : 's') + '</small></span>';
    drawTrophyIcon(d.querySelector('canvas'), ['gold', 'silver', 'bronze'][k]); box.appendChild(d);
  });
}
function endPodium() {
  if (!PODIUM) return 0;
  const P0 = PODIUM; PODIUM = null;
  scene.remove(P0.root); const n = disposeTree(P0.root);
  player.obj.remove(P0.you); P0.youMat.dispose(); P0.youTex.dispose();
  for (const r of aiRacers) { r.obj.visible = true; r.obj.scale.setScalar(1); }
  player.obj.visible = true; player.obj.scale.setScalar(1); player.obj.rotation.set(0, K.heading, 0);
  if (TR) applyEnv(TR.env);
  worldVis(true); $('podiumPanel').hidden = true; stopConfetti();
  return n;
}

/* ---------- Time Trial: records, ghost recording and playback ---------- */
const TT_SIG = 'laps3-nitro3-v1'; // records only compare runs with the same rules
const ttKey = id => id + '|' + TT_SIG;
const ttRecords = () => { const a = PracticeStore.read('tt.v1', {}); return a && typeof a === 'object' ? a : {}; };
function ttRecord(id) { const r = ttRecords()[ttKey(id)]; return r && r.total > 0 ? r : null; }
const GHOST_HZ = 15;
function encodeGhost(fr) { // fr: flat [t, x, y, z, a, ...]; stored as 16-bit numbers at 15 samples a second (about 16 KB per track)
  const nF = fr.length / 5; if (nF < 2) return null;
  const T = fr[(nF - 1) * 5], n = Math.floor(T * GHOST_HZ) + 1, out = new Int16Array(n * 4), cl = v => Math.max(-32767, Math.min(32767, Math.round(v)));
  let j = 0;
  for (let i = 0; i < n; i++) {
    const tt = i / GHOST_HZ; while (j < nF - 2 && fr[(j + 1) * 5] < tt) j++;
    const t0 = fr[j * 5], t1 = fr[(j + 1) * 5], f = t1 > t0 ? Math.max(0, Math.min(1, (tt - t0) / (t1 - t0))) : 0, A = j * 5, B = (j + 1) * 5;
    out[i * 4] = cl((fr[A + 1] + (fr[B + 1] - fr[A + 1]) * f) * 16);
    out[i * 4 + 1] = cl((fr[A + 2] + (fr[B + 2] - fr[A + 2]) * f) * 200);
    out[i * 4 + 2] = cl((fr[A + 3] + (fr[B + 3] - fr[A + 3]) * f) * 16);
    out[i * 4 + 3] = cl(wrapA(fr[A + 4] + wrapA(fr[B + 4] - fr[A + 4]) * f) * 10000);
  }
  const by = new Uint8Array(out.buffer); let s = '';
  for (let k = 0; k < by.length; k += 8192) s += String.fromCharCode.apply(null, by.subarray(k, k + 8192));
  return { hz: GHOST_HZ, n, fmt: 'i16x4', d: btoa(s) };
}
function decodeGhost(gh) {
  if (!gh || gh.fmt !== 'i16x4' || !(gh.n > 1) || typeof gh.d !== 'string') return null;
  try {
    const bin = atob(gh.d); if (bin.length !== gh.n * 8) return null;
    const by = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) by[k] = bin.charCodeAt(k);
    const v = new Int16Array(by.buffer), f = new Float32Array(gh.n * 4);
    for (let i = 0; i < gh.n; i++) { f[i * 4] = v[i * 4] / 16; f[i * 4 + 1] = v[i * 4 + 1] / 200; f[i * 4 + 2] = v[i * 4 + 2] / 16; f[i * 4 + 3] = v[i * 4 + 3] / 10000; }
    return { f, n: gh.n, hz: gh.hz || GHOST_HZ, dur: (gh.n - 1) / (gh.hz || GHOST_HZ) };
  } catch (e) { return null; }
}
let GHOST = null;
function buildGhost(rec) {
  clearGhost();
  const data = rec && decodeGhost(rec.ghost); if (!data) return null;
  const T0 = kartTemplate(), obj = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#bff3ff', emissive: '#38c8ff', emissiveIntensity: .55, roughness: .4, transparent: true, opacity: .42, depthWrite: false });
  const add = (g, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.renderOrder = 2; obj.add(m); return m; };
  add(T0.paint.g); add(T0.rest.g); add(T0.metal.g);
  for (const x of [.96, -.96]) add(T0.wheelF.g, x, .4, 1.05); add(T0.wheelR.g, 0, .48, -.95);
  const tex = labelTex('Your best', '#38c8ff'), lm = new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true, opacity: .9 }), label = new THREE.Sprite(lm); label.scale.set(2.6, .65, 1); label.position.y = 3; obj.add(label);
  itemWorld.add(obj); // not in the racers list, so it can never bump, block or take items
  GHOST = { obj, mat, tex, lm, data, fade: 1 };
  poseGhost(0); GHOST.obj.visible = prefs().ghost;
  return GHOST;
}
function clearGhost() {
  if (!GHOST) return; const G = GHOST; GHOST = null;
  itemWorld.remove(G.obj); G.mat.dispose(); G.lm.dispose(); G.tex.dispose(); // the shape is the shared kart template, so it stays
}
function poseGhost(tt) {
  const G = GHOST, d = G.data, x = Math.max(0, tt * d.hz), i = Math.min(d.n - 2, Math.floor(x)), f = Math.min(1, x - i), F = d.f, A = i * 4, B = A + 4;
  G.obj.position.set(F[A] + (F[B] - F[A]) * f, F[A + 1] + (F[B + 1] - F[A + 1]) * f, F[A + 2] + (F[B + 2] - F[A + 2]) * f);
  G.obj.rotation.y = F[A + 3] + wrapA(F[B + 3] - F[A + 3]) * f;
  const over = tt - d.dur; G.fade = over > 0 ? Math.max(0, 1 - over) : 1;
  G.mat.opacity = .42 * G.fade; G.lm.opacity = .9 * G.fade;
}
function toggleGhost(v) {
  const on = v === undefined ? !prefs().ghost : !!v; setPref('ghost', on);
  if (GHOST) GHOST.obj.visible = on && GHOST.fade > 0;
  $('ghostBtn').textContent = 'Ghost: ' + (on ? 'On' : 'Off'); $('ghostBtn').setAttribute('aria-pressed', on);
  if ($('ttGhostChk')) $('ttGhostChk').checked = on;
  if (mode === 'race' && DRIVE_STATES.has(race.state)) toast(on ? 'Ghost on' + (GHOST ? '' : ': no ghost saved on this track yet') : 'Ghost off');
  return on;
}
function setupSolo() { // Time Trial: you alone, 3 laps, 3 Nitro Bottles, no item boxes, no racers
  clearAI(); racers.length = 1;
  for (const o of live) release(o); live.length = 0; clearFx();
  if (player.rolling) clearTimeout(rollTimer);
  resetRacer(player, -6, 0); resetFx();
  paintFx.innerHTML = ''; paintFx.style.opacity = 0; lastPaint = 0; lastPlace = 0;
  Object.assign(race, { time: 0, cd: 3, lastN: 0, introT: 0, finishT: 0, pressAt: null, lapTxt: '', firstDone: false, musicT: 0 });
  $('lapBox').classList.remove('final'); $('coins').textContent = 0;
  landItem(player, 'nitro', 3);
  rankRacers();
  const rec = ttRecord(TR.id);
  RM.tt = { track: TR.id, frames: [0, player.obj.position.x, player.obj.position.y, player.obj.position.z, player.obj.rotation.y], splits: [], rec, lapBest: 0, result: null, hud: '' };
  buildGhost(rec); worldVis(true); ttHud(true);
}
function ttSample() {
  const o = player.obj, F = RM.tt.frames, last = F[F.length - 5];
  if (race.time - last < 1 / 40) return;
  F.push(race.time, o.position.x, o.position.y, o.position.z, o.rotation.y);
}
function showDelta(d, why) {
  const el = $('ttDelta'); el.textContent = (d < 0 ? '−' : '+') + Math.abs(d).toFixed(2) + (why ? ' ' + why : '');
  el.classList.toggle('ahead', d < 0); el.classList.toggle('behind', d >= 0); el.hidden = false;
  el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); RM.dT = 2.5;
}
function cpHook(r) { // called each time a racer passes a checkpoint (8 per lap)
  if (RM.kind !== 'tt' || !r.isPlayer || !RM.tt || r.cp < 1) return;
  const run = RM.tt, k = r.cp - 1; run.splits[k] = r3(race.time);
  if (run.rec && Array.isArray(run.rec.splits) && run.rec.splits[k] > 0) showDelta(race.time - run.rec.splits[k], r.cp % CP === 0 ? 'lap ' + (r.cp / CP) : '');
  else if (r.cp % CP === 0) { const lt = race.time - r.lapT0; if (run.lapBest) showDelta(lt - run.lapBest, 'vs best lap'); run.lapBest = run.lapBest ? Math.min(run.lapBest, lt) : lt; }
}
function ttSave(run, total, laps) {
  const all = ttRecords(), key = ttKey(run.track), old = all[key] && all[key].total > 0 ? all[key] : null, best = Math.min(...laps);
  const newRec = !old || total < old.total - 1e-6, newLap = !old || !(old.bestLap <= best);
  let rec = old ? Object.assign({}, old) : null, ghostSaved = false;
  if (newRec) rec = { v: 1, track: run.track, sig: TT_SIG, total: r3(total), laps: laps.map(r3), splits: run.splits.map(r3), bestLap: r3(old ? Math.min(old.bestLap || best, best) : best), date: new Date().toISOString(), ghost: encodeGhost(run.frames), runs: 0 };
  else if (newLap) rec.bestLap = r3(best);
  rec.runs = ((old && old.runs) || 0) + 1;
  all[key] = rec;
  if (PracticeStore.write('tt.v1', all)) ghostSaved = newRec && !!rec.ghost;
  else if (rec.ghost) { rec.ghost = null; PracticeStore.write('tt.v1', all); } // storage is full: keep the time, skip the ghost
  return { newRec, newLap, old, rec, ghostSaved, total, laps, best };
}
function ttFinish() {
  const run = RM.tt;
  race.firstDone = true; race.state = 'finish'; race.finishT = 0; race.camA = K.heading + Math.PI * .75; raceUI('finish');
  player.ai = newBrain(player); player.ai.start = 0;
  run.frames.push(player.finish, player.obj.position.x, player.obj.position.y, player.obj.position.z, player.obj.rotation.y);
  const res = run.result = ttSave(run, player.finish, player.lapTimes.slice());
  if (res.newRec) { pop(res.old ? 'New record!' : 'Record set!', '#ffc531'); SFX.play('record'); startConfetti(res.old ? 1.2 : .7); race.musicT = 1.1; }
  else { pop('Finish! ' + fmt2(player.finish), '#2f7bff'); SFX.play('finish'); race.musicT = 0; }
  if (player.rolling) { clearTimeout(rollTimer); player.rolling = false; }
  logEvent({ type: 'ttFinish', track: run.track, time: r3(player.finish), record: res.newRec });
}
function ttResults() {
  const run = RM.tt, res = run && run.result; if (!res) { showTTMenu(); return; }
  race.state = 'ttres'; raceUI('ttres');
  $('ttrTitle').textContent = res.newRec ? (res.old ? 'New record!' : 'First record set!') : 'Time Trial complete';
  $('ttrSub').textContent = TR.name + ' · 3 laps · 3 Nitro Bottles';
  $('ttrTime').textContent = fmt2(res.total);
  $('ttrCmp').textContent = res.old ? (res.newRec ? fmt2(res.old.total - res.total) + ' faster than your old record (' + fmt2(res.old.total) + ')' : fmt2(res.total - res.old.total) + ' behind your record (' + fmt2(res.old.total) + ')') : 'Your ghost will race you next time.';
  $('ttrCmp').className = 'cmp ' + (res.newRec ? 'ahead' : 'behind');
  $('ttrLaps').innerHTML = res.laps.map((lt, k) => '<li class="' + (lt === res.best ? 'me' : '') + '"><b>Lap ' + (k + 1) + '</b><i style="background:' + (lt === res.best ? '#ffc531' : '#cfd6e6') + '"></i><span>' + (lt === res.best ? 'Best lap' : '') + '</span><span>' + fmt2(lt) + '</span><small>' + (res.rec.bestLap === r3(lt) && res.newLap ? 'Lap record' : '') + '</small></li>').join('');
  $('ttrNote').textContent = res.newRec ? (res.ghostSaved ? 'Ghost saved: next time you race this run.' : 'The ghost could not be saved because this browser is out of storage space.') : 'Your record run is still the ghost to beat.';
  Host.call('reportRaceResult', Object.freeze({ practice: true, mode: 'timeTrial', track: TR.id, time: +res.total.toFixed(3), bestLap: +res.best.toFixed(3), laps: RACE_LAPS, record: res.newRec }));
  setTimeout(() => { if (race.state === 'ttres') $('ttAgain').focus({ preventScroll: true }); }, 50);
}
function ttHud(force) {
  const run = RM.tt; if (!run) return;
  const lapNow = player.done ? 0 : race.state === 'racing' ? race.time - player.lapT0 : 0, laps = player.lapTimes, best = laps.length ? Math.min(...laps) : 0;
  const txt = fmt2(lapNow) + '|' + (best ? fmt2(best) : '') + '|' + (run.rec ? fmt2(run.rec.total) : '');
  if (!force && txt === run.hud) return; run.hud = txt;
  $('ttLap').textContent = player.done ? 'Done!' : 'Lap ' + fmt2(lapNow);
  $('ttBest').textContent = best ? 'Best lap ' + fmt2(best) : run.rec && run.rec.bestLap ? 'Lap record ' + fmt2(run.rec.bestLap) : 'Best lap: set one!';
  $('ttRecT').textContent = run.rec ? 'Record ' + fmt2(run.rec.total) : 'No record yet';
}
function showTTMenu() {
  RM.kind = 'tt'; setupSolo(); enterMenuState('ttmenu'); renderTTMenu();
  setTimeout(() => { if (race.state === 'ttmenu') $('ttStart').focus({ preventScroll: true }); }, 50);
}
function renderTTMenu() {
  const rec = RM.tt.rec;
  drawTrackThumb($('ttThumb'), TR); $('ttTName').textContent = TR.name; $('ttTInfo').textContent = TR.diff + ' · ' + Math.round(trackMeta(TR).len) + ' m · 3 laps';
  $('ttRec').innerHTML = rec ? '<span><small>Record</small><b>' + fmt2(rec.total) + '</b></span><span><small>Best lap</small><b>' + fmt2(rec.bestLap) + '</b></span><span><small>Ghost</small><b>' + (rec.ghost ? 'Ready' : 'Not saved') + '</b></span>' : '<span class="none">No record on ' + esc(TR.name) + ' yet. Finish a run to set one and save your ghost.</span>';
  $('ttGhostChk').checked = prefs().ghost; $('ttGhostRow').hidden = !(rec && rec.ghost);
}
function ttRestart() {
  if (RM.kind !== 'tt' || mode !== 'race') return;
  beginRace(); startCountdown(); toast('Restarted');
}
function modeLeave() { // leaving race mode: release everything the modes made
  endPodium(); clearGhost(); RM.kind = 'quick'; RM.gp = null; RM.tt = null; RM.loading = false;
  for (const id of ['modeMenu', 'cupMenu', 'gpPanel', 'gpIntro', 'podiumPanel', 'ttMenu', 'ttRes', 'ttBox', 'ghostBtn', 'restartBtn', 'ttDelta', 'gpTag']) $(id).hidden = true;
  $('coinBox').hidden = false; worldVis(true);
}

/* ---------- hooks used by the race code ---------- */
function modeUI(st) {
  const tt = RM.kind === 'tt', driving = DRIVE_STATES.has(st);
  $('modeMenu').hidden = st !== 'modes' || trackUI.open;
  $('cupMenu').hidden = st !== 'cups';
  $('ttMenu').hidden = st !== 'ttmenu' || trackUI.open;
  $('gpPanel').hidden = st !== 'gpres';
  $('ttRes').hidden = st !== 'ttres';
  $('gpIntro').hidden = st !== 'flyover';
  if (st !== 'podium') $('podiumPanel').hidden = true;
  if (MODE_STATES.has(st)) camOverride = true;
  $('ttBox').hidden = !(tt && driving); $('ghostBtn').hidden = !(tt && driving); $('restartBtn').hidden = !(tt && (st === 'countdown' || st === 'racing'));
  if (!driving) $('ttDelta').hidden = true;
  $('placeBox').hidden = tt || mode !== 'race'; $('coinBox').hidden = tt;
  $('gpTag').hidden = !(RM.kind === 'gp' && driving && st !== 'finish');
  if (tt && driving) { $('ghostBtn').textContent = 'Ghost: ' + (prefs().ghost ? 'On' : 'Off'); ttHud(true); }
  worldVis(st !== 'podium');
}
function modeUpdate(dt, st) { // returns true when the mode code handled this frame
  if (MENU_STATES.has(st)) { menuCam(dt); updateBurst(dt); engines(); updateConfetti(dt); if (GHOST) GHOST.obj.visible = prefs().ghost; return true; }
  if (st === 'flyover') { flyCam(dt); afterPlayerStep(dt); for (const r of aiRacers) poseAI(r, dt); updateBurst(dt); engines(); return true; }
  if (st === 'podium') { podiumUpdate(dt); updateConfetti(dt); updateBurst(dt); return true; }
  return false;
}
function modeFrame(dt) { // end of every race frame
  if (RM.dT > 0 && (RM.dT -= dt) <= 0) $('ttDelta').hidden = true;
  if (RM.kind !== 'tt' || !RM.tt) return;
  if (race.state === 'racing' && !player.done) ttSample();
  if (GHOST) { poseGhost(race.time); GHOST.obj.visible = prefs().ghost && GHOST.fade > 0; }
  if (DRIVE_STATES.has(race.state)) ttHud();
}
function drawMiniExtra(g) {
  if (!GHOST || !GHOST.obj.visible) return;
  const x = GHOST.obj.position.x * miniK + miniX, y = GHOST.obj.position.z * miniK + miniZ;
  g.globalAlpha = .75; g.beginPath(); g.arc(x, y, 10, 0, TAU); g.fillStyle = '#bff3ff'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#38c8ff'; g.stroke(); g.globalAlpha = 1;
}
const cardBest = (def, bl) => {
  if (trackUI.purpose !== 'tt') return bl ? 'Best lap ' + fmt(bl) : 'No best lap yet';
  const rec = ttRecord(def.id); return rec ? 'Record ' + fmt2(rec.total) : 'No time trial record yet';
};

/* ---------- wiring ---------- */
$('mmClear').onclick = () => {
  if (!clearArmed) { clearArmed = 1; $('mmClear').textContent = 'Press again to clear coins, trophies, cup progress and records'; return; }
  PracticeStore.clear(); renderModes(); toast('Practice data cleared on this device');
};
$('cupGo').onclick = () => startCup(RM.cupSel, race.diff);
$('cupBack').onclick = () => showModes();
$('gpCont').onclick = () => resumeCup();
$('gpDrop').onclick = () => { PracticeStore.drop('gp.v1'); renderCups(); toast('Saved cup cleared'); };
$('gcPts').textContent = 'Points for 1st to 8th: ' + CUP_POINTS.join(', ') + '. Ties are decided by race wins, then better finishes, then total race time.';
$('giSkip').onclick = () => skipFly();
for (const b of document.querySelectorAll('#gpTabs button')) b.onclick = () => { if (RM.gp) { RM.gp.view = b.dataset.v; renderGP(); } };
$('gpNext').onclick = () => gpNext();
$('gpLeave').onclick = () => showModes();
$('ppAgain').onclick = () => { const g = RM.gp; endPodium(); startCup(g.cup, g.diff); };
$('ppCups').onclick = () => showCups();
$('ppModes').onclick = () => showModes();
$('ttStart').onclick = () => beginRace();
$('ttTBtn').onclick = () => openTracksFrom('tt', 'ttmenu');
$('ttBack').onclick = () => showModes();
$('ttGhostChk').onchange = e => toggleGhost(e.target.checked);
$('ghostBtn').onclick = () => { toggleGhost(); canvas.focus({ preventScroll: true }); };
$('restartBtn').onclick = () => { ttRestart(); canvas.focus({ preventScroll: true }); };
$('ttAgain').onclick = () => beginRace();
$('ttTrack').onclick = () => openTracksFrom('tt', 'ttres');
$('ttModes').onclick = () => showModes();
$('rmBack').onclick = () => showModes();
$('resModes').onclick = () => showModes();
on(window, 'keydown', e => {
  if (mode !== 'race' || e.defaultPrevented) return;
  const st = race.state;
  if (e.code === 'Escape' && !trackUI.open && (st === 'cups' || st === 'ttmenu' || st === 'menu')) { showModes(); e.preventDefault(); }
  else if (e.code === 'KeyG' && RM.kind === 'tt' && !e.repeat && (DRIVE_STATES.has(st) || st === 'ttmenu')) { toggleGhost(); e.preventDefault(); }
  else if (e.code === 'Backspace' && RM.kind === 'tt' && !e.repeat && (st === 'countdown' || st === 'racing' || st === 'finish')) { ttRestart(); e.preventDefault(); }
  else if ((e.code === 'Enter' || e.code === 'Space') && st === 'flyover') { skipFly(); e.preventDefault(); }
  else if ((e.code === 'Enter' || e.code === 'Space') && st === 'podium' && PODIUM && PODIUM.t < 6.2) { skipPodium(); e.preventDefault(); }
});
