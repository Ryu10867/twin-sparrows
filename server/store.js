// Customer accounts: where they are kept, how passwords are hashed, and what counts as a valid name/email/phone.
// Everything lives in server/data/ as small JSON files. serve.js never hands anything under server/ to a browser.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);
const DATA = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA, 'users.json');
const SESSIONS_FILE = path.join(DATA, 'sessions.json');
const SESSION_DAYS = 30;
// scrypt cost: ~50 ms per hash on a laptop, slow enough to make guessing stolen hashes expensive
const KDF = { N: 16384, r: 8, p: 1, keylen: 64, maxmem: 64 * 1024 * 1024 };

fs.mkdirSync(DATA, { recursive: true });

function readJSON(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
// write a temp file then rename over the old one, so a crash mid-write never leaves a half-written file
function writeJSON(file, value) {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2));
  fs.renameSync(tmp, file);
}

// Files are re-read on every use (they are tiny) so `node server/users.js` can change them while the site runs.
const users = {
  all: () => readJSON(USERS_FILE, []),
  save: (list) => writeJSON(USERS_FILE, list),
  findBy(list, id) {
    const email = normEmail(id), phone = normPhone(id);
    return list.find((u) => (email && u.email === email) || (phone && u.phone === phone)) || null;
  },
};

// ── passwords ────────────────────────────────────────────
async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(pw, salt, KDF.keylen, KDF);
  return ['scrypt', KDF.N, KDF.r, KDF.p, salt.toString('base64'), key.toString('base64')].join('$');
}
async function verifyPassword(pw, stored) {
  const [alg, N, r, p, salt, key] = String(stored || '').split('$');
  if (alg !== 'scrypt' || !salt || !key) return false;
  const expected = Buffer.from(key, 'base64');
  const got = await scrypt(pw, Buffer.from(salt, 'base64'), expected.length, { N: +N, r: +r, p: +p, maxmem: KDF.maxmem });
  return crypto.timingSafeEqual(got, expected);
}

// ── sessions: the browser keeps a random token in a cookie, we keep only its SHA-256 ──
const tokenHash = (t) => crypto.createHash('sha256').update(String(t)).digest('base64url');
const sessions = {
  create(uid) {
    const token = crypto.randomBytes(32).toString('base64url');
    const all = sessions.live();
    all[tokenHash(token)] = { uid, exp: Date.now() + SESSION_DAYS * 864e5 };
    writeJSON(SESSIONS_FILE, all);
    return token;
  },
  get(token) {
    if (!token) return null;
    const s = readJSON(SESSIONS_FILE, {})[tokenHash(token)];
    return s && s.exp > Date.now() ? s : null;
  },
  remove(token) {
    const all = sessions.live();
    if (token && delete all[tokenHash(token)]) writeJSON(SESSIONS_FILE, all);
  },
  removeUser(uid) {
    const all = sessions.live();
    for (const [k, s] of Object.entries(all)) if (s.uid === uid) delete all[k];
    writeJSON(SESSIONS_FILE, all);
  },
  // all sessions that haven't expired yet (expired ones are dropped whenever the file is rewritten)
  live() {
    const now = Date.now();
    return Object.fromEntries(Object.entries(readJSON(SESSIONS_FILE, {})).filter(([, s]) => s.exp > now));
  },
  maxAge: SESSION_DAYS * 86400,
};

// ── validation ───────────────────────────────────────────
const CONTROL = new RegExp('[\\u0000-\\u001f\\u007f-\\u009f\\u2028\\u2029]');
function normName(s) {
  const v = String(s ?? '').normalize('NFKC').trim().replace(/\s+/g, ' ');
  return v.length >= 2 && v.length <= 60 && /\p{L}/u.test(v) && !CONTROL.test(v) && !/[<>]/.test(v) ? v : null;
}
function normEmail(s) {
  const v = String(s ?? '').trim().toLowerCase();
  return v.length <= 254 && /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/.test(v) ? v : null;
}
// Indian mobile numbers: accepts 98765 43210 / +91 98765 43210 / 098765 43210, stores +919876543210
function normPhone(s) {
  if (String(s ?? '').includes('@')) return null;
  let d = String(s ?? '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? `+91${d}` : null;
}
const prettyPhone = (p) => (p ? `${p.slice(0, 3)} ${p.slice(3, 8)} ${p.slice(8)}` : '');
const COMMON = new Set(['12345678', '123456789', '1234567890', '87654321', '11111111', '00000000', 'password', 'password1',
  'password123', 'qwertyuiop', 'qwerty123', 'iloveyou', 'abcd1234', 'abc12345', 'welcome1', 'letmein1', 'admin123']);
function passwordProblem(pw) {
  if (typeof pw !== 'string' || pw.length < 8) return 'Use at least 8 characters for your password.';
  if (pw.length > 128) return 'That password is too long (128 characters at most).';
  if (COMMON.has(pw.toLowerCase())) return 'That password is too easy to guess — try a short sentence instead.';
  return null;
}

const publicUser = (u) => u && { name: u.name, email: u.email, phone: u.phone, since: u.created };

module.exports = {
  DATA, users, sessions, hashPassword, verifyPassword,
  normName, normEmail, normPhone, prettyPhone, passwordProblem, publicUser,
};
