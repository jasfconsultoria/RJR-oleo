# Relatorio de comparacao - Producao x Desenvolvimento

**Data da verificacao:** 08/12/2026  
**Ambiente de producao:** https://rjroleo.com/app  
**Ambiente de desenvolvimento:** https://rjroleo.com/test  
**Usuario utilizado:** jasfconsultoria@gmail.com

## Resumo executivo

Foram comparadas as implementacoes existentes nas pastas `app/src` e `test/src`.

- **50 arquivos com diferencas**
- **364 linhas adicionadas**
- **230 linhas removidas**
- Os principais ajustes reais sao filtros responsivos, ajustes de rotas e melhorias no Relatorio de Contratos.
- A maior parte das diferencas restantes e tecnica: trocar links e redirecionamentos de `/app/...` para `/test/...`, isolando os dois ambientes.
- Nao foram encontradas alteracoes locais pendentes no repositorio Git.

## Evidencias visuais

### Dashboard

| Producao | Desenvolvimento |
|---|---|
| ![Dashboard producao](01-dashboard-producao.png) | ![Dashboard desenvolvimento](01-dashboard-desenvolvimento.png) |

**Descricao da alteracao:** No usuario testado, as telas de Dashboard estao visualmente equivalentes. Os dois ambientes exibem os mesmos indicadores, graficos e dados. Observacao: a API apresentou respostas 401 em algumas requisicoes, mas o layout autenticado foi carregado nos dois ambientes.

### Lista de Coletas

| Producao | Desenvolvimento |
|---|---|
| ![Coletas producao](02-coletas-producao.png) | ![Coletas desenvolvimento](02-coletas-desenvolvimento.png) |

**Descricao da alteracao:** No usuario testado, a lista, os filtros compactos e os totais exibem o mesmo conteudo. O desenvolvimento corrige os links internos para `/test/coletas/nova` e para as demais rotas de coletas.

### Relatorio de Contratos

| Producao | Desenvolvimento |
|---|---|
| ![Relatorio contratos producao](04-relatorio-contratos-producao.png) | ![Relatorio contratos desenvolvimento](04-relatorio-contratos-desenvolvimento.png) |

**Descricao da alteracao:** A estrutura do relatorio e os indicadores sao equivalentes. O desenvolvimento usa controles de filtro mais atuais e apresenta:
- Estado como filtro multipla escolha, com quantidade de itens.
- Municipio com label de municipios resolvidos.
- Botoes de exportacao ativos quando existem dados.
- Mesmos totais: 404 contratos, 248 vigentes, 106 vencidos e 57 aguardando assinatura.

## Principais alteracoes por area

### Rotas e navegacao

Os ambientes foram separados, substituindo links e redirecionamentos internos:

- `/app/*` na producao.
- `/test/*` no ambiente de desenvolvimento.

Arquivos relacionados:

- `app/src/App.jsx`
- `test/src/App.jsx`
- `app/src/components/AppLayout.jsx`
- `test/src/components/AppLayout.jsx`
- `app/src/pages/AppLayout.jsx`
- `test/src/pages/AppLayout.jsx`
- `app/src/config/router.js`
- `test/src/config/router.js`
- `app/src/config/menuConfig.js`
- `test/src/config/menuConfig.js`

### Coletas

Alteracoes encontradas em filtros, tabela e formularios:

- `app/src/components/coletas/ColetaStep1.jsx`
- `test/src/components/coletas/ColetaStep1.jsx`
- `app/src/components/coletas/ColetaStep3.jsx`
- `test/src/components/coletas/ColetaStep3.jsx`
- `app/src/components/coletas/ColetasFilters.jsx`
- `test/src/components/coletas/ColetasFilters.jsx`
- `app/src/components/coletas/ColetasTable.jsx`
- `test/src/components/coletas/ColetasTable.jsx`
- `app/src/pages/coletas/AgendaColetasPage.jsx`
- `test/src/pages/coletas/AgendaColetasPage.jsx`
- `app/src/pages/coletas/ColetaForm.jsx`
- `test/src/pages/coletas/ColetaForm.jsx`
- `app/src/pages/coletas/ListaColetas.jsx`
- `test/src/pages/coletas/ListaColetas.jsx`
- `app/src/pages/coletas/RoteiroOperacionalPage.jsx`
- `test/src/pages/coletas/RoteiroOperacionalPage.jsx`

**Descricao:** ajustes de rotas, filtros responsivos da lista e navegacao interna para o ambiente correto.

### Clientes e contratos

- `app/src/pages/clientes/ClienteForm.jsx`
- `test/src/pages/clientes/ClienteForm.jsx`
- `app/src/pages/clientes/ListaClientes.jsx`
- `test/src/pages/clientes/ListaClientes.jsx`
- `app/src/pages/clientes/MapaClientesPage.jsx`
- `test/src/pages/clientes/MapaClientesPage.jsx`
- `app/src/pages/ContratoForm.jsx`
- `test/src/pages/ContratoForm.jsx`
- `app/src/pages/contratos/ContratoAssinadoPage.jsx`
- `test/src/pages/contratos/ContratoAssinadoPage.jsx`
- `app/src/pages/contratos/ContratoForm.jsx`
- `test/src/pages/contratos/ContratoForm.jsx`
- `app/src/pages/contratos/ListaContratos.jsx`
- `test/src/pages/contratos/ListaContratos.jsx`
- `app/src/pages/contratos/RenovarContrato.jsx`
- `test/src/pages/contratos/RenovarContrato.jsx`

**Descricao:** separacao das URLs de cadastro, listas, mapa, assinatura e renovacao.

### Certificados e recibos

- `app/src/components/certificados/CertificadosHeader.jsx`
- `test/src/components/certificados/CertificadosHeader.jsx`
- `app/src/components/recibos/ReciboPage.jsx`
- `test/src/components/recibos/ReciboPage.jsx`
- `app/src/pages/certificados/CertificadoDisplayPage.jsx`
- `test/src/pages/certificados/CertificadoDisplayPage.jsx`
- `app/src/pages/certificados/CertificadoPage.jsx`
- `test/src/pages/certificados/CertificadoPage.jsx`
- `app/src/pages/certificados/ListaCertificados.jsx`
- `test/src/pages/certificados/ListaCertificados.jsx`
- `app/src/pages/recibos-avulsos/ListaRecibosAvulsos.jsx`
- `test/src/pages/recibos-avulsos/ListaRecibosAvulsos.jsx`
- `app/src/pages/recibos-avulsos/ReciboAvulsoForm.jsx`
- `test/src/pages/recibos-avulsos/ReciboAvulsoForm.jsx`

**Descricao:** ajustes de rotas e navegacao dos documentos no ambiente de teste.

### Financeiro e centros de custo

- `app/src/pages/centros-custo/CentroCustoForm.jsx`
- `test/src/pages/centros-custo/CentroCustoForm.jsx`
- `app/src/pages/centros-custo/ListaCentrosCusto.jsx`
- `test/src/pages/centros-custo/ListaCentrosCusto.jsx`
- `app/src/pages/financeiro/FinanceiroForm.jsx`
- `test/src/pages/financeiro/FinanceiroForm.jsx`
- `app/src/pages/financeiro/ListaFinanceiro.jsx`
- `test/src/pages/financeiro/ListaFinanceiro.jsx`
- `app/src/pages/financeiro/ListaMovimentacoesFinanceiroPage.jsx`
- `test/src/pages/financeiro/ListaMovimentacoesFinanceiroPage.jsx`

**Descricao:** rotas internas atualizadas e ajustes de fluxo das telas financeiras.

### Estoque

- `app/src/pages/estoque/EntradaFormPage.jsx`
- `test/src/pages/estoque/EntradaFormPage.jsx`
- `app/src/pages/estoque/ListaEntradasPage.jsx`
- `test/src/pages/estoque/ListaEntradasPage.jsx`
- `app/src/pages/estoque/ListaMovimentacoesPage.jsx`
- `test/src/pages/estoque/ListaMovimentacoesPage.jsx`
- `app/src/pages/estoque/ListaSaidasPage.jsx`
- `test/src/pages/estoque/ListaSaidasPage.jsx`
- `app/src/pages/estoque/SaidaFormPage.jsx`
- `test/src/pages/estoque/SaidaFormPage.jsx`

**Descricao:** separacao das rotas de entradas, saidas e movimentacoes.

### Produtos, obras e usuarios

- `app/src/pages/produtos/ListaProdutosPage.jsx`
- `test/src/pages/produtos/ListaProdutosPage.jsx`
- `app/src/pages/produtos/ProdutoFormPage.jsx`
- `test/src/pages/produtos/ProdutoFormPage.jsx`
- `app/src/pages/obras/ObraEditorPage.jsx`
- `test/src/pages/obras/ObraEditorPage.jsx`
- `app/src/pages/obras/ObrasList.jsx`
- `test/src/pages/obras/ObrasList.jsx`
- `app/src/pages/obras/VisitaEditorPage.jsx`
- `test/src/pages/obras/VisitaEditorPage.jsx`
- `app/src/pages/obras/VisitasList.jsx`
- `test/src/pages/obras/VisitasList.jsx`
- `app/src/pages/usuarios/UserFormPage.jsx`
- `test/src/pages/usuarios/UserFormPage.jsx`
- `app/src/pages/usuarios/UserManagementPage.jsx`
- `test/src/pages/usuarios/UserManagementPage.jsx`

**Descricao:** navegacao atualizada para o ambiente de teste e ajustes nos formularios.

### Relatorios

- `app/src/pages/relatorios/RelatorioContratosPage.jsx`
- `test/src/pages/relatorios/RelatorioContratosPage.jsx`

**Alteracoes identificadas no relatorio de contratos:**

- Filtros debounced para evitar consultas excessivas.
- Filtro por Estado, Municipio, Status, prazo e usuario.
- Resolucao de municipios por codigo IBGE.
- Paginacao e quantidade de itens configuravel pela empresa.
- Exportacao para Excel e PDF.
- Cards de total, vigentes, vencidos e aguardando assinatura.
- Tabela com situacao de vigencia e prazo.

### Notificacoes e autenticacao

- `app/src/components/notificacoes/NotificationsPopover.jsx`
- `test/src/components/notificacoes/NotificationsPopover.jsx`
- `app/src/pages/auth/ResetPasswordScreen.jsx`
- `test/src/pages/auth/ResetPasswordScreen.jsx`

**Descricao:** ajustadas rotas e fluxos para permanecerem no ambiente correspondente.

## Lista completa dos arquivos alterados

1. `app/src/App.jsx`
2. `app/src/components/AppLayout.jsx`
3. `app/src/components/certificados/CertificadosHeader.jsx`
4. `app/src/components/coletas/ColetaStep1.jsx`
5. `app/src/components/coletas/ColetaStep3.jsx`
6. `app/src/components/coletas/ColetasFilters.jsx`
7. `app/src/components/coletas/ColetasTable.jsx`
8. `app/src/components/notificacoes/NotificationsPopover.jsx`
9. `app/src/components/recibos/ReciboPage.jsx`
10. `app/src/config/menuConfig.js`
11. `app/src/config/router.js`
12. `app/src/pages/AppLayout.jsx`
13. `app/src/pages/ContratoForm.jsx`
14. `app/src/pages/auth/ResetPasswordScreen.jsx`
15. `app/src/pages/centros-custo/CentroCustoForm.jsx`
16. `app/src/pages/centros-custo/ListaCentrosCusto.jsx`
17. `app/src/pages/certificados/CertificadoDisplayPage.jsx`
18. `app/src/pages/certificados/CertificadoPage.jsx`
19. `app/src/pages/certificados/ListaCertificados.jsx`
20. `app/src/pages/clientes/ClienteForm.jsx`
21. `app/src/pages/clientes/ListaClientes.jsx`
22. `app/src/pages/clientes/MapaClientesPage.jsx`
23. `app/src/pages/coletas/AgendaColetasPage.jsx`
24. `app/src/pages/coletas/ColetaForm.jsx`
25. `app/src/pages/coletas/ListaColetas.jsx`
26. `app/src/pages/coletas/RoteiroOperacionalPage.jsx`
27. `app/src/pages/contratos/ContratoAssinadoPage.jsx`
28. `app/src/pages/contratos/ContratoForm.jsx`
29. `app/src/pages/contratos/ListaContratos.jsx`
30. `app/src/pages/contratos/RenovarContrato.jsx`
31. `app/src/pages/estoque/EntradaFormPage-quase 100% auto-seva2.jsx`
32. `app/src/pages/estoque/EntradaFormPage.jsx`
33. `app/src/pages/estoque/ListaEntradasPage.jsx`
34. `app/src/pages/estoque/ListaMovimentacoesPage.jsx`
35. `app/src/pages/estoque/ListaSaidasPage.jsx`
36. `app/src/pages/estoque/SaidaFormPage.jsx`
37. `app/src/pages/financeiro/FinanceiroForm.jsx`
38. `app/src/pages/financeiro/ListaFinanceiro.jsx`
39. `app/src/pages/financeiro/ListaMovimentacoesFinanceiroPage.jsx`
40. `app/src/pages/obras/ObraEditorPage.jsx`
41. `app/src/pages/obras/ObrasList.jsx`
42. `app/src/pages/obras/VisitaEditorPage.jsx`
43. `app/src/pages/obras/VisitasList.jsx`
44. `app/src/pages/produtos/ListaProdutosPage.jsx`
45. `app/src/pages/produtos/ProdutoFormPage.jsx`
46. `app/src/pages/recibos-avulsos/ListaRecibosAvulsos.jsx`
47. `app/src/pages/recibos-avulsos/ReciboAvulsoForm.jsx`
48. `app/src/pages/relatorios/RelatorioContratosPage.jsx`
49. `app/src/pages/usuarios/UserFormPage.jsx`
50. `app/src/pages/usuarios/UserManagementPage.jsx`

## Observacoes tecnicas

- Login autenticado com sucesso nas duas URLs.
- Foram observados erros 401 em algumas chamadas da API Supabase para ambos os ambientes.
- Os dados exibidos no Dashboard e na Lista de Coletas eram equivalentes para o usuario utilizado.
- O ambiente de teste apresentou logs de incompatibilidade de ambiente/Supabase em algumas chamadas.
- Os prints devem ser apresentados junto com os testes de login e navegao realizados.
