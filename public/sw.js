const CACHE_NAME = 'almualim-alarabi-v14';
// يُحسب من نطاق التسجيل: /Remix1-new/ على GitHub Pages أو / في أي استضافة أخرى
const BASE = new URL(self.registration.scope).pathname;
const STATIC_ASSETS = ['', 'manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'].map(
  (p) => BASE + p
);

async function toCleanResponse(response) {
  if (!response || !response.redirected) return response;
  const body = await response.arrayBuffer();
  const headers = new Headers(response.headers);
  headers.delete('content-encoding');
  headers.delete('content-length');
  headers.delete('content-security-policy');
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => Promise.all(STATIC_ASSETS.map((u) => cache.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (
    !url.protocol.startsWith('http') ||
    url.origin !== self.location.origin ||
    !url.pathname.startsWith(BASE) ||
    url.pathname.includes('/@vite') ||
    url.pathname.includes('/@react-refresh') ||
    url.pathname.includes('/node_modules/')
  ) {
    return;
  }

  // طلبات الـ API على نفس النطاق: الشبكة أولاً (مع عدم تخزين 404/405)
  if (url.pathname.startsWith(BASE + 'api/')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok && !res.redirected) {
            const copy = res.clone();
            event.waitUntil(
              caches
                .open(CACHE_NAME)
                .then((c) => c.put(req, copy))
                .catch(() => {})
            );
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(req);
          return (
            cached ||
            new Response(
              JSON.stringify({
                offline: true,
                message:
                  'أنت في وضع عدم الاتصال بالإنترنت (Offline Mode). يتم عرض البيانات المحفوظة مؤقتاً.',
              }),
              { headers: { 'Content-Type': 'application/json' } }
            )
          );
        })
    );
    return;
  }

  // التنقّل (فتح التطبيق)
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(async (res) => {
          const clean = await toCleanResponse(res);
          if (clean && clean.ok) {
            const copy = clean.clone();
            event.waitUntil(
              caches
                .open(CACHE_NAME)
                .then((c) => c.put(BASE, copy))
                .catch(() => {})
            );
          }
          return clean;
        })
        .catch(async () => {
          const cached = (await caches.match(req)) || (await caches.match(BASE));
          return (
            cached ||
            new Response(
              '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>المعلم العربي</title></head><body><h1>تطبيق المعلم العربي</h1></body></html>',
              { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
            )
          );
        })
    );
    return;
  }

  // الملفات الثابتة: الشبكة أولاً ثم الكاش
  event.respondWith(
    fetch(req)
      .then(async (res) => {
        const clean = await toCleanResponse(res);
        if (clean && clean.ok) {
          const copy = clean.clone();
          event.waitUntil(
            caches
              .open(CACHE_NAME)
              .then((c) => c.put(req, copy))
              .catch(() => {})
          );
        }
        return clean;
      })
      .catch(async () => {
        const cached =
          (await caches.match(req)) || (await caches.match(req, { ignoreSearch: true }));
        return cached || new Response('', { status: 503, statusText: 'Offline' });
      })
  );
});
