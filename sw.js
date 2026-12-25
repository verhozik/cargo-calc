/* sw.js — офлайн-кэш. Ключ кэша — путь без query. */
const CACHE = 'cargo-v15';
const FILES = [
  'index.html', 'cargo.html', 'account.html', 'pay.html', 'analytics.html', 'ext.html', 'offline.html',
  'offer.html', 'privacy.html', 'refund.html', 'recovery.html', '404.html',
  'styles.css', 'manifest.json', 'favicon.svg',
  'icon-192.png', 'icon-512.png', 'icon-180.png', 'icon-maskable-512.png',
  'nav.js', 'metrika.js', 'mailto-fix.js', 'mobile.js', 'subnote.js',
  'sale-config.js', 'config.js', 'guard.js', 'optin.js',
  'calc/calc.css', 'calc/core.js', 'calc/engine.js', 'calc/actions.js', 'calc/views.js',
  'calc/app.js', 'calc/cart-v2.js', 'calc/cart-ui.js', 'calc/buyer.js', 'calc/analytics.js',
  'calc/box-receive.js', 'calc/quick.js', 'calc/backup.js', 'calc/sync.js', 'calc/photos.js',
  'calc/ext-bridge.js'
];
function keyOf(req){try{const u=new URL(req.url);return u.origin+u.pathname;}catch(e){return req.url;}}
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(FILES.map(f=>c.add(f).catch(()=>null)))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  let url;try{url=new URL(e.request.url);}catch(err){return;}
  if(e.request.method!=='GET')return;
  if(url.origin!==self.location.origin)return;
  if(url.protocol!=='http:'&&url.protocol!=='https:')return;
  const key=keyOf(e.request);
  e.respondWith(fetch(e.request).then(res=>{if(res&&res.ok){const c=res.clone();caches.open(CACHE).then(x=>x.put(key,c)).catch(()=>{});}return res;}).catch(()=>caches.match(key).then(h=>h||caches.match('offline.html'))));
});
