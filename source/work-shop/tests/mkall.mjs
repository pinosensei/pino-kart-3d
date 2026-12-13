import fs from 'fs';
await import('./game.mjs');
const T = globalThis.__pinoTest;
fs.writeFileSync('lsAll.json', JSON.stringify({ 'pinoKart.inventory.v1': JSON.stringify({ v: 1, owned: T.SHOP_ITEMS.map(i => i.sid), kept: [], pending: null, log: [], created: 'x', migrated: null }) }));
console.log(T.SHOP_ITEMS.length); process.exit(0);
