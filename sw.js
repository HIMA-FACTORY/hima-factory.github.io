const V='turs-root-v18';const CORE=["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "./manifest-master.json", "./manifest-op.json", "./manifest-asst.json", "./manifest-prod.json", "./manifest-fore.json", "./manifest-elec.json", "./manifest-paddy.json", "./manifest-view.json"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.indexOf('turs-root-')===0&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const timeout=(p,ms)=>new Promise((ok,no)=>{const t=setTimeout(()=>no(new Error('timeout')),ms);p.then(r=>{clearTimeout(t);ok(r)},e=>{clearTimeout(t);no(e)})});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(u.origin!==location.origin||(true&&u.pathname.indexOf('/mill/')===0)||/script\.google\.com$|googleusercontent\.com$/.test(u.hostname))return;
 if(r.mode==='navigate'){const net=fetch(r).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(V).then(c=>c.put('./index.html',cp))}return res});e.waitUntil(net.catch(()=>{}));e.respondWith(caches.match('./index.html').then(m=>m||timeout(net,15000)).catch(()=>caches.match('./index.html')));return}
 e.respondWith(caches.match(r).then(m=>{const net=fetch(r).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res}).catch(()=>m);return m||net}))});
