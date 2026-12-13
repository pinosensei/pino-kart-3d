/* =========================================================
   PHASE 9: SHOP AND INVENTORY
   - Ownership lives in this browser under pinoKart.inventory.v1. What you
     have equipped stays where it was (pinoKart.garage.v1 and pinoKart.chars.v1),
     and Practice Coins stay in pinoKart.practice.coins.v1.
   - Every purchase goes through a wallet. This build only has the local
     Practice Coins wallet. A purchase is written in three steps with a
     transaction id, so a closed tab or a full storage can never give a free
     item or lose coins (see practiceBuy and the check when the game loads).
   - The student wallet below is prepared for NH Interactive but switched off:
     the game would only ask the dashboard's bridge, and the trusted backend
     would deduct coins and grant the item in one step. Practice Coins are never
     sent anywhere and never turned into real coins.
   ========================================================= */
const INV_KEY = 'pinoKart.inventory.v1';
const InvStore = Object.freeze({
  read() { try { const v = JSON.parse(localStorage.getItem(INV_KEY) || 'null'); return v && typeof v === 'object' && v.v === 1 ? v : null; } catch (e) { return null; } },
  write(o) { try { localStorage.setItem(INV_KEY, JSON.stringify(o)); return true; } catch (e) { return false; } }
});
const INV = { owned: new Set(), kept: new Set(), other: [], pending: null, log: [], created: null, migrated: null, recovered: null };
const invSnapshot = () => ({ v: 1, owned: [...INV.owned, ...INV.other], kept: [...INV.kept], pending: INV.pending, log: INV.log.slice(-40), created: INV.created, migrated: INV.migrated, updated: new Date().toISOString() });
const invSave = () => InvStore.write(invSnapshot());
function invFrom(raw) { // read a saved inventory (unknown ids are kept as they are, never thrown away)
  INV.owned.clear(); INV.kept.clear(); INV.other = [];
  for (const id of Array.isArray(raw.owned) ? raw.owned : []) if (typeof id === 'string') { if (SHOP_ITEM[id]) INV.owned.add(id); else if (!INV.other.includes(id)) INV.other.push(id); }
  for (const id of Array.isArray(raw.kept) ? raw.kept : []) if (SHOP_ITEM[id]) INV.kept.add(id);
  const p = raw.pending; INV.pending = p && typeof p === 'object' && typeof p.tx === 'string' && typeof p.id === 'string' ? p : null;
  INV.log = Array.isArray(raw.log) ? raw.log.filter(x => x && typeof x === 'object') : [];
  INV.created = raw.created || null; INV.migrated = raw.migrated || null;
}
const coinsRaw = () => { const r = PracticeStore.read('coins.v1', {}); return r && typeof r === 'object' ? r : {}; };
{
  const raw = InvStore.read(), now = new Date().toISOString();
  if (raw) invFrom(raw);
  else {
    // The first time the shop runs on this device: keep everything the player already
    // uses, so nothing they picked in the garage or racer screen is taken away.
    INV.created = now;
    const cand = [];
    if (GARAGE_SAVED) {
      const c = kartCfg(GARAGE_SAVED.equipped); for (const s of KART_SLOTS) cand.push(c[s.key]);
      if (Array.isArray(GARAGE_SAVED.owned)) cand.push(...GARAGE_SAVED.owned);
    }
    if (CHAR_SAVED) {
      if (CHAR_BY[CHAR_SAVED.selected]) cand.push(charSid(CHAR_SAVED.selected));
      if (Array.isArray(CHAR_SAVED.owned)) cand.push(...CHAR_SAVED.owned.filter(id => CHAR_BY[id]).map(charSid));
    }
    for (const id of cand) { const it = SHOP_ITEM[id]; if (it && !shopStarter(it)) INV.kept.add(id); }
    if (GARAGE_SAVED || CHAR_SAVED) INV.migrated = { from: '0.8.0-garage', at: now, kept: [...INV.kept] };
    invSave();
  }
  // a purchase that was cut off half way: finish it if the coins were taken, otherwise undo it
  if (INV.pending) {
    const p = INV.pending;
    if (coinsRaw().lastTx === p.tx) { INV.log.push({ id: p.id, price: p.price, tx: p.tx, at: p.at, note: 'finished on reload' }); INV.recovered = 'finished'; }
    else { INV.owned.delete(p.id); INV.recovered = 'undone'; }
    INV.pending = null; invSave();
  }
}
const invOwns = sid => { const it = SHOP_ITEM[sid]; return !!it && (shopStarter(it) || INV.owned.has(sid) || INV.kept.has(sid)); };
const shopEquipped = it => !!it && (it.cat === 'char' ? myCharId === it.ref : myKart[it.slot] === it.ref);
const coinStr = n => Math.max(0, Math.floor(n || 0)).toLocaleString('en-US');
const coinWord = n => n === 1 ? SHOP_CONFIG.currency.one : SHOP_CONFIG.currency.name;
const newTx = () => 'tx-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);

/* ---------- wallets ---------- */
let shopBusy = false;
function practiceBuy(it) {
  // 0. checks: one purchase at a time, never twice, never below zero
  const raw = InvStore.read(); if (raw) invFrom(raw); // another tab may have bought something
  if (INV.pending) return { ok: false, reason: 'busy' };
  if (invOwns(it.sid)) return { ok: false, reason: 'owned' };
  const price = it.price; if (!Number.isInteger(price) || price < 0) return { ok: false, reason: 'price' };
  const bal = wallet().coins;
  if (bal < price) return { ok: false, reason: 'funds', need: price - bal, balance: bal };
  const tx = newTx(), at = new Date().toISOString();
  // 1. write the item as owned, marked "pending" with the transaction id
  INV.owned.add(it.sid); INV.pending = { tx, id: it.sid, price, at };
  if (!invSave()) { INV.owned.delete(it.sid); INV.pending = null; return { ok: false, reason: 'save' }; }
  // 2. take the coins, stamped with the same transaction id
  const cr = coinsRaw(), now = Math.max(0, Math.floor(+cr.coins || 0));
  if (now < price || !PracticeStore.write('coins.v1', { ...cr, coins: now - price, lastTx: tx })) {
    INV.owned.delete(it.sid); INV.pending = null; invSave();
    return now < price ? { ok: false, reason: 'funds', need: price - now, balance: now } : { ok: false, reason: 'save' };
  }
  // 3. done: clear the pending mark and keep a short receipt
  INV.pending = null; INV.log.push({ id: it.sid, price, tx, at }); invSave();
  return { ok: true, balance: now - price, tx };
}
const ShopWallets = Object.freeze({
  practice: Object.freeze({
    kind: 'practice', name: SHOP_CONFIG.currency.name,
    balance: async () => wallet().coins,
    purchase: async it => practiceBuy(it)
  }),
  // FUTURE (not used in this build): the student's NH Interactive wallet. The game only asks;
  // the dashboard's trusted backend checks the price and the balance, then deducts the coins and
  // grants the item in one transaction, and answers with the student's new balance and items.
  student: Object.freeze({
    kind: 'student', name: 'NH Interactive coins',
    balance: async () => { const w = await Host.call('getWallet'); return w && Number.isFinite(w.coins) ? w.coins : null; },
    purchase: async it => {
      const req = Object.freeze({ requestId: newTx(), itemId: it.sid, category: it.cat, expectedPrice: it.price, catalogVersion: SHOP_CONFIG.catalogVersion });
      const r = await Host.call('requestPurchase', req);
      if (!r || r.accepted !== true || r.requestId !== req.requestId || !Array.isArray(r.owned)) return { ok: false, reason: r && r.demo ? 'demo' : (r && r.reason) || 'refused' };
      return { ok: true, balance: r.balance, owned: r.owned.slice(), server: true };
    }
  })
});
const shopWallet = () => (SHOP_CONFIG.studentWallet && Host.live ? ShopWallets.student : ShopWallets.practice);

async function shopBuy(sid) {
  const it = SHOP_ITEM[sid]; if (!it) return { ok: false, reason: 'unknown' };
  if (shopBusy) return { ok: false, reason: 'busy' };
  if (invOwns(sid)) return { ok: false, reason: 'owned', item: it };
  shopBusy = true;
  try {
    const W = shopWallet(), r = await W.purchase(it);
    if (r.ok) { logEvent({ type: 'buy', id: sid, price: it.price, wallet: W.kind }); shopCoinsChanged(); }
    return { ...r, item: it };
  } finally { shopBusy = false; }
}
function shopEquip(sid) {
  const it = SHOP_ITEM[sid]; if (!it) return { ok: false, reason: 'unknown' };
  if (!invOwns(sid)) return { ok: false, reason: 'locked', item: it };
  if (!canEditKart()) return { ok: false, reason: 'race', item: it };
  if (shopEquipped(it)) return { ok: true, same: true, item: it };
  if (it.cat === 'char') {
    saveCharChoice(it.ref);
    if (GAR.open) shopShowChar(it.ref); else setPlayerChar(it.ref);
    myCharId = it.ref; player.charName = CHAR_BY[it.ref].name; updateCharUI();
    logEvent({ type: 'character', id: it.ref });
  } else {
    myKart = kartCfg({ ...myKart, [it.slot]: it.ref }); const saved = saveKart(); csDropKart();
    if (GAR.open) { GAR.saved = { ...myKart }; if (kartCfgKey(GAR.cfg) !== kartCfgKey(myKart)) GAR.cfg = applyKart({ ...myKart }); }
    else applyKart(myKart);
    GAR.needPic = true; updateKartUI(); logEvent({ type: 'kart', body: myKart.body });
    if (!saved) return { ok: true, item: it, unsaved: true };
  }
  return { ok: true, item: it };
}
// anything equipped that is not in the inventory goes back to the starter choice (and the player is told)
function shopEnforceEquip() {
  const fixed = [], c = { ...myKart };
  for (const s of KART_SLOTS) if (!invOwns(c[s.key])) { fixed.push(KART_ITEM[c[s.key]].name); c[s.key] = KART_DEFAULT[s.key]; }
  if (fixed.length) { myKart = kartCfg(c); saveKart(); applyKart(myKart); csDropKart(); GAR.needPic = true; updateKartUI(); }
  if (!invOwns(charSid(myCharId))) { fixed.push(CHAR_BY[myCharId].name); saveCharChoice(DEFAULT_CHAR); setPlayerChar(DEFAULT_CHAR); }
  return fixed;
}

/* ---------- the character on the platform (a preview: your saved racer does not change) ---------- */
function shopShowChar(id) {
  const def = CHAR_BY[id]; if (!def || (myChar && myChar.id === def.id)) return;
  if (myChar) { const old = new Set(myChar.mats); player.mats = player.mats.filter(m => !old.has(m)); myChar.dispose(); }
  myChar = makeCharacter(def, 'full'); charSlot.add(myChar.root); player.mats.push(...myChar.mats);
}

/* =========================================================
   THE SHOP SCREEN: it shares the garage's workshop and turning
   platform, so every item is tried on your own kart in 3D.
   ========================================================= */
const SHOP = { on: false, mode: 'shop', cat: 'body', filter: 'all', sel: {}, cards: [], built: false, pics: {}, picQ: [], coinShown: null, coinT: 0, coinFrom: 0, dev: false, devArm: 0, leaveArm: 0, modal: null, celeT: 0, celeItem: null };
GAR_VIEW.char = [-.42, .2, 5.2, 1.3];
const shopCat = k => SHOP_CATS.find(c => c.key === k) || SHOP_CATS[1];
const shopItemsOf = cat => SHOP_ITEMS.filter(it => it.cat === cat);
function shopList() {
  let L = shopItemsOf(SHOP.cat);
  if (SHOP.mode === 'inv') L = L.filter(it => invOwns(it.sid));
  if (SHOP.filter !== 'all') L = L.filter(it => it.rarity === SHOP.filter);
  if (SHOP.mode === 'shop') L = L.slice().sort((a, b) => a.price - b.price || RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity));
  else L = L.slice().sort((a, b) => shopEquipped(b) - shopEquipped(a));
  return L;
}
function openShop(cat, sid, mode) {
  if (disposed) return false;
  if (SHOP.on) { shopSetMode(mode || SHOP.mode, true); shopSetCat(cat || SHOP.cat, sid); return true; }
  if (GAR.open) return shopFromGarage(cat, sid, mode);
  if (CS.open) csClose();
  if (!canEditKart()) { toast('You can visit the shop between races.'); return false; }
  if (!openGarage()) return false;
  shopEnter(cat, sid, mode); return true;
}
function shopFromGarage(cat, sid, mode) {
  if (kartCfgKey(GAR.cfg) !== kartCfgKey(GAR.saved)) {
    if (!SHOP.leaveArm) { SHOP.leaveArm = 1; $('gShop').textContent = 'Leave changes? Tap again'; toast('Your kart has changes that are not saved. Tap Confirm to keep them, or tap again to open the Shop without them.'); SFX.play('block', .4); return false; }
  }
  shopEnter(cat || (KART_SLOTS.some(s => s.key === GAR.tab) ? GAR.tab : 'body'), sid, mode); return true;
}
function shopEnter(cat, sid, mode) {
  SHOP.on = true; SHOP.leaveArm = 0; $('gShop').textContent = 'Shop';
  GAR.saved = { ...myKart }; GAR.cfg = applyKart({ ...myKart }); GAR.fx.length = 0;
  $('gSide').hidden = true; $('shopSide').hidden = false; $('garage').classList.add('shopmode'); document.body.classList.add('shopopen');
  $('gStage').setAttribute('aria-label', '3D preview: the item you pick is tried on your kart on the turning platform. Drag to spin it, scroll or pinch to zoom.');
  shopBuildUI();
  SHOP.coinShown = wallet().coins; shopCoinsPaint(SHOP.coinShown);
  $('shDev').hidden = !(SHOP_CONFIG.devTools && SHOP.dev);
  shopSetMode(mode || 'shop', true); shopSetCat(cat || SHOP.cat || 'body', sid, true);
  setTimeout(() => { if (!SHOP.on) return; const b = SHOP.cards.find(c => c.classList.contains('sel')) || SHOP.cards[0]; if (b) b.focus({ preventScroll: true }); }, 40);
}
function shopLeave() { // the shop screen closes; the garage itself stays open (or closes right after)
  if (!SHOP.on) return;
  SHOP.on = false; shopModalClose(); shopCeleHide(); stopConfetti();
  shopShowChar(myCharId); GAR.saved = { ...myKart }; GAR.cfg = applyKart({ ...myKart }); $('gGrid').dataset.slot = '';
  $('gSide').hidden = false; $('shopSide').hidden = true; $('garage').classList.remove('shopmode'); document.body.classList.remove('shopopen');
  $('gStage').setAttribute('aria-label', '3D view of your kart on the turning platform. Drag to spin it, scroll or pinch to zoom, or use the arrow keys.');
}
function shopToGarage() {
  shopLeave();
  garTab(KART_SLOTS.some(s => s.key === SHOP.cat) ? SHOP.cat : 'body'); garRender();
}
function shopClose() { garClose(false); }
function shopEscape() {
  if (SHOP.modal) { shopModalClose(); return true; }
  if (!$('shCele').hidden) { shopCeleHide(); return true; }
  return false;
}

/* ---------- panel ---------- */
function shopBuildUI() {
  if (SHOP.built) return; SHOP.built = true;
  const cats = $('shCats'); cats.innerHTML = '';
  for (const c of SHOP_CATS) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.c = c.key; b.setAttribute('role', 'tab');
    b.innerHTML = '<span>' + esc(c.name) + '</span><small></small>'; b.onclick = () => shopSetCat(c.key); cats.appendChild(b);
  }
  const fl = $('shFilter'); fl.innerHTML = '';
  for (const r of ['all', ...RARITY_ORDER]) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.r = r; b.className = 'r-' + r; b.textContent = r === 'all' ? 'All' : RARITY[r].name;
    b.onclick = () => { SHOP.filter = r; SFX.play('tick', .5); shopRender(true); }; fl.appendChild(b);
  }
}
function shopSetMode(m, quiet) {
  SHOP.mode = m === 'inv' ? 'inv' : 'shop';
  $('shTitle').textContent = SHOP.mode === 'inv' ? 'Inventory' : 'Pino Shop';
  $('shSub').textContent = SHOP.mode === 'inv' ? 'Everything you own. Tap an item, then Equip.' : 'Unlock racers and kart parts with Practice Coins.';
  for (const [id, v] of [['shModeShop', 'shop'], ['shModeInv', 'inv']]) { const b = $(id); b.classList.toggle('on', SHOP.mode === v); b.setAttribute('aria-selected', SHOP.mode === v); }
  if (!quiet) SFX.play('tick', .6);
  if (SHOP.on && !quiet) shopRender(true);
}
function shopSetCat(cat, sid, quiet) {
  const c = shopCat(cat); SHOP.cat = c.key;
  const pick = sid && SHOP_ITEM[sid] && SHOP_ITEM[sid].cat === c.key ? sid : SHOP.sel[c.key] && SHOP_ITEM[SHOP.sel[c.key]] ? SHOP.sel[c.key] : (shopItemsOf(c.key).find(shopEquipped) || shopItemsOf(c.key)[0]).sid;
  if (sid && SHOP_ITEM[sid] && SHOP.filter !== 'all' && SHOP_ITEM[sid].rarity !== SHOP.filter) SHOP.filter = 'all';
  if (sid && SHOP.mode === 'inv' && !invOwns(sid)) shopSetMode('shop', true);
  SHOP.sel[c.key] = pick;
  const v = GAR_VIEW[c.slot || 'char']; GAR.goal = { yaw: v[0], pitch: v[1], dist: v[2], ty: v[3] }; GAR.focus = 1.2; GAR.vy = 0; GAR.idle = 0;
  if (!quiet) SFX.play('tick', .6);
  shopRender(true); shopPreview(SHOP_ITEM[pick], quiet);
}
function shopSelect(sid) {
  const it = SHOP_ITEM[sid]; if (!it) return;
  if (SHOP.sel[it.cat] === sid) { shopInfo(); return; }
  SHOP.sel[it.cat] = sid; shopRefresh(); shopPreview(it);
}
// try the item on: your equipped kart and racer, with this one item swapped in
function shopPreview(it, quiet) {
  if (!it || !SHOP.on) return;
  if (it.cat === 'char') {
    if (kartCfgKey(GAR.cfg) !== kartCfgKey(myKart)) GAR.cfg = applyKart({ ...myKart });
    const fresh = !myChar || myChar.id !== it.ref; shopShowChar(it.ref);
    if (myChar && (fresh || !quiet)) charPlay(myChar, 'wave');
    if (!quiet) SFX.play('pick', .5);
  } else {
    shopShowChar(myCharId);
    const next = kartCfg({ ...myKart, [it.slot]: it.ref });
    if (kartCfgKey(next) !== kartCfgKey(GAR.cfg)) { if (quiet) GAR.cfg = applyKart(next); else garSet(next, it.slot); }
    else if (!quiet) SFX.play('pick', .4);
    if (it.slot === 'exhaust' && !quiet) GK.demo = 1.8;
  }
  GAR.focus = Math.max(GAR.focus, .9);
  shopStageLabel(it); shopInfo();
}
function shopStageLabel(it) {
  $('gName').textContent = it.name;
  const c = shopCat(it.cat);
  $('gTag').textContent = (shopEquipped(it) ? 'Equipped' : invOwns(it.sid) ? 'Owned' : 'Trying on') + ' · ' + RARITY[it.rarity].name + ' ' + c.one;
}
function shopRender(rebuild) {
  if (!SHOP.built) return;
  for (const b of $('shCats').children) {
    const k = b.dataset.c, all = shopItemsOf(k), own = all.filter(it => invOwns(it.sid)).length, onT = k === SHOP.cat;
    b.classList.toggle('on', onT); b.setAttribute('aria-selected', onT);
    b.querySelector('small').textContent = SHOP.mode === 'inv' ? own : own + '/' + all.length;
  }
  for (const b of $('shFilter').children) { const onF = b.dataset.r === SHOP.filter; b.classList.toggle('on', onF); b.setAttribute('aria-pressed', onF); }
  const grid = $('shGrid'), L = shopList(), key = SHOP.mode + '|' + SHOP.cat + '|' + SHOP.filter + '|' + L.map(it => it.sid).join(',');
  if (rebuild || grid.dataset.key !== key) {
    grid.dataset.key = key; grid.innerHTML = ''; grid.className = 'shgrid c-' + SHOP.cat;
    SHOP.cards = L.map((it, k) => { const c = shopCard(it, k); grid.appendChild(c); return c; });
    if (!L.length) {
      const e = document.createElement('p'); e.className = 'shempty';
      e.textContent = SHOP.mode === 'inv' ? (SHOP.filter === 'all' ? 'Nothing here yet.' : 'You have no ' + RARITY[SHOP.filter].name + ' items here yet.') + ' Visit the shop to unlock more.' : 'No ' + RARITY[SHOP.filter].name + ' items in this category.';
      grid.appendChild(e);
    }
  }
  shopRefresh();
}
function shopCard(it, k) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'shcard r-' + it.rarity; b.dataset.id = it.sid; b.setAttribute('role', 'option'); b.style.setProperty('--i', Math.min(k, 14));
  b.innerHTML = '<canvas width="120" height="120" aria-hidden="true"></canvas><b>' + esc(it.name) + '</b><em>' + RARITY[it.rarity].name + '</em><span class="tag"></span>';
  b.onclick = () => shopSelect(it.sid);
  b.ondblclick = () => { shopSelect(it.sid); shopAction(); };
  shopThumb(it, b.querySelector('canvas'));
  return b;
}
function shopRefresh() {
  const bal = wallet().coins, sel = SHOP.sel[SHOP.cat];
  for (const b of SHOP.cards) {
    const it = SHOP_ITEM[b.dataset.id], own = invOwns(it.sid), eq = shopEquipped(it), on = it.sid === sel;
    b.classList.toggle('owned', own); b.classList.toggle('eq', eq); b.classList.toggle('sel', on); b.classList.toggle('poor', !own && it.price > bal);
    b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
    const tag = eq ? '<span class="t-eq">✓ Equipped</span>' : own ? '<span class="t-own">Owned</span>' : '<span class="t-pr"><i class="coin" aria-hidden="true"></i>' + coinStr(it.price) + '</span>';
    const tg = b.querySelector('.tag'); if (tg.dataset.v !== tag) { tg.innerHTML = tag; tg.dataset.v = tag; }
    b.setAttribute('aria-label', it.name + ', ' + RARITY[it.rarity].name + ', ' + (eq ? 'equipped' : own ? 'owned' : coinStr(it.price) + ' ' + coinWord(it.price)));
  }
  shopInfo();
}
function shopInfo() {
  const it = SHOP_ITEM[SHOP.sel[SHOP.cat]]; if (!it) return;
  const own = invOwns(it.sid), eq = shopEquipped(it), bal = wallet().coins, c = shopCat(it.cat);
  let sub = '', extra = '';
  if (it.cat === 'char') sub = CHAR_BY[it.ref].tag;
  else if (it.slot === 'body') {
    sub = it.part.tag; const st = it.part.stats, base = kartBody(myKart).stats;
    extra = '<div class="shstats">' + KART_STAT_KEYS.map(k => { const d = st[k] - base[k]; return '<div><span>' + KART_STAT_NAMES[k] + '</span><i>' + [...Array(10)].map((_, j) => '<u class="' + (j < st[k] ? 'f' : '') + '"></u>').join('') + '</i><b class="' + (d > 0 ? 'up' : d < 0 ? 'dn' : '') + '">' + (d ? (d > 0 ? '+' : '−') + Math.abs(d) : st[k]) + '</b></div>'; }).join('') + '</div>';
  } else if (it.slot === 'paint') sub = (PAINT_FINISH[it.part.finish] || PAINT_FINISH.gloss).name + ' finish, with its own trim colour';
  else if (it.ref === 'spoiler-none' || it.ref === 'decal-none' || it.ref === 'glow-off') sub = 'Keep your kart plain';
  else sub = 'Just for looks: it never changes speed';
  let status;
  if (eq) status = it.cat === 'char' ? 'You are racing as ' + it.name + '.' : 'On your kart now.';
  else if (own) status = (INV.kept.has(it.sid) ? 'Yours from before the shop opened. ' : shopStarter(it) ? 'Free starter item. ' : 'You own this. ') + 'Equip it any time for free.';
  else if (it.price <= bal) status = 'Costs ' + coinStr(it.price) + ' ' + coinWord(it.price) + '. You will have ' + coinStr(bal - it.price) + ' left.';
  else status = 'Costs ' + coinStr(it.price) + ' ' + coinWord(it.price) + '. You need ' + coinStr(it.price - bal) + ' more. Win races to earn Practice Coins.';
  $('shInfo').innerHTML = '<div class="shih"><b>' + esc(it.name) + '</b><em class="r-' + it.rarity + '">' + RARITY[it.rarity].name + '</em></div><small>' + esc(c.name) + ' · ' + esc(sub) + '</small>' + extra + '<p>' + esc(status) + '</p>';
  const a = $('shAction'); a.className = 'go'; a.disabled = false;
  if (eq) { a.innerHTML = '✓ Equipped'; a.classList.add('done'); }
  else if (own) a.innerHTML = 'Equip';
  else { a.innerHTML = 'Buy · <i class="coin" aria-hidden="true"></i>' + coinStr(it.price); if (it.price > bal) a.classList.add('poor'); }
  a.setAttribute('aria-label', eq ? it.name + ' is equipped' : own ? 'Equip ' + it.name : 'Buy ' + it.name + ' for ' + coinStr(it.price) + ' ' + coinWord(it.price));
  shopStageLabel(it);
}
function shopAction() {
  const it = SHOP_ITEM[SHOP.sel[SHOP.cat]]; if (!it || SHOP.modal) return;
  if (shopEquipped(it)) { SFX.play('tick', .4); return; }
  if (invOwns(it.sid)) { shopDoEquip(it); return; }
  if (it.price > wallet().coins) shopNotEnough(it); else shopAskBuy(it);
}
function shopDoEquip(it) {
  const r = shopEquip(it.sid);
  if (!r.ok) { toast(r.reason === 'locked' ? it.name + ' is not in your inventory yet.' : 'You can change items between races.'); SFX.play('block', .5); return; }
  SFX.play('select'); if (it.cat === 'char' && myChar) charPlay(myChar, 'celebrate');
  toast(it.cat === 'char' ? 'You are racing as ' + it.name + '!' : it.name + ' is on your kart!' + (r.unsaved ? ' This browser could not save it.' : ''));
  shopRender();
}

/* ---------- purchase confirmation, not enough coins, celebration ---------- */
function shopModalOpen(kind, it) {
  SHOP.modal = { kind, it };
  const m = $('shModal'), bal = wallet().coins;
  m.className = 'shmodal ' + kind + ' r-' + it.rarity; m.hidden = false;
  shopThumb(it, $('shmPic'));
  if (kind === 'buy') {
    $('shmT').textContent = 'Buy ' + it.name + '?';
    $('shmD').textContent = RARITY[it.rarity].name + ' ' + shopCat(it.cat).one + '. You can equip it as often as you like after you buy it.';
    $('shmRow').innerHTML = '<div><span>Price</span><b><i class="coin" aria-hidden="true"></i>' + coinStr(it.price) + '</b></div><div><span>You have</span><b>' + coinStr(bal) + '</b></div><div><span>After</span><b>' + coinStr(bal - it.price) + '</b></div>';
    $('shmNo').hidden = false; $('shmNo').textContent = 'Cancel'; $('shmYes').textContent = 'Buy for ' + coinStr(it.price); $('shmYes').disabled = false;
  } else {
    $('shmT').textContent = 'Not enough Practice Coins';
    $('shmD').textContent = it.name + ' costs ' + coinStr(it.price) + '. You have ' + coinStr(bal) + ', so you need ' + coinStr(it.price - bal) + ' more. Win races, Grand Prix cups and Time Trials to earn Practice Coins.';
    $('shmRow').innerHTML = '<div><span>Price</span><b><i class="coin" aria-hidden="true"></i>' + coinStr(it.price) + '</b></div><div><span>You have</span><b>' + coinStr(bal) + '</b></div><div class="need"><span>Still needed</span><b>' + coinStr(it.price - bal) + '</b></div>';
    $('shmNo').hidden = true; $('shmYes').textContent = 'OK'; $('shmYes').disabled = false;
  }
  setTimeout(() => { if (SHOP.modal) $('shmYes').focus({ preventScroll: true }); }, 30);
}
function shopModalClose() { SHOP.modal = null; const m = $('shModal'); if (m) m.hidden = true; }
function shopAskBuy(it) { SFX.play('tick', .6); shopModalOpen('buy', it); }
function shopNotEnough(it) {
  SFX.play('nope'); shopModalOpen('funds', it);
  const c = $('shCoins'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake');
}
async function shopConfirmBuy() {
  const M = SHOP.modal; if (!M) return;
  if (M.kind !== 'buy') { shopModalClose(); return; }
  $('shmYes').disabled = true; $('shmNo').disabled = true;
  const r = await shopBuy(M.it.sid);
  $('shmNo').disabled = false; shopModalClose();
  if (r.ok) shopCelebrate(M.it);
  else if (r.reason === 'funds') shopNotEnough(M.it);
  else { toast(r.reason === 'owned' ? 'You already own ' + M.it.name + '.' : r.reason === 'busy' ? 'One purchase at a time, please.' : r.reason === 'save' ? 'This browser could not save the purchase, so no coins were taken.' : 'The purchase did not go through. No coins were taken.'); SFX.play('block', .5); }
  shopRender();
}
function shopCelebrate(it) {
  SHOP.celeItem = it; SHOP.celeT = 5.5;
  const el = $('shCele'); el.className = 'shcele r-' + it.rarity; el.hidden = false;
  $('shCeleT').textContent = it.rarity === 'legendary' ? 'Legendary unlock!' : 'Unlocked!';
  $('shCeleS').textContent = it.name;
  $('shCeleEquip').hidden = false; $('shCeleEquip').textContent = it.cat === 'char' ? 'Race as ' + it.name : 'Equip now';
  SFX.play('buy'); if (it.rarity === 'epic' || it.rarity === 'legendary') setTimeout(() => SFX.play('fanfare', .8), 380);
  startConfetti({ common: .5, rare: .7, epic: .9, legendary: 1.3 }[it.rarity] || .6);
  GAR.ringFlash = 1;
  GAR.fx.push({ t: 0, dur: .7, fn: f => { kart.position.y = Math.sin(f * Math.PI) * .55; } });
  if (myChar) charPlay(myChar, 'celebrate');
  SHOP.coinFrom = SHOP.coinShown; SHOP.coinT = 0;
  setTimeout(() => { if (!$('shCele').hidden) $('shCeleEquip').focus({ preventScroll: true }); }, 60);
}
function shopCeleHide() { SHOP.celeT = 0; const el = $('shCele'); if (el) el.hidden = true; }

/* ---------- coins ---------- */
function shopCoinsPaint(n) { const e = $('shCoinNum'); if (e) e.textContent = coinStr(n); }
function shopCoinsChanged() {
  const n = wallet().coins, b = $('shBtnCoins'); if (b) b.textContent = coinStr(n);
  if (SHOP.on && SHOP.coinShown !== n) { SHOP.coinFrom = SHOP.coinShown; SHOP.coinT = 0; }
}
function shopDev(action) {
  if (!SHOP_CONFIG.devTools) return;
  if (action === 'reset') {
    if (!SHOP.devArm) { SHOP.devArm = 1; $('shDevReset').textContent = 'Tap again to remove all shop purchases'; return; }
    SHOP.devArm = 0; $('shDevReset').textContent = 'Remove shop purchases';
    INV.owned.clear(); INV.pending = null; INV.log.push({ note: 'developer removed purchases', at: new Date().toISOString() }); invSave();
    const fixed = shopEnforceEquip(); GAR.saved = { ...myKart }; GAR.cfg = applyKart({ ...myKart }); shopShowChar(myCharId);
    toast('Shop purchases removed (developer tool).' + (fixed.length ? ' Starter items are back on.' : ''));
  } else {
    const cr = coinsRaw(), cur = Math.max(0, Math.floor(+cr.coins || 0)), dev = Math.max(0, Math.floor(+cr.dev || 0));
    const add = action === 'zero' ? -cur : Math.max(0, Math.floor(+action || 0));
    PracticeStore.write('coins.v1', { ...cr, coins: Math.max(0, cur + add), dev: dev + Math.max(0, add) });
    SFX.play(add > 0 ? 'coin' : 'tick');
  }
  shopCoinsChanged(); shopDevNote(); shopRender(); if (SHOP.on) shopPreview(SHOP_ITEM[SHOP.sel[SHOP.cat]], true);
}
function shopDevNote() { const d = Math.max(0, Math.floor(+coinsRaw().dev || 0)); $('shDevNote').textContent = 'Developer coins added on this device so far: ' + coinStr(d) + '. Students will not see these tools.'; }
function shopDevToggle() {
  if (!SHOP_CONFIG.devTools) return;
  SHOP.dev = !SHOP.dev; $('shDev').hidden = !SHOP.dev; if (SHOP.dev) { $('shDev').open = true; shopDevNote(); }
  toast(SHOP.dev ? 'Developer tools on (testing only)' : 'Developer tools off');
}

/* ---------- small pictures for the cards ---------- */
const shopRC = r => ({ common: '#e9edf5', rare: '#dbe8ff', epic: '#ece0ff', legendary: '#fff0c6' }[r] || '#eef1f6');
function shopPaintCv(cv, pic) { const g = cv.getContext && cv.getContext('2d'); if (!g || !pic) return; g.clearRect(0, 0, cv.width, cv.height); g.drawImage(pic, 0, 0, cv.width, cv.height); }
function shopThumb(it, cv) {
  cv.dataset.sid = it.sid;
  if (it.cat === 'char') {
    const p = CS.pics[it.ref]; if (p) { shopPaintCv(cv, p); return; }
    shopBlank(cv, it); if (!CS.queue.includes(it.ref)) CS.queue.push(it.ref); return;
  }
  if (SHOP.pics[it.sid]) { shopPaintCv(cv, SHOP.pics[it.sid]); return; }
  if (it.slot === 'body') { shopBlank(cv, it); if (!SHOP.picQ.includes(it.sid)) SHOP.picQ.push(it.sid); return; }
  const pic = document.createElement('canvas'); pic.width = pic.height = 160;
  const g = pic.getContext('2d'); if (g) shopIcon(g, it, 160);
  SHOP.pics[it.sid] = pic; shopPaintCv(cv, pic);
}
function shopBlank(cv, it) { const g = cv.getContext && cv.getContext('2d'); if (!g) return; g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = shopRC(it.rarity); g.fillRect(0, 0, cv.width, cv.height); }
function shopRepaint(sid) { for (const cv of document.querySelectorAll('canvas[data-sid="' + sid + '"]')) shopThumb(SHOP_ITEM[sid], cv); }
function shopIcon(g, it, S) {
  const p = it.part, c = S / 2, myPaint = KART_ITEM[myKart.paint];
  g.fillStyle = shopRC(it.rarity); g.fillRect(0, 0, S, S); g.lineJoin = g.lineCap = 'round';
  if (it.slot === 'paint') {
    const gr = g.createRadialGradient(c * .75, c * .7, 4, c, c, c * .72); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.18, p.hex); gr.addColorStop(1, p.hex);
    g.fillStyle = p.trim; g.beginPath(); g.arc(c, c, c * .74, 0, TAU); g.fill();
    g.fillStyle = gr; g.beginPath(); g.arc(c, c, c * .6, 0, TAU); g.fill();
    if (p.finish === 'metallic' || p.finish === 'pearl') { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 6; g.beginPath(); g.arc(c, c, c * .44, -2.6, -1.4); g.stroke(); }
    if (p.finish === 'matte') { g.fillStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.arc(c, c, c * .6, 0, TAU); g.fill(); }
  } else if (it.slot === 'glow') {
    if (p.col) { const gr = g.createRadialGradient(c, c * 1.25, 4, c, c * 1.25, c * .9); gr.addColorStop(0, p.col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = '#2a2f3d'; g.fillRect(0, 0, S, S); g.fillStyle = gr; g.fillRect(0, 0, S, S); }
    g.fillStyle = myPaint.hex; rp(g, S * .16, S * .38, S * .68, S * .24, 14); g.fill();
    g.fillStyle = '#2a2f3d'; for (const x of [.3, .7]) { g.beginPath(); g.arc(S * x, S * .64, S * .1, 0, TAU); g.fill(); }
    if (!p.col) shopNone(g, S);
  } else if (it.slot === 'exhaust') {
    const outer = p.outer === 'rainbow' ? null : p.outer;
    g.fillStyle = '#9aa3b5'; rp(g, S * .08, S * .42, S * .3, S * .16, 6); g.fill();
    const fl = (len, w, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(S * .36, c - w); g.quadraticCurveTo(S * .36 + len * .6, c - w * 1.3, S * .36 + len, c); g.quadraticCurveTo(S * .36 + len * .6, c + w * 1.3, S * .36, c + w); g.closePath(); g.fill(); };
    if (outer) fl(S * .56, S * .17, outer); else { const lg = g.createLinearGradient(S * .36, 0, S * .92, 0); ['#ff5a36', '#ffd23f', '#22b35e', '#2f7bff', '#8a4dff'].forEach((x, k) => lg.addColorStop(k / 4, x)); fl(S * .56, S * .17, lg); }
    fl(S * .32, S * .08, p.inner);
    if (p.sparks) { g.fillStyle = p.sparks; for (const [x, y] of [[.78, .3], [.86, .62], [.66, .72], [.92, .44]]) { g.beginPath(); g.arc(S * x, S * y, S * .025, 0, TAU); g.fill(); } }
  } else if (it.slot === 'decal') {
    g.fillStyle = myPaint.hex; rp(g, S * .08, S * .22, S * .84, S * .56, 22); g.fill();
    if (it.ref === 'decal-none') shopNone(g, S);
    else { const tx = decalDraw(it.ref), img = tx.image; g.save(); rp(g, S * .08, S * .22, S * .84, S * .56, 22); g.clip(); g.drawImage(img, 0, 96, 512, 360, S * .08, S * .22, S * .84, S * .56); g.restore(); tx.dispose(); }
  } else if (it.slot === 'wheels') {
    const r = S * .38, id = it.ref.slice(6);
    g.fillStyle = '#2b2e33'; g.beginPath(); g.arc(c, c, r, 0, TAU); g.fill();
    if (id === 'monster' || id === 'offroad') { g.fillStyle = '#3a3e46'; for (let k = 0; k < 16; k++) { const a = k * TAU / 16; g.beginPath(); g.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, S * .035, 0, TAU); g.fill(); } }
    if (id === 'retro') { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(c, c, r * .8, 0, TAU); g.fill(); }
    const rim = { neon: '#26305e', daisy: '#ffffff', turbine: '#c9d1dc', mesh: '#d8dde6', sport: '#e9edf3', star: '#ffd23f' }[id] || '#eef1f6';
    g.fillStyle = rim; g.beginPath(); g.arc(c, c, r * (id === 'retro' ? .56 : .66), 0, TAU); g.fill();
    g.strokeStyle = id === 'neon' ? '#38e1ff' : '#8a93a6'; g.lineWidth = id === 'mesh' ? 2 : 6;
    const n = { classic: 5, star: 5, sport: 10, monster: 6, retro: 0, mesh: 14, turbine: 8, neon: 0, daisy: 0, offroad: 6 }[id] ?? 5;
    for (let k = 0; k < n; k++) { const a = k * TAU / n; g.beginPath(); g.moveTo(c, c); if (id === 'turbine') g.quadraticCurveTo(c + Math.cos(a + .6) * r * .4, c + Math.sin(a + .6) * r * .4, c + Math.cos(a) * r * .6, c + Math.sin(a) * r * .6); else g.lineTo(c + Math.cos(a) * r * .6, c + Math.sin(a) * r * .6); g.stroke(); }
    if (id === 'star') { g.fillStyle = '#ff7a2e'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr2 = k % 2 ? r * .22 : r * .5; g.lineTo(c + Math.cos(a) * rr2, c + Math.sin(a) * rr2); } g.fill(); }
    if (id === 'daisy') { g.fillStyle = '#ffb3cf'; for (let k = 0; k < 6; k++) { const a = k * TAU / 6; g.beginPath(); g.ellipse(c + Math.cos(a) * r * .32, c + Math.sin(a) * r * .32, r * .2, r * .12, a, 0, TAU); g.fill(); } }
    if (id === 'neon') { g.strokeStyle = '#38e1ff'; g.lineWidth = 7; g.beginPath(); g.arc(c, c, r * .5, 0, TAU); g.stroke(); }
    g.fillStyle = '#ffc531'; g.beginPath(); g.arc(c, c, r * .14, 0, TAU); g.fill();
  } else if (it.slot === 'spoiler') {
    const body = () => { g.fillStyle = myPaint.hex; rp(g, S * .12, S * .55, S * .76, S * .2, 12); g.fill(); g.fillStyle = '#2b2e33'; for (const x of [.28, .72]) { g.beginPath(); g.arc(S * x, S * .76, S * .09, 0, TAU); g.fill(); } };
    body(); g.fillStyle = '#2a2f3d'; g.strokeStyle = '#2a2f3d'; g.lineWidth = 6;
    const id = it.ref.slice(8);
    if (id === 'none') shopNone(g, S);
    else if (id === 'classic') { g.beginPath(); g.moveTo(S * .2, S * .56); g.lineTo(S * .24, S * .38); g.stroke(); rp(g, S * .1, S * .32, S * .3, S * .08, 4); g.fill(); }
    else if (id === 'duck') { g.fillStyle = myPaint.hex; g.beginPath(); g.moveTo(S * .12, S * .58); g.quadraticCurveTo(S * .14, S * .44, S * .3, S * .5); g.lineTo(S * .3, S * .58); g.fill(); }
    else if (id === 'gt') { for (const x of [.2, .3]) { g.beginPath(); g.moveTo(S * x, S * .56); g.lineTo(S * x, S * .26); g.stroke(); } rp(g, S * .06, S * .2, S * .4, S * .09, 4); g.fill(); }
    else if (id === 'twin') { g.beginPath(); g.moveTo(S * .22, S * .56); g.lineTo(S * .22, S * .24); g.stroke(); rp(g, S * .08, S * .36, S * .32, S * .07, 4); g.fill(); rp(g, S * .08, S * .2, S * .32, S * .07, 4); g.fill(); }
    else if (id === 'fin') { g.beginPath(); g.moveTo(S * .14, S * .56); g.quadraticCurveTo(S * .2, S * .26, S * .42, S * .3); g.lineTo(S * .44, S * .56); g.fill(); }
  }
  // rarity sparkle in the corner
  if (it.rarity === 'epic' || it.rarity === 'legendary') { g.fillStyle = it.rarity === 'legendary' ? '#f0a400' : '#8a4dff'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = -Math.PI / 2 + k * Math.PI / 4, rr2 = k % 2 ? S * .02 : S * .065; g.lineTo(S * .86 + Math.cos(a) * rr2, S * .14 + Math.sin(a) * rr2); } g.fill(); }
}
function shopNone(g, S) { g.strokeStyle = 'rgba(42,47,61,.55)'; g.lineWidth = 7; g.beginPath(); g.arc(S / 2, S / 2, S * .3, 0, TAU); g.moveTo(S * .29, S * .71); g.lineTo(S * .71, S * .29); g.stroke(); }
// a 3D picture of a kart body in its own colours (drawn in the bottom-left corner, copied, then painted over)
function shopBodyPic(sid) {
  const body = KART_ITEM[sid]; if (!body || !renderer.getContext) return null;
  const had = new Set(KTS.keys()), T0 = kartTemplate({ body: sid, spoiler: body.look.spoiler }), pt = KART_ITEM[body.look.paint];
  const pal = T0.roles.map(k => k === 'tire' ? new THREE.Color('#2e313c') : k === 'rim' ? new THREE.Color('#eef1f6') : k === MAT.accent ? new THREE.Color(pt.trim) : k === KT_NEON ? new THREE.Color('#5ee6ff') : k && k.color ? k.color.clone() : new THREE.Color('#ffffff'));
  const own = [], geo = part => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', part.g.attributes.position); g.setAttribute('normal', part.g.attributes.normal);
    if (part.rid) { const a = new Float32Array(part.rid.length * 3); for (let k = 0; k < part.rid.length; k++) { const c = pal[part.rid[k]]; a[k * 3] = c.r; a[k * 3 + 1] = c.g; a[k * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    g.boundingSphere = part.g.boundingSphere; own.push(g); return g;
  };
  const fin = PAINT_FINISH[pt.finish] || PAINT_FINISH.gloss;
  const mats = [std(pt.hex, { roughness: fin.roughness, metalness: fin.metalness }), std('#ffffff', { vertexColors: true, roughness: .55, metalness: .05 }), std('#ffffff', { vertexColors: true, roughness: .18, metalness: .9 }), new THREE.MeshBasicMaterial({ vertexColors: true })];
  const sc = new THREE.Scene(), grp = new THREE.Group(); sc.add(grp); sc.background = new THREE.Color(shopRC(body.rarity));
  [T0.paint, T0.rest, T0.metal, T0.glow].forEach((p, k) => grp.add(new THREE.Mesh(geo(p), mats[k])));
  const WF = T0.body.wf, WR = T0.body.wr, wf = geo(T0.wheelF);
  for (const x of [WF[0], -WF[0]]) { const m = new THREE.Mesh(wf, mats[1]); m.position.set(x, WF[1], WF[2]); grp.add(m); }
  { const m = new THREE.Mesh(geo(T0.wheelR), mats[1]); m.position.set(0, WR[1], WR[2]); grp.add(m); }
  grp.rotation.y = -.75;
  const hemi = new THREE.HemisphereLight('#ffffff', '#8090b0', 1.8), key = new THREE.DirectionalLight('#ffffff', 2.2); key.position.set(4, 6, 5); sc.add(hemi, key);
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 40); cam.position.set(0, 2.5, 8.2); cam.lookAt(0, .75, 0);
  const pr = renderer.getPixelRatio(), cnv = renderer.domElement, px = Math.round(KPIC * pr);
  renderer.setScissorTest(true); renderer.setViewport(0, 0, KPIC, KPIC); renderer.setScissor(0, 0, KPIC, KPIC);
  renderer.render(sc, cam);
  const pic = document.createElement('canvas'); pic.width = pic.height = 160;
  const g = pic.getContext('2d'); if (g && cnv.height) g.drawImage(cnv, 0, cnv.height - px, px, px, 0, 0, 160, 160);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight);
  for (const x of own) x.dispose(); for (const m of mats) m.dispose(); hemi.dispose(); key.dispose();
  if (!had.has(T0.key)) { for (const v of [T0.paint, T0.rest, T0.metal, T0.glow, T0.wheelF, T0.wheelR, T0.farPaint, T0.farRest]) v.g.dispose(); KTS.delete(T0.key); if (KT === T0) KT = null; }
  return pic;
}

/* ---------- every frame while the shop is open ---------- */
function shopPre() { // before the workshop is drawn: one small picture per frame
  if (CS.queue.length) { const id = CS.queue[0]; csPortraitStep(); if (CS.pics[id]) shopRepaint(charSid(id)); return; }
  if (SHOP.picQ.length) { const sid = SHOP.picQ.shift(); const pic = shopBodyPic(sid); if (pic) { SHOP.pics[sid] = pic; shopRepaint(sid); } }
}
function shopPost(dt) {
  updateConfetti(dt);
  const target = wallet().coins;
  if (SHOP.coinShown !== target) {
    SHOP.coinT = Math.min(1, SHOP.coinT + dt / .9); const f = 1 - (1 - SHOP.coinT) ** 3;
    SHOP.coinShown = SHOP.coinT >= 1 ? target : Math.round(SHOP.coinFrom + (target - SHOP.coinFrom) * f);
    shopCoinsPaint(SHOP.coinShown); $('shCoins').classList.toggle('roll', SHOP.coinT < 1);
  }
  if (SHOP.celeT > 0 && (SHOP.celeT -= dt) <= 0) shopCeleHide();
}

/* ---------- wiring ---------- */
on($('shAction'), 'click', shopAction);
on($('shModeShop'), 'click', () => shopSetMode('shop'));
on($('shModeInv'), 'click', () => shopSetMode('inv'));
on($('shToGarage'), 'click', shopToGarage);
on($('shBack'), 'click', shopClose);
on($('shmYes'), 'click', shopConfirmBuy);
on($('shmNo'), 'click', shopModalClose);
on($('shCeleEquip'), 'click', () => { const it = SHOP.celeItem; shopCeleHide(); if (it) { SHOP.sel[it.cat] = it.sid; shopDoEquip(it); } });
on($('shCeleClose'), 'click', shopCeleHide);
on($('gShop'), 'click', () => shopFromGarage());
for (const [id, m] of [['shBtn', 'shop'], ['mmShop', 'shop'], ['mmInv', 'inv']]) { const b = $(id); if (b) on(b, 'click', () => openShop(null, null, m)); }
for (const [id, v] of [['shDev100', 100], ['shDev1k', 1000], ['shDev10k', 10000]]) on($(id), 'click', () => shopDev(v));
on($('shDevZero'), 'click', () => shopDev('zero'));
on($('shDevReset'), 'click', () => shopDev('reset'));
{ let taps = 0, tapT = 0; on($('shTitle'), 'click', () => { const n = performance.now(); taps = n - tapT < 600 ? taps + 1 : 1; tapT = n; if (taps >= 5) { taps = 0; shopDevToggle(); } }); }
on(window, 'keydown', e => {
  if (!SHOP.on) return;
  if (e.code === 'KeyD' && e.shiftKey && !e.repeat) { e.preventDefault(); shopDevToggle(); return; }
  if (SHOP.modal) { if (e.code === 'Tab') { const a = [$('shmNo'), $('shmYes')].filter(b => !b.hidden), i = a.indexOf(document.activeElement); e.preventDefault(); a[(i + (e.shiftKey ? a.length - 1 : 1)) % a.length].focus(); } return; }
  const tg = e.target;
  if (tg && tg.classList && tg.classList.contains('shcard') && /^Arrow/.test(e.code)) {
    e.preventDefault();
    const i = SHOP.cards.indexOf(tg), cols = Math.max(1, Math.round($('shGrid').clientWidth / Math.max(1, tg.offsetWidth + 8)));
    const n = e.code === 'ArrowRight' ? i + 1 : e.code === 'ArrowLeft' ? i - 1 : e.code === 'ArrowDown' ? i + cols : i - cols;
    const c = SHOP.cards[Math.max(0, Math.min(SHOP.cards.length - 1, n))]; if (c) { c.focus(); shopSelect(c.dataset.id); }
  } else if (tg && tg.parentNode === $('shCats') && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
    e.preventDefault(); const L = [...$('shCats').children], i = L.indexOf(tg), n = L[(i + (e.code === 'ArrowRight' ? 1 : L.length - 1)) % L.length]; n.focus(); shopSetCat(n.dataset.c);
  }
}, true); // capture phase: the garage's own capture listener stops propagation
on(window, 'keydown', e => { if (!GAR.open && !CS.open && e.code === 'KeyB' && !e.repeat && !(e.target && e.target.closest && e.target.closest('input,textarea')) && canEditKart()) { e.preventDefault(); openShop(null, null, 'shop'); } });
if (SHOP_CONFIG.devTools && /[?&#](dev=1|pinodev)\b/i.test(String((typeof location !== 'undefined' && (location.search + location.hash)) || ''))) SHOP.dev = true;

// load: anything equipped must be in the inventory (only possible if the saved data was edited by hand)
{
  const fixed = shopEnforceEquip();
  if (fixed.length) setTimeout(() => toast(fixed.join(', ') + (fixed.length === 1 ? ' is' : ' are') + ' not in your inventory, so the starter item is back on.'), 1600);
  if (INV.recovered === 'undone') setTimeout(() => toast('A purchase was interrupted before coins were taken, so it was undone.'), 2400);
}
shopCoinsChanged();
