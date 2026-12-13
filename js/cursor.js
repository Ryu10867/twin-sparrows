// A liquid "oil drop" cursor: a glossy drop at the pointer with a tapered trailing streak,
// little drips when you move fast, a splash when you click, and a labelled ring over buttons.
// Cheap to run: each frame only the small area drawn last frame is cleared, not the whole screen.
import { perf } from './perf.js';

const THEMES = {
  edible: { a: '#FFD978', b: '#D88B12', c: '#8A4A05', ring: '#E2431E' },
  hair: { a: '#F2E08A', b: '#9DBE5A', c: '#3E6B2A', ring: '#FF6A3D' },
};
const N = 18;

export class OilCursor {
  constructor() {
    const c = this.canvas = document.createElement('canvas');
    c.className = 'oil-cursor';
    c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    this.g = c.getContext('2d');
    this.trail = Array.from({ length: N }, () => ({ x: -100, y: -100 }));
    this.drops = [];
    this.rings = [];
    this.m = { x: -100, y: -100 };
    this.inside = false;
    this.hover = 0; this.hoverTarget = 0;
    this.label = ''; this.labelA = 0;
    this.t = 0;
    this.setTheme('edible');
    this.resize();
    addEventListener('resize', () => this.resize());
    document.documentElement.classList.add('has-oil-cursor');
  }

  setTheme(mode) { this.c = THEMES[mode] || THEMES.edible; }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, perf.tier === 'low' ? 1.25 : 2);
    this.canvas.width = Math.round(innerWidth * this.dpr);
    this.canvas.height = Math.round(innerHeight * this.dpr);
    this.dirty = null; // resizing wiped the canvas
  }

  /** Grow this frame's drawn-area box (CSS px). */
  ext(x, y, r) {
    const b = this.box;
    if (x - r < b[0]) b[0] = x - r; if (y - r < b[1]) b[1] = y - r;
    if (x + r > b[2]) b[2] = x + r; if (y + r > b[3]) b[3] = y + r;
  }

  move(x, y) {
    if (!this.inside) { this.trail.forEach((p) => { p.x = x; p.y = y; }); }
    this.inside = true;
    this.m.x = x; this.m.y = y;
  }
  leave() { this.inside = false; }
  setTarget(label, interactive) { this.hoverTarget = interactive ? 1 : 0; if (label) this.label = label; this.labelTarget = label ? 1 : 0; }

  splash(x, y) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.random() * 0.4, s = 140 + Math.random() * 220;
      this.drops.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, r: 2 + Math.random() * 3, life: 0.7 + Math.random() * 0.3, age: 0 });
    }
    this.rings.push({ x, y, age: 0 });
  }

  frame(dt) {
    const g = this.g, d = this.dpr, T = this.trail;
    this.t += dt;
    g.setTransform(1, 0, 0, 1, 0, 0);
    const p = this.dirty;
    if (p) {
      const x0 = Math.max(0, Math.floor(p[0] * d) - 2), y0 = Math.max(0, Math.floor(p[1] * d) - 2);
      g.clearRect(x0, y0, Math.ceil(p[2] * d) + 2 - x0, Math.ceil(p[3] * d) + 2 - y0);
      this.dirty = null;
    }
    if (!this.inside && !this.drops.length && !this.rings.length) return;
    this.box = [Infinity, Infinity, -Infinity, -Infinity];
    g.setTransform(d, 0, 0, d, 0, 0);

    // trail follows the head with decreasing stiffness → a smooth tapered streak
    T[0].x = this.m.x; T[0].y = this.m.y;
    for (let i = 1; i < N; i++) {
      const k = 1 - Math.exp(-dt * (46 - i * 2.1));
      T[i].x += (T[i - 1].x - T[i].x) * k;
      T[i].y += (T[i - 1].y - T[i].y) * k;
    }
    const speed = Math.hypot(T[0].x - T[4].x, T[0].y - T[4].y);
    this.hover += (this.hoverTarget - this.hover) * (1 - Math.exp(-dt * 14));
    this.labelA += ((this.labelTarget || 0) - this.labelA) * (1 - Math.exp(-dt * 14));
    const C = this.c;
    const R0 = 7.5 * (1 - this.hover * 0.75);

    if (this.inside) {
      // tapered streak (ribbon) from the head to the tail
      if (speed > 1.5) {
        const left = [], right = [];
        for (let i = 0; i < N; i++) {
          const p = T[i], q = T[Math.min(N - 1, i + 1)], o = T[Math.max(0, i - 1)];
          let nx = -(q.y - o.y), ny = q.x - o.x; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
          const r = R0 * Math.pow(1 - i / N, 1.25) * Math.min(1, speed / 30 + 0.35);
          left.push([p.x + nx * r, p.y + ny * r]); right.push([p.x - nx * r, p.y - ny * r]);
        }
        const grad = g.createLinearGradient(T[0].x, T[0].y, T[N - 1].x, T[N - 1].y);
        grad.addColorStop(0, C.b); grad.addColorStop(0.6, C.c + 'aa'); grad.addColorStop(1, C.c + '00');
        g.fillStyle = grad;
        g.beginPath();
        g.moveTo(left[0][0], left[0][1]);
        for (let i = 1; i < N; i++) g.lineTo(left[i][0], left[i][1]);
        for (let i = N - 1; i >= 0; i--) g.lineTo(right[i][0], right[i][1]);
        g.closePath(); g.fill();
        for (let i = 0; i < N; i++) this.ext(T[i].x, T[i].y, R0 + 2);
        // drips when moving fast
        if (speed > 38 && Math.random() < Math.min(0.6, speed / 260)) {
          const p = T[2 + Math.floor(Math.random() * 5)];
          this.drops.push({ x: p.x, y: p.y, vx: (T[0].x - T[3].x) * 0.6, vy: 0, r: 1.6 + Math.random() * 2.2, life: 0.7 + Math.random() * 0.4, age: 0 });
        }
      }
      // the drop itself: glossy, slightly breathing; stretched along the motion
      const hx = T[0].x, hy = T[0].y;
      if (R0 > 0.6) {
        const ang = Math.atan2(T[0].y - T[3].y, T[0].x - T[3].x);
        const stretch = 1 + Math.min(0.6, speed / 90);
        const breathe = 1 + Math.sin(this.t * 3) * 0.05;
        g.save(); g.translate(hx, hy); g.rotate(ang); g.scale(stretch * breathe, breathe / Math.sqrt(stretch));
        const rg = g.createRadialGradient(-R0 * 0.35, -R0 * 0.35, R0 * 0.1, 0, 0, R0);
        rg.addColorStop(0, C.a); rg.addColorStop(0.55, C.b); rg.addColorStop(1, C.c);
        g.fillStyle = rg; g.beginPath(); g.arc(0, 0, R0, 0, Math.PI * 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(-R0 * 0.32, -R0 * 0.38, R0 * 0.28, R0 * 0.18, -0.6, 0, Math.PI * 2); g.fill();
        g.restore();
        this.ext(hx, hy, R0 * 1.75 + 2);
      }
      // ring + label over interactive things
      if (this.hover > 0.02) {
        const r = 6 + 22 * this.hover + 16 * this.labelA;
        g.lineWidth = 1.6;
        g.strokeStyle = C.ring; g.globalAlpha = this.hover;
        g.beginPath(); g.arc(hx, hy, r, 0, Math.PI * 2); g.stroke();
        if (this.labelA > 0.02) {
          g.globalAlpha = this.labelA;
          g.fillStyle = C.ring; g.beginPath(); g.arc(hx, hy, r, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#fff'; g.font = '800 11px Manrope, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(this.label.toUpperCase(), hx, hy + 0.5);
        }
        g.globalAlpha = 1;
        g.fillStyle = C.b; g.beginPath(); g.arc(hx, hy, 2.6, 0, Math.PI * 2); g.fill();
        this.ext(hx, hy, Math.max(r, this.labelA > 0.02 ? 44 : 0) + 3); // the label text can be wider than a small ring
      }
    }
    // drips & splash droplets fall with gravity and fade
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const p = this.drops[i];
      p.age += dt; p.vy += 1500 * dt; p.vx *= Math.exp(-dt * 3);
      p.x += p.vx * dt; p.y += p.vy * dt;
      const k = 1 - p.age / p.life;
      if (k <= 0) { this.drops.splice(i, 1); continue; }
      g.globalAlpha = k; g.fillStyle = C.b;
      g.beginPath(); g.ellipse(p.x, p.y, p.r, p.r * (1 + Math.min(1.2, p.vy / 900)), 0, 0, Math.PI * 2); g.fill();
      this.ext(p.x, p.y, p.r * 2.3 + 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]; r.age += dt;
      const k = r.age / 0.55;
      if (k >= 1) { this.rings.splice(i, 1); continue; }
      g.globalAlpha = 1 - k; g.strokeStyle = C.b; g.lineWidth = 2 * (1 - k) + 0.5;
      g.beginPath(); g.arc(r.x, r.y, 8 + k * 46, 0, Math.PI * 2); g.stroke();
      this.ext(r.x, r.y, 8 + k * 46 + 3);
    }
    g.globalAlpha = 1;
    if (this.box[2] > this.box[0]) this.dirty = this.box;
  }
}
