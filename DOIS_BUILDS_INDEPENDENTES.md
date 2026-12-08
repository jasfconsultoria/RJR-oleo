# 🏗️ Dois Builds Independentes - RJR Óleo

## 📋 Estrutura

```
RJR-oleo/
│
├── 📄 package.json               ← Dependências da Landing Page
├── 📄 vite.config.js             ← Config de build da Landing
├── 📄 index.html                 ← Landing Page (HTML puro)
├── 📄 .gitignore
├── 📁 dist/                      ← Output do build da landing
│
└── 📁 app/
    ├── 📄 package.json           ← Dependências da App React
    ├── 📄 vite.config.js         ← Config de build da App
    ├── 📄 index.html             ← HTML da App React
    ├── 📁 src/                   ← Código-fonte React
    ├── 📁 public/                ← Assets públicos
    ├── 📁 dist/                  ← Output do build da app
    └── 📁 node_modules/
```

---

## 🚀 Como Usar

### **1. Instalar Dependências**

#### Landing Page (Raiz):
```bash
cd /path/to/RJR-oleo
npm install
```

#### App React:
```bash
cd /path/to/RJR-oleo/app
npm install
```

---

### **2. Desenvolvimento Local**

#### Landing Page (Porta 5174):
```bash
# Na raiz
npm run dev
```
Acessa: `http://localhost:5174`

#### App React (Porta 5173):
```bash
# Em app/
npm run dev
```
Acessa: `http://localhost:5173/app/login`

---

### **3. Build para Produção**

#### Landing Page:
```bash
# Na raiz
npm run build
```
Gera: `/dist/index.html` e assets

#### App React:
```bash
# Em app/
npm run build
```
Gera: `/app/dist/` com tudo compilado

---

## 📦 Deploy em Produção

### **Opção 1: Nginx**

```nginx
server {
    listen 80;
    server_name seudominio.com;
    root /var/www/rjr-oleo;

    # Landing Page (raiz)
    location / {
        try_files $uri /index.html;
    }

    # App React
    location /app/ {
        alias /var/www/rjr-oleo/app/dist/;
        try_files $uri /app/index.html;
    }
}
```

### **Opção 2: Node.js com Express**

```javascript
const express = require('express');
const path = require('path');

const app = express();

// Landing Page
app.use(express.static(path.join(__dirname, 'dist')));

// App React
app.use('/app', express.static(path.join(__dirname, 'app/dist')));

// Fallbacks
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist/index.html'));
});

app.get('/app/*', (req, res) => {
    res.sendFile(path.join(__dirname, 'app/dist/index.html'));
});

app.listen(3000, () => console.log('Servidor rodando!'));
```

### **Opção 3: Docker**

```dockerfile
# Build stage - Landing Page
FROM node:18 as landing-build
WORKDIR /app/landing
COPY package.json vite.config.js index.html ./
COPY public ./public
RUN npm install && npm run build

# Build stage - App React
FROM node:18 as app-build
WORKDIR /app
COPY app/package.json app/vite.config.js ./
COPY app/src ./src
COPY app/public ./public
RUN npm install && npm run build

# Production stage
FROM nginx:alpine
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=landing-build /app/landing/dist /usr/share/nginx/html
COPY --from=app-build /app/dist /usr/share/nginx/html/app
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

---

## 🔄 Fluxo de Acesso

### **Usuário acessa o site:**

```
1. Visita: https://seudominio.com
   ↓
2. Vê a Landing Page (servida de /dist/index.html)
   ↓
3. Clica "Acessar Sistema"
   ↓
4. Vai para: /app/ (que redireciona para /app/login)
   ↓
5. Vê a tela de login do app React (servida de /app/dist/)
   ↓
6. Faz login e acessa o app normalmente
   ↓
7. Clica "Sair"
   ↓
8. Volta para /app/login
```

---

## 🏗️ Build Independentes

### **Landing Page**
- **Entrada:** `index.html` (na raiz)
- **Dependências:** Apenas Vite (mínimo)
- **Output:** `/dist/`
- **Tamanho:** Muito pequeno (HTML + CSS puro)

### **App React**
- **Entrada:** `app/index.html`
- **Dependências:** React, React Router, Supabase, etc.
- **Output:** `/app/dist/`
- **Tamanho:** Maior (app completa compilada)

---

## ✅ Vantagens dessa Estrutura

✓ **Builds independentes** - Mudar landing page não recompila app
✓ **Separação clara** - Fácil manutenção
✓ **Deploy flexível** - Pode fazer cache da landing, app com versionamento
✓ **Performance** - Landing page é bem leve
✓ **Escalabilidade** - Pode separar em dois servidores se necessário

---

## 📝 Notas Importantes

- **Landing page** usa HTML estático puro (sem React)
- **App** continua sendo React com todas as funcionalidades
- Ambos usam **Vite** para build rápido
- As rotas não se chocam: `/` para landing, `/app/*` para app

---

**Status: ✅ Pronto para usar**

Ambos os builds podem ser feitos de forma independente e simultânea!
