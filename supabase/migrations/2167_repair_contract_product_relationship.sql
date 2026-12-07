-- Data de criacao: 2026-12-04
-- Reasserts the contract/product foreign key and refreshes the PostgREST schema cache.
BEGIN;

DO $$
BEGIN
    IF to_regclass('public.contratos') IS NULL
       OR to_regclass('public.produtos') IS NULL THEN
        RAISE EXCEPTION 'Pre-requisito ausente: public.contratos e public.produtos.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'produtos'
          AND column_name = 'id'
          AND data_type = 'uuid'
    ) THEN
        RAISE EXCEPTION 'Esquema incompativel: public.produtos.id precisa ser UUID.';
    END IF;

    ALTER TABLE public.contratos
        ADD COLUMN IF NOT EXISTS produto_troca_id uuid;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'contratos'
          AND column_name = 'produto_troca_id'
          AND data_type = 'uuid'
    ) THEN
        RAISE EXCEPTION 'Esquema incompativel: contratos.produto_troca_id precisa ser UUID.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.contratos c
        WHERE c.produto_troca_id IS NOT NULL
          AND NOT EXISTS (
              SELECT 1
              FROM public.produtos p
              WHERE p.id = c.produto_troca_id
          )
    ) THEN
        RAISE EXCEPTION 'Dados incompativeis: contratos.produto_troca_id contem produtos inexistentes.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.contratos'::regclass
          AND conname = 'contratos_produto_troca_id_fkey'
    ) THEN
        ALTER TABLE public.contratos
            ADD CONSTRAINT contratos_produto_troca_id_fkey
            FOREIGN KEY (produto_troca_id)
            REFERENCES public.produtos(id)
            ON DELETE RESTRICT;
    END IF;
END;
$$;

NOTIFY pgrst, 'reload schema';

COMMIT;
