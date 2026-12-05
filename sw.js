const V='turs-root-v23';const CORE=["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "./manifest-master.json", "./manifest-op.json", "./manifest-asst.json", "./manifest-prod.json", "./manifest-fore.json", "./manifest-elec.json", "./manifest-paddy.json", "./manifest-view.json"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x.indexOf('turs-')===0&&(true?x.indexOf('turs-mill-')!==0:x.indexOf('turs-mill-')===0)).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const M=r=>caches.open(V).then(c=>c.match(r));
const timeout=(p,ms)=>new Promise((ok,no)=>{const t=setTimeout(()=>no(new Error('timeout')),ms);p.then(r=>{clearTimeout(t);ok(r)},e=>{clearTimeout(t);no(e)})});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(u.origin!==location.origin||(true&&/^\/(mill|hr)\//.test(u.pathname))||/script\.google\.com$|googleusercontent\.com$/.test(u.hostname))return;
 if(r.mode==='navigate'){const net=fetch(r).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(V).then(c=>c.put('./index.html',cp))}return res});e.waitUntil(net.catch(()=>{}));e.respondWith(M('./index.html').then(m=>m||timeout(net,15000)).catch(()=>M('./index.html')));return}
 e.respondWith(M(r).then(m=>{const net=fetch(r).then(res=>{if(res&&res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res}).catch(()=>m);return m||net}))});
