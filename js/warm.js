// ─────────────────────────────────────────────────────────────
//  Warm-up: draw 3D objects once, ahead of time, into a single pixel.
//
//  Why: on Windows, Chrome draws WebGL through Direct3D, and the graphics driver finishes building an
//  object's shader (and its shadow shader, buffers and textures) only on that object's first real draw.
//  On integrated graphics with an empty shader cache that is ~0.2 s per object — so a new step of the
//  journey used to freeze the page for 0.3–1 s the moment it scrolled into view.
//
//  A warmer draws the objects one at a time on its own layer, so each piece of work is short and it can
//  stop after a small time budget and carry on in the visitor's next pause.
// ─────────────────────────────────────────────────────────────
import * as THREE from 'three';

const LAYER = 31; // a layer nothing else uses: only the object being warmed (and the lights) are drawn
const SEEN = new WeakMap(); // renderer → signatures already warmed

/** Call after disposing a renderer's materials (a new product): their shaders may be gone, so warm them again. */
export function forgetWarm(renderer) { SEEN.delete(renderer); }

/**
 * renderer/scene: what the objects will really be drawn with.
 * target: the render target the real frames go to (null = the canvas) — shaders differ per target.
 * place(camera): optional, aims the warm camera at the objects (default: camera as given).
 */
export function makeWarmer(renderer, scene, camera, objects, { target = null } = {}) {
  // objects drawn the same way as one already queued (same shader, same vertex layout) need no draw of their
  // own — only their textures uploaded
  const queue = [], texSeen = new Set();
  const seen = SEEN.get(renderer) || new Set(); // shared by all warmers of a renderer (until forgetWarm)
  SEEN.set(renderer, seen);
  for (const o of objects) {
    const sig = signature(o);
    if (!seen.has(sig)) { seen.add(sig); queue.push(o); continue; }
    for (const t of textures(o.material)) if (!texSeen.has(t)) { texSeen.add(t); queue.push(t); }
  }
  objects = queue;
  let i = 0;
  const cam = camera.clone();
  cam.layers.set(LAYER);
  return {
    camera: cam,
    get done() { return i >= objects.length; },
    /** Warm objects until budgetMs has passed. Returns true while objects are left. */
    step(budgetMs = 45) {
      if (i >= objects.length) return false;
      const t0 = performance.now();
      const r = renderer, prevTarget = r.getRenderTarget();
      const saved = target ? { vp: target.viewport.clone(), sc: target.scissor.clone(), on: target.scissorTest }
        : { vp: r.getViewport(new THREE.Vector4()), sc: r.getScissor(new THREE.Vector4()), on: r.getScissorTest() };
      if (target) { target.viewport.set(0, 0, 1, 1); target.scissor.set(0, 0, 1, 1); target.scissorTest = true; }
      r.setRenderTarget(target);
      if (!target) { r.setViewport(0, 0, 1, 1); r.setScissor(0, 0, 1, 1); r.setScissorTest(true); }
      // lights must count exactly as in a real frame, or the shaders built here would be the wrong ones
      scene.traverse((o) => { if (o.isLight) o.layers.enable(LAYER); });
      cam.updateMatrixWorld();
      try {
        while (i < objects.length) {
          const o = objects[i++];
          if (o.isTexture) { r.initTexture(o); if (performance.now() - t0 > budgetMs) break; continue; }
          // this object (and its parents) visible for one draw, whatever state the animation left it in
          const chain = [];
          for (let p = o; p; p = p.parent) { chain.push(p, p.visible); p.visible = true; }
          const culled = o.frustumCulled;
          o.frustumCulled = false;
          o.layers.enable(LAYER);
          r.render(scene, cam);
          o.layers.disable(LAYER);
          o.frustumCulled = culled;
          for (let k = 0; k < chain.length; k += 2) chain[k].visible = chain[k + 1];
          if (performance.now() - t0 > budgetMs) break;
        }
      } finally {
        if (target) { target.viewport.copy(saved.vp); target.scissor.copy(saved.sc); target.scissorTest = saved.on; }
        else { r.setViewport(saved.vp); r.setScissor(saved.sc); r.setScissorTest(saved.on); }
        r.setRenderTarget(prevTarget);
      }
      return i < objects.length;
    },
  };
}

const TEX_SLOTS = ['map', 'roughnessMap', 'metalnessMap', 'normalMap', 'alphaMap', 'emissiveMap', 'aoMap', 'bumpMap', 'clearcoatNormalMap', 'sheenColorMap'];
function textures(m) { return TEX_SLOTS.map((k) => m[k]).filter((t) => t && t.isTexture); }

/** What decides which shader (and vertex layout) an object is drawn with — objects that match share one warm-up. */
function signature(o) {
  const m = o.material, g = o.geometry;
  const attrs = g ? Object.keys(g.attributes).map((k) => k + g.attributes[k].itemSize).sort().join(',') : '';
  return [
    o.type, o.castShadow, o.receiveShadow, !!o.customDepthMaterial, !!o.instanceColor,
    m.isShaderMaterial ? m.uuid : m.type, m.customProgramCacheKey?.() ?? '', TEX_SLOTS.filter((k) => m[k]).join(','),
    m.transparent, m.side, m.flatShading, m.vertexColors, m.alphaTest > 0, m.fog, m.toneMapped, m.blending, m.depthWrite,
    m.clearcoat > 0, m.transmission > 0, m.sheen > 0, m.iridescence > 0, m.anisotropy > 0, m.dispersion > 0,
    (m.clippingPlanes || []).length, JSON.stringify(m.defines || {}), attrs, g?.index ? 'i' : 'n',
  ].join('|');
}

/** Everything drawable under root (meshes, instanced meshes, points, lines, sprites). */
export function drawables(root) {
  const out = [];
  root.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material) out.push(o); });
  return out;
}
