/* Increment CACHE on each release. Cache only the app shell, never Google or MapGenie requests. */
const CACHE='leonida-guide-v4.10.0', ASSETS=['./','./index.html','./cloud.js','./cloud-merge.js','./cloud-config.js','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 try{
  const bundle=await Promise.all(ASSETS.map(async a=>{const response=await fetch(new Request(a,{cache:'reload'}));if(!response.ok)throw Error('Missing app asset '+a);return [a,response];}));
  for(const [a,response] of bundle){
   if(a==='./'||a==='./index.html'){const body=await response.clone().text();if(!body.includes('VI Completion Guide v4.10.0 ·')||!body.includes('function loadMedia490(')||!body.includes('function applyMapCategory491(')||!body.includes('function stepKey410('))throw Error('HTML deployment incomplete');}
   if(a==='./cloud.js'){const body=await response.clone().text();if(!body.includes('function resumeNative480()'))throw Error('Cloud deployment incomplete');}
   if(a==='./cloud-merge.js'){const body=await response.clone().text();if(!body.includes("'positions'"))throw Error('Coordinate merge deployment incomplete');}
  }
  await Promise.all(bundle.map(([a,response])=>cache.put(a,response)));
 }catch(err){await caches.delete(CACHE);throw err;}
 // Activate this repair immediately after the complete bundle has been verified.
 await self.skipWaiting();
})()));
self.addEventListener('message',e=>{if(e.data?.type==='LEONIDA_SKIP_WAITING')e.waitUntil(self.skipWaiting());if(e.data?.type==='LEONIDA_VERSION'&&e.ports?.[0])e.ports[0].postMessage({version:CACHE.replace('leonida-guide-v','')});});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('leonida-guide-v')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url),scope=new URL(self.registration.scope);
 if(e.request.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 const rel='./'+u.pathname.slice(scope.pathname.length);
 const shell=rel==='./'||rel==='./index.html';
 // Do not respond to navigation requests for scripts or diagnostic URLs with HTML.
 if(e.request.mode==='navigate'&&!shell)return;
 if(!ASSETS.includes(rel))return;
 e.respondWith((async()=>{
  const c=await caches.open(CACHE);
  const cached=await c.match(rel);
  if(cached)return cached;
  return fetch(e.request);
 })());
});
