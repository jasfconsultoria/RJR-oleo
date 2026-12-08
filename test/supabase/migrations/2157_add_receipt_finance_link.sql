-- Apply only after confirming the target is Homologacao and a restorable backup exists.
BEGIN;

DO $$
BEGIN
    IF to_regclass('public.recibos_avulso') IS NULL
       OR to_regclass('public.credito_debito') IS NULL
       OR to_regclass('auth.users') IS NULL THEN
        RAISE EXCEPTION 'Pre-requisito ausente: recibos_avulso, credito_debito ou auth.users';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'recibos_avulso'
          AND column_name = 'id'
          AND data_type = 'uuid'
    ) OR NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'credito_debito'
          AND column_name = 'id'
          AND data_type = 'uuid'
    ) THEN
        RAISE EXCEPTION 'Esquema incompatível: recibos_avulso.id e credito_debito.id devem ser UUID';
    END IF;
END;
$$;

ALTER TABLE public.recibos_avulso
    ADD COLUMN IF NOT EXISTS financeiro_lancamento_id uuid,
    ADD COLUMN IF NOT EXISTS financeiro_lancado_em timestamp with time zone,
    ADD COLUMN IF NOT EXISTS financeiro_lancado_por uuid;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'recibos_avulso'
          AND (
              (column_name = 'financeiro_lancamento_id' AND data_type <> 'uuid')
              OR (column_name = 'financeiro_lancado_em' AND data_type <> 'timestamp with time zone')
              OR (column_name = 'financeiro_lancado_por' AND data_type <> 'uuid')
          )
    ) THEN
        RAISE EXCEPTION 'Esquema incompatível: campos de vínculo financeiro do recibo possuem tipos incorretos';
    END IF;

    IF EXISTS (
        SELECT financeiro_lancamento_id
        FROM public.recibos_avulso
        WHERE financeiro_lancamento_id IS NOT NULL
        GROUP BY financeiro_lancamento_id
        HAVING count(*) > 1
    ) THEN
        RAISE EXCEPTION 'Existem recibos vinculados ao mesmo lancamento financeiro; resolva as duplicidades antes de continuar';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.recibos_avulso'::regclass
          AND conname = 'recibos_avulso_financeiro_lancamento_id_fkey'
    ) THEN
        ALTER TABLE public.recibos_avulso
            ADD CONSTRAINT recibos_avulso_financeiro_lancamento_id_fkey
            FOREIGN KEY (financeiro_lancamento_id)
            REFERENCES public.credito_debito(id)
            ON DELETE RESTRICT;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.recibos_avulso'::regclass
          AND conname = 'recibos_avulso_financeiro_lancado_por_fkey'
    ) THEN
        ALTER TABLE public.recibos_avulso
            ADD CONSTRAINT recibos_avulso_financeiro_lancado_por_fkey
            FOREIGN KEY (financeiro_lancado_por)
            REFERENCES auth.users(id)
            ON DELETE SET NULL;
    END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_recibos_avulso_financeiro_lancamento_unique
    ON public.recibos_avulso (financeiro_lancamento_id)
    WHERE financeiro_lancamento_id IS NOT NULL;

COMMENT ON COLUMN public.recibos_avulso.financeiro_lancamento_id IS
    'Lancamento financeiro associado ao recibo avulso, quando confirmado.';
COMMENT ON COLUMN public.recibos_avulso.financeiro_lancado_em IS
    'Data e hora da confirmacao do lancamento financeiro.';
COMMENT ON COLUMN public.recibos_avulso.financeiro_lancado_por IS
    'Usuario que confirmou o lancamento financeiro.';

COMMIT;
