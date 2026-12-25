// Cook Book service worker (generated at build time from scripts/sw-template.js).
// A new version waits. The page offers "New version, tap to update" (never during
// cooking mode); a tap sends SKIP_WAITING. Otherwise it takes over on the next app launch.
// The previous version's page cache is kept until the next update, so a tab still running
// the old pages (e.g. one frozen in the background mid-cooking) can load its files offline.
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

const META = 'cb-meta';
const PAGES_URL = '/__pages.json';
let prev = null; // older page caches still kept: names
async function loadPrev() {
  if (prev) return prev;
  try { prev = (await (await (await caches.open(META)).match(PAGES_URL)).json()).prev || []; } catch { prev = []; }
  return prev;
}

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const meta = await caches.open(META);
    let cur = null;
    try { cur = (await (await meta.match(PAGES_URL)).json()).cur; } catch {}
    const olds = (await caches.keys()).filter((k) => k.startsWith('cb-pages-') && k !== PAGES);
    // Keep the version this one replaces (all of them if an older worker never recorded it).
    const keep = cur && cur !== PAGES ? olds.filter((k) => k === cur) : olds;
    for (const k of olds) if (!keep.includes(k)) await caches.delete(k);
    prev = keep;
    await meta.put(PAGES_URL, new Response(JSON.stringify({ cur: PAGES, prev: keep }), { headers: { 'Content-Type': 'application/json' } }));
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
  for (const name of await loadPrev()) {
    const old = await caches.match(req, { ...opts, cacheName: name });
    if (old) return { res: old };
  }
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
