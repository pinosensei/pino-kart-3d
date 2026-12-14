export * from 'three';
import * as T from 'three';
export const STATS = { calls: 0, tris: 0, frames: 0, sumCalls: 0, sumTris: 0, maxCalls: 0, maxTris: 0 };
const frustum = new T.Frustum(), pm = new T.Matrix4(), sph = new T.Sphere();
function countTris(g) { if (!g) return 0; const n = g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0); return n / 3; }
export const R = { inst: null };
export class WebGLRenderer {
  constructor(o) { R.inst = this; this.domElement = o && o.canvas; this.shadowMap = { enabled: false, type: 0 }; this.capabilities = { getMaxAnisotropy: () => 8 }; this.info = { memory: {}, render: {} }; this.loop = null; this.outputColorSpace = ''; }
  setPixelRatio(p) { this.pr = p; } setSize() {} setAnimationLoop(f) { this.loop = f; } dispose() { this.disposed = true; } forceContextLoss() {}
  compile() {} async compileAsync() {}
  setViewport(...a) { this.vp = a; } setScissor(...a) { this.sc = a; } setScissorTest(v) { this.st = v; } setClearColor() {} clear() {} getPixelRatio() { return this.pr || 1; } getContext() { return {}; }
  render(scene, camera) {
    if (globalThis.__renderLog) globalThis.__renderLog.push({ cam: camera, vp: this.vp ? this.vp.slice() : null, sc: this.sc ? this.sc.slice() : null, st: !!this.st });
    if (!globalThis.__countRender) return;
    scene.updateMatrixWorld(); scene.traverse(o => { if (o.isLOD && o.autoUpdate) o.update(camera); }); // as the real renderer does
    camera.updateMatrixWorld(); pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pm);
    let calls = 0, tris = 0;
    scene.traverseVisible(o => {
      if (!(o.isMesh || o.isSprite || o.isPoints || o.isLine)) return;
      if (o.isLOD) return;
      if (o.frustumCulled !== false && o.geometry) {
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); sph.copy(o.boundingSphere).applyMatrix4(o.matrixWorld); }
        else sph.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
        if (!frustum.intersectsSphere(sph)) return;
      }
      const mats = [].concat(o.material); calls += mats.length;
      tris += countTris(o.geometry) * (o.isInstancedMesh ? o.count : 1);
    });
    STATS.calls = calls; STATS.tris = tris; STATS.frames++; STATS.sumCalls += calls; STATS.sumTris += tris; STATS.maxCalls = Math.max(STATS.maxCalls, calls); STATS.maxTris = Math.max(STATS.maxTris, tris);
  }
}
export class PMREMGenerator { constructor() {} fromScene() { return { texture: new T.Texture() }; } dispose() {} }
