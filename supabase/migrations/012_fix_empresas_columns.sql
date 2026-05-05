-- Migration 012: Fix Empresas Columns and Expansion
-- Adicionar colunas que podem estar faltando na tabela empresas
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'empresas' AND column_name = 'email') THEN
        ALTER TABLE public.empresas ADD COLUMN email TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'empresas' AND column_name = 'telefone') THEN
        ALTER TABLE public.empresas ADD COLUMN telefone TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'empresas' AND column_name = 'razao_social') THEN
        ALTER TABLE public.empresas ADD COLUMN razao_social TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'empresas' AND column_name = 'ramo_atividade') THEN
        ALTER TABLE public.empresas ADD COLUMN ramo_atividade TEXT;
    END IF;

    -- Expandir conforme AUDITORIA_MODELAGEM_DADOS.md
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'empresas' AND column_name = 'endereco') THEN
        ALTER TABLE public.empresas ADD COLUMN endereco TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'empresas' AND column_name = 'cnae') THEN
        ALTER TABLE public.empresas ADD COLUMN cnae TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'empresas' AND column_name = 'grau_risco') THEN
        ALTER TABLE public.empresas ADD COLUMN grau_risco TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'empresas' AND column_name = 'responsavel_nome') THEN
        ALTER TABLE public.empresas ADD COLUMN responsavel_nome TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'empresas' AND column_name = 'responsavel_email') THEN
        ALTER TABLE public.empresas ADD COLUMN responsavel_email TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'empresas' AND column_name = 'responsavel_telefone') THEN
        ALTER TABLE public.empresas ADD COLUMN responsavel_telefone TEXT;
    END IF;
END $$;

SELECT 'Migration 012 aplicada com sucesso!' AS resultado;
