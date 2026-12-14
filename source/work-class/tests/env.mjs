// minimal browser stand-ins so the game module runs in Node
let now = 0; export const clockStep = ms => { now += ms; };
globalThis.performance = { now: () => now };
const ctxProxy = () => new Proxy({}, { get(o, k) { if (k in o) return o[k]; if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createConicGradient') return () => ({ addColorStop() {} }); if (k === 'measureText') return s => ({ width: String(s).length * 10 }); if (k === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }); if (k === 'canvas') return {}; return () => {}; }, set(o, k, v) { o[k] = v; return true; } });
class El {
  constructor(tag = 'div', id = '') { this.tagName = tag.toUpperCase(); this.id = id; this.children = []; this.style = { setProperty() {}, removeProperty() {} }; this.dataset = {}; this.hidden = false; this.textContent = ''; this._html = ''; this.width = 300; this.height = 150; this.offsetWidth = 100; this.value = ''; this.checked = false; this.className = '';
    const set = new Set(); this.classList = { add: (...c) => c.forEach(x => set.add(x)), remove: (...c) => c.forEach(x => set.delete(x)), toggle: (c, v) => { const on = v === undefined ? !set.has(c) : v; on ? set.add(c) : set.delete(c); return on; }, contains: c => set.has(c) }; }
  set innerHTML(v) { this._html = v; if (v === '') this.children = []; } get innerHTML() { return this._html; } get lastChild() { return this.children[this.children.length - 1] || null; } get firstChild() { return this.children[0] || null; }
  getContext() { return this._ctx || (this._ctx = ctxProxy()); } toDataURL() { return 'data:,'; }
  addEventListener() {} removeEventListener() {} appendChild(c) { if (c && c.parentNode && c.parentNode !== this && c.parentNode.children) { const i = c.parentNode.children.indexOf(c); if (i >= 0) c.parentNode.children.splice(i, 1); } if (c && typeof c === 'object') c.parentNode = this; if (!this.children.includes(c)) this.children.push(c); return c; } insertBefore(c, ref) { if (c.parentNode && c.parentNode.children) { const i = c.parentNode.children.indexOf(c); if (i >= 0) c.parentNode.children.splice(i, 1); } c.parentNode = this; const k = this.children.indexOf(ref); if (k >= 0) this.children.splice(k, 0, c); else this.children.push(c); return c; } append(...c) { for (const x of c) this.children.push(typeof x === 'string' ? Object.assign(new El('#text'), { textContent: x }) : x); } remove() {} focus() {} blur() {} click() { if (this.onclick) this.onclick({}); }
  setAttribute(k, v) { this['attr_' + k] = v; } getAttribute(k) { return this['attr_' + k]; } removeAttribute() {} setPointerCapture() {} querySelector(q) { return this._find(q) || new El(); } querySelectorAll(q) { const o = []; this._walk(c => { if (this._match(c, q)) o.push(c); }); return o; } prepend(...c) { this.children.unshift(...c); } contains(x) { let f = false; this._walk(c => { if (c === x) f = true; }); return f; }
  _walk(fn) { for (const c of this.children) { if (c && typeof c === 'object') { fn(c); if (c._walk) c._walk(fn); } } } _match(c, q) { if (!q) return false; for (const part of String(q).split(',')) { const p = part.trim(), m = p.match(/^\.([\w-]+)(?:\s+([\w-]+))?$/); if (p[0] === '#' && c.id === p.slice(1)) return true; if (m && !m[2] && (c.className || '').split(' ').includes(m[1])) return true; } return false; }
  _find(q) { const s = String(q || ''), m = s.match(/^\.([\w-]+)\s+([\w-]+)$/); if (m) { let hit = null; this._walk(c => { if (!hit && (c.className || '').split(' ').includes(m[1])) c._walk(d => { if (!hit && d.tagName === m[2].toUpperCase()) hit = d; }); }); return hit; } let hit = null; this._walk(c => { if (!hit && this._match(c, s)) hit = c; }); return hit; } closest() { return null; }
  getRootNode() { return globalThis.document; } releasePointerCapture() {} hasPointerCapture() { return false; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 300, height: 150 }; }
}
const els = new Map();
globalThis.document = { getElementById: id => els.get(id) || (els.set(id, new El('div', id)), els.get(id)), createElement: t => new El(t), createTextNode: x => Object.assign(new El('#text'), { textContent: String(x) }), querySelectorAll: () => [], querySelector: () => new El(), addEventListener() {}, removeEventListener() {}, body: new El('body'), documentElement: new El('html'), hidden: false };
globalThis.window = globalThis;
// window listeners are kept with their capture flag so key presses can be played back in browser order
const WL = globalThis.__winListeners = [];
globalThis.addEventListener = (ev, fn, o) => { const cap = o === true || !!(o && o.capture); WL.push({ ev, fn, cap }); if (ev === 'keydown') (globalThis.__keydown ||= []).push(fn); };
globalThis.removeEventListener = (ev, fn) => { const i = WL.findIndex(l => l.ev === ev && l.fn === fn); if (i >= 0) WL.splice(i, 1); };
export function fireKey(type, code, extra = {}) { // capture listeners first, then bubble ones; stopImmediatePropagation ends it
  let stop = false, prevented = false;
  const e = { type, code, key: code, repeat: false, ...extra, preventDefault() { prevented = true; }, stopPropagation() { stop = true; }, stopImmediatePropagation() { stop = true; } };
  for (const phase of [true, false]) for (const l of WL.slice()) { if (stop) break; if (l.ev === type && l.cap === phase) l.fn(e); }
  return { stopped: stop, prevented };
}
export const fireWin = (type, e = {}) => { for (const l of WL.slice()) if (l.ev === type) l.fn(e); };
// game controllers: tests put pads in globalThis.__pads
globalThis.__pads = [];
try { Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => globalThis.__pads, userAgent: 'node' }, configurable: true, writable: true }); } catch (e) {}
export const pad = (axes = [0, 0], pressed = []) => ({ connected: true, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: pressed.includes(i), value: pressed.includes(i) ? 1 : 0 })) });
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} }); globalThis.devicePixelRatio = 1; globalThis.innerWidth = 1280; globalThis.innerHeight = 720;
globalThis.requestAnimationFrame = f => setTimeout(() => f(now), 0); globalThis.cancelAnimationFrame = () => {};
globalThis.localStorage = (() => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), key: i => [...m.keys()][i] ?? null, get length() { return m.size; }, clear: () => m.clear() }; })();
globalThis.AudioContext = undefined; globalThis.webkitAudioContext = undefined;
export const $el = id => document.getElementById(id);
