// Local development server (no dependencies, Node 18+):
//   node dev-server.js            -> http://localhost:8080
// Serves this folder AND forwards /webhook/* to n8n, so the website and the API share
// one origin (exactly like Caddy does in production). Settings via env vars:
//   PORT=8080  N8N_URL=http://localhost:5678
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = +(process.env.PORT || 8080);
const N8N = new URL(process.env.N8N_URL || 'http://localhost:5678');
const ROOT = path.resolve(__dirname);
const ROOT_PREFIX = ROOT.endsWith(path.sep) ? ROOT : ROOT + path.sep;
const SELF_FILE = path.resolve(ROOT, 'dev-server.js');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};

http.createServer((req, res) => {
  if (req.url && req.url.startsWith('/webhook/')) { // only production webhooks are exposed
    const p = http.request({
      hostname: N8N.hostname,
      port: N8N.port,
      path: req.url,
      method: req.method,
      headers: { ...req.headers, host: N8N.host },
    }, (r) => {
      res.writeHead(r.statusCode, r.headers);
      r.pipe(res);
    });
    p.on('error', () => {
      res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end('{"success":false,"error":{"code":"N8N_UNREACHABLE","message":"n8n is not running"}}');
    });
    return req.pipe(p);
  }

  let file;
  try {
    file = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Bad Request');
  }

  if (file.includes('\0')) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Bad Request');
  }

  if (file === '/') file = '/index.html';

  const rel = file.replace(/^[/\\]+/, '');
  const rawSegments = rel.split(/[/\\]+/).filter(Boolean);
  if (rawSegments.some(seg => seg.includes(':') || (seg !== '.' && seg !== '..' && (seg.endsWith('.') || seg.endsWith(' '))))) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Not found');
  }

  const full = path.resolve(ROOT, rel);
  const isWin = process.platform === 'win32';
  const normFull = isWin ? full.toLowerCase() : full;
  const normRootPrefix = isWin ? ROOT_PREFIX.toLowerCase() : ROOT_PREFIX;
  const normSelfFile = isWin ? SELF_FILE.toLowerCase() : SELF_FILE;

  if (!normFull.startsWith(normRootPrefix) || normFull === normSelfFile) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Not found');
  }

  const segments = path.relative(ROOT, full).split(path.sep);
  if (segments.some(seg => seg.startsWith('.') || seg.includes(':') || seg.endsWith('.') || seg.endsWith(' '))) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Not found');
  }

  fs.readFile(full, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not found');
    }
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(PORT, () => console.log(`Website on http://localhost:${PORT}  (API -> ${N8N.origin}/webhook/...)`));
