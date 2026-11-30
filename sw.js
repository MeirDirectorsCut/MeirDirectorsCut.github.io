// גרסה  — Meir Director's Cut (Self-Healing, Auth-Safe & Built-in Ad-Shield)
const CACHE_NAME = 'MeirDirectorsCut-v2.8';
let adBlockEnabled = true;

const AD_BLOCK_PATTERNS = [
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'adservice.google.',
  'google-analytics.com',
  'googletagmanager.com',
  'taboola.com',
  'outbrain.com',
  'criteo.com',
  'criteo.net',
  'popads.net',
  'adnxs.com',
  'amazon-adsystem.com',
  'scorecardresearch.com',
  'hotjar.com',
  'clarity.ms',
  'mgid.com',
  'propellerads.com',
  'exoclick.com',
  'connect.facebook.net'
];

const urlsToCache = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.json',
  './icon.png',
  './icon.svg'
];

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SET_ADBLOCK') {
    adBlockEnabled = event.data.enabled !== false;
  }
});

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.allSettled(urlsToCache.map(url => cache.add(url)))
    )
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames =>
      Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      )
    )
  );
  return self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // 🛡️ חסימת פרסומות וטרקרים ברמת הרשת (לא נוגע ב-Firebase, TMDB, OMDb, MDBList או YouTube)
  if (adBlockEnabled && url.origin !== self.location.origin) {
    const full = (url.hostname + url.pathname).toLowerCase();
    if (AD_BLOCK_PATTERNS.some(p => full.includes(p))) {
      event.respondWith(new Response('', { status: 204, statusText: 'Blocked by Ad-Shield' }));
      self.clients.matchAll({ type: 'window' }).then(list => {
        list.forEach(c => c.postMessage({ type: 'AD_BLOCKED', host: url.hostname }));
      });
      return;
    }
  }

  // חוק ברזל 1: לא נוגעים בבקשות Firebase, TMDB, OMDb, YouTube או שרתים חיצוניים לגיטימיים
  if (url.origin !== self.location.origin || url.pathname.startsWith('/__/')) {
    return;
  }

  // חוק ברזל 2: דפי HTML, קובץ ה-manifest והאייקונים עובדים בשיטת Network First (עדכון מיידי מ-GitHub)
  const isFreshAsset =
    event.request.mode === 'navigate' ||
    (event.request.headers.get('accept') || '').includes('text/html') ||
    url.pathname.endsWith('manifest.json') ||
    /\/icon[^/]*\.(svg|png|ico|webp)$/i.test(url.pathname);

  if (isFreshAsset) {
    event.respondWith(
      fetch(new Request(event.request, { cache: 'no-cache' }))
        .then(response => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => caches.match(event.request).then(cached => cached || (event.request.mode === 'navigate' ? caches.match('./index.html') : undefined)))
    );
    return;
  }

  // חוק ברזל 3: קבצים סטטיים בשיטת Stale-While-Revalidate
  event.respondWith(
    caches.match(event.request).then(cachedResponse => {
      const fetchPromise = fetch(event.request).then(networkResponse => {
        if (networkResponse && networkResponse.status === 200) {
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, networkResponse.clone()));
        }
        return networkResponse;
      }).catch(() => {});
      return cachedResponse || fetchPromise;
    })
  );
});

// פתיחת האפליקציה בלחיצה על התראת פרק חדש
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      if (clientList.length > 0) return clientList[0].focus();
      return clients.openWindow('./');
    })
  );
});
