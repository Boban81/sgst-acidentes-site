/* SGST Acidentes · service worker
   Guarda os arquivos do site para abrir sem internet.
   Estratégia "rede primeiro": com internet sempre pega a versão nova do site;
   sem internet usa a cópia guardada. Não guarda dados de ocorrências
   (eles ficam no IndexedDB do navegador) e não intercepta o Firebase
   (login e banco passam direto). */
const CACHE = 'sgst-acidentes-1.6.0-2.1.0-1.0.0';
const CORE = ['./', 'index.html', 'css/sgst-base.css', 'css/sgst-team.css', 'css/desktop.css', 'css/sgst-marca.css', 'css/sgst-icones.css', 'js/sgst-app.js', 'assets/logo-sgst-acidentes.svg', 'assets/marca-sgsst.svg', 'manifest.webmanifest'];

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', ev => {
  ev.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sgst-acidentes-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', ev => {
  const req = ev.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  const fbLib = url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/');   // bibliotecas do Firebase (arquivos fixos)
  if(!same && !fbLib) return;
  ev.respondWith(
    fetch(req).then(res => {
      if(res && (res.ok || res.type === 'opaque')){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, {ignoreSearch: same}).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
