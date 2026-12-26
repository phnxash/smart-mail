// Smart Mail service worker: opens the app instantly, works offline, shows notifications.
const CACHE = 'smart-mail-v90';
const FILES = ['./', 'index.html', 'privacy.html', 'terms.html', 'case-study.html', 'install.html', 'legal.css', 'styles.css', 'redesign.css', 'mailtext.js', 'year.js', 'mime.js', 'guide.js', 'device.js', 'remind.js', 'signout.js', 'drafts.js', 'poll.js', 'look.js', 'aiwrite.js', 'vendor/purify.min.js', 'fonts/inter.woff2', 'fonts/newsreader.woff2', 'fonts/newsreader-italic.woff2', 'app.js', 'rules.js', 'deadlines.js', 'ics.js', 'gcal.js', 'digest.js', 'pdftext.js', 'google.js', 'assistant.js', 'talk.js', 'guard.js', 'search.js', 'chat.js', 'theme.js', 'tester.js', 'report.js', 'format.js', 'stats.js', 'data/sample.js', 'manifest.json', 'space.js', 'sky.js', 'vendor/three.js',
  'icons/icon.svg', 'icons/galaxy.webp', 'icons/disc.webp', 'icons/sky.webp', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

// Network first (so you always get the newest version), cache when offline.
// Only this app's own files are cached; your mail data is never cached here.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== location.origin) return;
  event.respondWith(
    fetch(event.request).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy));
      }
      return res;
    }).catch(() => caches.match(event.request).then((hit) => hit || caches.match('index.html')))
  );
});

// ---------- Notifications ----------
// The push signal is empty. We ask your own Google script what is new (with your key)
// and show it. OTP codes are never in these messages.
function idb(mode, fn) {
  return new Promise((resolve) => {
    const req = indexedDB.open('smart-mail', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onerror = () => resolve(null);
    req.onsuccess = () => {
      const tx = req.result.transaction('kv', mode);
      const out = fn(tx.objectStore('kv'));
      tx.oncomplete = () => resolve(out && out.result);
      tx.onerror = () => resolve(null);
    };
  });
}
const idbGet = (k) => idb('readonly', (s) => s.get(k));
const idbSet = (k, v) => idb('readwrite', (s) => { s.put(v, k); });
const safeHash = (u) => (typeof u === 'string' && /^#\/[\w/-]*$/.test(u) ? u : '#/');

async function showPending() {
  const api = await idbGet('api');
  const since = (await idbGet('since')) || 0;
  let items = [];
  if (api && /^https:\/\/script\.google\.com\//.test(api.url)) {
    try {
      // The key goes in the body (C4); a copy of the script made before that only understands the web address.
      let data = await (await fetch(api.url, { method: 'POST', body: JSON.stringify({ token: api.token, action: 'pushInfo', since: String(since) }), redirect: 'follow' })).json();
      if (!data.ok && /^(Not the admin server|Sign in again|Busy, try again later)$/.test(data.error || '')) {
        data = await (await fetch(api.url + '?token=' + encodeURIComponent(api.token) + '&action=pushInfo&since=' + encodeURIComponent(since), { redirect: 'follow' })).json();
      }
      if (data.ok) items = data.items || [];
    } catch (e) { /* offline: show the plain message below */ }
  }
  const base = { icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' };
  if (!items.length) {
    return self.registration.showNotification('Smart Mail', { ...base, body: 'You have new mail.', tag: 'sm-new', data: { url: '#/' } });
  }
  await idbSet('since', Math.max(...items.map((i) => Number(i.at) || 0)));
  await Promise.all(items.slice(-4).map((it) => self.registration.showNotification(String(it.title || 'Smart Mail').slice(0, 80), {
    ...base, body: String(it.body || '').slice(0, 200), tag: 'sm-' + String(it.id).slice(0, 60), data: { url: safeHash(it.url) }
  })));
  // Let any open window refresh right away.
  const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  wins.forEach((w) => w.postMessage({ refresh: true }));
}

self.addEventListener('push', (event) => { event.waitUntil(showPending()); });

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const hash = safeHash(event.notification.data && event.notification.data.url);
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if (new URL(w.url).origin === location.origin && 'focus' in w) {
        await w.focus();
        w.postMessage({ open: hash });
        return;
      }
    }
    await self.clients.openWindow(new URL('./' + hash, self.registration.scope).href);
  })());
});
