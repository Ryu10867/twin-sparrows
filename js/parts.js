import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TAU, tex } from './util3d.js';

/** Box with softly bevelled edges — catches highlights like real machined / sanded parts. */
export const rbox = (w, h, d) => new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.2);

// Every station is a small diorama on a round pedestal whose top sits at y = TOP.
export const TOP = 0.5;
const PI = Math.PI;

export function mesh(geo, mat, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

export function pedestal(ctx, r = 3.2) {
  const g = new THREE.Group();
  const base = mesh(new THREE.CylinderGeometry(r, r * 1.015, TOP, 96, 1), ctx.mats.pedestal);
  base.position.y = TOP / 2;
  const lip = mesh(new THREE.TorusGeometry(r, 0.03, 8, 128), ctx.mats.trim, { cast: false });
  lip.rotation.x = PI / 2; lip.position.y = TOP - 0.02;
  const foot = mesh(new THREE.TorusGeometry(r * 1.015, 0.025, 8, 128), ctx.mats.trim, { cast: false });
  foot.rotation.x = PI / 2; foot.position.y = 0.05;
  g.add(base, lip, foot);
  return g;
}

/** A stylised sun: glowing core, halo sprite and slowly turning rays. Billboard it toward the camera. */
export function makeSun(ctx, size = 1) {
  const sun = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 20), ctx.mat({ color: new THREE.Color('#FFD36A').multiplyScalar(3), toneMapped: false }, THREE.MeshBasicMaterial));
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
  sun.scale.setScalar(size);
  sun.userData = { rays, glowMat };
  return sun;
}
