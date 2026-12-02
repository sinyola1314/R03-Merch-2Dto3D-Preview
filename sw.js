/* R03 小熊猫3D预览机 · 离线缓存（作者 囿一九_YOKKY）
   网页（index.html、beta/）：先用上次缓存的版本秒开，后台去 GitHub 取最新版存起来；内容变了就通知网页提示「点此更新」。
   第一次打开（还没缓存）直接走网络；断网时用缓存。
   同一网址下的其他文件（字体、图标）：有缓存用缓存，没有就下载后存起来。别的网站的文件不管。 */
const C='r03-v3';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
/* 网页内容的指纹（SHA-1），存在「网址?__sig」下面，用来判断后台取到的是不是新版 */
const sig=async r=>{const h=await crypto.subtle.digest('SHA-1',await r.clone().arrayBuffer());return Array.from(new Uint8Array(h),b=>b.toString(16).padStart(2,'0')).join('')};
const keep=async(c,key,res)=>{const s=await sig(res),o=await c.match(key+'?__sig'),p=o?await o.text():'';await c.put(key,res);await c.put(key+'?__sig',new Response(s));return p&&p!==s};
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;
  if(r.mode==='navigate'){if(/\/$|\/index\.html$/.test(u.pathname))e.respondWith(page(e,u));return}
  if(/\/sw\.js$/.test(u.pathname))return;
  e.respondWith(caches.open(C).then(c=>c.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok&&res.type==='basic')c.put(r,res.clone());return res}))));
});
async function page(e,u){
  const key=u.origin+u.pathname.replace(/index\.html$/,'');
  const c=await caches.open(C);const old=await c.match(key);
  const get=()=>fetch(key,{cache:'no-cache',credentials:'same-origin'});
  if(old){
    await c.delete(key+'?__new');
    e.waitUntil(get().then(async res=>{
      if(!res.ok||res.redirected)return;
      const changed=await keep(c,key,res);
      if(changed){await c.put(key+'?__new',new Response('1'));const cs=await self.clients.matchAll({type:'window',includeUncontrolled:true});cs.forEach(x=>x.postMessage({t:'r03-update'}))}
    }).catch(()=>{}));
    return old}
  try{const res=await get();if(res.redirected)return Response.redirect(res.url,302);if(res.ok)await keep(c,key,res.clone());return res}
  catch(err){return (await c.match(key))||new Response('<meta charset=utf-8><p style="font-family:sans-serif;padding:24px">网络连不上，第一次打开需要联网。<br>No connection. The first visit needs internet.</p>',{headers:{'Content-Type':'text/html;charset=utf-8'}})}
}
/* 网页打开后会来问一次「我这个网址有没有新版」：后台更新比网页加载得快时，上面的通知网页可能还没收到 */
self.addEventListener('message',e=>{const d=e.data||{};if(d.t!=='r03-check'||!e.source)return;
  e.waitUntil(caches.open(C).then(c=>c.match(location.origin+String(d.k||'').replace(/index\.html$/,'')+'?__new')).then(m=>{if(m)e.source.postMessage({t:'r03-update'})}))});
