-- Data de criacao: 2026-12-04
-- Apply only after confirming the target is Homologacao and a restorable backup exists.
BEGIN;

DO $$
BEGIN
    IF to_regclass('public.coletas') IS NULL THEN
        RAISE EXCEPTION 'Pre-requisito ausente: public.coletas';
    END IF;

    IF to_regclass('public.v_coletas_com_status') IS NULL
       OR to_regclass('public.coleta_delete_requests') IS NULL
       OR to_regclass('public.clientes') IS NULL
       OR to_regclass('public.recibos') IS NULL THEN
        RAISE EXCEPTION 'Pre-requisito ausente: view de coletas, solicitacoes de exclusao, clientes ou recibos';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'coletas'
          AND column_name = 'quantidade_coletada'
          AND data_type IN ('numeric', 'real', 'double precision', 'smallint', 'integer', 'bigint')
    ) THEN
        RAISE EXCEPTION 'Pre-requisito ausente ou incompatível: public.coletas.quantidade_coletada numérica';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'coletas'
          AND (
              (column_name IN ('volume_bruto', 'volume_rejeitado', 'volume_liquido')
                  AND data_type NOT IN ('numeric', 'real', 'double precision', 'smallint', 'integer', 'bigint'))
              OR (column_name = 'percentual_rejeito' AND data_type <> 'numeric')
              OR (column_name = 'responsavel_empresa' AND data_type NOT IN ('text', 'character varying', 'character'))
          )
    ) THEN
        RAISE EXCEPTION 'Esquema incompatível: existem campos de rejeito com tipos incompatíveis';
    END IF;
END;
$$;

ALTER TABLE public.coletas
    ADD COLUMN IF NOT EXISTS volume_bruto numeric,
    ADD COLUMN IF NOT EXISTS percentual_rejeito numeric(5,2),
    ADD COLUMN IF NOT EXISTS volume_rejeitado numeric,
    ADD COLUMN IF NOT EXISTS volume_liquido numeric,
    ADD COLUMN IF NOT EXISTS responsavel_empresa text;

UPDATE public.coletas c
SET
    volume_bruto = COALESCE(c.volume_bruto, c.quantidade_coletada::numeric, 0),
    percentual_rejeito = COALESCE(c.percentual_rejeito, 0),
    volume_rejeitado = COALESCE(
        c.volume_rejeitado,
        COALESCE(c.volume_bruto, c.quantidade_coletada::numeric, 0)
            * COALESCE(c.percentual_rejeito, 0) / 100
    ),
    volume_liquido = COALESCE(
        c.volume_liquido,
        COALESCE(c.volume_bruto, c.quantidade_coletada::numeric, 0)
            - COALESCE(
                c.volume_rejeitado,
                COALESCE(c.volume_bruto, c.quantidade_coletada::numeric, 0)
                    * COALESCE(c.percentual_rejeito, 0) / 100
            )
    );

ALTER TABLE public.coletas
    ALTER COLUMN volume_bruto SET NOT NULL,
    ALTER COLUMN percentual_rejeito SET DEFAULT 10.00,
    ALTER COLUMN percentual_rejeito SET NOT NULL,
    ALTER COLUMN volume_rejeitado SET NOT NULL,
    ALTER COLUMN volume_liquido SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.coletas'::regclass
          AND conname = 'coletas_percentual_rejeito_range_check'
    ) THEN
        ALTER TABLE public.coletas
            ADD CONSTRAINT coletas_percentual_rejeito_range_check
            CHECK (percentual_rejeito BETWEEN 0 AND 100) NOT VALID;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.coletas'::regclass
          AND conname = 'coletas_volumes_nonnegative_check'
    ) THEN
        ALTER TABLE public.coletas
            ADD CONSTRAINT coletas_volumes_nonnegative_check
            CHECK (volume_bruto >= 0 AND volume_rejeitado >= 0 AND volume_liquido >= 0) NOT VALID;
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.calculate_coleta_rejection()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF NEW.quantidade_coletada IS DISTINCT FROM OLD.quantidade_coletada
           AND NEW.volume_bruto IS NOT DISTINCT FROM OLD.volume_bruto THEN
            NEW.volume_bruto := COALESCE(NEW.quantidade_coletada::numeric, 0);
        END IF;

        IF NEW.percentual_rejeito IS NULL THEN
            NEW.percentual_rejeito := OLD.percentual_rejeito;
        END IF;
    ELSE
        NEW.percentual_rejeito := COALESCE(NEW.percentual_rejeito, 10.00);
    END IF;

    NEW.volume_bruto := COALESCE(NEW.volume_bruto, NEW.quantidade_coletada::numeric, 0);
    NEW.percentual_rejeito := COALESCE(NEW.percentual_rejeito, 10.00);

    IF NEW.percentual_rejeito < 0 OR NEW.percentual_rejeito > 100 THEN
        RAISE EXCEPTION 'Percentual de rejeito deve estar entre 0 e 100.'
            USING ERRCODE = '22023';
    END IF;

    IF NEW.volume_bruto < 0 THEN
        RAISE EXCEPTION 'O volume bruto nao pode ser negativo.'
            USING ERRCODE = '22023';
    END IF;

    NEW.volume_rejeitado := NEW.volume_bruto * NEW.percentual_rejeito / 100;
    NEW.volume_liquido := NEW.volume_bruto - NEW.volume_rejeitado;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_calculate_coleta_rejection ON public.coletas;

CREATE TRIGGER trg_calculate_coleta_rejection
BEFORE INSERT OR UPDATE OF quantidade_coletada, volume_bruto, percentual_rejeito
ON public.coletas
FOR EACH ROW
EXECUTE FUNCTION public.calculate_coleta_rejection();

CREATE OR REPLACE VIEW public.v_coletas_com_status AS
SELECT
    c.id,
    c.numero_coleta,
    c.cliente_id,
    c.data_coleta,
    c.hora_coleta,
    c.fator,
    c.tipo_coleta,
    c.quantidade_coletada,
    c.quantidade_entregue,
    c.valor_compra,
    c.total_pago,
    c.data_lancamento,
    c.user_id,
    c.estado,
    c.municipio,
    c.created_at,
    c.recipientes_coletados,
    c.recipientes_entregues,
    c.total_recipientes_contrato,
    c.saldo_recipientes_momento,
    cl.nome_fantasia,
    cl.razao_social,
    cl.cnpj_cpf AS cliente_cnpj_cpf,
    cl.endereco AS cliente_endereco,
    cl.email AS cliente_email,
    cl.municipio AS cliente_municipio,
    cl.estado AS cliente_estado,
    cl.telefone AS cliente_telefone,
    r.assinatura_url,
    pending_request.id AS delete_request_id,
    pending_request.status AS delete_request_status,
    pending_request.motivo AS delete_request_motivo,
    pending_request.requested_by AS delete_requested_by,
    pending_request.created_at AS delete_requested_at,
    CASE
        WHEN r.id IS NULL THEN 'nao_gerado'
        WHEN r.assinatura_url IS NULL THEN 'pendente_assinatura'
        ELSE 'assinado'
    END AS status_recibo,
    c.volume_bruto,
    c.percentual_rejeito,
    c.volume_rejeitado,
    c.volume_liquido,
    c.responsavel_empresa
FROM public.coletas c
LEFT JOIN public.clientes cl ON c.cliente_id = cl.id
LEFT JOIN public.recibos r ON c.id = r.coleta_id
LEFT JOIN LATERAL (
    SELECT cdr.id, cdr.status, cdr.motivo, cdr.requested_by, cdr.created_at
    FROM public.coleta_delete_requests cdr
    WHERE cdr.coleta_id = c.id
      AND cdr.status = 'pending'
    ORDER BY cdr.created_at DESC
    LIMIT 1
) pending_request ON true;

GRANT SELECT ON public.v_coletas_com_status TO authenticated, anon;

COMMENT ON COLUMN public.coletas.volume_bruto IS
    'Volume bruto registrado na coleta; os registros antigos preservam a quantidade original.';
COMMENT ON COLUMN public.coletas.percentual_rejeito IS
    'Percentual de rejeito; novos registros usam 10 por cento por padrao.';
COMMENT ON COLUMN public.coletas.volume_rejeitado IS
    'Volume calculado como rejeito a partir do volume bruto e do percentual.';
COMMENT ON COLUMN public.coletas.volume_liquido IS
    'Volume aproveitavel calculado apos a deducao do rejeito.';
COMMENT ON COLUMN public.coletas.responsavel_empresa IS
    'Nome historico do responsavel da empresa que acompanhou a coleta.';

NOTIFY pgrst, 'reload schema';

COMMIT;
