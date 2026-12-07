-- Data de criacao: 2026-12-04
-- Apply after 2149_create_role_menu_permissions.sql,
-- 2150_add_actions_to_permissions.sql, 2156_add_cost_center_hierarchy.sql,
-- and 2164_cost_centers_two_level_groups.sql in Homologacao.
-- Authorization uses the trusted role in JWT app_metadata, not public.profiles.
-- Groups are derived from the text before the first " - "; item names are
-- the remaining text. Existing center IDs and financial text snapshots remain.
BEGIN;

DO $$
DECLARE
    missing_relations text;
BEGIN
    SELECT string_agg(required.relation_name, ', ' ORDER BY required.relation_name)
    INTO missing_relations
    FROM (
        VALUES
            ('public.centro_custos'),
            ('public.credito_debito'),
            ('public.role_menu_permissions')
    ) AS required(relation_name)
    WHERE to_regclass(required.relation_name) IS NULL;

    IF missing_relations IS NOT NULL THEN
        RAISE EXCEPTION 'Pre-requisito ausente: relacao(oes) % nao encontrada(s).', missing_relations
            USING HINT = 'Aplique primeiro as migrations-base que criam essas relacoes. role_menu_permissions e criada por 2149_create_role_menu_permissions.sql.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'centro_custos'
          AND column_name = 'nome_local'
    ) OR NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'centro_custos'
          AND column_name = 'codigo_nivel'
    ) OR NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'credito_debito'
          AND column_name = 'centro_custo_id'
    ) THEN
        RAISE EXCEPTION 'Pre-requisito ausente: aplique primeiro 2164_cost_centers_two_level_groups.sql.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'centro_custos'
          AND column_name = 'user_id'
          AND data_type = 'uuid'
    ) THEN
        RAISE EXCEPTION 'Esquema incompativel: public.centro_custos precisa da coluna user_id UUID.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'role_menu_permissions'
          AND column_name = 'can_create'
    ) OR NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'role_menu_permissions'
          AND column_name = 'can_edit'
    ) OR NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'role_menu_permissions'
          AND column_name = 'can_delete'
    ) THEN
        RAISE EXCEPTION 'Pre-requisito ausente: aplique a migration 2150_add_actions_to_permissions.sql.';
    END IF;
END;
$$;

LOCK TABLE public.centro_custos IN SHARE ROW EXCLUSIVE MODE;

CREATE TEMP TABLE migration_cost_center_items ON COMMIT DROP AS
SELECT
    center.id,
    lower(
        CASE
            WHEN upper(btrim(split_part(center.nome, ' - ', 1))) IN
                 ('ADMINISTRATIVA', 'ADMINISTRATIVO', 'ADMINISTRAÇÃO', 'ADMINISTRACAO')
                THEN 'ADMINISTRATIVA'
            ELSE upper(btrim(split_part(center.nome, ' - ', 1)))
        END
    ) AS group_key,
    CASE
        WHEN upper(btrim(split_part(center.nome, ' - ', 1))) IN
             ('ADMINISTRATIVA', 'ADMINISTRATIVO', 'ADMINISTRAÇÃO', 'ADMINISTRACAO')
            THEN 'ADMINISTRATIVA'
        ELSE upper(btrim(split_part(center.nome, ' - ', 1)))
    END AS group_name,
    btrim(substring(center.nome FROM length(split_part(center.nome, ' - ', 1)) + 4)) AS item_name,
    center.user_id,
    center.codigo::text AS legacy_code
FROM public.centro_custos center
WHERE center.parent_id IS NULL
  AND position(' - ' IN center.nome) > 0
  AND btrim(substring(center.nome FROM length(split_part(center.nome, ' - ', 1)) + 4)) <> '';

CREATE TEMP TABLE migration_cost_center_groups ON COMMIT DROP AS
SELECT DISTINCT group_key, group_name, NULL::uuid AS parent_id
FROM migration_cost_center_items;

WITH existing_groups AS (
    SELECT
        group_map.group_key,
        center.id,
        row_number() OVER (
            PARTITION BY group_map.group_key
            ORDER BY
                CASE
                    WHEN lower(btrim(COALESCE(center.nome_local, center.nome))) = group_map.group_key THEN 0
                    ELSE 1
                END,
                center.codigo_nivel,
                center.id
        ) AS match_number
    FROM migration_cost_center_groups group_map
    INNER JOIN public.centro_custos center
        ON center.parent_id IS NULL
       AND (
           lower(btrim(COALESCE(center.nome_local, center.nome))) = group_map.group_key
           OR (
               group_map.group_name = 'ADMINISTRATIVA'
               AND lower(btrim(COALESCE(center.nome_local, center.nome)))
                   IN ('administração', 'administracao')
           )
       )
    WHERE group_map.parent_id IS NULL
)
UPDATE migration_cost_center_groups group_map
SET parent_id = existing_groups.id
FROM existing_groups
WHERE group_map.group_key = existing_groups.group_key
  AND existing_groups.match_number = 1;

UPDATE public.centro_custos existing
SET nome = group_map.group_name,
    nome_local = group_map.group_name
FROM migration_cost_center_groups group_map
WHERE existing.id = group_map.parent_id
  AND group_map.group_name = 'ADMINISTRATIVA'
  AND lower(btrim(COALESCE(existing.nome_local, existing.nome)))
      IN ('administração', 'administracao');

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM migration_cost_center_groups group_map
        WHERE group_map.parent_id IS NULL
          AND NOT EXISTS (
              SELECT 1
              FROM migration_cost_center_items items
              WHERE items.group_key = group_map.group_key
                AND items.user_id IS NOT NULL
          )
    ) THEN
        RAISE EXCEPTION 'Nao foi possivel identificar user_id para criar um grupo principal.';
    END IF;
END;
$$;

WITH inserted_groups AS (
    INSERT INTO public.centro_custos (nome, nome_local, user_id)
    SELECT
        group_map.group_name,
        group_map.group_name,
        (
            SELECT items.user_id
            FROM migration_cost_center_items items
            WHERE items.group_key = group_map.group_key
              AND items.user_id IS NOT NULL
            ORDER BY
                CASE WHEN items.legacy_code ~ '^[0-9]+$' THEN items.legacy_code::bigint END NULLS LAST,
                items.legacy_code,
                items.id
            LIMIT 1
        )
    FROM migration_cost_center_groups group_map
    WHERE group_map.parent_id IS NULL
    RETURNING id, nome
)
UPDATE migration_cost_center_groups group_map
SET parent_id = inserted_groups.id
FROM inserted_groups
WHERE lower(btrim(group_map.group_name)) = lower(btrim(inserted_groups.nome));

DROP INDEX IF EXISTS public.centro_custos_root_codigo_nivel_key;
DROP INDEX IF EXISTS public.centro_custos_child_codigo_nivel_key;
DROP TRIGGER IF EXISTS trg_assign_centro_custo_level_code ON public.centro_custos;

UPDATE public.centro_custos center
SET parent_id = group_map.parent_id,
    nome_local = items.item_name
FROM migration_cost_center_items items
INNER JOIN migration_cost_center_groups group_map ON group_map.group_key = items.group_key
WHERE center.id = items.id
  AND center.parent_id IS NULL;

WITH numbered_groups AS (
    SELECT
        id,
        row_number() OVER (
            ORDER BY lower(btrim(COALESCE(nome_local, nome))), nome, id
        ) AS local_code
    FROM public.centro_custos
    WHERE parent_id IS NULL
)
UPDATE public.centro_custos center
SET codigo_nivel = numbered_groups.local_code
FROM numbered_groups
WHERE center.id = numbered_groups.id;

WITH numbered_items AS (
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
    WHERE parent_id IS NOT NULL
)
UPDATE public.centro_custos center
SET codigo_nivel = numbered_items.local_code
FROM numbered_items
WHERE center.id = numbered_items.id;

CREATE UNIQUE INDEX centro_custos_root_codigo_nivel_key
    ON public.centro_custos (codigo_nivel)
    WHERE parent_id IS NULL;

CREATE UNIQUE INDEX centro_custos_child_codigo_nivel_key
    ON public.centro_custos (parent_id, codigo_nivel)
    WHERE parent_id IS NOT NULL;

CREATE TRIGGER trg_assign_centro_custo_level_code
BEFORE INSERT OR UPDATE OF parent_id, codigo_nivel, nome_local ON public.centro_custos
FOR EACH ROW
EXECUTE FUNCTION public.assign_centro_custo_level_code();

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
SET centro_custo_id = unique_centers.id
FROM unique_centers
WHERE cd.centro_custo_id IS NULL
  AND cd.cost_center IS NOT NULL
  AND lower(btrim(cd.cost_center)) = unique_centers.normalized_name;

ALTER TABLE public.centro_custos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS centro_custos_permission_select ON public.centro_custos;
CREATE POLICY centro_custos_permission_select
ON public.centro_custos
FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.role_menu_permissions permission
        WHERE permission.role::text = (auth.jwt() -> 'app_metadata' ->> 'role')
          AND permission.menu_key = 'financeiro_centros_custo'
          AND permission.can_view IS TRUE
    )
);

DROP POLICY IF EXISTS centro_custos_permission_insert ON public.centro_custos;
CREATE POLICY centro_custos_permission_insert
ON public.centro_custos
FOR INSERT TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.role_menu_permissions permission
        WHERE permission.role::text = (auth.jwt() -> 'app_metadata' ->> 'role')
          AND permission.menu_key = 'financeiro_centros_custo'
          AND permission.can_view IS TRUE
          AND permission.can_create IS TRUE
    )
    AND user_id = auth.uid()
);

DROP POLICY IF EXISTS centro_custos_permission_update ON public.centro_custos;
CREATE POLICY centro_custos_permission_update
ON public.centro_custos
FOR UPDATE TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.role_menu_permissions permission
        WHERE permission.role::text = (auth.jwt() -> 'app_metadata' ->> 'role')
          AND permission.menu_key = 'financeiro_centros_custo'
          AND permission.can_view IS TRUE
          AND permission.can_edit IS TRUE
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.role_menu_permissions permission
        WHERE permission.role::text = (auth.jwt() -> 'app_metadata' ->> 'role')
          AND permission.menu_key = 'financeiro_centros_custo'
          AND permission.can_view IS TRUE
          AND permission.can_edit IS TRUE
    )
);

DROP POLICY IF EXISTS centro_custos_permission_delete ON public.centro_custos;
CREATE POLICY centro_custos_permission_delete
ON public.centro_custos
FOR DELETE TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.role_menu_permissions permission
        WHERE permission.role::text = (auth.jwt() -> 'app_metadata' ->> 'role')
          AND permission.menu_key = 'financeiro_centros_custo'
          AND permission.can_view IS TRUE
          AND permission.can_delete IS TRUE
    )
);

COMMIT;
