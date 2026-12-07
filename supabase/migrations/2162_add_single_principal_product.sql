BEGIN;

ALTER TABLE public.produtos
ADD COLUMN IF NOT EXISTS principal boolean NOT NULL DEFAULT false;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM public.produtos
        WHERE codigo = 'PROD-000001'
    ) THEN
        RAISE EXCEPTION 'Produto PROD-000001 não encontrado para definir como principal.';
    END IF;
END $$;

UPDATE public.produtos
SET principal = false
WHERE principal IS TRUE;

UPDATE public.produtos
SET principal = true
WHERE codigo = 'PROD-000001';

CREATE UNIQUE INDEX IF NOT EXISTS produtos_single_principal_idx
ON public.produtos (principal)
WHERE principal IS TRUE;

CREATE OR REPLACE FUNCTION public.set_single_principal_product()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
    IF NEW.principal IS TRUE THEN
        UPDATE public.produtos
        SET principal = false
        WHERE id <> NEW.id
          AND principal IS TRUE;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_set_single_principal_product ON public.produtos;

CREATE TRIGGER trg_set_single_principal_product
BEFORE INSERT OR UPDATE OF principal
ON public.produtos
FOR EACH ROW
EXECUTE FUNCTION public.set_single_principal_product();

COMMENT ON COLUMN public.produtos.principal IS
    'Indica o produto principal do sistema; somente um produto pode ser marcado.';

COMMIT;
