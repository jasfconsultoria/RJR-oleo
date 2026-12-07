ALTER TABLE public.produtos
ADD COLUMN IF NOT EXISTS disponivel_troca boolean NOT NULL DEFAULT false;

UPDATE public.produtos
SET disponivel_troca = true
WHERE nome = 'Óleo de soja novo (900ml)';

UPDATE public.produtos
SET disponivel_troca = false
WHERE nome = 'Óleo de fritura';
