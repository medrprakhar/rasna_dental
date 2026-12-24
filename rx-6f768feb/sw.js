/* Rasna Prescription: loads the newest version when the website is up; opens the last saved copy when the internet or the website is down. */
var PREFIX = 'rasna-rx-', CACHE = PREFIX + 'v4', WAIT = 10000;
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.add(new Request('./', { cache: 'no-store' })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf(PREFIX) === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  function saved() {
    return caches.open(CACHE).then(function (c) {
      return c.match(req, { ignoreSearch: true }).then(function (r) { return r || (req.mode === 'navigate' ? c.match('./') : undefined); });
    });
  }
  var net = fetch(req, { cache: 'no-store' }).then(function (res) {
    if (!res || !res.ok) return res;
    var copy = res.clone();
    return caches.open(CACHE).then(function (c) { return c.put(req, copy); }).catch(function () {}).then(function () { return res; });
  });
  e.waitUntil(net.catch(function () {}));
  /* website error page, redirect or no internet: use the saved copy if there is one */
  var good = net.then(function (res) { return res && res.ok ? res : saved().then(function (r) { return r || res; }); },
    function (err) { return saved().then(function (r) { if (r) return r; throw err; }); });
  var slow = new Promise(function (ok) { setTimeout(function () { saved().then(function (r) { if (r) ok(r); }); }, WAIT); });
  e.respondWith(Promise.race([good, slow]));
});
