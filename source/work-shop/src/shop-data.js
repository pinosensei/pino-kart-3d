/* =========================================================
   PHASE 9: SHOP AND INVENTORY — the price list
   Every price and rarity lives in this one table, so prices can be
   changed later without touching the shop code. A price of 0 means
   the item is a free starter item that every new player owns.
   Rarity: 'common', 'rare', 'epic' or 'legendary'.
   ========================================================= */
const SHOP_CONFIG = Object.freeze({
  catalogVersion: '2026-12-11.1', // bump when prices change; a future backend checks it before charging
  currency: Object.freeze({ id: 'practice', name: 'Practice Coins', one: 'Practice Coin' }),
  // The shop always uses the local Practice Coins wallet in this build. A future build can set this to true
  // once NH Interactive's trusted backend handles real purchases through the bridge (see ShopWallets.student).
  studentWallet: false,
  // Developer tools (add Practice Coins, remove purchases). Set to false in a student build to remove them.
  devTools: true
});
const SHOP_PRICES = {
  // characters: one free boy (Daichi) and one free girl (Mei); the rest are 400 to 1,300
  characters: {
    daichi: [0, 'common'], mei: [0, 'common'],
    ollie: [400, 'common'], hana: [450, 'common'], kofi: [500, 'common'],
    ren: [650, 'rare'], amara: [750, 'rare'],
    yuto: [900, 'epic'], freya: [1100, 'epic'],
    lucia: [1300, 'legendary']
  },
  // kart bodies: the prices Moe set
  body: {
    'body-classic': [0, 'common'], 'body-retro': [400, 'common'], 'body-street': [600, 'common'],
    'body-buggy': [800, 'rare'], 'body-speed': [1000, 'rare'], 'body-turbo': [1200, 'rare'],
    'body-monster': [1500, 'epic'], 'body-formula': [1800, 'epic'],
    'body-cyber': [2200, 'legendary'], 'body-rocket': [2500, 'legendary']
  },
  // wheels 100 to 600 (Classic Five is the standard wheel)
  wheels: {
    'wheel-classic': [0, 'common'], 'wheel-star': [100, 'common'], 'wheel-daisy': [150, 'common'],
    'wheel-sport': [200, 'rare'], 'wheel-offroad': [250, 'rare'], 'wheel-retro': [300, 'rare'], 'wheel-mesh': [350, 'rare'],
    'wheel-turbine': [450, 'epic'], 'wheel-monster': [500, 'epic'], 'wheel-neon': [600, 'legendary']
  },
  // spoilers 150 to 500 (no spoiler and the Classic Wing are default accessories)
  spoiler: {
    'spoiler-none': [0, 'common'], 'spoiler-classic': [0, 'common'], 'spoiler-duck': [150, 'common'],
    'spoiler-fin': [250, 'rare'], 'spoiler-gt': [350, 'rare'], 'spoiler-twin': [500, 'epic']
  },
  // paint: the twelve standard gloss and matte colours are free; special finishes up to 150
  paint: {
    'paint-sunset': [0, 'common'], 'paint-ocean': [0, 'common'], 'paint-leaf': [0, 'common'], 'paint-grape': [0, 'common'],
    'paint-bubblegum': [0, 'common'], 'paint-banana': [0, 'common'], 'paint-mint': [0, 'common'], 'paint-sky': [0, 'common'],
    'paint-tangerine': [0, 'common'], 'paint-lime': [0, 'common'], 'paint-snow': [0, 'common'], 'paint-sand': [0, 'common'],
    'paint-coal': [75, 'rare'], 'paint-ruby': [100, 'rare'], 'paint-midnight': [100, 'rare'], 'paint-silver': [100, 'rare'],
    'paint-lavender': [125, 'rare'], 'paint-coral': [125, 'rare'],
    'paint-gold': [150, 'epic'], 'paint-candy': [150, 'epic']
  },
  // decals 50 to 250 (no decal is the default)
  decal: {
    'decal-none': [0, 'common'], 'decal-stars': [50, 'common'], 'decal-stripes': [50, 'common'],
    'decal-checker': [75, 'common'], 'decal-hearts': [75, 'common'], 'decal-paws': [75, 'common'],
    'decal-flames': [150, 'rare'], 'decal-bolt': [150, 'rare'], 'decal-waves': [150, 'rare'], 'decal-sakura': [175, 'rare'],
    'decal-tiger': [250, 'epic']
  },
  // exhaust effects 200 to 600 (Classic Fire is the default)
  exhaust: {
    'exhaust-classic': [0, 'common'], 'exhaust-blue': [200, 'rare'], 'exhaust-plasma': [300, 'rare'],
    'exhaust-stars': [450, 'epic'], 'exhaust-rainbow': [600, 'legendary']
  },
  // underglow 150 to 400 (off is the default)
  glow: {
    'glow-off': [0, 'common'], 'glow-cyan': [150, 'common'], 'glow-pink': [150, 'common'], 'glow-lime': [150, 'common'], 'glow-orange': [150, 'common'],
    'glow-purple': [250, 'rare'], 'glow-red': [250, 'rare'], 'glow-white': [250, 'rare'],
    'glow-gold': [400, 'epic']
  }
};
// shop categories in tab order (slot = the garage slot the item goes on)
const SHOP_CATS = [
  { key: 'char', name: 'Characters', one: 'character' },
  { key: 'body', name: 'Kart Bodies', one: 'kart body', slot: 'body' },
  { key: 'wheels', name: 'Wheels', one: 'set of wheels', slot: 'wheels' },
  { key: 'spoiler', name: 'Spoilers', one: 'spoiler', slot: 'spoiler' },
  { key: 'paint', name: 'Paint', one: 'paint', slot: 'paint' },
  { key: 'decal', name: 'Decals', one: 'decal', slot: 'decal' },
  { key: 'exhaust', name: 'Exhaust Effects', one: 'exhaust effect', slot: 'exhaust' },
  { key: 'glow', name: 'Underglow', one: 'underglow', slot: 'glow' }
];
const RARITY_ORDER = ['common', 'rare', 'epic', 'legendary'];

/* ---------- one shop item per character and part, with its price from the table ---------- */
const charSid = id => 'char-' + id;
const SHOP_ITEMS = [], SHOP_ITEM = {}, SHOP_MISSING = [];
function shopPrice(table, id, fallback) {
  const row = table && table[id];
  if (!row) { SHOP_MISSING.push(id); return fallback; }
  const price = Math.max(0, Math.floor(+row[0] || 0)), rarity = RARITY_ORDER.includes(row[1]) ? row[1] : 'common';
  return { price, rarity };
}
for (const def of CHARS) {
  const p = shopPrice(SHOP_PRICES.characters, def.id, { price: 0, rarity: 'common' });
  def.price = p.price; def.rarity = p.rarity; def.tier = p.price ? 'shop' : 'starter';
  const it = { sid: charSid(def.id), cat: 'char', ref: def.id, name: def.name, rarity: p.rarity, price: p.price, desc: def.tag + '. ' + def.bio, kind: def.kind };
  SHOP_ITEMS.push(it); SHOP_ITEM[it.sid] = it;
}
for (const cat of SHOP_CATS) {
  if (!cat.slot) continue;
  const slot = KART_SLOTS.find(s => s.key === cat.slot);
  for (const part of slot.list) {
    const p = shopPrice(SHOP_PRICES[cat.slot], part.id, { price: part.price || 0, rarity: part.rarity });
    part.price = p.price; part.rarity = p.rarity;
    if (!p.price) part.tier = 'starter'; else if (part.tier === 'starter') part.tier = 'shop';
    const it = { sid: part.id, cat: cat.key, ref: part.id, slot: cat.slot, name: part.name, rarity: p.rarity, price: p.price, part };
    SHOP_ITEMS.push(it); SHOP_ITEM[it.sid] = it;
  }
}
if (SHOP_MISSING.length && typeof console !== 'undefined') console.warn('Pino Kart shop: no price set for', SHOP_MISSING.join(', '));
const shopStarter = it => !!it && it.price === 0; // the free starter set
