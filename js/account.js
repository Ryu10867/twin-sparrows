// The "Sign in" / "Hi, <name>" link in the shop's header (login.html does the actual signing in).
// It stays hidden where the account server isn't running (e.g. a plain static host), so it never leads to a dead page.
let user = null;
export const getUser = () => user;

const link = document.querySelector('[data-account]');

function render() {
  if (!link) return;
  const label = link.querySelector('.acct-label'), badge = link.querySelector('.acct-initial');
  if (user) {
    const first = user.name.split(' ')[0];
    label.textContent = first;
    badge.textContent = first[0].toUpperCase();
    link.classList.add('signed-in');
    link.setAttribute('aria-label', `Your account (${user.name})`);
  } else {
    label.textContent = 'Sign in';
    badge.textContent = '';
    link.classList.remove('signed-in');
    link.setAttribute('aria-label', 'Sign in or create an account');
  }
  link.hidden = false;
}

fetch('/api/me', { credentials: 'same-origin' })
  .then((r) => (r.ok ? r.json() : Promise.reject(new Error('no account server'))))
  .then((d) => { user = d.user; render(); })
  .catch(() => { /* no account server here: keep the link hidden */ });

// coming back from login.html in the same tab (back button / bfcache): refresh the name
addEventListener('pageshow', (e) => {
  if (!e.persisted || !link || link.hidden) return;
  fetch('/api/me', { credentials: 'same-origin' }).then((r) => r.json()).then((d) => { user = d.user; render(); }).catch(() => {});
});
