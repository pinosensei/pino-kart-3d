import { clockStep } from './env.mjs';
import { $el as $ } from './env.mjs';
import { R } from './shim.mjs';
const L = []; globalThis.addEventListener = (ev, fn, o) => { if (ev === 'keydown') L.push([fn, o === true || (o && o.capture)]); };
await import('./game.mjs');
const T = globalThis.__pinoTest, PK = globalThis.PinoKart;
const step = (n = 1) => { for (let k = 0; k < n; k++) { clockStep(1000 / 30); R.inst.loop(); } };
// browser-like dispatch at window: capture listeners all run; bubble ones only if not stopped
const key = (code, extra = {}) => { let stopped = false; const e = { code, key: code, target: extra.target || document.body, shiftKey: !!extra.shiftKey, repeat: false, preventDefault() {}, stopPropagation() { stopped = true; }, ...extra };
  for (const [fn, cap] of L) if (cap) fn(e); if (!stopped) for (const [fn, cap] of L) if (!cap) fn(e); };
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
step(10);
ok(PK.openShop() === true && T.SHOP.on, 'shop open'); step(5);
const d0 = T.SHOP.dev; key('KeyD', { shiftKey: true }); ok(T.SHOP.dev !== d0, 'Shift+D toggles developer tools inside the garage');
T.shopSetCat('body'); step(3);
const c0 = T.SHOP.cards[0]; for (const c of T.SHOP.cards) { const cl = c.classList, t = cl.toggle; c.classList = Object.assign(Object.create(Object.getPrototypeOf(cl)), cl, { contains: k => String(c.className).split(' ').includes(k), toggle: (...a) => t && t.apply(cl, a), add: (...a) => cl.add && cl.add(...a), remove: (...a) => cl.remove && cl.remove(...a) }); } $('shCele').hidden = true; c0.focus && c0.focus(); key('ArrowRight', { target: c0 }); step(1);
ok(T.SHOP.sel.body === T.SHOP.cards[1].dataset.id, 'arrow key moves to the next card');
key('Escape'); step(2);  ok(!T.SHOP.on, 'Escape leaves the shop');
console.log(fail ? fail + ' FAILED' : 'ALL PASSED');
