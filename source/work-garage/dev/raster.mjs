import * as THREE from 'three';
import zlib from 'zlib'; import fs from 'fs';
// tiny CPU renderer for checking character shapes (flat shading, z-buffer)
export function render(meshes, cam, W, H, opts = {}) {
  const img = new Float32Array(W * H * 3), zb = new Float32Array(W * H).fill(Infinity);
  const bg = opts.bg || [0.86, 0.9, 0.96];
  for (let i = 0; i < W * H; i++) { const f = i / W / H; img[i * 3] = bg[0] - f * .08; img[i * 3 + 1] = bg[1] - f * .08; img[i * 3 + 2] = bg[2] - f * .05; }
  cam.updateMatrixWorld(); const VP = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  const L = new THREE.Vector3(.4, .8, .6).normalize(), L2 = new THREE.Vector3(-.6, .2, -.5).normalize();
  const v = new THREE.Vector3();
  for (const m of meshes) {
    if (!m.visible) continue;
    m.updateMatrixWorld(true); if (m.skeleton) m.skeleton.update();
    const g = m.geometry, pos = g.attributes.position, col = g.attributes.color, n = pos.count;
    const wp = new Float32Array(n * 3), sp = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, i); if (m.isSkinnedMesh) m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld);
      wp[i * 3] = v.x; wp[i * 3 + 1] = v.y; wp[i * 3 + 2] = v.z;
      v.applyMatrix4(VP); sp[i * 3] = (v.x * .5 + .5) * W; sp[i * 3 + 1] = (1 - (v.y * .5 + .5)) * H; sp[i * 3 + 2] = v.z;
    }
    const idx = g.index ? g.index.array : null, tc = idx ? idx.length : n;
    const basic = m.material && m.material.isMeshBasicMaterial;
    const mm = [].concat(m.material)[0], mc = mm && mm.color ? mm.color : { r: 1, g: 1, b: 1 };
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nn = new THREE.Vector3(), camDir = new THREE.Vector3();
    for (let t = 0; t < tc; t += 3) {
      const a = idx ? idx[t] : t, b = idx ? idx[t + 1] : t + 1, c = idx ? idx[t + 2] : t + 2;
      e1.set(wp[b * 3] - wp[a * 3], wp[b * 3 + 1] - wp[a * 3 + 1], wp[b * 3 + 2] - wp[a * 3 + 2]);
      e2.set(wp[c * 3] - wp[a * 3], wp[c * 3 + 1] - wp[a * 3 + 1], wp[c * 3 + 2] - wp[a * 3 + 2]);
      nn.crossVectors(e1, e2); if (nn.lengthSq() < 1e-14) continue; nn.normalize();
      camDir.set(cam.position.x - wp[a * 3], cam.position.y - wp[a * 3 + 1], cam.position.z - wp[a * 3 + 2]);
      if (nn.dot(camDir) < 0) nn.negate();
      let li = basic ? 1 : .42 + .6 * Math.max(0, nn.dot(L)) + .18 * Math.max(0, nn.dot(L2));
      const cr = (col ? (col.getX(a) + col.getX(b) + col.getX(c)) / 3 : 1) * mc.r, cg = (col ? (col.getY(a) + col.getY(b) + col.getY(c)) / 3 : 1) * mc.g, cb = (col ? (col.getZ(a) + col.getZ(b) + col.getZ(c)) / 3 : 1) * mc.b;
      const R = cr * li, G = cg * li, B = cb * li;
      const x0 = sp[a * 3], y0 = sp[a * 3 + 1], z0 = sp[a * 3 + 2], x1 = sp[b * 3], y1 = sp[b * 3 + 1], z1 = sp[b * 3 + 2], x2 = sp[c * 3], y2 = sp[c * 3 + 1], z2 = sp[c * 3 + 2];
      const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2))), maxX = Math.min(W - 1, Math.ceil(Math.max(x0, x1, x2))), minY = Math.max(0, Math.floor(Math.min(y0, y1, y2))), maxY = Math.min(H - 1, Math.ceil(Math.max(y0, y1, y2)));
      const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(area) < 1e-9) continue;
      for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
        const px = x + .5, py = y + .5;
        const w0 = ((x1 - px) * (y2 - py) - (x2 - px) * (y1 - py)) / area, w1 = ((x2 - px) * (y0 - py) - (x0 - px) * (y2 - py)) / area, w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const z = w0 * z0 + w1 * z1 + w2 * z2, k = y * W + x; if (z >= zb[k] || z < -1) continue;
        zb[k] = z; img[k * 3] = R; img[k * 3 + 1] = G; img[k * 3 + 2] = B;
      }
    }
  }
  return { W, H, img };
}
const toS = x => { x = Math.max(0, Math.min(1, x)); return Math.round(255 * (x <= .0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - .055)); };
export function savePNG(file, tiles, cols) { // tiles: [{W,H,img}] same size
  const tw = tiles[0].W, th = tiles[0].H, rows = Math.ceil(tiles.length / cols), W = tw * cols, H = th * rows;
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; for (let x = 0; x < W; x++) { const ti = Math.floor(y / th) * cols + Math.floor(x / tw), T = tiles[ti]; let r = 255, g = 255, b = 255; if (T) { const k = ((y % th) * tw + (x % tw)) * 3; r = toS(T.img[k]); g = toS(T.img[k + 1]); b = toS(T.img[k + 2]); } const o = y * (W * 3 + 1) + 1 + x * 3; raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; } }
  const crc = buf => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } c = 0xffffffff; for (const b of buf) c = t[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td)); return Buffer.concat([len, td, cr]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
