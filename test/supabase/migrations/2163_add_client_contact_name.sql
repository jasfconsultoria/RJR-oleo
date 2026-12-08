-- Add an optional contact name to clients and suppliers.
BEGIN;

DO $$
BEGIN
    IF to_regclass('public.clientes') IS NULL THEN
        RAISE EXCEPTION 'Pre-requisito ausente: public.clientes';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'clientes'
          AND column_name = 'nome_contato'
          AND data_type NOT IN ('text', 'character varying', 'character')
    ) THEN
        RAISE EXCEPTION 'Esquema incompatível: public.clientes.nome_contato deve ser textual';
    END IF;
END;
$$;

ALTER TABLE public.clientes
    ADD COLUMN IF NOT EXISTS nome_contato text;

COMMENT ON COLUMN public.clientes.nome_contato IS
    'Nome da pessoa de contato do cliente ou fornecedor.';

COMMIT;
