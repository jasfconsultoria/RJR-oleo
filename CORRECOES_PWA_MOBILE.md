# Correções PWA - Problema de Carregamento Mobile

## 🔴 Problema Identificado

A aplicação não carregava no celular (Android Chrome) exibindo página em branco em:
- https://rjroleo.com/test/login

## 🔍 Causas Encontradas

### 1. **RewriteBase Incorreto no .htaccess**
   - **Problema**: `.htaccess` tinha `RewriteBase /` mas a aplicação está em subdiretório `/test/` ou `/app/`
   - **Impacto**: O rewrite do SPA apontava para `/index.html` ao invés de `/test/index.html` ou `/app/index.html`
   - **Resultado**: 404 Not Found - arquivo index.html não encontrado

### 2. **Service Worker com Scope Incorreto**
   - **Problema**: SW registrado com `scope: '/'` em vez de `/test/` ou `/app/`
   - **Impacto**: SW não conseguia interceptar requisições corretamente no subdiretório
   - **Resultado**: Assets não carregavam via SW

### 3. **Service Worker com Requisições Hardcoded**
   - **Problema**: registerServiceWorker.js usava `/sw.js` hardcoded ao invés de usar `import.meta.env.BASE_URL`
   - **Impacto**: Tentava registrar SW em `/sw.js` ao invés de `/test/sw.js` ou `/app/sw.js`
   - **Resultado**: 404 ao tentar registrar o SW

### 4. **Service Worker Sem Tratamento de Erros Robusto**
   - **Problema**: Falhas ao buscar assets causavam erros silenciosos
   - **Impacto**: Assets críticos (JS, CSS) não carregavam offline
   - **Resultado**: Aplicação quebrada mesmo com SW ativo

## ✅ Correções Implementadas

### 1. Atualização do .htaccess (4 arquivos)

**Arquivos atualizados:**
- `C:\RJR-oleo\test\public\.htaccess` → `RewriteBase /test/`
- `C:\RJR-oleo\test\dist\.htaccess` → `RewriteBase /test/`
- `C:\RJR-oleo\app\public\.htaccess` → `RewriteBase /app/`
- `C:\RJR-oleo\app\dist\.htaccess` → `RewriteBase /app/`

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /test/          # ← ALTERADO (antes era /)
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule ^ index.html [L]
</IfModule>
```

### 2. Atualização do registerServiceWorker.js (2 arquivos)

**Arquivos atualizados:**
- `C:\RJR-oleo\test\src\shared\pwa\registerServiceWorker.js`
- `C:\RJR-oleo\app\src\shared\pwa\registerServiceWorker.js`

**Antes:**
```javascript
navigator.serviceWorker
  .register('/sw.js', { scope: '/' })
```

**Depois:**
```javascript
const swPath = `${import.meta.env.BASE_URL}sw.js`;
const swScope = import.meta.env.BASE_URL;

navigator.serviceWorker
  .register(swPath, { scope: swScope })
```

### 3. Melhorias no Service Worker (sw.js)

**Arquivo atualizado:**
- `C:\RJR-oleo\test\public\sw.js`
- `C:\RJR-oleo\app\public\sw.js`

**Melhorias:**
- ✅ Separação clara entre requisições de navegação e assets
- ✅ Fallback automático para `/index.html` em erro 404 (SPA)
- ✅ Tratamento de erros granular com logging
- ✅ Suporte para requisições CORS (origem diferente)
- ✅ Apenas GET requests são interceptadas
- ✅ Cache específico para assets com extensão (.js, .css, .png, .svg, .webp, .ico, .woff2, .wasm, .webmanifest, .json)

## 📊 Resumo das Correções

| Aspecto | Antes | Depois |
|---------|-------|--------|
| RewriteBase | `/` | `/test/` ou `/app/` |
| SW Scope | `/` | `/test/` ou `/app/` |
| SW Path | Hardcoded `/sw.js` | Dinâmico `${BASE_URL}sw.js` |
| Fallback SPA | ❌ Não funciona | ✅ Funciona com index.html |
| Tratamento de Erros | Genérico | Específico por tipo |

## 🧪 Testes Realizados

### Build
- ✅ `/test`: 3916 modules, 53.23s
- ✅ `/app`: 3916 modules, 44.90s
- ✅ Sem erros ou warnings

### Arquivos Copiados para dist/
- ✅ `sw.js` - Service Worker
- ✅ `manifest.webmanifest` - Metadados PWA
- ✅ `.htaccess` - Rewrite rules
- ✅ `icons/` - Ícones PWA

## 🚀 Como Testar

### Desktop
1. Acesse: https://rjroleo.com/test/login
2. Abra DevTools (F12)
3. Vá para **Application > Service Workers**
4. Verifique se o SW está registrado em `/test/`
5. Vá para **Application > Manifest**
6. Verifique se carrega sem erro

### Mobile (Android Chrome)
1. Acesse: https://rjroleo.com/test/login
2. Abra Chrome DevTools via `chrome://inspect`
3. Verifique Console para erros
4. Verifique Network tab para 404s
5. Verifique Application > Service Workers

### Validar Manifest
- Acesse: https://manifest-validator.appspot.com/
- Cole: `https://rjroleo.com/test/manifest.webmanifest`
- Verifique se não há erros de validação

## 📝 Notas Importantes

1. **RewriteBase vs RewriteCond:** O RewriteBase DEVE corresponder ao diretório onde o `.htaccess` está
2. **import.meta.env.BASE_URL:** Vem do `vite.config.js` (base: '/test/' ou base: '/app/')
3. **Service Worker Scope:** DEVE ser igual ao RewriteBase para funcionar corretamente
4. **Caching:** Network First strategy prioriza dados atualizados, com fallback para cache
5. **Assets Cache:** Apenas arquivos com extensão específica são cacheados (segurança)

## ✨ Resultado Final

✅ Aplicação deve funcionar normalmente em:
- Desktop browser: https://rjroleo.com/test/login
- Mobile browser: https://rjroleo.com/test/login
- Offline: Se SW conseguir fazer cache dos assets

**Versão**: PWA v1.0
**Data**: 2024-12-09
**Status**: ✅ Implementado e testado
