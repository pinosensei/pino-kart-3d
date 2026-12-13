import { clockStep, $el as $ } from './env.mjs';
import { R } from './shim.mjs';
import fs from 'fs';
if (process.env.LS_IN && fs.existsSync(process.env.LS_IN)) for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(process.env.LS_IN, 'utf8')))) localStorage.setItem(k, v);
const errs = []; const oe = console.error, ow = console.warn; console.error = (...a) => { errs.push(a.join(' ')); oe(...a); }; console.warn = (...a) => { errs.push('W ' + a.join(' ')); ow(...a); };
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
const coins = () => T.PracticeStore.read('coins.v1', {});
step(10);
// bridge that records every call: purchases must never reach it in this build
const calls = []; PK.connect(new Proxy({}, { get: (o, k) => (...a) => { calls.push(k); return k === 'getWallet' ? { coins: 99999 } : { accepted: true, owned: ['body-rocket'], balance: 99999 }; } }));
// prices
const P = id => T.SHOP_ITEM[id].price;
ok(JSON.stringify(['body-classic', 'body-retro', 'body-street', 'body-buggy', 'body-speed', 'body-turbo', 'body-monster', 'body-formula', 'body-cyber', 'body-rocket'].map(P)) === '[0,400,600,800,1000,1200,1500,1800,2200,2500]', 'kart prices match the list');
const rng = (cat, lo, hi) => { const L = T.SHOP_ITEMS.filter(i => i.cat === cat && i.price > 0).map(i => i.price); return Math.min(...L) >= lo && Math.max(...L) <= hi; };
ok(rng('char', 400, 1300) && rng('wheels', 100, 600) && rng('spoiler', 150, 500) && rng('paint', 0, 150) && rng('decal', 50, 250) && rng('exhaust', 200, 600) && rng('glow', 150, 400), 'every category is inside its price range');
ok(T.SHOP_MISSING.length === 0, 'every item has a price');
ok(PK.inventory.includes('char-daichi') && PK.inventory.includes('char-mei') && !PK.inventory.includes('char-ren'), 'Daichi and Mei are free, Ren is not');
// open the shop, walk every category and preview every item
ok(PK.openShop() === true && T.SHOP.on && T.GAR.open, 'shop opens inside the garage workshop');
step(5);
for (const c of T.SHOP_CATS) { T.shopSetCat(c.key); step(2); for (const it of T.SHOP_ITEMS.filter(i => i.cat === c.key)) { T.shopSelect(it.sid); step(2); } ok(T.SHOP.cards.length === T.SHOP_ITEMS.filter(i => i.cat === c.key).length, c.name + ': ' + T.SHOP.cards.length + ' cards'); }
step(40); // body pictures and portraits
ok(Object.keys(T.SHOP.pics).length >= 60, 'card pictures made: ' + Object.keys(T.SHOP.pics).length);
ok(PK.kart.body === 'body-classic' && PK.character === 'daichi', 'previewing changed nothing that is saved');
// not enough coins
ok(T.wallet().coins === 0, 'starts with 0 Practice Coins');
T.shopSetCat('body', 'body-retro'); T.shopAction(); step(2);
ok(T.SHOP.modal && T.SHOP.modal.kind === 'funds', 'Buy with too few coins shows the not-enough-coins box');
ok(/need 400 more/.test($('shmD').textContent), 'it says how many more coins are needed: ' + $('shmD').textContent.slice(0, 60));
T.shopConfirmBuy(); step(1);
let r = await PK.buy('body-retro');
ok(!r.ok && r.reason === 'funds' && r.need === 400 && r.balance === 0, 'API refuses: ' + JSON.stringify(r));
ok(!PK.inventory.includes('body-retro') && T.wallet().coins === 0, 'nothing granted, nothing taken');
// developer coins
T.shopDev(1000); ok(T.wallet().coins === 1000 && coins().dev === 1000, 'developer +1,000 works and is tracked');
// buy through the screen: confirmation box, then celebration
T.shopSetCat('body', 'body-retro'); T.shopAction(); step(1);
ok(T.SHOP.modal && T.SHOP.modal.kind === 'buy' && /600/.test($('shmRow').innerHTML), 'confirmation box shows price and balance after');
await T.shopConfirmBuy(); step(3);
ok(PK.inventory.includes('body-retro') && T.wallet().coins === 600, 'bought Retro Racer: 600 left');
ok(!$('shCele').hidden && T.SHOP.celeT > 0, 'celebration shows');
ok(coins().lastTx && T.INV.pending === null && T.INV.log.length === 1, 'receipt kept, nothing pending');
// duplicate
r = await PK.buy('body-retro'); ok(!r.ok && r.reason === 'owned' && T.wallet().coins === 600, 'second purchase of the same item refused, no coins taken');
T.shopSetCat('body', 'body-retro'); step(1); ok($('shAction').innerHTML === 'Equip', 'owned item shows Equip, not Buy');
// double tap at the same moment
const [a, b] = await Promise.all([PK.buy('wheel-star'), PK.buy('wheel-star')]);
ok(a.ok !== b.ok && [a.reason, b.reason].includes('busy') || (a.ok && b.reason === 'owned') || (b.ok && a.reason === 'owned'), 'two taps at once buy once: ' + JSON.stringify([a.reason, b.reason]));
ok(T.wallet().coins === 500, 'charged once: ' + T.wallet().coins);
// equipping
ok(PK.equip('body-rocket').reason === 'locked', 'cannot equip a kart you do not own');
ok(PK.equip('char-ren').reason === 'locked', 'cannot equip a racer you do not own');
let e1 = PK.equip('body-retro'); ok(e1.ok && PK.kart.body === 'body-retro' && JSON.parse(localStorage.getItem('pinoKart.garage.v1')).equipped.body === 'body-retro', 'equip owned body saves it');
r = await PK.buy('char-ollie'); ok(r.ok && r.balance === 100, 'bought Ollie: 100 left');
ok(PK.equip('char-ollie').ok && PK.character === 'ollie' && JSON.parse(localStorage.getItem('pinoKart.chars.v1')).selected === 'ollie', 'equip Ollie saves Ollie as your racer');
ok(PK.equip('char-mei').ok && PK.character === 'mei', 'switch back to Mei without paying');
ok(PK.equip('char-ollie').ok && PK.character === 'ollie', 'and to Ollie again without paying');
// exact balance, then nothing more
r = await PK.buy('decal-stars'); ok(r.ok && r.balance === 50, 'bought Stars decal: 50 left');
r = await PK.buy('decal-checker'); ok(!r.ok && r.reason === 'funds' && r.need === 25 && T.wallet().coins === 50, 'refused when 25 short');
r = await PK.buy('decal-hearts'); ok(!r.ok, 'refused again');
r = await PK.buy('decal-stripes'); ok(r.ok && r.balance === 0, 'spend down to exactly 0');
r = await PK.buy('paint-coal'); ok(!r.ok && T.wallet().coins === 0, 'never below zero');
// paint free items: already owned, equip without buying
ok(PK.equip('paint-ocean').ok && PK.kart.paint === 'paint-ocean', 'free paint equips with no purchase');
// inventory screen lists only owned
T.shopSetMode('inv'); T.shopSetCat('body'); step(2);
ok(T.SHOP.cards.length === 2 && T.SHOP.cards.every(c => T.invOwns(c.dataset.id)), 'inventory shows only owned bodies: ' + T.SHOP.cards.map(c => c.dataset.id));
T.shopSetCat('char'); step(1); ok(T.SHOP.cards.length === 3, 'inventory shows 3 racers');
// garage: locked card leads to the shop, owned confirm works
T.shopSetMode('shop');
$('shToGarage').onclick && 0; T.shopLeave(); step(2);
ok(!T.SHOP.on && T.GAR.open, 'back to the garage');
T.garPick('body', 'body-cyber'); step(2); ok(T.SHOP.on && T.SHOP.sel.body === 'body-cyber', 'locked part in the garage opens the shop at that item');
T.shopLeave(); T.garPick('wheels', 'wheel-star'); step(2); T.garConfirm(); step(3);
ok(PK.kart.wheels === 'wheel-star' && !T.GAR.open, 'garage confirm with bought wheels works');
let threw = 0; try { PK.setKart({ glow: 'glow-gold' }); } catch (e) { threw = 1; } ok(threw && PK.kart.glow === 'glow-off', 'API setKart refuses unowned parts');
threw = 0; try { PK.selectCharacter('lucia'); } catch (e) { threw = 1; } ok(threw && PK.character === 'ollie', 'API selectCharacter refuses unowned racers');
// race: the shop is closed during a race
PK.startRace('easy'); step(200);
ok(PK.openShop() === false && !T.SHOP.on, 'shop cannot open during a race: ' + PK.state.race);
ok(PK.equip('char-mei').reason === 'race', 'cannot change racer mid-race');
// bridge never asked
ok(!calls.includes('requestPurchase') && !calls.includes('awardCoins'), 'NH Interactive bridge never used for purchases: ' + [...new Set(calls)]);
const keys = [...Array(localStorage.length)].map((_, i) => localStorage.key(i));
ok(keys.every(k => k.startsWith('pinoKart.')), 'only pinoKart.* keys: ' + keys.join(', '));
ok(errs.length === 0, 'no errors ' + errs.slice(0, 3));
if (process.env.LS_OUT) fs.writeFileSync(process.env.LS_OUT, JSON.stringify(Object.fromEntries(keys.map(k => [k, localStorage.getItem(k)]))));
console.log(fail ? fail + ' FAILED' : 'ALL PASSED');
process.exit(0);
