// run another bench with a custom kart already saved in this browser
import './env.mjs';
const cfg = JSON.parse(process.argv[2]);
localStorage.setItem('pinoKart.garage.v1', JSON.stringify({ v: 1, equipped: cfg, owned: [], updated: 'test' }));
process.argv.splice(2, 1);
const f = process.argv[2]; process.argv.splice(2, 1);
await import('./' + f);
