// Keeps the site smooth on weak laptops.
//  1. Picks a starting quality tier from the device (GPU name, CPU cores, memory, touch screen).
//  2. While 3D is on screen, watches the frame rate: if it drops, renders at a lower resolution
//     (and, as a last resort, switches the glow off). If there is plenty of headroom it steps back up.
// Force a tier for testing with ?q=low | ?q=mid | ?q=high.

const TIERS = {
  //        max pixel ratio | glow   | refracting glass | shadow map | soft shadows | MSAA | dust | hero mesh | sharper labels | blurred glass UI
  high: { dpr: 1.75, heroDpr: 1.75, bloom: true, glass: true, shadow: 2048, soft: true, msaa: 4, dust: 1, heroSeg: 1, label: 1, blur: true },
  mid: { dpr: 1.35, heroDpr: 1.35, bloom: true, glass: true, shadow: 1024, soft: true, msaa: 2, dust: 0.7, heroSeg: 0.75, label: 0.5, blur: true },
  low: { dpr: 1, heroDpr: 1, bloom: false, glass: false, shadow: 1024, soft: false, msaa: 0, dust: 0.45, heroSeg: 0.55, label: 0.5, blur: false },
};
const ORDER = ['low', 'mid', 'high'];

function gpuName() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return '';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return name;
  } catch (e) { return ''; }
}

/** Opening a WebGL context just to read the GPU name costs ~0.3 s on some laptops: remember it after the first visit. */
function cachedGpuName() {
  const KEY = 'kolhu-gpu-v1';
  try { const v = localStorage.getItem(KEY); if (v) return v; } catch (e) { /* storage blocked */ }
  const name = gpuName();
  try { if (name) localStorage.setItem(KEY, name); } catch (e) { /* ignore */ }
  return name;
}

function detect() {
  const forced = new URLSearchParams(location.search).get('q');
  if (TIERS[forced]) return { tier: forced, gpu: 'forced' };
  const gpu = cachedGpuName();
  const g = gpu.toLowerCase();
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 8;
  const touch = matchMedia('(pointer: coarse)').matches;
  let tier;
  if (/swiftshader|llvmpipe|softpipe|software|basic render/.test(g)) tier = 'low';
  else if (/nvidia|geforce|quadro|rtx|gtx|radeon rx|radeon pro|arc\(tm\) a\d|arc a\d|apple m\d (pro|max|ultra)/.test(g)) tier = 'high';
  else if (/iris|arc|radeon|apple|adreno \(tm\) (6[4-9]\d|[7-9]\d\d)|mali-g(7[1-9]|[89]\d|\d{3})|immortalis/.test(g)) tier = 'mid';
  else tier = 'low'; // Intel UHD / HD graphics, older phone GPUs, or a GPU we can't identify
  let cap = 'high';
  if (cores <= 4 || mem <= 4 || touch) cap = 'mid';
  if (cores <= 2 || mem <= 2 || navigator.connection?.saveData) cap = 'low';
  if (ORDER.indexOf(tier) > ORDER.indexOf(cap)) tier = cap;
  return { tier, gpu };
}

const { tier, gpu } = detect();
const cfg = { ...TIERS[tier] };
document.documentElement.dataset.tier = tier;
if (!cfg.blur) document.documentElement.classList.add('lowfx');

export const perf = {
  tier, gpu, cfg,
  /** live switches the governor may turn off (in this order, after lowering the resolution) */
  bloom: cfg.bloom,
  glass: cfg.glass,
  /** resolution multiplier applied on top of the tier's pixel-ratio cap */
  scale: 1,
  minScale: tier === 'low' ? 0.6 : 0.7,
  ceiling: 1,
  listeners: [],
  onChange(fn) { this.listeners.push(fn); },

  /** Pixel ratio for a renderer, given the tier cap (and the live resolution scale). */
  pixelRatio(cap = cfg.dpr) {
    return Math.max(0.5, Math.min(window.devicePixelRatio || 1, cap) * this.scale);
  },

  // ── frame-rate governor ──
  _holdUntil: 0, _t: 0, _n: 0, _bad: 0, _good: 0, _sinceUp: 99,
  /** Ignore frame times for a moment (scene just changed: shaders compiling, textures uploading). */
  hold(ms = 1500) { this._holdUntil = Math.max(this._holdUntil, performance.now() + ms); this._t = this._n = 0; },

  /** Call once per animation frame with the raw frame time; busy = a 3D scene was drawn this frame. */
  _vsync: 16.7,
  sample(ms, busy) {
    const now = performance.now();
    // frames with no 3D run at the screen's own rate: learn it, so a 50 Hz screen isn't mistaken for a slow GPU
    if (!busy && ms > 4 && ms < 40) this._vsync += (ms - this._vsync) * 0.05;
    if (!busy || now < this._holdUntil || document.hidden) { this._t = this._n = 0; return; }
    if (ms > 250) { this._t = this._n = 0; return; } // tab switch / one-off stall: not a rendering speed signal
    this._t += ms; this._n++;
    if (this._t < 1000) return;
    const avg = this._t / this._n;
    this._t = this._n = 0;
    this._sinceUp++;
    if (avg > Math.max(20, this._vsync * 1.15)) { // under ~50 fps (or clearly below the screen's rate)
      this._good = 0;
      const severe = avg > 30; // under ~33 fps: act now, and in bigger steps
      if (!severe && ++this._bad < 2 && this._sinceUp > 3) return; // otherwise two slow seconds in a row
      this._bad = 0;
      if (this._sinceUp <= 3) this.ceiling = Math.max(this.minScale, this.scale - 0.1); // the last step up was too much
      if (this.scale > this.minScale + 0.01) this.setScale(avg > 40 ? this.minScale : this.scale - (severe ? 0.2 : 0.12));
      else if (this.bloom) { this.bloom = false; this.emit('bloom'); }
      else if (this.glass) { this.glass = false; this.emit('glass'); }
      this.hold(severe ? 800 : 1200);
    } else if (avg < 17.5) { // a solid 57+ fps: maybe give some sharpness back
      this._bad = 0;
      if (++this._good >= 6 && this.scale < this.ceiling - 0.01) { this._good = 0; this._sinceUp = 0; this.setScale(this.scale + 0.1); this.hold(1000); }
    } else { this._bad = 0; this._good = 0; }
  },
  setScale(s) {
    const next = Math.round(Math.min(this.ceiling, Math.max(this.minScale, s)) * 100) / 100;
    if (next === this.scale) return;
    this.scale = next;
    this.emit('scale');
  },
  /** what: 'scale' | 'bloom' | 'glass' */
  emit(what) { this.listeners.forEach((f) => f(what)); },
};
if (new URLSearchParams(location.search).has('perf')) window.__perf = perf;

/**
 * Shared renderer setup. Shader error checking reads back compile logs from the GPU (a blocking call, and on
 * Windows it prints harmless driver warnings) — only do it when debugging (?debug).
 */
const DEBUG = new URLSearchParams(location.search).has('debug');
export function tuneRenderer(r) {
  r.debug.checkShaderErrors = DEBUG;
  return r;
}
