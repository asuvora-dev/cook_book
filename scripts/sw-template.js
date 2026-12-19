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

async function page(req) {
  const hit = await caches.match(req, { ignoreSearch: true, ignoreVary: true, cacheName: PAGES });
  if (hit) return hit;
  try { return await fetch(req); }
  catch { return (await caches.match('/offline/', { cacheName: PAGES })) || Response.error(); }
}

// Photo cache keeps the photos used most recently (LRU). Cache.put() replaces the old entry
// and adds the new one at the end of the key list in one step, so a use is just a put, and
// trim() drops from the front. All photo-cache writes run one at a time through `queue`,
// so a trim never works from a key list that another write has already changed.
let queue = Promise.resolve();
function photoWrite(job) {
  queue = queue.then(job).catch(() => {});
  return queue;
}
async function trim(c) {
  const keys = await c.keys();
  for (let i = 0; i < keys.length - MAX_PHOTOS; i++) await c.delete(keys[i]);
}
const touch = (req, res, andTrim) => photoWrite(async () => {
  const c = await caches.open(PHOTOS);
  await c.put(req, res);
  if (andTrim) await trim(c);
});

// Returns the response plus any cache write to finish in the background.
async function asset(req) {
  const opts = { ignoreSearch: true, ignoreVary: true };
  const pre = await caches.match(req, { ...opts, cacheName: PAGES });
  if (pre) return { res: pre };
  const saved = await caches.match(req, { ...opts, cacheName: PHOTOS });
  if (saved) { const copy = saved.clone(); return { res: saved, bg: () => touch(req, copy, false) }; }
  const res = await fetch(req);
  if (res.ok && /\.(avif|webp|jpe?g|png)$/.test(new URL(req.url).pathname)) {
    const copy = res.clone();
    return { res, bg: () => touch(req, copy, true) };
  }
  return { res };
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname === '/sw.js') return;
  if (req.mode === 'navigate') e.respondWith(page(req));
  else {
    // waitUntil is called right away (some engines refuse it later); the background
    // cache write is chained onto it once asset() knows what to save.
    const work = asset(req);
    e.waitUntil(work.then((r) => r.bg && r.bg()).catch(() => {}));
    e.respondWith(work.then((r) => r.res).catch(() => Response.error()));
  }
});
