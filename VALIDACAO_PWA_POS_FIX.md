# Validação PWA - Pós Correções

## ✅ Checklist de Validação

### 1. Arquivos Críticos Presentes
- [ ] `/test/dist/sw.js` existe
- [ ] `/test/dist/manifest.webmanifest` existe
- [ ] `/test/dist/.htaccess` existe
- [ ] `/test/dist/icons/` contém icon-192.png e icon-512.png
- [ ] `/app/dist/sw.js` existe
- [ ] `/app/dist/manifest.webmanifest` existe
- [ ] `/app/dist/.htaccess` existe
- [ ] `/app/dist/icons/` contém icon-192.png e icon-512.png

### 2. Configuração .htaccess
- [ ] `/test/public/.htaccess` tem `RewriteBase /test/`
- [ ] `/test/dist/.htaccess` tem `RewriteBase /test/`
- [ ] `/app/public/.htaccess` tem `RewriteBase /app/`
- [ ] `/app/dist/.htaccess` tem `RewriteBase /app/`

### 3. Configuração Service Worker
- [ ] `/test/src/shared/pwa/registerServiceWorker.js` usa `import.meta.env.BASE_URL`
- [ ] `/app/src/shared/pwa/registerServiceWorker.js` usa `import.meta.env.BASE_URL`
- [ ] `sw.js` tem fallback para `/index.html`
- [ ] `sw.js` trata erros de network com graceful fallback

### 4. Builds Compilados
```bash
# Terminal 1 - Test
cd C:\RJR-oleo\test
npm run build

# Terminal 2 - App
cd C:\RJR-oleo\app
npm run build
```

✅ Ambos devem compilar sem erros

### 5. Deploy para Produção

**IMPORTANTE:** Depois de deployar, testar:

#### Desktop Browser
1. Abrir: https://rjroleo.com/test/login
2. F12 → Application → Service Workers
3. Verificar se SW está registrado em `/test/`
4. F12 → Application → Manifest
5. Verificar se manifesto carrega sem erro

#### Mobile Chrome
1. Abrir: https://rjroleo.com/test/login
2. `chrome://inspect` → DevTools remoto
3. Console: verificar se há erros
4. Network: verificar se assets carregam (200 ou cache)
5. Application → Service Workers: verificar status

#### Validação Manifest
- URL: https://manifest-validator.appspot.com/
- Input: `https://rjroleo.com/test/manifest.webmanifest`
- Resultado esperado: ✅ Válido (sem erros)

### 6. Testes de Funcionalidade

#### Teste Online
- [ ] Página carrega normalmente
- [ ] Routing funciona (clique em links)
- [ ] Formulários funcionam
- [ ] API calls funcionam (network)

#### Teste Offline (após SW cache)
1. Visitar página normal (online)
2. DevTools → Network → Throttle (Offline)
3. Tentar navegar páginas já visitadas
4. ✅ Esperado: Carrega do cache

#### Teste de Instalação (Mobile/PWA)
1. Chrome: Menu → "Instalar app"
2. ✅ Esperado: Opção de instalar aparece
3. Instalar e abrir
4. ✅ Esperado: App abre como aplicativo

## 📋 Troubleshooting

### Problema: Blank Page no Mobile
**Causa possível:**
- .htaccess RewriteBase incorreto
- SW não registrando
- index.html retornando 404

**Solução:**
```bash
# Verificar no servidor:
1. /test/dist/index.html existe?
2. /test/dist/.htaccess tem RewriteBase /test/?
3. /test/dist/sw.js existe?
```

### Problema: SW não registra
**Causa possível:**
- `/test/sw.js` retorna 404
- import.meta.env.BASE_URL não está configurado

**Solução:**
```bash
# Verificar vite.config.js
# /test/vite.config.js: base: '/test/'
# /app/vite.config.js: base: '/app/'
```

### Problema: Assets não carregam (404)
**Causa possível:**
- index.html não está fallback corretamente
- Assets não estão em /test/dist/assets/

**Solução:**
```bash
# No servidor:
ls -la /test/dist/assets/ | head -20
# Deve ter: *.js, *.css arquivos
```

## 🎯 Resultado Esperado

```
✅ Página abre no mobile
✅ Routing funciona
✅ SW registrado em /test/ ou /app/
✅ Manifest válido
✅ App instalável no PWA
✅ Offline funciona (após cache)
```

---

**Data**: 2024-12-09
**Responsável**: Copilot
**Status**: Pronto para validação
