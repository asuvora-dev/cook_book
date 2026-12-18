// Cook Book service worker (generated at build time from scripts/sw-template.js).
// Updates are silent: a new version waits and takes over on the next app launch,
// so nothing changes in the middle of cooking.
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;
const PAGES = 'cb-pages-' + VERSION;
const PHOTOS = 'cb-photos';
const MAX_PHOTOS = 200;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(PAGES).then((c) => c.addAll(PRECACHE)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('cb-pages-') && k !== PAGES) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function trim() {
  const c = await caches.open(PHOTOS);
  const keys = await c.keys();
  for (let i = 0; i < keys.length - MAX_PHOTOS; i++) await c.delete(keys[i]);
}

async function page(req) {
  const hit = await caches.match(req, { ignoreSearch: true, ignoreVary: true, cacheName: PAGES });
  if (hit) return hit;
  try { return await fetch(req); }
  catch { return (await caches.match('/offline/', { cacheName: PAGES })) || Response.error(); }
}

// Photo cache keeps the photos used most recently (LRU): every use moves a photo to the
// end of the cache's key list, and trim() drops from the front.
async function touch(req, res) {
  const c = await caches.open(PHOTOS);
  await c.delete(req, { ignoreSearch: true, ignoreVary: true });
  await c.put(req, res);
}

async function asset(req, e) {
  const opts = { ignoreSearch: true, ignoreVary: true };
  const pre = await caches.match(req, { ...opts, cacheName: PAGES });
  if (pre) return pre;
  const saved = await caches.match(req, { ...opts, cacheName: PHOTOS });
  if (saved) { e.waitUntil(touch(req, saved.clone()).catch(() => {})); return saved; }
  const res = await fetch(req);
  if (res.ok && /\.(avif|webp|jpe?g|png)$/.test(new URL(req.url).pathname)) {
    e.waitUntil(touch(req, res.clone()).then(trim).catch(() => {}));
  }
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname === '/sw.js') return;
  if (req.mode === 'navigate') e.respondWith(page(req));
  else e.respondWith(asset(req, e).catch(() => Response.error()));
});
