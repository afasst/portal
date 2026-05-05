-- Migration: 016_validacao_asos.sql
-- Objetivo: Garantir validade jurídica dos ASOs
-- Data: 2026-04-27
-- Bloco 3: Validade Jurídica dos ASOs

-- ============================================
-- 1. Adicionar campos faltantes na tabela asos
-- ============================================

-- Adicionar campo de log atualizado_em se não existir
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'asos' AND column_name = 'atualizado_em'
    ) THEN
        ALTER TABLE public.asos ADD COLUMN atualizado_em TIMESTAMPTZ DEFAULT NOW();
    END IF;
END $$;

-- Adicionar campo de exames_realizados (JSON) para detalhamento
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'asos' AND column_name = 'exames_realizados'
    ) THEN
        ALTER TABLE public.asos ADD COLUMN exames_realizados JSONB;
    END IF;
END $$;

-- Garantir que os campos de resultado existam (duplicado de segurança)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'asos' AND column_name = 'resultado'
    ) THEN
        ALTER TABLE public.asos
        ADD COLUMN resultado TEXT CHECK (resultado IN ('Apto', 'Inapto', 'Apto com Restrições')),
        ADD COLUMN natureza_exame TEXT,
        ADD COLUMN medico_examinador_crm TEXT,
        ADD COLUMN riscos_avaliados TEXT,
        ADD COLUMN exames_vinculados TEXT;
    END IF;
END $$;

-- ============================================
-- 2. Criar constraint de validação
-- ASO realizado deve ter resultado
-- ============================================

-- Remover constraint existente se houver
ALTER TABLE public.asos DROP CONSTRAINT IF EXISTS aso_resultado_obrigatorio;

-- Adicionar constraint para exigir resultado quando status = 'realizado'
DO $$
BEGIN
    -- A constraint CHECK não pode referenciar outras linhas, então usamos uma função
    -- A validação será feita via trigger ou policy
    NULL;
END $$;

-- ============================================
-- 3. Criar trigger para validar ASO antes de inserir/atualizar
-- ============================================

CREATE OR REPLACE FUNCTION public.fn_validar_aso()
RETURNS TRIGGER AS $$
BEGIN
    -- Validar 1: ASO realizado deve ter resultado
    IF NEW.status = 'realizado' AND (NEW.resultado IS NULL OR NEW.resultado = '') THEN
        RAISE EXCEPTION 'ASO realizado exige resultado (Apto, Inapto ou Apto com Restrições)';
    END IF;

    -- Validar 2: Não permitir ASO para trabalhador inativo
    IF NEW.trabalhador_id IS NOT NULL THEN
        DECLARE
            trab_status TEXT;
        BEGIN
            SELECT t.status_vinculo INTO trab_status
            FROM public.trabalhadores t
            WHERE t.id = NEW.trabalhador_id;

            IF trab_status = 'inativo' THEN
                RAISE EXCEPTION 'Não é permitido criar ASO para trabalhador inativo';
            END IF;
        END;
    END IF;

    -- Validar 3: Data de realização não pode ser futura
    IF NEW.data_realizacao IS NOT NULL AND NEW.data_realizacao > CURRENT_DATE THEN
        RAISE EXCEPTION 'Data de realização não pode ser futura';
    END IF;

    -- Validar 4: Data de vencimento deve ser maior ou igual à data de realização
    IF NEW.data_realizacao IS NOT NULL AND NEW.data_vencimento IS NOT NULL THEN
        IF NEW.data_vencimento < NEW.data_realizacao THEN
            RAISE EXCEPTION 'Data de vencimento não pode ser anterior à data de realização';
        END IF;
    END IF;

    -- Atualizar timestamp
    NEW.atualizado_em = NOW();

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Criar trigger
DROP TRIGGER IF EXISTS trg_validar_aso ON public.asos;
CREATE TRIGGER trg_validar_aso
    BEFORE INSERT OR UPDATE ON public.asos
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_validar_aso();

-- ============================================
-- 4. Adicionar comments para documentação
-- ============================================

COMMENT ON COLUMN public.asos.resultado IS 'Resultado do ASO: Apto, Inapto ou Apto com Restrições';
COMMENT ON COLUMN public.asos.natureza_exame IS 'Natureza do exame: Admissional, Periódico, Retorno ao Trabalho, Mudança de Função, Demissional';
COMMENT ON COLUMN public.asos.medico_examinador_crm IS 'CRM do médico examinador';
COMMENT ON COLUMN public.asos.exames_realizados IS 'JSON com detalhamento dos exames realizados';
COMMENT ON COLUMN public.asos.atualizado_em IS 'Data da última atualização do registro';
COMMENT ON FUNCTION public.fn_validar_aso() IS 'Trigger de validação de ASO: resultado obrigatório, trabajador ativo, datas consistentes';

SELECT 'Migration 016 aplicada: validações de ASO configuradas!' AS resultado;