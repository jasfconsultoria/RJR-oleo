-- Data de criacao: 2026-12-04
-- Adds linked records for contract renewal addenda; apply in Homologacao first.
BEGIN;

DO $$
BEGIN
    IF to_regclass('public.contratos') IS NULL THEN
        RAISE EXCEPTION 'Pre-requisito ausente: public.contratos.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'contratos'
          AND column_name = 'id'
          AND data_type = 'uuid'
    ) OR NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'contratos'
          AND column_name = 'status'
    ) OR NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'contratos'
          AND column_name = 'data_fim'
          AND data_type = 'date'
    ) THEN
        RAISE EXCEPTION 'Esquema incompativel: contratos precisa de id UUID, status e data_fim DATE.';
    END IF;
END;
$$;

ALTER TABLE public.contratos
    ADD COLUMN IF NOT EXISTS tipo_documento text NOT NULL DEFAULT 'contrato',
    ADD COLUMN IF NOT EXISTS contrato_pai_id uuid,
    ADD COLUMN IF NOT EXISTS numero_aditivo integer,
    ADD COLUMN IF NOT EXISTS contrato_referencia_numero text,
    ADD COLUMN IF NOT EXISTS contrato_referencia_data date;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.contratos'::regclass
          AND conname = 'contratos_contrato_pai_id_fkey'
    ) THEN
        ALTER TABLE public.contratos
            ADD CONSTRAINT contratos_contrato_pai_id_fkey
            FOREIGN KEY (contrato_pai_id)
            REFERENCES public.contratos(id)
            ON DELETE RESTRICT;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.contratos'::regclass
          AND conname = 'contratos_tipo_documento_check'
    ) THEN
        ALTER TABLE public.contratos
            ADD CONSTRAINT contratos_tipo_documento_check
            CHECK (tipo_documento IN ('contrato', 'aditivo'));
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.contratos'::regclass
          AND conname = 'contratos_aditivo_vinculo_check'
    ) THEN
        ALTER TABLE public.contratos
            ADD CONSTRAINT contratos_aditivo_vinculo_check
            CHECK (
                (
                    tipo_documento = 'contrato'
                    AND contrato_pai_id IS NULL
                    AND numero_aditivo IS NULL
                    AND contrato_referencia_numero IS NULL
                    AND contrato_referencia_data IS NULL
                )
                OR
                (
                    tipo_documento = 'aditivo'
                    AND contrato_pai_id IS NOT NULL
                    AND numero_aditivo > 0
                    AND contrato_referencia_numero IS NOT NULL
                    AND contrato_referencia_data IS NOT NULL
                )
            );
    END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS contratos_pai_numero_aditivo_key
    ON public.contratos (contrato_pai_id, numero_aditivo)
    WHERE tipo_documento = 'aditivo';

COMMIT;
