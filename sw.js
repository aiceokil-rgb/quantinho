/* Quantinho — service worker: funciona sem internet.
 * Ao publicar mudança, aumente VERSION (senão quem instalou não recebe a versão nova). */
var VERSION = 'quantinho-v1.1.5-3';
var SHELL = ['./', 'index.html', 'app.css?v=1.1.5-4', 'i18n.js?v=1.1.5', 'db.js?v=1.1.5', 'scan.js?v=1.1.5', 'app.js?v=1.1.5-4', 'kit/duriup-kit.js?v=1411.4.9',
  'manifest.json', 'icons/icon-192.png', 'icons/favicon-48.png', 'icons/qr-quantinho.svg', 'privacidade/'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('quantinho-') === 0 && k !== VERSION; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // GA, lista de anúncios: rede
  // rede primeiro (pega a versão nova; no-cache = pergunta ao servidor, 304 se igual), cache se estiver sem internet
  var rq = e.request; if (rq.mode !== 'navigate') { try { rq = new Request(e.request, { cache: 'no-cache' }); } catch (x) { rq = e.request; } }
  e.respondWith(fetch(rq).then(function (r) {
    if (r.ok) { var cp = r.clone(); caches.open(VERSION).then(function (c) { c.put(e.request, cp); }); }
    return r;
  }).catch(function () {
    return caches.match(e.request).then(function (m) { return m || caches.match(e.request, { ignoreSearch: true }); })
      .then(function (m) { return m || (e.request.mode === 'navigate' ? caches.match('./') : undefined); })
      .then(function (m) { return m || Response.error(); });
  }));
});
