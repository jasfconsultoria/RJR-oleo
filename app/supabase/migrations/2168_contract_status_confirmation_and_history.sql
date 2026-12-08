-- Data de criacao: 2026-12-04
-- Adds contract status reasons, immutable version snapshots, and one-active-contract enforcement.
BEGIN;

DO $$
DECLARE
    duplicate_clients text;
BEGIN
    IF to_regclass('public.contratos') IS NULL
       OR to_regclass('public.clientes') IS NULL THEN
        RAISE EXCEPTION 'Pre-requisito ausente: public.contratos e public.clientes.';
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
          AND column_name = 'cliente_id'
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
    ) OR NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'contratos'
          AND column_name = 'updated_at'
    ) THEN
        RAISE EXCEPTION 'Esquema incompativel: contratos precisa de id/cliente_id UUID, status, data_fim DATE e updated_at.';
    END IF;

    SELECT string_agg(cliente_id::text, ', ' ORDER BY cliente_id::text)
    INTO duplicate_clients
    FROM (
        SELECT cliente_id
        FROM public.contratos
        WHERE status = 'Ativo'
          AND cliente_id IS NOT NULL
        GROUP BY cliente_id
        HAVING COUNT(*) > 1
    ) duplicates;

    IF duplicate_clients IS NOT NULL THEN
        RAISE EXCEPTION 'Existem clientes com mais de um contrato Ativo: %.', duplicate_clients
            USING HINT = 'Resolva os contratos duplicados antes de aplicar esta migration.';
    END IF;
END;
$$;

ALTER TABLE public.contratos
    ADD COLUMN IF NOT EXISTS motivo_status text,
    ADD COLUMN IF NOT EXISTS ultima_aprovacao_por uuid;

CREATE TABLE IF NOT EXISTS public.contrato_historico (
    id bigserial PRIMARY KEY,
    contrato_id uuid NOT NULL,
    cliente_id uuid,
    numero_contrato text,
    versao integer NOT NULL,
    evento text NOT NULL,
    status text,
    motivo text,
    snapshot jsonb NOT NULL,
    cliente_snapshot jsonb,
    alterado_por uuid,
    aprovado_por uuid,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT contrato_historico_contrato_versao_key UNIQUE (contrato_id, versao)
);

CREATE INDEX IF NOT EXISTS contrato_historico_cliente_created_at_idx
    ON public.contrato_historico (cliente_id, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS contratos_um_ativo_por_cliente_key
    ON public.contratos (cliente_id)
    WHERE status = 'Ativo' AND cliente_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.enforce_single_active_contract()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    should_enforce boolean;
BEGIN
    IF TG_OP = 'INSERT' THEN
        should_enforce := true;
    ELSE
        should_enforce := OLD.status IS DISTINCT FROM NEW.status
            OR OLD.cliente_id IS DISTINCT FROM NEW.cliente_id;
    END IF;

    IF NEW.status = 'Ativo' AND should_enforce THEN
        UPDATE public.contratos existing
        SET
            status = CASE
                WHEN existing.data_fim < CURRENT_DATE THEN 'Vencido'
                ELSE 'Inativo'
            END,
            motivo_status = 'Substituido pela ativacao do contrato '
                || COALESCE(NEW.numero_contrato, NEW.id::text),
            ultima_aprovacao_por = NULL,
            updated_at = now()
        WHERE existing.cliente_id = NEW.cliente_id
          AND existing.status = 'Ativo'
          AND existing.id IS DISTINCT FROM NEW.id;
    END IF;

    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.record_contract_version()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    next_version integer;
    client_data jsonb;
    old_client_data jsonb;
    version_event text;
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF (to_jsonb(OLD) - 'updated_at' - 'pdf_url' - 'ultima_aprovacao_por')
               IS NOT DISTINCT FROM
               (to_jsonb(NEW) - 'updated_at' - 'pdf_url' - 'ultima_aprovacao_por') THEN
            IF OLD.pdf_url IS DISTINCT FROM NEW.pdf_url THEN
                UPDATE public.contrato_historico h
                SET snapshot = to_jsonb(NEW)
                WHERE h.contrato_id = NEW.id
                  AND h.versao = (
                      SELECT MAX(latest.versao)
                      FROM public.contrato_historico latest
                      WHERE latest.contrato_id = NEW.id
                  );
            END IF;
            RETURN NEW;
        END IF;
    END IF;

    SELECT COALESCE(MAX(h.versao), 0)
    INTO next_version
    FROM public.contrato_historico h
    WHERE h.contrato_id = NEW.id;

    IF TG_OP = 'UPDATE' THEN
        IF next_version = 0 THEN
            SELECT to_jsonb(c)
            INTO old_client_data
            FROM public.clientes c
            WHERE c.id = OLD.cliente_id;

            INSERT INTO public.contrato_historico (
                contrato_id,
                cliente_id,
                numero_contrato,
                versao,
                evento,
                status,
                motivo,
                snapshot,
                cliente_snapshot,
                alterado_por,
                aprovado_por
            )
            VALUES (
                OLD.id,
                OLD.cliente_id,
                OLD.numero_contrato,
                1,
                'versao_inicial',
                OLD.status,
                OLD.motivo_status,
                to_jsonb(OLD),
                old_client_data,
                NULL,
                NULL
            );

            next_version := 1;
        END IF;
    END IF;

    next_version := next_version + 1;

    SELECT to_jsonb(c)
    INTO client_data
    FROM public.clientes c
    WHERE c.id = NEW.cliente_id;

    IF TG_OP = 'INSERT' THEN
        version_event := 'criacao';
    ELSIF OLD.status IS DISTINCT FROM NEW.status THEN
        version_event := 'alteracao_status';
    ELSE
        version_event := 'alteracao';
    END IF;

    INSERT INTO public.contrato_historico (
        contrato_id,
        cliente_id,
        numero_contrato,
        versao,
        evento,
        status,
        motivo,
        snapshot,
        cliente_snapshot,
        alterado_por,
        aprovado_por
    )
    VALUES (
        NEW.id,
        NEW.cliente_id,
        NEW.numero_contrato,
        next_version,
        version_event,
        NEW.status,
        NEW.motivo_status,
        to_jsonb(NEW),
        client_data,
        auth.uid(),
        NEW.ultima_aprovacao_por
    );

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_single_active_contract ON public.contratos;
CREATE TRIGGER trg_enforce_single_active_contract
BEFORE INSERT OR UPDATE
ON public.contratos
FOR EACH ROW
EXECUTE FUNCTION public.enforce_single_active_contract();

DROP TRIGGER IF EXISTS trg_record_contract_version ON public.contratos;
CREATE TRIGGER trg_record_contract_version
AFTER INSERT OR UPDATE
ON public.contratos
FOR EACH ROW
EXECUTE FUNCTION public.record_contract_version();

ALTER TABLE public.contrato_historico ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins and contract creators can read contract history"
    ON public.contrato_historico;
CREATE POLICY "Admins and contract creators can read contract history"
ON public.contrato_historico
FOR SELECT
TO authenticated
USING (
    COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') IN (
        'super_admin', 'administrador', 'gerente'
    )
    OR snapshot ->> 'user_id' = auth.uid()::text
);

REVOKE ALL ON public.contrato_historico FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.contrato_historico TO authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
