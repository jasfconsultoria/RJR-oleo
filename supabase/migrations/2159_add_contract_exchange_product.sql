-- Data de criacao: 2026-12-04
ALTER TABLE public.contratos
ADD COLUMN IF NOT EXISTS produto_troca_id uuid;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'contratos_produto_troca_id_fkey'
          AND conrelid = 'public.contratos'::regclass
    ) THEN
        ALTER TABLE public.contratos
        ADD CONSTRAINT contratos_produto_troca_id_fkey
        FOREIGN KEY (produto_troca_id)
        REFERENCES public.produtos(id)
        ON DELETE RESTRICT;
    END IF;
END $$;
