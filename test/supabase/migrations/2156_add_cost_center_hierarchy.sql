-- Data de criacao: 2026-12-03
-- Apply only after confirming the target is Homologacao and a restorable backup exists.
BEGIN;

DO $$
BEGIN
    IF to_regclass('public.centro_custos') IS NULL
       OR to_regclass('public.credito_debito') IS NULL THEN
        RAISE EXCEPTION 'Pre-requisito ausente: public.centro_custos e public.credito_debito';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'centro_custos'
          AND column_name = 'id'
          AND data_type = 'uuid'
    ) OR NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'centro_custos'
          AND column_name = 'nome'
    ) THEN
        RAISE EXCEPTION 'Esquema incompatível: public.centro_custos precisa de id UUID e nome';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'credito_debito'
          AND column_name = 'id'
          AND data_type = 'uuid'
    ) OR NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'credito_debito'
          AND column_name = 'cost_center'
          AND data_type = 'text'
    ) THEN
        RAISE EXCEPTION 'Esquema incompatível: public.credito_debito precisa de id UUID e cost_center TEXT';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'centro_custos'
          AND column_name = 'parent_id'
          AND data_type <> 'uuid'
    ) OR EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'credito_debito'
          AND column_name = 'centro_custo_id'
          AND data_type <> 'uuid'
    ) THEN
        RAISE EXCEPTION 'Esquema incompatível: os vinculos hierarquicos devem ser UUID';
    END IF;
END;
$$;

ALTER TABLE public.centro_custos
    ADD COLUMN IF NOT EXISTS parent_id uuid;

ALTER TABLE public.credito_debito
    ADD COLUMN IF NOT EXISTS centro_custo_id uuid;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.centro_custos'::regclass
          AND conname = 'centro_custos_parent_id_fkey'
    ) THEN
        ALTER TABLE public.centro_custos
            ADD CONSTRAINT centro_custos_parent_id_fkey
            FOREIGN KEY (parent_id)
            REFERENCES public.centro_custos(id)
            ON DELETE RESTRICT;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.credito_debito'::regclass
          AND conname = 'credito_debito_centro_custo_id_fkey'
    ) THEN
        ALTER TABLE public.credito_debito
            ADD CONSTRAINT credito_debito_centro_custo_id_fkey
            FOREIGN KEY (centro_custo_id)
            REFERENCES public.centro_custos(id)
            ON DELETE RESTRICT;
    END IF;
END;
$$;

WITH unique_centers AS (
    SELECT
        lower(btrim(nome)) AS normalized_name,
        (array_agg(id))[1] AS id
    FROM public.centro_custos
    WHERE nome IS NOT NULL
      AND btrim(nome) <> ''
    GROUP BY lower(btrim(nome))
    HAVING count(*) = 1
)
UPDATE public.credito_debito cd
SET centro_custo_id = uc.id
FROM unique_centers uc
WHERE cd.centro_custo_id IS NULL
  AND cd.cost_center IS NOT NULL
  AND lower(btrim(cd.cost_center)) = uc.normalized_name;

CREATE OR REPLACE FUNCTION public.validate_centro_custo_hierarchy()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
    v_ancestor_depth integer := 0;
    v_subtree_depth integer := 1;
    v_cycle_found boolean := false;
BEGIN
    IF NEW.id IS NULL THEN
        RAISE EXCEPTION 'O centro de custo precisa ter ID antes de definir a hierarquia.'
            USING ERRCODE = '23502';
    END IF;

    IF NEW.parent_id IS NOT NULL THEN
        WITH RECURSIVE ancestors(id, parent_id, depth, path) AS (
            SELECT cc.id, cc.parent_id, 1, ARRAY[cc.id]
            FROM public.centro_custos cc
            WHERE cc.id = NEW.parent_id

            UNION ALL

            SELECT cc.id, cc.parent_id, a.depth + 1, a.path || cc.id
            FROM public.centro_custos cc
            INNER JOIN ancestors a ON cc.id = a.parent_id
            WHERE NOT cc.id = ANY(a.path)
        )
        SELECT COALESCE(MAX(depth), 0), COALESCE(bool_or(id = NEW.id), false)
        INTO v_ancestor_depth, v_cycle_found
        FROM ancestors;

        IF v_cycle_found OR NEW.parent_id = NEW.id THEN
            RAISE EXCEPTION 'A hierarquia de centros de custo nao pode conter ciclos.'
                USING ERRCODE = '23514';
        END IF;
    END IF;

    WITH RECURSIVE descendants(id, depth, path) AS (
        SELECT NEW.id, 1, ARRAY[NEW.id]

        UNION ALL

        SELECT cc.id, d.depth + 1, d.path || cc.id
        FROM public.centro_custos cc
        INNER JOIN descendants d ON cc.parent_id = d.id
        WHERE NOT cc.id = ANY(d.path)
    )
    SELECT COALESCE(MAX(depth), 1)
    INTO v_subtree_depth
    FROM descendants;

    IF v_ancestor_depth + v_subtree_depth > 3 THEN
        RAISE EXCEPTION 'A hierarquia de centros de custo permite no maximo tres niveis.'
            USING ERRCODE = '23514';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_centro_custo_hierarchy ON public.centro_custos;

CREATE TRIGGER trg_validate_centro_custo_hierarchy
BEFORE INSERT OR UPDATE OF parent_id ON public.centro_custos
FOR EACH ROW
EXECUTE FUNCTION public.validate_centro_custo_hierarchy();

CREATE OR REPLACE FUNCTION public.prevent_centro_custo_delete_with_movements()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM public.credito_debito cd
        WHERE cd.centro_custo_id = OLD.id
           OR lower(btrim(cd.cost_center)) = lower(btrim(OLD.nome))
    ) THEN
        RAISE EXCEPTION 'Nao e possivel excluir um centro de custo com lancamentos financeiros vinculados.'
            USING ERRCODE = '23503';
    END IF;

    RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_centro_custo_delete_with_movements ON public.centro_custos;

CREATE TRIGGER trg_prevent_centro_custo_delete_with_movements
BEFORE DELETE ON public.centro_custos
FOR EACH ROW
EXECUTE FUNCTION public.prevent_centro_custo_delete_with_movements();

COMMENT ON COLUMN public.centro_custos.parent_id IS
    'Centro de custo pai; NULL identifica um centro de nivel principal.';
COMMENT ON COLUMN public.credito_debito.centro_custo_id IS
    'Vinculo relacional com centro_custos; cost_center TEXT e mantido para compatibilidade historica.';

COMMIT;
