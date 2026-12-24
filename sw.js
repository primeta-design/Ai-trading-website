/* Service worker: avval tarmoqdan oladi (doim yangi versiya), internet boʻlmasa keshdan ochadi va bildirishnomani bosganda saytni ochadi. API soʻrovlari keshlanmaydi. */
const V='aitt-v65';
const ASSETS=['./','./index.html','./assets/style.css?v=63','./assets/app.js?v=63','./assets/config.js?v=63','./assets/lab.js?v=63','./assets/ind.js?v=63','./assets/tech.js?v=63','./assets/bt.js?v=63','./assets/engine.js?v=63','./assets/levels.js?v=63','./assets/scalp.js?v=63','./assets/trend.js?v=63','./assets/i18n-dict.js?v=63','./assets/i18n.js?v=63','./assets/shell.js?v=63','./assets/today.js?v=63','./assets/sig.js?v=63','./assets/forecast.js?v=63','./assets/prognoz.js?v=63','./assets/draw.js?v=63','./assets/strats.js?v=63','./assets/goldrep-data.js?v=63','./assets/goldrep.js?v=63','./assets/playbook-data.js?v=63','./assets/playbook.js?v=63','./assets/topdown.js?v=63','./assets/cd.js?v=63','./assets/vendor/lightweight-charts.standalone.production.js?v=63','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin)return;
 if(r.mode==='navigate'){e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./index.html'))));return}
 e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r)));
});
self.addEventListener('notificationclick',e=>{
 e.notification.close();
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs)if('focus' in c)return c.focus();return self.clients.openWindow('./#grafik')}));
});
