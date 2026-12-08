# 🏗️ Arquitetura Visual - RJR Óleo

## Mapa de Navegação

```
┌─────────────────────────────────────────────────────────────────┐
│                    NAVEGAÇÃO GERAL DO SISTEMA                   │
└─────────────────────────────────────────────────────────────────┘

                    localhost:5173/
                           │
                           ▼
                  ╔════════════════╗
                  │  LANDING PAGE  │
                  │   (Site Info)  │
                  ╚════════════════╝
                      │
                      │ Clica "Acessar Sistema"
                      ▼
                  localhost:5173/app/login
                      │
                      ├─────────────────────────────┐
                      │                             │
              Sem autenticação           Com autenticação
                      │                             │
                      ▼                             ▼
            🔄 Volta ao Login          ╔══════════════════════╗
                                       │  SISTEMA PROTEGIDO   │
                                       │  (AppLayout)         │
                                       ╚══════════════════════╝
                                            │
                              ┌─────────────┼─────────────┐
                              │             │             │
                              ▼             ▼             ▼
                        ┌──────────┐  ┌──────────┐  ┌──────────┐
                        │ Coletas  │  │ Estoque  │  │Financeiro│
                        └──────────┘  └──────────┘  └──────────┘
                              │             │             │
                              ▼             ▼             ▼
                    /app/coletas/*  /app/estoque/*  /app/financeiro/*
```

## Estrutura de Pastas

```
C:\RJR-oleo\
│
├── src/
│   │
│   ├── app/                          ← NOVA PASTA
│   │   └── README.md                 (Documentação do sistema)
│   │
│   ├── pages/                        ← Páginas da aplicação
│   │   ├── info/                     (Landing, Ajuda, FAQ)
│   │   │   ├── LandingPage.jsx       ← /
│   │   │   ├── AjudaPage.jsx         ← /app/ajuda
│   │   │   ├── FaqPage.jsx           ← /app/faq
│   │   │   ├── SobreSistemaPage.jsx  ← /app/sobre
│   │   │   └── VersoesPage.jsx       ← /app/versoes
│   │   │
│   │   ├── auth/                     (Autenticação)
│   │   │   ├── LoginScreen.jsx       ← /app/login
│   │   │   └── ResetPasswordScreen.jsx
│   │   │
│   │   ├── coletas/                  (Coletas)
│   │   │   ├── ListaColetas.jsx      ← /app/coletas
│   │   │   ├── ColetaForm.jsx
│   │   │   ├── AgendaColetasPage.jsx ← /app/agenda
│   │   │   └── RoteiroOperacionalPage.jsx
│   │   │
│   │   ├── estoque/                  (Estoque)
│   │   │   ├── ListaProdutosPage.jsx ← /app/estoque/produtos
│   │   │   ├── EntradaFormPage.jsx   ← /app/estoque/entradas
│   │   │   ├── SaidaFormPage.jsx     ← /app/estoque/saidas
│   │   │   └── SaldoEstoquePage.jsx  ← /app/estoque/saldo
│   │   │
│   │   ├── financeiro/               (Financeiro)
│   │   │   ├── ListaFinanceiro.jsx   ← /app/financeiro/credito
│   │   │   ├── FinanceiroForm.jsx
│   │   │   └── ListaMovimentacoesFinanceiroPage.jsx
│   │   │
│   │   ├── relatorios/               (Relatórios)
│   │   ├── usuarios/                 (Gestão de Usuários)
│   │   ├── config/                   (Configurações)
│   │   ├── certificados/
│   │   ├── contratos/
│   │   ├── clientes/
│   │   └── [outros]/
│   │
│   ├── components/                   ← Componentes reutilizáveis
│   │   ├── landing/                  (Componentes da Landing)
│   │   │   ├── LandingHeader.jsx     (Contém botão "Acessar")
│   │   │   ├── LandingHero.jsx
│   │   │   └── LandingFooter.jsx
│   │   │
│   │   ├── AppLayout.jsx             (Layout protegido do sistema)
│   │   ├── ProtectedRoute.jsx        (Componente de proteção)
│   │   │
│   │   ├── ui/                       (Componentes UI)
│   │   │   ├── button.jsx
│   │   │   ├── dialog.jsx
│   │   │   └── [outros]/
│   │   │
│   │   ├── coletas/                  (Componentes de coletas)
│   │   ├── estoque/                  (Componentes de estoque)
│   │   └── [outros]/
│   │
│   ├── contexts/                     ← Context API
│   │   ├── SupabaseAuthContext.jsx
│   │   ├── ProfileContext.jsx
│   │   ├── MenuPermissionsContext.jsx
│   │   └── [outros]/
│   │
│   ├── lib/                          ← Utilitários
│   │   ├── customSupabaseClient.js
│   │   └── [outros]/
│   │
│   ├── App.jsx                       ← COMPONENTE PRINCIPAL
│   │   └── Define TODAS as rotas
│   │
│   ├── main.jsx                      ← Entry point
│   └── index.css
│
├── App.jsx
├── package.json
├── vite.config.js
└── [outros arquivos]
```

## Fluxo de Rotas

```
┌─────────────────────────────────────────────────────────────────┐
│                      FLUXO DE ROTAS                              │
└─────────────────────────────────────────────────────────────────┘

ROTAS PÚBLICAS (Sem autenticação):
├── /                            → LandingPage
├── /reset-password              → ResetPasswordScreen
├── /certificado-view            → CertificadoViewPage
├── /certificado/publico/:id     → CertificadoPublicoPage
├── /assinatura/recibo/:id       → AssinaturaReciboPage
├── /recibo/publico/:id          → ReciboPublicoPage
├── /assinatura/recibo-avulso/:id
├── /recibo-avulso/publico/:id
├── /assinatura/:id              → AssinaturaPage
└── /contrato-assinado/:id       → ContratoAssinadoPage

ROTA DE LOGIN:
└── /app/login                   → LoginScreen

ROTAS PROTEGIDAS (Requer autenticação):
└── /app/*                       → <MenuPermissionsProvider>
                                    <ProtectedRoute>
                                      <AppLayout>
                                        {children}

    ├── dashboard                → DashboardPage
    │
    ├── ajuda                    → AjudaPage
    ├── faq                      → FaqPage
    ├── sobre                    → SobreSistemaPage
    ├── versoes                  → VersoesPage
    │
    ├── coletas/                 → Rotas de coletas
    │   ├── (index)              → ListaColetas
    │   ├── nova
    │   ├── editar/:id
    │   ├── rotas
    │   └── mapa
    │
    ├── estoque/                 → Rotas de estoque
    │   ├── produtos/*
    │   ├── entradas/*
    │   ├── saidas/*
    │   ├── movimentacoes
    │   └── saldo
    │
    ├── financeiro/              → Rotas financeiras
    │   ├── credito/*
    │   ├── debito/*
    │   ├── recibos/*
    │   └── movimentacoes
    │
    ├── relatorios/              → Relatórios
    │   ├── coletas
    │   ├── financeiro
    │   ├── estoque
    │   ├── auditoria
    │   ├── recipientes
    │   └── contratos
    │
    ├── cadastro/                → Cadastros
    │   ├── clientes/*
    │   ├── fornecedores/*
    │   └── contratos/*
    │
    ├── usuarios/*               → Gestão de usuários (Admin)
    ├── empresa                  → Config empresa (Admin)
    ├── logs                     → Logs (Admin)
    ├── config/                  → Configurações
    │   ├── ambientes
    │   ├── notificacoes
    │   └── permissoes
    │
    └── ...
```

## Componentes-Chave

```
┌──────────────────────────────────────────────────────────┐
│                   COMPONENTE: App.jsx                     │
│  (Define TODAS as rotas e lógica de redirecionamento)    │
└──────────────────────────────────────────────────────────┘
  │
  ├─► <Routes>
  │   ├─► Rotas Públicas (/)
  │   │   └─► <LandingPage />
  │   │
  │   ├─► Rotas Públicas (assinaturas, recibos)
  │   │
  │   └─► Rota /app/*
  │       └─► <MenuPermissionsProvider>
  │           └─► <ProtectedRoute>
  │               └─► <AppLayout>
  │                   └─► <Routes>
  │                       ├─► dashboard
  │                       ├─► coletas/*
  │                       ├─► estoque/*
  │                       ├─► financeiro/*
  │                       └─► ... (todas as rotas de sistema)
  │
  └─► <Toaster /> (Toast notifications)
```

## Fluxo de Autenticação

```
              ┌─────────────────────────┐
              │  Usuário não logado     │
              └────────────┬────────────┘
                           │
                           ▼
            ┌──────────────────────────┐
            │  /app/login              │
            │  (LoginScreen)           │
            └────────────┬─────────────┘
                         │
        ┌────────────────┴────────────────┐
        │                                 │
        ▼ (Login sucesso)                 ▼ (Login falha)
   ┌──────────────┐              ┌───────────────────┐
   │ Autentica    │              │ Exibe erro        │
   │ com Supabase │              │ Tenta novamente   │
   └──────┬───────┘              └───────────────────┘
          │
          ▼
   ┌──────────────────────────┐
   │ Redireciona para         │
   │ /app/dashboard           │
   └──────┬───────────────────┘
          │
          ▼
   ┌──────────────────────────┐
   │ <ProtectedRoute>         │
   │ Valida session           │
   │ Verifica permissões      │
   │ ✓ Acesso concedido       │
   └──────┬───────────────────┘
          │
          ▼
   ┌──────────────────────────┐
   │ <AppLayout>              │
   │ Menu, Header, Footer     │
   │ Renderiza página         │
   └──────────────────────────┘
```

## Verificação de Permissões

```
                 ┌─────────────────┐
                 │  ProtectedRoute │
                 └────────┬────────┘
                          │
        ┌─────────────────┼─────────────────┐
        │                 │                 │
        ▼                 ▼                 ▼
   Autenticado?    Tem Role?         Tem Permissão?
        │                 │                 │
   SIM: ✓            SIM: ✓             SIM: ✓
        │                 │                 │
        └─────────────────┼─────────────────┘
                          │
                          ▼
              ┌────────────────────────┐
              │  Renderiza Página      │
              │  (Acesso Concedido)    │
              └────────────────────────┘

   NÃO: ✗                NÃO: ✗             NÃO: ✗
      │                    │                 │
      └────────┬───────────┴────────┬────────┘
               │                    │
               ▼                    ▼
      Redireciona para   Redireciona para
      /app/login         /app/dashboard
```

---

**Versão:** 1.0  
**Atualizado:** Dezembro/2026  
**Sistema:** RJR Óleo v1.2.2
