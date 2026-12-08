BEGIN;

ALTER TABLE public.produtos
ADD COLUMN IF NOT EXISTS valor_padrao_compra numeric(15,2);

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'empresa'
          AND column_name = 'valor_padrao_compra'
    ) THEN
        EXECUTE $sql$
            UPDATE public.produtos AS produto
            SET valor_padrao_compra = (
                SELECT empresa.valor_padrao_compra
                FROM public.empresa AS empresa
                LIMIT 1
            )
            WHERE produto.valor_padrao_compra IS NULL
        $sql$;
    END IF;
END $$;

UPDATE public.produtos
SET valor_padrao_compra = 1.00
WHERE valor_padrao_compra IS NULL;

ALTER TABLE public.produtos
    ALTER COLUMN valor_padrao_compra SET DEFAULT 1.00,
    ALTER COLUMN valor_padrao_compra SET NOT NULL;

COMMENT ON COLUMN public.produtos.valor_padrao_compra IS
    'Valor de compra por kg sugerido para novas coletas do produto.';

ALTER TABLE public.empresa
DROP COLUMN IF EXISTS valor_padrao_compra;

COMMIT;
