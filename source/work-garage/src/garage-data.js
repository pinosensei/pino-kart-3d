/* =========================================================
   KART GARAGE (Phase 8): the catalog of kart bodies and parts
   Every item has a stable id, a display name, a rarity, a tier
   (starter, premium, seasonal), an optional future price and a
   preview. Nothing here changes speed except the body's stats.
   ========================================================= */
const RARITY = { common: { name: 'Common', col: '#7c8aa5' }, rare: { name: 'Rare', col: '#2f7bff' }, epic: { name: 'Epic', col: '#8a4dff' }, legendary: { name: 'Legendary', col: '#f0a400' } };
const KART_STAT_KEYS = ['speed', 'accel', 'handling', 'weight', 'traction'];
const KART_STAT_NAMES = { speed: 'Speed', accel: 'Acceleration', handling: 'Handling', weight: 'Weight', traction: 'Traction' };
const KART_STAT_SUM = 30; // every body shares the same total, so none is best at everything
// bodies: stats run 1 to 10. Geometry numbers: front and rear wheel [x, y, z, radius, width]; cockpit = where the seat, wheel and racer sit [dy, dz]
const KART_BODIES = [
  { id: 'body-classic', name: 'Classic Kart', tag: 'The all-rounder', rarity: 'common', tier: 'starter', price: 0, stats: { speed: 6, accel: 6, handling: 6, weight: 6, traction: 6 },
    wf: [.96, .4, 1.05, .4, .38], wr: [1.01, .48, -.95, .48, .5], cockpit: [0, 0], spoiler: { y: 1.2, z: -1.58, span: 1.62, base: .7 }, ex: [[.4, .86, -2.02, .05, .34, -.94]], glow: [2.3, 3.9], look: { paint: 'paint-sunset', wheels: 'wheel-classic', spoiler: 'spoiler-classic' } },
  { id: 'body-speed', name: 'Speed Racer', tag: 'Low, long and very fast', rarity: 'rare', tier: 'starter', price: 0, stats: { speed: 9, accel: 5, handling: 6, weight: 4, traction: 6 },
    wf: [.93, .36, 1.32, .36, .34], wr: [1.0, .44, -1.02, .44, .48], cockpit: [-.06, -.08], spoiler: { y: 1.02, z: -1.42, span: 1.66, base: .74 }, ex: [[.32, .5, -1.86, .03, .1, -1]], glow: [2.2, 4.3], look: { paint: 'paint-ocean', wheels: 'wheel-sport', spoiler: 'spoiler-gt' } },
  { id: 'body-monster', name: 'Monster Kart', tag: 'Big, tough and hard to push', rarity: 'epic', tier: 'premium', price: 600, stats: { speed: 5, accel: 4, handling: 5, weight: 10, traction: 6 },
    wf: [1.1, .62, 1.12, .62, .6], wr: [1.14, .66, -1.04, .66, .66], cockpit: [.42, -.04], spoiler: { y: 1.62, z: -1.38, span: 1.5, base: 1.33 }, ex: [[.52, 2.02, -1.18, 0, 1, -.15]], glow: [2.7, 4.0], look: { paint: 'paint-leaf', wheels: 'wheel-monster', spoiler: 'spoiler-none' } },
  { id: 'body-retro', name: 'Retro Racer', tag: 'Old-school style and a steady ride', rarity: 'rare', tier: 'starter', price: 0, stats: { speed: 7, accel: 6, handling: 5, weight: 7, traction: 5 },
    wf: [.95, .42, 1.18, .42, .34], wr: [.99, .46, -1.0, .46, .4], cockpit: [.08, -.06], spoiler: { y: 1.0, z: -1.5, span: 1.3, base: .74 }, ex: [[.62, .34, -1.75, .1, .05, -1]], glow: [2.2, 4.1], look: { paint: 'paint-mint', wheels: 'wheel-retro', spoiler: 'spoiler-none' } },
  { id: 'body-turbo', name: 'Turbo Kart', tag: 'Jumps off the line', rarity: 'rare', tier: 'starter', price: 0, stats: { speed: 6, accel: 9, handling: 5, weight: 5, traction: 5 },
    wf: [.93, .38, 1.08, .38, .36], wr: [1.1, .54, -.98, .54, .62], cockpit: [0, 0], spoiler: { y: 1.5, z: -1.72, span: 1.85, base: .9 }, ex: [[.74, .85, -1.92, .25, .3, -.92]], glow: [2.5, 3.9], look: { paint: 'paint-banana', wheels: 'wheel-star', spoiler: 'spoiler-twin' } },
  { id: 'body-formula', name: 'Formula Racer', tag: 'Sharp turns, light frame', rarity: 'epic', tier: 'premium', price: 500, stats: { speed: 8, accel: 6, handling: 9, weight: 3, traction: 4 },
    wf: [1.06, .38, 1.5, .38, .4], wr: [1.06, .46, -1.15, .46, .56], cockpit: [-.04, .12], spoiler: { y: 1.28, z: -1.62, span: 1.75, base: .86 }, ex: [[.12, .66, -1.86, .02, .15, -1]], glow: [2.0, 4.7], look: { paint: 'paint-ruby', wheels: 'wheel-mesh', spoiler: 'spoiler-classic' } },
  { id: 'body-street', name: 'Street Racer', tag: 'Quick and nimble in the corners', rarity: 'common', tier: 'starter', price: 0, stats: { speed: 6, accel: 8, handling: 8, weight: 4, traction: 4 },
    wf: [.95, .4, 1.12, .4, .4], wr: [.99, .44, -.98, .44, .46], cockpit: [0, -.04], spoiler: { y: 1.1, z: -1.5, span: 1.7, base: .78 }, ex: [[.38, .4, -1.86, .02, .05, -1]], glow: [2.4, 4.0], look: { paint: 'paint-grape', wheels: 'wheel-turbine', spoiler: 'spoiler-duck' } },
  { id: 'body-buggy', name: 'Desert Buggy', tag: 'Grips on sand, snow and grass', rarity: 'rare', tier: 'starter', price: 0, stats: { speed: 4, accel: 7, handling: 5, weight: 6, traction: 8 },
    wf: [1.06, .52, 1.16, .52, .48], wr: [1.09, .56, -1.0, .56, .56], cockpit: [.16, -.02], spoiler: { y: 1.35, z: -1.6, span: 1.5, base: 1.1 }, ex: [[.33, 1.1, -1.72, .05, .5, -.86]], glow: [2.6, 4.0], look: { paint: 'paint-sand', wheels: 'wheel-offroad', spoiler: 'spoiler-none' } },
  { id: 'body-cyber', name: 'Cyber Kart', tag: 'Fast and light, from the future', rarity: 'legendary', tier: 'premium', price: 900, stats: { speed: 7, accel: 7, handling: 7, weight: 3, traction: 6 },
    wf: [.98, .38, 1.22, .38, .36], wr: [1.02, .44, -1.02, .44, .46], cockpit: [-.02, -.04], spoiler: { y: 1.12, z: -1.6, span: 1.75, base: .72 }, ex: [[.36, .62, -1.88, 0, .05, -1]], glow: [2.4, 4.2], look: { paint: 'paint-midnight', wheels: 'wheel-neon', spoiler: 'spoiler-fin' } },
  { id: 'body-rocket', name: 'Rocket Racer', tag: 'Top speed king, slow to start', rarity: 'legendary', tier: 'seasonal', season: 'launch', price: 1200, stats: { speed: 10, accel: 3, handling: 4, weight: 8, traction: 5 },
    wf: [.96, .4, 1.3, .4, .38], wr: [1.04, .48, -1.0, .48, .5], cockpit: [0, .02], spoiler: { y: 1.5, z: -1.5, span: 1.4, base: 1.28 }, ex: [[.17, .78, -2.24, 0, .02, -1]], glow: [2.3, 4.6], look: { paint: 'paint-silver', wheels: 'wheel-daisy', spoiler: 'spoiler-none' } }
];
const KART_WHEELS = [
  { id: 'wheel-classic', name: 'Classic Five', rarity: 'common', tier: 'starter', price: 0, tread: 'smooth' },
  { id: 'wheel-star', name: 'Star Spokes', rarity: 'common', tier: 'starter', price: 0, tread: 'smooth' },
  { id: 'wheel-sport', name: 'Sport Twin', rarity: 'rare', tier: 'starter', price: 0, tread: 'slick' },
  { id: 'wheel-monster', name: 'Monster Treads', rarity: 'epic', tier: 'premium', price: 300, tread: 'knobby' },
  { id: 'wheel-retro', name: 'Whitewall', rarity: 'rare', tier: 'starter', price: 0, tread: 'white' },
  { id: 'wheel-mesh', name: 'Mesh Racer', rarity: 'rare', tier: 'premium', price: 200, tread: 'slick' },
  { id: 'wheel-turbine', name: 'Turbine Fan', rarity: 'epic', tier: 'premium', price: 300, tread: 'smooth' },
  { id: 'wheel-neon', name: 'Neon Ring', rarity: 'legendary', tier: 'premium', price: 450, tread: 'slick' },
  { id: 'wheel-daisy', name: 'Daisy', rarity: 'common', tier: 'seasonal', season: 'spring', price: 150, tread: 'smooth' },
  { id: 'wheel-offroad', name: 'Trail Grip', rarity: 'rare', tier: 'starter', price: 0, tread: 'chevron' }
];
const KART_SPOILERS = [
  { id: 'spoiler-none', name: 'No spoiler', rarity: 'common', tier: 'starter', price: 0 },
  { id: 'spoiler-classic', name: 'Classic Wing', rarity: 'common', tier: 'starter', price: 0 },
  { id: 'spoiler-duck', name: 'Ducktail', rarity: 'common', tier: 'starter', price: 0 },
  { id: 'spoiler-gt', name: 'GT Wing', rarity: 'rare', tier: 'premium', price: 250 },
  { id: 'spoiler-twin', name: 'Double Deck', rarity: 'epic', tier: 'premium', price: 350 },
  { id: 'spoiler-fin', name: 'Shark Fin', rarity: 'rare', tier: 'starter', price: 0 }
];
// paints: main colour, trim colour, finish
const KART_PAINTS = [
  ['sunset', 'Sunset', '#ff5a36', '#ffc531', 'gloss', 'common'], ['ocean', 'Ocean', '#2f7bff', '#ffffff', 'gloss', 'common'], ['leaf', 'Leaf', '#22b35e', '#ffd23f', 'gloss', 'common'],
  ['grape', 'Grape', '#8a4dff', '#5ee6ff', 'gloss', 'common'], ['bubblegum', 'Bubblegum', '#ff4fa3', '#ffffff', 'gloss', 'common'], ['banana', 'Banana', '#ffd23f', '#2a2f3d', 'gloss', 'common'],
  ['ruby', 'Ruby Red', '#d81f3a', '#f4f6fa', 'metallic', 'rare'], ['mint', 'Mint', '#5fd8b0', '#ff7a9e', 'gloss', 'common'], ['sky', 'Sky Blue', '#62c6ff', '#ffe066', 'gloss', 'common'],
  ['tangerine', 'Tangerine', '#ff8c1a', '#3a3f4c', 'gloss', 'common'], ['lime', 'Lime Zest', '#9be22d', '#2f7bff', 'gloss', 'common'], ['midnight', 'Midnight', '#26305e', '#38e1ff', 'metallic', 'rare'],
  ['snow', 'Snow White', '#f3f6fb', '#ff5a36', 'gloss', 'common'], ['coal', 'Coal Black', '#24262e', '#ff4fa3', 'matte', 'rare'], ['silver', 'Silver', '#c9d1dc', '#2f7bff', 'metallic', 'rare'],
  ['gold', 'Gold Rush', '#e8b730', '#ffffff', 'metallic', 'epic'], ['lavender', 'Lavender', '#b79cff', '#ffffff', 'pearl', 'rare'], ['coral', 'Coral', '#ff7f6e', '#3ad1c4', 'pearl', 'rare'],
  ['sand', 'Desert Sand', '#d9b77a', '#d8402e', 'matte', 'common'], ['candy', 'Candy Pink', '#ff86c8', '#ffe066', 'pearl', 'epic']
].map(([id, name, hex, trim, finish, rarity]) => ({ id: 'paint-' + id, name, hex, trim, finish, rarity, tier: 'starter', price: 0 }));
const PAINT_FINISH = { gloss: { roughness: .3, metalness: .12, name: 'Gloss' }, metallic: { roughness: .22, metalness: .55, name: 'Metallic' }, matte: { roughness: .78, metalness: 0, name: 'Matte' }, pearl: { roughness: .18, metalness: .3, name: 'Pearl' } };
const KART_DECALS = [
  ['none', 'No decal', 'common'], ['flames', 'Hot Flames', 'rare'], ['stars', 'Starry', 'common'], ['bolt', 'Lightning', 'rare'], ['stripes', 'Racing Stripes', 'common'], ['checker', 'Checkered', 'common'],
  ['hearts', 'Hearts', 'common'], ['sakura', 'Sakura', 'rare'], ['paws', 'Paw Prints', 'common'], ['waves', 'Ocean Waves', 'rare'], ['tiger', 'Tiger Stripes', 'epic']
].map(([id, name, rarity]) => ({ id: 'decal-' + id, name, rarity, tier: id === 'sakura' ? 'seasonal' : 'starter', season: id === 'sakura' ? 'spring' : undefined, price: id === 'tiger' ? 250 : 0 }));
const KART_EXHAUSTS = [
  { id: 'exhaust-classic', name: 'Classic Fire', rarity: 'common', tier: 'starter', price: 0, outer: '#ff7a2e', inner: '#fff3c4', puff: '#ffffff' },
  { id: 'exhaust-blue', name: 'Blue Blaze', rarity: 'rare', tier: 'starter', price: 0, outer: '#2f8bff', inner: '#dff6ff', puff: '#dbeeff' },
  { id: 'exhaust-rainbow', name: 'Rainbow Trail', rarity: 'legendary', tier: 'premium', price: 500, outer: 'rainbow', inner: '#ffffff', puff: 'rainbow' },
  { id: 'exhaust-stars', name: 'Star Sparkle', rarity: 'epic', tier: 'premium', price: 350, outer: '#ff6fd8', inner: '#fff6c4', puff: '#ffe3f6', sparks: '#ffe066' },
  { id: 'exhaust-plasma', name: 'Green Plasma', rarity: 'rare', tier: 'seasonal', season: 'halloween', price: 250, outer: '#3dff7a', inner: '#eaffd8', puff: '#d4ffd9', sparks: '#7dff9a' }
];
const KART_GLOWS = [
  ['off', 'Off', null, 'common'], ['cyan', 'Ice Cyan', '#38e1ff', 'common'], ['pink', 'Hot Pink', '#ff4fd8', 'common'], ['purple', 'Purple Haze', '#9b5cff', 'rare'], ['lime', 'Lime Light', '#9dff3a', 'common'],
  ['orange', 'Sunset Orange', '#ff8a2e', 'common'], ['red', 'Ruby Red', '#ff2e4d', 'rare'], ['gold', 'Gold', '#ffcf3a', 'epic'], ['white', 'Snow White', '#f2f6ff', 'rare']
].map(([id, name, col, rarity]) => ({ id: 'glow-' + id, name, col, rarity, tier: 'starter', price: id === 'gold' ? 200 : 0 }));
// slots in tab order
const KART_SLOTS = [
  { key: 'body', tab: 'Body', list: KART_BODIES, perf: true },
  { key: 'wheels', tab: 'Wheels', list: KART_WHEELS },
  { key: 'spoiler', tab: 'Spoiler', list: KART_SPOILERS },
  { key: 'paint', tab: 'Paint', list: KART_PAINTS },
  { key: 'decal', tab: 'Decals', list: KART_DECALS },
  { key: 'exhaust', tab: 'Exhaust', list: KART_EXHAUSTS },
  { key: 'glow', tab: 'Underglow', list: KART_GLOWS }
];
const KART_ITEM = {}; for (const s of KART_SLOTS) for (const it of s.list) { it.slot = s.key; KART_ITEM[it.id] = it; }
const KART_DEFAULT = Object.freeze({ body: 'body-classic', wheels: 'wheel-classic', spoiler: 'spoiler-classic', paint: 'paint-sunset', decal: 'decal-none', exhaust: 'exhaust-classic', glow: 'glow-off' });
// For this test build every item is free and owned. When the shop arrives, set this to false and items outside 'owned' show as locked.
const GARAGE_ALL_FREE = true;
function kartCfg(c) { // any saved or incoming config becomes a valid one (unknown ids fall back to the default)
  const o = {}; for (const s of KART_SLOTS) { const id = c && c[s.key], it = KART_ITEM[id]; o[s.key] = it && it.slot === s.key ? id : KART_DEFAULT[s.key]; }
  return o;
}
const kartCfgKey = c => KART_SLOTS.map(s => c[s.key]).join('|');
const kartStatMul = b => { // small, fair multipliers: a 10 in speed is under 3% faster at the top than a 6
  const s = (b && b.stats) || KART_BODIES[0].stats, d = k => s[k] - 6;
  return { top: 1 + d('speed') * .007, acc: 1 + d('accel') * .045, turn: 1 + d('handling') * .028, mass: 1 + d('weight') * .07, grip: 1 + d('traction') * .06 };
};
const KST0 = Object.freeze(kartStatMul(KART_BODIES[0]));
