// オフライン用の保存。いちど読みこんだ版を使いつづけ、タイトルの「アップデート」で消して取り直す。
const CACHE = 'obake';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.searchParams.has('check')) { e.respondWith(fetch(req.url, { cache: 'no-store' })); return; }   // 版の確認はいつも最新
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(req);
    if (hit) return hit;
    const res = await fetch(req.url, { cache: 'no-cache' });
    if (res.ok) c.put(req, res.clone());
    return res;
  }));
});
