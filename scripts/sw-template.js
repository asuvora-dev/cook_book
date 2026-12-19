// Cook Book service worker (generated at build time from scripts/sw-template.js).
// A new version waits. The page offers "New version, tap to update" (never during
// cooking mode); a tap sends SKIP_WAITING. Otherwise it takes over on the next app launch.
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;
const PAGES = 'cb-pages-' + VERSION;
const PHOTOS = 'cb-photos';
const MAX_PHOTOS = 200;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(PAGES).then((c) => c.addAll(PRECACHE)));
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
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

// Photo cache keeps the photos used most recently (LRU). The order is kept in our own
// index (photo URL -> last use time, stored in the cb-meta cache), not in the cache's key
// order (keyed by path), because browsers differ on whether a re-put moves a key. A saved photo is never
// rewritten, so it can't go missing for a moment. All index and cache writes run one at a
// time through `queue`.
const META = 'cb-meta';
const INDEX_URL = '/__photo-lru.json';
let index = null;
let queue = Promise.resolve();
function photoWrite(job) {
  queue = queue.then(job).catch(() => {});
  return queue;
}
async function loadIndex() {
  if (index) return index;
  try { index = await (await (await caches.open(META)).match(INDEX_URL)).json(); } catch { index = {}; }
  return index;
}
async function saveIndex() {
  await (await caches.open(META)).put(INDEX_URL, new Response(JSON.stringify(index), { headers: { 'Content-Type': 'application/json' } }));
}
async function trim(c) {
  const keys = await c.keys();
  if (keys.length <= MAX_PHOTOS) return;
  // Photos never seen by the index (older versions) count as least recently used.
  const at = (k) => index[new URL(k.url).pathname] || 0;
  keys.sort((a, b) => at(a) - at(b));
  for (const k of keys.slice(0, keys.length - MAX_PHOTOS)) { await c.delete(k); delete index[new URL(k.url).pathname]; }
}
const touch = (req, res) => photoWrite(async () => {
  await loadIndex();
  index[new URL(req.url).pathname] = Date.now();
  if (res) {
    const c = await caches.open(PHOTOS);
    await c.put(req, res);
    await trim(c);
  }
  await saveIndex();
});

// Returns the response plus any cache write to finish in the background.
async function asset(req) {
  const opts = { ignoreSearch: true, ignoreVary: true };
  const pre = await caches.match(req, { ...opts, cacheName: PAGES });
  if (pre) return { res: pre };
  const saved = await caches.match(req, { ...opts, cacheName: PHOTOS });
  if (saved) return { res: saved, bg: () => touch(req, null) };
  const res = await fetch(req);
  if (res.ok && /\.(avif|webp|jpe?g|png)$/.test(new URL(req.url).pathname)) {
    const copy = res.clone();
    return { res, bg: () => touch(req, copy) };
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
