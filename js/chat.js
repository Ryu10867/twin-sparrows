// ─────────────────────────────────────────────────────────────
//  Gubbi's chat window: the sparrow in the bottom-left corner, the "Still confused?" box at the
//  end of the page, little nudges at the right moments, typed answers with product cards that add
//  straight to the order basket, and voice questions (js/voice.js). What Gubbi says: js/assistant.js.
// ─────────────────────────────────────────────────────────────
import { sparrowSVG } from './logo.js';
import { createGubbi, suggestions } from './assistant.js';
import { createVoice } from './voice.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = () => matchMedia('(max-width: 760px)').matches;
const KEY = 'gubbi-chat-v1', TEASED = 'gubbi-teased-v1';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// **bold**, *italic*, new lines — Gubbi's answers are written in this tiny markup
const fmt = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*(?!\s)(.+?)\*(?=[\s.,!?)]|$)/g, '$1<em>$2</em>').replace(/\n/g, '<br>');
const store = {
  get(k, d) { try { return JSON.parse(sessionStorage.getItem(k)) ?? d; } catch (e) { return d; } },
  set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
};

const ICON = {
  mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/></svg>',
  send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  restart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9"/><path d="M4.5 4v5h5"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true" class="fill"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>',
  map: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.6"/></svg>',
  tel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/></svg>',
};
const VOICE_ERR = {
  'not-allowed': 'I can’t hear you — the microphone is blocked for this page. Allow it from the icon at the left of the address bar, or just type your question.',
  'audio-capture': 'I couldn’t find a microphone on this device. You can type your question instead.',
  'no-speech': 'I didn’t catch anything that time — tap the mic and try again, a little closer.',
  unsupported: 'Voice questions don’t work in this browser — please type your question.',
  failed: 'Sorry, my listening didn’t work this time. Please type your question, or try the mic again.',
};

export function initChat({ all, bottleSVG, waLink, startJourney, order, getMode, getViewing, getProduct, scrollToEl, lock }) {
  const SHOT = new URLSearchParams(location.search).has('shot');
  const byId = (id) => all.find((p) => p.id === id);
  const short = (P) => P.name.replace(/( Hair)? Oil$/, '');
  const brain = createGubbi({ wa: waLink, getMode, getViewing, orderIds: () => order.ids(), orderCount: () => order.count() });

  // ── markup ──
  const root = document.createElement('div');
  root.className = 'gb'; root.id = 'gubbi';
  root.innerHTML = `
    <div class="gb-tease" hidden>
      <button class="gb-tease-msg" type="button"></button>
      <button class="gb-tease-x" type="button" aria-label="Dismiss">${ICON.x}</button>
    </div>
    <button class="gb-launch" type="button" aria-controls="gb-panel" aria-expanded="false" aria-label="Chat with Gubbi, our oil guide">
      <span class="gb-ava">${sparrowSVG()}</span>
      <span class="gb-launch-txt"><b>Ask Gubbi</b><small>Your oil guide</small></span>
      <i class="gb-dot" aria-hidden="true"></i>
    </button>
    <section class="gb-panel" id="gb-panel" role="dialog" aria-label="Chat with Gubbi, our oil guide" aria-hidden="true">
      <header class="gb-head">
        <span class="gb-ava">${sparrowSVG()}</span>
        <div class="gb-title"><b>Gubbi</b><small><i aria-hidden="true"></i>Your oil guide · replies instantly</small></div>
        <button class="gb-icon gb-restart" type="button" aria-label="Start a new chat" title="Start a new chat">${ICON.restart}</button>
        <button class="gb-icon gb-x" type="button" aria-label="Close chat" title="Close">${ICON.x}</button>
      </header>
      <div class="gb-log" role="log" aria-live="polite"></div>
      <div class="gb-voice" hidden>
        <span class="gb-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
        <span class="gb-voice-txt">Listening…</span>
        <button class="gb-voice-stop" type="button">Done</button>
      </div>
      <form class="gb-form" autocomplete="off">
        <input class="gb-input" type="text" placeholder="Ask anything — or tap the mic" aria-label="Your question" maxlength="300" enterkeyhint="send">
        <button class="gb-mic" type="button" aria-label="Ask with your voice" title="Speak your question">${ICON.mic}<i class="gb-ring" aria-hidden="true"></i></button>
        <button class="gb-send" type="submit" aria-label="Send">${ICON.send}</button>
      </form>
      <p class="gb-foot">General guidance · every order is confirmed on WhatsApp</p>
    </section>`;
  document.body.appendChild(root);
  const panel = $('.gb-panel', root), log = $('.gb-log', root), form = $('.gb-form', root), input = $('.gb-input', root);
  const launch = $('.gb-launch', root), tease = $('.gb-tease', root), micBtn = $('.gb-mic', root);
  const vbar = $('.gb-voice', root), vtxt = $('.gb-voice-txt', root);

  let isOpen = false, queue = Promise.resolve(), skip = false;
  let history = store.get(KEY, null)?.history || [];
  const saved = store.get(KEY, null);
  if (saved?.ctx) brain.restore(saved.ctx);
  const save = () => { history = history.slice(-40); store.set(KEY, { history, ctx: brain.ctx }); };

  // ── rendering ──
  const stick = (force) => {
    const near = log.scrollHeight - log.scrollTop - log.clientHeight < 140;
    if (force || near) log.scrollTop = log.scrollHeight;
  };
  function addUser(text) {
    const m = document.createElement('div');
    m.className = 'gb-msg gb-user';
    m.innerHTML = `<div class="gb-bubble">${esc(text)}</div>`;
    log.appendChild(m); stick(true);
  }
  function note(text) { // a small system line (voice errors) — not part of the conversation
    const m = document.createElement('div');
    m.className = 'gb-msg gb-sys';
    m.textContent = text;
    log.appendChild(m); stick(true);
  }
  function cardHTML(c) {
    const P = byId(c.id); if (!P) return '';
    return `<div class="gb-card" data-id="${P.id}" style="--oil:${P.oil};--oil-deep:${P.oilDeep}">
      <span class="gb-card-bottle">${bottleSVG(P)}</span>
      <div class="gb-card-body">
        <b>${esc(P.name)}</b><small>${esc(P.local)}</small>
        <p>${esc(c.why || P.tagline)}</p>
        <div class="gb-sizes" role="group" aria-label="Pack size">${P.sizes.map((s) => `<button type="button" class="gb-size${s === c.size ? ' on' : ''}" data-size="${esc(s)}" aria-pressed="${s === c.size}">${esc(s)}</button>`).join('')}</div>
        <div class="gb-card-acts"><button type="button" class="gb-add">Add to order <i>+</i></button><button type="button" class="gb-watch">How it’s made <i>→</i></button></div>
      </div>
    </div>`;
  }
  function extras(m, r) {
    const parts = [];
    if (r.products?.length) parts.push(`<div class="gb-cards">${r.products.map(cardHTML).join('')}</div>`);
    if (r.after) parts.push(`<div class="gb-after">${fmt(r.after)}</div>`);
    if (r.links?.length) parts.push(`<div class="gb-links">${r.links.map((l) => `<a class="gb-link gb-${l.kind}" href="${esc(l.href)}"${l.kind === 'tel' ? '' : ' target="_blank" rel="noopener"'}>${ICON[l.kind] || ''}<span>${esc(l.label)}</span></a>`).join('')}</div>`);
    if (r.chips?.length) parts.push(`<div class="gb-chips">${r.chips.map((c, i) => `<button type="button" class="gb-chip" data-i="${i}" style="--i:${i}">${esc(typeof c === 'string' ? c : c.label)}</button>`).join('')}</div>`);
    m.insertAdjacentHTML('beforeend', parts.join(''));
    m._chips = r.chips || [];
  }
  /** Type the answer out, letter by letter (keeps the bold/italic tags intact). */
  function typeInto(el, html, instant) {
    el.innerHTML = html;
    if (instant) return Promise.resolve();
    const nodes = []; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) nodes.push(w.currentNode);
    const full = nodes.map((n) => n.textContent);
    const total = full.reduce((a, s) => a + s.length, 0);
    nodes.forEach((n) => { n.textContent = ''; });
    el.classList.add('typing');
    const dur = clamp(total * 13, 280, 1700);
    const t0 = performance.now();
    return new Promise((res) => {
      const step = (now) => {
        let k = skip ? total : Math.floor(total * Math.min(1, (now - t0) / dur));
        for (let i = 0; i < nodes.length; i++) { const take = Math.min(full[i].length, k); nodes[i].textContent = full[i].slice(0, take); k -= take; }
        stick();
        if (!skip && now - t0 < dur) requestAnimationFrame(step);
        else { el.classList.remove('typing'); res(); }
      };
      requestAnimationFrame(step);
    });
  }
  async function render(r, { instant = false, record = true } = {}) {
    const fast = instant || reduced;
    if (!fast && !skip) {
      const t = document.createElement('div');
      t.className = 'gb-msg gb-bot gb-typing';
      t.innerHTML = '<div class="gb-bubble" aria-label="Gubbi is typing"><i></i><i></i><i></i></div>';
      log.appendChild(t); stick(true);
      root.classList.add('thinking');
      await wait(clamp(320 + r.text.length * 1.6, 420, 950));
      t.remove(); root.classList.remove('thinking');
    }
    const m = document.createElement('div');
    m.className = 'gb-msg gb-bot';
    m.innerHTML = '<div class="gb-bubble"></div>';
    log.appendChild(m);
    await typeInto(m.firstChild, fmt(r.text), fast || skip);
    extras(m, r);
    if (!fast) m.classList.add('gb-in');
    // a long answer (text + oil cards) is taller than the window: show it from its first line, not its last
    const top = m.offsetTop - 14;
    if (log.scrollHeight - top > log.clientHeight) log.scrollTo({ top, behavior: fast ? 'auto' : 'smooth' }); else stick(true);
    if (record) { history.push({ who: 'bot', r: { text: r.text, products: r.products, after: r.after, links: r.links, chips: r.chips } }); save(); }
    if (r.do) await perform(r.do, m);
  }
  const post = (r, o) => (queue = queue.then(() => render(r, o)).catch((e) => console.warn('[gubbi]', e)));
  const clearChips = () => $$('.gb-chips', log).forEach((c) => c.remove());

  function send(text, act) {
    text = (text || '').trim();
    if (!text && !act) return;
    if (voice.active) voice.abort();
    skip = true; // finish whatever is still being typed, instantly
    clearChips();
    if (text) { addUser(text); history.push({ who: 'user', text }); }
    queue = queue.then(() => { skip = false; return render(brain.reply(text, { act })); }).catch((e) => console.warn('[gubbi]', e));
    return queue;
  }

  async function perform(d, m) {
    if (d.type === 'add') {
      for (const it of d.items) { const P = byId(it.id); if (P) await order.add(P, it.size, $('.gb-bubble', m) || launch); }
    } else if (d.type === 'journey') {
      await wait(reduced ? 200 : 900);
      const r = (m && $('.gb-bubble', m) || launch).getBoundingClientRect();
      close();
      startJourney(d.id, r.left + r.width / 2, r.top + r.height / 2);
    } else if (d.type === 'openOrder') {
      await wait(450);
      if (phone()) close();
      order.open();
    } else if (d.type === 'scroll') {
      await wait(500);
      close();
      scrollToEl(d.to, -10);
    } else if (d.type === 'close') {
      await wait(d.delay || 800);
      close();
    }
  }

  // ── restore this visit's conversation (after a reload) ──
  if (history.length) {
    for (const h of history) {
      if (h.who === 'user') addUser(h.text);
      else { const m = document.createElement('div'); m.className = 'gb-msg gb-bot'; m.innerHTML = `<div class="gb-bubble">${fmt(h.r.text)}</div>`; log.appendChild(m); extras(m, h.r); }
    }
    $$('.gb-msg.gb-bot', log).slice(0, -1).forEach((m) => $('.gb-chips', m)?.remove()); // only the last answer keeps its quick replies
  }

  // ── open / close ──
  let started = history.length > 0;
  function open({ greet = true } = {}) {
    if (!isOpen) {
      isOpen = true;
      root.classList.add('open');
      panel.setAttribute('aria-hidden', 'false');
      launch.setAttribute('aria-expanded', 'true');
      hideTease(true);
      if (phone()) { lock('chat', true); fitViewport(); }
      if (!phone()) setTimeout(() => input.focus({ preventScroll: true }), 380);
      requestAnimationFrame(() => stick(true));
    }
    if (!started) { started = true; if (greet) post(brain.greet()); }
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    if (voice.active) voice.abort();
    root.classList.remove('open');
    panel.setAttribute('aria-hidden', 'true');
    launch.setAttribute('aria-expanded', 'false');
    lock('chat', false);
    if (panel.contains(document.activeElement)) launch.focus({ preventScroll: true });
  }
  launch.addEventListener('click', () => (isOpen ? close() : open()));
  $('.gb-x', root).addEventListener('click', close);
  $('.gb-restart', root).addEventListener('click', () => {
    skip = true; history = []; brain.reset(); save();
    queue = queue.then(() => { log.innerHTML = ''; skip = false; return render(brain.greet()); });
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen && !$('#order')?.classList.contains('open')) close(); });
  form.addEventListener('submit', (e) => { e.preventDefault(); const q = input.value; input.value = ''; input.classList.remove('interim'); send(q); });
  input.addEventListener('input', () => { if (voice.active) voice.abort(); input.classList.remove('interim'); });

  // phones: the panel fills the screen, and shrinks above the keyboard
  const vv = window.visualViewport;
  function fitViewport() {
    if (!isOpen || !phone() || !vv) { panel.style.height = ''; panel.style.top = ''; return; }
    panel.style.height = `${vv.height}px`; panel.style.top = `${vv.offsetTop}px`;
    stick();
  }
  vv?.addEventListener('resize', fitViewport);
  vv?.addEventListener('scroll', fitViewport);

  // ── clicks inside the conversation ──
  log.addEventListener('click', async (e) => {
    const chip = e.target.closest('.gb-chip');
    if (chip) { const c = chip.closest('.gb-msg')._chips?.[+chip.dataset.i]; if (c) send(typeof c === 'string' ? c : c.label, typeof c === 'string' ? undefined : c.act); return; }
    const card = e.target.closest('.gb-card'); if (!card) return;
    const P = byId(card.dataset.id);
    const sz = e.target.closest('.gb-size');
    if (sz) { $$('.gb-size', card).forEach((b) => { b.classList.toggle('on', b === sz); b.setAttribute('aria-pressed', b === sz); }); return; }
    const add = e.target.closest('.gb-add');
    if (add && !add.disabled) {
      const size = $('.gb-size.on', card)?.dataset.size || P.sizes[0];
      add.disabled = true; add.classList.add('added'); add.textContent = 'Added ✓';
      await order.add(P, size, add);
      setTimeout(() => { add.disabled = false; add.classList.remove('added'); add.innerHTML = 'Add to order <i>+</i>'; }, 2200);
      skip = true; clearChips();
      queue = queue.then(() => { skip = false; return render(brain.reply('', { act: { type: 'added', id: P.id, size } })); });
      return;
    }
    if (e.target.closest('.gb-watch')) {
      const r = e.target.closest('.gb-watch').getBoundingClientRect();
      close();
      startJourney(P.id, r.left + r.width / 2, r.top + r.height / 2);
    }
  });

  // ── voice ──
  let liveText = '';
  const voice = createVoice({
    onState(s, detail) {
      root.dataset.voice = s;
      micBtn.classList.toggle('on', s === 'starting' || s === 'listening');
      micBtn.setAttribute('aria-label', s === 'listening' ? 'Stop listening' : 'Ask with your voice');
      vbar.hidden = s === 'idle';
      if (s === 'starting') { vtxt.textContent = 'Starting the microphone…'; liveText = ''; }
      if (s === 'listening') vtxt.textContent = voice.needsDownload ? 'Listening… (getting my ears ready — a one-time download)' : 'Listening… ask your question';
      if (s === 'thinking') vtxt.textContent = detail === 'loading' ? 'Almost ready — getting my ears ready (one time only)…' : 'Writing down what you said…';
      if (s === 'idle') {
        input.classList.remove('interim');
        if (detail && VOICE_ERR[detail]) { if (input.value === liveText) input.value = ''; note(VOICE_ERR[detail]); }
      }
    },
    onText(text, final) {
      if (!final) { liveText = text; input.value = text; input.classList.add('interim'); return; }
      input.value = ''; input.classList.remove('interim'); liveText = '';
      send(text);
    },
    onLevel(l) { root.style.setProperty('--lv', l.toFixed(3)); },
    onProgress(p) {
      if (root.dataset.voice === 'listening' && p < 1) vtxt.textContent = `Listening… (getting my ears ready, ${Math.round(p * 100)}%)`;
      if (root.dataset.voice === 'thinking' && p < 1) vtxt.textContent = `Almost ready — getting my ears ready… ${Math.round(p * 100)}%`;
    },
  });
  if (!voice.supported) root.classList.add('no-voice');
  micBtn.addEventListener('click', () => {
    if (!voice.active) { open({ greet: false }); started = true; }
    voice.toggle();
  });
  $('.gb-voice-stop', root).addEventListener('click', () => voice.stop());

  // ── nudges: a small bubble next to the sparrow, at the right moments (max 3 a visit, each once) ──
  let teased = new Set(store.get(TEASED, []));
  let teaseTimer = 0, teaseKind = null, teasePayload = null;
  function showTease(kind, text, payload) {
    if (isOpen || teased.has(kind) || teased.size >= 3 || SHOT) return false;
    if (history.some((h) => h.who === 'user')) return false; // they already know Gubbi — no more nudges
    const b = document.body.classList;
    if (!b.contains('ready') || !b.contains('past-hero') || b.contains('in-journey') || b.contains('at-ask') || b.contains('at-footer')) return false;
    teased.add(kind); store.set(TEASED, [...teased]);
    teaseKind = kind; teasePayload = payload;
    $('.gb-tease-msg', tease).textContent = text;
    tease.hidden = false;
    requestAnimationFrame(() => tease.classList.add('show'));
    root.classList.add('unread');
    clearTimeout(teaseTimer);
    teaseTimer = setTimeout(() => hideTease(false), 12000);
    return true;
  }
  function hideTease(read) {
    clearTimeout(teaseTimer);
    tease.classList.remove('show');
    setTimeout(() => { if (!tease.classList.contains('show')) tease.hidden = true; }, 400);
    if (read) root.classList.remove('unread');
  }
  $('.gb-tease-x', tease).addEventListener('click', () => hideTease(true));
  $('.gb-tease-msg', tease).addEventListener('click', () => {
    const kind = teaseKind, P = teasePayload;
    hideTease(true);
    open({ greet: false });
    started = true;
    post(kind === 'welcome' ? brain.greet() : brain.nudge(kind, P));
  });

  // 1) a hello, once the visitor has had a moment to look around (and is past the landing screen, outside the 3D journey)
  let helloTries = 0;
  const helloTimer = setInterval(() => {
    if (++helloTries > 60 || teased.has('welcome') || showTease('welcome', 'Hi, I’m Gubbi! Not sure which oil suits you? Ask me — you can even just say it.')) clearInterval(helloTimer);
  }, 3000);
  // 2) lingering on the buy panel without adding anything → help with the size
  const detail = $('#detail');
  if (detail) {
    let seen = 0, t = 0, startCount = 0;
    new IntersectionObserver(([e]) => {
      clearInterval(t);
      if (!e.isIntersecting) return;
      startCount = order.count();
      t = setInterval(() => {
        seen += 1;
        const P = getProduct();
        if (seen >= 7 && P && order.count() === startCount && !isOpen) {
          if (showTease('size', `Not sure which size of ${short(P).toLowerCase()} oil to take? Tell me how many of you are at home — I’ll work it out.`, P)) clearInterval(t);
        }
      }, 1000);
    }, { threshold: 0.4 }).observe(detail);
  }

  // ── "Still confused about what to buy?" at the end of the page ──
  const askForm = $('#ask-form'), askInput = $('#ask-input'), askChips = $('#ask-chips');
  $$('[data-gubbi-avatar]').forEach((el) => { el.innerHTML = sparrowSVG(); });
  askForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = askInput.value.trim();
    if (!q) { askInput.focus(); return; }
    askInput.value = '';
    open({ greet: false }); started = true;
    send(q);
  });
  $('#ask-mic')?.addEventListener('click', () => { open({ greet: false }); started = true; if (!voice.active) voice.start(); });
  if (!voice.supported) $('#ask-mic')?.remove();
  askChips?.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    open({ greet: false }); started = true;
    send(b.textContent);
  });
  // the end box is on screen: the corner sparrow steps back so the two don't compete
  const askSec = $('#ask');
  if (askSec) new IntersectionObserver(([e]) => { document.body.classList.toggle('at-ask', e.isIntersecting); if (e.isIntersecting) clearInterval(helloTimer); }, { threshold: 0.35 }).observe(askSec);

  let modeTimer = 0;
  function setMode(mode) {
    if (askChips) askChips.innerHTML = suggestions(mode).map((s, i) => `<button type="button" style="--i:${i}">${esc(s)}</button>`).join('');
    // the hair nudge only makes sense while hair oils are on screen: drop it (or its pending timer) when the visitor switches back
    clearTimeout(modeTimer);
    if (mode !== 'hair' && teaseKind === 'hair' && !tease.hidden) hideTease(false);
    if (mode === 'hair') modeTimer = setTimeout(() => { if (getMode() === 'hair') showTease('hair', 'Looking after your hair? Tell me what’s bothering it — hair fall, dandruff, greys — and I’ll find the right oil.'); }, 3500);
  }
  setMode(getMode());

  return { open, close, setMode, ask: (q) => { open({ greet: false }); started = true; send(q); } };
}
