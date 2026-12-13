// The story sections under the journey: drag-to-compare, how to use, the oil finder and the FAQ.
// Everything here is plain HTML/SVG/CSS (no WebGL), so it costs almost nothing on slow machines.
import { BRAND, PRODUCTS, COMPARE, RITUALS, FINDER, FAQ } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
let api = null; // { startJourney, waLink, bottleSVG, observeReveals }
let uid = 0;

/** Wrap each word of a heading in a mask so it can rise into view (keeps <em> and other tags). */
export function splitWords(el) {
  if (!el || el.dataset.split === 'done') return;
  let i = 0;
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const w = document.createElement('span'); w.className = 'w';
          const inner = document.createElement('span'); inner.textContent = part; inner.style.setProperty('--i', i++);
          w.appendChild(inner); frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
  };
  walk(el);
  el.dataset.split = 'done';
}

// ───────────────────────── drag to compare ─────────────────────────
function glassSVG(side, S, mode) {
  const id = `g${uid++}`;
  const ours = side === 'ours';
  // tumbler: outer wall, inner (liquid) clip, liquid top at y=112
  const outer = 'M30 40 L45 322 Q47 342 67 342 L193 342 Q213 342 215 322 L230 40';
  const inner = 'M39 50 L53 318 Q55 332 70 332 L190 332 Q205 332 207 318 L221 50 Z';
  const R = (n) => { let s = n * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); };
  const r = R(ours ? 3 : 7);
  let bits = '';
  if (ours) {
    // suspended specks and a soft layer of sediment: it was never stripped
    for (let k = 0; k < 26; k++) {
      const x = 62 + r() * 136, y = 130 + r() * 185, s = 0.8 + r() * 2.2;
      bits += `<circle class="speck" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s.toFixed(1)}" style="--d:${(r() * -9).toFixed(2)}s" fill="${S.deep}" opacity="${(0.25 + r() * 0.4).toFixed(2)}"/>`;
    }
    bits += `<ellipse cx="130" cy="330" rx="74" ry="9" fill="${S.deep}" opacity=".55"/>`;
    for (let k = 0; k < 18; k++) bits += `<circle cx="${(70 + r() * 120).toFixed(1)}" cy="${(320 + r() * 9).toFixed(1)}" r="${(1 + r() * 2.4).toFixed(1)}" fill="${S.deep}" opacity=".7"/>`;
  } else {
    // perfectly clear: a couple of crisp bubbles and a hard glare
    for (let k = 0; k < 6; k++) bits += `<circle class="bub" cx="${(80 + r() * 100).toFixed(1)}" cy="${(180 + r() * 130).toFixed(1)}" r="${(2 + r() * 3).toFixed(1)}" fill="none" stroke="#fff" stroke-opacity=".75" style="--d:${(r() * -6).toFixed(2)}s"/>`;
  }
  return `<svg class="cmp-glass" viewBox="0 0 260 372" aria-hidden="true">
    <defs>
      <linearGradient id="lq${id}" x1="0" x2="1"><stop offset="0" stop-color="${S.deep}"/><stop offset=".3" stop-color="${S.oil}"/><stop offset=".62" stop-color="${S.oil}"/><stop offset="1" stop-color="${S.deep}"/></linearGradient>
      <linearGradient id="lv${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${ours ? 0.12 : 0.28}"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${ours ? 0.28 : 0.08}"/></linearGradient>
      <radialGradient id="sf${id}" cx=".4" cy=".4" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".5" stop-color="${S.oil}"/><stop offset="1" stop-color="${S.deep}"/></radialGradient>
      <clipPath id="cl${id}"><path d="${inner}"/></clipPath>
      <radialGradient id="hz${id}" cx=".45" cy=".45" r=".6"><stop offset="0" stop-color="#fff6dc" stop-opacity=".55"/><stop offset="1" stop-color="#fff6dc" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse cx="130" cy="352" rx="98" ry="12" fill="#000" opacity=".16"/>
    <ellipse cx="130" cy="352" rx="70" ry="8" fill="${S.oil}" opacity="${ours ? 0.35 : 0.2}"/>
    <path d="${outer}" fill="#fff" fill-opacity="${ours ? 0.18 : 0.3}"/>
    <g clip-path="url(#cl${id})">
      <rect x="0" y="112" width="260" height="240" fill="url(#lq${id})"/>
      <rect x="0" y="112" width="260" height="240" fill="url(#lv${id})"/>
      ${ours ? `<ellipse cx="118" cy="205" rx="80" ry="70" fill="url(#hz${id})"/><ellipse cx="160" cy="270" rx="60" ry="50" fill="url(#hz${id})" opacity=".7"/>` : ''}
      ${bits}
      <ellipse class="surface" cx="130" cy="112" rx="86" ry="9" fill="url(#sf${id})"/>
    </g>
    <path d="${outer}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="2.4"/>
    <ellipse cx="130" cy="40" rx="100" ry="11" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="2.4"/>
    <path d="M52 66 L64 318" stroke="#fff" stroke-opacity="${ours ? 0.55 : 0.85}" stroke-width="7" stroke-linecap="round"/>
    <path d="M200 70 L190 300" stroke="#fff" stroke-opacity=".3" stroke-width="3" stroke-linecap="round"/>
    <path d="M70 336 Q130 346 190 336" stroke="#fff" stroke-opacity=".6" stroke-width="3" fill="none" stroke-linecap="round"/>
  </svg>`;
}

function thermoSVG(S, side) {
  const max = 250, y0 = 262, y1 = 28; // bulb top → tube top
  const h = ((y0 - y1) * clamp(S.temp, 0, max)) / max;
  const hot = S.temp > 120;
  const col = hot ? '#E2431E' : side === 'ours' ? S.oil : '#7FA7C9';
  let ticks = '';
  for (let t = 0; t <= max; t += 50) {
    const y = y0 - ((y0 - y1) * t) / max;
    ticks += `<line x1="44" x2="52" y1="${y}" y2="${y}" /><text x="56" y="${y + 4}">${t}°</text>`;
  }
  return `<svg class="cmp-thermo${hot ? ' hot' : ''}" viewBox="0 0 92 300" aria-hidden="true">
    <rect x="18" y="14" width="22" height="256" rx="11" class="tube"/>
    <rect x="24.5" y="${y0 - h}" width="9" height="${h + 12}" rx="4.5" fill="${col}" class="merc" style="--h:${h}px"/>
    <circle cx="29" cy="276" r="17" fill="${col}"/>
    <circle cx="24" cy="271" r="5" fill="#fff" opacity=".45"/>
    <g class="ticks">${ticks}</g>
  </svg>`;
}

function sideHTML(side, S, mode) {
  return `
    <div class="cmp-bg-word" aria-hidden="true">${S.name}</div>
    <div class="cmp-label"><b>${S.name}</b><small>${S.sub}</small></div>
    <ul class="cmp-points">${S.points.map(([h, t], i) => `<li style="--i:${i}"><b>${h}</b><span>${t}</span></li>`).join('')}</ul>
    <div class="cmp-stage">
      <div class="cmp-temp"><b class="${S.tempLabel ? 'word' : ''}">${S.tempLabel || `${S.temp > 120 ? '>' : '<'}${S.temp > 120 ? 200 : S.temp} °C`}</b>${thermoSVG(S, side)}</div>
      ${glassSVG(side, S, mode)}
    </div>`;
}

function renderCompare(mode) {
  const C = COMPARE[mode];
  $('#cmp-eyebrow').textContent = C.eyebrow;
  const t = $('#cmp-title'); t.innerHTML = C.title; delete t.dataset.split; splitWords(t);
  $('#cmp-ours').innerHTML = sideHTML('ours', C.ours, mode);
  $('#cmp-theirs').innerHTML = sideHTML('theirs', C.theirs, mode);
  $('#cmp-handle').setAttribute('aria-label', `Compare ${C.ours.name} with ${C.theirs.name}`);
}

function initCompare() {
  const cmp = $('#cmp'), handle = $('#cmp-handle');
  let x = 50, dragging = false, anim = 0;
  const set = (v) => {
    x = clamp(v, 3, 97);
    cmp.style.setProperty('--x', `${x}%`);
    cmp.classList.toggle('ours-wins', x > 72); cmp.classList.toggle('theirs-wins', x < 28);
    handle.setAttribute('aria-valuenow', String(Math.round(x)));
  };
  const at = (e) => { const r = cmp.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 100; };
  const tween = (to, ms) => new Promise((res) => {
    const from = x, t0 = performance.now(), my = ++anim;
    const step = (now) => {
      if (my !== anim) return res();
      const k = Math.min(1, (now - t0) / ms), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      set(from + (to - from) * e);
      k < 1 ? requestAnimationFrame(step) : res();
    };
    requestAnimationFrame(step);
  });
  cmp.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    anim++; dragging = true; cmp.classList.add('dragging');
    cmp.setPointerCapture(e.pointerId);
    set(at(e));
  });
  cmp.addEventListener('pointermove', (e) => { if (dragging) set(at(e)); });
  const end = () => { dragging = false; cmp.classList.remove('dragging'); };
  cmp.addEventListener('pointerup', end); cmp.addEventListener('pointercancel', end);
  handle.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -5, ArrowRight: 5, Home: -100, End: 100 }[e.key];
    if (d === undefined) return;
    e.preventDefault(); anim++; set(x + d);
  });
  // first time it scrolls into view: sweep the divider once so people see it moves
  const io = new IntersectionObserver(async ([en]) => {
    if (!en.isIntersecting) return;
    io.disconnect();
    cmp.classList.add('in');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    await new Promise((r) => setTimeout(r, 700));
    await tween(30, 900); await tween(70, 1100); await tween(50, 800);
  }, { threshold: 0.45 });
  io.observe(cmp);
  // the little liquid animations only run while the panel is on screen
  new IntersectionObserver(([en]) => cmp.classList.toggle('live', en.isIntersecting)).observe(cmp);
  set(50);
}

// ───────────────────────── how to use ─────────────────────────
const ICONS = {
  tadka: '<path d="M6 34h38c0 9-8 15-19 15S6 43 6 34z"/><path d="M44 36l14-5"/><g class="pop"><circle cx="16" cy="26" r="2.2"/><circle cx="25" cy="20" r="2.2"/><circle cx="33" cy="27" r="2.2"/></g><path class="steam" d="M18 14c-2-3 2-5 0-8M30 12c-2-3 2-5 0-8"/>',
  fry: '<path d="M8 30c0 12 10 20 24 20s24-8 24-20z"/><path d="M4 30h56"/><g class="pop"><circle cx="22" cy="24" r="3"/><circle cx="34" cy="21" r="2.4"/><circle cx="43" cy="25" r="2"/></g><path d="M24 50l-3 6M40 50l3 6"/>',
  jar: '<rect x="16" y="20" width="32" height="34" rx="8"/><rect x="14" y="12" width="36" height="8" rx="3"/><path class="fill" d="M18 38c8-4 20 4 28 0v8c0 4-3 6-6 6H24c-3 0-6-2-6-6z"/><circle cx="26" cy="44" r="2"/><circle cx="36" cy="42" r="2"/>',
  drizzle: '<path d="M38 6l12 12-16 16-6-2-4-6z"/><path d="M24 26l-6 6"/><g class="drip"><path d="M14 40c0 3 2 5 4 5s4-2 4-5-4-8-4-8-4 5-4 8z"/></g><path d="M6 54c8 4 44 4 52 0"/>',
  warm: '<path d="M8 36h48c0 10-10 18-24 18S8 46 8 36z"/><rect x="24" y="14" width="16" height="26" rx="5"/><rect x="28" y="8" width="8" height="6" rx="2"/><path class="steam" d="M14 30c-2-3 2-5 0-8M50 30c-2-3 2-5 0-8"/>',
  part: '<path d="M10 22c10-10 34-10 44 0"/><path d="M10 22v6M18 16v8M26 13v8M34 12v8M42 13v8M50 16v8"/><path class="drip" d="M32 34c0 3 2 5 4 5s4-2 4-5-4-8-4-8-4 5-4 8z"/><path d="M14 50h36"/>',
  massage: '<circle cx="32" cy="32" r="22" class="ring"/><path d="M22 40v-14a3 3 0 0 1 6 0v10M28 34v-12a3 3 0 0 1 6 0v12M34 34v-10a3 3 0 0 1 6 0v12c0 6-4 10-10 10h-2c-4 0-6-2-8-5l-4-6"/>',
  rest: '<path d="M44 12a18 18 0 1 0 10 28A16 16 0 0 1 44 12z"/><path class="twinkle" d="M14 14l2 4 4 2-4 2-2 4-2-4-4-2 4-2zM50 50l1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5 3-1.5z"/>',
};

/** Line icons for the promise cards. */
export const PROMISE_ICONS = {
  flaskX: '<path d="M25 8h14M28 8v14L15 47a6 6 0 0 0 5 9h24a6 6 0 0 0 5-9L36 22V8"/><path d="M20 40h24"/><path class="x" d="M9 55L55 9"/>',
  thermo: '<path d="M28 12a4 4 0 0 1 8 0v26a10 10 0 1 1-8 0z"/><path class="merc" d="M32 46V26"/><path d="M42 16h6M42 24h6M42 32h6"/>',
  seeds: '<ellipse cx="22" cy="24" rx="7" ry="10" transform="rotate(-25 22 24)"/><ellipse cx="42" cy="22" rx="7" ry="10" transform="rotate(20 42 22)"/><ellipse cx="32" cy="44" rx="7" ry="10"/><path d="M32 38v12"/>',
  clock: '<circle cx="32" cy="35" r="21"/><path d="M32 22v13l9 6"/><path d="M26 7h12M32 7v7"/>',
  bottleX: '<path d="M27 6h10v8l6 8v32a4 4 0 0 1-4 4H25a4 4 0 0 1-4-4V22l6-8z"/><path d="M21 34h22"/><path class="x" d="M9 55L55 9"/>',
  leaf: '<path d="M12 52C12 28 28 12 54 10c-2 26-18 42-42 42z"/><path d="M12 52L40 24M26 38h10M32 32v-9"/>',
  flame: '<path d="M32 6c4 10 14 16 14 30a14 14 0 0 1-28 0c0-8 4-12 6-16 2 6 4 8 6 8 0-8-2-14 2-22z"/><path d="M32 50a6 6 0 0 1-6-6c0-4 3-6 4-9 3 3 8 5 8 9a6 6 0 0 1-6 6z"/>',
  calendar: '<rect x="10" y="14" width="44" height="40" rx="6"/><path d="M10 26h44M22 8v10M42 8v10"/><path d="M19 36h6M29 36h6M39 36h6M19 45h6M29 45h6"/>',
  heart: '<path d="M32 53S9 39.5 9 24.5A11.5 11.5 0 0 1 32 19a11.5 11.5 0 0 1 23 5.5C55 39.5 32 53 32 53z"/>',
  drop: '<path d="M32 7c8 12 17 21 17 32a17 17 0 0 1-34 0c0-11 9-20 17-32z"/><path d="M24 40a8.5 8.5 0 0 0 8 8"/>',
  sprout: '<path d="M32 55V29"/><path d="M32 35C32 24 24 18 12 18c0 11 8 17 20 17z"/><path d="M32 29c0-13 8-21 21-21 0 13-8 21-21 21z"/><path d="M18 55h28"/>',
};

function renderRituals(mode) {
  const R = RITUALS[mode];
  $('#rit-eyebrow').textContent = R.eyebrow;
  const t = $('#rit-title'); t.innerHTML = R.title; delete t.dataset.split; splitWords(t);
  const grid = $('#rit-grid');
  grid.classList.toggle('is-steps', !!R.steps);
  grid.innerHTML = R.items.map((it, i) => `
    <article class="rit" style="--i:${i}" data-reveal>
      <div class="rit-top"><span class="rit-num">${String(i + 1).padStart(2, '0')}</span><svg class="rit-icon ic-${it.icon}" viewBox="0 0 64 64" aria-hidden="true">${ICONS[it.icon] || ''}</svg></div>
      <h3>${it.title}</h3>
      <p>${it.text}</p>
      <span class="rit-tip">${it.tip}</span>
    </article>`).join('');
}

// ───────────────────────── oil finder ─────────────────────────
const finder = { mode: null, step: 0, scores: {}, picks: [] };
function renderFinder(mode) {
  const F = FINDER[mode];
  $('#fd-eyebrow').textContent = F.eyebrow;
  const t = $('#fd-title'); t.innerHTML = F.title; delete t.dataset.split; splitWords(t);
  finder.mode = mode; finder.step = 0; finder.scores = {}; finder.picks = [];
  finder.busy = false; finder.run = (finder.run || 0) + 1; // cancels any answer still animating
  showQuestion();
}
function showQuestion() {
  const F = FINDER[finder.mode];
  const body = $('#fd-body');
  const q = F.questions[finder.step];
  const n = F.questions.length;
  body.innerHTML = `
    <div class="fd-progress" aria-hidden="true">${F.questions.map((_, i) => `<i class="${i < finder.step ? 'done' : i === finder.step ? 'on' : ''}"></i>`).join('')}</div>
    <div class="fd-q fd-enter">
      <span class="fd-count">Question ${finder.step + 1} of ${n}</span>
      <h3>${q.q}</h3>
      <div class="fd-options">${q.options.map(([label], i) => `<button class="fd-opt" data-i="${i}" style="--i:${i}" data-cursor="Pick">${label}</button>`).join('')}</div>
      ${finder.step ? '<button class="fd-back">← Back</button>' : ''}
    </div>`;
  $$('.fd-opt', body).forEach((b) => b.addEventListener('click', () => answer(+b.dataset.i, b)));
  $('.fd-back', body)?.addEventListener('click', () => {
    if (finder.busy) return;
    finder.step--; const last = finder.picks.pop();
    for (const [id, v] of Object.entries(last.points)) finder.scores[id] -= v;
    showQuestion();
  });
}
function answer(i, btn) {
  if (finder.busy) return; // a double-click or a second tap must not count twice
  const F = FINDER[finder.mode];
  const q0 = F.questions[finder.step];
  if (!q0) return;
  finder.busy = true;
  const run = finder.run = (finder.run || 0) + 1;
  const [label, points] = q0.options[i];
  finder.picks.push({ label, points });
  for (const [id, v] of Object.entries(points)) finder.scores[id] = (finder.scores[id] || 0) + v;
  btn.classList.add('picked');
  const q = $('#fd-body .fd-q');
  setTimeout(() => {
    if (run !== finder.run) return; // the oil type was switched meanwhile
    q?.classList.add('fd-leave');
    setTimeout(() => {
      if (run !== finder.run) return;
      finder.busy = false;
      finder.step++;
      finder.step < F.questions.length ? showQuestion() : showResult();
    }, 260);
  }, 240);
}
function showResult() {
  const list = PRODUCTS[finder.mode];
  const ranked = [...list].sort((a, b) => (finder.scores[b.id] || 0) - (finder.scores[a.id] || 0));
  const P = ranked[0], alt = ranked[1];
  const body = $('#fd-body');
  body.innerHTML = `
    <div class="fd-progress" aria-hidden="true">${FINDER[finder.mode].questions.map(() => '<i class="done"></i>').join('')}</div>
    <div class="fd-result fd-enter" style="--oil:${P.oil};--oil-deep:${P.oilDeep}">
      <div class="fd-bottle"><div class="fd-glow"></div>${api.bottleSVG(P)}</div>
      <div class="fd-copy">
        <span class="fd-count">Your match</span>
        <h3>${P.name}</h3>
        <p class="fd-local">${P.local}</p>
        <p>${P.tagline}</p>
        <div class="fd-why">${finder.picks.map((p) => `<span>${p.label}</span>`).join('')}</div>
        <div class="fd-actions">
          <button class="btn btn-primary fd-go">See how it’s made <i>→</i></button>
          <a class="btn btn-ghost" href="${api.waLink(`Hi ${BRAND.full}! The oil finder suggested ${P.name}. Could you tell me more?`)}" target="_blank" rel="noopener">Ask on WhatsApp</a>
        </div>
        <button class="fd-again">↺ Start again${alt ? ` · or try <b>${alt.name}</b>` : ''}</button>
      </div>
    </div>`;
  $('.fd-go', body).addEventListener('click', (e) => api.startJourney(P.id, e.clientX, e.clientY));
  $('.fd-again', body).addEventListener('click', () => { finder.step = 0; finder.scores = {}; finder.picks = []; finder.busy = false; showQuestion(); });
}

// ───────────────────────── FAQ ─────────────────────────
function renderFaq(mode) {
  const list = $('#faq-list');
  list.innerHTML = FAQ[mode].map(([q, a], i) => `
    <div class="qa" data-reveal style="--i:${i}">
      <button class="qa-q" aria-expanded="false" id="qa${i}" aria-controls="qa${i}-a"><span>${q}</span><i aria-hidden="true"></i></button>
      <div class="qa-a" id="qa${i}-a" role="region" aria-labelledby="qa${i}"><div><p>${a}</p></div></div>
    </div>`).join('');
  $$('.qa-q', list).forEach((b) => b.addEventListener('click', () => {
    const open = b.getAttribute('aria-expanded') !== 'true';
    $$('.qa-q', list).forEach((o) => { o.setAttribute('aria-expanded', 'false'); o.parentElement.classList.remove('open'); });
    if (open) { b.setAttribute('aria-expanded', 'true'); b.parentElement.classList.add('open'); }
  }));
}

// ───────────────────────── public ─────────────────────────
export function initSections(a) {
  api = a;
  initCompare();
  $$('.sec-head h2[data-split]').forEach(splitWords);
}
export function renderSections(mode) {
  renderCompare(mode);
  renderRituals(mode);
  renderFinder(mode);
  renderFaq(mode);
  api.observeReveals();
}
