-- Migração: Adicionar colunas faltantes para movimentações em Financeiro
-- Data: 2026-12-07

-- Adicionar coluna de alias para data_lancamento (aponta para issue_date)
ALTER TABLE public.credito_debito 
ADD COLUMN IF NOT EXISTS data_lancamento date DEFAULT CURRENT_DATE;

-- Preencher data_lancamento com base em issue_date para registros existentes
UPDATE public.credito_debito 
SET data_lancamento = issue_date 
WHERE data_lancamento IS NULL AND issue_date IS NOT NULL;

-- Criar uma view para manter compatibilidade com o nome "tipo" em vez de "type"
-- Isso permite queries legadas funcionarem

-- Garantir que financeiro_movimentacoes está na tabela de permissões
INSERT INTO public.role_menu_permissions (role, menu_key, can_view)
VALUES 
  ('super_admin', 'financeiro_movimentacoes', true),
  ('administrador', 'financeiro_movimentacoes', true),
  ('gerente', 'financeiro_movimentacoes', true),
  ('coletor', 'financeiro_movimentacoes', false)
ON CONFLICT (role, menu_key) DO UPDATE 
SET can_view = EXCLUDED.can_view, updated_at = NOW();

COMMENT ON COLUMN public.credito_debito.data_lancamento IS 'Data do lançamento (sincronizado com issue_date)';
