import * as THREE from 'three';
import {
  TAU, clamp01, lerp, smooth, easeInOut, easeOut, easeIn, easeOutBack, rng, hash, V3,
  lathe, semicircle, M4, quatFromDir, mergeGeos, leafGeo, flowerGeo, sprigGeo, lobed, ridged,
  tex, Swarm, fresnelGlass, growTube, smoother,
} from './util3d.js';
import { TOP, mesh, pedestal, rbox } from './parts.js';
import { grow } from './grow.js';
import { bottleKit } from './bottle.js';

export { TOP };
const PI = Math.PI;

// profiles (listed bottom -> top)
const PEANUT = [[0, -1.6], [0.42, -1.46], [0.6, -1.05], [0.55, -0.42], [0.45, 0], [0.56, 0.42], [0.62, 1.0], [0.44, 1.46], [0, 1.62]];
const SUNSEED = [[0, -1], [0.3, -0.65], [0.42, -0.1], [0.34, 0.5], [0.14, 0.92], [0, 1]];
const ALMOND = [[0, -1], [0.42, -0.78], [0.58, -0.25], [0.5, 0.35], [0.25, 0.82], [0, 1]];
const BOWL = [[0, 0], [0.75, 0], [1.05, 0.12], [1.22, 0.42], [1.2, 0.52], [1.1, 0.5], [1.0, 0.32], [0.75, 0.14], [0, 0.12]];
const MORTAR = [[0, 0], [1.35, 0], [1.3, 0.15], [1.12, 0.9], [1.25, 1.6], [1.2, 1.82], [1.05, 1.85], [0.9, 1.75], [0.55, 1.05], [0.25, 0.92], [0, 0.9]];
const POT = [[0, 0], [0.28, 0], [0.4, 0.1], [0.45, 0.28], [0.38, 0.46], [0.3, 0.52], [0.34, 0.58], [0.32, 0.6], [0.27, 0.55], [0.33, 0.45], [0.39, 0.28], [0.35, 0.12], [0.25, 0.07], [0, 0.07]];
const FUNNEL = [[0, 0], [0.12, 0], [0.14, 0.05], [0.5, 0.3], [0.78, 0.62], [0.82, 0.68], [0.76, 0.66], [0.47, 0.36], [0.11, 0.1], [0, 0.1]];
const URLI = [[0, 0], [0.5, 0], [1.1, 0.12], [1.55, 0.45], [1.72, 0.72], [1.8, 0.8], [1.74, 0.83], [1.66, 0.76], [1.47, 0.5], [1.05, 0.2], [0.5, 0.09], [0, 0.09]];
const EDIBLE_BOTTLE = [[0, 0], [0.3, 0], [0.36, 0.03], [0.385, 0.1], [0.39, 0.5], [0.385, 0.74], [0.33, 0.88], [0.22, 0.98], [0.145, 1.06], [0.135, 1.17], [0.15, 1.19], [0.15, 1.23], [0.12, 1.24], [0, 1.24]];
const EDIBLE_LIQ = [[0, 0.03], [0.28, 0.03], [0.335, 0.06], [0.358, 0.12], [0.362, 0.5], [0.357, 0.74], [0.305, 0.87], [0.21, 0.96], [0.13, 1.03], [0, 1.03]];
const HAIR_BOTTLE = [[0, 0], [0.26, 0], [0.3, 0.03], [0.31, 0.1], [0.31, 0.86], [0.29, 0.96], [0.2, 1.04], [0.12, 1.08], [0.11, 1.16], [0, 1.16]];
const HAIR_LIQ = [[0, 0.03], [0.24, 0.03], [0.28, 0.06], [0.287, 0.12], [0.287, 0.85], [0.265, 0.94], [0.18, 1.01], [0, 1.01]];

const teardrop = (w, l, t) => lathe([[0, -1], [0.55, -0.62], [0.62, -0.05], [0.4, 0.55], [0, 1]], { n: 16, segs: 14 }).scale(w, l / 2, t);
const ellip = (x, y, z) => new THREE.SphereGeometry(1, 16, 12).scale(x, y, z);

// items: seeds, pods, herbs (size = rough max dimension)
const ITEMS = {
  peanut: () => ({ geo: ellip(0.16, 0.11, 0.115), color: '#B8663F', rough: 0.45, size: 0.32 }),
  peanutPod: () => ({ geo: lathe(PEANUT, { n: 40, segs: 24 }).scale(0.14, 0.14, 0.14), color: '#DCC195', rough: 0.95, map: tex.pod(), size: 0.46, lie: [0, 0, PI / 2] }),
  mustard: () => ({ geo: new THREE.SphereGeometry(0.085, 12, 9), color: '#6B2F1D', rough: 0.3, size: 0.17 }),
  silique: () => ({ geo: lathe([[0, -1], [0.1, -0.9], [0.14, -0.5], [0.15, 0], [0.14, 0.5], [0.09, 0.88], [0, 1.08]], { n: 24, segs: 10 }).scale(0.32, 0.32, 0.32), color: '#A9A04F', rough: 0.7, size: 0.66, lie: [PI / 2, 0, 0] }),
  sesame: () => ({ geo: teardrop(0.06, 0.2, 0.022), color: '#EEDDB5', rough: 0.5, size: 0.2, lie: [PI / 2, 0, 0] }),
  capsule: () => ({ geo: ridged(lathe([[0, -1], [0.3, -0.78], [0.4, -0.2], [0.38, 0.4], [0.25, 0.85], [0, 1.05]], { n: 24, segs: 16 }), 4, 0.12).scale(0.2, 0.2, 0.2), color: '#9AA24E', rough: 0.75, size: 0.42, lie: [PI / 2, 0, 0] }),
  sunflower: () => ({ geo: lathe(SUNSEED, { n: 24, segs: 16 }).scale(0.18, 0.16, 0.08), color: '#ffffff', rough: 0.45, map: tex.stripes(), size: 0.32, lie: [PI / 2, 0, 0] }),
  sunflowerKernel: () => ({ geo: teardrop(0.05, 0.22, 0.025), color: '#E9DEC4', rough: 0.6, size: 0.22, lie: [PI / 2, 0, 0] }),
  flax: () => ({ geo: teardrop(0.055, 0.19, 0.02), color: '#8E5527', rough: 0.15, size: 0.19, lie: [PI / 2, 0, 0] }),
  flaxPod: () => ({ geo: lobed(0.1, 5, 0.08), color: '#C9A55F', rough: 0.7, size: 0.2 }),
  coconut: () => ({ geo: ellip(0.42, 0.46, 0.42), color: '#8A5E34', rough: 1, map: tex.fiber(), size: 0.92 }),
  copra: () => ({ geo: new THREE.CylinderGeometry(0.15, 0.17, 0.07, 9).scale(1, 1, 0.7), color: '#F3ECDD', rough: 0.7, size: 0.3 }),
  amla: () => ({ geo: lobed(0.15, 6, 0.05), color: '#B6CB5C', rough: 0.28, size: 0.3 }),
  onion: () => ({ geo: lathe([[0, -1], [0.55, -0.85], [0.95, -0.3], [0.92, 0.25], [0.6, 0.7], [0.2, 1.05], [0, 1.3]], { n: 28, segs: 20 }).scale(0.17, 0.17, 0.17), color: '#8C3052', rough: 0.35, size: 0.4 }),
  kalonji: () => ({ geo: new THREE.IcosahedronGeometry(1, 0).scale(0.05, 0.035, 0.065), color: '#1C1918', rough: 0.45, flat: true, size: 0.13 }),
  almond: () => ({ geo: lathe(ALMOND, { n: 28, segs: 18 }).scale(0.2, 0.2, 0.11), color: '#A3653A', rough: 0.7, size: 0.4, lie: [PI / 2, 0, 0] }),
  almondShell: () => ({ geo: lathe(ALMOND, { n: 28, segs: 18 }).scale(0.25, 0.26, 0.15), color: '#CFA673', rough: 0.95, map: tex.pod(), size: 0.52, lie: [PI / 2, 0, 0] }),
  castor: () => ({ geo: ellip(0.085, 0.06, 0.12), color: '#B49C8A', map: tex.mottle(), rough: 0.15, size: 0.24 }),
  leaf: (P) => ({ geo: leafGeo(0.42, 0.15, 0.12), color: P.leaf || '#5E8C3A', rough: 0.6, side: THREE.DoubleSide, size: 0.42, lie: [-PI / 2, 0, 0] }),
  curry: () => ({ geo: leafGeo(0.3, 0.1, 0.06), color: '#3F7B30', rough: 0.5, side: THREE.DoubleSide, size: 0.3, lie: [-PI / 2, 0, 0] }),
  bhringraj: () => ({ geo: leafGeo(0.4, 0.1, 0.1), color: '#2E5A26', rough: 0.6, side: THREE.DoubleSide, size: 0.4, lie: [-PI / 2, 0, 0] }),
  daisy: () => ({ geo: flowerGeo(10, 0.09, 0.035, 0.15), color: '#F4F1E6', rough: 0.6, side: THREE.DoubleSide, size: 0.2 }),
  hibiscus: () => ({ geo: flowerGeo(5, 0.26, 0.2, 0.5), color: '#CC1F3B', rough: 0.5, side: THREE.DoubleSide, size: 0.55 }),
  rosemary: () => ({ geo: sprigGeo(0.5), color: '#5A7650', rough: 0.7, side: THREE.DoubleSide, size: 0.5, lie: [0, 0, PI / 2] }),
  cake: () => ({ geo: new THREE.CylinderGeometry(0.06, 0.06, 0.2, 8), color: '#8A6A44', rough: 0.95, size: 0.2 }),
  seed: () => ({ geo: teardrop(0.06, 0.17, 0.035), color: '#6B4A2E', rough: 0.4, size: 0.17, lie: [PI / 2, 0, 0] }),
};
export const BOTTLE_PROFILES = { EDIBLE_BOTTLE, EDIBLE_LIQ, HAIR_BOTTLE, HAIR_LIQ };

// context: materials shared by one product's stations
export function makeContext(product, theme, mode, camera) {
  const disposables = [];
  const mat = (o, Cls = THREE.MeshStandardMaterial) => {
    const m = new Cls(o);
    if (m.isMeshStandardMaterial && o.envMapIntensity === undefined) m.envMapIntensity = o.metalness > 0.5 ? 1.0 : 0.55;
    disposables.push(m);
    return m;
  };
  const oil = (c, extra = {}) => mat({
    color: c, roughness: 0.1, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08,
    transparent: true, opacity: 0.9, emissive: c, emissiveIntensity: 0.22, envMapIntensity: 1.2, ...extra,
  }, THREE.MeshPhysicalMaterial);
  const glass = (color, minA, maxA, extra) => { const m = fresnelGlass(color, minA, maxA, extra); disposables.push(m); return m; };
  const leafC = new THREE.Color(product.leaf || '#5E8C3A');
  const mats = {
    pedestal: mat({ color: theme.pedestal, roughness: 0.82, metalness: 0 }),
    trim: mat({ color: theme.trim, roughness: 0.28, metalness: 1 }),
    wood: mat({ color: '#ffffff', roughness: 0.78, map: tex.wood() }),
    darkWood: mat({ color: '#8d6e58', roughness: 0.8, map: tex.wood() }),
    soil: mat({ color: '#ffffff', roughness: 1, map: tex.soil() }),
    steel: mat({ color: '#d5d8dc', roughness: 0.25, metalness: 1 }),
    steelDS: mat({ color: '#cfd3d8', roughness: 0.28, metalness: 1, side: THREE.DoubleSide }),
    darkSteel: mat({ color: '#5b6168', roughness: 0.35, metalness: 0.9 }),
    brass: mat({ color: '#d9a54a', roughness: 0.3, metalness: 0.85, envMapIntensity: 1.3 }),
    clay: mat({ color: '#b4643a', roughness: 0.82, metalness: 0 }), // terracotta bowl under the ghani's spout
    copper: mat({ color: '#c46a3c', roughness: 0.26, metalness: 1 }),
    iron: mat({ color: '#2e2b29', roughness: 0.6, metalness: 0.7 }),
    paint: mat({ color: theme.machine, roughness: 0.42, metalness: 0.25 }),
    rubber: mat({ color: '#ffffff', roughness: 0.85, map: tex.belt() }),
    cloth: mat({ color: '#ffffff', roughness: 0.95, map: tex.cloth(), side: THREE.DoubleSide }),
    stone: mat({ color: '#ffffff', roughness: 0.9, map: tex.stone() }),
    weave: mat({ color: '#ffffff', roughness: 0.9, map: tex.weave(), side: THREE.DoubleSide }),
    net: mat({ color: '#e9e9e9', roughness: 0.35, metalness: 0.8, map: tex.mesh(), alphaTest: 0.5, side: THREE.DoubleSide }),
    leaf: mat({ color: leafC, roughness: 0.62, side: THREE.DoubleSide }),
    stem: mat({ color: leafC.clone().offsetHSL(0, -0.08, -0.06), roughness: 0.7 }),
    glass: glass(mode === 'hair' ? '#cfe0d2' : '#b9c4bd', 0.05, 0.62),
    amberGlass: glass('#b06a1c', 0.22, 0.8),
    soilGlass: glass('#5a3519', 0.26, 0.7, { clearcoat: 0.35, envMapIntensity: 0.45 }),
  };
  mats.oil = oil(product.oil);
  const items = new Map();
  const ctx = {
    product, theme, mode, camera, mats, mat, oil, disposables,
    item(kind) {
      if (!items.has(kind)) {
        const d = (ITEMS[kind] || ITEMS.peanut)(product);
        const m = mat({ color: '#ffffff', roughness: d.rough ?? 0.6, metalness: d.metal ?? 0, map: d.map || null, side: d.side || THREE.FrontSide, flatShading: !!d.flat });
        items.set(kind, { ...d, mat: m, color: new THREE.Color(d.color) });
      }
      return items.get(kind);
    },
    fit(kind, target) { return target / ctx.item(kind).size; },
  };
  return ctx;
}

/** Shallow saucer-shaped disc (cloth / oil pool), facing up. */
function sagDisc(r, depth) {
  const g = new THREE.RingGeometry(0.001, r, 48, 8);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), q = (x * x + y * y) / (r * r);
    p.setXYZ(i, x, -(1 - q) * depth, -y);
  }
  g.computeVertexNormals();
  return g;
}

// ============================================================
// 1. HARVEST plants on a soil mound; produce floats up and swirls
// ============================================================
function harvest(ctx) {
  const P = ctx.product, M = ctx.mats, R = rng(hash(P.id) + 11);
  const G = new THREE.Group();
  G.add(pedestal(ctx));
  const moundH = (r) => 0.34 * Math.max(0, 1 - (r / 2.9) ** 2);
  const mound = mesh(lathe([[2.9, 0], [2.4, 0.12], [1.7, 0.24], [0.8, 0.32], [0, 0.34]], { n: 32, segs: 72 }), M.soil);
  mound.position.y = TOP;
  G.add(mound);

  const spots = [];
  const plant = P.plant || 'bush';
  if (plant === 'sunflower') buildSunflowers(ctx, G, R, spots, moundH);
  else if (plant === 'palm') buildPalm(ctx, G, R, spots);
  else buildBush(ctx, G, R, spots, moundH);

  const kinds = P.harvestItems || P.herbs || [P.pod || P.seed];
  const N = P.harvestCount || 44;
  const sw = new Swarm(ctx, kinds, N);
  const data = sw.slots.map((s, i) => {
    const sp = spots[i % spots.length];
    return {
      sx: sp.x + (R() - 0.5) * 0.08, sy: sp.y, sz: sp.z + (R() - 0.5) * 0.08,
      a: R() * TAU, h: 1.5 + R() * 1.9, r: plant === 'palm' ? 1.5 + R() * 1.1 : 1.1 + R() * 1.4,
      delay: R() * 0.55, rx: R() * TAU, ry: R() * TAU, spin: 0.4 + R(),
      s: ctx.fit(s.kind, plant === 'palm' ? 0.6 : s.def.size < 0.15 ? 0.2 : 0.4) * (0.85 + R() * 0.3), lie: s.def.lie || [0, 0, 0],
    };
  });
  G.add(sw.group);
  return {
    group: G, cam: plant === 'palm' ? { ty: 2.4, h: 2.6, r: 10.8 } : plant === 'sunflower' ? { ty: 2.1, h: 2.6, r: 10.4 } : { ty: 1.9, h: 3.2, r: 10 },
    update(L, t) {
      sw.update((i, d) => {
        const D = data[i];
        const k = easeInOut(clamp01((L * 1.7 - D.delay) / 0.8));
        const ang = D.a + t * 0.3 + k * 1.6;
        d.position.set(
          lerp(D.sx, Math.cos(ang) * D.r, k),
          lerp(D.sy, TOP + D.h + Math.sin(t * 1.3 + i) * 0.08, k) + Math.sin(k * PI) * 0.5,
          lerp(D.sz, Math.sin(ang) * D.r, k));
        d.rotation.set(D.lie[0] * (1 - k) + (D.rx + t * D.spin) * k, D.ry, D.lie[2] * (1 - k) + t * 0.6 * k);
        d.scale.setScalar(D.s);
      });
    },
  };
}

function buildBush(ctx, G, R, spots, moundH) {
  const P = ctx.product, M = ctx.mats;
  const H = P.plantH || 1;
  const n = 9, stemsPer = 4, leavesPer = 5;
  const leaves = new THREE.InstancedMesh(leafGeo(0.34, 0.12, 0.14), M.leaf, n * stemsPer * leavesPer);
  leaves.castShadow = true; leaves.receiveShadow = true;
  const fruit = P.fruit ? ctx.item(P.fruit) : null;
  const fl = fruit ? new THREE.InstancedMesh(fruit.geo, fruit.mat, n * stemsPer)
    : P.flower ? new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), ctx.mat({ color: P.flower, roughness: 0.5 }), n * stemsPer * 3) : null;
  if (fl) fl.castShadow = true;
  const stems = [];
  const d = new THREE.Object3D();
  const c = new THREE.Color();
  let li = 0, fi = 0;
  for (let k = 0; k < n; k++) {
    const a = (k / (n - 1)) * TAU + R() * 0.4;
    const rr = k === 0 ? 0.15 : 1.05 + R() * 1.15;
    const base = V3(Math.cos(a) * rr, TOP + moundH(rr) - 0.02, Math.sin(a) * rr);
    const h = H * (0.75 + R() * 0.45);
    if (P.podsInSoil) {
      for (let q = 0; q < 3; q++) {
        const pa = R() * TAU, pr = 0.22 + R() * 0.3;
        const px = base.x + Math.cos(pa) * pr, pz = base.z + Math.sin(pa) * pr;
        spots.push(V3(px, TOP + moundH(Math.hypot(px, pz)) + 0.04, pz));
      }
    }
    for (let s = 0; s < stemsPer; s++) {
      const ang = R() * TAU, tilt = 0.15 + R() * 0.45;
      const dir = V3(Math.cos(ang) * Math.sin(tilt), Math.cos(tilt), Math.sin(ang) * Math.sin(tilt));
      const len = h * (0.7 + R() * 0.4);
      const mid = base.clone().addScaledVector(dir, len / 2);
      stems.push([new THREE.CylinderGeometry(0.014, 0.024, len, 5), M4(mid, quatFromDir(dir))]);
      for (let q = 0; q < leavesPer; q++) {
        const p = base.clone().addScaledVector(dir, len * (0.22 + q * 0.17));
        const out = ang + (q % 2 ? 1.3 : -1.3) + (R() - 0.5) * 0.5;
        const ld = V3(Math.cos(out), 0.35 + R() * 0.5, Math.sin(out)).normalize();
        d.position.copy(p);
        d.quaternion.copy(quatFromDir(ld));
        d.rotateY(R() * TAU);
        d.scale.setScalar(H * (0.75 + R() * 0.5) * (1 - q * 0.08));
        d.updateMatrix();
        leaves.setMatrixAt(li, d.matrix);
        leaves.setColorAt(li++, c.setScalar(0.8 + R() * 0.3));
      }
      const tip = base.clone().addScaledVector(dir, len);
      if (fl && fruit) {
        if (s % 2 === 0) {
          d.position.copy(tip);
          d.rotation.set((R() - 0.5) * 0.8, R() * TAU, (R() - 0.5) * 0.8);
          d.scale.setScalar(ctx.fit(P.fruit, 0.3) * (0.8 + R() * 0.4)); d.updateMatrix();
          fl.setMatrixAt(fi, d.matrix);
          fl.setColorAt(fi++, c.copy(fruit.color).offsetHSL(0, 0, (R() - 0.5) * 0.08));
        }
      } else if (fl) {
        for (let q = 0; q < 3; q++) {
          d.position.copy(tip).add(V3((R() - 0.5) * 0.14, (R() - 0.2) * 0.1, (R() - 0.5) * 0.14));
          d.quaternion.identity(); d.scale.setScalar(0.8 + R() * 0.6); d.updateMatrix();
          fl.setMatrixAt(fi++, d.matrix);
        }
      }
      if (!P.podsInSoil) spots.push(tip.clone().add(V3(0, 0.02, 0)));
    }
  }
  leaves.count = li;
  if (fl) { fl.count = fi; G.add(fl); }
  G.add(mesh(mergeGeos(stems), M.stem), leaves);
}

function buildSunflowers(ctx, G, R, spots, moundH) {
  const M = ctx.mats;
  const discMat = ctx.mat({ color: '#ffffff', map: tex.disc(), roughness: 0.9 });
  const backMat = ctx.mat({ color: '#6f8f3a', roughness: 0.7 });
  const heads = [[0, -0.7, 2.7], [-1.5, 0.2, 2.15], [1.5, 0.1, 2.3], [-0.75, 1.3, 1.7], [0.85, 1.25, 1.85]];
  const petals = new THREE.InstancedMesh(leafGeo(0.36, 0.085, 0.04, 0.2), ctx.mat({ color: '#F4B81F', roughness: 0.55, side: THREE.DoubleSide }), heads.length * 44);
  petals.castShadow = true;
  const leaves = new THREE.InstancedMesh(leafGeo(0.75, 0.3, 0.25, 0.25), M.leaf, heads.length * 4);
  leaves.castShadow = true;
  const stems = [];
  const d = new THREE.Object3D();
  let pi = 0, li = 0;
  for (const [x, z, h] of heads) {
    const base = V3(x, TOP + moundH(Math.hypot(x, z)), z);
    const top = V3(x + (R() - 0.5) * 0.3, TOP + h, z + (R() - 0.5) * 0.3);
    const dir = top.clone().sub(base);
    stems.push([new THREE.CylinderGeometry(0.045, 0.06, dir.length(), 8), M4(base.clone().add(top).multiplyScalar(0.5), quatFromDir(dir))]);
    for (let q = 0; q < 4; q++) {
      const p = base.clone().lerp(top, 0.2 + q * 0.18);
      const out = R() * TAU;
      d.position.copy(p);
      d.quaternion.copy(quatFromDir(V3(Math.cos(out), 0.3, Math.sin(out))));
      d.rotateY(R() * TAU);
      d.scale.setScalar(0.8 + R() * 0.3);
      d.updateMatrix(); leaves.setMatrixAt(li++, d.matrix);
    }
    const face = V3(-x * 0.1, -0.12, 1).normalize();
    const head = new THREE.Group();
    head.position.copy(top);
    head.quaternion.copy(quatFromDir(face));
    head.updateMatrix();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.14, 40), [backMat, discMat, backMat]);
    disc.castShadow = true;
    head.add(disc);
    for (let ring = 0; ring < 2; ring++) {
      for (let q = 0; q < 22; q++) {
        const a = (q / 22) * TAU + ring * 0.14;
        d.position.set(Math.cos(a) * 0.4, 0.05 - ring * 0.02, Math.sin(a) * 0.4);
        d.quaternion.setFromEuler(new THREE.Euler(0.15 + ring * 0.25 - PI / 2, -a - PI / 2, 0, 'YXZ'));
        d.scale.setScalar(1 - ring * 0.12);
        d.updateMatrix();
        d.matrix.premultiply(head.matrix);
        petals.setMatrixAt(pi++, d.matrix);
      }
    }
    G.add(head);
    spots.push(top.clone().addScaledVector(face, 0.12));
  }
  G.add(mesh(mergeGeos(stems), M.stem), petals, leaves);
}

function buildPalm(ctx, G, R, spots) {
  const pts = [V3(-0.3, TOP + 0.15, -0.5), V3(-0.15, TOP + 1.5, -0.45), V3(0.25, TOP + 2.9, -0.3), V3(0.2, TOP + 4.0, -0.2)];
  const curve = new THREE.CatmullRomCurve3(pts);
  const trunkMat = ctx.mat({ color: '#ffffff', map: tex.trunk(), roughness: 0.9 });
  const trunk = mesh(new THREE.TubeGeometry(curve, 48, 0.17, 14), trunkMat);
  const bulb = mesh(new THREE.SphereGeometry(0.32, 16, 10), trunkMat);
  bulb.position.copy(pts[0]); bulb.scale.set(1, 0.55, 1);
  G.add(trunk, bulb);
  const crown = pts[3].clone();
  const frondTex = tex.frond();
  const fMat = ctx.mat({ color: '#ffffff', map: frondTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 });
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: frondTex, alphaTest: 0.5 });
  ctx.disposables.push(depth);
  const L = 2.7, W = 1.0;
  const fg = new THREE.PlaneGeometry(1, 1, 1, 20);
  const p = fg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getY(i) + 0.5;
    p.setXYZ(i, v * L, -v * v * 1.35 + Math.sin(v * PI) * 0.4, u * W * Math.sin(PI * Math.min(1, v * 1.05 + 0.06)));
  }
  fg.computeVertexNormals();
  for (let i = 0; i < 11; i++) {
    const f = mesh(fg, fMat);
    f.customDepthMaterial = depth;
    f.position.copy(crown);
    f.rotation.set(0, (i / 11) * TAU + R() * 0.3, 0.25 + R() * 0.35 - (i % 2) * 0.2);
    G.add(f);
  }
  const nutMat = ctx.mat({ color: '#7E7A34', roughness: 0.55 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const sp = crown.clone().add(V3(Math.cos(a) * 0.26, -0.28 - (i % 2) * 0.16, Math.sin(a) * 0.26));
    const nut = mesh(new THREE.SphereGeometry(0.2, 16, 12), nutMat);
    nut.position.copy(sp); nut.scale.set(1, 1.12, 1);
    G.add(nut);
    spots.push(sp);
  }
}

// ============================================================
// 2. CRACK a magnified pod splits open, kernels drop into a bowl
// ============================================================
const CRACK = {
  peanut: (ctx) => ({
    half: (ph) => lathe(PEANUT, { n: 48, segs: 28, phiStart: ph, phiLength: PI }).scale(0.6, 0.6, 0.6),
    outer: ctx.mat({ color: '#DDBF90', map: tex.pod(), roughness: 0.95 }),
    inner: ctx.mat({ color: '#EFE3CB', roughness: 0.9, side: THREE.BackSide }),
    rmax: 0.37, kernel: 'peanut', hero: [[-0.6, -0.04, 0], [0.6, -0.04, 0]], heroSize: 0.6, heroRot: [0, 0],
    bowlSize: 0.3, pile: 44, scatterSize: 0.55,
  }),
  coconut: (ctx) => ({
    half: (ph) => lathe(semicircle(0.9, 28), { raw: true, segs: 40, phiStart: ph, phiLength: PI }).scale(1, 1.08, 1),
    outer: ctx.mat({ color: '#8A5E34', map: tex.fiber(), roughness: 1 }),
    inner: ctx.mat({ color: '#FBF7EE', roughness: 0.55, side: THREE.BackSide }),
    rmax: 0.9, kernel: 'copra', hero: [[-0.4, -0.32, 0.1], [0, -0.38, -0.2], [0.38, -0.32, 0.08], [0.05, -0.3, 0.32]], heroSize: 0.42, heroRot: [0, 0],
    bowlSize: 0.3, pile: 40, scatter: 3, scatterSize: 0.85,
    extra(pod, hinge) {
      const fm = ctx.mat({ color: '#FFFDF6', roughness: 0.6, side: THREE.DoubleSide });
      const rg = new THREE.RingGeometry(0.7, 0.9, 56, 1);
      const rb = mesh(rg, fm, { cast: false }); rb.rotation.x = -PI / 2; rb.scale.set(1.08, 1, 1); pod.add(rb);
      const rt = mesh(rg, fm, { cast: false }); rt.rotation.x = -PI / 2; rt.scale.set(1.08, 1, 1); rt.position.z = 0.9; hinge.add(rt);
    },
  }),
  pod: (ctx) => {
    const P = ctx.product;
    const long = P.pod === 'silique', round = P.pod === 'flaxPod';
    const prof = long ? [[0, -1.5], [0.16, -1.35], [0.24, -0.8], [0.26, 0], [0.24, 0.8], [0.15, 1.35], [0, 1.55]]
      : round ? semicircle(0.55, 24) : [[0, -1], [0.38, -0.75], [0.5, -0.1], [0.46, 0.5], [0.3, 0.88], [0, 1.05]];
    const s = long ? 0.85 : 0.95;
    const base = new THREE.Color(ITEMS[P.pod](P).color);
    const Lx = long ? 1.05 : 0.5;
    return {
      half: (ph) => { const g = lathe(prof, { n: 40, segs: 28, phiStart: ph, phiLength: PI, raw: round }); if (!long) ridged(g, round ? 5 : 4, 0.08); return g.scale(s, s, s); },
      outer: ctx.mat({ color: base, roughness: 0.8 }),
      inner: ctx.mat({ color: base.clone().offsetHSL(0, -0.15, 0.2), roughness: 0.9, side: THREE.BackSide }),
      rmax: (long ? 0.26 : round ? 0.55 : 0.5) * s, kernel: P.seed,
      hero: Array.from({ length: 16 }, (_, j) => [lerp(-Lx, Lx, j / 15), -0.07, j % 2 ? 0.05 : -0.05]),
      heroSize: 0.16, heroRot: [0, 0], bowlSize: 0.13, pile: 230, scatterSize: long ? 0.75 : 0.45,
    };
  },
  sunflower: (ctx) => ({
    half: (ph) => lathe(SUNSEED, { n: 40, segs: 28, phiStart: ph, phiLength: PI }).scale(0.5, 1.2, 1.0),
    outer: ctx.mat({ color: '#ffffff', map: tex.stripes(), roughness: 0.45 }),
    inner: ctx.mat({ color: '#d8d2c4', roughness: 0.8, side: THREE.BackSide }),
    rmax: 0.42, kernel: 'sunflowerKernel', hero: [[0, -0.05, 0]], heroSize: 1.5, heroRot: [PI / 2, PI / 2],
    bowlSize: 0.26, pile: 70, scatterSize: 0.5,
  }),
  almond: (ctx) => ({
    half: (ph) => lathe(ALMOND, { n: 40, segs: 28, phiStart: ph, phiLength: PI }).scale(0.55, 1.15, 0.85),
    outer: ctx.mat({ color: '#CFA673', map: tex.pod(), roughness: 0.95 }),
    inner: ctx.mat({ color: '#E8D2AE', roughness: 0.9, side: THREE.BackSide }),
    rmax: 0.49, kernel: 'almond', hero: [[0, -0.05, 0]], heroSize: 1.3, heroRot: [PI / 2, PI / 2],
    bowlSize: 0.34, pile: 40, scatterSize: 0.5,
  }),
};

function crack(ctx) {
  const P = ctx.product, M = ctx.mats, R = rng(hash(P.id) + 23);
  const G = new THREE.Group();
  G.add(pedestal(ctx));
  const bowl = mesh(lathe(BOWL, { n: 48, segs: 64 }), M.wood);
  bowl.position.y = TOP;
  G.add(bowl);

  const C = (CRACK[P.crack] || CRACK.peanut)(ctx);
  const podY = TOP + 2.0, podYaw = -0.35;
  const pod = new THREE.Group();
  pod.position.set(0, podY, 0); pod.rotation.y = podYaw;
  const gA = C.half(0), gB = C.half(PI);
  const bottom = new THREE.Group(); bottom.rotation.z = -PI / 2;
  bottom.add(mesh(gA, C.outer), mesh(gA, C.inner, { cast: false }));
  const hinge = new THREE.Group(); hinge.position.z = -C.rmax;
  const topHalf = new THREE.Group(); topHalf.position.z = C.rmax; topHalf.rotation.z = -PI / 2;
  topHalf.add(mesh(gB, C.outer), mesh(gB, C.inner, { cast: false }));
  hinge.add(topHalf);
  pod.add(bottom, hinge);
  if (C.extra) C.extra(pod, hinge);
  G.add(pod);
  pod.updateMatrix(); pod.updateMatrixWorld(true);

  const kKind = C.kernel;
  const heroScale = ctx.fit(kKind, C.heroSize), bowlScale = ctx.fit(kKind, C.bowlSize);
  const heroSw = new Swarm(ctx, [kKind], C.hero.length);
  const hd = C.hero.map((p, j) => {
    const s = V3(...p).applyMatrix4(pod.matrix);
    const a = R() * TAU, r = R() * 0.5;
    return { s, e: V3(Math.cos(a) * r, TOP + 0.3 + R() * 0.12, Math.sin(a) * r), rx: R() * TAU, d: (j / C.hero.length) * 0.22 };
  });
  const NP = C.pile;
  const pile = new Swarm(ctx, [kKind], NP);
  const pd = Array.from({ length: NP }, (_, i) => {
    const a = R() * TAU, r = Math.sqrt(R()) * 0.86;
    return {
      p: V3(Math.cos(a) * r, TOP + 0.16 + (1 - (r / 0.9) ** 2) * 0.22 * (i / NP) + R() * 0.03, Math.sin(a) * r),
      rot: [R() * TAU, R() * TAU, R() * TAU], th: (i - NP * 0.12) / (NP * 0.88),
    };
  });
  const sKind = P.pod || kKind;
  const NS = C.scatter ?? 8;
  const scatter = new Swarm(ctx, [sKind], NS);
  const sScale = ctx.fit(sKind, C.scatterSize);
  scatter.update((i, d, s) => {
    const a = (i / NS) * TAU + R() * 0.5 + 0.4, r = 1.85 + R() * 0.85;
    const lie = s.def.lie || [0, 0, 0];
    d.position.set(Math.cos(a) * r, TOP + s.def.size * sScale * 0.28, Math.sin(a) * r);
    d.rotation.set(lie[0], R() * TAU, lie[2], 'YXZ');
    d.scale.setScalar(sScale);
  });
  G.add(heroSw.group, pile.group, scatter.group);

  return {
    group: G, cam: { ty: 1.75, h: 2.7, r: 9.4 },
    update(L, t) {
      const bob = Math.sin(t * 1.2) * 0.05;
      const shake = smooth(0.06, 0.28, L) * (1 - smooth(0.3, 0.36, L));
      pod.position.y = podY + bob;
      pod.rotation.x = Math.sin(t * 41) * 0.05 * shake;
      pod.rotation.z = Math.sin(t * 33) * 0.04 * shake;
      const open = easeOutBack(smooth(0.3, 0.56, L));
      hinge.rotation.x = -open * 1.85;
      heroSw.update((j, d) => {
        if (open < 0.12) return false;
        const D = hd[j];
        const k = smooth(0.44 + D.d, 0.7 + D.d, L);
        d.position.lerpVectors(D.s, D.e, easeIn(k));
        d.position.y += bob * (1 - k) + Math.sin(k * PI) * 0.5;
        d.rotation.set(C.heroRot[0] + D.rx * k, C.heroRot[1] + podYaw + k * 3, 0, 'YXZ');
        d.scale.setScalar(lerp(heroScale, bowlScale, smooth(0.1, 0.9, k)));
      });
      const fill = smooth(0.55, 1.0, L);
      pile.update((i, d) => {
        const D = pd[i];
        const k = clamp01((fill * 1.1 - D.th) * 7);
        if (k <= 0) return false;
        d.position.copy(D.p); d.position.y += (1 - easeOut(k)) * 0.6;
        d.rotation.set(...D.rot);
        d.scale.setScalar(bowlScale * easeOutBack(k));
      });
    },
  };
}

// ============================================================
// 3. CLEAN vibrating sieve, impurities fall through, fan blows chaff
// ============================================================
function clean(ctx) {
  const P = ctx.product, M = ctx.mats, R = rng(hash(P.id) + 37);
  const G = new THREE.Group();
  G.add(pedestal(ctx));
  const deckY = TOP + 1.3;
  const box = (w, h, dp, m, x, y, z, parent = G) => { const o = mesh(rbox(w, h, dp), m); o.position.set(x, y, z); parent.add(o); return o; };
  box(3.0, 0.06, 1.9, M.darkWood, 0, TOP + 0.03, 0);
  box(3.0, 0.2, 0.06, M.darkWood, 0, TOP + 0.1, 0.95);
  box(3.0, 0.2, 0.06, M.darkWood, 0, TOP + 0.1, -0.95);
  box(0.06, 0.2, 1.9, M.darkWood, 1.5, TOP + 0.1, 0);
  box(0.06, 0.2, 1.9, M.darkWood, -1.5, TOP + 0.1, 0);
  for (const [x, z] of [[-1.62, -1.02], [1.62, -1.02], [-1.62, 1.02], [1.62, 1.02]]) {
    const l = mesh(new THREE.CylinderGeometry(0.05, 0.06, deckY - TOP, 10), M.wood);
    l.position.set(x, (deckY + TOP) / 2, z); G.add(l);
  }
  const deck = new THREE.Group(); deck.position.y = deckY; G.add(deck);
  box(3.44, 0.2, 0.12, M.wood, 0, 0.04, 1.06, deck);
  box(3.44, 0.2, 0.12, M.wood, 0, 0.04, -1.06, deck);
  box(0.12, 0.2, 2.24, M.wood, 1.66, 0.04, 0, deck);
  box(0.12, 0.2, 2.24, M.wood, -1.66, 0.04, 0, deck);
  const net = mesh(new THREE.PlaneGeometry(3.3, 2.0), M.net);
  net.rotation.x = -PI / 2; deck.add(net);

  const N = 120;
  const seeds = new Swarm(ctx, [P.seed], N);
  const sc = ctx.fit(P.seed, 0.2);
  const sd = Array.from({ length: N }, () => ({ x: (R() - 0.5) * 3.0, z: (R() - 0.5) * 1.8, ph: R() * TAU, r: [R() * TAU, R() * TAU, R() * TAU] }));
  deck.add(seeds.group);

  const NI = 40;
  const imp = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.045, 0), ctx.mat({ color: '#ffffff', roughness: 0.9, flatShading: true }), NI);
  imp.castShadow = true; imp.frustumCulled = false; imp.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const ic = new THREE.Color();
  const idd = Array.from({ length: NI }, (_, i) => {
    imp.setColorAt(i, ic.set(['#6d655c', '#8a7a64', '#4b4540', '#a89478'][i % 4]));
    return { x: (R() - 0.5) * 2.9, z: (R() - 0.5) * 1.7, th: 0.15 + (i / NI) * 0.6, ph: R() * TAU, tx: (R() - 0.5) * 2.7, tz: (R() - 0.5) * 1.6, s: 0.7 + R() * 0.9 };
  });
  G.add(imp);

  const fan = new THREE.Group(); fan.position.set(-2.45, deckY + 0.35, 0); G.add(fan);
  const ring = mesh(new THREE.TorusGeometry(0.46, 0.05, 10, 40), M.paint); ring.rotation.y = PI / 2; fan.add(ring);
  const rotor = new THREE.Group(); fan.add(rotor);
  rotor.add(mesh(new THREE.SphereGeometry(0.09, 12, 10), M.steel));
  for (let b = 0; b < 4; b++) {
    const holder = new THREE.Group(); holder.rotation.x = (b / 4) * TAU;
    const bl = mesh(rbox(0.02, 0.36, 0.13), M.steel);
    bl.position.y = 0.2; bl.rotation.y = 0.5; holder.add(bl); rotor.add(holder);
  }
  const post = mesh(new THREE.CylinderGeometry(0.05, 0.08, deckY + 0.35 - TOP, 10), M.paint);
  post.position.set(-2.45, (deckY + 0.35 + TOP) / 2, 0); G.add(post);

  const NC = 46;
  const chaff = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 0.05), ctx.mat({ color: '#d9c39a', roughness: 1, side: THREE.DoubleSide }), NC);
  chaff.frustumCulled = false; chaff.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const cd = Array.from({ length: NC }, () => ({ ph: R(), z: (R() - 0.5) * 1.6, w: R() * TAU, sp: 0.5 + R() * 0.5 }));
  G.add(chaff);
  const o = new THREE.Object3D();
  let spin = 0;

  return {
    group: G, cam: { ty: 1.6, h: 4.0, r: 9.4 },
    update(L, t, dt) {
      const vib = smooth(0.04, 0.16, L) * (1 - smooth(0.88, 1, L));
      deck.position.x = Math.sin(t * 43) * 0.018 * vib;
      deck.position.y = deckY + Math.sin(t * 61) * 0.01 * vib;
      seeds.update((i, d) => {
        const D = sd[i];
        d.position.set(D.x + Math.sin(t * 2 + D.ph) * 0.02 * vib, 0.07 + Math.abs(Math.sin(t * 13 + D.ph)) * 0.07 * vib, D.z);
        d.rotation.set(D.r[0] + t * vib * 2, D.r[1], D.r[2]);
        d.scale.setScalar(sc);
      });
      for (let i = 0; i < NI; i++) {
        const D = idd[i];
        const f = clamp01((L - D.th) / 0.07);
        if (f <= 0) o.position.set(D.x + deck.position.x, deck.position.y + 0.06 + Math.abs(Math.sin(t * 13 + D.ph)) * 0.06 * vib, D.z);
        else o.position.set(lerp(D.x, D.tx, f), lerp(deckY + 0.05, TOP + 0.09, f * f), lerp(D.z, D.tz, f));
        o.rotation.set(D.ph + (f > 0 && f < 1 ? t * 6 : 0), D.ph, 0);
        o.scale.setScalar(D.s); o.updateMatrix(); imp.setMatrixAt(i, o.matrix);
      }
      imp.instanceMatrix.needsUpdate = true;
      spin += dt * 20 * (0.12 + vib);
      rotor.rotation.x = spin;
      for (let i = 0; i < NC; i++) {
        const D = cd[i];
        const life = (t * 0.45 * D.sp + D.ph) % 1;
        o.position.set(-1.8 + life * 5.2, deckY + 0.25 + life * 1.4 + Math.sin(life * 9 + D.w) * 0.18, D.z + Math.sin(life * 6 + D.w) * 0.2);
        o.rotation.set(t * 3 + D.w, t * 2, D.w);
        o.scale.setScalar(vib * (1 - life) * 1.2 + 1e-4); o.updateMatrix(); chaff.setMatrixAt(i, o.matrix);
      }
      chaff.instanceMatrix.needsUpdate = true;
    },
  };
}

// ============================================================
// 4. DRY items on a woven mat, the sun arcs overhead, colours change
// ============================================================
function dry(ctx) {
  const P = ctx.product, R = rng(hash(P.id) + 41);
  const G = new THREE.Group();
  G.add(pedestal(ctx));
  const disc = mesh(new THREE.CircleGeometry(2.6, 72), ctx.mats.weave, { cast: false });
  disc.rotation.x = -PI / 2; disc.position.y = TOP + 0.012; G.add(disc);
  const rim = mesh(new THREE.TorusGeometry(2.6, 0.06, 10, 120), ctx.mat({ color: '#b58c55', roughness: 0.9 }));
  rim.rotation.x = PI / 2; rim.position.y = TOP + 0.04; G.add(rim);

  const hair = ctx.mode === 'hair';
  const kinds = hair ? (P.herbs || [P.seed]) : [P.seed];
  const N = hair ? 90 : 170;
  const sw = new Swarm(ctx, kinds, N, { jitter: 0.1 });
  const data = sw.slots.map((s) => {
    const a = R() * TAU, r = Math.sqrt(R()) * 2.3;
    const sc = ctx.fit(s.kind, hair ? 0.42 : 0.22) * (0.85 + R() * 0.3);
    const lie = s.def.lie || [0, 0, 0];
    const fresh = P.dryFrom ? new THREE.Color(P.dryFrom).offsetHSL(0, 0, (R() - 0.5) * 0.04)
      : s.base.clone().offsetHSL(hair ? 0.03 : 0, hair ? 0.1 : 0.05, hair ? 0.04 : -0.13);
    const dried = P.dryTo ? new THREE.Color(P.dryTo).offsetHSL(0, 0, (R() - 0.5) * 0.06)
      : s.base.clone().offsetHSL(hair ? -0.035 : 0, hair ? -0.14 : 0, hair ? -0.08 : 0.04);
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: TOP + 0.03 + s.def.size * sc * 0.2, rot: [lie[0] + (R() - 0.5) * 0.3, R() * TAU, lie[2] + (R() - 0.5) * 0.3], sc, fresh, dried, d: R() * 0.3 };
  });
  G.add(sw.group);
  sw.update((i, d) => { const D = data[i]; d.position.set(D.x, D.y, D.z); d.rotation.set(D.rot[0], D.rot[1], D.rot[2], 'YXZ'); d.scale.setScalar(D.sc); });

  const sun = new THREE.Group(); G.add(sun);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 20), ctx.mat({ color: '#FFD36A', toneMapped: false }, THREE.MeshBasicMaterial));
  const glowMat = new THREE.SpriteMaterial({ map: tex.dot(), color: '#FFC24A', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  ctx.disposables.push(glowMat);
  const glow = new THREE.Sprite(glowMat); glow.scale.set(2.8, 2.8, 1);
  const rays = new THREE.Group();
  const rayMat = ctx.mat({ color: '#FFC94F', toneMapped: false }, THREE.MeshBasicMaterial);
  for (let i = 0; i < 12; i++) {
    const h = new THREE.Group(); h.rotation.z = (i / 12) * TAU;
    const r = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.28, 4), rayMat); r.position.y = 0.6; h.add(r); rays.add(h);
  }
  sun.add(glow, core, rays);
  const sunLight = new THREE.PointLight('#ffbf66', 0, 9, 2); G.add(sunLight);

  const NS = 70;
  const sp = new Float32Array(NS * 3);
  const sdat = Array.from({ length: NS }, () => { const a = R() * TAU, r = Math.sqrt(R()) * 2.2; return { x: Math.cos(a) * r, z: Math.sin(a) * r, ph: R() }; });
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const shimmer = new THREE.Points(sg, ctx.mat({ size: 0.12, map: tex.dot(), color: '#fff1c8', transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }, THREE.PointsMaterial));
  G.add(shimmer);
  const c = new THREE.Color();

  return {
    group: G, cam: { ty: 1.4, h: 4.3, r: 9.4 },
    update(L, t) {
      for (let i = 0; i < N; i++) { const D = data[i]; c.copy(D.fresh).lerp(D.dried, smooth(0.08 + D.d, 0.6 + D.d, L)); sw.color(i, c); }
      const ang = lerp(2.55, 0.6, L);
      sun.position.set(Math.cos(ang) * 3.1, TOP + 2.4 + Math.sin(ang) * 1.5, -1.6);
      sun.quaternion.copy(ctx.camera.quaternion);
      rays.rotation.z = t * 0.25;
      sunLight.position.copy(sun.position);
      sunLight.intensity = 14 + Math.sin(t * 2);
      for (let i = 0; i < NS; i++) {
        const D = sdat[i]; const life = (t * 0.22 + D.ph) % 1;
        sp[i * 3] = D.x + Math.sin(life * 6 + D.ph * 9) * 0.1; sp[i * 3 + 1] = TOP + 0.1 + life * 1.8; sp[i * 3 + 2] = D.z;
      }
      sg.attributes.position.needsUpdate = true;
      shimmer.material.opacity = 0.6 * smooth(0.05, 0.3, L);
    },
  };
}

// ============================================================
// 5. PRESS wooden ghani / stone grinder / steel screw expeller
// ============================================================
function press(ctx, step) {
  return step.variant === 'expeller' ? expeller(ctx) : ghani(ctx, step.variant === 'stone');
}

function capPoints(R, n, r, thetaMax, ySquash, y0) {
  return Array.from({ length: n }, () => {
    const th = Math.acos(1 - R() * (1 - Math.cos(thetaMax))), ph = R() * TAU;
    return V3(Math.sin(th) * Math.cos(ph) * r, Math.cos(th) * r * ySquash + y0, Math.sin(th) * Math.sin(ph) * r);
  });
}

function ghani(ctx, stone) {
  const P = ctx.product, M = ctx.mats, R = rng(hash(P.id) + 53);
  const G = new THREE.Group();
  G.add(pedestal(ctx, 3.3));
  const body = stone ? M.stone : M.wood;
  const mortar = mesh(lathe(MORTAR, { n: 90, segs: 72 }), body);
  mortar.position.y = TOP; G.add(mortar);
  for (const [y, r] of [[0.24, 1.3], [1.56, 1.25]]) {
    const b = mesh(new THREE.TorusGeometry(r, 0.04, 8, 96), M.brass, { cast: false });
    b.rotation.x = PI / 2; b.position.y = TOP + y; G.add(b);
  }
  const feed = stone ? (P.herbs || [P.seed]) : [P.seed];
  const heapColor = stone ? new THREE.Color(P.paste || P.leaf) : ctx.item(P.seed).color;
  const churn = new THREE.Group(); churn.position.y = TOP; G.add(churn);
  const heap = mesh(new THREE.SphereGeometry(0.78, 40, 12, 0, TAU, 0, PI * 0.32), ctx.mat({ color: heapColor, roughness: 0.85 }));
  heap.scale.y = 0.55; heap.position.y = 0.82; churn.add(heap);
  const NH = stone ? 26 : 60;
  const hs = new Swarm(ctx, feed, NH);
  const hp = capPoints(R, NH, 0.76, PI * 0.3, 0.55, 0.84);
  hs.update((i, d, s) => { d.position.copy(hp[i]); d.rotation.set(R() * TAU, R() * TAU, R() * TAU); d.scale.setScalar(ctx.fit(s.kind, stone ? 0.3 : 0.2)); });
  churn.add(hs.group);

  const pivot = new THREE.Group(); pivot.position.y = TOP + 0.95; G.add(pivot);
  const tilt = new THREE.Group(); tilt.rotation.z = 0.3; pivot.add(tilt);
  const logMat = stone ? M.stone : M.darkWood;
  const log = mesh(new THREE.CylinderGeometry(0.2, 0.28, 3.2, 24), logMat); log.position.y = 1.6; tilt.add(log);
  const band = mesh(new THREE.TorusGeometry(0.215, 0.035, 8, 32), M.brass); band.rotation.x = PI / 2; band.position.y = 3.0; tilt.add(band);
  const topPt = V3(-Math.sin(0.3) * 3.2, Math.cos(0.3) * 3.2, 0);
  const beam = mesh(rbox(2.4, 0.16, 0.16), M.darkWood); beam.position.set(topPt.x - 1.1, topPt.y - 0.12, 0); beam.rotation.z = 0.08; pivot.add(beam);
  const weight = mesh(rbox(0.4, 0.34, 0.34), M.stone); weight.position.set(topPt.x - 2.15, topPt.y - 0.3, 0); pivot.add(weight);

  let stream = null, potOil = null, paste = null;
  const potR = (y) => (y < 0.28 ? lerp(0.3, 0.39, (y - 0.07) / 0.21) : lerp(0.39, 0.33, (y - 0.28) / 0.17));
  if (!stone) {
    // like the store's own ghani: a wooden spout pouring into a clay bowl
    const spout = mesh(new THREE.CylinderGeometry(0.06, 0.085, 0.85, 12), M.darkWood);
    spout.rotation.x = PI / 2 + 0.12; spout.position.set(0, TOP + 0.95, 1.5); G.add(spout);
    const pot = mesh(lathe(POT, { n: 64, segs: 48 }), M.clay); pot.position.set(0, TOP, 2.0); G.add(pot);
    potOil = mesh(new THREE.CircleGeometry(1, 40), M.oil, { cast: false }); potOil.rotation.x = -PI / 2; potOil.position.set(0, TOP + 0.1, 2.0); G.add(potOil);
    stream = mesh(new THREE.CylinderGeometry(0.03, 0.022, 1, 10, 1, true), M.oil, { cast: false }); stream.position.set(0, 0, 1.97); G.add(stream);
  } else {
    const sb = mesh(lathe(BOWL, { n: 48, segs: 48 }).scale(0.55, 0.7, 0.55), M.stone); sb.position.set(0, TOP, 2.1); G.add(sb);
    paste = mesh(new THREE.SphereGeometry(0.5, 32, 10, 0, TAU, 0, PI * 0.35), ctx.mat({ color: heapColor, roughness: 0.75 }));
    paste.position.set(0, TOP + 0.02, 2.1); G.add(paste);
  }
  const NF = 16;
  const fall = new Swarm(ctx, feed, NF);
  const fsc = ctx.fit(feed[0], stone ? 0.32 : 0.22);
  const fd = Array.from({ length: NF }, () => ({ x: (R() - 0.5) * 0.5, z: (R() - 0.5) * 0.5, ph: R(), r: [R() * TAU, R() * TAU, R() * TAU] }));
  G.add(fall.group);
  let acc = 0;

  return {
    group: G, cam: { ty: 2.0, h: 2.8, r: 10.6 },
    update(L, t, dt) {
      const run = smooth(0.02, 0.12, L);
      acc += dt * (0.25 + run * 0.6);
      const rot = acc + L * 4;
      pivot.rotation.y = rot; churn.rotation.y = rot * 0.5;
      const pour = smooth(0, 0.1, L) * (1 - smooth(0.7, 0.85, L));
      fall.update((i, d) => {
        if (pour < 0.02) return false;
        const D = fd[i]; const life = (t * 0.55 + D.ph) % 1;
        d.position.set(D.x, lerp(TOP + 5.4, TOP + 1.2, life * life), D.z);
        d.rotation.set(D.r[0] + t * 2, D.r[1], D.r[2]);
        d.scale.setScalar(fsc);
      });
      if (stream) {
        const flow = smooth(0.12, 0.22, L);
        const level = lerp(0.12, 0.47, smooth(0.15, 0.95, L));
        const y0 = TOP + 0.88, y1 = TOP + level;
        stream.visible = flow > 0.01;
        stream.scale.set(flow * (1 + Math.sin(t * 30) * 0.12), y0 - y1, flow * (1 + Math.cos(t * 27) * 0.12));
        stream.position.y = (y0 + y1) / 2;
        potOil.position.y = y1; potOil.scale.setScalar(potR(level));
      }
      if (paste) { const k = smooth(0.15, 0.95, L); paste.scale.set(0.3 + k * 0.7, 0.2 + k * 0.8, 0.3 + k * 0.7); }
    },
  };
}

class Helix extends THREE.Curve {
  constructor(r, len = 2.9, turns = 7) { super(); this.r = r; this.len = len; this.turns = turns; }
  getPoint(u, out = new THREE.Vector3()) {
    const a = (u * this.turns + u * u * this.turns * 0.4) * TAU;
    return out.set(-this.len / 2 + u * this.len, Math.cos(a) * this.r, Math.sin(a) * this.r);
  }
}
function helicoid(len, turns, r0, r1, nu = 420) {
  const pos = [], idx = [];
  for (let i = 0; i <= nu; i++) {
    const u = i / nu, a = (u * turns + u * u * turns * 0.4) * TAU, x = -len / 2 + u * len;
    for (const r of [r0, r1]) pos.push(x, Math.cos(a) * r, Math.sin(a) * r);
  }
  for (let i = 0; i < nu; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function expeller(ctx) {
  const P = ctx.product, M = ctx.mats, R = rng(hash(P.id) + 59);
  const G = new THREE.Group();
  G.add(pedestal(ctx, 3.3));
  const AY = TOP + 1.6;
  for (const x of [-1.25, 1.25]) {
    const l = mesh(rbox(0.42, 1.1, 1.0), M.paint); l.position.set(x, TOP + 0.55, 0); G.add(l);
    const cap = mesh(rbox(0.5, 0.08, 1.08), M.darkSteel); cap.position.set(x, TOP + 1.12, 0); G.add(cap);
  }
  const barrel = mesh(new THREE.CylinderGeometry(0.45, 0.45, 3.0, 48, 1, true), M.glass, { cast: false });
  barrel.rotation.z = PI / 2; barrel.position.y = AY; barrel.renderOrder = 10; G.add(barrel);
  for (const x of [-1.5, -0.5, 0.5, 1.5]) {
    const f = mesh(new THREE.TorusGeometry(0.46, 0.045, 10, 48), M.steel); f.rotation.y = PI / 2; f.position.set(x, AY, 0); G.add(f);
  }
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU + PI / 4;
    const bar = mesh(new THREE.CylinderGeometry(0.022, 0.022, 3.0, 8), M.steel);
    bar.rotation.z = PI / 2; bar.position.set(0, AY + Math.cos(a) * 0.46, Math.sin(a) * 0.46); G.add(bar);
  }
  const screw = new THREE.Group(); screw.position.y = AY; G.add(screw);
  const shaft = mesh(new THREE.CylinderGeometry(0.1, 0.13, 3.5, 20), M.steel); shaft.rotation.z = PI / 2; screw.add(shaft);
  screw.add(mesh(helicoid(2.9, 7, 0.1, 0.37), M.steelDS));
  screw.add(mesh(new THREE.TubeGeometry(new Helix(0.37), 520, 0.022, 6), M.steel));

  const gear = new THREE.Group(); gear.position.set(-1.85, AY, 0); G.add(gear);
  const gr = mesh(new THREE.TorusGeometry(0.55, 0.06, 10, 48), M.brass); gr.rotation.y = PI / 2; gear.add(gr);
  for (let k = 0; k < 3; k++) { const s = mesh(rbox(0.05, 1.1, 0.05), M.brass); s.rotation.x = (k / 3) * PI; gear.add(s); }
  const teeth = [];
  for (let k = 0; k < 28; k++) { const a = (k / 28) * TAU; teeth.push([rbox(0.08, 0.12, 0.08), M4([0, Math.cos(a) * 0.63, Math.sin(a) * 0.63], [a, 0, 0])]); }
  gear.add(mesh(mergeGeos(teeth), M.brass));
  gear.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 16).rotateZ(PI / 2), M.darkSteel));

  const hop = new THREE.Group(); hop.position.set(-0.9, AY + 0.45, 0); G.add(hop);
  const neck = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 24, 1, true), M.steelDS); neck.position.y = 0.1; hop.add(neck);
  const cone = mesh(new THREE.CylinderGeometry(0.78, 0.2, 0.85, 40, 1, true), M.steelDS); cone.position.y = 0.67; hop.add(cone);
  const hrim = mesh(new THREE.TorusGeometry(0.78, 0.03, 8, 64), M.steel); hrim.rotation.x = PI / 2; hrim.position.y = 1.1; hop.add(hrim);
  const heap = mesh(new THREE.SphereGeometry(0.72, 32, 10, 0, TAU, 0, PI * 0.3), ctx.mat({ color: ctx.item(P.seed).color, roughness: 0.85 }));
  heap.scale.y = 0.5; heap.position.y = 0.62; hop.add(heap);
  const hs = new Swarm(ctx, [P.seed], 40);
  const hp = capPoints(R, 40, 0.7, PI * 0.28, 0.5, 0.64);
  hs.update((i, d) => { d.position.copy(hp[i]); d.rotation.set(R() * TAU, R() * TAU, R() * TAU); d.scale.setScalar(ctx.fit(P.seed, 0.2)); });
  hop.add(hs.group);

  const trough = mesh(new THREE.CylinderGeometry(0.34, 0.34, 2.0, 32, 1, true, PI, PI), M.steelDS);
  trough.rotation.z = PI / 2; trough.position.y = TOP + 0.62; G.add(trough);
  const troughOil = mesh(new THREE.PlaneGeometry(1.96, 1), M.oil, { cast: false });
  troughOil.rotation.x = -PI / 2; G.add(troughOil);

  const bin = new THREE.Group(); bin.position.set(2.1, TOP, 0); G.add(bin);
  const bw = (w, h, dp, x, y, z) => { const o = mesh(rbox(w, h, dp), M.darkSteel); o.position.set(x, y, z); bin.add(o); };
  bw(0.7, 0.05, 0.8, 0, 0.025, 0); bw(0.7, 0.5, 0.04, 0, 0.25, 0.4); bw(0.7, 0.5, 0.04, 0, 0.25, -0.4); bw(0.04, 0.5, 0.8, 0.35, 0.25, 0); bw(0.04, 0.5, 0.8, -0.35, 0.25, 0);

  const NB = 44;
  const bs = new Swarm(ctx, [P.seed], NB);
  const bsc = ctx.fit(P.seed, 0.18);
  const bd = Array.from({ length: NB }, () => ({ ph: R(), a: R() * TAU, r: [R() * TAU, R() * TAU] }));
  const NFall = 12;
  const fs = new Swarm(ctx, [P.seed], NFall);
  const fd = Array.from({ length: NFall }, () => ({ ph: R(), x: (R() - 0.5) * 0.6, z: (R() - 0.5) * 0.6 }));
  const NK = 14;
  const cake = new Swarm(ctx, ['cake'], NK);
  const kd = Array.from({ length: NK }, (_, i) => ({ ph: i / NK, z: (R() - 0.5) * 0.4, x: (R() - 0.5) * 0.4, r: R() * TAU }));
  const ND = 20;
  const drips = new THREE.InstancedMesh(new THREE.SphereGeometry(0.034, 8, 6).scale(1, 1.6, 1), M.oil, ND);
  drips.frustumCulled = false; drips.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const dd = Array.from({ length: ND }, () => ({ x: -0.6 + R() * 1.6, z: (R() - 0.5) * 0.3, ph: R() }));
  G.add(bs.group, fs.group, cake.group, drips);
  const o = new THREE.Object3D();
  let ang = 0;

  return {
    group: G, cam: { ty: 1.9, h: 2.7, r: 10 },
    update(L, t, dt) {
      const run = smooth(0.03, 0.15, L);
      ang += dt * 2.2 * (0.15 + run);
      screw.rotation.x = -ang; gear.rotation.x = -ang;
      bs.update((i, d) => {
        if (run < 0.05) return false;
        const D = bd[i]; const life = (ang * 0.035 + D.ph) % 1;
        const a = -ang + D.a;
        d.position.set(lerp(-0.95, 1.35, life), AY + Math.cos(a) * 0.24, Math.sin(a) * 0.24);
        d.rotation.set(D.r[0] + ang, D.r[1], 0);
        d.scale.setScalar(bsc * (1 - life * 0.5));
      });
      fs.update((i, d) => {
        if (run < 0.05) return false;
        const D = fd[i]; const life = (t * 0.6 + D.ph) % 1;
        d.position.set(-0.9 + D.x * (1 - life), lerp(AY + 3.6, AY + 0.9, life * life), D.z * (1 - life));
        d.rotation.set(t * 2 + D.ph * 9, D.ph * 5, 0);
        d.scale.setScalar(bsc);
      });
      cake.update((i, d) => {
        if (run < 0.05) return false;
        const D = kd[i]; const life = (ang * 0.05 + D.ph) % 1;
        const f = smooth(0.25, 1, life);
        d.position.set(1.55 + life * 0.6 + D.x * f, lerp(AY - 0.1, TOP + 0.12, f * f), D.z * f);
        d.rotation.set(D.r, 0, PI / 2 + life * 4);
        d.scale.setScalar(1);
      });
      const level = lerp(0.04, 0.24, smooth(0.15, 0.95, L));
      const ty = TOP + 0.62 - 0.34 + level;
      troughOil.position.y = ty;
      troughOil.scale.y = 2 * Math.sqrt(Math.max(0.0001, 0.34 * 0.34 - (0.34 - level) ** 2));
      for (let i = 0; i < ND; i++) {
        const D = dd[i]; const life = (t * 1.3 + D.ph) % 1;
        o.position.set(D.x, lerp(AY - 0.42, ty, life * life), D.z);
        o.scale.setScalar(run > 0.05 ? 1 : 0); o.updateMatrix(); drips.setMatrixAt(i, o.matrix);
      }
      drips.instanceMatrix.needsUpdate = true;
    },
  };
}

// ============================================================
// 6. FILTER oil drips through three cotton layers into a jar
// ============================================================
function filter(ctx) {
  const P = ctx.product, M = ctx.mats, R = rng(hash(P.id) + 61);
  const G = new THREE.Group();
  G.add(pedestal(ctx));
  const clear = new THREE.Color(P.oil);
  const cloudy = clear.clone().lerp(new THREE.Color(ctx.mode === 'hair' ? '#4a4532' : '#8b7b62'), 0.5);
  const layers = [3.35, 2.6, 1.85].map((y) => TOP + y);
  for (const x of [-1.25, 1.25]) {
    const p = mesh(new THREE.CylinderGeometry(0.045, 0.05, 4.1, 12), M.brass); p.position.set(x, TOP + 2.05, -0.15); G.add(p);
    const fin = mesh(new THREE.SphereGeometry(0.08, 16, 12), M.brass); fin.position.set(x, TOP + 4.14, -0.15); G.add(fin);
  }
  layers.forEach((y, k) => {
    const ring = mesh(new THREE.TorusGeometry(0.92, 0.04, 8, 64), M.brass); ring.rotation.x = PI / 2; ring.position.y = y; G.add(ring);
    for (const sx of [-1, 1]) {
      const arm = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 8), M.brass);
      arm.rotation.z = PI / 2; arm.position.set(sx * 1.08, y, -0.08); G.add(arm);
    }
    const cloth = mesh(sagDisc(0.92, 0.16), M.cloth); cloth.position.y = y; G.add(cloth);
    const pool = mesh(sagDisc(0.7, 0.12), ctx.oil(cloudy.clone().lerp(clear, (k + 1) / 3.5), { opacity: 0.85 }), { cast: false });
    pool.position.y = y + 0.012; G.add(pool);
  });
  const vessel = mesh(lathe(FUNNEL, { n: 48, segs: 48 }), M.brass); vessel.position.y = TOP + 3.72; G.add(vessel);
  const vOil = mesh(new THREE.CircleGeometry(0.7, 40), ctx.oil(cloudy, { opacity: 0.95 }), { cast: false });
  vOil.rotation.x = -PI / 2; vOil.position.y = TOP + 3.72 + 0.52; G.add(vOil);

  const jar = mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.15, 48, 1, true), M.glass, { cast: false });
  jar.position.y = TOP + 0.6; jar.renderOrder = 10; G.add(jar);
  const jarBase = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.04, 48), M.glass, { cast: false }); jarBase.position.y = TOP + 0.02; jarBase.renderOrder = 10; G.add(jarBase);
  const jarRim = mesh(new THREE.TorusGeometry(0.62, 0.025, 8, 64), M.brass); jarRim.rotation.x = PI / 2; jarRim.position.y = TOP + 1.18; G.add(jarRim);
  const jarOil = mesh(new THREE.CylinderGeometry(0.59, 0.59, 1, 48).translate(0, 0.5, 0), ctx.oil(clear, { opacity: 0.88 }), { cast: false });
  jarOil.position.y = TOP + 0.04; jarOil.renderOrder = 5; G.add(jarOil);

  const ND = 44;
  const dropMat = ctx.mat({ color: '#ffffff', roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.92 }, THREE.MeshPhysicalMaterial);
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 10, 8).scale(1, 1.5, 1), dropMat, ND);
  drops.frustumCulled = false; drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const c = new THREE.Color();
  const dd = Array.from({ length: ND }, (_, i) => {
    const seg = i % 4; const a = R() * TAU, r = Math.sqrt(R()) * (seg === 0 ? 0.3 : 0.42);
    drops.setColorAt(i, c.copy(cloudy).lerp(clear, seg / 3));
    return { seg, x: Math.cos(a) * r, z: Math.sin(a) * r, ph: R(), sp: 0.9 + R() * 0.5 };
  });
  G.add(drops);
  const o = new THREE.Object3D();

  return {
    group: G, cam: { ty: 2.3, h: 3.1, r: 10.2 },
    update(L, t) {
      const act = smooth(0.04, 0.16, L) * (1 - smooth(0.93, 1, L));
      const level = lerp(0.04, 0.98, smooth(0.1, 0.95, L));
      jarOil.scale.y = level;
      const ends = [[TOP + 3.72, layers[0] - 0.1], [layers[0] - 0.16, layers[1] - 0.1], [layers[1] - 0.16, layers[2] - 0.1], [layers[2] - 0.16, TOP + 0.04 + level]];
      for (let i = 0; i < ND; i++) {
        const D = dd[i]; const life = (t * D.sp + D.ph) % 1;
        const [y0, y1] = ends[D.seg];
        o.position.set(D.x, lerp(y0, y1, life * life), D.z);
        o.scale.setScalar(act * (0.6 + 0.4 * Math.sin(life * PI)) + 1e-4);
        o.updateMatrix(); drops.setMatrixAt(i, o.matrix);
      }
      drops.instanceMatrix.needsUpdate = true;
    },
  };
}

// ============================================================
// 7. SETTLE sediment sinks in glass tanks, oil turns clear
// ============================================================
function settle(ctx) {
  const P = ctx.product, M = ctx.mats, R = rng(hash(P.id) + 67);
  const G = new THREE.Group();
  G.add(pedestal(ctx));
  const hair = ctx.mode === 'hair';
  const clear = new THREE.Color(P.oil);
  const murky = clear.clone().lerp(new THREE.Color(hair ? '#3b3a2a' : '#7d6a4c'), 0.55);
  const TH = 2.5;
  const tanks = [];
  [-1.55, 0, 1.55].forEach((x, k) => {
    const g = new THREE.Group(); g.position.set(x, TOP, k === 1 ? -0.35 : 0.25); G.add(g);
    const base = mesh(new THREE.CylinderGeometry(0.66, 0.7, 0.12, 40), M.steel); base.position.y = 0.06; g.add(base);
    const lid = mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.08, 40), M.steel); lid.position.y = TH + 0.16; g.add(lid);
    const knob = mesh(new THREE.SphereGeometry(0.07, 16, 12), M.brass); knob.position.y = TH + 0.24; g.add(knob);
    const tap = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 10), M.brass); tap.rotation.x = PI / 2; tap.position.set(0, 0.32, 0.72); g.add(tap);
    const glass = mesh(new THREE.CylinderGeometry(0.62, 0.62, TH, 48, 1, true), M.glass, { cast: false });
    glass.position.y = 0.12 + TH / 2; glass.renderOrder = 10; g.add(glass);
    const om = ctx.oil(murky.clone(), { opacity: 0.95 });
    const oil = mesh(new THREE.CylinderGeometry(0.585, 0.585, TH - 0.3, 48), om, { cast: false });
    oil.position.y = 0.12 + (TH - 0.3) / 2; oil.renderOrder = 5; g.add(oil);
    const NS = 110;
    const sed = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.024, 0), ctx.mat({ color: hair ? '#2c2a1c' : '#6b5536', roughness: 1 }), NS);
    sed.frustumCulled = false; sed.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const sd = Array.from({ length: NS }, () => {
      const a = R() * TAU, r = Math.sqrt(R()) * 0.52;
      return { x: Math.cos(a) * r, z: Math.sin(a) * r, y0: 0.22 + R() * (TH - 0.55), y1: 0.15 + R() * 0.07 * (1 - r / 0.55), d: R() * 0.25, s: 0.6 + R() * 1.2, ph: R() * TAU };
    });
    g.add(sed);
    tanks.push({ om, sed, sd, delay: k * 0.07 });
  });
  const glowMat = ctx.mat({ map: tex.dot(), color: hair ? '#E3C06A' : '#FFF3D6', transparent: true, opacity: 0, depthWrite: false, blending: hair ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false }, THREE.MeshBasicMaterial);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 4.2), glowMat);
  glow.position.set(0, TOP + 1.5, -1.3); G.add(glow);
  const NT = 60;
  const ticks = new THREE.InstancedMesh(rbox(0.05, 0.02, 0.16), ctx.mat({ color: '#ffffff', roughness: 0.4, metalness: 0.4 }), NT);
  const o = new THREE.Object3D();
  const on = new THREE.Color(ctx.theme.trim), off = new THREE.Color(ctx.theme.pedestal).offsetHSL(0, 0, hair ? 0.08 : -0.12);
  for (let i = 0; i < NT; i++) {
    const a = (i / NT) * TAU - PI / 2;
    o.position.set(Math.cos(a) * 2.92, TOP + 0.01, Math.sin(a) * 2.92); o.rotation.set(0, -a, 0); o.updateMatrix();
    ticks.setMatrixAt(i, o.matrix);
    ticks.setColorAt(i, off);
  }
  G.add(ticks);
  const c = new THREE.Color();

  return {
    group: G, cam: { ty: 1.75, h: 2.6, r: 9.8 },
    update(L, t) {
      for (const T of tanks) {
        const k = smooth(0.05 + T.delay, 0.8 + T.delay, L);
        T.om.color.copy(murky).lerp(clear, k); T.om.emissive.copy(T.om.color);
        T.om.opacity = lerp(0.96, 0.72, k);
        for (let i = 0; i < T.sd.length; i++) {
          const D = T.sd[i];
          const f = easeInOut(clamp01((k * 1.2 - D.d) / 0.9));
          o.position.set(D.x + Math.sin(t * 0.7 + D.ph) * 0.02 * (1 - f), lerp(D.y0, D.y1, f) + Math.sin(t * 0.8 + D.ph) * 0.03 * (1 - f), D.z);
          o.rotation.set(D.ph, D.ph * 2, 0); o.scale.setScalar(D.s); o.updateMatrix();
          T.sed.setMatrixAt(i, o.matrix);
        }
        T.sed.instanceMatrix.needsUpdate = true;
      }
      glowMat.opacity = (hair ? 0.5 : 0.65) * smooth(0.2, 0.9, L);
      const lit = L * NT;
      for (let i = 0; i < NT; i++) ticks.setColorAt(i, c.copy(off).lerp(on, clamp01(lit - i)));
      ticks.instanceColor.needsUpdate = true;
    },
  };
}

// ============================================================
// 8. INFUSE (hair) herbs swirl in a copper urli over a low flame
// ============================================================
function infuse(ctx) {
  const P = ctx.product, M = ctx.mats, R = rng(hash(P.id) + 71);
  const G = new THREE.Group();
  G.add(pedestal(ctx));
  const VY = TOP + 0.95;
  const ringS = mesh(new THREE.TorusGeometry(1.15, 0.05, 8, 48), M.iron); ringS.rotation.x = PI / 2; ringS.position.y = VY + 0.05; G.add(ringS);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU + 0.5;
    const leg = mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.95, 8), M.iron); leg.position.set(Math.cos(a) * 1.15, TOP + 0.5, Math.sin(a) * 1.15); G.add(leg);
  }
  const burner = mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.22, 24), M.iron); burner.position.y = TOP + 0.11; G.add(burner);
  const flameMat = ctx.mat({ color: new THREE.Color('#ff8a2a').multiplyScalar(2.6), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }, THREE.MeshBasicMaterial);
  const innerMat = ctx.mat({ color: new THREE.Color('#ffd36a').multiplyScalar(3.2), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }, THREE.MeshBasicMaterial);
  const flames = [];
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * TAU;
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.42, 10, 1, true), flameMat);
    f.position.set(Math.cos(a) * 0.24, TOP + 0.43, Math.sin(a) * 0.24); G.add(f); flames.push(f);
    const fi = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.22, 8, 1, true), innerMat);
    fi.position.set(Math.cos(a) * 0.24, TOP + 0.33, Math.sin(a) * 0.24); G.add(fi); flames.push(fi);
  }
  const fire = new THREE.PointLight('#ff8a3d', 6, 4, 2); fire.position.set(0, TOP + 0.55, 0); G.add(fire);
  const urli = mesh(lathe(URLI, { n: 80, segs: 64 }), M.copper); urli.position.y = VY; G.add(urli);
  for (const sx of [-1, 1]) {
    const h = mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 24), M.copper); h.rotation.x = PI / 2; h.position.set(sx * 1.92, VY + 0.79, 0); G.add(h);
  }
  const SR = 1.52, SY = VY + 0.6;
  const sGeo = new THREE.RingGeometry(0.001, SR, 64, 14);
  const sp = sGeo.attributes.position;
  const bx = new Float32Array(sp.count), bz = new Float32Array(sp.count);
  for (let i = 0; i < sp.count; i++) { bx[i] = sp.getX(i); bz[i] = -sp.getY(i); sp.setXYZ(i, bx[i], 0, bz[i]); }
  sGeo.computeVertexNormals();
  const baseCol = new THREE.Color(P.base || P.oil), oilCol = new THREE.Color(P.oil);
  const sMat = ctx.oil(baseCol.clone(), { opacity: 0.96 });
  const surf = mesh(sGeo, sMat, { cast: false }); surf.position.y = SY; G.add(surf);

  const kinds = P.herbs || [P.seed];
  const NH = 30;
  const herbs = new Swarm(ctx, kinds, NH);
  const hd = herbs.slots.map((s) => {
    const r = 0.22 + Math.sqrt(R()) * 1.12;
    return { r, a: R() * TAU, sp: (0.35 + R() * 0.3) / (0.5 + r), s: ctx.fit(s.kind, 0.36) * (0.8 + R() * 0.4), lie: s.def.lie || [0, 0, 0], ph: R() * TAU };
  });
  G.add(herbs.group);
  const NB = 36;
  const bub = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 10, 8), ctx.mat({ color: '#fff8e0', roughness: 0.05, transparent: true, opacity: 0.55, clearcoat: 1 }, THREE.MeshPhysicalMaterial), NB);
  bub.frustumCulled = false; bub.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const bd = Array.from({ length: NB }, () => ({ ph: R(), sp: 0.6 + R() * 0.6, s: 0.5 + R() }));
  G.add(bub);
  const NSt = 80;
  const stPos = new Float32Array(NSt * 3), stCol = new Float32Array(NSt * 3);
  const stG = new THREE.BufferGeometry();
  stG.setAttribute('position', new THREE.BufferAttribute(stPos, 3)); stG.setAttribute('color', new THREE.BufferAttribute(stCol, 3));
  const steam = new THREE.Points(stG, ctx.mat({ size: 0.55, map: tex.dot(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 }, THREE.PointsMaterial));
  const std = Array.from({ length: NSt }, () => { const a = R() * TAU, r = Math.sqrt(R()) * 1.2; return { x: Math.cos(a) * r, z: Math.sin(a) * r, ph: R(), w: R() * TAU }; });
  G.add(steam);
  const ladle = new THREE.Group(); ladle.position.y = SY; G.add(ladle);
  const arm = new THREE.Group(); arm.position.x = 0.85; arm.rotation.z = -0.45; ladle.add(arm);
  const handle = mesh(new THREE.CylinderGeometry(0.03, 0.045, 2.4, 10), M.wood); handle.position.y = 1.15; arm.add(handle);
  const scoop = mesh(new THREE.SphereGeometry(0.17, 16, 8, 0, TAU, PI / 2, PI / 2), ctx.mat({ color: '#ffffff', map: tex.wood(), roughness: 0.75, side: THREE.DoubleSide }));
  scoop.position.y = 0.02; arm.add(scoop);
  const o = new THREE.Object3D();
  const hash01 = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  let swirl = 0, frame = 0;

  return {
    group: G, cam: { ty: 1.75, h: 3.3, r: 9.6 },
    update(L, t, dt) {
      const k = smooth(0.08, 0.9, L);
      const heat = 0.55 + 0.45 * smooth(0.02, 0.2, L);
      sMat.color.copy(baseCol).lerp(oilCol, k); sMat.emissive.copy(sMat.color);
      if ((frame++ & 1) === 0) {
        for (let i = 0; i < sp.count; i++) {
          const x = bx[i], z = bz[i], r = Math.hypot(x, z);
          sp.setY(i, (Math.sin(r * 7 - t * 2.4) * 0.012 + Math.sin(x * 3 + t * 1.3) * 0.006) * (1 - (r / SR) ** 4));
        }
        sp.needsUpdate = true; sGeo.computeVertexNormals();
      }
      swirl += dt * (0.5 + heat * 0.6);
      herbs.update((i, d) => {
        const D = hd[i]; const a = D.a + swirl * D.sp;
        d.position.set(Math.cos(a) * D.r, SY + 0.03 + Math.sin(t * 2 + D.ph) * 0.015, Math.sin(a) * D.r);
        d.rotation.set(D.lie[0] + Math.sin(t + D.ph) * 0.15, -a, D.lie[2], 'YXZ');
        d.scale.setScalar(D.s * (1 - k * 0.2));
      });
      for (let i = 0; i < NB; i++) {
        const D = bd[i]; const ct = t * D.sp + D.ph; const life = ct % 1; const cyc = Math.floor(ct);
        const a = hash01(i * 13.1 + cyc) * TAU, r = Math.sqrt(hash01(i * 7.7 + cyc * 3.3)) * 1.35;
        const s = Math.sin(life * PI) * D.s * heat;
        o.position.set(Math.cos(a) * r, SY + s * 0.02, Math.sin(a) * r);
        o.scale.setScalar(s + 1e-4); o.updateMatrix(); bub.setMatrixAt(i, o.matrix);
      }
      bub.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NSt; i++) {
        const D = std[i]; const life = (t * 0.18 + D.ph) % 1;
        stPos[i * 3] = D.x + Math.sin(life * 4 + D.w) * 0.3 * life;
        stPos[i * 3 + 1] = SY + 0.1 + life * 2.6;
        stPos[i * 3 + 2] = D.z + Math.cos(life * 3 + D.w) * 0.3 * life;
        const f = Math.sin(life * PI) * 0.32 * heat;
        stCol[i * 3] = f; stCol[i * 3 + 1] = f * 0.97; stCol[i * 3 + 2] = f * 0.9;
      }
      stG.attributes.position.needsUpdate = true; stG.attributes.color.needsUpdate = true;
      ladle.rotation.y = -swirl * 0.5;
      for (let i = 0; i < flames.length; i++) {
        const f = flames[i];
        f.scale.y = (1 + Math.sin(t * 19 + i * 1.7) * 0.18 + Math.sin(t * 31 + i) * 0.08) * heat;
        f.scale.x = f.scale.z = 1 + Math.sin(t * 23 + i) * 0.08;
      }
      fire.intensity = (5 + Math.sin(t * 17) + Math.sin(t * 7) * 0.5) * heat;
    },
  };
}

// ============================================================
// 9. BOTTLE conveyor, filler nozzle, bottles fill and get capped
// ============================================================
/** Realistic product bottle (shared with the showcase): refracting glass, oil, foil label, knurled cap. */
function makeBottle(ctx, { scale = 1, clip = false } = {}) {
  if (!ctx._kit) { ctx._kit = bottleKit(ctx.product, ctx.mode, { cheap: ctx.cheap, bright: ctx.mode !== 'hair' }); ctx.disposables.push(ctx._kit); }
  const b = ctx._kit.bottle({ clip });
  const g = new THREE.Group();
  b.group.scale.setScalar(scale);
  g.add(b.group);
  return { group: g, lm: b.liquidMat, plane: b.plane, cap: b.cap, capRest: b.capRest, scale, liquid: b.liquid, top: b.fill };
}

function bottle(ctx) {
  const M = ctx.mats;
  const G = new THREE.Group();
  G.add(pedestal(ctx, 3.4));
  const BY = TOP + 0.92;
  const beltTex = tex.belt();
  const belt = mesh(rbox(7.2, 0.1, 0.95), [M.darkSteel, M.darkSteel, M.rubber, M.darkSteel, M.darkSteel, M.darkSteel]);
  belt.position.y = BY - 0.05; G.add(belt);
  for (const z of [-0.5, 0.5]) { const r = mesh(rbox(7.2, 0.1, 0.05), M.steel); r.position.set(0, BY + 0.02, z); G.add(r); }
  for (const x of [-2.7, 2.7]) for (const z of [-0.38, 0.38]) {
    const l = mesh(new THREE.CylinderGeometry(0.05, 0.06, BY - TOP - 0.1, 10), M.darkSteel); l.position.set(x, (BY - 0.1 + TOP) / 2, z); G.add(l);
  }
  for (const x of [-3.6, 3.6]) { const r = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.95, 20), M.steel); r.rotation.x = PI / 2; r.position.set(x, BY - 0.05, 0); G.add(r); }
  const LIFT = 0.42; // room for the tall 1 L bottle under the filler
  const colm = mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.0 + LIFT, 20), M.steel); colm.position.set(0, TOP + (3.0 + LIFT) / 2, -1.35); G.add(colm);
  const arm = mesh(rbox(0.22, 0.2, 1.45), M.paint); arm.position.set(0, TOP + 2.9 + LIFT, -0.65); G.add(arm);
  const tank = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.75, 32), M.paint); tank.position.set(0, TOP + 3.4 + LIFT, -1.05); G.add(tank);
  for (const y of [-0.36, 0.36]) { const r = mesh(new THREE.TorusGeometry(0.425, 0.025, 8, 48), M.steel); r.rotation.x = PI / 2; r.position.set(0, TOP + 3.4 + LIFT + y, -1.05); G.add(r); }
  const tankWin = mesh(new THREE.CylinderGeometry(0.428, 0.428, 0.5, 32, 1, true, -0.45, 0.9), ctx.oil(ctx.product.oil, { opacity: 0.95 }), { cast: false });
  tankWin.position.set(0, TOP + 3.4 + LIFT, -1.05); G.add(tankWin);
  const nozzle = mesh(new THREE.ConeGeometry(0.1, 0.32, 16), M.steel); nozzle.rotation.x = PI; nozzle.position.set(0, TOP + 2.63 + LIFT, 0); G.add(nozzle);
  const NZ = TOP + 2.47 + LIFT;
  const stream = mesh(new THREE.CylinderGeometry(0.025, 0.02, 1, 10, 1, true), M.oil, { cast: false }); G.add(stream);

  const SPC = 1.5;
  const bottles = [];
  for (let k = -5; k <= 7; k++) {
    const b = makeBottle(ctx, { clip: true });
    b.k = k; b.group.position.set(0, BY, 0); G.add(b.group); bottles.push(b);
  }
  return {
    group: G, cam: { ty: 2.0, h: 2.2, r: 10.2 },
    update(L) {
      const s = lerp(-0.35, 4.85, L);
      const fl = Math.floor(s);
      const sEff = fl + easeInOut(smooth(0.5, 1.0, s - fl));
      beltTex.offset.x = (sEff * SPC / 7.2) * 10;
      let streamTo = null;
      for (const b of bottles) {
        const x = (b.k - sEff) * SPC;
        b.group.visible = Math.abs(x) < 3.55;
        b.group.position.x = x;
        const rel = s - b.k;
        const fill = smooth(0.08, 0.45, rel);
        const level = BY + lerp(0.035, b.top, fill);
        b.plane.constant = level;
        b.liquid.visible = fill > 0.01;
        const capK = smooth(0.45, 0.6, rel);
        b.cap.visible = capK > 0.01;
        b.cap.position.y = b.capRest + (1 - easeOut(capK)) * 1.0;
        if (rel > 0.08 && rel < 0.45) streamTo = level;
      }
      stream.visible = streamTo !== null;
      if (streamTo !== null) { stream.scale.set(1, NZ - streamTo, 1); stream.position.set(0, (NZ + streamTo) / 2, 0); }
    },
  };
}

// ============================================================
// 10. FINAL hero bottle on a glowing pedestal, produce orbits it
// ============================================================
function final(ctx) {
  const P = ctx.product, R = rng(hash(P.id) + 83);
  const G = new THREE.Group();
  G.add(pedestal(ctx, 3.0));
  const hair = ctx.mode === 'hair';
  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.03, 8, 160), ctx.mat({ color: new THREE.Color(ctx.theme.trim).multiplyScalar(2.4), toneMapped: false }, THREE.MeshBasicMaterial));
  glowRing.rotation.x = PI / 2; glowRing.position.y = TOP + 0.01; G.add(glowRing);
  const b = makeBottle(ctx, { scale: ctx.mode === 'hair' ? 1.75 : 1.6 });
  b.group.position.y = TOP; G.add(b.group);
  const haloMat = ctx.mat({ color: new THREE.Color(ctx.theme.trim).multiplyScalar(1.8), toneMapped: false, transparent: true, opacity: 0.85 }, THREE.MeshBasicMaterial);
  const halos = [2.15, 2.5].map((r, i) => {
    const h = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 8, 200), haloMat);
    h.position.set(0, TOP + 1.35, -0.4); h.rotation.set(0.2 * i, 0.3 - i * 0.6, 0); G.add(h); return h;
  });
  const spriteMat = new THREE.SpriteMaterial({ map: tex.dot(), color: hair ? '#E3C06A' : P.oil, transparent: true, opacity: hair ? 0.55 : 0.7, depthWrite: false, blending: hair ? THREE.AdditiveBlending : THREE.NormalBlending });
  ctx.disposables.push(spriteMat);
  const glow = new THREE.Sprite(spriteMat); glow.scale.set(6, 6, 1); glow.position.set(0, TOP + 1.4, -1.2); G.add(glow);
  const kinds = P.herbs || [P.seed, P.pod].filter(Boolean);
  const NO = 26;
  const orb = new Swarm(ctx, kinds, NO);
  const od = orb.slots.map((s, i) => ({ a: (i / NO) * TAU, r: 2.35 + R() * 0.55, y: (R() - 0.5) * 0.5, s: ctx.fit(s.kind, 0.32) * (0.8 + R() * 0.4), sp: R() * TAU }));
  G.add(orb.group);
  const NSp = 90;
  const spP = new Float32Array(NSp * 3);
  for (let i = 0; i < NSp; i++) { const a = R() * TAU, r = 1 + R() * 2.4; spP[i * 3] = Math.cos(a) * r; spP[i * 3 + 1] = TOP + 0.3 + R() * 3.2; spP[i * 3 + 2] = Math.sin(a) * r; }
  const spG = new THREE.BufferGeometry(); spG.setAttribute('position', new THREE.BufferAttribute(spP, 3));
  const sparkMat = ctx.mat({ size: 0.09, map: tex.dot(), color: ctx.theme.trim, transparent: true, opacity: 0.9, depthWrite: false, blending: hair ? THREE.AdditiveBlending : THREE.NormalBlending }, THREE.PointsMaterial);
  const sparks = new THREE.Points(spG, sparkMat); G.add(sparks);

  return {
    group: G, cam: { ty: 1.85, h: 1.5, r: 8.8 },
    update(L, t) {
      const intro = smooth(0, 0.55, L);
      b.group.rotation.y = Math.sin(t * 0.45) * 0.45 - (1 - intro) * 2.6;
      b.group.scale.setScalar(lerp(0.8, 1, easeOutBack(intro)));
      b.group.position.y = TOP + Math.sin(t * 1.1) * 0.03;
      halos[0].rotation.z = t * 0.2; halos[1].rotation.z = -t * 0.15;
      orb.update((i, d) => {
        const D = od[i]; const a = D.a + t * 0.25;
        d.position.set(Math.cos(a) * D.r, TOP + 1.45 + D.y - Math.sin(a) * D.r * 0.32, Math.sin(a) * D.r * 0.75 - 0.3);
        d.rotation.set(t * 0.5 + D.sp, t * 0.3 + D.sp, 0);
        d.scale.setScalar(D.s * intro);
      });
      sparks.rotation.y = t * 0.05;
      sparkMat.opacity = 0.5 + 0.4 * Math.sin(t * 2.2);
    },
  };
}

const BUILDERS = { grow, harvest, crack, clean, dry, press, filter, settle, infuse, bottle, final };
export function buildStation(step, ctx) {
  return (BUILDERS[step.type] || final)(ctx, step);
}
