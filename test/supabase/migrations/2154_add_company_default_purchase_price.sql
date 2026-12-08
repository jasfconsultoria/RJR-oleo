-- Apply only after confirming the target is Homologacao and a restorable backup exists.
BEGIN;

DO $$
DECLARE
    v_data_type text;
BEGIN
    IF to_regclass('public.empresa') IS NULL THEN
        RAISE EXCEPTION 'Pre-requisito ausente: public.empresa';
    END IF;

    SELECT data_type
    INTO v_data_type
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'empresa'
      AND column_name = 'valor_padrao_compra';

    IF FOUND AND v_data_type <> 'numeric' THEN
        RAISE EXCEPTION 'public.empresa.valor_padrao_compra existe com tipo incompatível: %', v_data_type;
    END IF;
END;
$$;

ALTER TABLE public.empresa
    ADD COLUMN IF NOT EXISTS valor_padrao_compra numeric(15,2);

UPDATE public.empresa
SET valor_padrao_compra = 1.00
WHERE valor_padrao_compra IS NULL;

ALTER TABLE public.empresa
    ALTER COLUMN valor_padrao_compra SET DEFAULT 1.00,
    ALTER COLUMN valor_padrao_compra SET NOT NULL;

COMMENT ON COLUMN public.empresa.valor_padrao_compra IS
    'Valor por kg sugerido para novas coletas do tipo compra.';

COMMIT;
