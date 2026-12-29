const VERSION='doubutsu-v20261229.6';
const FILES=["world.js","entries.js","photos.js","dictionary.js","details-data.js","features.js","lost.png","fossil.png","abyss.png",'./','index.html','style.css','images.js','data.js','core.js','app.js','art/21.jpg','icon-192.png','icon-512.png','apple-touch-icon.png','manifest.webmanifest','LICENSE-fluent-emoji.txt'];
const urls=new Set(FILES.map(f=>new URL(f,self.registration.scope).href));
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(VERSION);
  await cache.addAll(FILES.map(path=>new Request(path,{cache:'reload',credentials:'same-origin'})));
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('doubutsu-v')&&key!==VERSION)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||!urls.has(url.href))return;
 event.respondWith((async()=>{
  const cache=await caches.open(VERSION);
  try{
   const response=await fetch(req);
   if(response.ok&&!response.redirected&&response.type==='basic')await cache.put(req,response.clone()).catch(()=>{});
   return response;
  }catch(e){
   const fromCache=await cache.match(req,{ignoreVary:true});
   if(fromCache)return fromCache;
   throw e;
  }
 })());
});
