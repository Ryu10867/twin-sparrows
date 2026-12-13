import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const smoother = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const easeIn = (t) => t * t * t;
export const easeOutBack = (t) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hash = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = new THREE.Vector3(0, 1, 0);

/** Smooth a 2D profile (bottom → top) with a Catmull-Rom spline. */
export function profile(pts, n = 64) {
  const curve = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  return curve.getSpacedPoints(n).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y));
}
/** Lathe from a profile listed bottom → top (outer wall up, inner wall down). */
export function lathe(pts, { n = 64, segs = 48, phiStart = 0, phiLength = TAU, raw = false } = {}) {
  const p = raw ? pts.map(([x, y]) => new THREE.Vector2(x, y)) : profile(pts, n);
  return new THREE.LatheGeometry(p, segs, phiStart, phiLength);
}
export const semicircle = (r = 1, n = 28) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (i / n) * Math.PI; return [Math.sin(a) * r, -Math.cos(a) * r];
});

export function M4(pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) {
  const m = new THREE.Matrix4();
  const q = rot.isQuaternion ? rot : new THREE.Quaternion().setFromEuler(rot.isEuler ? rot : new THREE.Euler(...rot));
  const p = pos instanceof THREE.Vector3 ? pos : new THREE.Vector3(...pos);
  const s = typeof scl === 'number' ? new THREE.Vector3(scl, scl, scl) : new THREE.Vector3(...scl);
  return m.compose(p, q, s);
}
export const quatFromDir = (dir) => new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());

/** Merge geometries (each optionally transformed) into one non-indexed geometry. */
export function mergeGeos(parts) {
  const geos = parts.map((p) => {
    const [g, m] = Array.isArray(p) ? p : [p, null];
    let x = g.index ? g.toNonIndexed() : g.clone();
    if (m) x.applyMatrix4(m);
    if (!x.attributes.normal) x.computeVertexNormals();
    return x;
  });
  const total = geos.reduce((s, g) => s + g.attributes.position.count, 0);
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2);
  let o = 0;
  for (const g of geos) {
    const c = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    o += c; g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return out;
}

/** A leaf/petal shaped plane pointing +Y with its face toward +Z. */
export function leafGeo(len = 0.4, wid = 0.14, bend = 0.1, fold = 0.35, round = 0) {
  const g = new THREE.PlaneGeometry(1, 1, 4, 10);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getY(i) + 0.5;
    const vv = round ? Math.pow(v, 1 - round * 0.55) : v;
    const w = Math.pow(Math.sin(Math.PI * Math.min(1, vv)), 0.75 - round * 0.35) * wid * (1 - v * 0.2);
    const x = u * 2 * w;
    p.setXYZ(i, x, v * len, -bend * v * v * len + Math.abs(x) * fold);
  }
  g.computeVertexNormals();
  return g;
}

/** Flower = petals arranged radially, facing up. */
export function flowerGeo(petals = 5, len = 0.26, wid = 0.2, cup = 0.5) {
  const parts = [];
  for (let i = 0; i < petals; i++) {
    const g = leafGeo(len, wid, -0.05, 0.12, 1);
    parts.push([g, M4([0, 0, 0], new THREE.Euler(cup - Math.PI / 2, (i / petals) * TAU, 0, 'YXZ'))]);
  }
  parts.push([new THREE.SphereGeometry(len * 0.16, 8, 6), M4([0, len * 0.05, 0])]);
  return mergeGeos(parts);
}

export function sprigGeo(len = 0.5) {
  const parts = [[new THREE.CylinderGeometry(0.01, 0.014, len, 5), M4([0, len / 2, 0])]];
  const n = 18;
  for (let i = 0; i < n; i++) {
    const y = 0.06 + (i / n) * (len - 0.08);
    const side = i % 2 ? 1 : -1;
    const a = (i * 2.4) % TAU;
    parts.push([new THREE.SphereGeometry(1, 6, 4).scale(0.012, 0.075, 0.006),
      M4([Math.cos(a) * 0.02, y, Math.sin(a) * 0.02], new THREE.Euler(side * 0.9, a, 0, 'YXZ'))]);
  }
  return mergeGeos(parts);
}

export function lobed(r = 0.15, lobes = 6, amt = 0.05) {
  const g = new THREE.SphereGeometry(1, 24, 16);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + amt * Math.cos(lobes * Math.atan2(z, x)) * (1 - y * y);
    p.setXYZ(i, x * k * r, y * r * 0.94, z * k * r);
  }
  g.computeVertexNormals();
  return g;
}

export function ridged(geo, ridges = 4, amt = 0.08) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const k = 1 + amt * Math.cos(ridges * Math.atan2(z, x));
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  geo.computeVertexNormals();
  return geo;
}

// ── canvas textures (cached) ─────────────────────────────────
const cache = new Map();
function canvasTex(key, w, h, draw, { repeat = [1, 1], color = true } = {}) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.userData.cached = true;
  cache.set(key, t);
  return t;
}
const speckle = (g, w, h, n, cols, rMin, rMax, R) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = cols[(R() * cols.length) | 0];
    g.globalAlpha = 0.25 + R() * 0.6;
    g.beginPath(); g.arc(R() * w, R() * h, rMin + R() * (rMax - rMin), 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
};

export const tex = {
  wood: () => canvasTex('wood', 512, 512, (g, w, h) => {
    const R = rng(7);
    g.fillStyle = '#a5754a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) {
      const y0 = R() * h, amp = 2 + R() * 7, fq = (Math.round(1 + R() * 3) * TAU) / w, ph = R() * 10;
      const dark = R() > 0.3;
      g.strokeStyle = dark ? `rgba(${70 + R() * 30 | 0},${38 + R() * 18 | 0},${16 + R() * 10 | 0},${0.12 + R() * 0.32})` : `rgba(214,170,120,${0.08 + R() * 0.15})`;
      g.lineWidth = 0.6 + R() * 3;
      g.beginPath();
      for (let x = 0; x <= w; x += 6) { const y = y0 + Math.sin(x * fq + ph) * amp; x === 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
      g.stroke();
    }
  }),
  soil: () => canvasTex('soil', 512, 512, (g, w, h) => {
    const R = rng(3);
    g.fillStyle = '#6a4529'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 9000, ['#4a2d18', '#7d5534', '#8f6640', '#3a2312', '#5d3b22'], 0.6, 2.6, R);
  }, { repeat: [3, 3] }),
  stone: () => canvasTex('stone', 512, 512, (g, w, h) => {
    const R = rng(5);
    g.fillStyle = '#8f8b84'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 12000, ['#5f5b56', '#b5b0a8', '#2f2d2b', '#a39d94', '#d8d2c8'], 0.5, 1.8, R);
  }, { repeat: [2, 2] }),
  weave: () => canvasTex('weave', 256, 256, (g, w, h) => {
    const s = 32;
    g.fillStyle = '#a8814a'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += s / 2) for (let x = 0; x < w; x += s) {
      const hor = ((x / s) + (y / (s / 2))) % 2 === 0;
      const gr = hor ? g.createLinearGradient(0, y, 0, y + s / 2) : g.createLinearGradient(x, 0, x + s, 0);
      gr.addColorStop(0, '#b48a52'); gr.addColorStop(0.5, '#e2c189'); gr.addColorStop(1, '#a57b45');
      g.fillStyle = gr; g.fillRect(x + 1, y + 1, s - 2, s / 2 - 2);
    }
  }, { repeat: [5, 5] }),
  belt: () => canvasTex('belt', 128, 128, (g, w, h) => {
    g.fillStyle = '#2b2a29'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) { g.fillStyle = '#3c3a38'; g.fillRect(x, 0, 6, h); }
  }, { repeat: [10, 1] }),
  mesh: () => canvasTex('mesh', 256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#ffffff'; g.lineWidth = 5;
    for (let i = 0; i <= w; i += 32) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke();
    }
  }, { repeat: [9, 6] }),
  cloth: () => canvasTex('cloth', 256, 256, (g, w, h) => {
    const R = rng(9);
    g.fillStyle = '#f4efe3'; g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.18;
    for (let i = 0; i < w; i += 3) { g.fillStyle = R() > 0.5 ? '#d8cfbb' : '#ffffff'; g.fillRect(i, 0, 1, h); g.fillRect(0, i, w, 1); }
    g.globalAlpha = 1;
  }, { repeat: [3, 3] }),
  pod: () => canvasTex('pod', 256, 256, (g, w, h) => {
    const R = rng(13);
    g.fillStyle = '#f2ede4'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(120,96,64,.55)'; g.lineWidth = 2.2;
    for (let i = 0; i < 60; i++) {
      g.beginPath();
      let x = R() * w, y = R() * h; g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { x += (R() - 0.5) * 50; y += (R() - 0.5) * 50; g.lineTo(x, y); }
      g.stroke();
    }
    speckle(g, w, h, 800, ['#c9b89c', '#ffffff'], 0.5, 1.5, R);
  }, { repeat: [3, 2] }),
  fiber: () => canvasTex('fiber', 256, 256, (g, w, h) => {
    const R = rng(17);
    g.fillStyle = '#e9dfd2'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      g.strokeStyle = R() > 0.5 ? 'rgba(90,60,35,.35)' : 'rgba(255,240,220,.35)';
      g.lineWidth = 0.6 + R() * 1.4;
      const x = R() * w, y = R() * h, a = Math.PI / 2 + (R() - 0.5) * 0.6, l = 6 + R() * 18;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  }, { repeat: [2, 2] }),
  stripes: () => canvasTex('stripes', 128, 64, (g, w, h) => {
    g.fillStyle = '#2b292c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 10; i++) {
      const x = (i / 10) * w + 3;
      const gr = g.createLinearGradient(x, 0, x + 6, 0);
      gr.addColorStop(0, 'rgba(200,196,190,0)'); gr.addColorStop(0.5, 'rgba(210,206,200,.95)'); gr.addColorStop(1, 'rgba(200,196,190,0)');
      g.fillStyle = gr; g.fillRect(x, 0, 6, h);
    }
  }),
  mottle: () => canvasTex('mottle', 128, 128, (g, w, h) => {
    const R = rng(21);
    g.fillStyle = '#e8dccd'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 160, ['#5a3a28', '#3e2618', '#7a5544'], 2, 7, R);
  }),
  trunk: () => canvasTex('trunk', 128, 256, (g, w, h) => {
    const R = rng(4);
    g.fillStyle = '#8d7a62'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      g.fillStyle = 'rgba(60,45,30,.55)'; g.fillRect(0, y, w, 3 + R() * 3);
      g.fillStyle = 'rgba(190,170,140,.25)'; g.fillRect(0, y + 7, w, 4);
    }
  }, { repeat: [3, 6] }),
  rings: () => canvasTex('rings', 256, 64, (g, w, h) => {
    const R = rng(12);
    g.fillStyle = '#8d7a62'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 10) {
      g.fillStyle = 'rgba(60,45,30,.55)'; g.fillRect(x, 0, 2 + R() * 3, h);
      g.fillStyle = 'rgba(190,170,140,.25)'; g.fillRect(x + 5, 0, 3, h);
    }
  }, { repeat: [3, 1] }),
  frond: () => canvasTex('frond', 128, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#6d8f3c'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 0); g.stroke();
    for (let y = 8; y < h - 8; y += 9) {
      const t = y / h, L = (w / 2 - 4) * Math.sin(Math.PI * Math.min(1, 0.15 + t)) ;
      for (const s of [-1, 1]) {
        g.fillStyle = (y / 9) % 2 ? '#6f9a3e' : '#5b8634';
        g.beginPath();
        g.moveTo(w / 2, y);
        g.quadraticCurveTo(w / 2 + s * L * 0.5, y - 10, w / 2 + s * L, y - 22);
        g.quadraticCurveTo(w / 2 + s * L * 0.5, y - 4, w / 2, y + 5);
        g.fill();
      }
    }
  }),
  disc: () => canvasTex('disc', 512, 512, (g, w, h) => {
    const R = rng(8);
    g.fillStyle = '#3b2414'; g.fillRect(0, 0, w, h);
    const c = w / 2;
    for (let n = 0; n < 1500; n++) {
      const a = n * 2.39996, r = 6.2 * Math.sqrt(n);
      if (r > c) break;
      const t = r / c;
      g.fillStyle = t > 0.82 ? '#7a4a1a' : (R() > 0.5 ? '#2a170c' : '#4d311b');
      g.beginPath(); g.ellipse(c + Math.cos(a) * r, c + Math.sin(a) * r, 3.4, 2.4, a, 0, TAU); g.fill();
    }
  }),
  strata: () => canvasTex('strata', 512, 512, (g, w, h) => {
    const R = rng(31);
    const bands = [[0, '#3c2414'], [0.17, '#5b3a22'], [0.45, '#77532f'], [0.72, '#9a7a4e']];
    for (const [a, c] of bands) {
      g.fillStyle = c; g.beginPath(); g.moveTo(0, a * h);
      for (let x = 0; x <= w; x += 16) g.lineTo(x, a * h + Math.sin(x * 0.03 + a * 20) * 7 + (R() - 0.5) * 5);
      g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fill();
    }
    speckle(g, w, h, 7000, ['#2a190d', '#8a6a48', '#b39570', '#4a3020', '#c9b08a'], 0.5, 2.1, R);
    for (let i = 0; i < 80; i++) {
      const x = R() * w, y = (0.3 + R() * 0.7) * h, rx = 3 + R() * 10, ry = rx * (0.5 + R() * 0.4);
      const gr = g.createRadialGradient(x - rx * 0.3, y - ry * 0.3, 1, x, y, rx);
      const c = R() > 0.5 ? ['#c8bba6', '#7d7266'] : ['#b9926a', '#6d4c30'];
      gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]);
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, ry, R() * 3, 0, TAU); g.fill();
    }
    g.strokeStyle = 'rgba(225,205,165,.22)'; g.lineWidth = 1;
    for (let i = 0; i < 40; i++) {
      let x = R() * w, y = R() * h * 0.25; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += (R() - 0.5) * 14; y += 4 + R() * 8; g.lineTo(x, y); }
      g.stroke();
    }
  }),
  dot: () => canvasTex('dot', 128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }),
};

/** Glass whose opacity rises toward grazing angles, so it reads as glass on light and dark backdrops. */
export function fresnelGlass(color, minA, maxA, extra = {}) {
  const m = new THREE.MeshPhysicalMaterial({
    color, roughness: 0.04, metalness: 0, transparent: true, opacity: 1, clearcoat: 1, clearcoatRoughness: 0.03,
    envMapIntensity: 1.5, depthWrite: false, ...extra,
  });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      float glassFr = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 2.2);
      diffuseColor.a = mix(${minA.toFixed(3)}, ${maxA.toFixed(3)}, glassFr);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `glass-${minA}-${maxA}`;
  return m;
}

/**
 * Tapered tube along points. Grow it by calling grow(fraction) — it reveals the tube from its base.
 */
export function growTube(pts, r0, r1, seg = 24, radial = 6) {
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, seg, 1, radial, false);
  const p = geo.attributes.position, c = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    curve.getPointAt(i / seg, c);
    const r = r0 + (r1 - r0) * (i / seg);
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j;
      p.setXYZ(k, c.x + (p.getX(k) - c.x) * r, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r);
    }
  }
  geo.setDrawRange(0, 0);
  return {
    geo, curve,
    grow(f) { geo.setDrawRange(0, Math.floor(clamp01(f) * seg) * radial * 6); },
  };
}

/** Bottle label (not cached: one per product). */
export function labelTexture(P, brand, mode) {
  const w = 1024, h = 360;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const hair = mode === 'hair';
  const bg = hair ? '#123426' : '#FBF3E2', ink = hair ? '#F3EAD3' : '#2A1B0E', gold = hair ? '#D8B25A' : '#B8801E';
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = gold; g.lineWidth = 4; g.strokeRect(150, 22, w - 300, h - 44);
  g.lineWidth = 1.5; g.strokeRect(162, 34, w - 324, h - 68);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = gold;
  g.font = '600 30px Manrope, sans-serif';
  const brandTxt = brand.toUpperCase().split('').join(' ');
  g.fillText(brandTxt, w / 2, 78);
  g.fillStyle = ink;
  let size = 84;
  g.font = `600 ${size}px Fraunces, Georgia, serif`;
  while (g.measureText(P.name).width > w - 380 && size > 40) { size -= 4; g.font = `600 ${size}px Fraunces, Georgia, serif`; }
  g.fillText(P.name, w / 2, 160);
  g.font = 'italic 400 36px Fraunces, Georgia, serif';
  g.fillStyle = hair ? '#C9D3B8' : '#7A5A35';
  g.fillText(P.local, w / 2, 222);
  g.fillStyle = gold;
  g.font = '700 22px Manrope, sans-serif';
  g.fillText(hair ? 'A Y U R V E D I C   ·   S L O W - I N F U S E D' : 'C O L D   P R E S S E D   ·   1 0 0 %   N A T U R A L', w / 2, 284);
  // drop icons
  for (const x of [118, w - 118]) {
    g.fillStyle = P.oil;
    g.beginPath(); g.moveTo(x, 140); g.bezierCurveTo(x + 34, 190, x + 30, 228, x, 228); g.bezierCurveTo(x - 30, 228, x - 34, 190, x, 140); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/**
 * Many small product items (seeds, pods, herbs) rendered with instancing.
 * kinds: item kind names (split evenly); fn(i, dummy, slot) positions each one.
 */
export class Swarm {
  constructor(ctx, kinds, count, { jitter = 0.08, shadow = true } = {}) {
    this.group = new THREE.Group();
    this.slots = [];
    this.meshes = [];
    const R = rng(count * 31 + kinds.length);
    kinds.forEach((kind, k) => {
      const n = Math.floor(count / kinds.length) + (k < count % kinds.length ? 1 : 0);
      if (!n) return;
      const def = ctx.item(kind);
      const mesh = new THREE.InstancedMesh(def.geo, def.mat, n);
      mesh.castShadow = shadow; mesh.receiveShadow = true;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      const col = new THREE.Color();
      for (let j = 0; j < n; j++) {
        col.copy(def.color).offsetHSL((R() - 0.5) * 0.03, (R() - 0.5) * 0.12, (R() - 0.5) * jitter);
        mesh.setColorAt(j, col);
        this.slots.push({ mesh, j, kind, def, base: col.clone() });
      }
      this.meshes.push(mesh);
      this.group.add(mesh);
    });
    // interleave kinds so index-based effects mix them
    this.slots.sort((a, b) => (a.j - b.j) || (a.kind < b.kind ? -1 : 1));
    this.count = this.slots.length;
    this.d = new THREE.Object3D();
  }
  update(fn) {
    const d = this.d;
    for (let i = 0; i < this.count; i++) {
      const s = this.slots[i];
      d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1);
      if (fn(i, d, s) === false) d.scale.setScalar(0);
      d.updateMatrix();
      s.mesh.setMatrixAt(s.j, d.matrix);
    }
    for (const m of this.meshes) m.instanceMatrix.needsUpdate = true;
  }
  color(i, c) { const s = this.slots[i]; s.mesh.setColorAt(s.j, c); s.mesh.instanceColor.needsUpdate = true; }
}
