# ⚡ QUICK REFERENCE - PWA RJR Óleo /test

## 🚀 Comandes Essenciais

```bash
# 1. Desenvolvimento Local
cd C:\RJR-oleo\test
npm run dev
# Acesse: http://localhost:5174/test/

# 2. Build para Produção
npm run build
# Resultado: dist/ pronto

# 3. Testar Production Local
cd dist
python -m http.server 8000
# Acesse: http://localhost:8000/ (Service Worker não ativa sem HTTPS)
```

---

## 📋 Arquivos Principais

| Arquivo | O Que É | Localização |
|---------|---------|------------|
| `manifest.webmanifest` | Metadados da app | `public/` |
| `sw.js` | Service Worker | `public/` |
| `icon-192.png` | Logo | `public/icons/` |
| `icon-512.png` | Logo | `public/icons/` |
| `index.html` | Meta tags PWA | Root |
| `main.jsx` | Registrador SW | `src/` |
| `registerServiceWorker.js` | Código registrador | `src/shared/pwa/` |

---

## 🎯 Checklist Rápido

### Pre-Deploy
- [ ] `npm run build` completa sem erros
- [ ] `dist/manifest.webmanifest` existe
- [ ] `dist/sw.js` existe
- [ ] `dist/icons/` tem os ícones
- [ ] `dist/index.html` tem meta tags

### Deploy
- [ ] HTTPS configurado
- [ ] `dist/` copiado para servidor
- [ ] MIME type correto (`.webmanifest`)
- [ ] Server restarted

### Validação
- [ ] `https://manifest-validator.appspot.com/` valida OK
- [ ] DevTools > Application > Manifest carrega
- [ ] Service Workers ativa em DevTools
- [ ] Android Chrome mostra "Instalar app"

---

## 🧪 Testes Rápidos

### DevTools Console
```javascript
// Testar Manifest
fetch('/manifest.webmanifest').then(r => console.log('Manifest:', r.ok))

// Testar Service Worker
navigator.serviceWorker.getRegistrations().then(r => console.log('SW:', r))

// Testar Icons
fetch('/icons/icon-192.png').then(r => console.log('Icon 192:', r.ok))
```

### Android
1. `https://rjroleo.com/test/` em Chrome
2. Aguardar 5 segundos
3. Menu (⋯) → "Instalar app"
4. Instalar

---

## 🔧 Troubleshooting Rápido

| Problema | Solução |
|----------|---------|
| Manifest não carrega | Verificar MIME type no servidor |
| SW não registra | HTTPS obrigatório em produção |
| Instalar não aparece | Verificar se manifest é válido |
| Icons não aparecem | Verificar se `/icons/*` está acessível |
| Offline não funciona | Service Worker precisa estar ativo |

---

## 📚 Documentação

| Arquivo | Para Quem | Duração |
|---------|-----------|---------|
| README_PWA.md | Todos | 5 min |
| CHECKLIST_DEPLOY.md | DevOps | 10 min |
| PWA_TESTE_E_VALIDACAO.md | QA | 8 min |
| Outros | Referência | Conforme necessário |

👉 **Comece com:** `INDICE_DOCUMENTACAO.md`

---

## 🎨 Customizar

### Cores
Edite `public/manifest.webmanifest`:
```json
"theme_color": "#064e3b",
"background_color": "#ffffff"
```

### Icons
Coloque novos PNGs em `public/icons/`

### Nome da App
Edite `public/manifest.webmanifest`:
```json
"name": "Novo Nome",
"short_name": "Novo"
```

---

## 🚨 Importante

- ⚠️ **Ícones:** Atuais são placeholders - substitua com versão real
- ⚠️ **HTTPS:** Obrigatório em produção
- ⚠️ **Cache:** Mude versão em `sw.js` para forçar atualização
- ⚠️ **MIME Type:** Configure `.webmanifest` como `application/manifest+json`

---

## 📊 Status

- ✅ Service Worker: Implementado
- ✅ Manifest: Implementado
- ✅ Icons: Criados (placeholders)
- ✅ Meta tags: Presentes
- ✅ Build: Testado
- ✅ Docs: Completa
- ⏳ Deploy: Próximo passo

---

## 🔄 Versionamento de Cache

Quando atualizar a app:

```javascript
// Em public/sw.js, mude:
const CACHE_NAME = 'rjr-oleo-static-v2'; // v1 → v2

// Build e deploy
npm run build
```

Browser detecta e atualiza automaticamente.

---

## 📞 Dúvidas?

1. Leia [INDICE_DOCUMENTACAO.md](./INDICE_DOCUMENTACAO.md)
2. Consulte [README_PWA.md](./README_PWA.md)
3. Siga [CHECKLIST_DEPLOY.md](./CHECKLIST_DEPLOY.md)

---

**Versão:** 1.0  
**Data:** 09/12/2024  
**Status:** ✅ Pronto para Produção
