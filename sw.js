/* Mantovani Team · service worker
   - abre o app sem internet (guarda as telas, estilos, GIFs e bibliotecas)
   - recebe as notificações do chat "Dúvidas" com o app fechado */
const V = 'mt-v131';
const SHELL = ['./', 'index.html', 'app.js', 'chat.js', 'cardio.js', 'extras.js', 'medidas.js', 'relatorio.js', 'exercicios.js', 'corpo.js', 'face.js', 'icones.js', 'img/corpo3-base.webp', 'img/corpo3-ama.webp', 'img/corpo3-base-f.webp', 'img/corpo3-ama-f.webp', 'img/capa-peito-1.webp', 'img/capa-costas-1.webp', 'img/capa-ombros-1.webp', 'img/capa-pernas-1.webp', 'img/capa-gluteos-1.webp', 'img/capa-posteriores-1.webp', 'img/capa-posteriores-1-m.webp', 'img/capa-peito-1-m.webp', 'img/capa-costas-1-m.webp', 'img/capa-ombros-1-m.webp', 'img/capa-pernas-1-m.webp', 'img/capa-gluteos-1-m.webp', 'config.js', 'styles.css', 'logo.png', 'mark.png', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'];
const MEDIA = 'mt-media';
const LIBS = 'mt-libs';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('mt-v') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms));

async function networkFirst(req) {
  const c = await caches.open(V);
  try {
    const r = await Promise.race([fetch(req), timeout(4000)]);
    if (r && r.ok) c.put(req, r.clone());
    return r;
  } catch (e) {
    const hit = await c.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await c.match('index.html') : null);
    if (hit) return hit;
    throw e;
  }
}
/* as telas abrem na hora, direto do que está guardado; versão nova chega com o próximo V (obrigatório subir a cada publicação) */
const TELAS = new Set(SHELL.map(p => new URL(p, self.location).pathname));
async function guardado(req) {
  const c = await caches.open(V);
  const hit = await c.match(req.mode === 'navigate' ? 'index.html' : req, { ignoreSearch: true });
  return hit || networkFirst(req);
}
async function cacheFirst(req, name) {
  const c = await caches.open(name);
  const hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone());
  return r;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  /* vídeos vão direto para a rede: o Safari pede o arquivo em pedaços (Range) e não toca vídeo servido pelo cache */
  if (req.headers.has('range') || /\.(mp4|mov|m4v|webm)$/i.test(u.pathname)) return;
  if (u.hostname.endsWith('supabase.co')) { if (u.pathname.includes('/storage/v1/object/public/midia/')) return e.respondWith(cacheFirst(req, MEDIA)); return; } // dados sempre ao vivo; GIFs enviados ficam guardados
  if (u.origin === self.location.origin) {
    if (/\.(gif|png|jpe?g|webp)$/i.test(u.pathname) && !/icon-|logo|mark/.test(u.pathname)) return e.respondWith(cacheFirst(req, MEDIA));
    return e.respondWith(TELAS.has(u.pathname) ? guardado(req) : networkFirst(req));
  }
  if (/(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname)) return e.respondWith(cacheFirst(req, LIBS));
});

/* ---------- notificações ---------- */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'Mantovani Team', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Mantovani Team', {
    body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.tag || 'duvidas', renotify: true, vibrate: d.vibrate || [200, 100, 200], silent: false, data: { url: d.url || './#duvidas' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const alvo = new URL((e.notification.data && e.notification.data.url) || './#duvidas', self.registration.scope).href;
  e.waitUntil((async () => {
    const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of cs) { if (c.url.startsWith(self.registration.scope)) { await c.focus(); c.postMessage({ abrir: alvo }); return; } }
    await self.clients.openWindow(alvo);
  })());
});
