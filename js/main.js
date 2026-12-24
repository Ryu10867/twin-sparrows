import { BRAND, PRODUCTS, MODES } from './data.js';
import { Hero } from './hero.js';
import { Showcase } from './showcase.js';
import { BottleViewer } from './bottle.js';
import { OilCursor } from './cursor.js';
import { perf } from './perf.js';
import { initSections, renderSections, splitWords, PROMISE_ICONS } from './sections.js';
import { initOrder } from './order.js';
import { sparrowsSVG } from './logo.js';
import { initChat } from './chat.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// tell the safety net in index.html that the scripts are running (if a slow download already tripped it, undo it)
window.__siteBooted = true;
if (document.documentElement.classList.contains('js-failed')) {
  document.documentElement.classList.remove('js-failed');
  $('#js-note').hidden = true;
  $$('.side').forEach((a) => a.setAttribute('href', '#products'));
}
const params = new URLSearchParams(location.search);
const SHOT = params.has('shot');
const finePointer = matchMedia('(pointer: fine)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let oil = null; // the oil-drop cursor (desktop only)
let chat = null; // Gubbi, the chat assistant (set up at boot)

for (const m of ['edible', 'hair']) PRODUCTS[m].forEach((p) => { p.mode = m; });
const ALL = [...PRODUCTS.edible, ...PRODUCTS.hair];

const SEED_COLORS = {
  peanut: '#B8663F', peanutPod: '#DCC195', mustard: '#6B2F1D', silique: '#A9A04F', sesame: '#EEDDB5', capsule: '#9AA24E',
  sunflower: '#3a383b', sunflowerKernel: '#E9DEC4', flax: '#8E5527', flaxPod: '#C9A55F', coconut: '#8A5E34', copra: '#F3ECDD',
  amla: '#B6CB5C', onion: '#8C3052', kalonji: '#1C1918', almond: '#A3653A', almondShell: '#CFA673', castor: '#7E5B47',
  leaf: '#5E8C3A', curry: '#3F7B30', bhringraj: '#2E5A26', daisy: '#F4F1E6', hibiscus: '#CC1F3B', rosemary: '#5A7650',
};

const state = {
  mode: params.get('mode') === 'hair' ? 'hair' : 'edible',
  product: null, split: 50, splitTarget: 50, hover: null,
  process: null, processReady: false, processFailed: false, active: -99,
  mouse: { x: 0, y: 0, cx: innerWidth / 2, cy: innerHeight / 2, rx: innerWidth / 2, ry: innerHeight / 2 },
  size: null,
};

// ── brand + contact details (all from BRAND in data.js) ──────
const LOGO = sparrowsSVG();
$$('[data-logo]').forEach((el) => { if (!el.firstElementChild) el.innerHTML = LOGO; });
$$('[data-brand]').forEach((el) => { el.textContent = BRAND.name; });
$$('[data-brand-full]').forEach((el) => { el.textContent = BRAND.full; });
$$('[data-brand-sub]').forEach((el) => { el.textContent = BRAND.sub; });
$$('[data-brand-tag]').forEach((el) => { el.textContent = BRAND.tagline; });
const tel = `tel:${BRAND.phone.replace(/\s/g, '')}`;
for (const el of [$('#f-phone'), $('#v-phone')]) { el.textContent = BRAND.phone; el.href = tel; }
{ const np = $('#nav-phone'); np.href = tel; $('span', np).textContent = BRAND.phone; np.setAttribute('aria-label', `Call us on ${BRAND.phone}`); }
for (const el of [$('#f-address'), $('#v-address')]) el.replaceChildren(...BRAND.address.flatMap((line, i) => (i ? [document.createElement('br'), line] : [line])));
for (const el of [$('#f-dir'), $('#v-dir'), $('#footer-dir')]) el.href = BRAND.maps;
const waLink = (text) => `https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(text)}`;
$('#footer-wa').href = waLink(`Hi ${BRAND.full}, I'd like to know more about your oils.`);
$('#f-wa').href = $('#footer-wa').href;
$('#v-wa').href = waLink(`Hi ${BRAND.full}! I'd like to visit your store. What are your timings?`);
$('#fab').href = $('#footer-wa').href;
$('#faq-wa').href = waLink(`Hi ${BRAND.full}, I have a question about your oils.`);
document.title = `${BRAND.full} — Wood-pressed oils, churned every day · Electronic City, Bengaluru`;

// ── SVG bottle illustration ──────────────────────────────────
let uidN = 0;
function bottleSVG(P) {
  const id = `b${uidN++}`;
  const hair = P.mode === 'hair';
  const body = hair
    ? 'M42 70 C42 62 47 57 53 55 L53 38 L67 38 L67 55 C73 57 78 62 78 70 L78 198 C78 204 74 208 68 208 L52 208 C46 208 42 204 42 198 Z'
    : 'M28 100 C28 82 41 73 50 64 L50 42 L70 42 L70 64 C79 73 92 82 92 100 L92 197 C92 203.5 87 208 80.5 208 L39.5 208 C33 208 28 203.5 28 197 Z';
  const fy = hair ? 78 : 96;
  const wave = `M-60 ${fy} q15 -5 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 V232 H-60 Z`;
  const label = hair
    ? `<rect x="46" y="112" width="28" height="66" rx="3" fill="#123426"/><rect x="48.5" y="114.5" width="23" height="61" rx="2" fill="none" stroke="#D8B25A" stroke-width=".8"/><text x="60" y="150" text-anchor="middle" font-family="Fraunces, serif" font-size="7" fill="#F3EAD3" transform="rotate(-90 60 146)">${P.name.split(' ')[0]}</text>`
    : `<rect x="32" y="124" width="56" height="50" rx="4" fill="#FBF3E2"/><rect x="35" y="127" width="50" height="44" rx="3" fill="none" stroke="#B8801E" stroke-width=".8"/><text x="60" y="146" text-anchor="middle" font-family="Fraunces, serif" font-size="8.5" font-weight="600" fill="#2A1B0E">${P.name.split(' ')[0]}</text><text x="60" y="158" text-anchor="middle" font-family="Manrope, sans-serif" font-size="4.6" letter-spacing="1" fill="#B8801E">COLD PRESSED</text>`;
  const cap = hair
    ? '<rect x="50" y="14" width="20" height="26" rx="4" fill="#1d3b2b"/><rect x="50" y="34" width="20" height="3" fill="#D8B25A"/>'
    : '<rect x="46" y="24" width="28" height="20" rx="3.5" fill="#B8801E"/><rect x="46" y="28" width="28" height="2" fill="#8e5f12"/><rect x="46" y="33" width="28" height="2" fill="#8e5f12"/>';
  return `<svg class="bottle-svg" viewBox="0 0 120 220" aria-hidden="true">
  <defs>
    <clipPath id="c${id}"><path d="${body}"/></clipPath>
    <linearGradient id="l${id}" x1="0" x2="1"><stop offset="0" stop-color="${P.oilDeep}"/><stop offset=".42" stop-color="${P.oil}"/><stop offset=".68" stop-color="${P.oil}"/><stop offset="1" stop-color="${P.oilDeep}"/></linearGradient>
    <linearGradient id="g${id}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".22" stop-color="#fff" stop-opacity=".06"/><stop offset=".78" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".28"/></linearGradient>
  </defs>
  <ellipse cx="60" cy="210" rx="${hair ? 26 : 38}" ry="5" fill="rgba(0,0,0,.14)"/>
  <path d="${body}" fill="${hair ? 'rgba(150,90,30,.32)' : 'rgba(255,255,255,.45)'}"/>
  <g clip-path="url(#c${id})"><path class="wave" d="${wave}" fill="url(#l${id})"/><path class="wave wave-2" d="${wave}" fill="${P.oil}" opacity=".35"/></g>
  <path d="${body}" fill="url(#g${id})" stroke="rgba(255,255,255,.7)" stroke-width="1"/>
  ${label}${cap}
  <rect x="${hair ? 46 : 33}" y="${hair ? 64 : 104}" width="3.5" height="${hair ? 120 : 84}" rx="1.75" fill="#fff" opacity=".55"/>
</svg>`;
}

function seedsHTML(P, n = 7) {
  const kinds = P.herbs || [P.seed, P.pod].filter(Boolean);
  let h = '';
  for (let i = 0; i < n; i++) {
    const k = kinds[i % kinds.length];
    const a = (i / n) * Math.PI * 2 + 0.6;
    const x = 50 + Math.cos(a) * (30 + (i % 3) * 6), y = 48 + Math.sin(a) * (30 + (i % 2) * 8);
    const leafy = ['leaf', 'curry', 'bhringraj', 'rosemary'].includes(k);
    h += `<span class="seed${leafy ? ' leafy' : ''}" style="--x:${x}%;--y:${y}%;--c:${SEED_COLORS[k] || '#c9a'};--r:${(i * 47) % 360}deg;--d:${i * 0.35}s;--s:${0.7 + (i % 3) * 0.25}"></span>`;
  }
  return h;
}

// ── product grid ─────────────────────────────────────────────
function renderProducts(mode) {
  const M = MODES[mode];
  $('#products-eyebrow').textContent = M.label;
  $('#products-title').innerHTML = M.title;
  $('#products-sub').textContent = M.sub;
  const grid = $('#product-grid');
  grid.innerHTML = PRODUCTS[mode].map((P, i) => `
    <article class="card${state.product?.id === P.id ? ' selected' : ''}" data-id="${P.id}" style="--oil:${P.oil};--oil-deep:${P.oilDeep};--i:${i}" tabindex="0" role="button" aria-label="See how ${P.name} is made" data-cursor="View">
      <div class="card-visual">
        <div class="card-glow"></div>
        ${seedsHTML(P)}
        ${bottleSVG(P)}
        <span class="card-index">${String(i + 1).padStart(2, '0')}</span>
        <span class="card-now">Now showing</span>
      </div>
      <div class="card-body">
        <span class="card-local">${P.local}</span>
        <h3>${P.name}</h3>
        <p>${P.tagline}</p>
        <div class="card-tags">${P.tags.map((t) => `<span>${t}</span>`).join('')}</div>
        <span class="card-cta">See how it’s made <i>→</i></span>
      </div>
    </article>`).join('');
  $$('.card', grid).forEach((el) => {
    el.addEventListener('click', () => selectProduct(el.dataset.id));
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectProduct(el.dataset.id); } });
    if (finePointer) {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.setProperty('--rx', `${(0.5 - py) * 9}deg`);
        el.style.setProperty('--ry', `${(px - 0.5) * 11}deg`);
        el.style.setProperty('--mx', `${px * 100}%`);
        el.style.setProperty('--my', `${py * 100}%`);
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    }
  });
  grid.classList.remove('in');
  void grid.offsetWidth;
  grid.classList.add('in');
}

// ── 3D bottle showcase (the oil options) ─────────────────────
let showcase = null;
let scBuild = Promise.resolve(); // resolves when the current bottles are built and their shaders compiled
let viewer = null, viewerFailed = false;
const scInfo = { shown: null };
function renderOptions(mode) {
  const M = MODES[mode];
  $('#sc-mode').textContent = M.label;
  const title = mode === 'hair' ? 'Pick your ritual' : 'Choose your oil';
  $('#sc-title').textContent = title;
  if (!showcase) { renderProducts(mode); return; }
  scBuild = showcase.setProducts(PRODUCTS[mode], mode, title);
  $('#sc-labels').innerHTML = PRODUCTS[mode].map((P, i) => `
    <button class="sc-label" data-id="${P.id}" style="--oil:${P.oil}" data-cursor="View">
      ${P.badge ? `<span class="sc-badge">${P.badge}</span>` : ''}
      <span class="sc-num">${String(i + 1).padStart(2, '0')}</span><b>${P.name}</b><small>${P.local}</small>
    </button>`).join('');
  scLabels = $$('#sc-labels .sc-label');
  scLabels.forEach((b) => {
    b.addEventListener('click', (e) => startJourney(b.dataset.id, e.clientX, e.clientY));
    b.addEventListener('pointerenter', () => setInfo(ALL.find((p) => p.id === b.dataset.id)));
  });
  setInfo(PRODUCTS[mode][0]);
}
function setInfo(P) {
  if (!P || scInfo.shown === P.id) return;
  scInfo.shown = P.id;
  const box = $('#sc-info');
  box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');
  box.style.setProperty('--oil', P.oil);
  $('#sc-local').textContent = P.local;
  $('#sc-name').textContent = P.name;
  $('#sc-tag').textContent = P.tagline;
  $('#sc-go').dataset.id = P.id;
}
function showcaseProgress() {
  const r = $('#showcase-track').getBoundingClientRect();
  return clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
}
let scLabels = [];
let scHover = -2;
const scCanvas = $('#showcase-canvas');
const narrow = matchMedia('(max-width: 760px)'); // phones: the bottle labels are hidden
function updateShowcaseUI() {
  const pos = showcase.labelPositions();
  const active = showcase.hover >= 0 ? showcase.hover : showcase.portrait ? showcase.focus : -1;
  if (!narrow.matches) scLabels.forEach((el, i) => {
    const p = pos[i]; if (!p) return;
    el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${(p.y + 14).toFixed(1)}px, 0) translateX(-50%)`;
    el.style.opacity = p.a.toFixed(3);
    el.classList.toggle('on', i === active);
    el.classList.toggle('selected', state.product?.id === el.dataset.id);
  });
  if (active >= 0) setInfo(showcase.items[active]?.P);
  if (showcase.hover !== scHover) {
    scHover = showcase.hover;
    scCanvas.style.cursor = scHover >= 0 ? 'pointer' : '';
    if (scHover >= 0) scCanvas.dataset.cursor = 'View'; else delete scCanvas.dataset.cursor;
  }
}

/** The five promises (from the pamphlet), drawn in the site's own line-icon style. */
function renderPromise(mode) {
  const M = MODES[mode];
  const t = $('#promise-title'); t.innerHTML = M.promiseTitle; delete t.dataset.split; splitWords(t);
  $('#promise-grid').innerHTML = M.promise.map((it, i) => `
    <div class="promise-item" data-reveal style="--i:${i}">
      <span class="promise-badge"><svg class="promise-icon" viewBox="0 0 64 64" aria-hidden="true">${PROMISE_ICONS[it.icon] || ''}</svg></span>
      <h3>${it.title}</h3>
      <p>${it.text}</p>
    </div>`).join('');
  observeReveals();
}

// ── mode switching ───────────────────────────────────────────
function positionPill() {
  const btn = $(`#switch button[data-mode="${state.mode}"]`);
  const pill = $('#switch .switch-pill');
  pill.style.width = `${btn.offsetWidth}px`;
  pill.style.transform = `translateX(${btn.offsetLeft}px)`;
  $$('#switch button').forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
}

// ── buttery scrolling: wheel input eases toward its target instead of jumping ──
const glide = { on: finePointer && !reduced && !SHOT, y: 0, target: 0, active: false };
const maxScroll = () => Math.max(0, document.documentElement.scrollHeight - innerHeight);
function scrollToY(y, instant = false) {
  y = clamp(y, 0, maxScroll());
  if (instant || !glide.on) { glide.active = false; glide.y = glide.target = y; window.scrollTo(0, y); return; }
  if (!glide.active) glide.y = scrollY;
  // a long way off (e.g. "Visit us" from the top, past the whole 3D journey): skip most of the distance at once and
  // glide only the last stretch — gliding through every 3D step on the way took seconds and could stutter
  if (Math.abs(y - glide.y) > innerHeight * 3) {
    glide.y = y - Math.sign(y - glide.y) * innerHeight * 0.9;
    glide.written = undefined;
    window.scrollTo(0, glide.y);
  }
  glide.target = y; glide.active = true;
}
function scrollToEl(el, offset = 0, instant = false) {
  scrollToY((typeof el === 'string' ? $(el) : el).getBoundingClientRect().top + scrollY + offset, instant);
}
if (glide.on) {
  addEventListener('wheel', (e) => {
    if (e.ctrlKey) return;
    if (e.target.closest?.('.order, .gb-panel')) return; // let the basket list and the chat scroll by themselves
    e.preventDefault();
    if (curtain.busy) return;
    const dy = e.deltaMode === 1 ? e.deltaY * 36 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    if (!glide.active) glide.y = glide.target = scrollY;
    glide.target = clamp(glide.target + dy, 0, maxScroll());
    glide.active = true;
  }, { passive: false });
  addEventListener('keydown', () => { glide.active = false; });
}
function glideFrame(dt) {
  if (!glide.active) return;
  // something else moved the page (scrollbar drag, keyboard, a jump): let it win instead of dragging it back
  // (pageY is refreshed by the scroll event our own scrollTo fires, so this costs no extra layout)
  if (glide.written !== undefined && Math.abs(pageY - glide.written) > 2.5) { glide.active = false; glide.written = undefined; return; }
  glide.y += (glide.target - glide.y) * (1 - Math.exp(-dt * 8.5));
  if (Math.abs(glide.target - glide.y) < 0.5) { glide.y = glide.target; glide.active = false; }
  window.scrollTo(0, glide.y);
  glide.written = glide.active ? clamp(glide.y, 0, pageMax) : undefined;
}

// ── liquid page transitions: a circle of colour floods the screen, the page changes underneath,
//    then the colour drains away (fades, or shrinks into a point — e.g. the bottle's oil becoming the seed) ──
const curtain = { el: null, blob: null, busy: false, from: null };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const frames = (n = 2) => new Promise((r) => { const step = () => (n-- <= 0 ? r() : requestAnimationFrame(step)); step(); });
function luminance(hex) { const c = parseInt(hex.slice(1), 16); return (0.299 * ((c >> 16) & 255) + 0.587 * ((c >> 8) & 255) + 0.114 * (c & 255)) / 255; }
const stopAnims = (el) => el.getAnimations().forEach((a) => a.cancel());
async function cover({ x, y, bg, ink = '#fff', kicker = '', title = '', sub = '', dur = 850 }) {
  const el = curtain.el || (curtain.el = $('#curtain'));
  const blob = curtain.blob || (curtain.blob = $('#curtain-blob'));
  curtain.busy = true;
  stopAnims(el); stopAnims(blob);
  // a circle centred on the click, just big enough to reach the farthest corner, scaled up from nothing
  const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 30;
  Object.assign(blob.style, { width: `${2 * R}px`, height: `${2 * R}px`, left: `${x - R}px`, top: `${y - R}px`, background: bg });
  el.style.color = ink;
  $('#curtain-kicker').textContent = kicker; $('#curtain-title').textContent = title; $('#curtain-sub').textContent = sub;
  el.classList.add('on');
  curtain.from = { x, y, R };
  oil?.setTarget('', false); // the button under the pointer is about to disappear
  setTimeout(() => el.classList.add('show-text'), dur * 0.4);
  await blob.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }],
    { duration: dur, easing: 'cubic-bezier(.7,0,.25,1)', fill: 'forwards' }).finished;
}
async function reveal({ to = null, dur = 900 } = {}) {
  const el = curtain.el, blob = curtain.blob;
  el.classList.remove('show-text', 'waiting');
  await wait(180);
  const { x, y } = curtain.from;
  if (to) {
    // the colour drains away into a point (e.g. the oil shrinking into the spinning ingredient)
    await blob.animate([{ transform: 'translate(0px, 0px) scale(1)' }, { transform: `translate(${to.x - x}px, ${to.y - y}px) scale(0)` }],
      { duration: dur, easing: 'cubic-bezier(.65,0,.3,1)', fill: 'forwards' }).finished;
  } else {
    await el.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.06)' }],
      { duration: dur, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished;
  }
  el.classList.remove('on');
  stopAnims(el); stopAnims(blob);
  curtain.busy = false;
  refreshCursor();
  perf.hold(1200); // the new scene is still settling in: don't judge the frame rate yet
}
/** After the page changed under a still pointer, update the cursor's ring/label for whatever is there now. */
function refreshCursor() {
  if (!oil || !oil.inside) return;
  const t = document.elementFromPoint(oil.m.x, oil.m.y)?.closest('[data-cursor], a, button, [role="button"]');
  oil.setTarget(t?.dataset?.cursor || '', !!t);
}
const darkBg = (mode) => mode === 'hair'
  ? 'radial-gradient(circle closest-side, #24573a 0%, #0a1d14 45%, #030805 100%)'
  : 'radial-gradient(circle closest-side, #a03a28 0%, #4a130d 45%, #150403 100%)';
const transitionsOn = () => !SHOT && !reduced && !!showcase;

/** Landing side → the bottle showcase. */
async function goToOptions(mode, x = innerWidth / 2, y = innerHeight / 2) {
  if (curtain.busy) return;
  if (!transitionsOn()) { selectMode(mode, { scroll: true }); return; }
  const split = $('#split');
  if (scrollY < innerHeight * 0.5) { state.splitTarget = mode === 'edible' ? 100 : 0; split.dataset.choose = mode; hero?.splash(mode); }
  await cover({ x, y, bg: darkBg(mode), kicker: BRAND.full, title: MODES[mode].label, sub: mode === 'hair' ? 'Pick your ritual' : 'Choose your oil' });
  selectMode(mode);
  scrollToEl('#products', 0, true);
  showcase.replay();
  state.split = state.splitTarget = 50;
  delete split.dataset.choose;
  onScroll();
  await frames(3);
  await reveal({ dur: 850 });
}

/** Bottle → the journey: the bottle's oil floods the screen, then drains into the spinning ingredient. */
async function startJourney(id, x = innerWidth / 2, y = innerHeight / 2) {
  if (curtain.busy) return;
  const P = ALL.find((p) => p.id === id);
  if (!P) return;
  if (!transitionsOn()) { selectProduct(id); return; }
  const light = luminance(P.oil) > 0.72;
  const covering = cover({
    x, y, ink: light ? '#2A1B0E' : '#fff',
    bg: `radial-gradient(circle closest-side, ${P.oil} 0%, ${P.oil} 22%, ${P.oilDeep} 100%)`,
    kicker: P.local, title: P.name, sub: 'From a single seed to a sealed bottle',
  });
  // The flood is a compositor animation, so the oil's scene can be built while it is still spreading
  // (once it has actually started on screen) — the visitor waits on the full-screen title much less.
  await frames(2);
  const job = selectProduct(id, { scroll: false });
  await covering;
  const tc = performance.now();
  performance.mark('sj-covered');
  // still building a moment after the flood? show a progress line, so the tap clearly worked
  const slow = setTimeout(() => curtain.el.classList.add('waiting'), 500);
  await job;
  performance.mark('sj-selected');
  scrollToY(scrollYForP(-1), true);
  if (state.process) { state.process.p = state.process.pTarget = -1; }
  onScroll(); updateOverlay(-1);
  await frames(3);
  await wait(Math.max(0, 450 - (performance.now() - tc))); // leave the title up long enough to read
  clearTimeout(slow);
  performance.mark('sj-frames');
  const f = $('#stage-frame').getBoundingClientRect();
  await reveal({ to: { x: f.left + f.width / 2, y: f.top + f.height * 0.36 }, dur: 1050 });
}

/** Journey / details → back to the bottle showcase. */
async function backToOptions(x = innerWidth / 2, y = innerHeight / 2) {
  if (curtain.busy) return;
  if (!transitionsOn()) { scrollToEl('#products', showcase ? 0 : -40); return; }
  await cover({ x, y, bg: darkBg(state.mode), kicker: BRAND.full, title: MODES[state.mode].label, sub: 'Choose another', dur: 750 });
  scrollToEl('#products', 0, true);
  showcase.replay();
  onScroll();
  await frames(3);
  await reveal({ dur: 750 });
}

/** follow: the journey below the bottles is always on the page — when the range changes, it switches to that
 *  range's first oil (selectProduct passes false, because it is about to show an oil of its own). */
function selectMode(mode, { scroll = false, follow = true } = {}) {
  const changed = mode !== state.mode;
  state.mode = mode;
  document.body.dataset.mode = mode;
  oil?.setTheme(mode);
  $('meta[name="theme-color"]').content = mode === 'hair' ? '#14342A' : '#76231A';
  positionPill();
  if (changed) {
    renderOptions(mode);
    renderPromise(mode);
    renderSections(mode);
    chat?.setMode(mode);
    if (follow && state.product && state.product.mode !== mode) selectProduct(PRODUCTS[mode][0].id, { scroll: false, auto: true });
  }
  if (scroll) scrollToEl('#products', showcase ? 0 : -40);
}

// ── process (3D journey) ─────────────────────────────────────
let processModule = null;
let processJob = null;
/** Create the journey's 3D scene once (shared promise, so two callers can't create two WebGL contexts). */
function ensureProcess() {
  return processJob || (processJob = (async () => {
    try {
      processModule = processModule || await import('./process.js');
      state.process = new processModule.ProcessScene($('#process-canvas'), { preserve: SHOT });
      resizeProcess();
    } catch (err) {
      console.warn('3D process unavailable:', err);
      state.processFailed = true;
      $('#process').classList.add('no-webgl');
    }
    return state.process;
  })());
}

function resizeProcess() {
  if (!state.process) return;
  const f = $('#stage-frame');
  state.process.resize(Math.max(1, f.clientWidth), Math.max(1, f.clientHeight));
}

function buildOverlay(P) {
  const N = P.steps.length;
  $('#intro-name').textContent = P.name;
  $('#intro-sub').textContent = `From a single seed to a sealed bottle · ${N} steps · scroll to follow`;
  // the journey sits in the page's normal scroll, so let visitors switch oils right here
  const others = PRODUCTS[P.mode].filter((Q) => Q !== P);
  $('#intro-oils').innerHTML = `<span>Or follow</span>${others.map((Q) => `<button class="intro-oil" data-id="${Q.id}" style="--oil:${Q.oil}" data-cursor="View"><i aria-hidden="true"></i>${Q.name.replace(/( Hair)? Oil$/, '')}</button>`).join('')}`;
  $$('#intro-oils .intro-oil').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); startJourney(b.dataset.id, e.clientX, e.clientY); }));
  $('#day-unit').textContent = P.grow?.unit || 'Day';
  $('#hud-name').textContent = P.name;
  $('#step-cards').innerHTML = P.steps.map((s, i) => `
    <article class="step-card" data-i="${i}">
      <div class="step-num"><span>${String(i + 1).padStart(2, '0')}</span><small>/ ${String(N).padStart(2, '0')}</small></div>
      <span class="step-kicker">${s.kicker}</span>
      <h3>${s.title}</h3>
      <p>${s.text}</p>
      <ul class="step-facts">${(s.facts || []).map((f) => `<li>${f}</li>`).join('')}</ul>
      ${i === N - 1 ? `<button class="btn btn-primary step-cta">Order ${P.name} <i>→</i></button>` : ''}
    </article>`).join('');
  $('#step-cards .step-cta')?.addEventListener('click', () => scrollToEl('#detail', -20));
  $('#step-rail').innerHTML = P.steps.map((s, i) => `<button data-i="${i}" aria-label="Step ${i + 1}: ${s.kicker}"><i></i><span><b>${String(i + 1).padStart(2, '0')}</b>${s.kicker}</span></button>`).join('');
  $$('#step-rail button').forEach((b) => b.addEventListener('click', () => scrollToStep(+b.dataset.i)));
  $('#process-track').style.height = `${(N + 0.4) * 100 + 100}vh`;
  state.active = -99;
}

function trackMetrics() {
  const track = $('#process-track');
  const r = track.getBoundingClientRect();
  return { top: r.top + scrollY, total: r.height - innerHeight, rectTop: r.top };
}
function processP() {
  const N = state.product.steps.length;
  const m = trackMetrics();
  return -1 + clamp(-m.rectTop / m.total, 0, 1) * (N + 0.4);
}
function scrollYForP(p) {
  const N = state.product.steps.length;
  const m = trackMetrics();
  return m.top + ((p + 1) / (N + 0.4)) * m.total;
}
function scrollToStep(i) { scrollToY(scrollYForP(i)); }

function updateOverlay(p) {
  const P = state.product;
  const N = P.steps.length;
  const idx = p < -0.5 ? -1 : clamp(Math.round(p), 0, N - 1);
  if (idx !== state.active) {
    state.active = idx;
    $$('#step-cards .step-card').forEach((c, i) => { c.classList.toggle('active', i === idx); c.classList.toggle('past', i < idx); });
    $$('#step-rail button').forEach((b, i) => { b.classList.toggle('active', i === idx); b.classList.toggle('done', i < idx); });
    $('#intro-card').classList.toggle('active', idx === -1);
    $('#process-stage').classList.toggle('started', idx >= 0);
    $('#hud-step').textContent = idx < 0 ? `${N} steps` : `Step ${idx + 1} of ${N} · ${P.steps[idx].kicker}`;
  }
  setStyle(ui.hudFill, 'transform', `scaleX(${clamp((p + 1) / N, 0, 1).toFixed(4)})`);
  // growth clock: Day 0 → Day 120 (or months / years) while the plant grows
  const gi = state.process?.growInfo;
  if (gi && gi.T > 0.95 && gi.T < 4.75) {
    const f = clamp((gi.T - 1.05) / 3.0, 0, 1);
    const n = String(Math.round(f * gi.max));
    if (ui.dayNum.textContent !== n) ui.dayNum.textContent = n;
    setStyle(ui.dayFill, 'transform', `scaleX(${f.toFixed(4)})`);
    ui.day.classList.add('on');
  } else ui.day.classList.remove('on');
}
// per-frame UI: look elements up once, and only touch the DOM when a value really changes
const ui = { hudFill: $('#hud-fill'), day: $('#day-counter'), dayNum: $('#day-num'), dayFill: $('#day-fill') };
function setStyle(el, prop, v) { if (el['_' + prop] !== v) { el['_' + prop] = v; el.style[prop] = v; } }

/** auto: shown by default (the page's first oil), not picked by the visitor — leave the floating WhatsApp button generic. */
function fillDetail(P, { auto = false } = {}) {
  const hair = P.mode === 'hair';
  $('#detail-local').textContent = P.local;
  $('#detail-name').textContent = P.name;
  $('#detail-desc').textContent = P.desc;
  const dv = $('#detail-visual');
  dv.style.setProperty('--oil', P.oil);
  if (!viewerFailed) {
    try {
      if (!viewer) {
        dv.innerHTML = '<canvas id="detail-canvas"></canvas>';
        viewer = new BottleViewer($('#detail-canvas'), { preserve: SHOT });
        if (SHOT) window.__viewer = viewer;
      }
      viewer.setProduct(P, P.mode, hair ? '#163326' : '#8A2D21', hair ? '#21473A' : '#C9803A');
      dv.querySelector('.detail-tag')?.remove();
      if (P.badge) dv.insertAdjacentHTML('beforeend', `<span class="detail-tag">${P.badge}</span>`);
      if (!dv.querySelector('.detail-pack')) dv.insertAdjacentHTML('beforeend', '<span class="detail-pack"><i></i><b></b></span><span class="detail-spin" aria-hidden="true">↻ Drag to spin</span>');
      $('#detail-canvas').dataset.cursor = 'Spin';
      requestAnimationFrame(() => viewer.resize(dv.clientWidth, dv.clientHeight));
    } catch (e) { console.warn('3D viewer unavailable', e); viewerFailed = true; viewer = null; }
  }
  if (viewerFailed) dv.innerHTML = `<div class="detail-glow" style="--oil:${P.oil}"></div>${seedsHTML(P, 9)}${bottleSVG(P)}`;
  $('#detail-benefits').innerHTML = P.benefits.map((b) => `<li><i aria-hidden="true"></i>${b}</li>`).join('');
  $('#detail-uses-title').textContent = hair ? 'Best for' : 'Perfect for';
  $('#detail-uses').innerHTML = P.uses.map((u) => `<span>${u}</span>`).join('');
  const sizes = $('#detail-sizes');
  sizes.innerHTML = P.sizes.map((s, i) => `<button class="${i === 1 || P.sizes.length === 1 ? 'on' : ''}" data-size="${s}">${s}</button>`).join('');
  const setWa = (picked = !auto) => {
    const size = $('#detail-sizes .on')?.dataset.size || P.sizes[0];
    $('#wa-btn').href = waLink(`Hi ${BRAND.full}! I'd like to order ${P.name} (${size}).`);
    $('#fab').href = picked ? $('#wa-btn').href : $('#footer-wa').href;
    // the 3D pack follows the chosen size (bottle → jar → tin)
    if (viewer && !viewerFailed) {
      const cap = viewer.setSize(size);
      const pack = dv.querySelector('.detail-pack b');
      if (pack && pack.textContent !== cap) { pack.textContent = cap; pack.parentElement.classList.remove('pop'); void pack.offsetWidth; pack.parentElement.classList.add('pop'); }
    }
  };
  $$('button', sizes).forEach((b) => b.addEventListener('click', () => { $$('button', sizes).forEach((x) => x.classList.toggle('on', x === b)); setWa(true); }));
  // three other oils from the same range, each opening its own journey
  const list = PRODUCTS[P.mode], at = list.indexOf(P);
  const more = [1, 2, 3].map((k) => list[(at + k) % list.length]);
  $('#more-list').innerHTML = more.map((Q) => `
    <button class="more" data-id="${Q.id}" style="--oil:${Q.oil}" data-cursor="View">
      <span class="more-bottle">${bottleSVG(Q)}</span>
      <span class="more-text"><b>${Q.name}</b><small>${Q.local}</small></span>
      <i aria-hidden="true">→</i>
    </button>`).join('');
  $$('#more-list .more').forEach((b) => b.addEventListener('click', (e) => startJourney(b.dataset.id, e.clientX, e.clientY)));
  if (!$('#detail-sizes .on')) $('#detail-sizes button')?.classList.add('on');
  setWa();
}

async function selectProduct(id, { scroll = true, auto = false } = {}) {
  const P = ALL.find((p) => p.id === id);
  if (!P) return;
  if (P.mode !== state.mode) selectMode(P.mode, { follow: false });
  // already showing (or still building) this oil: reuse that instead of building it again
  const same = state.product?.id === P.id && state.productJob;
  // picked = the visitor chose this oil (not just the range's first one, shown by default) — Gubbi uses it as "this oil"
  state.picked = same ? state.picked || !auto : !auto;
  state.product = P;
  if (showcase) showcase.selectedId = P.id;
  $$('.card').forEach((c) => c.classList.toggle('selected', c.dataset.id === id));
  $('#process').hidden = false;
  $('#detail').hidden = false;
  if (same) {
    if (!auto) $('#fab').href = $('#wa-btn').href; // the visitor has now picked it themselves
    if (scroll) scrollToEl('#process');
    return state.productJob;
  }
  state.processReady = false;
  buildOverlay(P);
  fillDetail(P, { auto });
  observeReveals();
  $('#process-stage').classList.add('loading');
  if (scroll) scrollToEl('#process');
  return (state.productJob = (async () => {
    const ps = await ensureProcess();
    if (ps && state.product === P) {
      resizeProcess();
      await ps.setProduct(P, P.mode);
      if (state.product !== P) return;
      state.processReady = true;
      ps.p = ps.pTarget = processP();
      // get the rest of the journey (and the 3D bottle below it) ready while the visitor reads
      warm.jobs = [() => state.product === P && ps.warmNext(), () => state.product === P && !!viewer?.warmNext()];
      pumpWarm(1200);
    }
    if (state.product !== P) return;
    $('#process-stage').classList.remove('loading');
    updateOverlay(ps ? ps.p : -1);
  })());
}

// ── background warm-up ───────────────────────────────────────
// Each job readies some upcoming 3D in small pieces (see warm.js); on slow graphics a piece can still hold the
// page for a moment, so pieces only run while the visitor isn't scrolling (reading a step, looking at a bottle).
const warm = { jobs: [], timer: 0, lastInput: 0 };
for (const ev of ['wheel', 'touchmove', 'keydown', 'pointerdown', 'scroll']) addEventListener(ev, () => { warm.lastInput = performance.now(); }, { passive: true });
function pumpWarm(delay = 60) {
  if (warm.timer || !warm.jobs.length || SHOT) return;
  warm.timer = setTimeout(function tick() {
    warm.timer = 0;
    if (!warm.jobs.length) return;
    const quiet = () => performance.now() - warm.lastInput > 900 && !curtain.busy && !glide.active && !(state.process && Math.abs(state.process.pTarget - state.process.p) > 0.02);
    if (!quiet()) { warm.timer = setTimeout(tick, 250); return; }
    const run = () => {
      if (!quiet()) { pumpWarm(250); return; } // they started scrolling while we waited for an idle moment
      let more = false;
      try { more = warm.jobs[0](); } catch (e) { console.warn('warm-up failed', e); }
      if (!more) warm.jobs.shift();
      perf.hold(400); // a deliberate pause, not a slow device: don't let the frame-rate governor react to it
      pumpWarm();
    };
    if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 300 }); else run();
  }, delay);
}

// ── hero interactions ────────────────────────────────────────
let hero = null;
try { hero = new Hero($('#hero-canvas'), { preserve: SHOT }); } catch (e) { console.warn('Hero WebGL unavailable', e); document.body.classList.add('no-hero-gl'); }
const isVertical = () => innerWidth < 760;

$$('.side').forEach((side) => {
  const m = side.dataset.side;
  side.addEventListener('pointerenter', () => { if (!isVertical()) { state.hover = m; state.splitTarget = m === 'edible' ? 58 : 42; } });
  side.addEventListener('focus', () => { state.hover = m; });
  side.addEventListener('click', (e) => {
    e.preventDefault();
    goToOptions(m, e.clientX || innerWidth / 2, e.clientY || innerHeight / 2);
  });
});
$('#split').addEventListener('pointerleave', () => { if (!curtain.busy) { state.hover = null; state.splitTarget = 50; } });
const centerOf = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
$$('#switch button').forEach((b) => b.addEventListener('click', () => {
  const m = b.dataset.mode;
  // already looking at the bottles → just swap them; anywhere else → liquid transition to the bottles
  if (vis.showcase && !curtain.busy) selectMode(m);
  else goToOptions(m, ...centerOf(b));
}));
$$('[data-goto]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); goToOptions(a.dataset.goto, e.clientX, e.clientY); }));
$('#hud-back').addEventListener('click', (e) => backToOptions(e.clientX, e.clientY));
$('#explore-btn').addEventListener('click', (e) => backToOptions(e.clientX, e.clientY));
$('#hud-skip').addEventListener('click', () => scrollToEl('#detail', -20));
$('#sc-go').addEventListener('click', (e) => { if ($('#sc-go').dataset.id) startJourney($('#sc-go').dataset.id, e.clientX, e.clientY); });

// showcase: create it, and route pointer events into the 3D bottles
try {
  showcase = new Showcase($('#showcase-canvas'), { preserve: SHOT, instant: SHOT });
  const cv = $('#showcase-canvas');
  cv.addEventListener('pointermove', (e) => showcase.pointer(e.offsetX, e.offsetY));
  cv.addEventListener('pointerleave', () => showcase.pointerLeave());
  cv.addEventListener('click', (e) => {
    showcase.pointer(e.offsetX, e.offsetY);
    const i = showcase.pick();
    if (i >= 0) startJourney(showcase.items[i].P.id, e.clientX, e.clientY);
  });
  if (SHOT) window.__sc = showcase;
} catch (e) {
  console.warn('Showcase WebGL unavailable', e);
  showcase = null;
  $('#products').classList.add('no-webgl');
}
$('#intro-card').addEventListener('click', () => scrollToStep(0));

// ── nav state, reveals, counters ─────────────────────────────
const nav = $('#nav');
let pageY = scrollY; // last known scroll position (read here, where layout is already up to date)
let pageMax = maxScroll();
function onScroll() {
  const y = pageY = scrollY;
  pageMax = maxScroll();
  nav.classList.toggle('scrolled', y > 30);
  nav.classList.toggle('on-hero', y < 80);
  const stage = $('#process-stage');
  const inProcess = !$('#process').hidden && (() => { const r = $('#process-track').getBoundingClientRect(); return r.top < 60 && r.bottom > innerHeight - 60; })();
  nav.classList.toggle('in-process', inProcess);
  const sr = $('#showcase-track').getBoundingClientRect();
  nav.classList.toggle('on-dark', !!showcase && sr.top < 70 && sr.bottom > 70);
  document.body.classList.toggle('in-showcase', !!showcase && sr.top < 1 && sr.bottom > innerHeight - 1);
  document.body.classList.toggle('in-journey', inProcess);
  $('#fab').classList.toggle('show', y > innerHeight * 0.8);
  document.body.classList.toggle('past-hero', y > innerHeight * 0.8); // the corner buttons stay off the two-sided landing screen
  stage.classList.toggle('pinned', inProcess);
}
addEventListener('scroll', onScroll, { passive: true });

let revealIO = null;
function observeReveals() {
  if (!revealIO) {
    revealIO = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('in');
        revealIO.unobserve(e.target);
        $$('.count', e.target).forEach(countUp);
      }
    }, { threshold: 0.18 });
  }
  $$('[data-reveal]:not(.in)').forEach((el) => revealIO.observe(el));
}
function countUp(el) {
  const n = +el.dataset.n; const t0 = performance.now(); const dur = 1400;
  const step = (now) => {
    const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    el.textContent = Math.round(n * e);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// visibility of the WebGL canvases (pause when off screen)
const vis = { hero: true, process: false, showcase: false, detail: false };
new IntersectionObserver(([e]) => { vis.detail = e.isIntersecting; }).observe($('#detail-visual'));
new IntersectionObserver(([e]) => { vis.hero = e.isIntersecting; }).observe($('#top'));
// no margin here: the showcase starts right under the hero, and a margin kept it rendering (unseen) the whole
// time a visitor was on the hero — doubling the GPU work there. Its canvas keeps its last frame, so no flash.
new IntersectionObserver(([e]) => { vis.showcase = e.isIntersecting; }).observe($('#showcase-track'));
new IntersectionObserver(([e]) => { vis.process = e.isIntersecting; }, { rootMargin: '100px' }).observe($('#process-track'));

// ── oil-drop cursor (mouse / trackpad only) ──────────────────
if (finePointer && !SHOT) {
  oil = new OilCursor();
  oil.setTheme(state.mode);
  addEventListener('pointermove', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    oil.move(e.clientX, e.clientY);
    const t = e.target.closest?.('[data-cursor], a, button, [role="button"]');
    oil.setTarget(t?.dataset?.cursor || '', !!t);
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => oil.leave());
  addEventListener('blur', () => oil.leave());
  addEventListener('pointerdown', (e) => { if (!e.pointerType || e.pointerType === 'mouse') oil.splash(e.clientX, e.clientY); });
}
addEventListener('pointermove', (e) => {
  state.mouse.x = (e.clientX / innerWidth) * 2 - 1;
  state.mouse.y = -((e.clientY / innerHeight) * 2 - 1);
}, { passive: true });

// ── sizing ───────────────────────────────────────────────────
function resize() {
  const h = $('#top');
  hero?.resize(h.clientWidth, h.clientHeight);
  if (showcase) { const s = $('#showcase-stage'); showcase.resize(s.clientWidth, s.clientHeight); }
  if (viewer) { const d = $('#detail-visual'); viewer.resize(d.clientWidth, d.clientHeight); }
  resizeProcess();
  positionPill();
}
addEventListener('resize', resize);

// ── main loop ────────────────────────────────────────────────
let last = performance.now();
const heroEl = $('#top');
const detailEl = $('#detail');
let splitShown = -1;
function loop(now) {
  const raw = now - last;
  const dt = Math.max(0, Math.min(0.05, raw / 1000)); // first rAF can be stamped before `last`
  last = now;
  const t = now / 1000;
  // read layout first, then write: reading after a style change forces an extra layout every frame
  const ps = state.process;
  const scOn = showcase && (vis.showcase || SHOT);
  const psOn = ps && state.processReady && state.product && (vis.process || SHOT);
  const sp = scOn ? showcaseProgress() : 0;
  const pp = psOn ? processP() : 0;
  let drew = false;
  state.split += (state.splitTarget - state.split) * (1 - Math.exp(-dt * 6));
  // the hero halves are resized through a CSS variable: only touch it while it actually moves
  // (writing it every frame re-laid-out and repainted the whole hero, 60 times a second)
  if (Math.abs(state.split - splitShown) > 0.004) { splitShown = state.split; heroEl.style.setProperty('--split', state.split.toFixed(3)); }
  if (hero && vis.hero) { hero.frame(dt, t, state.split, state.hover, isVertical(), state.mouse); drew = true; }
  if (scOn) { showcase.frame(dt, t, sp); updateShowcaseUI(); drew = true; }
  if (viewer && (vis.detail || SHOT) && !detailEl.hidden) { viewer.frame(dt, t); drew = true; }
  if (psOn) {
    ps.pTarget = pp;
    ps.setMouse(state.mouse.x, state.mouse.y);
    ps.frame(dt, t);
    updateOverlay(ps.p);
    drew = true;
  }
  glideFrame(dt);
  oil?.frame(dt);
  marqueeFrame(dt);
  perf.sample(raw, drew && !curtain.busy);
  requestAnimationFrame(loop);
}

// the marquee band leans and speeds up with how fast you scroll
const marq = { el: $('.marquee'), anim: null, lastY: pageY, v: 0, skew: 0, rate: 1, on: false };
new IntersectionObserver(([e]) => { marq.on = e.isIntersecting; }).observe(marq.el);
function marqueeFrame(dt) {
  const y = pageY; // reading scrollY here (after this frame's style writes) would force an extra layout
  if (dt > 0) marq.v += ((y - marq.lastY) / dt - marq.v) * (1 - Math.exp(-dt * 7));
  marq.lastY = y;
  if (!marq.on || reduced) return;
  marq.anim = marq.anim || $('.marquee-track').getAnimations()[0] || null;
  const sk = clamp(-marq.v * 0.0045, -9, 9);
  if (Math.abs(sk - marq.skew) > 0.05) { marq.skew = sk; marq.el.style.setProperty('--skew', `${sk.toFixed(2)}deg`); }
  const rate = 1 + Math.min(5, Math.abs(marq.v) / 350);
  if (marq.anim && Math.abs(rate - marq.rate) > 0.05) { marq.rate = rate; marq.anim.updatePlaybackRate(rate); }
}

// buttons lean toward the pointer a little ("magnetic"), then spring back
if (finePointer && !reduced) {
  let magEl = null;
  const MAG = '.btn, .nav-cta, .nav-acct, .fab, .hud-back, .side-cta, .fd-opt';
  addEventListener('pointermove', (e) => {
    const el = e.target.closest?.(MAG);
    if (magEl && magEl !== el) { magEl.classList.remove('pull'); magEl.style.translate = '0px 0px'; magEl = null; }
    if (!el) return;
    if (!el.classList.contains('magnetic')) el.classList.add('magnetic');
    magEl = el; el.classList.add('pull');
    const r = el.getBoundingClientRect();
    const dx = clamp((e.clientX - (r.left + r.width / 2)) * 0.22, -10, 10), dy = clamp((e.clientY - (r.top + r.height / 2)) * 0.3, -7, 7);
    el.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`;
  }, { passive: true });
}
// the governor changed the resolution (or switched the glow off): re-apply sizes to every 3D canvas
perf.onChange((what) => { if (what === 'scale') resize(); });
if (params.has('perf')) console.info(`[perf] tier=${perf.tier} gpu="${perf.gpu}"`);
if (params.has('debug')) window.__dbg = { state, get viewer() { return viewer; }, get showcase() { return showcase; }, perf };

// ── boot ─────────────────────────────────────────────────────
document.body.dataset.mode = state.mode;
initSections({ startJourney, waLink, bottleSVG, observeReveals });
document.querySelectorAll('h2[data-split]').forEach(splitWords);
renderOptions(state.mode);
renderPromise(state.mode);
renderSections(state.mode);
observeReveals();
// The making-of journey is part of the page's normal scroll (right under the bottles), not only behind a click:
// until the visitor picks an oil it follows the range's first one. Its section and the buy panel under it appear
// now, so the page never changes length later; the 3D scene is built behind the loader.
const journeyBoot = params.get('product') ? null : selectProduct(PRODUCTS[state.mode][0].id, { scroll: false, auto: true });

// the page stops scrolling under the basket drawer and the full-screen chat (phones) — either can hold it
const locks = new Set();
function lockPage(key, on) {
  if (on) locks.add(key); else locks.delete(key);
  document.documentElement.classList.toggle('locked', locks.size > 0);
  glide.active = false;
}
// order basket: collect oils + sizes, send them as one WhatsApp message
const order = initOrder({
  waLink, bottleSVG, all: ALL, brand: BRAND,
  onOpenChange: (open) => lockPage('order', open),
});
// Gubbi, the oil guide in the corner (js/chat.js, answers in js/assistant.js)
chat = initChat({
  all: ALL, bottleSVG, waLink, startJourney, order, scrollToEl, lock: lockPage,
  getMode: () => state.mode,
  getViewing: () => (state.picked ? state.product : null),
  getProduct: () => state.product,
});
$('#add-btn').addEventListener('click', (e) => {
  if (!state.product) return;
  const size = $('#detail-sizes .on')?.dataset.size || state.product.sizes[0];
  order.add(state.product, size, e.currentTarget);
  const b = e.currentTarget;
  b.classList.add('added'); b.firstChild.textContent = 'Added ✓ ';
  clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove('added'); b.firstChild.textContent = 'Add to order '; }, 1600);
});

// ── visit our store ──
// "See how we churn it" opens the first edible oil's journey (groundnut)
$('#visit-watch').addEventListener('click', (e) => startJourney(PRODUCTS.edible[0].id, e.clientX || innerWidth / 2, e.clientY || innerHeight / 2));
// "Scan for location" QR, like the pamphlet's — on bigger screens only (a phone can just tap "Get directions").
// The QR library (20 KB) loads only when the store card is close to the screen.
if (matchMedia('(min-width: 761px)').matches && !SHOT) {
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    const s = document.createElement('script');
    s.src = 'vendor/qrcode.min.js';
    s.onload = () => {
      try {
        const q = window.qrcode(0, 'L'); q.addData(BRAND.maps); q.make();
        const n = q.getModuleCount(); let d = '';
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
        $('#v-qr').innerHTML = `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges" role="img" aria-label="QR code with directions to the store"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="#1D3A2C"/></svg>`;
        $('#v-qr-box').hidden = false;
      } catch (err) { /* no QR: the directions button is still there */ }
    };
    document.head.appendChild(s);
  }, { rootMargin: '600px' });
  io.observe($('#visit'));
}

// in-page links glide instead of jumping
$$('a[href^="#"]:not([data-goto])').forEach((a) => a.addEventListener('click', (e) => {
  // read the href at click time: some of these start as "#" and are later given a WhatsApp link
  const id = a.getAttribute('href') || '';
  if (id[0] !== '#' || id.length < 2) return;
  let target = null;
  try { target = $(id); } catch { return; }
  if (!target) return;
  e.preventDefault();
  scrollToEl(id, id === '#top' ? 0 : -10);
}));
// the footer has its own WhatsApp button: tuck the floating one away there
new IntersectionObserver(([e]) => document.body.classList.toggle('at-footer', e.isIntersecting), { threshold: 0.15 }).observe($('#contact'));
resize();
onScroll();
requestAnimationFrame(loop);

const loader = $('#loader');
const hideLoader = () => {
  loader.classList.add('done'); document.body.classList.add('ready'); setTimeout(() => loader.remove(), 1200);
  if (!SHOT && !reduced && scrollY < innerHeight * 0.5) hero?.intro(0.15); // the drops fall into place
  else hero?.skipIntro();
};
// Set up the journey's 3D scene now, behind the loader (WebGL context, studio lighting, glow shaders), so
// choosing an oil later only has to build that oil's scene.
const processWarm = SHOT || params.get('product') ? Promise.resolve() : ensureProcess().then((ps) => ps?.warm(state.mode)).then(() => journeyBoot).catch(() => {});

// keep the loader up until fonts are in and the 3D shaders are compiled (capped), so the first seconds
// after it lifts are smooth even on a slow laptop
if (SHOT) hideLoader();
else {
  const t0 = performance.now();
  // real progress: the drop fills one step per thing that finishes loading
  const steps = [document.fonts.ready, hero?.ready, scBuild, processWarm].map((p, i) => Promise.resolve(p).catch(() => {}).then(() => performance.mark(`load-${['fonts', 'hero', 'showcase', 'journey'][i]}`)));
  const lines = ['Warming the ghani…', 'Pressing the seeds…', 'Filling the bottles…', 'Ready'];
  let done = 0;
  steps.forEach((p) => p.then(() => {
    done++;
    loader.style.setProperty('--p', (done / steps.length).toFixed(2));
    const sub = $('#loader-sub'); if (sub) sub.textContent = lines[done - 1];
  }));
  Promise.race([Promise.all(steps), new Promise((r) => setTimeout(r, 4500))])
    .then(() => { loader.style.setProperty('--p', '1'); setTimeout(hideLoader, Math.max(350, 1100 - (performance.now() - t0))); });
}

// screenshot / deep-link helpers: ?product=groundnut&p=2.5  or  ?y=1200  or ?hover=edible
(async () => {
  if (params.get('hover')) { state.hover = params.get('hover'); state.splitTarget = state.hover === 'edible' ? 58 : 42; state.split = state.splitTarget; }
  const pid = params.get('product');
  if (pid) {
    await selectProduct(pid, { scroll: false });
    const p = params.has('p') ? parseFloat(params.get('p')) : -1;
    window.scrollTo(0, scrollYForP(p));
    if (state.process) { state.process.p = state.process.pTarget = processP(); }
    onScroll();
  } else if (params.get('y')) {
    window.scrollTo(0, +params.get('y'));
    onScroll();
  }
})();
