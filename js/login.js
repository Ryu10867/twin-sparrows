// Sign in / create account page (login.html). Talks to /api/* in server/auth.js.
import { sparrowsSVG } from './logo.js';
import { BRAND } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

$$('[data-logo]').forEach((el) => { el.innerHTML = sparrowsSVG(); });
$('#forgot-wa').href = `https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(`Hi ${BRAND.full}, I forgot my website password. Please set a new one for me.`)}`;

// where to go after signing in: ?next=/some/page (same site only), otherwise the shop
const next = (() => {
  const n = new URLSearchParams(location.search).get('next');
  return n && /^\/(?![/\\])/.test(n) ? n : './';
})();
$('#me-go').href = next;

async function api(path, body) {
  let res;
  try {
    res = await fetch(path, {
      method: body ? 'POST' : 'GET', credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw Object.assign(new Error('Couldn’t reach the website. Check your internet connection and try again.'), { offline: true });
  }
  const data = await res.json().catch(() => null);
  if (!data) throw Object.assign(new Error('Accounts aren’t available right now.'), { noServer: true });
  if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Please try again.'), { fields: data.fields });
  return data;
}

// ── views: signin | register | me ────────────────────────
const card = $('#card');
function show(view, { focus = true } = {}) {
  card.dataset.view = view;
  const isForm = view !== 'me';
  $('#f-signin').hidden = view !== 'signin';
  $('#f-register').hidden = view !== 'register';
  $('#me').hidden = isForm;
  $$('.tabs [role="tab"]').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.to === view)));
  if (isForm) {
    history.replaceState(null, '', `${location.pathname}${location.search}${view === 'register' ? '#register' : ''}`);
    document.title = `${view === 'register' ? 'Create an account' : 'Sign in'} — ${BRAND.full}`;
    if (focus) $(`#f-${view} input`).focus({ preventScroll: true });
  }
}
$$('[data-to]').forEach((b) => b.addEventListener('click', () => show(b.dataset.to)));
// arrow keys move between the two tabs
$('.tabs').addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  const to = card.dataset.view === 'signin' ? 'register' : 'signin';
  show(to, { focus: false }); $(`#tab-${to}`).focus();
});

function showMe(user, kicker = 'You’re signed in') {
  $('#me-kicker').textContent = kicker;
  $('#me-avatar').textContent = (user.name.trim()[0] || '?').toUpperCase();
  $('#me-name').textContent = user.name;
  $('#me-email').textContent = user.email;
  $('#me-phone').textContent = user.phone ? `${user.phone.slice(0, 3)} ${user.phone.slice(3, 8)} ${user.phone.slice(8)}` : '—';
  $('#me-since').textContent = new Date(user.since).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  document.title = `Your account — ${BRAND.full}`;
  show('me');
}

// ── field errors ─────────────────────────────────────────
function setError(input, msg) {
  const err = $(`#${input.id}-err`);
  input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  if (err) err.textContent = msg || '';
  const ids = [input.getAttribute('aria-describedby')?.split(' ').filter((id) => id !== err?.id), msg && err?.id].flat().filter(Boolean);
  ids.length ? input.setAttribute('aria-describedby', ids.join(' ')) : input.removeAttribute('aria-describedby');
}
const formError = (form, msg) => { $('.form-error', form).textContent = msg || ''; };
$$('.form input').forEach((i) => i.addEventListener('input', () => { if (i.getAttribute('aria-invalid') === 'true') setError(i, ''); }));

// same rules as the server (server/store.js), checked here first so mistakes show instantly
const digits = (s) => {
  let d = s.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2); else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return d;
};
const CHECKS = {
  're-name': (v) => (v.trim().length >= 2 && /\p{L}/u.test(v) && !/[<>]/.test(v) ? '' : 'Please enter your name.'),
  're-email': (v) => (/^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i.test(v.trim()) ? '' : 'Please enter a valid email address.'),
  're-phone': (v) => (/^[6-9]\d{9}$/.test(digits(v)) ? '' : 'Please enter your 10-digit mobile number.'),
  're-pw': (v) => (v.length >= 8 ? '' : 'Use at least 8 characters for your password.'),
  'si-id': (v) => (v.trim() ? '' : 'Enter your email or mobile number.'),
  'si-pw': (v) => (v ? '' : 'Enter your password.'),
};
function validate(form) {
  let first = null;
  for (const input of $$('input', form)) {
    const msg = CHECKS[input.id]?.(input.value) || '';
    setError(input, msg);
    if (msg && !first) first = input;
  }
  first?.focus();
  return !first;
}

// show / hide password
$$('.eye').forEach((b) => b.addEventListener('click', () => {
  const input = b.previousElementSibling, on = input.type === 'password';
  input.type = on ? 'text' : 'password';
  b.setAttribute('aria-pressed', String(on));
  b.setAttribute('aria-label', on ? 'Hide password' : 'Show password');
}));

// a rough strength bar while choosing a password
$('#re-pw').addEventListener('input', (e) => {
  const v = e.target.value;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(v)).length;
  const s = !v ? 0 : v.length < 8 ? 1 : (v.length >= 14 || (v.length >= 10 && kinds >= 3)) ? 3 : 2;
  $('.meter').dataset.s = s;
});

$('#forgot').addEventListener('click', () => { const n = $('#forgot-note'); n.hidden = !n.hidden; });

// ── submit ───────────────────────────────────────────────
async function submit(form, path, body, label) {
  const btn = $('.submit', form), text = $('span', btn), was = text.textContent;
  formError(form, '');
  btn.classList.add('busy'); btn.disabled = true; text.textContent = label;
  try {
    const { user } = await api(path, body);
    showMe(user, path.endsWith('register') ? `Welcome, ${user.name.split(' ')[0]}!` : `Welcome back, ${user.name.split(' ')[0]}!`);
    form.reset();
    setTimeout(() => location.assign(next), 1400);
  } catch (err) {
    if (err.noServer) $('#offline').hidden = false;
    for (const [name, msg] of Object.entries(err.fields || {})) { const i = $(`[name="${name}"]`, form); if (i) setError(i, msg); }
    formError(form, err.message);
    $('[aria-invalid="true"]', form)?.focus();
  } finally {
    btn.classList.remove('busy'); btn.disabled = false; text.textContent = was;
  }
}
$('#f-signin').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validate(e.target)) return;
  submit(e.target, '/api/login', { id: $('#si-id').value.trim(), password: $('#si-pw').value }, 'Signing in…');
});
$('#f-register').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validate(e.target)) return;
  submit(e.target, '/api/register', {
    name: $('#re-name').value.trim(), email: $('#re-email').value.trim(), phone: digits($('#re-phone').value), password: $('#re-pw').value,
  }, 'Creating your account…');
});

$('#me-out').addEventListener('click', async () => {
  try { await api('/api/logout', {}); } catch { /* signed out locally anyway */ }
  show('signin');
});

// ── start: already signed in? ────────────────────────────
show(location.hash === '#register' ? 'register' : 'signin', { focus: false });
api('/api/me').then(({ user }) => { if (user) showMe(user); }).catch((err) => { if (err.noServer) $('#offline').hidden = false; });
