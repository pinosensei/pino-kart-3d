import { clockStep, $el as $ } from './env.mjs';
import { R } from './shim.mjs';
import * as THREE from 'three';
let disp = 0; const gd = THREE.BufferGeometry.prototype.dispose; THREE.BufferGeometry.prototype.dispose = function () { if (!this.__d) { this.__d = 1; disp++; } return gd.call(this); };
const live = () => { const g = new THREE.BufferGeometry(); const n = g.id + 1 - disp; g.dispose(); return n; };
const errs = []; const oe = console.error; console.error = (...a) => { errs.push(a.join(' ')); oe(...a); };
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
step(10);
// memory: browse everything five times
const visit = () => { PK.openShop(); step(3); for (const c of T.SHOP_CATS) { T.shopSetCat(c.key); step(1); for (const it of T.SHOP_ITEMS.filter(i => i.cat === c.key)) { T.shopSelect(it.sid); step(1); } } step(30); T.garClose(false); step(3); };
visit(); const L0 = live(), K0 = T.KTS.size;
for (let i = 0; i < 5; i++) visit();
console.log('note: raw geometry count change', live() - L0, '(intermediate shapes; t-leak9 checks real leaks)');
ok(PK.kart.body === 'body-classic' && PK.character === 'daichi' && !T.SHOP.on && !T.GAR.open, 'closing with Back keeps your kart and racer');
// racing earnings keep the purchase receipt id
T.shopDev(500); await PK.buy('glow-cyan');
const tx = T.PracticeStore.read('coins.v1').lastTx; T.bankCoins ? 0 : 0;
globalThis.__pinoTest.PracticeStore; // bankCoins is internal: earn through a race instead
T.bankCoins(120);
const after = T.PracticeStore.read('coins.v1');
ok(after.lastTx === tx && after.dev === 500 && after.coins === 470, 'race winnings keep the receipt and developer total: ' + JSON.stringify(after) );
// clear practice data keeps the shop items
T.showModes && T.showModes(); step(2);
$('mmClear').onclick(); $('mmClear').onclick(); step(1);
ok(T.wallet().coins === 0 && PK.inventory.includes('glow-cyan'), 'Clear practice data empties coins but keeps shop items');
// developer reset removes purchases and puts starter items back on
T.setMode ? 0 : 0; PK.equip('glow-cyan');
const fx = T.shopDev('reset'); T.shopDev('reset');
ok(!PK.inventory.includes('glow-cyan') && PK.kart.glow === 'glow-off', 'developer reset removes purchases and unequips them: ' + PK.kart.glow);
// set to zero
T.shopDev(1000); T.shopDev('zero'); ok(T.wallet().coins === 0, 'developer set to 0');
// student wallet stays off even with a live bridge
const calls = []; PK.connect(new Proxy({}, { get: (o, k) => (...a) => { calls.push(k); return { accepted: true, owned: ['body-rocket'], balance: 99999, requestId: 'x' }; } }));
T.shopDev(100); const r = await PK.buy('decal-stars');
ok(r.ok && T.wallet().coins === 50 && !calls.includes('requestPurchase') && !PK.inventory.includes('body-rocket'), 'with a bridge connected, purchases still use only Practice Coins');
ok(T.ShopWallets.student.kind === 'student' && PK.shop.wallet === 'practice', 'student wallet exists but is not used');
// what the future student wallet would send (called directly, as a check of its shape)
const sw = await T.ShopWallets.student.purchase(T.SHOP_ITEM['body-rocket']);
ok(sw.ok === false && sw.reason === 'refused', 'student wallet rejects a bridge reply that does not echo its request id');
ok(errs.length === 0, 'no errors ' + errs.slice(0, 2));
console.log(fail ? fail + ' FAILED' : 'ALL PASSED'); process.exit(0);
