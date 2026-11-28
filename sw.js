/* ============================================================
   Strivon — Service Worker (V2.2)
   - Nunca retorna respostas com redirect (corrige o erro do Safari
     "Response served by service worker has redirections").
   - Não cacheia Supabase/Auth/Storage/REST nem cross-origin.
   - Navegação (SPA) sempre serve o app shell limpo (index.html 200).
   ============================================================ */
const CACHE_NAME = 'fitlevup-v3-3f';
// Caches antigos (inclui todos os 'strivon-*') são apagados no 'activate' abaixo.
const ASSETS = [
  './',
  './index.html',
  './css/styles.css',
  './js/foods.js',
  './js/config.js',
  './js/supabaseClient.js',
  './js/db.js',
  './js/social.js',
  './js/notifications.js',
  './js/v21.js',
  './js/ai.js',
  './js/ai-ui.js',
  './js/economy.js',
  './js/economy-ui.js',
  './js/exerciseAliases.js',
  './js/exerciseLibrary.js',
  './js/workouts.js',
  './js/workouts-ui.js',
  './js/evolution-ui.js',
  './js/gamification.js',
  './js/ui.js',
  './js/screens.js',
  './js/app.js',
  './assets/exercises/gifs/placeholder.gif',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then((c) => Promise.allSettled(ASSETS.map((a) => c.add(a))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Não cachear nada dinâmico/externo
function shouldBypass(url) {
  return /supabase\.|\/auth|\/storage\/|\/rest\/v1|googleapis|gstatic|jsdelivr/.test(url);
}

// Garante um index.html SEM flag de redirect (senão o Safari quebra a navegação).
// SEMPRE reconstrói uma Response nova a partir do corpo -> redirected = false.
async function cleanShell() {
  let res = await caches.match('./index.html');
  if (!res) res = await caches.match('./');
  if (!res) {
    try { res = await fetch('./index.html', { redirect: 'follow' }); }
    catch (e) { res = null; }
  }
  if (res) {
    try {
      const body = await res.text();
      return new Response(body, { status: 200, statusText: 'OK', headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    } catch (e) { /* cai no fallback abaixo */ }
  }
  return new Response('<!doctype html><meta charset="utf-8"><h1>FitLevup</h1><p>Reabra com internet para carregar o app.</p>', { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const sameOrigin = req.url.startsWith(self.location.origin);
  if (!sameOrigin || shouldBypass(req.url)) return; // rede direta

  // Navegação (SPA): sempre o app shell limpo
  if (req.mode === 'navigate') {
    e.respondWith(cleanShell());
    return;
  }

  // Assets estáticos: cache-first; nunca cacheia !200, redirecionado ou opaco
  e.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && !res.redirected && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => cached);
    })
  );
});

// Clicar na notificação abre/foca o app
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '.';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) { if ('focus' in c) return c.focus(); }
      if (self.clients.openWindow) return self.clients.openWindow(url);
    })
  );
});


