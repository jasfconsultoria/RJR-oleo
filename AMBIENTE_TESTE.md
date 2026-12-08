# 🧪 Ambiente de Teste - RJR Óleo

## 📋 O que é a pasta `/test`?

A pasta `/test` é um **clone completo** da aplicação em `/app`, preparada para testes no servidor sem afetar a produção.

---

## 📂 Estrutura

```
RJR-oleo/
│
├── 📁 app/              ← PRODUÇÃO (versão estável)
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   ├── src/
│   └── ...
│
└── 📁 test/             ← TESTE (cópia idêntica para testes)
    ├── package.json     ← Mesmas dependências
    ├── vite.config.js   ← Mesma configuração
    ├── index.html       ← Mesma estrutura
    ├── src/             ← Mesmo código
    ├── .env.test        ← Configurações de teste
    └── ...
```

---

## 🚀 Como Usar

### **1. Instalar Dependências**

```bash
cd test
npm install
```

### **2. Desenvolvimento Local**

```bash
npm run dev
```

Acessa: `http://localhost:5173/test/login`

> Nota: A porta pode ser diferente dependendo da disponibilidade

### **3. Build para Teste**

```bash
npm run build
```

Gera: `/test/dist/`

---

## 🌐 Acesso em Produção

Supondo que o servidor está em `seudominio.com`:

- **Produção:** `https://seudominio.com/app/`
- **Teste:** `https://seudominio.com/test/`

### **Nginx Example:**

```nginx
# App de Produção
location /app/ {
    alias /var/www/rjr-oleo/app/dist/;
    try_files $uri /app/index.html;
}

# App de Teste
location /test/ {
    alias /var/www/rjr-oleo/test/dist/;
    try_files $uri /test/index.html;
}
```

---

## 📊 Vantagens

✅ **Testar sem afetar produção** - Versão paralela do app
✅ **Mesmo código, ambiente separado** - Fácil sincronizar mudanças
✅ **Build independente** - Pode testar build diferentes
✅ **Fácil manutenção** - Se algo der errado, não afeta `/app`
✅ **Staging environment** - Pode testar antes de deploy

---

## 🔄 Sincronizando Mudanças

Se você fizer mudanças em `/app/src/`, para aplicar também em `/test`:

### **Opção 1: Copiar manualmente**
```bash
# Copiar src/
cp -r app/src/* test/src/

# Copiar package.json se houver mudanças
cp app/package.json test/package.json

# Reinstalar
cd test && npm install
```

### **Opção 2: Usar Git (Recomendado)**
```bash
# No branch de teste
cd test
git add .
git commit -m "sync: sincronizar mudanças de app para test"
git push
```

---

## 🧪 Workflow de Testes

```
1. Fazer mudanças no código (em qualquer lugar)
   ↓
2. Testar em /app/dist (build de teste)
   ↓
3. Se tudo OK, sincronizar para /test
   ↓
4. Testar em /test/dist em um servidor de staging
   ↓
5. Se aprovado, fazer deploy de /app/dist em produção
```

---

## 📝 Notas Importantes

- `/test` é uma cópia do `/app`
- Se precisar de mudanças específicas de teste, pode fazer sem afetar `/app`
- Lembre-se de sincronizar mudanças importantes de volta para `/app`
- Pode ter um arquivo `.env.test` diferente do `/app`
- O `node_modules` não está no git, precisa fazer `npm install` em `/test`

---

## 🔐 Segurança

Se `/test` vai ficar em produção:

1. **Adicione autenticação extra** - Proteja com um `.htaccess` ou middleware
2. **Use variáveis de ambiente diferentes** - `.env.test` pode ter valores diferentes
3. **Restrinja acesso** - Apenas pessoas autorizadas devem acessar
4. **Monitore logs** - Acompanhe o uso de `/test`

### **Exemplo de Proteção com .htaccess:**

```apache
# .htaccess em /test/
<Files *>
    AuthType Basic
    AuthName "Teste - Acesso Restrito"
    AuthUserFile /var/www/.htpasswd
    Require valid-user
</Files>
```

---

**Status: ✅ Pronto para testes!**

Agora você tem um ambiente separado para testar sem afetar a produção! 🧪
