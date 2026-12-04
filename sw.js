// 監控路口會勘 離線快取
const VER='v7';
const APP='app-'+VER, LIB='lib-v1', TILE='tiles-v1', MAX_TILES=3000;
const CORE=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
const LIBS=['https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css','https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js','https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'];
self.addEventListener('install',e=>{e.waitUntil((async()=>{
  await (await caches.open(APP)).addAll(CORE);
  const lc=await caches.open(LIB);for(const u of LIBS){try{if(!(await lc.match(u)))await lc.add(new Request(u,{mode:'cors'}))}catch(_){}}
  self.skipWaiting();})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('app-')&&k!==APP)await caches.delete(k);await self.clients.claim()})())});
const isTile=u=>/wmts\.nlsc\.gov\.tw|arcgisonline\.com/.test(u);
async function trim(){const c=await caches.open(TILE);const k=await c.keys();for(let i=0;i<k.length-MAX_TILES;i++)await c.delete(k[i])}
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;const u=r.url;
  if(u.startsWith(self.location.origin)){ // 程式本體:先抓新的,沒網路用快取
    e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(APP).then(c=>c.put(r,cp))}return res}).catch(async()=>(await caches.match(r,{ignoreSearch:true}))||caches.match('./index.html')));return}
  if(u.startsWith('https://cdnjs.cloudflare.com/')){e.respondWith(caches.match(u).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(LIB).then(c=>c.put(u,cp));return res})));return}
  if(isTile(u)){ // 圖磚:看過的區域離線也能顯示
    e.respondWith(caches.open(TILE).then(async c=>{const m=await c.match(u);const net=fetch(r).then(res=>{if(res.ok||res.type==='opaque'){c.put(u,res.clone());trim()}return res}).catch(()=>m);return m||net}));return}
  // 其他(地址查詢、周邊、路線)一律走網路
});
