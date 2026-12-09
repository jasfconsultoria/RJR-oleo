export function registerServiceWorker() {
  if (!import.meta.env.PROD) {
    console.log('⏭️ Service Worker registration skipped in development');
    return;
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' })
        .then(registration => {
          console.log('✅ Service Worker registered:', registration.scope);
        })
        .catch(error => {
          console.error('❌ Service Worker registration failed:', error);
        });
    });
  } else {
    console.warn('⚠️ Service Worker não suportado neste navegador');
  }
}
