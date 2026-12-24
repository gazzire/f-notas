// Abre sem internet: usa a rede quando há, e a última cópia quando não há.
const CACHE = 'fnotas-v1';

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    const pagina = await fetch('./', { cache: 'no-cache' });
    const arquivos = [...(await pagina.clone().text()).matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map((m) => m[1]);
    await c.put('./', pagina);
    await c.addAll(arquivos);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const nome of await caches.keys()) if (nome.startsWith('fnotas-') && nome !== CACHE) await caches.delete(nome);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const r = await fetch(e.request);
      if (r.ok) c.put(e.request, r.clone());
      return r;
    } catch (erro) {
      const guardada = (await c.match(e.request, { ignoreVary: true })) || (e.request.mode === 'navigate' && (await c.match('./', { ignoreVary: true })));
      if (guardada) return guardada;
      throw erro;
    }
  })());
});
