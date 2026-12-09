/**
 * Registra o Service Worker para habilitar PWA
 * Apenas em produção e com suporte do navegador
 */
export function registerServiceWorker() {
  // Pré-condições: produção, ambiente do navegador, suporte a SW
  if (!import.meta.env.PROD || typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  // Aguardar o carregamento completo da página
  window.addEventListener('load', () => {
    // Usar import.meta.env.BASE_URL para o caminho correto (vem do vite.config.js)
    const swPath = `${import.meta.env.BASE_URL}sw.js`;
    const swScope = import.meta.env.BASE_URL;
    
    navigator.serviceWorker
      .register(swPath, { scope: swScope })
      .catch((error) => {
        // Falha silenciosa - não deve interromper a sessão do usuário
        console.debug('Service Worker registration failed:', error);
      });
  });
}
