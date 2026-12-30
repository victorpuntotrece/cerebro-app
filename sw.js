const V='cerebro-v55';
const APP=['./','index.html','entiende.js','recuerda.js','ent.js','sync.js','dinero.js','calc.js','perro.js','casa.js','perro/bien.webp','perro/contento.webp','perro/comiendo.webp','perro/malo.webp','perro/dormido.webp','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(APP.map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(u.origin!==location.origin||e.request.method!=='GET')return;
  // siempre red sin caché HTTP (para coger mejoras al momento); copia local si no hay conexión
  e.respondWith(fetch(e.request,{cache:'no-store'}).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));
});
self.addEventListener('push',e=>{
  let d={};try{d=e.data.json()}catch(x){d={title:'Cerebro',body:e.data&&e.data.text()}}
  // Los avisos de rutina o de 13 no se amontonan: cada uno nuevo quita los anteriores. Los recordatorios de eventos (k 'ev:…') se quedan.
  const limpia=self.registration.getNotifications().then(ns=>ns.forEach(n=>{const k=(n.data||{}).k||'';if(!k.startsWith('ev:')||k===d.k)n.close()})).catch(()=>{});
  e.waitUntil(limpia.then(()=>self.registration.showNotification(d.title||'Cerebro',{body:d.body||'',icon:'icon-192.png',badge:'icon-192.png',tag:d.k||'cerebro',data:{k:d.k}})));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if('focus' in c){c.postMessage('recordatorio');return c.focus()}}return clients.openWindow('./')}));
});
