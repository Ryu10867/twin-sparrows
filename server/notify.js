// Tells the shop owner every time a customer creates an account or signs in.
//
// 1. Every event is always written to server/data/auth-events.log (one JSON line each), email or not.
// 2. If server/mail.config.json is filled in, an email goes out too (copy mail.config.example.json to start).
//    The config is re-read on every event, so you can add or change the address without restarting the site.
const fs = require('fs');
const path = require('path');
const { DATA, prettyPhone } = require('./store');

const CONFIG_FILE = path.join(__dirname, 'mail.config.json');
const LOG_FILE = path.join(DATA, 'auth-events.log');
const BRAND = 'Twin Sparrows Organic Foods';

function readConfig() {
  let c;
  try { c = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')); } catch { return null; }
  const ok = c && c.notifyTo && !/example\.com/i.test(c.notifyTo) && c.smtp && c.smtp.host && c.smtp.user && c.smtp.pass;
  return ok ? c : null;
}

let mailer = null, mailerKey = '';
function transport(cfg) {
  const key = JSON.stringify(cfg.smtp);
  if (mailer && key === mailerKey) return mailer;
  const nodemailer = require('nodemailer'); // only loaded once email is set up
  const s = cfg.smtp;
  mailer = nodemailer.createTransport({
    host: s.host, port: s.port || 465, secure: s.secure !== false,
    auth: { user: s.user, pass: String(s.pass).replace(/\s+/g, '') }, // Gmail shows app passwords with spaces
  });
  mailerKey = key;
  return mailer;
}

function device(ua = '') {
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet'
    : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'a browser';
  const os = /Android/.test(ua) ? 'Android phone' : /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad'
    : /Windows/.test(ua) ? 'Windows PC' : /Mac OS X/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'unknown device';
  return `${browser} on ${os}`;
}
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const when = (d) => `${d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })} IST`;

function compose(e) {
  const isNew = e.event === 'register';
  const subject = isNew ? `New customer account: ${e.name}` : `Customer signed in: ${e.name}`;
  const heading = isNew ? 'A new customer just created an account' : 'A customer just signed in';
  const rows = [
    ['Name', e.name], ['Email', e.email], ['Phone', prettyPhone(e.phone)], ['When', when(new Date(e.at))],
    ['Device', e.device], ['IP address', e.ip],
    ...(isNew ? [['Customers so far', e.total]] : [['Times signed in', e.logins], ['Customer since', when(new Date(e.since))]]),
  ];
  const text = `${heading} on the ${BRAND} website.\n\n${rows.map(([k, v]) => `${(k + ':').padEnd(18)}${v}`).join('\n')}\n`;
  const html = `<div style="font-family:Segoe UI,Arial,sans-serif;background:#FBF5EA;padding:28px 16px;color:#2A1B0E">
  <div style="max-width:520px;margin:0 auto;background:#FFFCF6;border:1px solid #EADCC2;border-radius:16px;overflow:hidden">
    <div style="background:#123526;color:#F2E6C4;padding:18px 24px;font-size:13px;letter-spacing:.18em;text-transform:uppercase;font-weight:700">${esc(BRAND)}</div>
    <div style="padding:22px 24px 8px">
      <div style="display:inline-block;padding:4px 12px;border-radius:99px;background:${isNew ? '#E2431E' : '#2C6A52'};color:#fff;font-size:12px;font-weight:700">${isNew ? 'New account' : 'Signed in'}</div>
      <h1 style="font-family:Georgia,serif;font-weight:600;font-size:22px;margin:12px 0 6px">${esc(heading)}</h1>
    </div>
    <table style="width:100%;border-collapse:collapse;font-size:15px;margin:6px 0 18px">
      ${rows.map(([k, v]) => `<tr><td style="padding:8px 24px;color:#75604A;width:150px;vertical-align:top">${esc(k)}</td><td style="padding:8px 24px 8px 0;font-weight:600">${esc(v)}</td></tr>`).join('')}
    </table>
    ${e.phone ? `<div style="padding:0 24px 24px"><a href="https://wa.me/${esc(e.phone.replace('+', ''))}" style="display:inline-block;background:#E2431E;color:#FFF6EC;text-decoration:none;font-weight:700;padding:11px 20px;border-radius:99px">Message ${esc(e.name.split(' ')[0])} on WhatsApp</a></div>` : ''}
  </div>
  <p style="text-align:center;font-size:12px;color:#9A8468;margin-top:14px">Sent by your website. Every sign-in is also saved in server/data/auth-events.log.</p>
</div>`;
  return { subject, text, html };
}

function log(entry) {
  try { fs.appendFileSync(LOG_FILE, JSON.stringify(entry) + '\n'); } catch (err) { console.error('[notify] could not write log:', err.message); }
}

/**
 * Record a sign-in / new account and email the owner. Never throws and never makes the visitor wait.
 * kind: 'register' | 'login' | 'login-failed'
 */
function notify(kind, req, user = {}, extra = {}) {
  const e = {
    at: new Date().toISOString(), event: kind, name: user.name, email: user.email, phone: user.phone,
    since: user.created, logins: user.logins, ip: clientIP(req), device: device(req.headers['user-agent']), ...extra,
  };
  if (kind === 'login-failed') { log(e); return; } // failed attempts are logged, not emailed
  const cfg = readConfig();
  if (!cfg) { log({ ...e, emailed: false, note: 'email not set up yet' }); return; }
  const { subject, text, html } = compose(e);
  transport(cfg).sendMail({ from: cfg.from || cfg.smtp.user, to: cfg.notifyTo, subject, text, html })
    .then(() => log({ ...e, emailed: true }))
    .catch((err) => { console.error('[notify] email failed:', err.message); log({ ...e, emailed: false, error: err.message }); });
}

/** For `node server/users.js test-email`: sends one sample alert and reports what happened. */
async function sendTest() {
  const cfg = readConfig();
  if (!cfg) throw new Error('server/mail.config.json is missing or not filled in (notifyTo, smtp.user and smtp.pass are needed).');
  const sample = { event: 'register', at: new Date().toISOString(), name: 'Test Customer', email: 'test.customer@example.com',
    phone: '+919876543210', ip: '127.0.0.1', device: 'Chrome on Windows PC', total: 1 };
  const { subject, text, html } = compose(sample);
  await transport(cfg).sendMail({ from: cfg.from || cfg.smtp.user, to: cfg.notifyTo, subject: `[Test] ${subject}`, text, html });
  return cfg.notifyTo;
}

// Behind a host's proxy (Render, Railway, nginx…) set TRUST_PROXY=1 so the visitor's real address is used.
function clientIP(req) {
  const fwd = process.env.TRUST_PROXY && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return (fwd || req.socket.remoteAddress || '').replace(/^::ffff:/, '');
}

module.exports = { notify, sendTest, clientIP };
