// Serwer testowy: serwuje aplikację z katalogu repozytorium i udaje backend Google Apps Script (Code.gs na atrapie usług Google).
const http = require('http'), fs = require('fs'), path = require('path');
const { createEnv } = require('./gas_mock');
const ROOT = path.join(__dirname, '..');
const PORT = +process.env.PORT || 8765;
let env = createEnv(); const ctl = { down: false, log: [] };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const body = (req) => new Promise(r => { const ch = []; req.on('data', d => ch.push(d)); req.on('end', () => r(Buffer.concat(ch).toString())); });
http.createServer(async (req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const send = (c, b, t = 'application/json') => { res.writeHead(c, { 'Content-Type': t }); res.end(typeof b === 'string' || Buffer.isBuffer(b) ? b : JSON.stringify(b)); };
  if (url === '/gas') { const b = await body(req); let p = {}; try { p = JSON.parse(b); } catch (_) { /* */ } ctl.log.push({ action: p.action, bytes: b.length }); if (ctl.down) return send(503, 'down', 'text/plain'); return send(200, env.ctx.doPost({ postData: { contents: b } }).getContent()); }
  if (url === '/_ctl') { const c = JSON.parse(await body(req)); if (c.cmd === 'reset') { env = createEnv(); ctl.down = false; ctl.log = []; } if (c.cmd === 'set') Object.assign(ctl, c.values); return send(200, { ok: true }); }
  if (url === '/_state') return send(200, { db: env.dbFile() ? env.dbFile().content : null, log: ctl.log, tracks: env.live(/^KGP_track_/).length });
  const file = path.join(ROOT, url === '/' ? 'index.html' : url);
  if (!file.startsWith(ROOT) || /[\\/](tests|backend|node_modules|\.git)[\\/]/.test(file) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return send(404, 'nf', 'text/plain');
  let data = fs.readFileSync(file);
  if (file.endsWith('index.html')) data = data.toString().replace(/ integrity="[^"]*"/g, '');   // atrapa biblioteki mapy nie ma podpisu SRI
  send(200, data, TYPES[path.extname(file)] || 'application/octet-stream');
}).listen(PORT, () => console.log('serwer testowy: http://localhost:' + PORT));
