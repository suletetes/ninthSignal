const CACHE='ninth-__VERSION__';
const assets=['/','/app.js','/style.css','/favicon.svg','/manifest.webmanifest'];
self.addEventListener('install',event=>event.waitUntil(
  caches.open(CACHE).then(cache=>cache.addAll(assets)).then(()=>self.skipWaiting())
));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys()) if(name.startsWith('ninth-')&&name!==CACHE) await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(url.origin!==location.origin || event.request.method!=='GET')return;
  const path=url.pathname==='/spectator'?'/':url.pathname;
  if(assets.includes(path))event.respondWith(caches.open(CACHE).then(async cache=>
    (await cache.match(path)) || fetch(event.request)));
});
