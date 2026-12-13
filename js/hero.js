import * as THREE from 'three';
import { perf, tuneRenderer } from './perf.js';

// Ashima 3D simplex noise
const NOISE = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const VERT = /* glsl */`
uniform float uTime; uniform float uAmp; uniform float uSeed; uniform vec3 uPull;
varying vec3 vN; varying vec3 vV; varying float vD;
${NOISE}
float field(vec3 p){
  float t = uTime * 0.3 + uSeed;
  float n = snoise(p * 0.85 + vec3(0.0, t, t * 0.6)) * 0.7 + snoise(p * 1.7 - vec3(t * 0.7)) * 0.12;
  float pull = max(dot(normalize(p), uPull), 0.0);
  return n * uAmp + pull * pull * length(uPull) * 0.28;
}
vec3 displaced(vec3 p){ return p + normalize(p) * field(p); }
void main(){
  vec3 p = position;
  vec3 n = normalize(p);
  vec3 tA = normalize(cross(n, abs(n.y) > 0.99 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
  vec3 tB = normalize(cross(n, tA));
  float e = 0.012;
  vec3 q0 = displaced(p);
  vec3 q1 = displaced(normalize(p + tA * e) * length(p));
  vec3 q2 = displaced(normalize(p + tB * e) * length(p));
  vec3 nn = normalize(cross(q1 - q0, q2 - q0));
  if (dot(nn, n) < 0.0) nn = -nn;
  vN = normalize(normalMatrix * nn);
  vec4 mv = modelViewMatrix * vec4(q0, 1.0);
  vV = normalize(-mv.xyz);
  vD = field(p);
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */`
uniform vec3 uA; uniform vec3 uB; uniform vec3 uC; uniform float uGlow;
varying vec3 vN; varying vec3 vV; varying float vD;
void main(){
  vec3 N = normalize(vN); vec3 V = normalize(vV);
  float ndv = max(dot(N, V), 0.0);
  float fres = pow(1.0 - ndv, 2.4);
  vec3 R = reflect(-V, N);
  vec3 L = normalize(vec3(-0.45, 0.75, 0.6));
  float diff = dot(N, L) * 0.5 + 0.5;
  vec3 body = mix(uB, uA, pow(diff, 1.3));
  body = mix(body, uA * 1.15, smoothstep(0.0, 0.35, vD) * 0.5);
  float sky = smoothstep(-0.3, 1.0, R.y);
  vec3 env = mix(uB * 0.7, uC, sky);
  vec3 col = mix(body, env, fres * 0.75);
  float box1 = smoothstep(0.9, 0.985, dot(R, normalize(vec3(-0.55, 0.62, 0.55))));
  float box2 = smoothstep(0.93, 0.995, dot(R, normalize(vec3(0.75, 0.25, 0.6))));
  float spec = pow(max(dot(R, L), 0.0), 90.0);
  col += vec3(1.0, 0.97, 0.9) * (box1 * 0.7 + box2 * 0.35 + spec * 0.55);
  col += uC * smoothstep(0.55, 1.0, fres) * 0.35 * uGlow;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

const PALETTES = {
  edible: { A: '#FFC63F', B: '#B05A08', C: '#FFF3D2' },
  hair: { A: '#C3C95A', B: '#2E4E1E', C: '#F6EFC4' },
};

export class Hero {
  constructor(canvas, { preserve = false } = {}) {
    this.renderer = tuneRenderer(new THREE.WebGLRenderer({ canvas, antialias: perf.tier !== 'low', alpha: true, preserveDrawingBuffer: preserve, powerPreference: 'high-performance' }));
    this.renderer.setPixelRatio(perf.pixelRatio(perf.cfg.heroDpr));
    this.renderer.setClearColor(0x000000, 0);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    this.camera.position.z = 8;
    const mobile = matchMedia('(max-width: 760px)').matches;
    const seg = (mobile ? 0.6 : 1) * perf.cfg.heroSeg;
    const geo = new THREE.SphereGeometry(1, Math.max(64, Math.round(160 * seg)), Math.max(48, Math.round(120 * seg)));
    const satGeo = new THREE.SphereGeometry(1, Math.round(48 * Math.max(0.6, seg)), Math.round(36 * Math.max(0.6, seg)));
    this.blobs = ['edible', 'hair'].map((side, idx) => {
      const pal = PALETTES[side];
      const mk = (amp, seed) => new THREE.ShaderMaterial({
        vertexShader: VERT, fragmentShader: FRAG,
        uniforms: {
          uTime: { value: 0 }, uAmp: { value: amp }, uSeed: { value: seed }, uPull: { value: new THREE.Vector3() },
          uA: { value: new THREE.Color(pal.A) }, uB: { value: new THREE.Color(pal.B) }, uC: { value: new THREE.Color(pal.C) }, uGlow: { value: 1 },
        },
      });
      const group = new THREE.Group();
      const mesh = new THREE.Mesh(geo, mk(0.2, idx * 7.3));
      group.add(mesh);
      const sats = [0, 1, 2].map((k) => {
        const s = new THREE.Mesh(satGeo, mk(0.12, idx * 3.1 + k * 5.7));
        s.userData = { r: 1.55 + k * 0.28, sp: 0.35 + k * 0.12, ph: k * 2.1 + idx, size: 0.1 + (2 - k) * 0.04, tilt: 0.4 + k * 0.25 };
        group.add(s);
        return s;
      });
      this.scene.add(group);
      return { side, group, mesh, sats, scale: 1, pos: new THREE.Vector2(), pull: new THREE.Vector3(), pulse: 0 };
    });
    this.size = { w: 1, h: 1 };
    // the drop shader is heavy to compile (noise in the vertex shader): compile it in the background
    // instead of freezing the page on the first draw
    this.compiled = false;
    this.introAt = Infinity; // waiting above the screen until intro() / skipIntro()
    this.ready = this.renderer.compileAsync(this.scene, this.camera).catch(() => {}).then(() => { this.compiled = true; });
  }

  resize(w, h) {
    this.size = { w, h };
    this.renderer.setPixelRatio(perf.pixelRatio(perf.cfg.heroDpr));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  splash(side) { const b = this.blobs.find((x) => x.side === side); if (b) b.pulse = 1; }

  /** Entrance once the loader lifts: each drop falls in from above, lands with a squash and a wobble. */
  intro(delay = 0.1) { this.introAt = performance.now() / 1000 + delay; this.blobs.forEach((b) => { b.landed = false; }); }
  /** No entrance (screenshots, reduced motion, page opened scrolled down): just be there. */
  skipIntro() { this.introAt = -1e6; this.blobs.forEach((b) => { b.landed = true; }); }

  frame(dt, t, split, hover, vertical, mouse) {
    if (!this.compiled) return;
    const vh = 2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.position.z;
    const vw = vh * this.camera.aspect;
    const f = split / 100;
    const k = 1 - Math.exp(-dt * 5);
    for (const b of this.blobs) {
      const first = b.side === 'edible';
      // entrance: fall (gravity) for 0.55 s, then squash on landing and settle
      let fall = 0, squash = 0;
      {
        const it = t - this.introAt - (first ? 0 : 0.14);
        if (!(it >= 0)) fall = 1;
        else if (it < 0.55) fall = 1 - (it / 0.55) * (it / 0.55);
        else {
          if (!b.landed) { b.landed = true; b.pulse = 1; }
          const s = it - 0.55; squash = Math.exp(-s * 5) * Math.sin(s * 16) * 0.22;
        }
      }
      let cx, cy, room;
      if (!vertical) {
        const x0 = first ? 0 : f, x1 = first ? f : 1;
        cx = (-0.5 + (x0 + x1) / 2) * vw + (first ? 1 : -1) * vw * 0.04; cy = vh * 0.13;
        room = Math.min((x1 - x0) * vw, vh) * 0.5;
      } else {
        const y0 = first ? 0 : f, y1 = first ? f : 1;
        cx = vw * 0.2; cy = (0.5 - (y0 + y1) / 2) * vh + vh * 0.04;
        room = Math.min(vw, (y1 - y0) * vh) * 0.5;
      }
      const hov = hover === b.side ? 1.12 : hover ? 0.86 : 1;
      const target = Math.max(0.35, room * 0.5) * hov;
      b.scale += (target - b.scale) * k;
      b.pulse = Math.max(0, b.pulse - dt * 1.6);
      const ps = 1 + Math.sin((1 - b.pulse) * Math.PI) * 0.12 * (b.pulse > 0 ? 1 : 0);
      b.pos.x += (cx + mouse.x * 0.12 - b.pos.x) * k;
      b.pos.y += (cy + mouse.y * 0.08 - b.pos.y) * k;
      b.group.position.set(b.pos.x, b.pos.y + fall * vh * 1.1, 0);
      b.mesh.scale.set(b.scale * ps * (1 + squash * 0.6), b.scale * ps * (1 - squash), b.scale * ps * (1 + squash * 0.6));
      // the drop leans toward the cursor
      const dx = mouse.x * vw * 0.5 - b.pos.x, dy = mouse.y * vh * 0.5 - b.pos.y;
      const near = Math.max(0, 1 - Math.hypot(dx, dy) / (b.scale * 3.2));
      b.pull.set(dx, dy, 0.6).normalize().multiplyScalar(near * (hover === b.side ? 1.2 : 0.6));
      const u = b.mesh.material.uniforms;
      u.uPull.value.lerp(b.pull, k);
      u.uTime.value = t;
      u.uAmp.value = 0.15 + (hover === b.side ? 0.05 : 0) + b.pulse * 0.22;
      b.mesh.rotation.y = t * 0.15; b.mesh.rotation.x = Math.sin(t * 0.3) * 0.2;
      for (const s of b.sats) {
        const d = s.userData;
        const a = t * d.sp + d.ph;
        s.position.set(Math.cos(a) * d.r * b.scale, Math.sin(a) * d.r * b.scale * Math.sin(d.tilt) * 0.6, Math.sin(a) * d.r * b.scale * Math.cos(d.tilt));
        s.scale.setScalar(d.size * b.scale * (1 + Math.sin(t * 1.7 + d.ph) * 0.12));
        s.material.uniforms.uTime.value = t;
      }
    }
    this.renderer.render(this.scene, this.camera);
  }
}
