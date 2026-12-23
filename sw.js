'use strict';
const root=self.registration.scope;
const cacheName='quiz-study-1-'+new URL(root).pathname;
const books=['','fd/','sh/','cn/'].map(x=>new URL(x,root).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const pages=await caches.open(cacheName);
 await Promise.all(books.map(async u=>{try{
  const res=await fetch(u,{cache:'no-cache',credentials:'omit'});
  if(res.ok&&!res.redirected&&res.headers.get('content-type')?.includes('text/html'))await pages.put(u,res);
 }catch{}}));
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET'||!req.url.startsWith(root))return;
 const key=req.url.split('?')[0].replace(/index\.html$/,'');
 const asset=/^(fd|sh|cn)\/assets\/[0-9a-f]+\/(standard|doc-\d+|pic-\d+-\d+)\.bin$/.test(key.slice(root.length));
 if(!books.includes(key)&&!asset)return;
 e.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  const saved=await cache.match(key);
  if(saved&&asset)return saved;
  const update=async()=>{
   try{
    const res=await fetch(req);
    if(res.status!==200||res.redirected)return saved||res;
    const type=res.headers.get('content-type')||'';
    if(asset?!type.includes('text/html'):type.includes('text/html')){
     try{await cache.put(key,res.clone())}catch{}
    }else if(saved)return saved;
    return res
   }catch(err){if(saved)return saved;throw err}
  };
  if(!saved)return update();
  return Promise.race([update(),new Promise(resolve=>setTimeout(()=>resolve(saved),2500))])
 })())
});
