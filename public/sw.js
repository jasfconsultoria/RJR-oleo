const CACHE_NAME = 'rjr-oleo-static-v1';

self.addEventListener('install', () => {
  // Sem skipWaiting: a sessão aberta continua no worker atual.
  // Quando o usuário fecha e reabre a abá, o novo SW é ativado.
});

self.addEventListener('activate', (event) => {
  // Limpar caches antigos
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
    ),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;

  // Apenas processar requisições GET
  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);

  // Apenas processar requisições da mesma origem
  if (url.origin !== self.location.origin) {
    return;
  }

  // Requisições de navegação (HTML): usar Network First
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
    return;
  }

  // Requisições de assets estáticos: usar Network First
  if (!isStaticAsset(url.pathname)) {
    return;
  }

  event.respondWith(networkFirst(request));
});

/**
 * Verifica se a URL é um asset estático (JS, CSS, imagens, etc)
 */
function isStaticAsset(pathname) {
  return /\.(?:js|css|png|svg|webp|ico|woff2?|wasm|webmanifest)$/i.test(pathname);
}

/**
 * Estratégia Network First:
 * 1. Tenta buscar da rede (dados atualizados)
 * 2. Se sucesso, armazena em cache e retorna
 * 3. Se falhar, tenta usar versão em cache
 * 4. Se nada funcionar, retorna erro 504 (Service Unavailable)
 *
 * Ideal para: dados dinâmicos, dashboards, informações críticas
 */
async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok && response.type === 'basic') {
      const copy = response.clone();
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, copy);
    }
    return response;
  } catch {
    // Falha na rede: tentar cache
    const cached = await caches.match(request);
    if (cached) {
      return cached;
    }
    // Nenhuma versão disponível
    return new Response('', { status: 504, statusText: 'Service Unavailable' });
  }
}
