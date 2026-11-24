importScripts('sw-rules.js');
const R = self.SkillUpRules;
const scope = self.registration.scope;
const at = (p) => new URL(p, scope).href;
const json = (body, status) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const cacheable = (res) => res && res.ok && res.type === 'basic';

self.addEventListener('install', (e) => e.waitUntil(
  caches.open(R.CACHES.shell).then((c) => c.addAll(['./', ...R.SHELL].map((p) => new Request(at(p), { cache: 'reload' }))))
  // No skipWaiting here: an update waits until the learner taps Refresh, so a lesson is never swapped mid-read.
));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const keep = Object.values(R.CACHES);
  for (const k of await caches.keys()) if (!keep.includes(k)) await caches.delete(k);   // removes old versions
  await self.clients.claim();
})()));

const handlers = {
  async 'shell-page'() { return (await caches.match(at('index.html'))) || fetch(at('index.html')); },
  async shell(req) {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(req); } catch { return json({ error: 'offline' }, 503); }
  },
  async lessons(req) {            // network-first: fresh when online, saved copy when not
    try {
      const res = await fetch(req);
      if (cacheable(res)) (await caches.open(R.CACHES.data)).put(req, res.clone());
      return res;
    } catch {
      const saved = (await (await caches.open(R.CACHES.courses)).match(req)) || (await (await caches.open(R.CACHES.data)).match(req));
      return saved || json({ error: 'offline-uncached' }, 503);
    }
  },
  async swr(req) {                // stale-while-revalidate for anything else
    const cache = await caches.open(R.CACHES.data);
    const hit = await cache.match(req);
    const net = fetch(req).then((res) => { if (cacheable(res)) cache.put(req, res.clone()); return res; }).catch(() => hit || json({ error: 'offline' }, 503));
    return hit || net;
  },
};

self.addEventListener('fetch', (e) => {
  const s = R.strategyFor(e.request.method, e.request.url, scope, e.request.mode);
  if (s !== 'bypass') e.respondWith(handlers[s](e.request));
});

self.addEventListener('message', (e) => {
  const { type, url } = e.data || {};
  const port = e.ports[0];
  if (type === 'SKIP_WAITING') { self.skipWaiting(); return; }
  if (type !== 'CACHE_COURSE' && type !== 'REMOVE_COURSE') return;
  e.waitUntil((async () => {
    try {
      const u = new URL(url, scope);
      if (u.origin !== location.origin || !R.isLessonPath(u.pathname.slice(new URL(scope).pathname.length))) throw new Error('not a lesson file');
      const cache = await caches.open(R.CACHES.courses);
      if (type === 'REMOVE_COURSE') await cache.delete(u.href);
      else { const res = await fetch(u.href, { cache: 'reload' }); if (!res.ok) throw new Error('HTTP ' + res.status); await cache.put(u.href, res); }
      port?.postMessage({ ok: true });
    } catch (err) { port?.postMessage({ ok: false, error: String(err.message || err) }); }
  })());
});
