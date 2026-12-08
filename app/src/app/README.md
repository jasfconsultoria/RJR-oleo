# 📱 RJR Óleo - Sistema de Gerenciamento

## Estrutura da Aplicação

A aplicação foi reorganizada para melhor separação entre o **site corporativo** e o **sistema de gerenciamento**.

### Estrutura de Rotas

```
/                           → Landing Page (Site Corporativo)
│
├── /app/                   → Sistema de Gerenciamento (Protegido)
│   ├── /app/login          → Página de Login
│   ├── /app/dashboard      → Dashboard Principal
│   ├── /app/coletas/       → Gerenciamento de Coletas
│   ├── /app/cadastro/      → Cadastros (Clientes, Fornecedores, Contratos)
│   ├── /app/estoque/       → Gerenciamento de Estoque
│   ├── /app/financeiro/    → Movimentações Financeiras
│   ├── /app/relatorios/    → Relatórios do Sistema
│   ├── /app/usuarios/      → Gestão de Usuários (Admin)
│   ├── /app/empresa/       → Configuração da Empresa (Admin)
│   ├── /app/ajuda          → Central de Ajuda
│   ├── /app/faq            → Perguntas Frequentes
│   ├── /app/sobre          → Sobre o Sistema
│   └── /app/versoes        → Histórico de Versões
│
└── /reset-password         → Recuperação de Senha (Pública)
```

### Arquitetura de Pastas

```
src/
├── app/                    → Pasta do Sistema (reservada para expansões futuras)
├── components/             → Componentes reutilizáveis
│   ├── landing/            → Componentes da landing page
│   ├── ui/                 → Componentes UI (Button, Dialog, etc)
│   └── [outros módulos]/   
├── pages/                  → Páginas da aplicação
│   ├── info/               → Páginas de informação (landing, ajuda, etc)
│   ├── auth/               → Páginas de autenticação
│   ├── config/             → Páginas de configuração
│   ├── coletas/            → Páginas de coletas
│   ├── [outros módulos]/
├── contexts/               → Context API (Auth, Profile, etc)
├── lib/                    → Utilitários e clientes (Supabase, etc)
└── ...
```

## Fluxo de Acesso

### 1️⃣ Usuário Não Autenticado
```
localhost:5173/           → Landing Page
      ↓ (clica em "Acessar Sistema")
localhost:5173/app/login  → Login
```

### 2️⃣ Usuário Autenticado
```
localhost:5173/app/login  → Redireciona para Dashboard
localhost:5173/app/dashboard → Dashboard Principal
      ↓ (navega pelo menu)
localhost:5173/app/coletas/  → Sistema Protegido
localhost:5173/app/estoque/
localhost:5173/app/[...]
```

### 3️⃣ Acesso Protegido
- **Rota `/app/*`** → Requer autenticação (ProtectedRoute)
- **Sem sessão** → Redireciona para `/app/login`
- **Sem permissão** → Redireciona para `/app/dashboard`

## Componentes Principais

### Landing Page (`/pages/info/LandingPage.jsx`)
- **Localização:** Raiz da aplicação
- **Sem autenticação necessária**
- Contém botão "Acessar Sistema" que leva a `/app/login`

### AppLayout (`/components/AppLayout.jsx`)
- **Layout protegido** com menu lateral e header
- Usado por todas as páginas dentro de `/app`
- Exibe menu conforme permissões do usuário

### ProtectedRoute
- Verifica autenticação
- Valida permissões dinâmicas (pathKey)
- Redireciona conforme necessário

## Próximas Expansões

- Adicionar testes e2e para fluxo de navegação
- Implementar breadcrumbs em `/app`
- Adicionar analytics de navegação
- Expandir documentação de APIs

---

**Atualizado:** Dezembro/2026  
**Versão:** 1.2.2
