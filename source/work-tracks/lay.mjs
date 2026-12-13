import * as THREE from 'three';
const V3 = THREE.Vector3;
export function path(pts, N = 720) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new V3(x, 0, z)), true, 'centripetal');
  const P = c.getSpacedPoints(N); P.pop(); const T = [], D = []; let L = 0;
  for (let i = 0; i < N; i++) { T.push(P[(i + 1) % N].clone().sub(P[(i - 1 + N) % N]).normalize()); D.push(L); L += P[i].distanceTo(P[(i + 1) % N]); }
  return { P, T, D, L, N };
}
export function metrics(pts, W) {
  const { P, T, D, L, N } = path(pts); const seg = L / N;
  let minR = 1e9, minRi = 0; for (let i = 0; i < N; i++) { const a = Math.atan2(T[(i + N - 3) % N].x, T[(i + N - 3) % N].z), b = Math.atan2(T[(i + 3) % N].x, T[(i + 3) % N].z); let d = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); const R = 6 * seg / Math.max(d, 1e-6); if (R < minR) { minR = R; minRi = i; } }
  let clear = 1e9, ci = 0, cj = 0; for (let i = 0; i < N; i += 2) for (let j = i + 2; j < N; j += 2) { let ds = Math.abs(D[j] - D[i]); ds = Math.min(ds, L - ds); if (ds < 70) continue; const d = P[i].distanceTo(P[j]); if (d < clear) { clear = d; ci = i; cj = j; } }
  const hs = Math.round(55 / seg); let turn = 0; for (let k = -hs; k < 6; k++) { const i = (k + N) % N, j = (k + 1 + N) % N; const a = Math.atan2(T[i].x, T[i].z), b = Math.atan2(T[j].x, T[j].z); turn += Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); }
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
  return { len: L.toFixed(0), minR: minR.toFixed(1) + '@' + (minRi / N).toFixed(2), clear: clear.toFixed(1) + '@' + (ci / N).toFixed(2) + '/' + (cj / N).toFixed(2), startTurnDeg: (turn * 57.3).toFixed(1), box: [x0, x1, z0, z1].map(v => v.toFixed(0)).join(','), P };
}
export function ascii(P, w = 90, h = 42) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
  const g = [...Array(h)].map(() => Array(w).fill(' ')); const k = Math.min((w - 1) / (x1 - x0), (h - 1) / (z1 - z0) * 2);
  P.forEach((p, i) => { const X = Math.round((p.x - x0) * k), Z = Math.round((p.z - z0) * k / 2); g[Z][X] = i === 0 ? 'S' : i < 25 ? '>' : (i % 60 === 0 ? String((i / 72) | 0) : '#'); });
  return g.map(r => r.join('')).join('\n');
}
if (process.argv[2]) { const L = JSON.parse(process.argv[2]); const m = metrics(L, 14); console.log(m.len, 'minR', m.minR, 'clear', m.clear, 'startTurn', m.startTurnDeg, 'box', m.box); console.log(ascii(m.P)); }
