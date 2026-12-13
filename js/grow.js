import * as THREE from 'three';
import {
  TAU, clamp01, lerp, smooth, easeInOut, easeOut, easeIn, rng, hash, V3, quatFromDir,
  leafGeo, flowerGeo, mergeGeos, M4, tex, Swarm, growTube,
} from './util3d.js';
import { TOP, mesh, pedestal, makeSun } from './parts.js';

const PI = Math.PI;
const SOIL_H = 1.15;  // depth of the earth block
const RAD = 2.15;     // radius of the earth block
const UP = new THREE.Vector3(0, 1, 0);

/**
 * GROW — one stand that covers five scroll steps:
 *   T 0..1 seed (the ingredient spins with scroll, then becomes a seed)
 *   T 1..2 sprout (seed sinks into the earth, roots go down, shoot comes up, rain)
 *   T 2..3 grow (stems, branches, leaves; sun)
 *   T 3..4 bloom (flowers, then pods / fruit / bulb)
 *   T 4..5 harvest (uprooted, or produce lifts off the plant)
 * The earth is a cylinder with its front quarter cut away so you can see underground.
 */
export function grow(ctx) {
  const P = ctx.product, M = ctx.mats, C = P.grow, R = rng(hash(P.id) + 97);
  const form = C.form, H = C.H;
  const palm = form === 'palm', onion = form === 'onion';
  const underground = C.fruit?.mode === 'underground';
  const G = new THREE.Group();
  G.add(pedestal(ctx, 3.2));
  const S = TOP + SOIL_H;           // soil surface height
  const o = new THREE.Object3D();
  const tmp = new THREE.Vector3(), tq = new THREE.Quaternion();

  // ── earth block with a cut-away wedge ────────────────────
  const strata = tex.strata();
  const sideTex = strata.clone(); sideTex.repeat.set(5, 1); sideTex.needsUpdate = true; ctx.disposables.push(sideTex);
  const sideMat = ctx.mat({ color: '#ffffff', map: sideTex, roughness: 1 });
  const faceMat = ctx.mat({ color: '#ffffff', map: strata, roughness: 1 });
  const earth = mesh(new THREE.CylinderGeometry(RAD, RAD, SOIL_H, 72, 1, false, PI / 4, PI * 1.5), [sideMat, M.soil, sideMat]);
  earth.position.y = TOP + SOIL_H / 2; G.add(earth);
  for (const s of [1, -1]) {
    const f = mesh(new THREE.PlaneGeometry(RAD, SOIL_H), faceMat);
    f.rotation.y = -s * PI / 4;
    f.position.set(s * Math.SQRT1_2 * RAD / 2, TOP + SOIL_H / 2, Math.SQRT1_2 * RAD / 2);
    G.add(f);
  }
  const wedge = mesh(new THREE.CylinderGeometry(RAD, RAD, SOIL_H, 24, 1, false, -PI / 4, PI / 2), M.soilGlass, { cast: false, receive: false });
  wedge.position.y = TOP + SOIL_H / 2; wedge.renderOrder = 8; G.add(wedge);
  const pebbles = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), ctx.mat({ color: '#ffffff', roughness: 0.85, flatShading: true }), 40);
  const pc = new THREE.Color();
  for (let i = 0; i < 40; i++) {
    const th = PI / 4 + 0.15 + R() * (PI * 1.5 - 0.3), r = 0.45 + R() * (RAD - 0.65);
    o.position.set(Math.sin(th) * r, S + 0.01, Math.cos(th) * r);
    o.rotation.set(R() * TAU, R() * TAU, R() * TAU);
    o.scale.set(0.04 + R() * 0.06, 0.025 + R() * 0.03, 0.04 + R() * 0.05);
    o.updateMatrix(); pebbles.setMatrixAt(i, o.matrix);
    pebbles.setColorAt(i, pc.set(['#8d857a', '#6f665c', '#a2917a', '#5a4a3a'][i % 4]));
  }
  pebbles.castShadow = true; G.add(pebbles);

  // everything that belongs to the plant lives in `plant` (so it can be uprooted)
  const plant = new THREE.Group(); G.add(plant);
  const Z0 = palm ? 0.2 : 0.32;
  const SEED = V3(0, palm ? S + 0.1 : S - 0.36, Z0);
  const BASE = V3(0, S, Z0);

  const itemMesh = (kind) => {
    const d = ctx.item(kind);
    return mesh(d.geo, ctx.mat({ color: d.color, map: d.map || null, roughness: d.rough ?? 0.6, side: d.side || THREE.FrontSide, flatShading: !!d.flat }));
  };

  // ── the hero ingredient + the seed ───────────────────────
  const HP = V3(0, S + 1.5, Z0);
  const heroG = new THREE.Group(); G.add(heroG);
  const hero = itemMesh(C.hero); heroG.add(hero);
  hero.rotation.z = ['peanutPod', 'silique', 'capsule', 'sunflower', 'almondShell', 'almond', 'rosemary'].includes(C.hero) ? 0.95 : 0.25;
  const heroS = ctx.fit(C.hero, palm ? 1.3 : 1.55);
  const haloMat = new THREE.SpriteMaterial({ map: tex.dot(), color: P.oil, transparent: true, opacity: 0.5, depthWrite: false, blending: ctx.mode === 'hair' ? THREE.AdditiveBlending : THREE.NormalBlending });
  ctx.disposables.push(haloMat);
  const halo = new THREE.Sprite(haloMat); halo.scale.set(3.4, 3.4, 1); G.add(halo);
  const seed = itemMesh(C.sow); plant.add(seed);
  const seedS = ctx.fit(C.sow, palm ? 0.95 : 0.3);
  const SURF = V3(0, S + (palm ? 0.1 : 0.06), Z0);

  // soil puff when the seed lands
  const NP = 22;
  const puff = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 6, 5), ctx.mat({ color: '#5a3a22', roughness: 1 }), NP);
  puff.frustumCulled = false; puff.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const pd = Array.from({ length: NP }, () => { const a = R() * TAU; return { d: V3(Math.cos(a), 0.8 + R(), Math.sin(a)).multiplyScalar(0.25 + R() * 0.35), s: 0.6 + R() }; });
  G.add(puff);

  // ── roots ────────────────────────────────────────────────
  const rootMat = ctx.mat({ color: '#E9DDC2', roughness: 0.75, emissive: '#3a2a12', emissiveIntensity: 0.3 });
  const roots = [];
  const addRoot = (pts, r0, r1, t0, t1) => {
    const g = growTube(pts, r0, r1, 26, 5);
    const m = mesh(g.geo, rootMat, { cast: false }); m.frustumCulled = false; plant.add(m);
    roots.push({ g, t0, t1 });
  };
  const keepIn = (v) => { const r = Math.hypot(v.x, v.z); if (r > RAD - 0.25) { v.x *= (RAD - 0.25) / r; v.z *= (RAD - 0.25) / r; } v.y = Math.max(TOP + 0.12, Math.min(S - 0.05, v.y)); return v; };
  const rootFrom = onion ? V3(0, S - 0.36, Z0) : SEED.clone();
  if (C.fibrous || palm || onion) {
    for (let i = 0; i < 16; i++) {
      const phi = (R() - 0.5) * 2.6;
      const dir = V3(Math.sin(phi) * 0.55, -1, Math.cos(phi) * 0.55 + 0.15).normalize();
      const len = (palm ? 0.95 : 0.55) + R() * 0.45;
      const pts = [rootFrom.clone()]; let q = rootFrom.clone();
      for (let k = 1; k <= 4; k++) { q = q.clone().addScaledVector(dir, len / 4).add(V3((R() - 0.5) * 0.12, 0, (R() - 0.5) * 0.12)); pts.push(keepIn(q)); }
      const t0 = 1.35 + R() * 0.3;
      addRoot(pts, palm ? 0.03 : 0.016, 0.005, t0, t0 + 0.9 + R() * 0.5);
    }
  } else {
    const tap = [SEED.clone()]; let q = SEED.clone();
    for (let k = 1; k <= 5; k++) { q = q.clone().add(V3((R() - 0.5) * 0.1, -(SOIL_H - 0.6) / 5, 0.03 + (R() - 0.5) * 0.05)); tap.push(keepIn(q)); }
    addRoot(tap, 0.034, 0.008, 1.38, 2.05);
    const tapCurve = new THREE.CatmullRomCurve3(tap);
    for (let i = 0; i < 9; i++) {
      const u = 0.12 + (i / 9) * 0.75;
      const st = tapCurve.getPointAt(u);
      const phi = (R() - 0.5) * 2.8;
      const dir = V3(Math.sin(phi), -0.35 - R() * 0.35, Math.cos(phi)).normalize();
      const len = (0.45 + R() * 0.5) * (1 - u * 0.4);
      const pts = [st.clone()]; let w = st.clone();
      for (let k = 1; k <= 3; k++) { w = w.clone().addScaledVector(dir, len / 3).add(V3((R() - 0.5) * 0.1, (R() - 0.6) * 0.08, (R() - 0.5) * 0.1)); pts.push(keepIn(w)); }
      const t0 = 1.6 + u * 0.5 + R() * 0.1;
      addRoot(pts, 0.017, 0.005, t0, t0 + 0.8);
      const lc = new THREE.CatmullRomCurve3(pts);
      for (let j = 0; j < 2; j++) {
        const s0 = lc.getPointAt(0.4 + j * 0.3);
        const d2 = dir.clone().applyAxisAngle(UP, (R() - 0.5) * 1.6).setY(-0.5).normalize();
        addRoot([s0, keepIn(s0.clone().addScaledVector(d2, 0.15)), keepIn(s0.clone().addScaledVector(d2, 0.3).add(V3(0, -0.05, 0)))], 0.009, 0.003, t0 + 0.4, t0 + 1.0);
      }
    }
  }

  // ── growth timing ────────────────────────────────────────
  const growG = (T) => (T < 1.5 ? 0 : T < 2 ? 0.12 * smooth(1.5, 2, T) : Math.min(1, 0.12 + 0.88 * clamp01((T - 2) / 0.95)));
  const mainFrac = (uS) => (g) => (g <= 0.12 ? (g / 0.12) * (uS + 0.06) : uS + 0.06 + (1 - uS - 0.06) * clamp01((g - 0.12) / 0.55));
  const gAt = (uS, u) => (u <= uS + 0.06 ? (0.12 * u) / (uS + 0.06) : 0.12 + (0.55 * (u - uS - 0.06)) / (1 - uS - 0.06));

  // ── stems & branches ─────────────────────────────────────
  const branches = [];
  const woodMat = ctx.mat({ color: '#6b4a32', roughness: 0.85 });
  const addBranch = (pts, r0, r1, t0, t1, opt = {}) => {
    const g = growTube(pts, r0, r1, opt.seg || 22, 6);
    const m = mesh(g.geo, opt.mat || M.stem); m.frustumCulled = false; plant.add(m);
    const b = { g, curve: g.curve, t0, t1, frac: 0, leafFrom: 0.2, leafTo: 0.97, ...opt };
    branches.push(b);
    return b;
  };
  const depth = BASE.y - SEED.y;
  let main = null, head = null, crown = null, bulb = null;

  if (form === 'bush') {
    main = addBranch([SEED, SEED.clone().lerp(BASE, 0.5).add(V3(0.02, 0, 0)), BASE.clone().add(V3(0, 0.1, 0))], 0.022, 0.02, 0, 0.14, { noLeaves: true });
    main.fracFn = (g) => clamp01(g / 0.14);
    const n = C.stems || 7;
    const [ta, tb] = C.tilt || [0.4, 0.9];
    for (let i = 0; i < n; i++) {
      const phi = (i / n) * TAU + R() * 0.5;
      const tilt = ta + R() * (tb - ta);
      const len = H * (0.75 + R() * 0.35);
      const dir = V3(Math.sin(phi) * Math.sin(tilt), Math.cos(tilt), Math.cos(phi) * Math.sin(tilt));
      const b0 = BASE.clone().add(V3(0, 0.08, 0));
      const mid = b0.clone().addScaledVector(dir, len * 0.5).add(V3(0, len * 0.08, 0));
      const end = b0.clone().addScaledVector(dir, len).add(V3(0, (underground ? 0.04 : 0.12) * len, 0));
      const t0 = 0.14 + i * 0.035;
      addBranch([b0, mid, end], 0.018, 0.007, t0, Math.min(1, t0 + 0.5), { tip: true, leafFrom: 0.18 });
    }
  } else if (form === 'tall') {
    const top = BASE.clone().add(V3((R() - 0.5) * 0.15, H, (R() - 0.5) * 0.1));
    const uS = depth / (depth + H);
    main = addBranch([SEED, BASE, BASE.clone().lerp(top, 0.5).add(V3(0.05, 0, 0)), top], 0.032, 0.01, 0, 1, { seg: 32, tip: true, leafFrom: uS + 0.05, leafTo: 0.75, leafBig: 1.5 });
    main.fracFn = mainFrac(uS);
    const nb = C.branches || 4;
    for (let i = 0; i < nb; i++) {
      const u = 0.45 + (i / nb) * 0.38;
      const st = main.curve.getPointAt(u);
      const phi = (i / nb) * TAU + R();
      const tilt = 0.45 + R() * 0.3;
      const len = H * (0.28 + R() * 0.14) * (1 - (u - 0.45));
      const dir = V3(Math.sin(phi) * Math.sin(tilt), Math.cos(tilt), Math.cos(phi) * Math.sin(tilt));
      const t0 = gAt(uS, u) + 0.02;
      addBranch([st, st.clone().addScaledVector(dir, len * 0.5).add(V3(0, len * 0.06, 0)), st.clone().addScaledVector(dir, len)], 0.015, 0.006, t0, Math.min(1, t0 + 0.3), { tip: true, leafFrom: 0.25 });
    }
  } else if (form === 'tree') {
    const trunkTop = BASE.clone().add(V3(0.05, H * 0.42, -0.03));
    const uS = depth / (depth + H * 0.42);
    main = addBranch([SEED, BASE, BASE.clone().lerp(trunkTop, 0.5).add(V3(-0.04, 0, 0)), trunkTop], 0.075, 0.045, 0, 1, { mat: woodMat, seg: 26, noLeaves: true });
    main.fracFn = (g) => mainFrac(uS)(g * 1.25);
    for (let i = 0; i < 4; i++) {
      const phi = (i / 4) * TAU + R() * 0.4;
      const tilt = 0.55 + R() * 0.3;
      const len = H * (0.42 + R() * 0.12);
      const dir = V3(Math.sin(phi) * Math.sin(tilt), Math.cos(tilt), Math.cos(phi) * Math.sin(tilt));
      const t0 = 0.5 + i * 0.03;
      const b = addBranch([trunkTop, trunkTop.clone().addScaledVector(dir, len * 0.5).add(V3(0, 0.1, 0)), trunkTop.clone().addScaledVector(dir, len)], 0.042, 0.014, t0, t0 + 0.3, { mat: woodMat, leafFrom: 0.35, tip: true });
      for (let j = 0; j < 2; j++) {
        const u = 0.45 + j * 0.25;
        const st = b.curve.getPointAt(u);
        const d2 = dir.clone().applyAxisAngle(UP, (j ? 1 : -1) * (0.7 + R() * 0.4)); d2.y += 0.35; d2.normalize();
        const l2 = H * 0.22;
        addBranch([st, st.clone().addScaledVector(d2, l2 * 0.5), st.clone().addScaledVector(d2, l2)], 0.018, 0.007, t0 + 0.15 + j * 0.05, t0 + 0.45 + j * 0.05, { mat: woodMat, leafFrom: 0.1, tip: true });
      }
    }
  } else if (form === 'sunflower') {
    const top = BASE.clone().add(V3(0.08, H, -0.05));
    const uS = depth / (depth + H);
    main = addBranch([SEED, BASE, BASE.clone().lerp(top, 0.5).add(V3(-0.06, 0, 0.05)), top], 0.058, 0.035, 0, 1, { seg: 32, leafFrom: uS + 0.12, leafTo: 0.85, leafBig: 2.2, leafEvery: 0.09 });
    main.fracFn = mainFrac(uS);
    head = new THREE.Group(); plant.add(head);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.14, 40), [ctx.mat({ color: '#6f8f3a', roughness: 0.7 }), ctx.mat({ color: '#ffffff', map: tex.disc(), roughness: 0.9 }), ctx.mat({ color: '#6f8f3a', roughness: 0.7 })]);
    disc.castShadow = true; head.add(disc);
    const petals = new THREE.InstancedMesh(leafGeo(0.36, 0.085, 0.04, 0.2), ctx.mat({ color: '#F4B81F', roughness: 0.55, side: THREE.DoubleSide }), 44);
    let pi = 0;
    for (let ring = 0; ring < 2; ring++) for (let q = 0; q < 22; q++) {
      const a = (q / 22) * TAU + ring * 0.14;
      o.position.set(Math.cos(a) * 0.4, 0.05 - ring * 0.02, Math.sin(a) * 0.4);
      o.quaternion.setFromEuler(new THREE.Euler(0.15 + ring * 0.25 - PI / 2, -a - PI / 2, 0, 'YXZ'));
      o.scale.setScalar(1 - ring * 0.12); o.updateMatrix(); petals.setMatrixAt(pi++, o.matrix);
    }
    petals.castShadow = true; head.add(petals);
    head.userData.petals = petals;
  } else if (palm) {
    const top = BASE.clone().add(V3(0.3, H, -0.25));
    const trunkMat = ctx.mat({ color: '#ffffff', map: tex.rings(), roughness: 0.9 });
    main = addBranch([SEED.clone().add(V3(0, 0.3, 0)), BASE.clone().add(V3(0.05, H * 0.3, 0)), BASE.clone().add(V3(0.25, H * 0.65, -0.1)), top], 0.2, 0.13, 0.1, 0.75, { mat: trunkMat, seg: 30, noLeaves: true });
    crown = new THREE.Group(); plant.add(crown);
    const frondTex = tex.frond();
    const fMat = ctx.mat({ color: '#ffffff', map: frondTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 });
    const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: frondTex, alphaTest: 0.5 });
    ctx.disposables.push(depthMat);
    const fg = new THREE.PlaneGeometry(1, 1, 1, 20);
    const fp = fg.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const u = fp.getX(i), v = fp.getY(i) + 0.5;
      fp.setXYZ(i, v * 2.7, -v * v * 1.35 + Math.sin(v * PI) * 0.4, u * Math.sin(PI * Math.min(1, v * 1.05 + 0.06)));
    }
    fg.computeVertexNormals();
    crown.userData.fronds = Array.from({ length: 11 }, (_, i) => {
      const holder = new THREE.Group(); holder.rotation.y = (i / 11) * TAU + R() * 0.3;
      const f = mesh(fg, fMat); f.customDepthMaterial = depthMat; holder.add(f); crown.add(holder);
      return { f, tilt: 0.25 + R() * 0.35 - (i % 2) * 0.2 };
    });
  } else if (onion) {
    bulb = itemMesh('onion'); plant.add(bulb);
    bulb.position.set(0, S - 0.2, Z0);
    const leafMat = ctx.mat({ color: '#5d8a47', roughness: 0.5 });
    for (let i = 0; i < 7; i++) {
      const phi = (i / 7) * TAU + R() * 0.5, tilt = 0.08 + R() * 0.3, len = H * (0.7 + R() * 0.3);
      const dir = V3(Math.sin(phi) * Math.sin(tilt), Math.cos(tilt), Math.cos(phi) * Math.sin(tilt));
      const b0 = V3(0, S + 0.02, Z0);
      addBranch([b0, b0.clone().addScaledVector(dir, len * 0.5), b0.clone().addScaledVector(dir, len).add(V3(dir.x * 0.25, -0.12, dir.z * 0.25))], 0.034, 0.01, 0.02 + i * 0.04, 0.6 + i * 0.05, { mat: leafMat, noLeaves: true });
    }
  }

  // ── leaves along branches ────────────────────────────────
  const needle = C.leaf === 'needle';
  const [lLen, lWid] = needle ? [0.11, 0.014] : C.leaf || [0.3, 0.1];
  const leafList = [];
  for (const b of branches) {
    if (b.noLeaves) continue;
    const step = b.leafEvery || C.leafEvery || (needle ? 0.04 : 0.11);
    let side = 1;
    for (let u = b.leafFrom; u <= b.leafTo; u += step) {
      const pos = b.curve.getPointAt(u), tg = b.curve.getTangentAt(u);
      const sv = tmp.crossVectors(tg, UP); if (sv.lengthSq() < 1e-4) sv.set(1, 0, 0); sv.normalize();
      for (const sd of needle ? [1, -1] : [side]) {
        const dir = sv.clone().multiplyScalar(0.85 * sd).addScaledVector(UP, needle ? 0.9 : 0.45).addScaledVector(tg, 0.25).normalize();
        const q = quatFromDir(dir).multiply(tq.setFromAxisAngle(UP, R() * TAU));
        leafList.push({ b, u, pos: pos.clone(), q: q.clone(), s: (b.leafBig || 1) * (1 - u * 0.25) * (0.8 + R() * 0.35) });
      }
      side = -side;
    }
  }
  const leafMesh = new THREE.InstancedMesh(leafGeo(lLen * 1.3, lWid * 1.3, needle ? 0.02 : 0.12), M.leaf, Math.max(1, leafList.length));
  leafMesh.castShadow = true; leafMesh.frustumCulled = false; leafMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  leafMesh.count = leafList.length;
  const lc = new THREE.Color();
  leafList.forEach((_, i) => leafMesh.setColorAt(i, lc.setScalar(0.82 + R() * 0.3)));
  plant.add(leafMesh);
  // seed leaves (cotyledons)
  const coty = (!palm && !onion) ? new THREE.InstancedMesh(leafGeo(0.13, 0.09, 0.0, 0.1, 1), M.leaf, 2) : null;
  if (coty) { coty.castShadow = true; plant.add(coty); }

  // ── flowers ──────────────────────────────────────────────
  const F = C.flower;
  const flowerList = [];
  if (F) {
    for (const b of branches) {
      if (b.tip) flowerList.push({ b, u: 1, s: 1 });
      if (form === 'tall' && F.type === 'bell' && b === main) for (let u = 0.5; u < 0.97; u += 0.07) flowerList.push({ b, u, s: 0.9, side: true });
      if (form === 'tall' && F.type === 'cluster') for (let u = 0.86; u < 0.99; u += 0.06) flowerList.push({ b, u, s: 0.8, side: true });
      if (form === 'tree') for (let u = 0.5; u < 0.95; u += 0.18) flowerList.push({ b, u, s: 0.8, side: true });
    }
  }
  let flowerGeoUse = null, flowerMat = null, flowerFit = 1;
  if (F) {
    if (F.type === 'daisy' || F.type === 'hibiscus') {
      const d = ctx.item(F.type); flowerGeoUse = d.geo; flowerMat = ctx.mat({ color: d.color, roughness: 0.5, side: THREE.DoubleSide });
      flowerFit = ctx.fit(F.type, F.type === 'hibiscus' ? 0.5 : 0.22);
    } else {
      flowerGeoUse = F.type === 'bell' ? flowerGeo(5, F.size, F.size * 0.55, 1.15)
        : F.type === 'flower5' ? flowerGeo(5, F.size, F.size * 0.75, 0.45)
          : F.type === 'cluster' ? mergeGeos([0, 1, 2, 3].map((k) => [new THREE.SphereGeometry(F.size, 8, 6), M4([Math.cos(k * 1.9) * F.size * 1.4, k * F.size * 0.6, Math.sin(k * 1.9) * F.size * 1.4])]))
            : new THREE.SphereGeometry(F.size, 10, 8);
      flowerMat = ctx.mat({ color: F.color, roughness: 0.5, side: THREE.DoubleSide });
    }
  }
  for (const fl of flowerList) {
    const pos = fl.b.curve.getPointAt(fl.u), tg = fl.b.curve.getTangentAt(fl.u);
    let dir = tg.clone();
    if (fl.side) { const sv = tmp.crossVectors(tg, UP); if (sv.lengthSq() < 1e-4) sv.set(1, 0, 0); dir = sv.normalize().multiplyScalar(R() > 0.5 ? 1 : -1).addScaledVector(UP, 0.5).normalize(); pos.addScaledVector(dir, 0.04); }
    fl.pos = pos; fl.q = quatFromDir(dir);
  }

  // groundnut: pegs dive into the soil and pods swell underground
  const pegs = [], podList = [];
  if (underground) {
    const stems = branches.filter((b) => b !== main);
    for (let i = 0; i < 7; i++) {
      const b = stems[i % stems.length];
      const u = 0.25 + R() * 0.2;
      const at = b.curve.getPointAt(u);
      const z = Z0 + 0.45 + R() * 0.5;
      const pod = V3((R() - 0.5) * 1.2 * (z - 0.15), S - 0.2 - R() * 0.22, z);
      const g = growTube([at, at.clone().lerp(pod, 0.45).add(V3(0, 0.04, 0.12)), pod], 0.017, 0.012, 16, 5);
      const m = mesh(g.geo, M.stem, { cast: false }); m.frustumCulled = false; plant.add(m);
      pegs.push({ g, d: i * 0.03 });
      podList.push({ pos: pod, rot: [R() * 0.6, R() * TAU, PI / 2 + (R() - 0.5) * 0.5], d: i * 0.03 });
      if (F) flowerList.push({ b, u, s: 1, pos: at.clone(), q: quatFromDir(UP) });
    }
  }
  const flowerMesh = F ? new THREE.InstancedMesh(flowerGeoUse, flowerMat, flowerList.length) : null;
  if (flowerMesh) { flowerMesh.castShadow = true; flowerMesh.frustumCulled = false; flowerMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); plant.add(flowerMesh); }
  let pods = null;
  if (podList.length) {
    const d = ctx.item(C.fruit.kind);
    pods = new THREE.InstancedMesh(d.geo, ctx.mat({ color: d.color, map: d.map || null, roughness: d.rough }), podList.length);
    pods.castShadow = true; pods.frustumCulled = false; pods.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    plant.add(pods);
  }
  const podScale = podList.length ? ctx.fit(C.fruit.kind, 0.5) : 1;

  // ── produce (fruit that grows on the plant, and lifts off at harvest) ──
  const spots = [];
  const mode = C.fruit?.mode;
  if (mode === 'along') {
    for (const b of branches) for (let u = 0.58; u < 0.97; u += 0.09) {
      const pos = b.curve.getPointAt(u), tg = b.curve.getTangentAt(u);
      const sv = tmp.crossVectors(tg, UP); if (sv.lengthSq() < 1e-4) sv.set(1, 0, 0); sv.normalize();
      const sd = R() > 0.5 ? 1 : -1;
      const dir = sv.clone().multiplyScalar(sd * 0.6).add(UP).normalize();
      spots.push({ b, u, pos: pos.addScaledVector(dir, 0.08), q: quatFromDir(dir) });
    }
  } else if (mode === 'tips') {
    for (const b of branches) if (b.tip) spots.push({ b, u: 1, pos: b.curve.getPointAt(1), q: quatFromDir(b.curve.getTangentAt(1)) });
  } else if (mode === 'hang') {
    for (const b of branches) if (b.mat === woodMat && b !== main) for (let u = 0.42; u < 0.97; u += 0.14) {
      spots.push({ b, u, pos: b.curve.getPointAt(u).add(V3(0, -0.09, 0)), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(PI + (R() - 0.5) * 0.4, R() * TAU, 0)) });
    }
  } else if (mode === 'crown') {
    for (let i = 0; i < 7; i++) spots.push({ crown: true, off: V3(Math.cos(i * 0.9) * 0.28, -0.3 - (i % 2) * 0.16, Math.sin(i * 0.9) * 0.28), q: new THREE.Quaternion() });
  } else if (mode === 'head') {
    for (let i = 0; i < 36; i++) { const a = i * 2.4, r = 0.36 * Math.sqrt(i / 36); spots.push({ head: true, off: V3(Math.cos(a) * r, 0.08, Math.sin(a) * r), q: new THREE.Quaternion() }); }
  } else if (!C.fruit) {
    for (const fl of flowerList) spots.push({ b: fl.b, u: fl.u, pos: fl.pos.clone(), q: fl.q.clone(), flower: fl });
  }
  if (spots.length > 44) spots.length = 44;
  const prodKinds = C.fruit ? [C.fruit.kind] : (P.herbs || ['leaf']);
  const produce = spots.length && !underground ? new Swarm(ctx, prodKinds, spots.length) : null;
  if (produce) G.add(produce.group);
  const pdat = spots.map((sp, i) => ({
    ...sp, a: R() * TAU, r: (palm ? 1.6 : 1.0) + R() * 0.9, h: (palm ? H + 0.4 : H * 0.8 + 0.4) + R() * 0.9, d: R(),
    s: ctx.fit(produce ? produce.slots[i].kind : 'leaf', mode === 'head' ? 0.16 : mode === 'crown' ? 0.42 : C.fruit ? 0.24 : 0.36), spin: R() * TAU,
  }));

  // ── sky: rain cloud and sun ──────────────────────────────
  const skyY = S + (palm ? H + 1.4 : Math.max(2.4, H + 1.0));
  const cloudY = S + (palm ? 2.4 : 1.6);
  const cloudMat = ctx.mat({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0, depthWrite: false });
  const cloud = mesh(mergeGeos([[-0.55, 0, 0, 0.42], [0, 0.18, 0, 0.55], [0.55, 0.02, 0.05, 0.45], [0.25, -0.12, 0.25, 0.4], [-0.25, -0.1, 0.25, 0.38]].map(([x, y, z, r]) => [new THREE.SphereGeometry(r, 16, 12), M4([x, y, z])])), cloudMat, { cast: false, receive: false });
  cloud.position.set(-0.2, cloudY, Z0 - 0.3); cloud.scale.setScalar(0.8); G.add(cloud);
  const NR = 90;
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.24, 0.012), ctx.mat({ color: '#d4ecff', transparent: true, opacity: 0.6, depthWrite: false }, THREE.MeshBasicMaterial), NR);
  rain.frustumCulled = false; rain.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const rd = Array.from({ length: NR }, () => ({ x: -1.2 + R() * 2.2, z: -0.4 + R() * 1.6, ph: R() }));
  G.add(rain);
  const sun = makeSun(ctx, 0.85); G.add(sun);

  let growT = -1;
  const camFor = (k) => {
    if (k === 0) return { ty: S + 0.95, h: 0.75, r: 6.6 };
    if (k === 1) return { ty: S - 0.15, h: 1.0, r: 6.4 };
    if (k === 2) return { ty: S + H * 0.38, h: 1.1 + H * 0.3, r: 6.4 + H * 1.35 };
    if (k === 3) return (underground || onion) ? { ty: S + 0.05, h: 1.3, r: 6.6 + H * 0.9 } : { ty: S + H * 0.45, h: 1.2, r: 6.4 + H * 1.35 };
    return { ty: S + H * 0.5 + (C.uproot ? 0.95 : 0.45), h: 1.5, r: 7.2 + H * 1.35 };
  };

  return {
    group: G, multi: true, cam: camFor,
    get growT() { return growT; },
    update(T, t) {
      growT = T;
      const Gv = growG(T);
      // hero ingredient: spins as you scroll, then shrinks into the seed
      const spin = T * PI * 1.6;
      const hk = 1 - easeIn(smooth(0.68, 0.96, T));
      heroG.visible = hk > 0.002;
      heroG.position.set(HP.x, HP.y + Math.sin(t * 1.2) * 0.06, HP.z);
      heroG.rotation.set(Math.sin(t * 0.5) * 0.1, spin, 0);
      hero.scale.setScalar(heroS * Math.max(hk, 0.0001));
      halo.position.set(HP.x, HP.y, HP.z - 0.7);
      haloMat.opacity = 0.5 * hk;
      // seed
      const appear = smooth(0.72, 0.95, T);
      seed.visible = appear > 0.002;
      if (T < 1.0) seed.position.copy(heroG.position);
      else if (T < 1.28) seed.position.lerpVectors(HP, SURF, easeIn(smooth(1.0, 1.28, T)));
      else seed.position.lerpVectors(SURF, palm ? SURF : SEED, easeOut(smooth(1.28, 1.45, T)));
      const seedSpin = Math.min(T, 1.3) * PI * 2.2;
      seed.rotation.set(seedSpin * 0.6, seedSpin, 0.3);
      seed.scale.setScalar(seedS * appear * (1 + 0.15 * smooth(1.45, 1.7, T)) * (palm ? 1 : 1 - 0.45 * smooth(2.2, 3.0, T)));
      // puff of soil as it lands
      const pk = smooth(1.26, 1.6, T);
      for (let i = 0; i < NP; i++) {
        const D = pd[i];
        o.position.copy(SURF).addScaledVector(D.d, pk).add(tmp.set(0, -pk * pk * 0.5, 0));
        o.scale.setScalar(pk > 0 && pk < 1 ? D.s * (1 - pk) : 0.0001); o.updateMatrix(); puff.setMatrixAt(i, o.matrix);
      }
      puff.instanceMatrix.needsUpdate = true;
      // roots + stems
      for (const r of roots) r.g.grow((T - r.t0) / (r.t1 - r.t0));
      for (const b of branches) { b.frac = b.fracFn ? b.fracFn(Gv) : clamp01((Gv - b.t0) / (b.t1 - b.t0)); b.g.grow(b.frac); }
      // leaves
      for (let i = 0; i < leafList.length; i++) {
        const L = leafList[i];
        const s = smooth(L.u - 0.02, L.u + 0.14, L.b.frac) * L.s;
        o.position.copy(L.pos); o.quaternion.copy(L.q); o.scale.setScalar(s || 0.0001); o.updateMatrix(); leafMesh.setMatrixAt(i, o.matrix);
      }
      leafMesh.instanceMatrix.needsUpdate = true;
      if (coty) {
        const ck = smooth(0.06, 0.13, Gv) * 0.95;
        for (let i = 0; i < 2; i++) {
          o.position.copy(BASE).add(tmp.set(0, 0.05 + 0.04 * smooth(0.12, 0.4, Gv), 0));
          o.quaternion.copy(quatFromDir(tmp.set(i ? 1 : -1, 0.55, 0.15)));
          o.scale.setScalar(ck || 0.0001); o.updateMatrix(); coty.setMatrixAt(i, o.matrix);
        }
        coty.instanceMatrix.needsUpdate = true;
      }
      // flowers
      const fade = C.fruit ? (underground ? 1 - smooth(3.6, 3.9, T) : 1 - smooth(3.5, 3.85, T)) : 1;
      const fk = smooth(3.0, 3.35, T) * fade;
      if (flowerMesh) {
        for (let i = 0; i < flowerList.length; i++) {
          const fl = flowerList[i];
          let s = fk * smooth(fl.u - 0.05, fl.u + 0.02, fl.b.frac) * fl.s * flowerFit;
          if (!C.fruit && produce) { const D = pdat.find((p) => p.flower === fl); if (D) s *= 1 - smooth(4.0 + D.d * 0.35, 4.2 + D.d * 0.35, T); }
          o.position.copy(fl.pos); o.quaternion.copy(fl.q); o.scale.setScalar(s || 0.0001); o.updateMatrix(); flowerMesh.setMatrixAt(i, o.matrix);
        }
        flowerMesh.instanceMatrix.needsUpdate = true;
      }
      const fruitK = smooth(3.45, 3.95, T);
      // pegs + underground pods
      for (const pg of pegs) pg.g.grow(smooth(3.2 + pg.d, 3.6 + pg.d, T));
      if (pods) {
        podList.forEach((pp, i) => {
          o.position.copy(pp.pos); o.rotation.set(...pp.rot); o.scale.setScalar(podScale * smooth(3.5 + pp.d, 3.95 + pp.d, T) || 0.0001);
          o.updateMatrix(); pods.setMatrixAt(i, o.matrix);
        });
        pods.instanceMatrix.needsUpdate = true;
      }
      // special forms
      if (head) {
        const tip = main.curve.getPointAt(Math.max(0.001, main.frac));
        head.position.copy(tip);
        head.scale.setScalar((0.25 + 0.75 * smooth(0.6, 1, Gv)) * smooth(0.55, 0.7, main.frac) || 0.0001);
        const face = tmp.set(-0.1, -0.12, 1).normalize();
        head.quaternion.slerpQuaternions(new THREE.Quaternion(), quatFromDir(face), smooth(2.7, 3.3, T));
        head.userData.petals.scale.setScalar(Math.max(0.0001, smooth(2.95, 3.35, T)));
      }
      if (crown) {
        crown.position.copy(main.curve.getPointAt(Math.max(0, main.frac)));
        if (main.frac <= 0) crown.position.copy(SEED).add(tmp.set(0, 0.3, 0));
        const fs = Gv > 0.003 ? 0.18 + 0.82 * smooth(0.05, 0.95, Gv) : 0.0001;
        for (const fr of crown.userData.fronds) { fr.f.scale.setScalar(fs); fr.f.rotation.z = lerp(1.35, fr.tilt, smooth(0.25, 0.9, Gv)); }
      }
      if (bulb) {
        bulb.scale.setScalar(ctx.fit('onion', lerp(0.1, 0.34, smooth(0, 1, Gv)) + 0.55 * fruitK) * (Gv > 0 ? 1 : 0.0001));
        bulb.position.y = S - 0.2 - 0.12 * fruitK;
      }
      // produce: grows on the plant, then lifts off and swirls at harvest
      if (produce) {
        produce.update((i, d) => {
          const D = pdat[i];
          const k = easeInOut(smooth(4.05 + D.d * 0.35, 4.6 + D.d * 0.35, T));
          let base;
          if (D.crown) base = tmp.copy(crown.position).add(D.off);
          else if (D.head) base = tmp.copy(D.off).applyQuaternion(head.quaternion).multiplyScalar(head.scale.x).add(head.position);
          else base = tmp.copy(D.pos);
          const reach = D.b ? smooth(D.u - 0.05, D.u, D.b.frac) : 1;
          const grownK = D.head || !C.fruit ? (k > 0 ? 1 : 0) : fruitK * reach;
          if (grownK <= 0.001) return false;
          const ang = D.a + t * 0.35 + k * 1.5;
          d.position.set(lerp(base.x, Math.cos(ang) * D.r, k), lerp(base.y, S + D.h + Math.sin(t * 1.3 + i) * 0.08, k) + Math.sin(k * PI) * 0.4, lerp(base.z, Math.sin(ang) * D.r + Z0, k));
          if (k > 0) d.rotation.set(D.spin + t * 0.8 * k, D.spin + t * 0.5 * k, 0);
          else d.quaternion.copy(D.q);
          d.scale.setScalar(D.s * grownK * (D.crown ? 1 : 1));
        });
        if (palm) { const c = new THREE.Color(); for (let i = 0; i < produce.count; i++) produce.color(i, c.set('#7E8A35').lerp(produce.slots[i].base, smooth(3.6, 4.1, T))); }
      }
      // harvest: crops that grow underground are pulled out
      if (C.uproot) {
        const uk = easeInOut(smooth(4.05, 4.65, T));
        plant.position.y = uk * 1.8;
        plant.rotation.z = Math.sin(t * 1.3) * 0.03 * uk;
      }
      // rain while it sprouts, sun while it grows
      const rk = smooth(1.25, 1.45, T) * (1 - smooth(2.05, 2.3, T));
      cloudMat.opacity = 0.92 * rk;
      cloud.visible = rk > 0.01;
      for (let i = 0; i < NR; i++) {
        const D = rd[i]; const life = (t * 1.6 + D.ph) % 1;
        o.position.set(D.x, cloudY - 0.25 - life * (cloudY - S - 0.1), D.z); o.rotation.set(0, 0, 0);
        o.scale.setScalar(rk > 0.02 ? 1 : 0.0001); o.updateMatrix(); rain.setMatrixAt(i, o.matrix);
      }
      rain.instanceMatrix.needsUpdate = true;
      const sk = smooth(2.05, 2.35, T) * (1 - smooth(3.85, 4.1, T));
      sun.visible = sk > 0.01;
      const sa = lerp(2.5, 0.7, smooth(2, 4, T));
      sun.position.set(Math.cos(sa) * 2.8, skyY - 0.3 + Math.sin(sa) * 0.8, -1.6);
      sun.scale.setScalar(0.85 * sk || 0.0001);
      sun.quaternion.copy(ctx.camera.quaternion);
      sun.userData.rays.rotation.z = t * 0.25;
    },
  };
}
