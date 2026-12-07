-- Apply only after confirming the target is Homologacao and a restorable backup exists.
BEGIN;

DO $$
BEGIN
    IF to_regclass('public.contratos') IS NULL
       OR to_regclass('public.coletas') IS NULL
       OR to_regclass('public.clientes') IS NULL
       OR to_regclass('public.empresa') IS NULL
       OR to_regclass('public.rotas') IS NULL
       OR to_regclass('public.rota_clientes') IS NULL THEN
        RAISE EXCEPTION 'Pre-requisito ausente: contratos, coletas, clientes, empresa, rotas ou rota_clientes';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'contratos' AND column_name = 'cliente_id'
    ) OR NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'contratos' AND column_name = 'status'
    ) OR NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'contratos' AND column_name = 'data_inicio' AND data_type = 'date'
    ) OR NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'contratos' AND column_name = 'data_fim' AND data_type = 'date'
    ) THEN
        RAISE EXCEPTION 'Esquema incompatível: contratos precisa de cliente_id, status, data_inicio DATE e data_fim DATE';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'coletas' AND column_name = 'cliente_id'
    ) OR NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'coletas'
          AND column_name = 'data_coleta' AND data_type = 'timestamp with time zone'
    ) OR NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'empresa' AND column_name = 'timezone'
    ) THEN
        RAISE EXCEPTION 'Esquema incompatível: coletas precisa de cliente_id e data_coleta TIMESTAMPTZ; empresa precisa de timezone';
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'empresa'
          AND column_name = 'timezone'
          AND data_type NOT IN ('text', 'character varying', 'character')
    ) THEN
        RAISE EXCEPTION 'Esquema incompatível: empresa.timezone deve ser texto';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clientes' AND column_name = 'id'
    ) OR NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clientes' AND column_name = 'nome_fantasia'
    ) OR NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clientes' AND column_name = 'razao_social'
    ) OR NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clientes' AND column_name = 'cnpj_cpf'
    ) OR NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clientes' AND column_name = 'telefone'
    ) OR NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clientes' AND column_name = 'email'
    ) OR NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clientes' AND column_name = 'endereco'
    ) OR NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clientes' AND column_name = 'municipio'
    ) OR NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clientes' AND column_name = 'estado'
    ) THEN
        RAISE EXCEPTION 'Esquema incompatível: public.clientes nao possui todas as colunas da RPC de contratos ativos';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'rotas'
          AND column_name = 'id' AND data_type = 'uuid'
    ) OR NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'rotas'
          AND column_name = 'data_planejada' AND data_type = 'date'
    ) OR NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'rota_clientes' AND column_name = 'rota_id'
    ) OR NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'rota_clientes' AND column_name = 'cliente_id'
    ) THEN
        RAISE EXCEPTION 'Esquema incompatível: rotas e rota_clientes nao possuem os campos esperados';
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_clientes_com_contratos_ativos()
RETURNS TABLE (
    id uuid,
    nome_fantasia text,
    razao_social text,
    cnpj_cpf text,
    telefone text,
    email text,
    endereco text,
    municipio text,
    estado text,
    contrato_id uuid,
    contrato_status text,
    tipo_coleta text,
    valor_coleta numeric,
    fator_troca numeric,
    usa_recipiente boolean,
    qtd_recipiente integer,
    data_fim date
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    v_timezone text;
    v_today date;
BEGIN
    SELECT COALESCE(NULLIF(btrim(e.timezone), ''), 'America/Sao_Paulo')
    INTO v_timezone
    FROM public.empresa e
    LIMIT 1;

    v_timezone := COALESCE(v_timezone, 'America/Sao_Paulo');
    v_today := (now() AT TIME ZONE v_timezone)::date;

    RETURN QUERY
    WITH latest_contracts AS (
        SELECT DISTINCT ON (c.cliente_id)
            c.id,
            c.cliente_id,
            c.status,
            c.tipo_coleta,
            c.valor_coleta,
            c.fator_troca,
            c.usa_recipiente,
            c.qtd_recipiente,
            c.data_fim
        FROM public.contratos c
        WHERE c.status::text = 'Ativo'
          AND c.data_inicio <= v_today
          AND c.data_fim >= v_today
        ORDER BY c.cliente_id, c.data_fim DESC
    )
    SELECT
        cli.id,
        cli.nome_fantasia,
        cli.razao_social,
        cli.cnpj_cpf,
        cli.telefone,
        cli.email,
        cli.endereco,
        cli.municipio,
        cli.estado,
        lc.id,
        lc.status::text,
        lc.tipo_coleta,
        lc.valor_coleta,
        lc.fator_troca,
        lc.usa_recipiente,
        lc.qtd_recipiente,
        lc.data_fim
    FROM public.clientes cli
    INNER JOIN latest_contracts lc ON lc.cliente_id = cli.id
    ORDER BY cli.nome_fantasia, cli.razao_social;
END;
$$;

CREATE OR REPLACE FUNCTION public.require_active_contract_for_coleta()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    v_timezone text;
    v_operation_date date;
BEGIN
    IF TG_OP = 'UPDATE'
       AND NEW.cliente_id IS NOT DISTINCT FROM OLD.cliente_id
       AND NEW.data_coleta IS NOT DISTINCT FROM OLD.data_coleta THEN
        RETURN NEW;
    END IF;

    SELECT COALESCE(NULLIF(btrim(e.timezone), ''), 'America/Sao_Paulo')
    INTO v_timezone
    FROM public.empresa e
    LIMIT 1;

    v_timezone := COALESCE(v_timezone, 'America/Sao_Paulo');
    v_operation_date := (NEW.data_coleta AT TIME ZONE v_timezone)::date;

    IF NOT EXISTS (
        SELECT 1
        FROM public.contratos c
        WHERE c.cliente_id = NEW.cliente_id
          AND c.status::text = 'Ativo'
          AND c.data_inicio <= v_operation_date
          AND c.data_fim >= v_operation_date
    ) THEN
        RAISE EXCEPTION 'A coleta exige contrato ativo e vigente na data da operacao.'
            USING ERRCODE = '23514';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_require_active_contract_for_coleta ON public.coletas;

CREATE TRIGGER trg_require_active_contract_for_coleta
BEFORE INSERT OR UPDATE OF cliente_id, data_coleta
ON public.coletas
FOR EACH ROW
EXECUTE FUNCTION public.require_active_contract_for_coleta();

CREATE OR REPLACE FUNCTION public.require_active_contract_for_rota_cliente()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    v_data_planejada date;
BEGIN
    IF TG_OP = 'UPDATE'
       AND NEW.rota_id IS NOT DISTINCT FROM OLD.rota_id
       AND NEW.cliente_id IS NOT DISTINCT FROM OLD.cliente_id THEN
        RETURN NEW;
    END IF;

    SELECT r.data_planejada
    INTO v_data_planejada
    FROM public.rotas r
    WHERE r.id = NEW.rota_id;

    IF v_data_planejada IS NULL THEN
        RAISE EXCEPTION 'Rota inexistente ou sem data planejada.'
            USING ERRCODE = '23503';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.contratos c
        WHERE c.cliente_id = NEW.cliente_id
          AND c.status::text = 'Ativo'
          AND c.data_inicio <= v_data_planejada
          AND c.data_fim >= v_data_planejada
    ) THEN
        RAISE EXCEPTION 'A agenda exige contrato ativo e vigente na data planejada.'
            USING ERRCODE = '23514';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_require_active_contract_for_rota_cliente ON public.rota_clientes;

CREATE TRIGGER trg_require_active_contract_for_rota_cliente
BEFORE INSERT OR UPDATE OF rota_id, cliente_id
ON public.rota_clientes
FOR EACH ROW
EXECUTE FUNCTION public.require_active_contract_for_rota_cliente();

COMMIT;
