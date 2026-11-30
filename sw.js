// גרסה 2.9 — Meir Director's Cut (Self-Healing, Auth-Safe & uBlock Origin Style Filter Engine)
const CACHE_NAME = 'MeirDirectorsCut-v2.9';
let adBlockEnabled = true;
let uboStrictMode = true;
let customBlockRules = [];
let customAllowRules = [];

// רשימת הגנה קשיחה — מוודאת שהחוסם לעולם לא ישבור את האפליקציה, הענן, ה-API או הטריילרים
const CORE_ALLOW_HOSTS = [
  'firebaseapp.com', 'firebaseio.com', 'firestore.googleapis.com',
  'identitytoolkit.googleapis.com', 'securetoken.googleapis.com',
  'www.gstatic.com', 'apis.google.com', 'accounts.google.com',
  'api.themoviedb.org', 'image.tmdb.org', 'api.mdblist.com', 'mdblist.com',
  'omdbapi.com', 'api.tvmaze.com', 'api.jikan.moe',
  'generativelanguage.googleapis.com', 'translate.googleapis.com',
  'api.mymemory.translated.net', 'fonts.googleapis.com', 'fonts.gstatic.com',
  'youtube.com', 'youtube-nocookie.com', 'ytimg.com', 'googlevideo.com'
];

// פילטרים מובנים בהשראת uBlock Origin (EasyList + EasyPrivacy + Peter Lowe + Popunders/Badware)
const UBO_CORE_DOMAINS = [
  'doubleclick.net', 'googlesyndication.com', 'googleadservices.com', 'adservice.google.com',
  'pagead2.googlesyndication.com', 'tpc.googlesyndication.com', 'google-analytics.com',
  'ssl.google-analytics.com', 'googletagmanager.com', 'googletagservices.com',
  'taboola.com', 'outbrain.com', 'criteo.com', 'criteo.net', 'popads.net', 'popcash.net',
  'adnxs.com', 'amazon-adsystem.com', 'scorecardresearch.com', 'hotjar.com', 'clarity.ms',
  'mgid.com', 'propellerads.com', 'exoclick.com', 'connect.facebook.net', 'pixel.facebook.com',
  'ads.twitter.com', 'analytics.twitter.com', 'ads-twitter.com', 'bat.bing.com',
  'pubmatic.com', 'rubiconproject.com', 'openx.net', 'casalemedia.com', 'indexww.com',
  'bidswitch.net', 'smartadserver.com', 'adform.net', 'adroll.com', 'quantserve.com',
  'sharethis.com', 'addthis.com', 'newrelic.com', 'nr-data.net', 'segment.io', 'segment.com',
  'mixpanel.com', 'amplitude.com', 'fullstory.com', 'mouseflow.com', 'crazyegg.com',
  'luckyorange.com', 'bugsnag.com', 'sentry.io', 'branch.io', 'appsflyer.com', 'adjust.com',
  'onesignal.com', 'pushwoosh.com', 'revcontent.com', 'zergnet.com', 'zedo.com',
  'trafficjunky.net', 'juicyads.com', 'hilltopads.net', 'adsterra.com', 'adsterra.net',
  'highperformanceformat.com', 'monetag.com', 'clickadu.com', 'adcash.com', 'exosrv.com',
  'yieldmo.com', 'teads.tv', 'spotxchange.com', 'smaato.net', 'inmobi.com', 'applovin.com',
  'unityads.unity3d.com', 'vungle.com', 'chartboost.com', 'tapjoy.com', 'mopub.com',
  'flurry.com', 'moatads.com', 'doubleverify.com', 'adsafeprotected.com', 'imrworldwide.com',
  'omtrdc.net', 'demdex.net', 'krxd.net', 'bluekai.com', 'exelator.com', 'rlcdn.com',
  'mathtag.com', 'turn.com', 'rfihub.com', 'contextweb.com', 'gumgum.com', '33across.com',
  'media.net', 'mediavine.com', 'adthrive.com', 'ezoic.net', 'ezojs.com'
];

const UBO_PATH_PATTERNS = [
  '/pagead/', '/doubleclick/', '/adserver/', '/adservice/', '/popunder',
  '/prebid', '/ads.js', '/adsbygoogle', '/gtag/js', '/gtm.js', '/fbevents.js'
];

function parseUboFilterLines(rawText) {
  const blocks = [];
  const allows = [];
  String(rawText || '').split(/\r?\n/).forEach(line => {
    let s = line.trim();
    if (!s || s.startsWith('!') || s.startsWith('#') || s.includes('##')) return;
    let isAllow = false;
    if (s.startsWith('@@')) { isAllow = true; s = s.slice(2).trim(); }
    if (!s) return;
    // חילוץ דומיין מתחביר uBO כמו ||example.com^
    const domainMatch = s.match(/^\|\|([a-z0-9.-]+)\^?$/i);
    const rule = domainMatch
      ? { kind: 'domain', val: domainMatch[1].toLowerCase() }
      : { kind: 'substr', val: s.replace(/^\|\|/, '').replace(/\^$/g, '').toLowerCase() };
    if (!rule.val) return;
    (isAllow ? allows : blocks).push(rule);
  });
  customBlockRules = blocks;
  customAllowRules = allows;
}

function hostMatches(hostname, domain) {
  return hostname === domain || hostname.endsWith('.' + domain);
}

function shouldUboBlock(url) {
  const host = url.hostname.toLowerCase();
  const full = (host + url.pathname + url.search).toLowerCase();

  // 1) הגנת ליבה של האפליקציה
  if (CORE_ALLOW_HOSTS.some(d => hostMatches(host, d))) return false;

  // 2) חוקי החרגה אישיים (@@)
  if (customAllowRules.some(r => r.kind === 'domain' ? hostMatches(host, r.val) : full.includes(r.val))) {
    return false;
  }

  // 3) חוקי חסימה אישיים (My Filters)
  if (customBlockRules.some(r => r.kind === 'domain' ? hostMatches(host, r.val) : full.includes(r.val))) {
    return true;
  }

  // 4) רשימת הדומיינים של uBO (EasyList / EasyPrivacy / Peter Lowe)
  if (UBO_CORE_DOMAINS.some(d => hostMatches(host, d))) return true;

  // 5) במצב מחמיר — גם חסימת נתיבי פרסומות וטלמטריה נפוצים
  if (uboStrictMode && UBO_PATH_PATTERNS.some(p => full.includes(p))) return true;

  return false;
}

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
    if (event.data.strict !== undefined) uboStrictMode = event.data.strict !== false;
    if (event.data.customFilters !== undefined) parseUboFilterLines(event.data.customFilters);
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

  // 🛡️ מנוע חסימת פרסומות וטרקרים בסגנון uBlock Origin (EasyList + EasyPrivacy + My Filters)
  if (adBlockEnabled && url.origin !== self.location.origin && shouldUboBlock(url)) {
    event.respondWith(new Response('', { status: 204, statusText: 'Blocked by uBO Ad-Shield' }));
    self.clients.matchAll({ type: 'window' }).then(list => {
      list.forEach(c => c.postMessage({ type: 'AD_BLOCKED', host: url.hostname }));
    });
    return;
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
