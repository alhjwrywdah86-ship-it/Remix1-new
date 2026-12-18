const CACHE_NAME = 'almualim-alarabi-v12';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/apple-touch-icon.png'
];

// Clean any redirected response so standalone PWA navigation never fails with ERR_FAILED
async function toCleanResponse(response) {
  if (!response || !response.redirected) {
    return response;
  }
  const body = await response.arrayBuffer();
  const cleanHeaders = new Headers(response.headers);
  cleanHeaders.delete('content-encoding');
  cleanHeaders.delete('content-length');
  cleanHeaders.delete('content-security-policy');
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: cleanHeaders
  });
}

// Install Event
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('[SW] Pre-caching warning:', err);
      });
    }).then(() => self.skipWaiting())
  );
});

// Activate Event (Purge all stale cache layers that may hold broken launch artifacts)
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') {
    return;
  }

  const url = new URL(event.request.url);

  // Only handle same-origin HTTP(S) requests; skip Vite HMR and third-party origins
  if (
    !url.protocol.startsWith('http') ||
    url.origin !== self.location.origin ||
    url.pathname.includes('vite') ||
    url.pathname.includes('@vite') ||
    url.pathname.includes('@react-refresh')
  ) {
    return;
  }

  // 1. Handle API Requests (Network First, Cache Fallback if offline)
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response && response.ok && !response.redirected) {
            const responseClone = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
          return response;
        })
        .catch(() => {
          return caches.match(event.request).then((cachedResponse) => {
            if (cachedResponse) {
              return cachedResponse;
            }
            return new Response(
              JSON.stringify({
                offline: true,
                message: 'أنت في وضع عدم الاتصال بالإنترنت (Offline Mode). يتم عرض البيانات المحفوظة مؤقتاً.'
              }),
              { headers: { 'Content-Type': 'application/json' } }
            );
          });
        })
    );
    return;
  }

  // 2. Handle Navigation Requests (Standalone App Shell Launch)
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(new Request(event.request.url, {
        method: 'GET',
        headers: event.request.headers,
        credentials: 'same-origin',
        redirect: 'follow'
      }))
        .then(async (networkResponse) => {
          const cleanResponse = await toCleanResponse(networkResponse);
          if (cleanResponse && cleanResponse.ok) {
            const responseCloneForRoot = cleanResponse.clone();
            const responseCloneForHtml = cleanResponse.clone();
            event.waitUntil(
              caches.open(CACHE_NAME).then((cache) =>
                Promise.all([
                  cache.put('/', responseCloneForRoot),
                  cache.put('/index.html', responseCloneForHtml)
                ])
              )
            );
          }
          return cleanResponse;
        })
        .catch(async () => {
          const cachedRoot = await caches.match('/');
          if (cachedRoot) return cachedRoot;
          const cachedHtml = await caches.match('/index.html');
          if (cachedHtml) return cachedHtml;
          return new Response(
            '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>المعلم العربي</title></head><body><h1>تطبيق المعلم العربي</h1></body></html>',
            { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          );
        })
    );
    return;
  }

  // 3. Handle Same-Origin Static Assets (Network First with Cache Fallback)
  event.respondWith(
    fetch(event.request)
      .then(async (networkResponse) => {
        const cleanResponse = await toCleanResponse(networkResponse);
        if (cleanResponse && cleanResponse.ok) {
          const responseClone = cleanResponse.clone();
          event.waitUntil(
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone))
          );
        }
        return cleanResponse;
      })
      .catch(async () => {
        const cachedResponse =
          (await caches.match(event.request)) ||
          (await caches.match(event.request, { ignoreSearch: true }));
        if (cachedResponse) {
          return cachedResponse;
        }
        return new Response('', { status: 503, statusText: 'Offline' });
      })
  );
});
