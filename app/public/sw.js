const CACHE_NAME = 'rjr-oleo-static-v1';

self.addEventListener('install', () => {
  // Sem skipWaiting: a sessão aberta continua no worker atual.
  // Quando o usuário fecha e reabre a abá, o novo SW é ativado.
  console.log('Service Worker installed');
});

self.addEventListener('activate', (event) => {
  // Limpar caches antigos
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
    ),
  );
  console.log('Service Worker activated');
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
    event.respondWith(networkFirstNav(request));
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
  return /\.(?:js|css|png|svg|webp|ico|woff2?|wasm|webmanifest|json)$/i.test(pathname);
}

/**
 * Estratégia Network First para navegação:
 * - Tenta rede primeiro
 * - Se falhar, tenta cache
 * - Se tudo falhar, retorna erro amigável
 */
async function networkFirstNav(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      // Armazenar em cache (clonar pois response só pode ser lido uma vez)
      const copy = response.clone();
      try {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, copy);
      } catch (cacheErr) {
        console.warn('Cache error:', cacheErr);
      }
    }
    return response;
  } catch (networkErr) {
    console.warn('Network error:', networkErr);
    
    // Tentar cache
    const cached = await caches.match(request);
    if (cached) {
      return cached;
    }
    
    // Voltar para index.html para SPA funcionar
    try {
      const indexCache = await caches.match('/index.html');
      if (indexCache) {
        return indexCache;
      }
    } catch (e) {
      console.warn('Index cache error:', e);
    }
    
    // Retornar erro genérico
    return new Response(
      'Página não disponível offline',
      { status: 503, statusText: 'Service Unavailable' }
    );
  }
}

/**
 * Estratégia Network First para assets:
 * 1. Tenta buscar da rede (dados atualizados)
 * 2. Se sucesso, armazena em cache e retorna
 * 3. Se falhar, tenta usar versão em cache
 * 4. Se nada funcionar, retorna erro
 */
async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const copy = response.clone();
      try {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, copy);
      } catch (cacheErr) {
        console.warn('Cache error:', cacheErr);
      }
    }
    return response;
  } catch (networkErr) {
    console.warn('Network fetch error:', networkErr);
    
    // Falha na rede: tentar cache
    const cached = await caches.match(request);
    if (cached) {
      return cached;
    }
    
    // Nenhuma versão disponível
    return new Response(
      'Recurso não disponível',
      { status: 404, statusText: 'Not Found' }
    );
  }
}
