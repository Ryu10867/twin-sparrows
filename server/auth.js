// /api/* for customer accounts:
//   GET  /api/me        → { user } of whoever is signed in (or null)
//   POST /api/register  { name, email, phone, password }
//   POST /api/login     { id (email or phone), password }
//   POST /api/logout
// Signed-in state is an HttpOnly cookie, so page scripts can't read or leak it.
const crypto = require('crypto');
const S = require('./store');
const { notify, clientIP } = require('./notify');

const COOKIE = 'ts_session';
const MAX_BODY = 8 * 1024;

// ── brute-force protection: in-memory counters, reset when the site restarts ──
const hits = new Map();
function recent(key, windowMs) {
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
  hits.set(key, list);
  return list;
}
const tooMany = (key, max, windowMs) => recent(key, windowMs).length >= max;
const count = (key) => { const l = hits.get(key) || []; l.push(Date.now()); hits.set(key, l); };
setInterval(() => { for (const k of hits.keys()) if (!recent(k, 36e5).length) hits.delete(k); }, 6e5).unref();
const LOGIN_WINDOW = 15 * 60e3;

// a real hash to check against when the account doesn't exist, so "no such user" takes as long as "wrong password"
let dummyHash = null;
S.hashPassword(crypto.randomBytes(12).toString('hex')).then((h) => { dummyHash = h; });

function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers,
  });
  res.end(JSON.stringify(body));
}
const fail = (res, status, error, extra) => send(res, status, { error, ...extra });

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0, over = false;
    req.on('data', (c) => { size += c.length; if (size > MAX_BODY) over = true; else chunks.push(c); });
    req.on('end', () => {
      if (over) return reject(Object.assign(new Error('Request too large.'), { status: 413 }));
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') || {}); }
      catch { reject(Object.assign(new Error('Bad request.'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

function getCookie(req, name) {
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}
function isHttps(req) {
  return Boolean(req.socket.encrypted || (process.env.TRUST_PROXY && req.headers['x-forwarded-proto'] === 'https'));
}
function sessionCookie(req, token, maxAge) {
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isHttps(req) ? '; Secure' : ''}`;
}
function signIn(req, user) {
  return { 'Set-Cookie': sessionCookie(req, S.sessions.create(user.id), S.sessions.maxAge) };
}

// Forms on other websites must not be able to sign people in or out here.
function sameOrigin(req) {
  if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return false;
  const origin = req.headers.origin;
  if (!origin) return true; // non-browser tools; browsers always send Origin on these requests
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}

function currentUser(req) {
  const s = S.sessions.get(getCookie(req, COOKIE));
  return s ? S.users.all().find((u) => u.id === s.uid) || null : null;
}

// ── handlers ─────────────────────────────────────────────
async function register(req, res) {
  const ip = clientIP(req);
  if (tooMany(`reg:${ip}`, 6, 36e5)) return fail(res, 429, 'Too many new accounts from this connection. Please try again in an hour.');
  const b = await readBody(req);
  const name = S.normName(b.name), email = S.normEmail(b.email), phone = S.normPhone(b.phone);
  const fields = {};
  if (!name) fields.name = 'Please enter your name.';
  if (!email) fields.email = 'Please enter a valid email address.';
  if (!phone) fields.phone = 'Please enter a 10-digit mobile number.';
  const pwProblem = S.passwordProblem(b.password);
  if (pwProblem) fields.password = pwProblem;
  if (Object.keys(fields).length) return fail(res, 400, 'Please check the highlighted fields.', { fields });

  const hash = await S.hashPassword(b.password);
  const list = S.users.all(); // read after the slow hash, so two sign-ups at once can't overwrite each other
  if (list.some((u) => u.email === email)) return fail(res, 409, 'An account with this email already exists. Sign in instead.', { fields: { email: 'Already registered.' } });
  if (list.some((u) => u.phone === phone)) return fail(res, 409, 'An account with this mobile number already exists. Sign in instead.', { fields: { phone: 'Already registered.' } });

  const now = new Date().toISOString();
  const user = { id: crypto.randomUUID(), name, email, phone, hash, created: now, lastLogin: now, logins: 1 };
  list.push(user);
  S.users.save(list);
  count(`reg:${ip}`);
  notify('register', req, user, { total: list.length });
  send(res, 201, { user: S.publicUser(user) }, signIn(req, user));
}

async function login(req, res) {
  const ip = clientIP(req);
  const b = await readBody(req);
  const id = String(b.id ?? '').trim().slice(0, 254);
  const acct = `login:${S.normEmail(id) || S.normPhone(id) || id.toLowerCase()}`;
  if (tooMany(`login:${ip}`, 10, LOGIN_WINDOW) || tooMany(acct, 8, LOGIN_WINDOW)) {
    return fail(res, 429, 'Too many wrong tries. Please wait 15 minutes, or ask us on WhatsApp to reset your password.');
  }
  if (!id || typeof b.password !== 'string' || !b.password) return fail(res, 400, 'Enter your email or mobile number and your password.');

  const user = S.users.findBy(S.users.all(), id);
  const ok = await S.verifyPassword(b.password.slice(0, 128), user ? user.hash : dummyHash);
  if (!user || !ok) {
    count(`login:${ip}`); count(acct);
    notify('login-failed', req, {}, { tried: id });
    return fail(res, 401, 'That email / mobile number and password don’t match.');
  }
  // re-read before saving the visit, in case something else changed the file during the hash check
  const list = S.users.all();
  const fresh = list.find((u) => u.id === user.id) || user;
  fresh.lastLogin = new Date().toISOString();
  fresh.logins = (fresh.logins || 0) + 1;
  S.users.save(list);
  notify('login', req, fresh);
  send(res, 200, { user: S.publicUser(fresh) }, signIn(req, fresh));
}

function logout(req, res) {
  S.sessions.remove(getCookie(req, COOKIE));
  send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req, '', 0) });
}

async function handle(req, res, pathname) {
  try {
    if (pathname === '/api/me' && req.method === 'GET') return send(res, 200, { user: S.publicUser(currentUser(req)) });
    const route = { '/api/register': register, '/api/login': login, '/api/logout': logout }[pathname];
    if (!route) return fail(res, 404, 'Not found.');
    if (req.method !== 'POST') return fail(res, 405, 'Method not allowed.', {});
    if (!sameOrigin(req)) return fail(res, 403, 'Please use the form on our website.');
    await route(req, res);
  } catch (err) {
    if (err.status) return fail(res, err.status, err.message);
    console.error('[auth]', err);
    if (!res.headersSent) fail(res, 500, 'Something went wrong on our side. Please try again.');
  }
}

module.exports = { handle };
