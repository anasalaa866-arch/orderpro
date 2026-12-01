// Team chat service worker — إشعارات + تشغيل أسرع
const CACHE = 'team-v1';
const SHELL = ['./', './index.html', './manifest.json', '../chat/icons/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if(e.request.method !== 'GET' || u.origin !== location.origin) return;   // الـ API دايماً من النت
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)).catch(() => {}); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});
self.addEventListener('push', event => {
  let d = {};
  try{ d = event.data ? event.data.json() : {}; }catch(_){ d = { title:'💬 الفريق', body: event.data ? event.data.text() : '' }; }
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type:'window', includeUncontrolled:true });
    // التطبيق مفتوح قدامه على نفس الشات ← مفيش داعي لإشعار
    const tgt = new URL(d.url || './', self.registration.scope).searchParams.get('c');
    for(const w of wins) w.postMessage({ type:'push', c:tgt });
    if(tgt && wins.some(w => w.visibilityState === 'visible' && w.url.includes('c=' + tgt))) return;
    if(typeof d.badge === 'number' && self.navigator.setAppBadge) self.navigator.setAppBadge(d.badge).catch(() => {});
    await self.registration.showNotification(d.title || '💬 الفريق', {
      body: d.body || '', tag: d.tag || 'team', renotify: true, silent: !!d.silent, dir:'rtl', lang:'ar',
      icon:'../chat/icons/icon-192.png', badge:'../chat/icons/badge-96.png', vibrate: d.silent ? [] : [150, 80, 150], data:{ url: d.url || './' } });
  })());
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || './', self.registration.scope).href;
  const c = new URL(url).searchParams.get('c');
  event.waitUntil((async () => {
    const list = await self.clients.matchAll({ type:'window', includeUncontrolled:true });
    const w = list.find(x => x.url.startsWith(self.registration.scope));
    if(w){ await w.focus(); if(c) w.postMessage({ type:'open', c }); return; }
    await self.clients.openWindow(url);
  })());
});
self.addEventListener('message', e => {
  if(e.data?.type === 'clear' && e.data.tag) self.registration.getNotifications({ tag:e.data.tag }).then(ns => ns.forEach(n => n.close()));
});
