import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makeContext, buildStation } from './stations.js';
import { makeClampPass } from './post.js';
import { clamp01, smoother, easeInOut, rng } from './util3d.js';
import { perf, tuneRenderer } from './perf.js';
import { cheapenGlass } from './bottle.js';
import { makeWarmer, drawables, forgetWarm } from './warm.js';

/** Soft studio environment (gradient dome + softboxes) used for reflections and ambient light. */
function envScene(T) {
  const s = new THREE.Scene();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { top: { value: new THREE.Color(T.envTop) }, mid: { value: new THREE.Color(T.envMid) }, bot: { value: new THREE.Color(T.envBot) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = h > 0.0 ? mix(mid, top, pow(h, 0.7)) : mix(mid, bot, pow(-h, 0.6)); gl_FragColor = vec4(c, 1.0); }',
  }));
  s.add(dome);
  const box = (w, h, x, y, z, k, col = '#ffffff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  box(7, 3.5, 1, 8.5, 3, T.envBox);
  box(2.5, 6, -8.5, 2.5, 3.5, T.envBox * 0.75);
  box(2.5, 6, 8, 1.5, -4.5, T.envBox * 0.55, T.envTint);
  return s;
}

export const THEMES = {
  edible: {
    bg: '#74372B', floor: '#5E2A1F', pedestal: '#F3DDBB', trim: '#E2A640', machine: '#2F6B5A',
    hemiSky: '#fff3df', hemiGround: '#6a2a1c', hemi: 0.75, key: 2.7, keyColor: '#fff0da', rim: 1.4, rimColor: '#ffd59a',
    dust: '#f0b850', dustBlend: THREE.AdditiveBlending, dustOpacity: 0.55, exposure: 1.0,
    envTop: '#fffaf0', envMid: '#efdcbc', envBot: '#a98a5e', envBox: 2.6, envTint: '#ffe2b0',
  },
  hair: {
    bg: '#0D2219', floor: '#0F281D', pedestal: '#1B3F2F', trim: '#D7AE55', machine: '#6B4A2A',
    hemiSky: '#cfe3c8', hemiGround: '#0b1a12', hemi: 0.45, key: 2.5, keyColor: '#ffe6b8', rim: 2.4, rimColor: '#e9c272',
    dust: '#e3bd62', dustBlend: THREE.AdditiveBlending, dustOpacity: 0.75, exposure: 1.08,
    envTop: '#e9efe0', envMid: '#5d7a5c', envBot: '#1c3325', envBox: 2.4, envTint: '#ffd58a',
  },
};
const SPACING = 14;
// Portrait frame: [distance ×, height ×] per stand type. The stand cameras were set up for a wide view; in the
// tall frame most stands need the camera closer and lower so the subject fills it instead of the plinth.
const PORTRAIT_CAM = { grow: [1, 1.25], harvest: [0.93, 1.1], bottle: [1.02, 1.05], final: [0.8, 0.95], press: [0.88, 1], default: [0.84, 0.98] };

export class ProcessScene {
  constructor(canvas, { preserve = false } = {}) {
    this.mobile = matchMedia('(max-width: 760px)').matches;
    const post = !this.mobile && perf.cfg.bloom;
    // with post-processing the bloom buffer does the anti-aliasing, so the canvas itself doesn't need it
    const r = this.renderer = tuneRenderer(new THREE.WebGLRenderer({ canvas, antialias: !post, powerPreference: 'high-performance', preserveDrawingBuffer: preserve }));
    this.prCap = Math.min(perf.cfg.dpr, this.mobile ? 1.5 : 1.75);
    r.setPixelRatio(perf.pixelRatio(this.prCap));
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = perf.cfg.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    r.localClippingEnabled = true;

    const scene = this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 500);
    this.pmrem = new THREE.PMREMGenerator(r);
    this.envCache = {};

    this.hemi = new THREE.HemisphereLight('#fff', '#888', 0.6);
    this.key = new THREE.DirectionalLight('#fff', 2.5);
    this.key.castShadow = true;
    const sc = this.key.shadow.camera;
    sc.left = -7.5; sc.right = 7.5; sc.top = 7.5; sc.bottom = -7.5; sc.near = 1; sc.far = 45;
    const ms = this.mobile ? Math.min(1024, perf.cfg.shadow) : perf.cfg.shadow;
    this.key.shadow.mapSize.set(ms, ms);
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.03;
    this.rim = new THREE.DirectionalLight('#fff', 1);
    scene.add(this.hemi, this.key, this.key.target, this.rim, this.rim.target);

    scene.fog = new THREE.Fog('#000', 24, 75);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: true }));
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 0.3 }));
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.receiveShadow = true;
    scene.add(this.sky, this.floor);
    this.dust = this.makeDust();
    scene.add(this.dust);

    // desktop: bloom so the sun, flames and specular sparkles glow like real light
    if (post) {
      const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: perf.cfg.msaa });
      this.composer = new EffectComposer(r, rt);
      this.composer.addPass(new RenderPass(scene, this.camera));
      this.composer.addPass(this.clampPass = makeClampPass(14));
      this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.4, 0.55, 1.6);
      this.composer.addPass(this.bloom);
      this.composer.addPass(new OutputPass());
    }

    this.stations = [];
    this.ctx = null;
    this.N = 0;
    this.p = -1; this.pTarget = -1;
    this.mouse = { x: 0, y: 0, sx: 0, sy: 0 };
    this.rScale = 1;
    this._a = new THREE.Vector3(); this._b = new THREE.Vector3();
    this._ta = new THREE.Vector3(); this._tb = new THREE.Vector3();
    this._pos = new THREE.Vector3(); this._tgt = new THREE.Vector3();
  }

  makeDust() {
    const n = Math.round((this.mobile ? 500 : 1100) * perf.cfg.dust);
    const R = rng(99);
    const pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = -30 + R() * 220; pos[i * 3 + 1] = 0.3 + R() * 8; pos[i * 3 + 2] = -14 + R() * 28; seed[i] = R();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color() }, uSize: { value: 70 * this.renderer.getPixelRatio() }, uOpacity: { value: 0.6 } },
      vertexShader: /* glsl */`
        attribute float aSeed; uniform float uTime; uniform float uSize; varying float vA;
        void main(){
          vec3 p = position; float t = uTime * 0.15 + aSeed * 40.0;
          p.x += sin(t * 0.7) * 0.8; p.y += sin(t * 1.1) * 0.4 + sin(t * 0.3) * 0.6; p.z += cos(t * 0.9) * 0.8;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float d = -mv.z;
          gl_PointSize = min(uSize * (0.35 + aSeed * 0.8) / d, uSize * 0.22);
          vA = smoothstep(55.0, 10.0, d) * smoothstep(3.0, 7.0, d) * (0.55 + 0.45 * sin(t * 3.0 + aSeed * 10.0));
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uColor; uniform float uOpacity; varying float vA;
        void main(){
          float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
          gl_FragColor = vec4(uColor, a * vA * uOpacity);
          #include <colorspace_fragment>
        }`,
    });
    const pts = new THREE.Points(g, m);
    pts.frustumCulled = false;
    return pts;
  }

  applyTheme(mode) {
    const T = this.theme = THEMES[mode];
    if (!this.envCache[mode]) {
      const es = envScene(T);
      this.envCache[mode] = this.pmrem.fromScene(es, 0.03).texture;
      es.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    }
    this.scene.environment = this.envCache[mode];
    this.scene.fog.color.set(T.bg);
    this.sky.material.color.set(T.bg);
    this.floor.material.color.set(T.floor);
    this.hemi.color.set(T.hemiSky); this.hemi.groundColor.set(T.hemiGround); this.hemi.intensity = T.hemi;
    this.key.color.set(T.keyColor); this.key.intensity = T.key;
    this.rim.color.set(T.rimColor); this.rim.intensity = T.rim;
    this.renderer.toneMappingExposure = T.exposure;
    if (this.bloom) { this.bloom.threshold = mode === 'hair' ? 1.05 : 1.7; this.bloom.strength = mode === 'hair' ? 0.5 : 0.35; }
    const dm = this.dust.material;
    dm.uniforms.uColor.value.set(T.dust);
    dm.uniforms.uOpacity.value = T.dustOpacity;
    dm.blending = T.dustBlend; dm.needsUpdate = true;
  }

  clear() {
    this.warmer = null;
    forgetWarm(this.renderer);
    for (const st of this.stations) {
      this.scene.remove(st.group);
      if (st.lightHolder) this.scene.remove(st.lightHolder);
      st.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    }
    if (this.ctx) for (const d of this.ctx.disposables) d.dispose?.();
    this.stations = [];
    this.ctx = null;
  }

  async setProduct(P, mode) {
    const token = this.token = (this.token || 0) + 1;
    try { await document.fonts.ready; } catch (e) { /* label falls back to Georgia */ }
    if (token !== this.token) return false; // a newer product was chosen meanwhile
    this.clear();
    this.applyTheme(mode);
    const ctx = this.ctx = makeContext(P, this.theme, mode, this.camera);
    ctx.cheap = this.mobile || !perf.glass;
    // consecutive 'grow' steps share one stand; every other step gets its own
    this.stations = [];
    this.stepMap = [];
    P.steps.forEach((step, i) => {
      const prev = this.stations[this.stations.length - 1];
      if (step.type === 'grow' && prev && prev.type === 'grow') {
        prev.steps.push(i);
        this.stepMap.push({ st: prev, k: prev.steps.length - 1 });
        return;
      }
      const st = buildStation(step, ctx);
      const n = this.stations.length;
      st.type = step.type; st.steps = [i];
      st.pos = new THREE.Vector3(n * SPACING, 0, Math.sin(n * 1.7) * 2.2);
      st.group.position.copy(st.pos);
      this.scene.add(st.group);
      // Lights inside a station would vanish with it when it scrolls out of view. three.js builds the number
      // of lights into every shader, so that made every material recompile at those steps (a visible stall).
      // Keep them in an always-visible holder with the same transform: the light count never changes.
      const lights = st.group.children.filter((o) => o.isLight);
      if (lights.length) {
        const holder = st.lightHolder = new THREE.Group();
        holder.position.copy(st.group.position); holder.quaternion.copy(st.group.quaternion); holder.scale.copy(st.group.scale);
        lights.forEach((l) => holder.add(l));
        this.scene.add(holder);
      }
      this.stations.push(st);
      this.stepMap.push({ st, k: 0 });
    });
    this.N = P.steps.length;
    this.growInfo = P.grow ? { unit: P.grow.unit, max: P.grow.max, T: -1 } : null;
    this.buildPath();
    this.p = this.pTarget = -1;
    for (const st of this.stations) st.update(st.multi ? -0.5 : 0, 0, 0.016);
    this.updateCamera();
    performance.mark('process-built');
    // Only the first two stands are on screen when the journey opens: compile those (in parallel where the browser
    // can) and draw them once while the title card still covers the screen. The other stands are warmed later, one
    // at a time, whenever the visitor pauses to read (warmNext, driven from main.js).
    try { await Promise.all(this.stations.slice(0, 2).map((st) => this.compileGroup(st.group))); } catch (e) { /* ignore */ }
    if (token !== this.token) return false;
    for (const st of this.stations.slice(0, 2)) this.warmStation(st);
    performance.mark('process-compiled');
    perf.hold(2000);
    return token === this.token;
  }

  /** Compile one group's shaders in the background (parallel where supported), for the buffer the scene is drawn into. */
  compileGroup(group) {
    const r = this.renderer, prev = r.getRenderTarget();
    r.setRenderTarget(this.composer ? this.composer.readBuffer : null);
    let p;
    try { p = r.compileAsync(group, this.camera, this.scene); } finally { r.setRenderTarget(prev); }
    return p;
  }

  /**
   * Draw one stand once, into a single pixel, in each of its phases (so parts that only appear later — the oil
   * stream, flowers, the filling bottle — are included). Compiling shaders alone isn't enough on Windows: the
   * graphics driver finishes its half of the work (shadow shaders, per-mesh GPU state, texture uploads) on the first
   * real draw, which made each new step stall for 0.3–1 s on integrated graphics. After this the first real
   * frame of the stand is as quick as any other.
   */
  /** A warmer for one stand (see warm.js), with the stand posed so every part exists and has something to draw. */
  stationWarmer(st) {
    st.warm = true;
    // multi-step stands (the growing plant) build their parts as they go: run them to the end first
    if (st.multi) for (const T of [0.6, 1.6, 2.6, 3.6, 4.5]) st.update(T, 0, 0.016);
    else st.update(0.6, 0, 0.016);
    return makeWarmer(this.renderer, this.scene, this.camera, drawables(st.group), { target: this.composer ? this.composer.readBuffer : null });
  }

  /** Warm a whole stand right now (used behind the title card, for the first stands on screen). */
  warmStation(st) {
    if (!st || st.warm) return;
    this.stationWarmer(st).step(Infinity);
  }

  /**
   * Warm a little of the stand the visitor is heading to — about budgetMs of work — then stop. Call it in quiet
   * moments, repeatedly, while it returns true.
   */
  warmNext(budgetMs = 45) {
    if (!this.warmer || this.warmer.done) {
      this.warmer = null;
      const left = this.stations.filter((s) => !s.warm);
      if (!left.length) return false;
      const at = Math.max(0, this.p);
      const score = (s) => (s.steps[0] >= at ? s.steps[0] - at : 100 + at - s.steps[0]); // ahead first, nearest first
      left.sort((a, b) => score(a) - score(b));
      this.warmer = this.stationWarmer(left[0]);
    }
    this.warmer.step(budgetMs);
    return !this.warmer.done || this.stations.some((s) => !s.warm);
  }

  /**
   * Called once at start-up (behind the loader): build the studio lighting for the current theme and draw one
   * frame, so the glow effect's shaders are compiled before the first journey instead of during it.
   */
  warm(mode) {
    if (!this.theme) this.applyTheme(mode);
    if (this.composer) this.composer.render(0); else this.renderer.render(this.scene, this.camera);
  }

  /** Golden dashed trail on the floor linking the stations. */
  buildPath() {
    if (this.path) { this.scene.remove(this.path); this.path.geometry.dispose(); this.path.material.dispose(); }
    const pts = [new THREE.Vector3(-9, 0, -1.5)];
    for (const st of this.stations) pts.push(st.pos.clone());
    const last = this.stations[this.stations.length - 1].pos;
    pts.push(new THREE.Vector3(last.x + 9, 0, last.z + 1.5));
    const curve = new THREE.CatmullRomCurve3(pts);
    const len = curve.getLength();
    const n = Math.floor(len / 0.55);
    const geo = new THREE.PlaneGeometry(0.3, 0.075).rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: this.theme.trim, transparent: true, opacity: 0.75, fog: true });
    const m = new THREE.InstancedMesh(geo, mat, n);
    const o = new THREE.Object3D();
    const p = new THREE.Vector3(), tng = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      curve.getPointAt(u, p); curve.getTangentAt(u, tng);
      o.position.set(p.x, 0.012, p.z);
      o.rotation.set(0, -Math.atan2(tng.z, tng.x), 0);
      o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    }
    m.receiveShadow = false;
    this.path = m;
    this.scene.add(m);
  }

  setMouse(x, y) { this.mouse.x = x; this.mouse.y = y; }

  resize(w, h) {
    this.w = w; this.h = h;
    this.renderer.setPixelRatio(perf.pixelRatio(this.prCap));
    this.renderer.setSize(w, h, false);
    if (this.composer) { this.composer.setPixelRatio(this.renderer.getPixelRatio()); this.composer.setSize(w, h); }
    const cam = this.camera;
    cam.aspect = w / h;
    // the journey now renders inside a centred portrait frame: keep the subject centred, no offset
    const portrait = w / h < 0.95;
    cam.fov = portrait ? 40 : 35;
    const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect;
    this.rScale = Math.max(1, (portrait ? 2.6 : 4.6) / (tanH * 9.5));
    this.portrait = portrait;
    cam.clearViewOffset();
    cam.updateProjectionMatrix();
    this.dust.material.uniforms.uSize.value = 70 * this.renderer.getPixelRatio();
  }

  view(i, a, pos, tgt) {
    const { st, k } = this.stepMap[i];
    const c = (typeof st.cam === 'function' ? st.cam(k) : st.cam) || {};
    const [pr, ph] = this.portrait ? (PORTRAIT_CAM[st.type] || PORTRAIT_CAM.default) : [1, 1];
    const R = (c.r ?? 10.5) * 1.1 * this.rScale * pr, H = (c.h ?? 3.2) * ph, ty = c.ty ?? 1.8;
    tgt.set(st.pos.x, ty, st.pos.z);
    pos.set(st.pos.x + Math.sin(a) * R, ty + H, st.pos.z + Math.cos(a) * R);
  }

  updateCamera() {
    if (!this.N) return;
    const p = this.p, A = this._a, B = this._b, TA = this._ta, TB = this._tb, pos = this._pos, tgt = this._tgt;
    if (p < 0) {
      // intro: close on the first stand (the spinning ingredient), easing in from a little further back
      this.view(0, 0.3 * p, pos, tgt);
      pos.sub(tgt).multiplyScalar(1 - p * 0.18).add(tgt);
    } else {
      const i = Math.min(Math.floor(p), this.N - 2);
      const w = smoother(0.22, 0.78, p - i);
      this.view(i, 0.22 * (p - i), A, TA);
      this.view(i + 1, 0.22 * (p - i - 1), B, TB);
      pos.lerpVectors(A, B, w); tgt.lerpVectors(TA, TB, w);
      // fly up and back when travelling between stands; just glide within one stand
      const same = this.stepMap[i].st === this.stepMap[i + 1].st;
      const arc = Math.sin(w * Math.PI) * (same ? 0.15 : 1);
      pos.y += arc * 2.4; pos.z += arc * 5.5;
    }
    pos.x += this.mouse.sx * 0.45; pos.y += this.mouse.sy * 0.3;
    this.camera.position.copy(pos);
    this.camera.lookAt(tgt);
    this.key.target.position.copy(tgt);
    this.key.position.copy(tgt).add(this._a.set(6, 11, 7));
    this.rim.target.position.copy(tgt);
    this.rim.position.copy(tgt).add(this._a.set(-7, 5, -9));
    this.sky.position.copy(pos);
  }

  frame(dt, t) {
    if (!this.N) return;
    this.p += (this.pTarget - this.p) * (1 - Math.exp(-dt * 4.5));
    if (Math.abs(this.pTarget - this.p) < 1e-4) this.p = this.pTarget;
    const k = 1 - Math.exp(-dt * 3);
    this.mouse.sx += (this.mouse.x - this.mouse.sx) * k;
    this.mouse.sy += (this.mouse.y - this.mouse.sy) * k;
    this.updateCamera();
    this.dust.material.uniforms.uTime.value = t;
    for (let n = 0; n < this.stations.length; n++) {
      const st = this.stations[n];
      const i0 = st.steps[0], i1 = st.steps[st.steps.length - 1];
      const vis = this.p < 0 ? n < 2 : this.p > i0 - 1.9 && this.p < i1 + 1.9;
      st.group.visible = vis;
      if (!vis) { if (st.lightHolder) for (const l of st.lightHolder.children) l.intensity = 0; continue; }
      if (st.multi) {
        const T = this.p - i0 + 0.5;
        st.update(T, t, dt);
        if (this.growInfo) this.growInfo.T = T;
      } else {
        st.update(clamp01((this.p - i0 + 0.35) / 0.7), t, dt);
      }
    }
    if (!perf.glass && this.ctx && !this.ctx.cheap) { this.ctx.cheap = true; cheapenGlass(this.scene); }
    if (this.composer) {
      this.bloom.enabled = this.clampPass.enabled = perf.bloom; // the governor may switch the glow off
      this.composer.render(dt);
    } else this.renderer.render(this.scene, this.camera);
  }
}
