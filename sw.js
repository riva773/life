const CACHE = 'v71';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', '0.bin', '1.bin', '3.bin', '4.bin', '5.bin', '6.bin'];
async function clean(res) {
  if (!res || !res.redirected) return res;
  const body = await res.blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (const f of FILES) { try { const res = await fetch(f, { cache: 'reload' }); if (res.ok) await c.put(f, await clean(res)); } catch (err) {} }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), key = r.url.split('?')[0];
    if (r.mode === 'navigate' || u.pathname.endsWith('.bin')) {
      try {
        const raw = await Promise.race([fetch(r.url, { cache: 'no-cache' }), new Promise(res => setTimeout(() => res(null), 3000))]);
        const res = await clean(raw);
        if (res && res.ok) { await c.put(key, res.clone()); return res; }
      } catch (err) {}
      return (await c.match(key)) || (await c.match(r, { ignoreSearch: true })) || (r.mode === 'navigate' ? await c.match('index.html') : null) || fetch(r);
    }
    const hit = await c.match(r, { ignoreSearch: true });
    if (hit) return hit;
    try { const res = await clean(await fetch(r)); if (res.ok) await c.put(r, res.clone()); return res; }
    catch (err) { return new Response('', { status: 504 }); }
  })());
});




