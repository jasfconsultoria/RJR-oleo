// Detectar o basename baseado na URL
export const getBasename = () => {
  const pathname = window.location.pathname;
  
  // Se está em /test/* → basename = /test
  if (pathname.startsWith('/test/') || pathname === '/test') {
    return '/test';
  }
  
  // Se está em /test/* → basename = /test
  if (pathname.startsWith('/test/') || pathname === '/test') {
    return '/test';
  }
  
  // Default (desenvolvimento local)
  return '';
};
