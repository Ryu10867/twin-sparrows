import * as THREE from 'three';
import { TAU, rng, lathe, fresnelGlass } from './util3d.js';
import { BRAND } from './data.js';
import { drawSparrows, LOGO_BOX } from './logo.js';
import { makeWarmer, drawables, forgetWarm } from './warm.js';
import { perf, tuneRenderer } from './perf.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const PI = Math.PI;

// ── shapes (profiles listed bottom → top; outer wall up, inner wall back down) ──
// Edible: a 1 L "Dorica" oil bottle — straight body, rounded shoulder, long neck.
const EDIBLE = {
  glass: [[0, 0], [0.3, 0], [0.345, 0.012], [0.36, 0.05], [0.362, 0.2], [0.362, 0.78], [0.35, 0.86], [0.3, 0.95], [0.21, 1.03], [0.15, 1.09], [0.135, 1.15], [0.132, 1.36], [0.15, 1.37], [0.152, 1.415], [0.128, 1.425],
    [0.112, 1.4], [0.114, 1.15], [0.13, 1.08], [0.19, 1.02], [0.28, 0.94], [0.33, 0.86], [0.342, 0.78], [0.342, 0.2], [0.336, 0.09], [0.3, 0.07], [0, 0.068]],
  // filled up into the neck, like a real 1 L oil bottle (a near-empty neck also reads as milky glass on light stages)
  liquid: [[0, 0.07], [0.3, 0.072], [0.336, 0.095], [0.341, 0.2], [0.341, 0.78], [0.33, 0.86], [0.278, 0.938], [0.188, 1.018], [0.128, 1.078], [0.112, 1.15], [0.11, 1.21], [0, 1.21]],
  fill: 1.21, label: [0.367, 0.3, 0.68], cap: { y: 1.335, h: 0.2, r: 0.168 }, height: 1.55,
};
// Hair: a 200 ml amber "Boston round" with a glass dropper.
const HAIR = {
  glass: [[0, 0], [0.25, 0], [0.285, 0.012], [0.3, 0.05], [0.302, 0.15], [0.302, 0.74], [0.29, 0.82], [0.24, 0.9], [0.16, 0.95], [0.122, 0.975], [0.116, 1.0], [0.116, 1.1], [0.1, 1.11],
    [0.098, 1.0], [0.104, 0.97], [0.15, 0.93], [0.225, 0.885], [0.274, 0.815], [0.284, 0.74], [0.284, 0.15], [0.278, 0.075], [0.25, 0.06], [0, 0.058]],
  liquid: [[0, 0.06], [0.25, 0.062], [0.277, 0.08], [0.283, 0.15], [0.283, 0.74], [0.275, 0.8], [0.24, 0.84], [0, 0.84]],
  fill: 0.84, label: [0.307, 0.22, 0.66], cap: { y: 1.04, h: 0.16, r: 0.138 }, height: 1.5,
};
export const SHAPES = { edible: EDIBLE, hair: HAIR };

// ── geometry (shared) ──
const geoCache = {};
function knurled(r, h, ridges = 60, depth = 0.03) {
  const g = new THREE.CylinderGeometry(r, r, h, ridges * 4, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), rr = Math.hypot(x, z);
    if (rr < r * 0.98) continue; // leave the top/bottom cap centres alone
    const k = 1 + depth * (Math.cos(Math.atan2(z, x) * ridges) > 0 ? 1 : -0.4) * 0.5;
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  g.computeVertexNormals();
  return g;
}
function geos(mode) {
  if (geoCache[mode]) return geoCache[mode];
  const S = SHAPES[mode];
  const [lr, ly0, ly1] = S.label;
  const g = {
    glass: lathe(S.glass, { n: 200, segs: 72 }),
    liquid: lathe(S.liquid, { n: 60, segs: 64 }),
    label: new THREE.CylinderGeometry(lr, lr, ly1 - ly0, 96, 1, true, -PI * 0.62, PI * 1.24),
    cap: knurled(S.cap.r, S.cap.h, mode === 'hair' ? 44 : 60),
    capTop: new THREE.CylinderGeometry(S.cap.r * 0.92, S.cap.r * 0.98, 0.012, 64),
    ring: new THREE.TorusGeometry(S.cap.r * 0.95, 0.012, 8, 64),
  };
  if (mode === 'hair') {
    g.bulb = lathe([[0, 0], [0.1, 0], [0.108, 0.04], [0.104, 0.12], [0.088, 0.21], [0.062, 0.27], [0.03, 0.3], [0, 0.305]], { n: 40, segs: 48 });
    g.pipette = new THREE.CylinderGeometry(0.024, 0.02, 0.95, 24, 1, true);
  }
  geoCache[mode] = g;
  return g;
}

// ── materials ──
/** Opaque oil with a fake absorption look: deeper, more saturated colour toward the edges, glowing centre. */
export function oilMaterial(color, deep, extra = {}) {
  const m = new THREE.MeshPhysicalMaterial({
    color, roughness: 0.14, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1,
    emissive: color, emissiveIntensity: 0.28, envMapIntensity: 1.0, ...extra,
  });
  const deepC = new THREE.Color(deep);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.oilDeep = { value: deepC };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 oilDeep;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float oilNdv = clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0);
        diffuseColor.rgb = mix(oilDeep, diffuseColor.rgb, pow(oilNdv, 0.9) * 0.85);
        totalEmissiveRadiance *= pow(oilNdv, 2.2);`);
  };
  m.customProgramCacheKey = () => 'oil-absorb';
  return m;
}

/**
 * Cheap clear glass for a dark stage. Ordinary transparency fades reflections along with the body, so on black
 * the glass vanishes into a dark silhouette. Here only the faint body is see-through; reflections are added on
 * top at full strength, the way real glass behaves.
 */
function darkGlass() {
  const m = new THREE.MeshPhysicalMaterial({
    color: '#f2f7f4', roughness: 0.05, metalness: 0, transparent: true, depthWrite: false,
    envMapIntensity: 2.6, specularIntensity: 1, premultipliedAlpha: true,
  });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <opaque_fragment>', `
        float glassFr = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 2.0);
        float glassA = mix(0.03, 0.3, glassFr);
        gl_FragColor = vec4(totalDiffuse * glassA + totalSpecular, glassA); // premultiplied: reflections stay bright`)
      .replace('#include <premultiplied_alpha_fragment>', '');
  };
  m.customProgramCacheKey = () => 'dark-glass';
  return m;
}

const glassCache = {};
/** bright = the scene's surroundings are light (cream studio), so tone down reflections. */
function glassMat(mode, cheap, bright = false) {
  const key = mode + (cheap ? '-cheap' : '') + (bright ? '-bright' : '');
  if (glassCache[key]) return glassCache[key];
  const hair = mode === 'hair';
  glassCache[key] = cheap
    // plain (non-refracting) glass; on a dark stage clear glass needs to be lighter and shinier or it reads as black
    ? (hair ? fresnelGlass('#b06a1c', 0.28, 0.85)
      : bright ? fresnelGlass('#c9d6cf', 0.06, 0.65) : darkGlass())
    : new THREE.MeshPhysicalMaterial({
      // amber is a straight tint on the transmitted light (volumetric attenuation blew out on some GPUs)
      color: hair ? '#c9812f' : '#ffffff', metalness: 0, roughness: 0.07, transmission: 1, thickness: hair ? 0.3 : 0.4, ior: 1.5,
      // a faint green tint reads as real glass on a dark stage, but greys out a light backdrop seen through it
      ...(hair || bright ? {} : { attenuationColor: '#dcefe6', attenuationDistance: 1.4 }),
      // on a light stage, strong reflections on both glass walls turn the empty neck milky: keep them faint
      specularIntensity: bright ? 0.4 : 0.9, envMapIntensity: bright ? 0.3 : 1.6, clearcoat: bright ? 0 : 0.5, clearcoatRoughness: 0.06,
    });
  if (!cheap) glassCache[key].userData.cheapTwin = { mode, bright };
  return glassCache[key];
}

/** Swap every refracting-glass material under root for its plain twin (the frame-rate governor's last resort). */
export function cheapenGlass(root) {
  root.traverse((o) => {
    const t = o.material?.userData?.cheapTwin;
    if (t) o.material = glassMat(t.mode, true, t.bright);
  });
}

// ── labels ──
function paper(g, w, h, base, R, scale = 1) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.06;
  const n = Math.round(2600 * scale), fy = 1 / scale; // fibres stay ~1 real pixel tall at any size
  for (let i = 0; i < n; i++) { g.fillStyle = R() > 0.5 ? '#000' : '#fff'; g.fillRect(R() * w, R() * h, (1 + R() * 3) * fy, fy); }
  g.globalAlpha = 1;
}
/** scale 1 = 2048×640 (close-ups); 0.5 = 1024×320 — plenty for a bottle that is a few hundred pixels tall, and 4× less to upload. */
function labelTextures(P, mode, scale = 0.5) {
  const W = 2048, H = 640, hair = mode === 'hair';
  const R = rng(9);
  const col = document.createElement('canvas'); col.width = Math.round(W * scale); col.height = Math.round(H * scale);
  const orm = document.createElement('canvas'); orm.width = col.width; orm.height = col.height;
  const g = col.getContext('2d'), o = orm.getContext('2d');
  g.scale(scale, scale); o.scale(scale, scale); // draw in 2048×640 units whatever the real size
  const ink = hair ? '#F3EAD3' : '#2A1B0E', soft = hair ? '#C4CFB4' : '#7A5A35';
  paper(g, W, H, hair ? '#123426' : '#F7EEDC', R, scale);
  o.fillStyle = 'rgb(0,215,0)'; o.fillRect(0, 0, W, H);           // paper: rough, not metal
  const foilFill = () => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#f3d58a'); gr.addColorStop(0.5, '#c8962e'); gr.addColorStop(1, '#f0cf7c'); return gr; };
  // draw a shape twice: gold on the colour map, "shiny metal" on the material map
  const foil = (fn) => { g.save(); g.fillStyle = foilFill(); g.strokeStyle = foilFill(); fn(g); g.restore(); o.save(); o.fillStyle = 'rgb(0,60,255)'; o.strokeStyle = 'rgb(0,60,255)'; fn(o); o.restore(); };
  const cx = W / 2;
  foil((c) => { c.lineWidth = 6; c.strokeRect(cx - 520, 30, 1040, H - 60); c.lineWidth = 2; c.strokeRect(cx - 500, 50, 1000, H - 100); });
  // the Twin Sparrows mark + script name: full colour on the cream label, gold foil on the dark-green one
  const lw = 210, lh = lw * LOGO_BOX[3] / LOGO_BOX[2];
  if (hair) { drawSparrows(g, cx - lw / 2, 56, lw, { mono: foilFill() }); drawSparrows(o, cx - lw / 2, 56, lw, { mono: 'rgb(0,60,255)' }); }
  else drawSparrows(g, cx - lw / 2, 56, lw);
  g.textAlign = 'center'; g.textBaseline = 'middle'; o.textAlign = 'center'; o.textBaseline = 'middle';
  const brandFont = "400 66px Courgette, 'Segoe Script', cursive";
  if (hair) foil((c) => { c.font = brandFont; c.fillText(BRAND.name, cx, 56 + lh + 36); });
  else { g.font = brandFont; g.fillStyle = '#1F5A43'; g.fillText(BRAND.name, cx, 56 + lh + 36); }
  let size = 150;
  g.font = `600 ${size}px Fraunces, Georgia, serif`;
  while (g.measureText(P.name).width > 940 && size > 70) { size -= 6; g.font = `600 ${size}px Fraunces, Georgia, serif`; }
  g.fillStyle = ink; g.fillText(P.name, cx, 315);
  g.font = 'italic 400 58px Fraunces, Georgia, serif'; g.fillStyle = soft; g.fillText(P.local, cx, 410);
  foil((c) => { c.fillRect(cx - 240, 462, 200, 3); c.fillRect(cx + 40, 462, 200, 3); c.save(); c.translate(cx, 463); c.rotate(PI / 4); c.fillRect(-9, -9, 18, 18); c.restore(); });
  g.font = '700 34px Manrope, sans-serif'; g.fillStyle = ink;
  g.fillText((hair ? 'AYURVEDIC  ·  SLOW-INFUSED  ·  HERBAL' : 'WOOD PRESSED  ·  UNREFINED  ·  PURE FOR SURE'), cx, 535);
  // side panels: ingredients (left), barcode + batch (right)
  g.textAlign = 'left'; g.font = '700 26px Manrope, sans-serif'; g.fillStyle = soft;
  g.fillText('INGREDIENTS', 120, 210);
  g.font = '500 28px Manrope, sans-serif'; g.fillStyle = ink;
  const ingr = hair ? `Cold-pressed base oil, ${P.local}.` : `100% ${P.name.replace(' Oil', '').toLowerCase()} seeds.`;
  ingr.match(/.{1,26}(\s|$)/g).forEach((line, i) => g.fillText(line.trim(), 120, 255 + i * 38));
  g.font = '500 24px Manrope, sans-serif'; g.fillStyle = soft;
  ['No preservatives', 'No added colour', 'Store cool & dry'].forEach((t, i) => g.fillText(t, 120, 390 + i * 34));
  const bx = W - 420;
  g.fillStyle = hair ? '#F3EAD3' : '#ffffff'; g.fillRect(bx - 20, 200, 300, 190);
  g.fillStyle = '#111';
  let x = bx;
  while (x < bx + 260) { const w = 2 + Math.floor(R() * 4); if (R() > 0.4) g.fillRect(x, 215, w, 140); x += w + 2 + Math.floor(R() * 3); }
  g.font = '500 22px Manrope, sans-serif'; g.textAlign = 'center'; g.fillText('8 901234 567890', bx + 130, 375);
  g.textAlign = 'left'; g.fillStyle = soft; g.font = '600 24px Manrope, sans-serif';
  g.fillText('BATCH  TS-2611', bx - 20, 440); g.fillText('BEST BEFORE 12 M', bx - 20, 476);
  const map = new THREE.CanvasTexture(col); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const rm = new THREE.CanvasTexture(orm); rm.anisotropy = 8;
  return { map, rm };
}

/**
 * Everything needed to draw bottles of one product. Make one kit per product per scene,
 * then call kit.bottle() for each bottle. Call kit.dispose() when done.
 */
export function bottleKit(P, mode, { cheap = false, bright = false, labelScale = 0.5 } = {}) {
  const S = SHAPES[mode], G = geos(mode), hair = mode === 'hair';
  const { map, rm } = labelTextures(P, mode, labelScale);
  const own = [map, rm];
  const mk = (m) => { own.push(m); return m; };
  // cheap (weak GPUs / phones): drop the extra shading layers nobody notices at this size
  const labelMat = mk(new THREE.MeshPhysicalMaterial({ map, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1, envMapIntensity: 1.2, ...(cheap ? {} : { sheen: 0.3, sheenColor: '#ffffff' }) }));
  const gold = mk(new THREE.MeshPhysicalMaterial({ color: '#d6a54c', metalness: 1, roughness: 0.3, envMapIntensity: 1.4, ...(cheap ? {} : { anisotropy: 0.8, clearcoat: 0.3 }) }));
  const rubber = hair ? mk(new THREE.MeshPhysicalMaterial({ color: '#16241c', roughness: 0.55, clearcoat: 0.4, clearcoatRoughness: 0.3 })) : null;
  const glass = glassMat(mode, cheap, bright);
  const oil = (extra) => mk(oilMaterial(P.oil, P.oilDeep, { ...(bright ? { clearcoat: 0.35, envMapIntensity: 0.45, emissiveIntensity: 0.18 } : {}), ...extra }));
  const baseOil = oil();
  return {
    shape: S,
    textures: [map, rm],
    /** cheapGlass: plain see-through glass instead of refracting glass (e.g. for a mirror reflection). */
    bottle({ clip = false, cheapGlass = false } = {}) {
      const group = new THREE.Group();
      const liquidMat = clip ? oil({ side: THREE.DoubleSide }) : baseOil;
      let plane = null;
      if (clip) { plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0); liquidMat.clippingPlanes = [plane]; }
      const liquid = new THREE.Mesh(G.liquid, liquidMat);
      const glassM = new THREE.Mesh(G.glass, cheapGlass ? glassMat(mode, true, bright) : glass); glassM.renderOrder = 10;
      const [, ly0, ly1] = S.label;
      const label = new THREE.Mesh(G.label, labelMat); label.position.y = (ly0 + ly1) / 2;
      const cap = new THREE.Group();
      const capBody = new THREE.Mesh(G.cap, gold); capBody.position.y = S.cap.h / 2;
      const capTop = new THREE.Mesh(G.capTop, gold); capTop.position.y = S.cap.h + 0.004;
      cap.add(capBody, capTop);
      if (hair) {
        const bulb = new THREE.Mesh(G.bulb, rubber); bulb.position.y = S.cap.h - 0.01; cap.add(bulb);
        const pip = new THREE.Mesh(G.pipette, glassMat('edible', cheap || cheapGlass, bright)); pip.position.y = -0.46; cap.add(pip);
      } else {
        const ring = new THREE.Mesh(G.ring, gold); ring.rotation.x = PI / 2; ring.position.y = -0.03; cap.add(ring);
      }
      cap.position.y = S.cap.y;
      for (const m of [liquid, label, capBody, capTop]) { m.castShadow = true; m.receiveShadow = true; }
      group.add(liquid, glassM, label, cap);
      return { group, liquid, liquidMat, plane, cap, capRest: S.cap.y, fill: S.fill };
    },
    /** Front-panel print: the middle of the wrap-around label (crest + name) on a flat face. */
    labelPanel(w) {
      const geo = new THREE.PlaneGeometry(w, w / 1.79);
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, 0.22 + uv.getX(i) * 0.56);
      own.push(geo);
      const m = new THREE.Mesh(geo, labelMat); m.castShadow = false; m.receiveShadow = true;
      return m;
    },
    /** 15 L tinplate can: printed front panel, rolled seams, a pouring spout and a folding handle. */
    tin() {
      const group = new THREE.Group();
      const W = 0.96, H = 1.3, D = 0.96;
      const tinMat = mk(new THREE.MeshPhysicalMaterial({ color: '#dcd7cb', metalness: 0.95, roughness: 0.26, envMapIntensity: 1.25, ...(cheap ? {} : { clearcoat: 0.5, clearcoatRoughness: 0.15 }) }));
      const geo = (g) => { own.push(g); return g; };
      const body = new THREE.Mesh(geo(new RoundedBoxGeometry(W, H, D, 4, 0.045)), tinMat); body.position.y = H / 2;
      const seamGeo = geo(new RoundedBoxGeometry(W + 0.035, 0.04, D + 0.035, 2, 0.018));
      const seamTop = new THREE.Mesh(seamGeo, tinMat); seamTop.position.y = H - 0.012;
      const seamBot = new THREE.Mesh(seamGeo, tinMat); seamBot.position.y = 0.022;
      // embossed rings that stiffen real tins
      const ribGeo = geo(new RoundedBoxGeometry(W + 0.012, 0.022, D + 0.012, 2, 0.01));
      [0.2, H - 0.2].forEach((y) => { const r = new THREE.Mesh(ribGeo, tinMat); r.position.y = y; group.add(r); });
      const panel = this.labelPanel(W * 0.9); panel.position.set(0, H * 0.5, D / 2 + 0.003);
      const spout = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.075, 0.09, 0.12, 32)), gold); spout.position.set(W * 0.24, H + 0.06, D * 0.24);
      const spoutCap = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 32)), mk(new THREE.MeshPhysicalMaterial({ color: '#E2431E', roughness: 0.4, clearcoat: 0.6 })));
      spoutCap.position.set(W * 0.24, H + 0.14, D * 0.24);
      const handle = new THREE.Mesh(geo(new THREE.TorusGeometry(0.2, 0.014, 8, 40, PI)), tinMat);
      handle.position.set(-W * 0.12, H + 0.01, 0); handle.rotation.set(0, PI / 2, 0); handle.rotation.order = 'YXZ'; handle.rotateX(-0.25);
      for (const m of [body, seamTop, seamBot, spout, spoutCap, handle]) { m.castShadow = true; m.receiveShadow = true; }
      group.add(body, seamTop, seamBot, panel, spout, spoutCap, handle);
      return { group };
    },
    /** 5 L plastic jar with a moulded handle: translucent so you can see the oil inside. */
    jar() {
      const group = new THREE.Group();
      const W = 0.82, H = 1.16, D = 0.52;
      const geo = (g) => { own.push(g); return g; };
      const shell = mk(new THREE.MeshPhysicalMaterial({ color: '#fbf7ec', roughness: 0.16, metalness: 0, transparent: true, opacity: 0.42, depthWrite: false, clearcoat: cheap ? 0 : 1, clearcoatRoughness: 0.06, envMapIntensity: 1.6 }));
      const body = new THREE.Mesh(geo(new RoundedBoxGeometry(W, H, D, 6, 0.13)), shell); body.position.y = H / 2; body.renderOrder = 10;
      const inner = new THREE.Mesh(geo(new RoundedBoxGeometry(W - 0.05, H * 0.8, D - 0.05, 5, 0.1)), baseOil); inner.position.y = 0.025 + (H * 0.8) / 2;
      const neck = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.11, 0.13, 0.1, 32)), shell); neck.position.set(W * 0.22, H + 0.04, 0);
      const cap = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.12, 0.12, 0.09, 40)), gold); cap.position.set(W * 0.22, H + 0.12, 0);
      const grip = mk(new THREE.MeshPhysicalMaterial({ color: '#f1ecdf', roughness: 0.3, transparent: true, opacity: 0.75, clearcoat: cheap ? 0 : 0.6 }));
      const handle = new THREE.Mesh(geo(new THREE.TorusGeometry(0.17, 0.05, 12, 32, PI)), grip); handle.position.set(-W * 0.16, H - 0.02, 0);
      const panel = this.labelPanel(W * 0.8); panel.position.set(0, H * 0.44, D / 2 + 0.006);
      for (const m of [inner, cap, handle]) { m.castShadow = true; m.receiveShadow = true; }
      group.add(inner, body, neck, cap, handle, panel);
      return { group };
    },
    dispose() { own.forEach((x) => x.dispose()); },
  };
}

/** What a pack size looks like: 'bottle' (scaled to the volume), 'jar' (5 L) or 'tin'. */
export function containerFor(size, mode) {
  if (/tin/i.test(size)) return { kind: 'tin', label: `${size.replace(/\s*tin/i, '')} tin` };
  const m = /([\d.]+)\s*(ml|l)\b/i.exec(size);
  const ml = m ? parseFloat(m[1]) * (m[2].toLowerCase() === 'l' ? 1000 : 1) : 1000;
  if (ml >= 4000) return { kind: 'jar', label: `${size} jar` };
  const ref = mode === 'hair' ? 200 : 1000;
  return { kind: 'bottle', scale: Math.min(1.15, Math.max(0.7, Math.cbrt(ml / ref))), label: `${size} ${mode === 'hair' ? 'amber dropper' : 'glass bottle'}` };
}

/** Dark/light studio environment for reflections (gradient dome + softboxes). */
export function studioEnvScene({ top, mid, bot, box = 3, tintA = '#ffffff', tintB = '#ffffff' }) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { top: { value: new THREE.Color(top) }, mid: { value: new THREE.Color(mid) }, bot: { value: new THREE.Color(bot) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = h > 0.0 ? mix(mid, top, pow(h, 0.7)) : mix(mid, bot, pow(-h, 0.6)); gl_FragColor = vec4(c, 1.0); }',
  })));
  const add = (w, h, x, y, z, k, col) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  add(9, 1.6, 0, 9, 1, box, '#ffffff');
  add(1.3, 7, -8, 2, 4, box * 0.85, tintB);
  add(1.3, 7, 8, 2, 3, box * 0.65, tintA);
  add(6, 2, 0, 2, 9, box * 0.35, '#ffffff');
  add(2, 5, -3, 1, -9, box * 0.5, '#ffffff');
  return s;
}

/** A single slowly turning bottle on a glossy plinth — used on the product detail panel. */
export class BottleViewer {
  constructor(canvas, { preserve = false } = {}) {
    const r = this.renderer = tuneRenderer(new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: preserve, powerPreference: 'high-performance' }));
    r.setPixelRatio(perf.pixelRatio());
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true; r.shadowMap.type = perf.cfg.soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
    this.camera.position.set(0, 1.35, 6.2); this.camera.lookAt(0, 0.95, 0);
    this.pmrem = new THREE.PMREMGenerator(r);
    this.key = new THREE.SpotLight('#fff6e8', 60, 20, 0.5, 0.8, 1.5); this.key.position.set(2.5, 6, 3); this.key.castShadow = true;
    const sm = perf.tier === 'low' ? 512 : 1024;
    this.key.shadow.mapSize.set(sm, sm); this.key.shadow.radius = 6;
    this.rim = new THREE.DirectionalLight('#ffd9a0', 2.5); this.rim.position.set(-4, 3, -4);
    this.scene.add(this.key, this.rim);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.15, 0.24, 96), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }));
    plinth.position.y = -0.12; plinth.receiveShadow = true;
    this.plinth = plinth;
    this.scene.add(plinth);
    // backdrop: a soft glow in the oil's colour behind the bottle, so clear glass has something to bend
    this.backMat = new THREE.ShaderMaterial({
      uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 a; uniform vec3 b; varying vec2 vUv;
        void main(){ float d = length((vUv - vec2(0.5, 0.56)) * vec2(1.0, 1.25)); gl_FragColor = vec4(mix(a, b, smoothstep(0.02, 0.62, d)), 1.0);
        #include <colorspace_fragment>
        }`,
      depthWrite: false, toneMapped: false,
    });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), this.backMat);
    back.position.set(0, 1.4, -4.5);
    this.scene.add(back);
    this.holder = new THREE.Group(); this.scene.add(this.holder);
    this.model = null; this.leaving = null; this.swapT = 1;
    this.yaw = 0; this.vel = 0; this.drag = null; this.idle = 1;
    this.bindDrag(canvas);
  }

  /** Drag (mouse or finger) to spin the pack; it keeps turning a little after you let go. */
  bindDrag(canvas) {
    canvas.style.touchAction = 'pan-y';
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      this.drag = { x: e.clientX, t: performance.now() };
      canvas.setPointerCapture(e.pointerId);
      canvas.classList.add('dragging');
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this.drag) return;
      const now = performance.now(), dx = e.clientX - this.drag.x, dts = Math.max(0.008, (now - this.drag.t) / 1000);
      this.yaw += dx * 0.012;
      this.vel = (dx * 0.012) / dts;
      this.drag.x = e.clientX; this.drag.t = now;
      this.idle = 0;
    });
    const end = () => { this.drag = null; canvas.classList.remove('dragging'); };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }

  setProduct(P, mode, bg, plinthColor) {
    this.scene.background = new THREE.Color(bg);
    this.plinth.material.color.set(plinthColor);
    this.backMat.uniforms.a.value.set(bg).lerp(new THREE.Color(P.oil), mode === 'hair' ? 0.16 : 0.42);
    this.backMat.uniforms.b.value.set(bg);
    if (this.mode !== mode) {
      this.mode = mode;
      const hair = mode === 'hair';
      const es = studioEnvScene(hair ? { top: '#d9e6d4', mid: '#3d5a46', bot: '#0e1d14', box: 3.2, tintA: '#ffd58a', tintB: '#cfe8c8' } : { top: '#fff8ee', mid: '#e6cfa8', bot: '#8a6c48', box: 3.2, tintA: '#ffd9a0', tintB: '#ffffff' });
      this.scene.environment = this.pmrem.fromScene(es, 0.02).texture;
    }
    this.holder.clear();
    this.model = this.leaving = null;
    this.packs = {};
    if (this.kit) this.kit.dispose();
    this.P = P;
    this.kit = bottleKit(P, mode, { bright: mode !== 'hair', cheap: !perf.glass, labelScale: perf.cfg.label });
    this.sizeKey = null;
  }

  /** Show the pack for a size: bottles scale with the volume; 5 L becomes a jar, the tin a tin. Returns a caption. */
  setSize(size) {
    const c = containerFor(size, this.mode);
    const key = c.kind === 'bottle' ? `bottle${c.scale.toFixed(3)}` : c.kind;
    if (key === this.sizeKey) return c.label;
    const first = !this.sizeKey;
    this.sizeKey = key;
    let wrap = this.packs[key];
    if (!wrap) {
      const g = c.kind === 'tin' ? this.kit.tin().group : c.kind === 'jar' ? this.kit.jar().group : this.kit.bottle().group;
      wrap = this.packs[key] = new THREE.Group(); wrap.add(g);
      wrap.userData.s = c.kind === 'bottle' ? 1.25 * c.scale : 1.25;
    }
    if (this.leaving) this.holder.remove(this.leaving);
    if (this.model && !first) { this.leaving = this.model; this.swapT = 0; } else { wrap.scale.setScalar(wrap.userData.s); wrap.position.y = 0; this.swapT = 1; }
    this.model = wrap;
    this.holder.add(wrap);
    if (!first) { // one full turn as the new pack lands, ending face-on
      this.vel = 0; this.idle = 1;
      this.turnTo = Math.round(this.yaw / (PI * 2)) * PI * 2 + PI * 2;
    }
    return c.label;
  }

  /**
   * Get the bottle ready to draw (see warm.js) in small pieces, in quiet moments, so it doesn't stall the page
   * the first time it scrolls into view. Returns true while there is more to do.
   */
  warmNext(budgetMs = 45) {
    if (!this.model) return false;
    if (this.warmFor !== this.kit) {
      this.warmFor = this.kit;
      forgetWarm(this.renderer); // the previous oil's materials were disposed with its kit
      this.warmer = makeWarmer(this.renderer, this.scene, this.camera, drawables(this.scene));
    }
    return this.warmer.step(budgetMs);
  }

  resize(w, h) {
    if (!w || !h) return;
    this.renderer.setPixelRatio(perf.pixelRatio());
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  frame(dt, t) {
    if (!this.model) return;
    // spin: drag + inertia, easing back into a gentle sway when left alone
    if (this.drag) this.turnTo = null;
    else if (this.turnTo != null) {
      this.yaw += (this.turnTo - this.yaw) * (1 - Math.exp(-dt * 3.4));
      if (Math.abs(this.turnTo - this.yaw) < 0.005) { this.yaw = this.turnTo; this.turnTo = null; }
    } else {
      this.yaw += this.vel * dt;
      this.vel *= Math.exp(-dt * 2.6);
      this.idle = Math.min(1, this.idle + dt * 0.4);
      if (Math.abs(this.vel) < 0.3) { const home = Math.round(this.yaw / (PI * 2)) * PI * 2; this.yaw += (home - this.yaw) * (1 - Math.exp(-dt * 2)) * this.idle; }
    }
    this.holder.rotation.y = this.yaw + Math.sin(t * 0.35) * 0.6 * this.idle;
    this.holder.position.y = Math.sin(t * 1.1) * 0.02;
    // swap: old pack sinks and shrinks away, the new one rises in
    if (this.swapT < 1) {
      this.swapT = Math.min(1, this.swapT + dt * 2.2);
      const k = this.swapT, out = Math.min(1, k * 2), inn = Math.max(0, k * 2 - 1);
      const eo = out * out, ei = 1 - Math.pow(1 - inn, 3);
      if (this.leaving) {
        this.leaving.scale.setScalar(this.leaving.userData.s * (1 - eo));
        this.leaving.position.y = -eo * 0.3;
        if (k >= 0.5) { this.holder.remove(this.leaving); this.leaving = null; }
      }
      this.model.scale.setScalar(this.model.userData.s * Math.max(0.0001, ei));
      this.model.position.y = (1 - ei) * 0.45;
    }
    this.renderer.render(this.scene, this.camera);
  }
}
