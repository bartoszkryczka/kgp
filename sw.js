const CACHE = 'kgp-v11';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'css/app.css', 'data/peaks.js',
  'js/core.js', 'js/sync.js', 'js/scene.js', 'js/app.js', 'js/peak.js', 'js/features.js', 'js/ui.js', 'js/auth.js', 'js/main.js',
  'fonts/anton-latin.woff2', 'fonts/anton-latin-ext.woff2', 'fonts/outfit-latin.woff2', 'fonts/outfit-latin-ext.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== 'kgp-share').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
async function receiveShare(request) {
  try {
    const data = await request.formData();
    const files = data.getAll('files').filter(f => f && typeof f === 'object' && f.size > 0).slice(0, 50);
    const c = await caches.open('kgp-share');
    for (const k of await c.keys()) await c.delete(k);
    let i = 0;
    for (const f of files) {
      i++;
      await c.put(new Request(`./shared-file-${i}?n=${encodeURIComponent(f.name || 'trening.gpx')}`), new Response(f, { headers: { 'content-type': f.type || 'application/gpx+xml' } }));
    }
  } catch (_) { /* */ }
  return Response.redirect('./?share=1', 303);
}
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method === 'POST' && url.origin === location.origin && url.pathname.endsWith('/share-target')) { e.respondWith(receiveShare(req)); return; }
  if (req.method !== 'GET') return;
  if (url.hostname.endsWith('google.com') || url.hostname.endsWith('googleusercontent.com') || url.hostname.endsWith('opentopomap.org') || url.hostname.endsWith('open-meteo.com')) return;
  if (url.hostname === 'unpkg.com') {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; })));
    return;
  }
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; }).catch(() => caches.match(req).then(h => h || caches.match('index.html'))));
  }
});
