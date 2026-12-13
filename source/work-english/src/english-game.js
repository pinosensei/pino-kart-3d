
/* =========================================================
   ENGLISH CHALLENGE (Phase 11)
   A three-lap race where every item box you drive into asks an English question, and so does a
   checkpoint halfway round each lap (so every race has at least three).
   The race waits while you answer. Right: a turbo and a strong item. Wrong: you see the right answer
   (and hear it), then get an ordinary item, so nobody is punished for trying.
   Practice record: pinoKart.practice.english.v1 on this device only. No Firebase, no student data.
   ========================================================= */
const EN_KEY = 'english.v1', EN_LEVELS = { es: 'Elementary', jhs: 'Junior High' }, EN_OPTS = { es: 3, jhs: 4 };
const EN = { packs: null, byId: null, extra: [], level: 'es', topic: 'all', run: null, ask: null, fb: null, sel: 0, openT: 0, fbT: 0, auto: null, voice: null, chips: [], ready: false };
const enShuffle = a => { for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
const enList = p => p.words || p.fill || p.reply;
const enKindOf = p => p.words ? 'words' : p.fill ? 'fill' : 'reply';

/* ---------- packs: built the first time the mode opens ---------- */
function enPacks() {
  if (!EN.packs) { EN.packs = EN_PACK_DATA().concat(EN.extra); EN.byId = Object.fromEntries(EN.packs.map(p => [p.id, p])); }
  return EN.packs;
}
function enCheckPack(p) { // a teacher's own pack from the dashboard: checked, copied and frozen (kept for this visit only)
  const bad = m => { throw new TypeError('question pack: ' + m); };
  const str = (s, max) => typeof s === 'string' && s.trim().length > 0 && s.length <= max;
  if (!p || typeof p !== 'object') bad('must be an object');
  if (typeof p.id !== 'string' || !/^[a-z0-9-]{2,30}$/.test(p.id)) bad('id must be 2 to 30 lowercase letters, digits or dashes');
  if (EN_PACK_DATA().some(x => x.id === p.id)) bad('id "' + p.id + '" is a built-in pack');
  if (!str(p.name, 40)) bad('name must be 1 to 40 characters');
  if (!EN_LEVELS[p.level]) bad('level must be es or jhs');
  const lists = ['words', 'fill', 'reply'].filter(k => p[k] !== undefined);
  if (lists.length !== 1) bad('give exactly one of words, fill or reply');
  const kind = lists[0], src = p[kind];
  if (!Array.isArray(src) || src.length < 3 || src.length > 200) bad(kind + ' must have 3 to 200 entries');
  const out = src.map((e, i) => {
    if (!Array.isArray(e)) bad(kind + '[' + i + '] must be a list');
    if (kind === 'words') { if (e.length !== 2 || !str(e[0], 40) || !str(e[1], 16)) bad('words[' + i + '] must be [word, picture]'); return Object.freeze([e[0].trim(), e[1].trim()]); }
    const max = kind === 'reply' ? 80 : 40;
    if (e.length < 4 || e.length > 5 || !str(e[0], 120) || e.slice(1).some(x => !str(x, max))) bad(kind + '[' + i + '] must be [' + (kind === 'fill' ? 'sentence with ___' : 'question') + ', right answer, 2 or 3 wrong answers]');
    if (kind === 'fill' && e[0].split('___').length !== 2) bad('fill[' + i + '] needs exactly one ___');
    if (new Set(e.slice(1).map(x => x.trim().toLowerCase())).size !== e.length - 1) bad(kind + '[' + i + '] has the same answer twice');
    return Object.freeze(e.map(x => x.trim()));
  });
  if (kind === 'words' && (new Set(out.map(e => e[0].toLowerCase())).size < 3 || new Set(out.map(e => e[1])).size < 3)) bad('words need at least 3 different words and pictures');
  if (p.ask !== undefined && !str(p.ask, 60)) bad('ask must be 1 to 60 characters');
  if (p.icon !== undefined && !str(p.icon, 8)) bad('icon must be 1 to 8 characters');
  return Object.freeze({ id: p.id, name: p.name.trim(), level: p.level, icon: p.icon || '📝', ask: p.ask, [kind]: Object.freeze(out), custom: true });
}
function enAddPack(p) {
  const pk = enCheckPack(p);
  EN.extra = EN.extra.filter(x => x.id !== pk.id).concat(pk); EN.packs = null; enPacks();
  if (race.state === 'emenu') renderEnglishMenu();
  return { id: pk.id, count: enList(pk).length };
}
const enPool = () => enPacks().filter(p => p.level === EN.level && (EN.topic === 'all' || p.id === EN.topic));

/* ---------- questions ---------- */
function newEnRun() {
  if (!enPool().length) EN.topic = 'all';
  const bag = []; for (const p of enPool()) enList(p).forEach((_, k) => bag.push([p.id, k]));
  return { level: EN.level, topic: EN.topic, bag: enShuffle(bag), asked: 0, right: 0, streak: 0, best: 0, missed: [], log: [], qn: 0, nextT: 0, gate: .5 };
}
const enVoiceOn = () => prefs().enVoice !== false;
const enCanSpeak = () => !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
const enSpeechOK = () => enCanSpeak() && enVoiceOn() && SFX.on;
function enMake(pid, k) {
  const p = EN.byId[pid], it = enList(p)[k], n = EN_OPTS[EN.level] || 3;
  if (p.words) {
    const others = enShuffle(p.words.filter(x => x[0] !== it[0] && x[1] !== it[1])).slice(0, n - 1), opts = enShuffle([it, ...others]);
    const r = Math.random(), type = enSpeechOK() && r < .25 ? 'listen' : r < .62 ? 'pic' : 'word', ans = opts.indexOf(it);
    const base = { pid, k, type, ans, answer: it[0], answerPic: it[1], sayAfter: it[0] };
    if (type === 'pic') return { ...base, label: 'Picture', prompt: p.ask || 'What is this?', pic: it[1], opts: opts.map(x => ({ t: x[0] })) };
    if (type === 'word') return { ...base, label: 'Word', prompt: 'Which picture is “' + it[0] + '”?', word: it[0], opts: opts.map(x => ({ pic: x[1] })), sayFirst: it[0] };
    return { ...base, label: 'Listen', prompt: 'Listen. Which picture is it?', word: it[0], opts: opts.map(x => ({ pic: x[1] })), sayFirst: it[0] };
  }
  const wrong = enShuffle(it.slice(2)).slice(0, n - 1), opts = enShuffle([it[1], ...wrong]), ans = opts.indexOf(it[1]);
  if (p.fill) { const full = it[0].replace('___', it[1]); return { pid, k, type: 'fill', label: 'Fill the gap', prompt: it[0], opts: opts.map(t => ({ t })), ans, answer: it[1], full, sayAfter: full }; }
  return { pid, k, type: 'reply', label: 'Best answer', prompt: it[0], opts: opts.map(t => ({ t })), ans, answer: it[1], sayFirst: it[0], sayAfter: it[0] + ' ' + it[1] };
}
function enNext() {
  const run = EN.run;
  if (!run.bag.length) run.bag = newEnRun().bag; // every question was asked: start the pack again
  const [pid, k] = run.bag.shift();
  return enMake(pid, k);
}
function enStrongItem() { // a right answer earns an item from the back of the pack's list (never coins)
  const w = ITEM_LIST.map(it => it.id === 'coin' ? 0 : ODDS[it.id][1] + 2 * ODDS[it.id][2]);
  let sum = 0; for (const x of w) sum += x;
  let x = Math.random() * sum; for (let k = 0; k < ITEM_LIST.length; k++) { x -= w[k]; if (x <= 0) return ITEM_LIST[k].id; }
  return 'nitro';
}

/* ---------- speech (the browser's own voice; nothing is downloaded or sent) ---------- */
function enVoice() {
  if (EN.voice) return EN.voice;
  const en = (speechSynthesis.getVoices() || []).filter(v => /^en[-_]/i.test(v.lang));
  const v = en.find(v => /^en[-_]US/i.test(v.lang) && v.localService) || en.find(v => /^en[-_](US|GB)/i.test(v.lang)) || en[0] || null;
  if (v) EN.voice = v; return v;
}
function enSay(text) {
  if (!text || !enSpeechOK()) return false;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = .85; u.pitch = 1.05;
    const v = enVoice(); if (v) u.voice = v;
    speechSynthesis.speak(u); return true;
  } catch (e) { return false; }
}
function enHush() { try { if (enCanSpeak()) speechSynthesis.cancel(); } catch (e) { } }

/* ---------- the question card ---------- */
function enPicEl(p) {
  const s = document.createElement('span');
  if (/^#[0-9a-f]{6}$/i.test(p)) { s.className = 'eswatch'; s.style.background = p; }
  else { s.className = 'eemoji' + (/^[0-9]+$/.test(p) ? ' num' : ''); s.textContent = p; }
  return s;
}
function enSpan(cls, text) { const s = document.createElement('span'); if (cls) s.className = cls; s.textContent = text; return s; }
function enRender(q) {
  const card = $('eCard'), pk = EN.byId[q.pid];
  card.classList.remove('right', 'wrong');
  $('eaTag').textContent = (q.src === 'gate' ? 'Checkpoint · ' : '') + q.label + ' · ' + pk.name; $('eaNum').textContent = 'Question ' + EN.run.qn;
  const pic = $('eaPic'); pic.innerHTML = '';
  if (q.pic) pic.appendChild(enPicEl(q.pic));
  else if (q.type === 'word') pic.appendChild(enSpan('eword', q.word));
  else if (q.type === 'listen') { const b = document.createElement('button'); b.type = 'button'; b.className = 'eabig'; b.textContent = '🔊'; b.setAttribute('aria-label', 'Hear the word again'); b.onclick = () => enSay(q.sayFirst); pic.appendChild(b); }
  pic.hidden = !(q.pic || q.type === 'word' || q.type === 'listen');
  const h = $('eaQ'); h.innerHTML = '';
  if (q.type === 'fill') { const [a, b] = q.prompt.split('___'); h.appendChild(enSpan('', a)); h.appendChild(enSpan('blank', '___')); h.appendChild(enSpan('', b)); }
  else h.textContent = q.prompt;
  const box = $('eaOpts'); box.innerHTML = ''; EN.btns = [];
  const long = q.opts.some(o => o.t && o.t.length > 14);
  box.className = 'eaopts' + (long ? ' long' : q.opts.length === 3 ? ' three' : '') + (isTouch ? ' nokeys' : '');
  q.opts.forEach((o, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'eaopt' + (o.pic ? ' pic' : '');
    const key = document.createElement('i'); key.textContent = i + 1; key.setAttribute('aria-hidden', 'true'); b.appendChild(key);
    b.appendChild(o.pic ? enPicEl(o.pic) : enSpan('', o.t));
    b.setAttribute('aria-label', (i + 1) + ': ' + (o.t || 'picture ' + (i + 1)));
    b.onclick = () => enChoose(i);
    box.appendChild(b); EN.btns.push(b);
  });
  $('eaFb').textContent = ''; $('eaGo').hidden = true;
  $('eaSay').hidden = !(q.sayFirst && enSpeechOK()); $('eaShow').hidden = q.type !== 'listen';
  $('eaKeys').textContent = isTouch ? 'Tap an answer. The race waits for you.' : 'Press ' + q.opts.map((_, i) => i + 1).join(', ').replace(/, (\d)$/, ' or $1') + ', or click an answer. The race waits for you.';
}
function enFocus(i) {
  if (!EN.btns || !EN.btns.length) return;
  EN.sel = (i + EN.btns.length) % EN.btns.length;
  EN.btns.forEach((b, k) => b.classList.toggle('sel', k === EN.sel));
  EN.btns[EN.sel].focus({ preventScroll: true });
}
function enAsk(src = 'box') { // an item box or a checkpoint asks a question
  if (EN.ask || !EN.run) return false;
  EN.run.qn++;
  const q = enNext(); q.src = src; EN.ask = q; EN.fb = null; EN.sel = -1; EN.openT = performance.now();
  for (const k in input) input[k] = false; // keys still held will press again after the card
  SFX.engineOff(); SFX.play('eask');
  enRender(q); $('eAsk').hidden = false;
  $('eCard').focus({ preventScroll: true });
  if (q.sayFirst) enSay(q.sayFirst);
  logEvent({ type: 'question', pack: q.pid, item: q.k, kind: q.type });
  return true;
}
function enBox() { // collectBox asks this first: true means the box asked a question instead of spinning the roulette
  return RM.kind === 'english' && mode === 'race' && race.state === 'racing' && !player.done && !!EN.run && race.time >= EN.run.nextT && enAsk();
}
const EN_PRAISE = ['Great!', 'Correct!', 'Well done!', 'Nice!', 'Perfect!', 'You got it!'];
function enChoose(i, force) {
  const q = EN.ask; if (!q || EN.fb || !(i >= 0 && i < q.opts.length)) return false;
  if (!force && performance.now() - EN.openT < 300) return false; // no answer from a tap or key that was meant for driving
  const ok = i === q.ans, run = EN.run;
  run.asked++;
  if (ok) { run.right++; run.streak++; run.best = Math.max(run.best, run.streak); }
  else {
    run.streak = 0;
    run.missed.push({ pid: q.pid, k: q.k, type: q.type, pic: q.answerPic || q.pic || null, prompt: q.prompt, answer: q.answer, full: q.full || null, say: q.sayAfter });
    run.bag.splice(Math.min(3, run.bag.length), 0, [q.pid, q.k]); // a missed question comes back a little later
  }
  run.log.push(Object.freeze({ pack: q.pid, item: q.k, type: q.type, from: q.src, right: ok }));
  EN.fb = { ok, t: ok ? 1.6 : 3.4 }; EN.fbT = performance.now();
  EN.btns.forEach((b, k) => { b.disabled = true; b.classList.remove('sel'); if (k === q.ans) b.classList.add('good'); else if (k === i) b.classList.add('bad'); });
  $('eCard').classList.add(ok ? 'right' : 'wrong');
  if (q.type === 'listen' || q.type === 'word') { const pic = $('eaPic'); pic.innerHTML = ''; pic.appendChild(enPicEl(q.answerPic)); pic.appendChild(enSpan('eword small', q.answer)); pic.hidden = false; }
  if (q.type === 'fill') { const h = $('eaQ'), [a, b] = q.prompt.split('___'); h.innerHTML = ''; h.appendChild(enSpan('', a)); h.appendChild(enSpan('blank done', q.answer)); h.appendChild(enSpan('', b)); }
  $('eaFb').textContent = ok
    ? EN_PRAISE[Math.floor(Math.random() * EN_PRAISE.length)] + (run.streak >= 3 ? ' ' + run.streak + ' in a row!' : '') + ' Turbo!'
    : 'Nice try! ' + (q.type === 'reply' ? 'The best answer is “' + q.answer + '”.' : 'The answer is “' + q.answer + '”.');
  $('eaGo').hidden = false; $('eaGo').textContent = ok ? 'Go!' : 'Keep racing';
  $('eaSay').hidden = !enSpeechOK(); $('eaShow').hidden = true;
  SFX.play(ok ? 'eright' : 'ewrong'); enSay(q.sayAfter); enHud(ok);
  logEvent({ type: 'answer', pack: q.pid, right: ok });
  setTimeout(() => { if (EN.fb) $('eaGo').focus({ preventScroll: true }); }, 0);
  return true;
}
function enResume() { // close the card and carry on racing
  const fb = EN.fb; if (!EN.ask || !fb) return;
  EN.ask = null; EN.fb = null; $('eAsk').hidden = true;
  if (mode === 'race' && race.state === 'racing' && !player.done) {
    const empty = !player.item && !player.rolling && !player.pending; // holding an item already: a right answer still gives the turbo
    EN.run.nextT = race.time + 2; // the next box in the same row does not ask again straight away
    if (fb.ok) { const lvl = EN.run.streak >= 3 && EN.run.streak % 3 === 0 ? 2 : 1; startBoost(player, LVL_BOOST[lvl], lvl); SFX.play('boost'); if (empty) landItem(player, enStrongItem()); }
    else if (empty) startRoulette(player);
  }
  canvas.focus({ preventScroll: true });
}
function enDrop() { // close the card without a reward (leaving the race)
  if (!EN.ask) return;
  EN.ask = null; EN.fb = null; $('eAsk').hidden = true; enHush();
}
function enAskFrame(dt) { // the race is paused while the card is up
  if (EN.auto && !EN.fb && performance.now() - EN.openT > 350) { const q = EN.ask, n = q.opts.length; enChoose(EN.auto === 'right' || (EN.auto === 'mix' && Math.random() < .7) ? q.ans : (q.ans + 1) % n, true); }
  if (EN.fb && (EN.fb.t -= dt) <= 0) enResume();
}
function enHud(up) {
  const r = EN.run; $('eScore').textContent = r ? r.right + '/' + r.asked : '0/0';
  const b = $('eBox'); if (up) { b.classList.remove('up'); void b.offsetWidth; b.classList.add('up'); } else if (up === false) b.classList.remove('up');
}
function enUpdate(dt, st) { // called first by modeUpdate; true means this frame is handled
  if (mode !== 'race') return false;
  if (EN.ask) { enAskFrame(dt); return true; }
  if (st === 'emenu') { menuCam(dt); updateBurst(dt); engines(); updateConfetti(dt); return true; }
  const run = EN.run; // the halfway checkpoint on each lap
  if (st === 'racing' && run && !player.done && player.s.prog >= run.gate * LEN && race.time >= run.nextT) {
    run.gate = Math.floor(player.s.prog / LEN) + 1.5;
    if (enAsk('gate')) return true;
  }
  return false;
}

/* ---------- keys while the card is up: 1 to 4, arrows, Enter; the game's own keys wait ---------- */
on(window, 'keydown', e => {
  if (!EN.ask || e.code === 'Tab') return;
  e.stopImmediatePropagation();
  const q = EN.ask, n = q.opts.length, act = document.activeElement, enter = e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space';
  if (enter && act && (act === $('eaSay') || act === $('eaShow'))) return; // let the focused helper button work as a button
  if (e.repeat || performance.now() - EN.openT < 350) { e.preventDefault(); return; }
  if (EN.fb) {
    e.preventDefault(); if (enter && performance.now() - EN.fbT > 400) enResume();
    return;
  }
  const d = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
  if (d) { e.preventDefault(); if (+d[1] <= n) enChoose(+d[1] - 1); return; }
  const mv = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.code];
  if (mv) { e.preventDefault(); enFocus(EN.sel < 0 ? (mv > 0 ? 0 : n - 1) : EN.sel + mv); return; }
  if (enter) { e.preventDefault(); const fi = EN.btns.indexOf(act); if (fi >= 0) enChoose(fi); else if (EN.sel >= 0) enChoose(EN.sel); }
}, true);

/* ---------- practice record (this device only) ---------- */
const enStars = run => { if (!run.asked) return 0; const f = run.right / run.asked; return f >= .9 && run.asked >= 3 ? 3 : f >= .7 ? 2 : f >= .4 ? 1 : 0; };
const enStats = () => { const s = PracticeStore.read(EN_KEY, null); return s && s.v === 1 && typeof s.packs === 'object' && typeof s.best === 'object' ? s : { v: 1, races: 0, asked: 0, right: 0, packs: {}, best: {}, last: null }; };
function saveEnglish(run) {
  const s = enStats(); s.races++; s.asked += run.asked; s.right += run.right;
  for (const l of run.log) { const p = s.packs[l.pack] || (s.packs[l.pack] = { asked: 0, right: 0 }); p.asked++; if (l.right) p.right++; }
  const key = run.level + ':' + run.topic, st = enStars(run); if (run.asked && !(s.best[key] >= st)) s.best[key] = st;
  s.last = { level: run.level, topic: run.topic };
  PracticeStore.write(EN_KEY, s); return s;
}

/* ---------- results ---------- */
const enTopicName = (lvl, topic) => topic === 'all' ? 'all ' + EN_LEVELS[lvl] + ' topics' : (EN.byId[topic] ? EN.byId[topic].name : topic);
function enResults() {
  rankRacers();
  const avg = r => Math.max(12, r.s.prog / Math.max(1, race.time));
  const rows = racers.map(r => ({ r, time: r.done ? r.finish : race.time + Math.max(0, RACE_LAPS * LEN - r.s.prog) / avg(r), est: !r.done })).sort((a, b) => a.time - b.time);
  const mine = rows.findIndex(x => x.r === player) + 1, run = EN.run || newEnRun();
  enDrop(); race.state = 'eres'; raceUI('eres');
  bankCoins(player.coins); // road coins and Gold Coin items, exactly as in a Quick Race; answers give no coins
  const stars = enStars(run), stats = saveEnglish(run);
  $('erTitle').textContent = mine === 1 ? 'You won!' : 'You finished ' + ord(mine) + '!';
  $('erSub').textContent = DIFF[race.diff].label + ' race on ' + TR.name + ' · ' + EN_LEVELS[run.level] + ', ' + enTopicName(run.level, run.topic) + ' · ' + player.coins + ' coin' + (player.coins === 1 ? '' : 's');
  $('erScore').innerHTML = '<span class="stars" aria-label="' + stars + ' of 3 stars">' + [1, 2, 3].map(k => '<i class="' + (k <= stars ? 'on' : '') + '">⭐</i>').join('') + '</span><span><b>' + run.right + ' of ' + run.asked + '</b> right' + (run.best >= 2 ? ' · best streak ' + run.best : '') + '</span>';
  $('erMsg').textContent = !run.asked ? 'Drive into the item boxes to get questions next time!' : stars === 3 ? 'Super English! Every box made you faster.' : stars === 2 ? 'Great job! Just a few to practice.' : stars === 1 ? 'Good try! Practice the words below and race again.' : 'Keep going! Look at the answers below and try again.';
  const ul = $('erMiss'); ul.innerHTML = ''; const seen = new Set();
  for (const m of run.missed) {
    const key = m.pid + ':' + m.k; if (seen.has(key) || seen.size >= 8) continue; seen.add(key);
    const li = document.createElement('li');
    if (m.pic) li.appendChild(enPicEl(m.pic));
    const tx = document.createElement('span');
    if (m.full) { const [a, b] = m.prompt.split('___'); tx.appendChild(enSpan('', a)); tx.appendChild(enSpan('ans', m.answer)); tx.appendChild(enSpan('', b)); }
    else if (m.type === 'reply') { tx.appendChild(enSpan('', m.prompt + ' ')); tx.appendChild(enSpan('ans', m.answer)); }
    else tx.appendChild(enSpan('ans', m.answer));
    li.appendChild(tx);
    if (enSpeechOK()) { const b = document.createElement('button'); b.type = 'button'; b.textContent = '🔊'; b.setAttribute('aria-label', 'Hear: ' + m.say); b.onclick = () => enSay(m.say); li.appendChild(b); }
    ul.appendChild(li);
  }
  $('erMissBox').hidden = !seen.size;
  $('erList').innerHTML = rows.map((x, k) => `<li class="${x.r.isPlayer ? 'me' : ''}"><b>${ord(k + 1)}</b><i style="background:${x.r.isPlayer ? '#' + paint.color.getHexString(THREE.SRGBColorSpace) : x.r.col}"></i><span>${x.r.isPlayer ? 'You' : esc(x.r.name)}</span><span>${x.est ? '<em title="Still racing: estimated time">≈</em>' : ''}${fmt(x.time)}</span><small></small></li>`).join('');
  $('erRec').textContent = 'On this device: ' + stats.right + ' of ' + stats.asked + ' questions right in ' + stats.races + ' English race' + (stats.races === 1 ? '' : 's') + '.';
  EN.result = Object.freeze({ place: mine, asked: run.asked, right: run.right, stars, bestStreak: run.best, level: run.level, topic: run.topic });
  Host.call('reportRaceResult', Object.freeze({ practice: true, mode: 'english', track: TR.id, place: mine, time: +player.finish.toFixed(2), difficulty: race.diff, laps: RACE_LAPS, coins: player.coins, asked: run.asked, right: run.right }));
  Host.call('reportLearning', Object.freeze({ practice: true, mode: 'englishChallenge', level: run.level, topic: run.topic, asked: run.asked, right: run.right, bestStreak: run.best, answers: Object.freeze(run.log.slice()) }));
  setTimeout(() => { if (race.state === 'eres') $('eAgain').focus({ preventScroll: true }); }, 50);
}

/* ---------- the English Challenge menu ---------- */
function renderEnglishMenu() {
  enPacks(); const st = enStats();
  drawTrackThumb($('eThumb'), TR); $('eTName').textContent = TR.name; $('eTInfo').textContent = TR.diff + ' · ' + Math.round(trackMeta(TR).len) + ' m · ' + RACE_LAPS + ' laps';
  for (const l of ['es', 'jhs']) { const b = $('eL' + l), on = EN.level === l; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }
  const grid = $('eTopics'); grid.innerHTML = ''; EN.chips = [];
  const packs = enPacks().filter(p => p.level === EN.level);
  if (EN.topic !== 'all' && !packs.some(p => p.id === EN.topic)) EN.topic = 'all';
  const total = packs.reduce((s, p) => s + enList(p).length, 0);
  const chip = (id, icon, name, sub) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'etopic'; b.dataset.id = id; b.setAttribute('role', 'radio');
    b.appendChild(enSpan('ei', icon)); const t = document.createElement('b'); t.textContent = name; t.appendChild(enSpan('sub', sub)); b.appendChild(t);
    b.onclick = () => enSetTopic(id); grid.appendChild(b); EN.chips.push(b);
  };
  chip('all', '🌈', 'Mix of all', total + ' questions');
  for (const p of packs) { const r = st.packs[p.id]; chip(p.id, p.icon || '📝', p.name, (r && r.asked ? r.right + ' of ' + r.asked + ' right' : enList(p).length + ' questions') + (p.custom ? ' · added' : '')); }
  enSetTopic(EN.topic);
  $('eVoice').checked = enVoiceOn(); $('eVoiceRow').hidden = !enCanSpeak();
  setDiff(race.diff);
  $('eRec').textContent = st.races ? 'On this device: ' + st.right + ' of ' + st.asked + ' questions right in ' + st.races + ' English race' + (st.races === 1 ? '' : 's') + '.' : 'Answer right for a turbo and a strong item!';
}
function enSetTopic(id) {
  EN.topic = id === 'all' || (EN.byId[id] && EN.byId[id].level === EN.level) ? id : 'all';
  for (const c of EN.chips) { const on = c.dataset.id === EN.topic; c.classList.toggle('on', on); c.setAttribute('aria-checked', on); c.tabIndex = on ? 0 : -1; }
  const b = $('eStart'); if (b) b.textContent = EN.topic === 'all' ? 'Start English Race' : 'Race: ' + EN.byId[EN.topic].name;
}
function enSetLevel(l) { if (!EN_LEVELS[l]) return; if (EN.level !== l) { EN.level = l; EN.topic = 'all'; } renderEnglishMenu(); }
function showEnglishMenu() {
  if (ARENA) leaveArena();
  enDrop(); clearGhost(); RM.kind = 'english'; RM.tt = null; RM.gp = null;
  enPacks();
  if (!EN.ready) { const s = enStats(); if (s.last && EN_LEVELS[s.last.level]) { EN.level = s.last.level; EN.topic = s.last.topic || 'all'; } EN.ready = true; }
  parkPlayer(); enterMenuState('emenu'); renderEnglishMenu();
  setTimeout(() => { if (race.state === 'emenu' && !trackUI.open) $('eStart').focus({ preventScroll: true }); }, 50);
}
function startEnglishRace() {
  clearGhost(); RM.kind = 'english'; RM.gp = null; RM.tt = null; enDrop();
  enPacks(); EN.run = newEnRun(); enHud(false);
  beginRace();
}
function enUI(st) {
  const en = RM.kind === 'english' && mode === 'race', driving = DRIVE_STATES.has(st);
  $('eMenu').hidden = st !== 'emenu' || trackUI.open; $('eRes').hidden = st !== 'eres';
  $('eBox').hidden = !(en && driving);
  if (EN.ask && !(en && st === 'racing')) enDrop();
}
$('eStart').onclick = () => startEnglishRace();
$('eBack').onclick = () => showModes();
$('eTBtn').onclick = () => openTracksFrom('english', 'emenu');
$('eLes').onclick = () => enSetLevel('es');
$('eLjhs').onclick = () => enSetLevel('jhs');
$('eVoice').onchange = e => { setPref('enVoice', !!e.target.checked); if (e.target.checked) enSay('Hello! Let’s race.'); else enHush(); };
$('eAgain').onclick = () => startEnglishRace();
$('eSet').onclick = () => showEnglishMenu();
$('eModes').onclick = () => showModes();
$('eaGo').onclick = () => { if (performance.now() - EN.fbT > 250) enResume(); };
$('eaSay').onclick = () => { const q = EN.ask; if (q) enSay(EN.fb ? q.sayAfter : q.sayFirst); };
$('eaShow').onclick = () => { const q = EN.ask; if (!q || EN.fb) return; const pic = $('eaPic'); pic.innerHTML = ''; pic.appendChild(enSpan('eword', q.word)); $('eaShow').hidden = true; };
$('eTopics').addEventListener('keydown', e => {
  const ids = EN.chips.map(c => c.dataset.id), i = ids.indexOf(EN.topic), mv = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.code];
  if (mv !== undefined) { enSetTopic(ids[Math.max(0, Math.min(ids.length - 1, i + mv))]); const c = EN.chips.find(x => x.dataset.id === EN.topic); if (c) c.focus({ preventScroll: true }); e.preventDefault(); e.stopPropagation(); }
  else if (e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); startEnglishRace(); }
});
