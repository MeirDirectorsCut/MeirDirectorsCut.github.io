// גרסה 5.12.5 — Meir Director's Cut (Fast Entry, Auto Watched Tracking, Smart Era Taste)
const CACHE_NAME = 'MeirDirectorsCut-v5.12.29';
const ADLIST_CACHE_NAME = 'MeirDirectorsCut-AdLists-v1';
let adBlockEnabled = true;
let uboStrictMode = true;
let customBlockRules = [];
let customAllowRules = [];
let liveBlockedDomains = new Set();
let liveListsLoadedAt = 0;

// מקורות רשמיים של AdGuard ו-uBlock Origin (נמשכים ישירות מהמאגרים הרשמיים ומתעדכנים כל 24 שעות)
const OFFICIAL_FILTER_SOURCES = [
  'https://adguardteam.github.io/AdGuardSDNSFilter/Filters/filter.txt',
  'https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/filters/badware.txt',
  'https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/filters/privacy.txt'
];

// רשימת הגנה קשיחה — מוודאת שהחוסם לעולם לא ישבור את האפליקציה, הענן, ה-API, רשימות החסימה או הטריילרים
const CORE_ALLOW_HOSTS = [
  'firebaseapp.com', 'firebaseio.com', 'firestore.googleapis.com',
  'identitytoolkit.googleapis.com', 'securetoken.googleapis.com',
  'www.gstatic.com', 'apis.google.com', 'accounts.google.com',
  'api.themoviedb.org', 'image.tmdb.org', 'api.mdblist.com', 'mdblist.com', 'graphql.anilist.co',
  'omdbapi.com', 'api.tvmaze.com', 'api.jikan.moe',
  'generativelanguage.googleapis.com', 'translate.googleapis.com',
  'api.mymemory.translated.net', 'fonts.googleapis.com', 'fonts.gstatic.com',
  'youtube.com', 'youtube-nocookie.com', 'ytimg.com', 'googlevideo.com',
  'vimeo.com', 'player.vimeo.com', 'justwatch.com',
  'adguardteam.github.io', 'raw.githubusercontent.com',
  'www.wikidata.org', 'apple.com', 'archive.org', 'animethemes.moe', 'sepiasearch.org',
  'pipedapi.kavin.rocks', 'api.piped.private.coffee', 'pipedapi.adminforge.de',
  'inv.nadeko.net', 'invidious.nerdvpn.de', 'yewtu.be'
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
  '/prebid', '/ads.js', '/adsbygoogle', '/gtag/js', '/gtm.js', '/fbevents.js',
  '/api/stats/ads', '/ptracking', '/get_midroll_info', '/youtubei/v1/player/ad_break'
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

function extractDomainsFromFilterText(text, targetSet) {
  const lines = String(text || '').split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const s = lines[i].trim();
    if (!s || s[0] === '!' || s[0] === '#' || s.startsWith('@@')) continue;
    // פורמט AdGuard / uBlock Origin: ||example.com^
    if (s.startsWith('||')) {
      const m = s.match(/^\|\|([a-z0-9.-]+\.[a-z]{2,})\^?(?:\$|$)/i);
      if (m) targetSet.add(m[1].toLowerCase());
    }
  }
}

function hostInDomainSet(hostname, domainSet) {
  if (!domainSet || domainSet.size === 0) return false;
  let cur = hostname;
  while (cur) {
    if (domainSet.has(cur)) return true;
    const dot = cur.indexOf('.');
    if (dot === -1) break;
    cur = cur.slice(dot + 1);
  }
  return false;
}

async function syncOfficialAdLists(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && liveBlockedDomains.size > 0 && (now - liveListsLoadedAt) < 24 * 60 * 60 * 1000) {
    return liveBlockedDomains.size;
  }

  const nextSet = new Set();
  const cache = await caches.open(ADLIST_CACHE_NAME);

  await Promise.all(OFFICIAL_FILTER_SOURCES.map(async (srcUrl) => {
    try {
      let text = '';
      if (!forceRefresh) {
        const cachedRes = await cache.match(srcUrl);
        if (cachedRes) text = await cachedRes.text();
      }
      if (!text) {
        const netRes = await fetch(srcUrl, { cache: 'no-cache' });
        if (netRes && netRes.ok) {
          text = await netRes.text();
          await cache.put(srcUrl, new Response(text, { headers: { 'Content-Type': 'text/plain' } }));
        }
      }
      if (text) extractDomainsFromFilterText(text, nextSet);
    } catch {}
  }));

  if (nextSet.size > 0) {
    liveBlockedDomains = nextSet;
    liveListsLoadedAt = now;
  }

  const total = liveBlockedDomains.size + UBO_CORE_DOMAINS.length;
  const clientsList = await self.clients.matchAll({ type: 'window' });
  clientsList.forEach(c => c.postMessage({ type: 'ADLISTS_READY', count: total }));
  return total;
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

  // 4) רשימת הדומיינים הרשמית החיה של AdGuard DNS + uBlock Origin (O(1) מהיר)
  if (hostInDomainSet(host, liveBlockedDomains)) return true;

  // 5) רשימת הדומיינים המובנית של uBO
  if (UBO_CORE_DOMAINS.some(d => hostMatches(host, d))) return true;

  // 6) במצב מחמיר — גם חסימת נתיבי פרסומות וטלמטריה נפוצים
  if (uboStrictMode && UBO_PATH_PATTERNS.some(p => full.includes(p))) return true;

  return false;
}

const scopedUrl = path => new URL(path, self.registration.scope).href;
const firebaseSDK = ['app','auth','firestore'].map(part=>`https://www.gstatic.com/firebasejs/10.7.1/firebase-${part}.js`);
const urlsToCache = ['', 'index.html', 'styles.css', 'app.js', 'site-studio.js', 'visual-studio.js', 'display-format.js', 'manifest.json', 'icon.png', 'icon.svg'].map(scopedUrl);

self.addEventListener('message', event => {
  if (!event.data) return;
  if (event.data.type === 'SET_ADBLOCK') {
    adBlockEnabled = event.data.enabled !== false;
    if (event.data.strict !== undefined) uboStrictMode = event.data.strict !== false;
    if (event.data.customFilters !== undefined) parseUboFilterLines(event.data.customFilters);
    if (adBlockEnabled) syncOfficialAdLists(false);
  } else if (event.data.type === 'SYNC_ADLISTS') {
    syncOfficialAdLists(Boolean(event.data.force));
  }
});

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.allSettled(
        [...urlsToCache,...firebaseSDK].map(async url => {
          const res = await fetch(new Request(url, { cache: 'no-cache', mode: 'cors' }));
          if (res && res.ok) await cache.put(url, res.clone());
        })
      )
    )
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames =>
      Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName.startsWith('MeirDirectorsCut-v') && cacheName !== CACHE_NAME) {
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
    event.respondWith(new Response(null, { status: 204, statusText: 'Blocked by uBO Ad-Shield' }));
    self.clients.matchAll({ type: 'window' }).then(list => {
      list.forEach(c => c.postMessage({ type: 'AD_BLOCKED', host: url.hostname }));
    });
    return;
  }

  // Cache pinned SDK source only. Firebase authentication and database requests are never cached here.
  if(firebaseSDK.includes(url.href)){
    event.respondWith(caches.open(CACHE_NAME).then(async cache=>{
      const cached=await cache.match(event.request);if(cached)return cached;
      const response=await fetch(event.request);if(response.ok)await cache.put(event.request,response.clone());return response;
    }));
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
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css') ||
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
        .catch(async () => (await caches.match(event.request)) || (event.request.mode === 'navigate' ? (await caches.match(scopedUrl('index.html'))) || (await caches.match(scopedUrl(''))) || Response.error() : Response.error()))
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
