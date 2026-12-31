/* Service worker: avval tarmoqdan oladi (doim yangi versiya), internet boʻlmasa keshdan ochadi va bildirishnomani bosganda saytni ochadi. API soʻrovlari keshlanmaydi. */
const V='aitt-v84';
const ASSETS=['./','./index.html','./assets/style.css?v=84','./assets/config.js?v=84','./assets/texts.js?v=84','./assets/i18n.js?v=84','./assets/cd.js?v=84','./assets/engine.js?v=84','./assets/ind.js?v=84','./assets/lines.js?v=84','./assets/app.js?v=84','./assets/chart.js?v=84','./assets/layers.js?v=84','./assets/trade.js?v=84','./assets/signals.js?v=84','./assets/today.js?v=84','./assets/strats.js?v=84','./assets/claude.js?v=84','./assets/ans.js?v=84','./assets/ai.js?v=84','./assets/settings.js?v=84','./assets/vendor/lightweight-charts.standalone.production.js?v=84','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||u.origin!==location.origin)return;
 if(r.mode==='navigate'){e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./index.html'))));return}
 e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r)));
});
/* bildirishnoma bosilsa: ochiq sahifa oldinga chiqadi (kerakli boʻlimga oʻtib), boʻlmasa sayt ochiladi */
self.addEventListener('notificationclick',e=>{
 e.notification.close();const go=(e.notification.data&&e.notification.data.go)||'#day';
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs)if('focus' in c){c.postMessage({go});return c.focus()}return self.clients.openWindow('./'+go)}));
});
