# 🧪 Guia de Verificação Manual - Agenda Operacional

## ✅ Pré-requisitos
- [ ] Aplicação RJR-óleo instalada e funcionando
- [ ] Banco de dados Supabase configurado
- [ ] Pelo menos 1 cliente cadastrado
- [ ] Pelo menos 1 contrato cadastrado

## 📋 Teste 1: Empresa com Contrato Ativo (Coleta Atrasada)

### Preparação
1. Acesse o banco de dados Supabase
2. Localize uma empresa com contrato ativo (status='Ativo' e data_fim > hoje)
3. Adicione uma data de coleta prevista **no passado** (ex: 2026-12-05)

### Execução
1. Abra a aplicação RJR-óleo
2. Navegue para **Agenda Operacional** (menu lateral esquerdo)
3. Procure pela empresa testada

### ✅ Resultado Esperado
- [ ] Empresa aparece na lista
- [ ] Status exibe como "ATRASADO"
- [ ] Localização está correta
- [ ] Data de coleta prevista está correta

---

## 📋 Teste 2: Empresa SEM Contrato (Coleta Atrasada)

### Preparação
1. Localize uma empresa **sem nenhum contrato cadastrado**
2. Se necessário, crie uma empresa de teste
3. Adicione uma data de coleta prevista **no passado**

### Execução
1. Abra a aplicação RJR-óleo
2. Navegue para **Agenda Operacional**
3. Procure pela empresa testada (use Ctrl+F para buscar)

### ✅ Resultado Esperado
- [ ] Empresa **NÃO aparece** na lista
- [ ] Lista vazia ou mostra apenas empresas com contrato ativo
- [ ] Se não aparecer nenhuma, mensagem: "Nenhum cliente encontrado para estes filtros"

---

## 📋 Teste 3: Empresa com Contrato Vencido (Coleta Atrasada)

### Preparação
1. Localize uma empresa com contrato ativo mas **com data_fim no passado**
2. Ou crie um novo contrato com `data_fim = 2026-11-30`
3. Adicione uma data de coleta prevista **no passado**

### Execução
1. Abra a aplicação RJR-óleo
2. Navegue para **Agenda Operacional**
3. Procure pela empresa testada

### ✅ Resultado Esperado
- [ ] Empresa **NÃO aparece** na lista
- [ ] Contrato expirado não é considerado como "ativo"

---

## 📋 Teste 4: Filtros Secundários Continuam Funcionando

### Preparação
1. Certifique-se de ter pelo menos 2 empresas com contrato ativo em Estados diferentes

### Execução
1. Abra a **Agenda Operacional**
2. Clique em **Filtros**
3. Selecione **Estado: GO**
4. Verifique a lista

### ✅ Resultado Esperado
- [ ] Apenas empresas do GO aparecem
- [ ] Todas têm contrato ativo
- [ ] Filtro de município funciona (se aplicável)
- [ ] Filtro "Atrasados/Hoje/Próximos 7 dias" funciona

---

## 📋 Teste 5: Mapa Continua Funcionando

### Preparação
- Empresas com contrato ativo devem ter latitude/longitude

### Execução
1. Abra a **Agenda Operacional**
2. Clique no botão **"Mapa"** (canto superior direito)
3. Verifique se os marcadores aparecem

### ✅ Resultado Esperado
- [ ] Mapa carrega corretamente
- [ ] Apenas empresas com contrato ativo aparecem
- [ ] Marcadores têm cores corretas (vermelho=atrasado, amarelo=hoje, azul=próximos)
- [ ] Zoom e pan funcionam

---

## 📋 Teste 6: Paginação Funciona

### Preparação
- Certifique-se de ter > 10 empresas com contrato ativo

### Execução
1. Abra a **Agenda Operacional**
2. Verifique o indicador de paginação no rodapé
3. Clique em "Próxima página"

### ✅ Resultado Esperado
- [ ] Indicador mostra "Mostrando X-Y de Z"
- [ ] Próxima página exibe novos registros
- [ ] Todas as empresas têm contrato ativo

---

## 📋 Teste 7: Busca por Cliente Funciona

### Preparação
- Tenha uma empresa com contrato ativo cujo nome você saiba

### Execução
1. Abra a **Agenda Operacional**
2. Digite o nome da empresa no campo de busca
3. Tecle Enter

### ✅ Resultado Esperado
- [ ] Empresa aparece na lista (se contrato ativo)
- [ ] Empresa não aparece se não tiver contrato ativo
- [ ] A busca é instantânea

---

## 🔄 Teste 8: Criar um Novo Contrato (Transformação de Estado)

### Preparação
1. Localize uma empresa sem contrato ativo
2. Anote o ID ou nome da empresa

### Execução
1. Vá para **Contratos** → **Novo Contrato**
2. Selecione a empresa testada
3. Preencha dados:
   - Status: **Ativo**
   - Data Fim: **Data futura** (ex: 2026-12-31)
4. Salve o contrato
5. Volte para **Agenda Operacional**
6. Procure pela empresa

### ✅ Resultado Esperado
- [ ] Empresa **agora aparece** na Agenda Operacional
- [ ] Antes do contrato: não aparecia
- [ ] Depois do contrato: aparece
- [ ] Demonstra que o filtro funciona dinamicamente

---

## 🔄 Teste 9: Vencer um Contrato (Transformação de Estado Reversa)

### Preparação
1. Localize um contrato ativo que está em uso
2. Anote a empresa

### Execução
1. Vá para **Contratos**
2. Encontre o contrato
3. Edite o contrato
4. Mude `data_fim` para uma data **no passado**
5. Salve
6. Volte para **Agenda Operacional**
7. Procure pela empresa

### ✅ Resultado Esperado
- [ ] Empresa **desaparece** da Agenda Operacional
- [ ] Antes: aparecia
- [ ] Depois: não aparece mais
- [ ] Demonstra que o filtro funciona dinamicamente

---

## 📊 Teste 10: Performance com Muitos Clientes

### Preparação
- Mínimo 100 clientes com contrato ativo no banco

### Execução
1. Abra a **Agenda Operacional**
2. Observe o tempo de carregamento (deve aparecer loader)
3. Meça o tempo até a lista aparecer

### ✅ Resultado Esperado
- [ ] Carregamento < 3 segundos
- [ ] Lista aparece completa
- [ ] Não há travamentos
- [ ] Scroll é responsivo

---

## 📋 Resumo de Testes

| # | Teste | Status | Observações |
|---|-------|--------|------------|
| 1 | Contrato Ativo | ✅ Esperado |  |
| 2 | Sem Contrato | ✅ Esperado |  |
| 3 | Contrato Vencido | ✅ Esperado |  |
| 4 | Filtros | ✅ Esperado |  |
| 5 | Mapa | ✅ Esperado |  |
| 6 | Paginação | ✅ Esperado |  |
| 7 | Busca | ✅ Esperado |  |
| 8 | Novo Contrato | ✅ Esperado |  |
| 9 | Vencer Contrato | ✅ Esperado |  |
| 10 | Performance | ✅ Esperado |  |

---

## 🐛 Se encontrar problemas:

1. **Lista vazia quando deveria ter clientes:**
   - Verificar se há contratos com `status='Ativo'`
   - Verificar se `data_fim` é >= hoje

2. **Empresa aparece mas não deveria:**
   - Verificar status do contrato (deve ser exatamente 'Ativo')
   - Verificar `data_fim` (deve ser >= hoje)

3. **Performance ruim:**
   - Verificar quantidade de clientes no banco
   - Pode ser necessário otimizar query ou usar índices

4. **Erros no console:**
   - Abrir DevTools (F12)
   - Procurar mensagens de erro em vermelho
   - Reportar com print screen

---

**Data de Teste:** [Preencher]  
**Testador:** [Preencher]  
**Resultado Final:** [✅ Passou / ❌ Falhou]  
**Observações:** [Preencher]

