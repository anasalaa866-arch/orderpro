// شاشة «اعرف السعر» — service worker
// الصفحة نفسها بتتحفظ على الجهاز عشان تفتح لو التابلت اتقفل واتفتح والنت مقطوع.
// النت الأول دايماً (عشان أي نسخة جديدة توصل)، ولو مردش في 5 ثواني ← المحفوظة.
// الأسعار مش هنا: الصفحة بتحفظها في IndexedDB، والـ API مالوش أي كاش.
const C = 'cfx-pc-v1';
const PAGE = new URL('./', self.location).href;
const LOGO = new URL('logo.png', self.location).href;
// قارئ كاميرا الموبايل: رقم النسخة في الاسم، فالمحفوظ الأول. بيتحفظ أول ما حد يستخدمه بس
const LIB = ['js', 'wasm'].map(x => new URL('zxing-3.1.9.' + x, self.location).href);
const WAIT = 5000;
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(C);
  await c.addAll([PAGE, LOGO].map(u => new Request(u, { cache: 'reload' })));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for(const k of await caches.keys()) if(k.startsWith('cfx-pc-') && k !== C) await caches.delete(k);
  await self.clients.claim();
})()));

async function save(key, res){ const c = await caches.open(C); await c.put(key, res); }

// النت الأول، والمحفوظة لو فشل أو اتأخر. التحميل بيكمّل في الخلفية ويتحفظ للمرة الجاية
async function netFirst(e, key){
  const net = fetch(key, { cache: 'no-store' }).then(async r => {
    if(!r.ok) throw new Error('HTTP ' + r.status);
    await save(key, r.clone());
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  const saved = await caches.match(key);
  if(!saved) return net;
  return Promise.race([net, new Promise(r => setTimeout(r, WAIT, saved))]).catch(() => saved);
}
// الخطوط والقارئ مابيتغيروش — المحفوظ الأول، عشان الصفحة ماتقفش مستنياهم والنت واقع
async function savedFirst(req){
  const saved = await caches.match(req.url);
  if(saved) return saved;
  const r = await fetch(req.url, { mode: 'cors', credentials: 'omit' });
  if(r.ok) await save(req.url, r.clone());
  return r;
}

self.addEventListener('fetch', e => {
  const req = e.request; if(req.method !== 'GET') return;
  const u = new URL(req.url), clean = u.origin + u.pathname;
  if(req.mode === 'navigate' && (clean === PAGE || clean === PAGE + 'index.html')) return e.respondWith(netFirst(e, PAGE));
  if(clean === LOGO) return e.respondWith(netFirst(e, LOGO));
  if(LIB.includes(clean)) return e.respondWith(savedFirst(req));
  if(FONT_HOSTS.includes(u.hostname)) return e.respondWith(savedFirst(req));
});
