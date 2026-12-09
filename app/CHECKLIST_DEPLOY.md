# 🚀 CHECKLIST DE DEPLOY - PWA RJR Óleo /test

## ✅ Pré-Deploy Checklist

Antes de fazer deploy em produção, verifique todos os itens:

### 1. Arquivos PWA Criados
- [x] `/test/public/manifest.webmanifest` - 815 bytes ✅
- [x] `/test/public/sw.js` - 2.180 KB ✅
- [x] `/test/public/icons/icon-192.png` - 68 bytes ✅
- [x] `/test/public/icons/icon-512.png` - 68 bytes ✅

### 2. Configuração HTML
- [x] `/test/index.html` tem meta tags PWA ✅
- [x] Manifest link presente ✅
- [x] Meta tags mobile ✅

### 3. Código-Fonte
- [x] `/test/src/main.jsx` importa registerServiceWorker ✅
- [x] `/test/src/shared/pwa/registerServiceWorker.js` existe ✅

### 4. Build
- [x] `npm run build` completa sem erros ✅
- [x] `/test/dist/manifest.webmanifest` presente ✅
- [x] `/test/dist/sw.js` presente ✅
- [x] `/test/dist/icons/icon-192.png` presente ✅
- [x] `/test/dist/icons/icon-512.png` presente ✅

### 5. Validação
- [ ] Validar manifest em https://manifest-validator.appspot.com/
- [ ] Testar localmente em http://localhost:5174/test/
- [ ] Verificar DevTools > Application > Manifest (no dev)
- [ ] Verificar DevTools > Service Workers

---

## 📋 Passo a Passo para Deploy

### Passo 1: Preparação Local
```bash
cd C:\RJR-oleo\test

# Limpar build anterior
rm -r dist

# Build novo
npm run build

# Resultado esperado:
# ✓ 3916 modules transformed
# ✓ dist/ criado com todos os arquivos
```

### Passo 2: Validar Arquivos
```bash
# Verificar arquivos PWA em dist/
dir dist/manifest.webmanifest
dir dist/sw.js
dir dist/icons/icon-192.png
dir dist/icons/icon-512.png
```

### Passo 3: Deploy para Servidor
```bash
# 1. Compactar dist/
tar czf rjr-oleo-test.tar.gz dist/

# 2. Upload via FTP/SCP/deploy script:
#    - Enviar dist/* para /var/www/rjroleo.com/test/
#    - OU /home/app/public_html/test/

# 3. Verificar permissões:
#    chmod 755 dist/
#    chmod 644 dist/*
```

### Passo 4: Verificar em Produção
```bash
# 1. Acessar site
https://rjroleo.com/test/

# 2. Abrir DevTools (F12)
# 3. Application → Manifest
# 4. Deve carregar sem erros

# 5. Service Workers
# 6. Deve mostrar "activated and running"

# 7. Console
# 8. Sem erros críticos
```

### Passo 5: Testar Instalação Android
1. Abra em Android Chrome: `https://rjroleo.com/test/`
2. Aguarde ~5 segundos
3. Deverá aparecer opção "Instalar app" ou "Adicionar à tela inicial"
4. Clique em instalar
5. App aparecerá na tela inicial

---

## 🔒 Configuração do Servidor

### Nginx (.conf)
```nginx
server {
    listen 443 ssl http2;
    server_name rjroleo.com;
    
    # HTTPS com certificado válido
    ssl_certificate /etc/letsencrypt/live/rjroleo.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/rjroleo.com/privkey.pem;
    
    # Tipos MIME corretos (IMPORTANTE!)
    types {
        application/manifest+json webmanifest;
    }
    
    location /test/ {
        root /var/www/rjroleo.com;
        index index.html;
        
        # Servir manifest.webmanifest
        location = /test/manifest.webmanifest {
            add_header Content-Type application/manifest+json;
            expires 1h;
        }
        
        # Servir sw.js com cache baixo
        location = /test/sw.js {
            add_header Cache-Control "public, max-age=0, must-revalidate";
        }
        
        # Fallback para SPA
        try_files $uri $uri/ /test/index.html;
    }
}
```

### Apache (.htaccess)
```apache
<IfModule mod_mime.c>
    AddType application/manifest+json webmanifest
</IfModule>

<FilesMatch "\.webmanifest$">
    Header set Content-Type "application/manifest+json"
    Header set Cache-Control "public, max-age=3600"
</FilesMatch>

<FilesMatch "^sw\.js$">
    Header set Cache-Control "public, max-age=0, must-revalidate"
</FilesMatch>

# Fallback para SPA
<IfModule mod_rewrite.c>
    RewriteEngine On
    RewriteBase /test/
    RewriteCond %{REQUEST_FILENAME} !-f
    RewriteCond %{REQUEST_FILENAME} !-d
    RewriteRule ^(.*)$ index.html [QSA,L]
</IfModule>
```

---

## 🧪 Testes Pós-Deploy

### Teste 1: Validação de Arquivos
```bash
curl -I https://rjroleo.com/test/manifest.webmanifest
# Esperado: 200 OK, Content-Type: application/manifest+json

curl -I https://rjroleo.com/test/sw.js
# Esperado: 200 OK

curl -I https://rjroleo.com/test/icons/icon-192.png
# Esperado: 200 OK
```

### Teste 2: DevTools Local
1. Chrome F12 → Application
2. Manifest: ✅ Sem erros
3. Service Workers: ✅ Registrado e ativo
4. Cache Storage: ✅ "rjr-oleo-static-v1"

### Teste 3: Android Chrome
1. Abrir https://rjroleo.com/test/
2. Aguardar 5-10 segundos
3. Menu (⋯) → "Instalar app" aparece ✅
4. Clicar em instalar
5. App aparece na tela inicial ✅

### Teste 4: Funcionalidade Offline
1. Com app instalada, desativar internet
2. Abrir app
3. Deve mostrar conteúdo em cache
4. Algumas funcionalidades devem funcionar

---

## ⚠️ Troubleshooting Pós-Deploy

### Problema: Manifest não carrega
```bash
# Verificar MIME type
curl -I https://rjroleo.com/test/manifest.webmanifest

# Se não for application/manifest+json:
# 1. Adicionar tipo MIME no servidor
# 2. Reiniciar servidor web
# 3. Testar novamente
```

### Problema: SW não registra
```bash
# Verificar no console:
# 1. F12 → Console
# 2. Verificar se há erros de rede
# 3. Verificar se SW.js está sendo servido (200 OK)
# 4. Testar: fetch('/sw.js')
```

### Problema: Instalar não aparece
```bash
# DevTools > Application > Manifest
# Verificar campos obrigatórios:
# - name ✅
# - short_name ✅
# - start_url ✅
# - display: "standalone" ✅
# - icons[] com tamanhos ✅
# - theme_color ✅
```

### Problema: Icons não aparecem
```bash
# 1. Verificar se icons existem:
curl -I https://rjroleo.com/test/icons/icon-192.png
curl -I https://rjroleo.com/test/icons/icon-512.png

# 2. Substituir icons placeholders
# 3. Rebuild: npm run build
# 4. Redeploy dist/
```

---

## 📊 Performance & Monitoramento

### Monitorar Cache
```javascript
// Console do navegador
await caches.keys().then(k => console.log('Caches:', k))
await caches.open('rjr-oleo-static-v1')
    .then(c => c.keys())
    .then(k => console.log('Items:', k.map(r => r.url)))
```

### Monitorar Service Worker
```javascript
navigator.serviceWorker.getRegistrations()
    .then(r => console.log('SW:', r))

// Ver detalhes
navigator.serviceWorker.controller?.controller?.scriptURL
```

### Logs do Servidor
```bash
# Verificar acesso a manifest/sw.js
tail -f /var/log/nginx/access.log | grep manifest
tail -f /var/log/nginx/access.log | grep sw.js

# Verificar erros
tail -f /var/log/nginx/error.log
```

---

## ✅ Pós-Deploy Checklist

Após fazer deploy, verificar:

- [ ] Site carrega normalmente
- [ ] DevTools mostra manifest correto
- [ ] Service Worker ativo
- [ ] Sem erros de rede (404, 503, etc)
- [ ] Android Chrome mostra "Instalar app"
- [ ] App instala e funciona
- [ ] Funciona offline
- [ ] Icons aparecem corretamente
- [ ] Cache aumenta de tamanho
- [ ] Sem erros no console

---

## 🎯 Próximas Etapas Pós-Deploy

1. **Monitorar Usuários**
   - Quantos instalaram
   - Taxa de sucesso
   - Bugs/problemas

2. **Otimizar**
   - Reduzir tamanho do bundle
   - Melhorar cache strategy
   - Adicionar loading states

3. **Melhorar**
   - Substituir icons placeholders
   - Adicionar dark mode
   - Web push notifications

---

## 📞 Contato & Suporte

Se encontrar problemas:
1. Verificar logs do servidor
2. Validar manifest online
3. Testar em diferentes navegadores
4. Verificar HTTPS/certificado

---

**Status:** ✅ Pronto para Deploy  
**Data:** 09/12/2024  
**Versão:** 1.0
