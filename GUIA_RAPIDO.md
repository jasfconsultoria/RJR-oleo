# 🚀 Guia Rápido - RJR Óleo com Reorganização de Rotas

## 📍 Novo Mapa de Rotas

### Landing Page (Raiz)
```
localhost:5173/
├─ Página de boas-vindas
├─ Logo da empresa
├─ Descrição do negócio
└─ Botão "Acessar Sistema" → /app/login
```

### Sistema (Protegido - Requer Login)
```
localhost:5173/app/
├─ login          → Autenticação
├─ dashboard      → Dashboard principal
├─ coletas/*      → Gerenciamento de coletas
├─ estoque/*      → Gerenciamento de estoque
├─ financeiro/*   → Movimentações financeiras
├─ relatorios/*   → Relatórios do sistema
├─ cadastro/*     → Cadastros (clientes, fornecedores)
├─ certificados*  → Certificados
├─ usuarios/*     → Gestão de usuários (Admin)
├─ empresa        → Config da empresa (Admin)
├─ config/*       → Configurações (Admin)
├─ ajuda          → Central de ajuda ⭐ (antes /ajuda)
├─ faq            → Perguntas frequentes ⭐ (antes /faq)
├─ sobre          → Sobre o sistema ⭐ (antes /sobre)
└─ versoes        → Histórico de versões ⭐ (antes /versoes)
```

**⭐ = Mudança de Localização**

---

## ⚡ Início Rápido

### 1️⃣ Instalar Dependências
```bash
cd C:\RJR-oleo
npm install
# ou
pnpm install
```

### 2️⃣ Iniciar Servidor de Desenvolvimento
```bash
npm run dev
# ou
npm start
```

Aguarde:
```
  ➜  Local:   http://localhost:5173/
```

### 3️⃣ Acessar a Aplicação
```
http://localhost:5173/
   ↓ Clique em "Acessar Sistema"
http://localhost:5173/app/login
   ↓ Faça login
http://localhost:5173/app/dashboard
```

---

## 📊 Comparação Antes e Depois

| Funcionalidade | Antes | Depois | Mudou? |
|----------------|-------|--------|--------|
| Landing Page | `/` | `/` | ❌ Não |
| Login | `/app/login` | `/app/login` | ❌ Não |
| Dashboard | `/app/dashboard` | `/app/dashboard` | ❌ Não |
| Ajuda | `/ajuda` | `/app/ajuda` | ✅ Sim |
| FAQ | `/faq` | `/app/faq` | ✅ Sim |
| Sobre | `/sobre` | `/app/sobre` | ✅ Sim |
| Versões | `/versoes` | `/app/versoes` | ✅ Sim |
| Coletas | `/app/coletas/*` | `/app/coletas/*` | ❌ Não |
| Estoque | `/app/estoque/*` | `/app/estoque/*` | ❌ Não |
| Financeiro | `/app/financeiro/*` | `/app/financeiro/*` | ❌ Não |
| Proteção | Sim | Sim | ❌ Não |
| Autenticação | Sim | Sim | ❌ Não |

---

## 🔄 Redirecionamentos Recomendados (Servidor)

Se você tinha links antigos para `/ajuda`, `/faq`, etc., configure redirecionamentos:

**Em um servidor Nginx:**
```nginx
location = /ajuda {
    return 301 /app/ajuda;
}
location = /faq {
    return 301 /app/faq;
}
location = /sobre {
    return 301 /app/sobre;
}
location = /versoes {
    return 301 /app/versoes;
}
```

**Em um servidor Apache:**
```apache
Redirect 301 /ajuda /app/ajuda
Redirect 301 /faq /app/faq
Redirect 301 /sobre /app/sobre
Redirect 301 /versoes /app/versoes
```

**Em um servidor Node.js Express:**
```javascript
app.get('/ajuda', (req, res) => res.redirect(301, '/app/ajuda'));
app.get('/faq', (req, res) => res.redirect(301, '/app/faq'));
app.get('/sobre', (req, res) => res.redirect(301, '/app/sobre'));
app.get('/versoes', (req, res) => res.redirect(301, '/app/versoes'));
```

---

## 🔙 Rollback (Se Necessário)

### Via Git (Recomendado)

Desfazer último commit:
```bash
cd C:\RJR-oleo
git revert HEAD
# ou para apenas resetar (cuidado)
git reset --hard HEAD~1
```

Listar commits recentes:
```bash
git log --oneline -10
```

Voltar para um commit específico:
```bash
git checkout [commit-hash]
```

---

## 🧪 Testes Essenciais

### Teste 1: Landing Page
```bash
# Esperado: Página com logo, descrição e botão
curl -s http://localhost:5173/ | grep -i "acessar"
```

### Teste 2: Redirecionamento de Login
```bash
# Esperado: Formulário de login
curl -s http://localhost:5173/app/login | grep -i "email"
```

### Teste 3: Proteção de Rota
```bash
# Sem autenticação, deve redirecionar
curl -sL -o /dev/null -w "%{url_effective}" http://localhost:5173/app/dashboard
```

### Teste 4: Acesso a Ajuda (Protegida)
```bash
# Esperado: Acesso apenas se autenticado
curl -s http://localhost:5173/app/ajuda
```

---

## 📋 Troubleshooting

### ❌ Problema: "Cannot GET /"
**Solução:**
```bash
# Certifique-se de que está no diretório correto
cd C:\RJR-oleo

# Limpe o cache
rm -rf node_modules dist
npm install

# Reinicie o servidor
npm run dev
```

### ❌ Problema: Rota /ajuda retorna 404
**Esperado:** Deve redirecionar para `/app/ajuda` (após login)

**Verificação:**
- [ ] Você está logado?
- [ ] A URL está correta?
- [ ] Não há cache do navegador?

**Solução:**
```bash
# Limpe o cache do navegador (Ctrl+Shift+Delete)
# Ou acesse em modo incógnito
```

### ❌ Problema: Componentes não carregam em /app
**Solução:**
```bash
# Verifique se há erros no console
# Abra DevTools (F12) > Console

# Verifique se todas as dependências estão instaladas
npm install

# Reconstrua o projeto
npm run build
```

### ❌ Problema: Autenticação não funciona
**Solução:**
1. Verifique credenciais do Supabase em `.env`
2. Verifique conexão com o banco de dados
3. Veja os logs: `npm run dev` (você verá erros de conexão)

---

## 🎓 Estrutura de Arquivos-Chave

```
C:\RJR-oleo\
├── src/
│   ├── App.jsx              ← ARQUIVO PRINCIPAL COM TODAS AS ROTAS
│   ├── pages/
│   │   ├── info/            ← Landing, Ajuda, FAQ (antes em raiz)
│   │   │   └── LandingPage.jsx
│   │   ├── auth/
│   │   │   └── LoginScreen.jsx
│   │   └── [outras páginas]
│   ├── components/
│   │   ├── landing/         ← Componentes da Landing Page
│   │   │   └── LandingHeader.jsx (com botão "Acessar Sistema")
│   │   └── AppLayout.jsx    ← Layout protegido do sistema
│   └── contexts/
│       └── SupabaseAuthContext.jsx (autenticação)
│
├── REORGANIZACAO_APP.md     ← Resumo das mudanças
├── ARQUITETURA_VISUAL.md    ← Diagramas e fluxos
├── CHECKLIST_VERIFICACAO.md ← Lista de verificações
├── GUIA_RAPIDO.md           ← Este arquivo
└── package.json
```

---

## 📚 Documentação Adicional

| Documento | Descrição |
|-----------|-----------|
| `REORGANIZACAO_APP.md` | Resumo completo das mudanças realizadas |
| `ARQUITETURA_VISUAL.md` | Diagramas ASCII, fluxos e estrutura |
| `CHECKLIST_VERIFICACAO.md` | Testes e verificações pós-implementação |
| `src/app/README.md` | Documentação interna do sistema |
| `GUIA_RAPIDO.md` | Este guia (instruções rápidas) |

---

## 🎯 Checklist de Deploy

Antes de fazer deploy em produção:

- [ ] Testar landing page em desktop
- [ ] Testar landing page em mobile
- [ ] Testar login e redirecionamento
- [ ] Testar acesso às rotas `/app/ajuda`, `/app/faq`, etc
- [ ] Testar logout e volta ao login
- [ ] Testar permissões e roles
- [ ] Verificar console (F12) sem erros
- [ ] Verificar performance (Lighthouse)
- [ ] Testar em diferentes navegadores
- [ ] Revisar URLs antigas em emails/docs
- [ ] Configurar redirecionamentos 301 se necessário
- [ ] Atualizar documentação externa

---

## 💡 Dicas Úteis

### Modo Desenvolvimento
```bash
# Terminal 1: Servidor
npm run dev

# Terminal 2: Consultas/Scripts
node test_routes.js
```

### Modo Produção
```bash
# Build
npm run build

# Preview (testar build local)
npm run preview
```

### Limpeza de Cache
```bash
# Limpar node_modules e reinstalar
rm -rf node_modules package-lock.json
npm install

# Limpar dist
rm -rf dist
npm run build
```

---

## 📞 Suporte

Se encontrar problemas:

1. **Verifique a seção Troubleshooting** acima
2. **Consulte os documentos:**
   - `REORGANIZACAO_APP.md`
   - `ARQUITETURA_VISUAL.md`
   - `CHECKLIST_VERIFICACAO.md`
3. **Faça um rollback** se necessário:
   ```bash
   git revert HEAD
   ```
4. **Abra uma issue** no repositório com:
   - Versão do Node.js (`node --version`)
   - Descrição do problema
   - Erros do console (F12)

---

## ✅ Conclusão

A reorganização foi concluída com sucesso! 🎉

**Resumo:**
- ✅ Landing page na raiz (`/`)
- ✅ Sistema protegido em (`/app/*`)
- ✅ Ajuda, FAQ, Sobre e Versões agora em `/app`
- ✅ Todas as rotas funcionando
- ✅ Proteção mantida
- ✅ Build sem erros

**Próximo passo:** Execute `npm run dev` e acesse `http://localhost:5173/`

---

**Data:** Dezembro/2026  
**Versão:** 1.2.2  
**Status:** ✅ Pronto para Uso
