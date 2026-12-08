# Correção: Agenda Operacional - Filtro de Contratos Ativos

## Problema Identificado
A página de **Agenda Operacional** estava exibindo empresas **sem contrato ativo** na lista de coletas, mesmo que possuíssem uma data de coleta prevista (atrasada ou futura). Isso causava confusão operacional, pois empresas inativas apareciam com status de "Coleta Atrasada".

**Exemplo do problema:**
- Empresa: VOLUS - VOLUS INSTITUICAO DE PAGAMENTO LTDA
- Status: ATRASADO (coleta não realizada)
- Contrato: INATIVO
- Resultado: Empresa aparecia na agenda mesmo sem ter um contrato ativo

## Solução Implementada
Modificado o método `fetchClientes()` na página [AgendaColetasPage.jsx](/C:/RJR-oleo/src/pages/coletas/AgendaColetasPage.jsx) para:

### Lógica de Filtro
1. **Buscar contratos ativos**: Consultar a tabela `contratos` onde:
   - `status = 'Ativo'` 
   - `data_fim >= hoje` (contrato não expirou)

2. **Extrair IDs dos clientes**: Obter os IDs únicos dos clientes que possuem pelo menos um contrato ativo

3. **Buscar dados dos clientes**: Retornar apenas os dados dos clientes que têm contrato ativo

### Benefícios
- ✅ Apenas empresas com contrato ativo aparecem na agenda
- ✅ Coletas atrasadas são mostradas apenas para clientes ativos
- ✅ Reduz confusão operacional
- ✅ Melhora precisão do planejamento de coletas
- ✅ Mantém todos os filtros e ordenações existentes funcionando normalmente

## Código Alterado
```javascript
// Buscar clientes com dados de inteligência - apenas os com contrato ativo
const fetchClientes = useCallback(async () => {
    setLoading(true);
    try {
        const today = new Date().toISOString().split('T')[0];
        
        // Buscar contratos ativos (status='Ativo' e data_fim >= hoje)
        const { data: contratos, error: erroContratos } = await supabase
            .from('contratos')
            .select('cliente_id')
            .eq('status', 'Ativo')
            .gte('data_fim', today);
        
        if (erroContratos) throw erroContratos;
        
        // Extrair IDs únicos de clientes com contrato ativo
        const clienteIdsAtivos = [...new Set(contratos?.map(c => c.cliente_id) || [])];
        
        // Se não houver contratos ativos, retornar lista vazia
        if (clienteIdsAtivos.length === 0) {
            setClientes([]);
            setLoading(false);
            return;
        }
        
        // Buscar dados dos clientes que têm contrato ativo
        const { data: clientesData, error: erroClientes } = await supabase
            .from('clientes')
            .select('*')
            .in('id', clienteIdsAtivos)
            .order('proxima_coleta_prevista', { ascending: true, nullsFirst: false });

        if (erroClientes) throw erroClientes;
        setClientes(clientesData || []);
    } catch (error) {
        console.error('Erro ao buscar clientes:', error);
        toast({ variant: "destructive", title: "Erro ao carregar dados", description: error.message });
    } finally {
        setLoading(false);
    }
}, [toast]);
```

## Testes Recomendados
1. ✅ Adicionar uma empresa sem contrato ativo
2. ✅ Verificar que ela NÃO aparece na Agenda Operacional
3. ✅ Criar um contrato ativo para essa empresa
4. ✅ Verificar que ela agora aparece na Agenda
5. ✅ Vencer o contrato (data_fim < hoje)
6. ✅ Verificar que ela NÃO aparece mais na Agenda

## Build e Deploy
- ✅ Build executado com sucesso (npm run build)
- ✅ Sem erros de compilação
- ✅ Código pronto para deploy

## Commit
- Hash: `fa930c8`
- Mensagem: "Fix: Agenda Operacional only shows companies with active contracts"
- Arquivos modificados: `src/pages/coletas/AgendaColetasPage.jsx`

---
**Data**: 2026-12-07  
**Versão**: v1.2.2+hotfix
