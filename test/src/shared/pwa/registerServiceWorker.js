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
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .catch((error) => {
        // Falha silenciosa - não deve interromper a sessão do usuário
        console.debug('Service Worker registration failed:', error);
      });
  });
}
