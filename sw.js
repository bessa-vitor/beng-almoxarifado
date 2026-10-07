// Service worker do Almoxarifado BENG.
// - Páginas/arquivos do próprio app: SEMPRE tenta a rede primeiro (assim uma versão nova
//   aparece logo após o deploy) e só usa o cache se estiver sem internet.
// - Bibliotecas de CDN (Firebase, Excel, QR, fontes): cache com atualização em segundo plano.
// - Dados (Firestore/Auth): nunca passam por aqui — vão direto pra rede.
const VERSAO = 'almox-2026-10-08';
const CACHE = VERSAO;
const CDNS = ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'unpkg.com', 'www.gstatic.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png']))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    e.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          if (res.ok) { const copia = res.clone(); caches.open(CACHE).then((c) => c.put(req, copia)); }
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('./')))
    );
    return;
  }

  if (CDNS.includes(url.hostname)) {
    e.respondWith(
      caches.match(req).then((cacheado) => {
        const rede = fetch(req)
          .then((res) => {
            if (res.ok || res.type === 'opaque') { const copia = res.clone(); caches.open(CACHE).then((c) => c.put(req, copia)); }
            return res;
          })
          .catch(() => cacheado);
        return cacheado || rede;
      })
    );
  }
});
