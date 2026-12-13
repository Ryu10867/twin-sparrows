// "Add to order" basket: collect oils and sizes, then send one WhatsApp message with the whole list.
// No payments — the order lives in this browser (localStorage) until it is sent.
// Signed-in customers (js/account.js) get their name and mobile number filled into the message.
import { getUser } from './account.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const KEY = 'kolhu-order-v1';

export function initOrder({ waLink, bottleSVG, all, brand, onOpenChange }) {
  const root = $('#order'), list = $('#order-list'), send = $('#order-send'), fab = $('#fab');
  let items = [];
  try { items = (JSON.parse(localStorage.getItem(KEY)) || []).filter((it) => all.some((p) => p.id === it.id)); } catch (e) { items = []; }

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) { /* private mode */ } };
  const count = () => items.reduce((n, it) => n + it.qty, 0);
  const product = (id) => all.find((p) => p.id === id);

  function message() {
    const lines = items.map((it) => `• ${product(it.id).name} — ${it.size} × ${it.qty}`);
    const u = getUser();
    const who = u ? `Name: ${u.name}\nMobile: ${u.phone}\n` : 'Name:\n';
    return `Hi ${brand.full}! I'd like to order:\n${lines.join('\n')}\n\n${who}Delivery city / pincode:`;
  }

  function render() {
    const n = count();
    root.classList.toggle('empty', !items.length);
    list.innerHTML = items.map((it, i) => {
      const P = product(it.id);
      return `<div class="oi" style="--oil:${P.oil}" data-i="${i}">
        <span class="oi-bottle">${bottleSVG(P)}</span>
        <span class="oi-text"><b>${P.name}</b><small>${it.size}</small></span>
        <span class="oi-qty"><button data-d="-1" aria-label="One less">−</button><i>${it.qty}</i><button data-d="1" aria-label="One more">+</button></span>
        <button class="oi-x" aria-label="Remove ${P.name}">×</button>
      </div>`;
    }).join('');
    $('#order-count').textContent = n ? `${n} item${n > 1 ? 's' : ''}` : '';
    send.href = items.length ? waLink(message()) : '#';
    // the floating button turns into "Your order (n)"
    fab.classList.toggle('has-order', n > 0);
    let badge = $('.fab-count', fab);
    if (n > 0) {
      if (!badge) { badge = document.createElement('b'); badge.className = 'fab-count'; fab.appendChild(badge); }
      badge.textContent = n;
      $('span', fab).textContent = 'Your order';
      fab.setAttribute('aria-label', `Your order: ${n} item${n > 1 ? 's' : ''}`);
    } else {
      badge?.remove();
      $('span', fab).textContent = 'Order on WhatsApp';
      fab.setAttribute('aria-label', 'Order on WhatsApp');
    }
  }

  list.addEventListener('click', (e) => {
    const row = e.target.closest('.oi'); if (!row) return;
    const it = items[+row.dataset.i];
    const d = e.target.closest('[data-d]');
    if (d) it.qty = Math.max(1, Math.min(99, it.qty + +d.dataset.d));
    else if (e.target.closest('.oi-x')) items.splice(+row.dataset.i, 1);
    else return;
    save(); render();
  });

  let lastFocus = null;
  function open() {
    lastFocus = document.activeElement;
    root.classList.add('open'); root.setAttribute('aria-hidden', 'false');
    onOpenChange?.(true);
    setTimeout(() => ($('.order-send', root).focus?.()), 350);
  }
  function close() {
    root.classList.remove('open'); root.setAttribute('aria-hidden', 'true');
    onOpenChange?.(false);
    lastFocus?.focus?.();
  }
  $$('[data-close]', root).forEach((b) => b.addEventListener('click', close));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('open')) close(); });
  // rebuild the message at the moment of sending, so a sign-in that finished after the page loaded is included
  send.addEventListener('click', (e) => { if (!items.length) e.preventDefault(); else send.href = waLink(message()); });
  // with something in the basket, the floating button opens it instead of going straight to WhatsApp
  fab.addEventListener('click', (e) => { if (items.length) { e.preventDefault(); open(); } });

  /** A drop of oil flies from the button to the basket. */
  function fly(fromEl, color) {
    if (!fromEl || matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
    const a = fromEl.getBoundingClientRect(), b = fab.getBoundingClientRect();
    if (!b.width) return Promise.resolve();
    const d = document.createElement('i');
    d.className = 'fly-drop'; d.style.background = color;
    document.body.appendChild(d);
    const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
    const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 160;
    const anim = d.animate([
      { transform: `translate(${x0}px, ${y0}px) scale(.6)`, opacity: 0 },
      { transform: `translate(${x0}px, ${y0 - 30}px) scale(1.1)`, opacity: 1, offset: 0.12 },
      { transform: `translate(${mx}px, ${my}px) scale(1)`, offset: 0.5 },
      { transform: `translate(${x1}px, ${y1}px) scale(.5)`, opacity: 0.9 },
    ], { duration: 850, easing: 'cubic-bezier(.45,0,.4,1)' });
    return anim.finished.then(() => d.remove());
  }

  render();
  return {
    count,
    ids: () => items.map((it) => it.id),
    async add(P, size, fromEl) {
      const it = items.find((x) => x.id === P.id && x.size === size);
      if (it) it.qty = Math.min(99, it.qty + 1); else items.push({ id: P.id, size, qty: 1 });
      save();
      fab.classList.add('show');
      await fly(fromEl, P.oil);
      render();
      fab.classList.remove('bump'); void fab.offsetWidth; fab.classList.add('bump');
    },
    open, close,
  };
}
