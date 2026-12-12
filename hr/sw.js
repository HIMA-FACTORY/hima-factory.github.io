// عامل الخدمة: بيحفظ الصفحة على الموبايل علشان تفتح من غير إنترنت
var CACHE = 'hader-hr-v58';
var SCOPE_ = new URL('./', self.location.href).pathname;   // /hr/ — مانلمسش أي حاجة برّه الفولدر ده (موقع المصنع جنبنا)
var SHELL = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE && k.indexOf('hader-') === 0; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.indexOf(SCOPE_) !== 0) return;   // ملفات المصنع/الجذر مش بتاعتنا   // طلبات Apps Script تعدي مباشرة
  if (req.mode === 'navigate') {
    // الصفحة: جرّب النت الأول (علشان التحديثات)، ولو مفيش نت افتح النسخة المحفوظة
    e.respondWith(
      fetch(req).then(function (r) {
        var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put('index.html', copy); });
        return r;
      }).catch(function () { return caches.open(CACHE).then(function (c) { return c.match('index.html').then(function (m) { return m || c.match('./'); }); }); })
    );
    return;
  }
  e.respondWith(
    caches.open(CACHE).then(function (c0) { return c0.match(req, { ignoreSearch: true }); }).then(function (m) {
      var net = fetch(req).then(function (r) {
        if (r && r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
        return r;
      }).catch(function () { return m; });
      return m || net;
    })
  );
});

// ===== 📤 رفع التسجيلات المحفوظة في الخلفية (Background Sync) — حتى لو الصفحة مقفولة =====
// الصفحة بتحط نسخة من «لسه ماوصلتش» هنا (IndexedDB). أول ما النت يرجع، Chrome بيصحّي الجزء ده ويرفعها.
// الصفحة لما تتفتح بتبعتها تاني عادي، والسيرفر بيرجّع نفس النتيجة (مابيتسجلش مرتين).
var OFF_DB_ = 'somaya_off_v1';
function offDb_() { return new Promise(function (res, rej) { var r = indexedDB.open(OFF_DB_, 1); r.onupgradeneeded = function () { r.result.createObjectStore('kv'); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); }
function offGet_(db, k) { return new Promise(function (res) { try { var q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = function () { res(q.result); }; q.onerror = function () { res(undefined); }; } catch (e) { res(undefined); } }); }
function offPut_(db, k, v) { return new Promise(function (res) { try { var tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = function () { res(); }; tx.onerror = function () { res(); }; } catch (e) { res(); } }); }
var offBgBusy_ = null;
function offBgFlush_() {
  if (offBgBusy_) return offBgBusy_;
  offBgBusy_ = offDb_().then(function (db) {
    return Promise.all([offGet_(db, 'queue'), offGet_(db, 'api')]).then(function (a) {
      var q = (a[0] || []).slice(0, 150), api = a[1], done = {}, netFail = false, n = 0;
      if (!q.length || !api) return;
      return q.reduce(function (p, it) {
        return p.then(function () {
          if (netFail || !it || !it.id) return;
          return fetch(api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ fn: 'submitAttendance', args: [it.name, it.lat, it.lng, it.type, it.deviceId, it.photo, it.ts, it.acc, it.id, it.src || 'master', it.pin || '', it.fix || '', it.fast ? 1 : ''] }) })
            .then(function (r) { return r.json(); })
            .then(function (j) { if (j && j.ok && j.result && !j.result.err) { done[it.id] = 1; n++; } })   // اتسجل (أو اترفض نهائي) — الصفحة هتعرض النتيجة أول ما تتفتح
            .catch(function () { netFail = true; });
        });
      }, Promise.resolve()).then(function () {
        return offGet_(db, 'queue').then(function (cur) {   // نشيل اللي خلص بس (لو الصفحة ضافت حاجة جديدة في النص ماتضيعش)
          var left = (cur || []).filter(function (x) { return !done[x.id]; });
          return offPut_(db, 'queue', left).then(function () { return offPut_(db, 'bgAt', { at: Date.now(), n: n }); });
        }).then(function () { if (netFail) throw new Error('لسه مفيش نت'); });   // Chrome هيحاول تاني لوحده
      });
    });
  });
  var p = offBgBusy_; p.then(function () { offBgBusy_ = null; }, function () { offBgBusy_ = null; });
  return p;
}
self.addEventListener('sync', function (e) { if (e.tag === 'att-flush') e.waitUntil(offBgFlush_()); });
self.addEventListener('periodicsync', function (e) { if (e.tag === 'att-flush') e.waitUntil(offBgFlush_().catch(function () {})); });
self.addEventListener('message', function (e) { if (e.data === 'att-flush') { var p = offBgFlush_().catch(function () {}); if (e.waitUntil) e.waitUntil(p); } });
