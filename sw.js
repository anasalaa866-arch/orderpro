// OrderPro — service worker (v1344)
// ⚡ الصفحة (index.html) ~1.4MB وتحميلها من GitHub ساعات بياخد 30–50 ثانية.
// الحل: نفتح من نسخة محفوظة على الجهاز فوراً، ونجيب النسخة الجديدة في الخلفية.
// لو اتغيرت ← بيظهر شريط «فيه تحديث» والضغط عليه بيعمل ريفريش. الـ API مالوش أي كاش.
const C = 'op-shell-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for(const k of await caches.keys()) if(k.startsWith('op-shell-') && k !== C) await caches.delete(k);
  await self.clients.claim();
})()));
const isShell = u => /\/orderpro\/(index\.html)?$/.test(u.pathname);
async function refresh(req, cached){
  try{
    const res = await fetch(req.url.split('?')[0], { cache:'no-store', credentials:'same-origin' });
    if(!res.ok) return null;
    const c = await caches.open(C);
    const tag = res.headers.get('etag') || res.headers.get('last-modified') || '';
    const oldTag = cached ? (cached.headers.get('etag') || cached.headers.get('last-modified') || '') : '';
    await c.put('shell', res.clone());
    if(cached && tag && tag !== oldTag) for(const cl of await self.clients.matchAll({ type:'window' })) cl.postMessage({ type:'op-update' });
    return res;
  }catch(e){ return null; }
}
self.addEventListener('fetch', e => {
  const req = e.request; if(req.method !== 'GET') return;
  const u = new URL(req.url);
  if(u.origin !== self.location.origin || req.mode !== 'navigate' || !isShell(u)) return;
  if(u.searchParams.has('fresh')) return;   // ?fresh=1 = افتح من النت على طول
  e.respondWith((async () => {
    const c = await caches.open(C), cached = await c.match('shell');
    if(cached){ e.waitUntil(refresh(req, cached)); return cached; }
    return (await refresh(req, null)) || fetch(req);
  })());
});
