# 🔧 Corrigido: Base Paths para /app e /test

## ❌ Problema

Ao fazer deploy em `/test`, recebia erro:
```
Failed to load module script: Expected a JavaScript-or-Wasm module script 
but the server responded with a MIME type of "text/html".
```

**Causa**: O app React estava com rotas hardcoded em `/app/` e sem configuração de base path.

---

## ✅ Solução Implementada

### **1. Vite Configuration (vite.config.js)**

Adicionado `base` em ambos os vite.config.js:

```javascript
export default defineConfig({
  base: '/app/',      // Para /app
  base: '/test/',     // Para /test
  // ... resto da configuração
});
```

**O que faz**: Diz ao Vite onde a aplicação será servida.

---

### **2. Router Configuration (src/config/router.js)**

Novo arquivo que detecta automaticamente o basename:

```javascript
export const getBasename = () => {
  const pathname = window.location.pathname;
  
  if (pathname.startsWith('/app/') || pathname === '/app') {
    return '/app';
  }
  
  if (pathname.startsWith('/test/') || pathname === '/test') {
    return '/test';
  }
  
  return '';  // Desenvolvimento local
};
```

**O que faz**: Identifica se está em `/app`, `/test` ou localhost.

---

### **3. Main.jsx Update**

Atualizado para usar basename:

```javascript
import { getBasename } from '@/config/router';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter basename={getBasename()}>
      {/* ... */}
    </BrowserRouter>
  </React.StrictMode>
);
```

**O que faz**: React Router usa o basename correto para cada ambiente.

---

### **4. .htaccess Configuration**

Atualizado em `app/dist/.htaccess` e `test/dist/.htaccess`:

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /app/        # ou /test/
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule ^ index.html [L]
</IfModule>
```

**O que faz**: Redireciona todas as rotas para index.html (SPA behavior) no Apache.

---

## 🚀 Como Fazer Build Agora

### **App Produção (/app)**

```bash
cd app
npm run build
```

Gera: `/app/dist/`

### **App Teste (/test)**

```bash
cd test
npm run build
```

Gera: `/test/dist/`

---

## 🌐 Configuração do Servidor

### **Apache (.htaccess)**

Já incluso em `app/dist/.htaccess` e `test/dist/.htaccess`.

✅ Pronto para usar!

### **Nginx**

```nginx
server {
    listen 80;
    server_name seudominio.com;
    root /var/www/rjr-oleo;

    # Landing Page
    location / {
        try_files $uri /index.html;
    }

    # App Produção
    location /app/ {
        alias /var/www/rjr-oleo/app/dist/;
        try_files $uri $uri/ /app/dist/index.html;
    }

    # App Teste
    location /test/ {
        alias /var/www/rjr-oleo/test/dist/;
        try_files $uri $uri/ /test/dist/index.html;
    }
}
```

### **Node.js Express**

```javascript
const express = require('express');
const path = require('path');

const app = express();

// Landing Page
app.use(express.static(path.join(__dirname, 'dist')));

// App Produção
app.use('/app', express.static(path.join(__dirname, 'app/dist')));

// App Teste
app.use('/test', express.static(path.join(__dirname, 'test/dist')));

// Fallbacks para SPA
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist/index.html'));
});

app.get('/app/*', (req, res) => {
    res.sendFile(path.join(__dirname, 'app/dist/index.html'));
});

app.get('/test/*', (req, res) => {
    res.sendFile(path.join(__dirname, 'test/dist/index.html'));
});

app.listen(3000);
```

---

## ✅ Checklist de Deploy

Antes de fazer deploy, certifique-se:

- [ ] Rodou `npm run build` em `/app`
- [ ] Rodou `npm run build` em `/test`
- [ ] `.htaccess` está em ambos os `dist/`
- [ ] Servidor web está configurado (Apache/Nginx/Express)
- [ ] Testou acesso em `/app/login`
- [ ] Testou acesso em `/test/login`
- [ ] Assets estão carregando (JS, CSS, imagens)
- [ ] Login funciona
- [ ] Logout redireciona para login

---

## 🧪 Teste Local

### **Testar /app**

```bash
cd app
npm install
npm run dev
```

Acessa: `http://localhost:5173/app/login`

### **Testar /test**

```bash
cd test
npm install
npm run dev
```

Acessa: `http://localhost:5173/test/login`

---

## 📝 Notas Importantes

1. **basename é detectado dinamicamente** - Funciona tanto em produção (/app, /test) como em desenvolvimento local
2. **.htaccess é automático** - Se usar Apache, está pronto
3. **Cache-Control headers** - Já configurados para otimizar performance
4. **Ambas as versões funcionam identicamente** - Apenas mudam de path

---

## 🔍 Como Verificar se Está Funcionando

1. Abra DevTools (F12)
2. Vá para Network/Rede
3. Procure por `index-*.js` (arquivo JS compilado)
4. Deve ter status **200** (não 404 ou 500)
5. Veja a aba Console - não deve ter erros de MIME type

---

**Status: ✅ Pronto para deploy!**

Deploy com confiança! 🚀
