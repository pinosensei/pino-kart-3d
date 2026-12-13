#!/usr/bin/env python3
"""Builds the shop and inventory version (phase 9) of Pino Kart from the approved garage version
(v8-garage/index.html) plus src/shop-*.js, src/shop.css and src/shop*.html.
Usage: python3 assemble9.py v8-garage/index.html out.html"""
import sys, re, os
HERE = os.path.dirname(os.path.abspath(__file__))
s = open(sys.argv[1]).read()
out_path = sys.argv[2]
rd = lambda n: open(os.path.join(HERE, 'src', n)).read()
CORE = rd('shop-data.js') + '\n' + rd('shop-game.js')
CSS, HTML, CELE = rd('shop.css'), rd('shop.html'), rd('shop-cele.html')

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        raise SystemExit('expected %d match(es), found %d for:\n%s' % (count, n, old[:300]))
    s = s.replace(old, new)

# ---------- head ----------
s, n = re.subn(r'<title>[^<]*</title>', '<title>Pino Kart racing demo: shop and inventory</title>', s, count=1); assert n == 1
s, n = re.subn(r'(<meta name="claude:search" content=")[^"]*(")',
           r'\1A 3D cartoon kart racing game prototype built with Three.js. Earn Practice Coins in races and spend them in an animated shop with 3D previews: ten original racers, ten kart bodies, wheels, spoilers, paints, decals, exhaust effects and underglow in four rarities, with an inventory to equip what you own. Race in Quick Race, Grand Prix, Time Trial or Free Drive on seven original tracks.\2', s, count=1); assert n == 1

# ---------- CSS and HTML ----------
rep('</style>', CSS + '</style>')
rep('''  <aside class="csside">
    <h2 id="gTitle">Kart Garage</h2>
    <p class="cssub">Build your kart. Every part fits every body, and all parts are free in this test.</p>''',
    '''  <aside class="csside" id="gSide">
    <h2 id="gTitle">Kart Garage</h2>
    <p class="cssub">Build your kart. Every part fits every body. Parts with a price are in the Shop.</p>''')
rep('<div class="csbtns"><button type="button" id="gReset">Reset</button><button type="button" class="go" id="gConfirm">Confirm</button></div>',
    '<div class="csbtns"><button type="button" id="gReset">Reset</button><button type="button" id="gShop">Shop</button><button type="button" class="go" id="gConfirm">Confirm</button></div>')
rep('''    <p class="note">Your kart is saved on this device. Only the body changes how it drives; paint, wheels and the rest are just for looks.</p>
  </aside>
</div>''', '''    <p class="note">Your kart is saved on this device. Only the body changes how it drives; paint, wheels and the rest are just for looks.</p>
  </aside>
''' + HTML + '</div>')
rep('    <div class="gzoom pill"><button type="button" id="gZoomIn"', CELE + '    <div class="gzoom pill"><button type="button" id="gZoomIn"')
rep('<div class="right"><button id="gBtn" class="gbtn"',
    '<div class="right"><button id="shBtn" class="shbtn" title="Open the shop (B)"><i class="coin" aria-hidden="true"></i><span id="shBtnCoins">0</span><span class="lbl">Shop</span></button><button id="gBtn" class="gbtn"')
rep('  <div class="row"><button type="button" id="mmClear">Clear practice data</button></div>\n  <p class="note">Practice coins, trophies, cup progress and records stay on this device only. They are separate from NH Interactive student rewards.</p>',
    '  <div class="row"><button type="button" class="go" id="mmShop">Shop</button><button type="button" id="mmInv">Inventory</button><button type="button" id="mmClear">Clear practice data</button></div>\n  <p class="note">Practice Coins, trophies, cup progress and records stay on this device only. Clearing practice data keeps what you unlocked in the shop. All of it is separate from NH Interactive student coins and rewards.</p>')
rep('Tap a racer to meet them. All ten are free to try.', 'Tap a racer to meet them. Daichi and Mei are free, and the others are in the Shop.')

# ---------- sounds ----------
rep("    select: v => {", """    buy: v => { [523, 659, 784, 1047].forEach((f, k) => tone('triangle', f, f * 1.01, .16, .13 * v, k * .07)); tone('sine', 1568, 2093, .32, .07 * v, .3); noise(.3, .05 * v, 'highpass', 6000, 9000, .28, 1); },
    nope: v => { tone('square', 233, 175, .13, .07 * v); tone('square', 175, 131, .2, .07 * v, .13); },
    select: v => {""")

# ---------- practice coins keep extra fields (the purchase receipt id) ----------
rep("function bankCoins(n) { n = Math.max(0, Math.floor(n || 0)); if (!n) return 0; const w = wallet(); w.coins += n; PracticeStore.write('coins.v1', w); return w.coins; }",
    "function bankCoins(n) { n = Math.max(0, Math.floor(n || 0)); if (!n) return 0; const r = PracticeStore.read('coins.v1', {}), o = r && typeof r === 'object' ? r : {}, c = Math.max(0, Math.floor(+o.coins || 0)) + n; PracticeStore.write('coins.v1', { ...o, coins: c }); shopCoinsChanged(); return c; }")
rep("""  $('wallet').innerHTML = '<span><b>' + w.coins + '</b> practice coin' + (w.coins === 1 ? '' : 's') + '</span>""",
    """  $('wallet').innerHTML = '<span><i class="coin" aria-hidden="true"></i><b>' + coinStr(w.coins) + '</b> ' + coinWord(w.coins) + '</span>""")
rep("  PracticeStore.clear(); renderModes(); toast('Practice data cleared on this device');",
    "  PracticeStore.clear(); renderModes(); shopCoinsChanged(); toast('Practice data cleared on this device. Your shop items are kept.');")

# ---------- ownership comes from the inventory ----------
rep('const GARAGE_ALL_FREE = true;', 'const GARAGE_ALL_FREE = false; // phase 9: parts with a price are in the shop')
rep("const kartItemOwned = it => !!it && (GARAGE_ALL_FREE || (it.tier === 'starter' && !it.price) || garageOwned.has(it.id));",
    "const kartItemOwned = it => !!it && invOwns(it.id); // phase 9: the inventory decides (starter items are free)")
rep("const charOwned = def => !!def && (def.tier === 'starter' || (CHAR_SAVED && Array.isArray(CHAR_SAVED.owned) && CHAR_SAVED.owned.includes(def.id)));",
    "const charOwned = def => !!def && invOwns(charSid(def.id)); // phase 9: the inventory decides")
rep("function saveKart() { return GarageStore.write({ v: 1, equipped: { ...myKart }, owned: [...garageOwned], updated: new Date().toISOString() }); }",
    "function saveKart() { return GarageStore.write({ v: 1, equipped: { ...myKart }, owned: [...garageOwned], updated: new Date().toISOString() }); } // ownership itself is in pinoKart.inventory.v1")

# ---------- garage: locked parts lead to the shop ----------
rep("  if (!kartItemOwned(it)) { toast(it.name + ' is locked. It will be in the shop later.'); SFX.play('block', .5); return; }",
    "  if (!kartItemOwned(it)) { openShop(slot, it.id, 'shop'); return; } // locked parts open the shop at that part")
rep("""'<span class="lk" aria-hidden="true">🔒</span>')""", """'<span class="lk pr" aria-hidden="true">🔒 ' + coinStr(it.price) + '</span>')""")
rep("b.setAttribute('aria-label', it.name + ', ' + it.rarity + (owned ? '' : ', locked'));",
    "b.setAttribute('aria-label', it.name + ', ' + it.rarity + (owned ? '' : ', in the Shop for ' + coinStr(it.price) + ' Practice Coins'));")
rep("function garClose(keep) {\n  if (!GAR.open) return;\n",
    "function garClose(keep) {\n  if (!GAR.open) return;\n  if (SHOP.on) shopLeave(); SHOP.leaveArm = 0; $('gShop').textContent = 'Shop'; $('gGrid').dataset.slot = '';\n")
rep("    if (e.code === 'Escape') { e.preventDefault(); garClose(false); return; }",
    "    if (e.code === 'Escape') { e.preventDefault(); if (SHOP.on && shopEscape()) return; garClose(false); return; }")

# ---------- racer screen: locked racers lead to the shop ----------
rep("function csSelect() {\n  if (CS.pick === CS.view) return;",
    "function csSelect() {\n  if (CS.pick === CS.view) return;\n  if (!charOwned(CHAR_BY[CS.view])) { const id = CS.view; csClose(); openShop('char', charSid(id), 'shop'); return; }")
rep("  $('csSelect').textContent = picked ? 'Selected ✓' : 'Select ' + def.name; $('csSelect').classList.toggle('done', picked);",
    "  $('csSelect').textContent = picked ? 'Selected ✓' : charOwned(def) ? 'Select ' + def.name : 'Unlock in the Shop (' + coinStr(def.price) + ')'; $('csSelect').classList.toggle('done', picked);\n  CS.tiles.forEach(b => { const d = CHAR_BY[b.dataset.id], own = charOwned(d); b.classList.toggle('buy', !own); const p = b.querySelector('.pr'); if (p) p.innerHTML = own ? '' : '<i class=\"coin\" aria-hidden=\"true\"></i>' + coinStr(d.price); b.setAttribute('aria-label', d.name + ', ' + d.tag + (own ? '' : ', in the Shop for ' + coinStr(d.price) + ' Practice Coins')); });")
rep("""'<canvas width="160" height="160" aria-hidden="true"></canvas><b>' + esc(def.name) + '</b><span class="ok" aria-hidden="true">✓</span>'""",
    """'<canvas width="160" height="160" aria-hidden="true"></canvas><b>' + esc(def.name) + '</b><span class="ok" aria-hidden="true">✓</span><span class="pr"></span>'""")

# ---------- API ----------
rep("  version: '0.8.0-garage',", "  version: '0.9.0-shop',")
rep("  openGarage: () => openGarage(),", """  openGarage: () => openGarage(),
  // phase 9: shop and inventory (Practice Coins only; a live NH Interactive wallet would go through the bridge)
  openShop: category => openShop(category || null, null, 'shop'),
  openInventory: category => openShop(category || null, null, 'inv'),
  get shop() { return Object.freeze({ currency: SHOP_CONFIG.currency.name, wallet: shopWallet().kind, catalogVersion: SHOP_CONFIG.catalogVersion, balance: wallet().coins, categories: SHOP_CATS.map(c => c.key), items: SHOP_ITEMS.map(it => Object.freeze({ id: it.sid, category: it.cat, name: it.name, rarity: it.rarity, price: it.price, starter: shopStarter(it), owned: invOwns(it.sid), equipped: shopEquipped(it) })) }); },
  get inventory() { return SHOP_ITEMS.filter(it => invOwns(it.sid)).map(it => it.sid); },
  buy: id => shopBuy(id).then(r => { const o = { ok: !!r.ok, reason: r.reason || null, balance: r.ok ? r.balance : wallet().coins }; if (r.need) o.need = r.need; return o; }),
  equip: id => { const r = shopEquip(id); return { ok: !!r.ok, reason: r.reason || null }; },""")
rep("garageOpen: GAR.open,", "garageOpen: GAR.open && !SHOP.on, shopOpen: SHOP.on,")

# ---------- loop ----------
rep("  if (GAR.open) { garFrame(dt); frames++; return; } // the garage pauses the game too",
    "  if (GAR.open) { if (SHOP.on) shopPre(dt); garFrame(dt); if (SHOP.on) shopPost(dt); frames++; return; } // the garage and the shop pause the game too")

# ---------- the shop code goes after the practice wallet ----------
rep("/* ---------- loop ---------- */\n", CORE + """
if (window.__pinoTest) Object.assign(window.__pinoTest, { SHOP, INV, InvStore, SHOP_CONFIG, SHOP_PRICES, SHOP_ITEMS, SHOP_ITEM, SHOP_CATS, SHOP_MISSING, ShopWallets, invOwns, shopBuy, shopEquip, practiceBuy, openShop, shopLeave, shopAction, shopConfirmBuy, shopDev, shopSetCat, shopSetMode, shopSelect, shopEnforceEquip, shopBodyPic, charSid, shopStarter, shopEquipped, bankCoins });

/* ---------- loop ---------- */
""")

open(out_path, 'w').write(s)
print('wrote', out_path, len(s), 'chars')
