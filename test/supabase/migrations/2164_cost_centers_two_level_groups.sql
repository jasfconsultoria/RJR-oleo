-- Data de criacao: 2026-12-04
-- Apply after 2156_add_cost_center_hierarchy.sql and only after confirming
-- the target is Homologacao and a restorable backup exists.
BEGIN;

DO $$
BEGIN
    IF to_regclass('public.centro_custos') IS NULL
       OR to_regclass('public.credito_debito') IS NULL THEN
        RAISE EXCEPTION 'Pre-requisito ausente: aplique primeiro 2156_add_cost_center_hierarchy.sql';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'centro_custos'
          AND column_name = 'parent_id'
          AND data_type = 'uuid'
    ) THEN
        RAISE EXCEPTION 'Pre-requisito ausente: aplique primeiro 2156_add_cost_center_hierarchy.sql';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'credito_debito'
          AND column_name = 'centro_custo_id'
          AND data_type = 'uuid'
    ) THEN
        RAISE EXCEPTION 'Pre-requisito ausente: public.credito_debito.centro_custo_id';
    END IF;
END;
$$;

ALTER TABLE public.centro_custos
    ADD COLUMN IF NOT EXISTS codigo_nivel integer,
    ADD COLUMN IF NOT EXISTS nome_local text;

WITH prefix_matches AS (
    SELECT child.id AS child_id, parent.id AS parent_id
    FROM public.centro_custos child
    INNER JOIN public.centro_custos parent
        ON lower(btrim(parent.nome)) = lower(btrim(split_part(child.nome, ' - ', 1)))
    WHERE child.parent_id IS NULL
      AND parent.parent_id IS NULL
      AND child.id <> parent.id
      AND child.nome LIKE '% - %'
), unique_matches AS (
    SELECT child_id, min(parent_id::text)::uuid AS parent_id
    FROM prefix_matches
    GROUP BY child_id
    HAVING count(*) = 1
)
UPDATE public.centro_custos child
SET parent_id = unique_matches.parent_id
FROM unique_matches
WHERE child.id = unique_matches.child_id;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM public.centro_custos child
        INNER JOIN public.centro_custos parent ON parent.id = child.parent_id
        WHERE parent.parent_id IS NOT NULL
    ) THEN
        RAISE EXCEPTION 'Existem centros com mais de dois niveis. Reorganize-os antes de aplicar esta migration.';
    END IF;
END;
$$;

UPDATE public.centro_custos center
SET nome_local = CASE
    WHEN center.parent_id IS NULL THEN COALESCE(NULLIF(btrim(center.nome_local), ''), center.nome)
    WHEN center.nome_local IS NOT NULL AND btrim(center.nome_local) <> '' THEN center.nome_local
    WHEN lower(btrim(split_part(center.nome, ' - ', 1))) = lower(btrim(parent.nome))
        THEN btrim(substring(center.nome FROM length(split_part(center.nome, ' - ', 1)) + 4))
    ELSE center.nome
END
FROM public.centro_custos parent
WHERE center.parent_id = parent.id;

UPDATE public.centro_custos
SET nome_local = COALESCE(NULLIF(btrim(nome_local), ''), nome)
WHERE parent_id IS NULL;

WITH numbered_centers AS (
    SELECT
        id,
        row_number() OVER (
            PARTITION BY parent_id
            ORDER BY
                CASE WHEN codigo::text ~ '^[0-9]+$' THEN codigo::text::bigint END NULLS LAST,
                codigo::text NULLS LAST,
                nome,
                id
        ) AS local_code
    FROM public.centro_custos
)
UPDATE public.centro_custos center
SET codigo_nivel = numbered_centers.local_code
FROM numbered_centers
WHERE center.id = numbered_centers.id
  AND center.codigo_nivel IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS centro_custos_root_codigo_nivel_key
    ON public.centro_custos (codigo_nivel)
    WHERE parent_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS centro_custos_child_codigo_nivel_key
    ON public.centro_custos (parent_id, codigo_nivel)
    WHERE parent_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.validate_centro_custo_hierarchy()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    v_parent_id uuid;
BEGIN
    IF NEW.parent_id IS NOT NULL THEN
        SELECT parent_id
        INTO v_parent_id
        FROM public.centro_custos
        WHERE id = NEW.parent_id
        FOR UPDATE;

        IF NEW.parent_id = NEW.id OR v_parent_id IS NOT NULL THEN
            RAISE EXCEPTION 'Centros de custo permitem somente grupo e item (dois niveis).'
                USING ERRCODE = '23514';
        END IF;

        IF EXISTS (
            SELECT 1
            FROM public.centro_custos child
            WHERE child.parent_id = NEW.id
              AND child.id <> NEW.id
        ) THEN
            RAISE EXCEPTION 'Um grupo que possui itens nao pode ser convertido em item.'
                USING ERRCODE = '23514';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.assign_centro_custo_level_code()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND NEW.parent_id IS DISTINCT FROM OLD.parent_id THEN
        NEW.codigo_nivel := NULL;
    END IF;

    NEW.nome_local := COALESCE(NULLIF(btrim(NEW.nome_local), ''), NEW.nome);

    IF NEW.codigo_nivel IS NULL THEN
        PERFORM pg_advisory_xact_lock(
            hashtext('centro_custos_codigo_nivel'),
            hashtext(COALESCE(NEW.parent_id::text, 'root'))
        );

        SELECT COALESCE(MAX(codigo_nivel), 0) + 1
        INTO NEW.codigo_nivel
        FROM public.centro_custos
        WHERE parent_id IS NOT DISTINCT FROM NEW.parent_id
          AND id IS DISTINCT FROM NEW.id;
    END IF;

    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_centro_custo_child_names()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
    IF NEW.parent_id IS NULL
       AND (NEW.nome IS DISTINCT FROM OLD.nome OR NEW.nome_local IS DISTINCT FROM OLD.nome_local) THEN
        UPDATE public.centro_custos child
        SET nome = COALESCE(NULLIF(btrim(NEW.nome_local), ''), NEW.nome)
            || ' - ' || COALESCE(NULLIF(btrim(child.nome_local), ''), child.nome)
        WHERE child.parent_id = NEW.id;
    END IF;

    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_credito_debito_cost_center_id()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
    v_match_count bigint;
    v_center_id uuid;
BEGIN
    IF TG_OP = 'UPDATE'
       AND NEW.cost_center IS DISTINCT FROM OLD.cost_center
       AND NEW.centro_custo_id IS NOT DISTINCT FROM OLD.centro_custo_id THEN
        NEW.centro_custo_id := NULL;
    END IF;

    IF NEW.centro_custo_id IS NOT NULL
       OR NEW.cost_center IS NULL
       OR btrim(NEW.cost_center) = '' THEN
        RETURN NEW;
    END IF;

    SELECT count(*), min(id::text)::uuid
    INTO v_match_count, v_center_id
    FROM public.centro_custos
    WHERE lower(btrim(nome)) = lower(btrim(NEW.cost_center));

    IF v_match_count = 1 THEN
        NEW.centro_custo_id := v_center_id;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_centro_custo_hierarchy ON public.centro_custos;
CREATE TRIGGER trg_validate_centro_custo_hierarchy
BEFORE INSERT OR UPDATE OF parent_id ON public.centro_custos
FOR EACH ROW
EXECUTE FUNCTION public.validate_centro_custo_hierarchy();

DROP TRIGGER IF EXISTS trg_assign_centro_custo_level_code ON public.centro_custos;
CREATE TRIGGER trg_assign_centro_custo_level_code
BEFORE INSERT OR UPDATE OF parent_id, codigo_nivel, nome_local ON public.centro_custos
FOR EACH ROW
EXECUTE FUNCTION public.assign_centro_custo_level_code();

DROP TRIGGER IF EXISTS trg_sync_centro_custo_child_names ON public.centro_custos;
CREATE TRIGGER trg_sync_centro_custo_child_names
AFTER UPDATE OF nome, nome_local ON public.centro_custos
FOR EACH ROW
EXECUTE FUNCTION public.sync_centro_custo_child_names();

DROP TRIGGER IF EXISTS trg_sync_credito_debito_cost_center_id ON public.credito_debito;
CREATE TRIGGER trg_sync_credito_debito_cost_center_id
BEFORE INSERT OR UPDATE OF cost_center, centro_custo_id ON public.credito_debito
FOR EACH ROW
EXECUTE FUNCTION public.sync_credito_debito_cost_center_id();

COMMENT ON COLUMN public.centro_custos.parent_id IS
    'Grupo pai; NULL identifica um grupo principal. A hierarquia permite dois niveis.';
COMMENT ON COLUMN public.centro_custos.codigo_nivel IS
    'Codigo sequencial do centro dentro do seu nivel ou grupo.';
COMMENT ON COLUMN public.centro_custos.nome_local IS
    'Nome do grupo ou nome local do item; nome mantem o texto historico completo.';

COMMIT;
