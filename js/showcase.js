import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { TAU, clamp01, lerp, smooth, easeInOut, easeOutBack, rng } from './util3d.js';
import { bottleKit, studioEnvScene, SHAPES, cheapenGlass } from './bottle.js';
import { makeClampPass } from './post.js';
import { perf, tuneRenderer } from './perf.js';

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

const PI = Math.PI;
const SPACING = 1.42;
const FLIP = new THREE.Matrix4().makeScale(1, -1, 1);

const THEME = {
  edible: {
    bg: '#0c0805', glowA: '#4a2c10', glowB: '#140c06', floor: '#120c07', sheen: '#4a3218',
    env: { top: '#3a2e22', mid: '#100c08', bot: '#060403', box: 5, tintA: '#ffad3d', tintB: '#ffe0a0' },
    rimA: '#ffad3d', rimB: '#ffe0a0', title: ['#fff7e6', '#f0cf8c', '#a56d22'], glow: 'rgba(255,170,60,0.55)',
  },
  hair: {
    bg: '#040a07', glowA: '#173a26', glowB: '#06110b', floor: '#06110c', sheen: '#183a28',
    env: { top: '#22342a', mid: '#08100b', bot: '#030604', box: 4.5, tintA: '#8fdc86', tintB: '#e6c46c' },
    rimA: '#8fdc86', rimB: '#e6c46c', title: ['#f3f7e6', '#cfe0a0', '#4f7a3a'], glow: 'rgba(140,220,120,0.5)',
  },
};

let causticTex = null;
function caustics() {
  if (causticTex) return causticTex;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const R = rng(5);
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 7; k++) {
    g.strokeStyle = `rgba(255,255,255,${0.12 + R() * 0.12})`; g.lineWidth = 2 + R() * 3;
    g.beginPath();
    const r0 = 20 + k * 14;
    for (let a = 0; a <= TAU + 0.01; a += 0.08) {
      const r = r0 + Math.sin(a * (3 + k) + k) * (4 + k);
      const x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r * 0.8;
      a === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();
  }
  causticTex = new THREE.CanvasTexture(c);
  causticTex.colorSpace = THREE.SRGBColorSpace;
  return causticTex;
}

export class Showcase {
  constructor(canvas, { preserve = false, instant = false } = {}) {
    this.instant = instant;
    // weak GPUs: no post-processing at all (the canvas does its own anti-aliasing instead)
    const post = perf.cfg.bloom;
    const r = this.renderer = tuneRenderer(new THREE.WebGLRenderer({ canvas, antialias: !post, preserveDrawingBuffer: preserve, powerPreference: 'high-performance' }));
    this.pr = perf.pixelRatio();
    r.setPixelRatio(this.pr);
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.1;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
    this.pmrem = new THREE.PMREMGenerator(r);
    this.envs = {};
    this.spot = new THREE.SpotLight('#fff4e6', 70, 30, 0.5, 0.75, 1.6);
    this.spot.position.set(0, 9, 2.5);
    this.rimL = new THREE.DirectionalLight('#fff', 2.4); this.rimL.position.set(-6, 3, -5);
    this.rimR = new THREE.DirectionalLight('#fff', 2.2); this.rimR.position.set(6, 2.5, -4);
    this.hemi = new THREE.HemisphereLight('#ffffff', '#000000', 0.25);
    this.scene.add(this.spot, this.spot.target, this.rimL, this.rimR, this.hemi);

    // backdrop: a soft glow behind the row, fading to dark
    this.backMat = new THREE.ShaderMaterial({
      uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 a; uniform vec3 b; varying vec2 vUv;
        void main(){ vec2 p = (vUv - vec2(0.5, 0.55)) * vec2(1.0, 1.7); float d = length(p);
          vec3 c = mix(a, b, smoothstep(0.0, 0.55, d));
          c += a * 0.35 * exp(-pow((vUv.x - 0.5) * 7.0, 2.0)) * smoothstep(0.2, 0.9, vUv.y);
          gl_FragColor = vec4(c, 1.0); }`,
      depthWrite: false,
    });
    this.backdrop = new THREE.Mesh(new THREE.PlaneGeometry(70, 34), this.backMat);
    this.backdrop.position.set(0, 6, -9);
    this.scene.add(this.backdrop);

    // the big title lives in 3D so the glass refracts it and the floor reflects it
    this.titleMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: new THREE.Color(0.92, 0.92, 0.92) });
    this.title = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.titleMat);
    this.scene.add(this.title);

    this.row = new THREE.Group();
    this.scene.add(this.row);
    this.floorMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uColor: { value: new THREE.Color() }, uSheen: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform vec3 uColor; uniform vec3 uSheen; varying vec3 vW;
        void main(){
          vec2 p = vW.xz;
          float d = length(p * vec2(0.42, 1.0));
          float a = mix(0.72, 0.97, smoothstep(0.1, 2.4, p.y)) * (1.0 - smoothstep(3.0, 9.0, d));
          float band = exp(-pow(p.y - 0.4, 2.0) * 0.9) * exp(-p.x * p.x * 0.02);
          gl_FragColor = vec4(mix(uColor, uSheen, band * 0.85), a);
        }`,
    });
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 24), this.floorMat);
    this.floor.rotation.x = -PI / 2;
    this.floor.renderOrder = 20;
    this.scene.add(this.floor);

    // post-processing: gentle bloom on the brightest highlights
    if (post) {
      const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: perf.cfg.msaa });
      this.composer = new EffectComposer(r, rt);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.composer.addPass(this.clampPass = makeClampPass(10));
      this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.4, 0.92);
      this.composer.addPass(this.bloom);
      this.composer.addPass(new OutputPass());
    }

    this.items = [];
    this.leaving = [];
    this.hover = -1;
    this.focus = 0;
    this.selectedId = null;
    this.offset = 0;
    this.ray = new THREE.Raycaster();
    this.ndc = new THREE.Vector2(9, 9);
    this.w = 1; this.h = 1;
    this._v = new THREE.Vector3();
    this.hitGeo = new THREE.CylinderGeometry(0.55, 0.55, 2.1, 12).translate(0, 1.0, 0);
    this.planeGeo = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2);
  }

  applyTheme(mode) {
    const T = THEME[mode];
    if (!this.envs[mode]) {
      const es = studioEnvScene(T.env);
      this.envs[mode] = this.pmrem.fromScene(es, 0.02).texture;
      es.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    }
    this.scene.environment = this.envs[mode];
    this.scene.background = new THREE.Color(T.bg);
    this.backMat.uniforms.a.value.set(T.glowA);
    this.backMat.uniforms.b.value.set(T.glowB);
    this.rimL.color.set(T.rimB); this.rimR.color.set(T.rimA);
    this.floorMat.uniforms.uColor.value.set(T.floor);
    this.floorMat.uniforms.uSheen.value.set(T.sheen);
  }

  setTitle(text, mode) {
    const T = THEME[mode];
    const c = document.createElement('canvas');
    const ts = perf.tier === 'high' ? 1 : 0.7; // texture size: the title never needs more than ~1.5× screen width
    c.width = Math.round(3200 * ts); c.height = Math.round(720 * ts);
    const g = c.getContext('2d');
    g.scale(ts, ts);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = 520;
    g.font = `400 ${size}px Anton, Impact, sans-serif`;
    while (g.measureText(text.toUpperCase()).width > 3000 && size > 200) { size -= 10; g.font = `400 ${size}px Anton, Impact, sans-serif`; }
    const gr = g.createLinearGradient(0, 360 - size * 0.45, 0, 360 + size * 0.45);
    gr.addColorStop(0, T.title[0]); gr.addColorStop(0.5, T.title[1]); gr.addColorStop(1, T.title[2]);
    g.shadowColor = T.glow; g.shadowBlur = 60 * ts; // shadowBlur ignores the canvas scale
    g.fillStyle = gr;
    g.fillText(text.toUpperCase(), 1600, 372);
    g.shadowBlur = 0;
    g.fillText(text.toUpperCase(), 1600, 372);
    if (this.titleTex) this.titleTex.dispose();
    this.titleTex = new THREE.CanvasTexture(c);
    this.titleTex.colorSpace = THREE.SRGBColorSpace;
    this.titleTex.anisotropy = 8;
    this.titleMat.map = this.titleTex;
    this.titleMat.needsUpdate = true;
    this.titleAspect = c.height / c.width;
    this.placeTitle();
  }

  async setProducts(list, mode, titleText) {
    const token = this.buildToken = (this.buildToken || 0) + 1;
    try { await document.fonts.ready; } catch (e) { /* ignore */ }
    if (token !== this.buildToken) return; // a newer request (mode switch) took over
    if (this.mode === mode && this.items.length) return;
    this.mode = mode;
    this.applyTheme(mode);
    this.setTitle(titleText, mode);
    for (const it of this.items) { it.leaving = true; it.leaveT = 0; this.leaving.push(it); }
    const delay = this.items.length ? 0.35 : 0.1;
    this.items = [];
    const R = rng(mode === 'hair' ? 7 : 3);
    const S = SHAPES[mode];
    // build one bottle per frame (label textures are drawn on the CPU) so the page never freezes
    const fresh = [];
    for (let i = 0; i < list.length; i++) {
      if (i && !this.instant) await nextFrame();
      if (token !== this.buildToken) { fresh.forEach((it) => this.dispose(it)); return; }
      fresh.push(this.makeItem(list[i], i, mode, R, S, delay));
    }
    this.items = fresh;
    fresh.forEach((it) => this.row.add(it.holder, it.mirror, it.pool, it.shadow));
    this.layout();
    this.resize(this.w, this.h);
    performance.mark('showcase-built');
    await this.warmUp(fresh);
    performance.mark('showcase-warm');
    perf.hold(1500);
  }

  makeItem(P, i, mode, R, S, delay) {
    const kit = bottleKit(P, mode, { cheap: !perf.glass });
    const scale = mode === 'hair' ? 1.22 : 1.13;
    const b = kit.bottle();
    const holder = new THREE.Group();
    b.group.scale.setScalar(scale);
    holder.add(b.group);
    // the reflection is seen dimly through the dark floor: plain glass looks the same there and costs far less
    const mb = kit.bottle({ cheapGlass: true });
    mb.group.scale.setScalar(scale);
    const mirror = new THREE.Group();
    mirror.add(mb.group);
    mirror.matrixAutoUpdate = false;
    const hit = new THREE.Mesh(this.hitGeo, new THREE.MeshBasicMaterial({ visible: false }));
    hit.userData.index = i;
    holder.add(hit);
    const pool = new THREE.Mesh(this.planeGeo, new THREE.MeshBasicMaterial({ map: caustics(), color: P.oil, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    pool.scale.set(1.9, 1, 1.25); pool.position.set(0, 0.004, 0.45); pool.renderOrder = 21;
    const shadow = new THREE.Mesh(this.planeGeo, new THREE.MeshBasicMaterial({ map: caustics(), color: '#000000', transparent: true, opacity: 0.75, depthWrite: false }));
    shadow.scale.set(0.95, 1, 0.62); shadow.position.y = 0.006; shadow.renderOrder = 22;
    holder.visible = mirror.visible = false;
    return {
      P, kit, holder, mirror, hit, pool, shadow, mats: [pool.material, shadow.material, hit.material],
      appear: this.instant ? 1 : -delay - i * 0.09, lift: 0, tilt: (i % 2 ? 1 : -1) * (0.08 + R() * 0.07), lean: 0.04 + R() * 0.05, yaw: (R() - 0.5) * 0.5, x: 0, h: S.height,
    };
  }

  /** Upload textures and compile shaders before the bottles are first seen (no hitch when you scroll to them). */
  async warmUp(items) {
    const r = this.renderer;
    for (const it of items) { it.kit.textures.forEach((t) => r.initTexture(t)); if (!this.instant) await nextFrame(); }
    if (this.titleTex) r.initTexture(this.titleTex);
    // compile for the same target the scene is really drawn into (the bloom buffer, when there is one)
    const prev = r.getRenderTarget();
    r.setRenderTarget(this.composer ? this.composer.readBuffer : null);
    let done;
    try { done = r.compileAsync(this.scene, this.camera); } catch (e) { /* compile on first draw instead */ }
    r.setRenderTarget(prev);
    try { await done; } catch (e) { /* ignore */ }
    if (this.instant || items !== this.items) return;
    // one draw while the canvas is still off screen: creates the glass (transmission) and glow buffers and
    // compiles the post-processing shaders now, instead of on the first frame the visitor sees
    for (const it of items) it.holder.visible = it.mirror.visible = true;
    if (this.composer) this.composer.render(0); else r.render(this.scene, this.camera);
    for (const it of items) it.holder.visible = it.mirror.visible = false;
    r.setRenderTarget(null); r.clear(); // don't leave that test frame on the canvas
  }

  /** Drop the bottles in again (used when a transition reveals the showcase). */
  replay() { this.items.forEach((it, i) => { it.appear = -0.15 - i * 0.09; }); }

  layout() {
    const n = this.items.length;
    this.items.forEach((it, i) => { it.x = (i - (n - 1) / 2) * SPACING; });
  }

  placeTitle() {
    if (!this.titleAspect) return;
    const cam = this.camera;
    cam.updateMatrixWorld();
    const zT = -2.6;
    const v = new THREE.Vector3(0, this.portrait ? 0.62 : 0.5, 0.5).unproject(cam).sub(cam.position).normalize();
    const t = (zT - cam.position.z) / v.z;
    const p = cam.position.clone().addScaledVector(v, t);
    const depth = cam.position.z - zT;
    const visW = 2 * depth * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect;
    const w = visW * (this.portrait ? 0.98 : 0.92);
    this.title.scale.set(w, w * this.titleAspect, 1);
    this.title.position.set(0, p.y, zT);
  }

  resize(w, h) {
    this.w = w; this.h = h;
    this.pr = perf.pixelRatio();
    this.renderer.setPixelRatio(this.pr);
    this.renderer.setSize(w, h, false);
    if (this.composer) { this.composer.setPixelRatio(this.pr); this.composer.setSize(w, h); }
    const cam = this.camera;
    cam.aspect = w / h;
    this.portrait = w / h < 0.9;
    cam.fov = this.portrait ? 36 : 28;
    if (this.portrait) { cam.position.set(0, 1.3, 7.6); cam.lookAt(0, 0.82, 0); }
    else {
      const need = (this.items.length || 6) * SPACING * 0.5 + 0.9;
      const dist = Math.max(10.5, need / (Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect));
      cam.position.set(0, 1.5, dist); cam.lookAt(0, 0.5, 0);
    }
    cam.updateProjectionMatrix();
    this.placeTitle();
  }

  pointer(x, y) { this.ndc.set((x / this.w) * 2 - 1, -(y / this.h) * 2 + 1); }
  pointerLeave() { this.ndc.set(9, 9); }

  pick() {
    if (Math.abs(this.ndc.x) > 1) return -1;
    this.ray.setFromCamera(this.ndc, this.camera);
    const hits = this.ray.intersectObjects(this.items.map((it) => it.hit), false);
    return hits.length ? hits[0].object.userData.index : -1;
  }

  /** Screen positions (px) of each bottle's base, for HTML labels. */
  labelPositions() {
    const v = this._v;
    return this.items.map((it) => {
      v.set(it.x + this.row.position.x, -0.02, 0).project(this.camera);
      return { x: (v.x * 0.5 + 0.5) * this.w, y: (-v.y * 0.5 + 0.5) * this.h, a: clamp01(it.appear) };
    });
  }

  frame(dt, t, sp) {
    const n = this.items.length;
    let target;
    if (this.portrait) {
      target = lerp((n - 1) / 2 * SPACING, -(n - 1) / 2 * SPACING, smooth(0.06, 0.94, sp));
    } else {
      // idle: drift left, then snap back with a little overshoot
      const ph = (t % 5.5) / 5.5;
      const drift = ph < 0.84 ? -0.3 * easeInOut(ph / 0.84) : -0.3 * (1 - easeOutBack(clamp01((ph - 0.84) / 0.16)));
      target = lerp(0.35, -0.35, sp) + drift;
    }
    this.offset += (target - this.offset) * (1 - Math.exp(-dt * (this.portrait ? 6 : 9)));
    this.row.position.x = this.offset;
    this.hover = this.pick();
    let best = 0, bd = 1e9;
    this.items.forEach((it, i) => { const d = Math.abs(it.x + this.offset); if (d < bd) { bd = d; best = i; } });
    this.focus = best;
    const active = this.hover >= 0 ? this.hover : (this.portrait ? this.focus : -1);
    const k = 1 - Math.exp(-dt * 7);
    this.items.forEach((it, i) => {
      it.appear = Math.min(1.2, it.appear + dt * 1.25);
      const a = clamp01(it.appear);
      it.lift += ((i === active ? 1 : 0) - it.lift) * k;
      const sel = this.selectedId === it.P.id ? 1 : 0;
      const drop = 3.4 * Math.pow(1 - a, 3);
      const y = drop + it.lift * 0.22 + 0.02 + Math.sin(t * 1.1 + i * 1.3) * 0.022;
      const spin = sp * TAU * 0.85 * (i % 2 ? 1 : -1) + it.yaw + Math.sin(t * 0.4 + i) * 0.12;
      const facing = Math.round(spin / TAU) * TAU;
      it.holder.position.set(it.x, y, 0);
      it.holder.rotation.set(it.lean * (1 - it.lift), lerp(spin, facing, it.lift), it.tilt * (1 - it.lift));
      it.holder.scale.setScalar(1 + it.lift * 0.07);
      it.holder.updateMatrix();
      it.mirror.matrix.multiplyMatrices(FLIP, it.holder.matrix);
      it.mirror.visible = a > 0.02;
      it.holder.visible = a > 0.001;
      it.pool.position.x = it.x + Math.sin(t * 0.7 + i) * 0.04; it.shadow.position.x = it.x;
      it.pool.material.opacity = (0.32 + 0.45 * it.lift + 0.25 * sel) * a * clamp01(1 - y);
      it.pool.scale.set(1.9 + Math.sin(t * 1.3 + i) * 0.08, 1, 1.25 + Math.cos(t * 1.1 + i) * 0.06);
      it.shadow.material.opacity = 0.75 * a * clamp01(1 - y * 1.5);
    });
    for (let i = this.leaving.length - 1; i >= 0; i--) {
      const it = this.leaving[i];
      it.leaveT += dt * 2.4;
      it.holder.position.y = easeInOut(clamp01(it.leaveT)) * 3.6; it.holder.updateMatrix();
      it.mirror.matrix.multiplyMatrices(FLIP, it.holder.matrix);
      it.pool.material.opacity *= 0.85; it.shadow.material.opacity *= 0.85;
      if (it.leaveT >= 1) { this.dispose(it); this.leaving.splice(i, 1); }
    }
    this.spot.target.position.set(0, 0.6, 0);
    if (!perf.glass && !this.cheapened) { this.cheapened = true; cheapenGlass(this.row); }
    if (this.composer) {
      this.bloom.enabled = this.clampPass.enabled = perf.bloom; // the governor may switch the glow off
      this.composer.render(dt);
    } else this.renderer.render(this.scene, this.camera);
  }

  dispose(it) {
    this.row.remove(it.holder, it.mirror, it.pool, it.shadow);
    it.mats.forEach((m) => m.dispose());
    it.kit.dispose();
  }
}
