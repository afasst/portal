-- Migration 013: Fix Parceiros Columns
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'parceiros' AND column_name = 'email') THEN
        ALTER TABLE public.parceiros ADD COLUMN email TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'parceiros' AND column_name = 'whatsapp') THEN
        ALTER TABLE public.parceiros ADD COLUMN whatsapp TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'parceiros' AND column_name = 'cidade') THEN
        ALTER TABLE public.parceiros ADD COLUMN cidade TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'parceiros' AND column_name = 'estado') THEN
        ALTER TABLE public.parceiros ADD COLUMN estado TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'parceiros' AND column_name = 'observacoes') THEN
        ALTER TABLE public.parceiros ADD COLUMN observacoes TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'parceiros' AND column_name = 'responsavel') THEN
        ALTER TABLE public.parceiros ADD COLUMN responsavel TEXT;
    END IF;
END $$;

SELECT 'Migration 013 aplicada com sucesso!' AS resultado;
