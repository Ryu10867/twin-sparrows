// The website's server:  node serve.js   →  http://localhost:5173
// Serves the public pages and files, plus /api/* for customer accounts (server/auth.js).
const http = require('http');
const fs = require('fs');
const path = require('path');
const auth = require('./server/auth');

const root = __dirname;
const port = Number(process.env.PORT) || 5173;
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.json': 'application/json', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};

// Only these are ever sent to a browser. Everything else (server/ with the customer list, node_modules/,
// this file, config…) stays private, however the address is spelled.
const PUBLIC_DIRS = new Set(['css', 'js', 'fonts', 'vendor']);
const PUBLIC_FILES = new Set(['index.html', 'login.html', 'favicon.svg', 'og-image.png', 'apple-touch-icon.png']);
const ALIASES = { '': 'index.html', login: 'login.html' };
function publicFile(pathname) {
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length <= 1) parts[0] = ALIASES[parts[0] || ''] || parts[0];
  // plain names only: no "..", hidden files, backslashes, "~" short names or Windows trailing-dot tricks
  if (!parts.every((s) => /^[A-Za-z0-9_-][A-Za-z0-9._-]*$/.test(s) && !s.endsWith('.'))) return null;
  if (parts.length === 1 ? !PUBLIC_FILES.has(parts[0]) : !PUBLIC_DIRS.has(parts[0])) return null;
  return path.join(root, ...parts);
}

http.createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400); res.end('Bad request'); return; }

  if (pathname.startsWith('/api/')) { auth.handle(req, res, pathname); return; }

  const file = publicFile(pathname);
  if (!file || (req.method !== 'GET' && req.method !== 'HEAD')) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); return; }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, {
      'Content-Type': types[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin',
      ...(ext === '.html' ? { 'X-Frame-Options': 'SAMEORIGIN' } : {}), // the login form can't be framed by other sites
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}).listen(port, () => console.log(`Twin Sparrows website running at http://localhost:${port}  (Ctrl+C to stop)`));
