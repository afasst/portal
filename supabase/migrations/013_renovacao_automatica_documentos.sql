-- Migration: 013_renovacao_automatica_documentos.sql
-- Objetivo: Adicionar campos de renovação automática e criar função de verificação
-- Data: 2026-04-27
-- Módulo: Programas SST - Renovação Automática

-- ============================================
-- 1. Adicionar novos campos na tabela programas_sst
-- ============================================

ALTER TABLE public.programas_sst 
ADD COLUMN IF NOT EXISTS renovacao_automatica BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS periodicidade_meses INTEGER,
ADD COLUMN IF NOT EXISTS data_ultima_renovacao TIMESTAMPTZ;

-- ============================================
-- 2. Criar função de renovação automática
-- ============================================

CREATE OR REPLACE FUNCTION public.fn_renovar_documentos_vencidos()
RETURNS TABLE (
    renovados UUID[],
    erros TEXT[]
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    doc RECORD;
    nova_versao INTEGER;
    doc_id UUID;
    renovados_ids UUID[] := '{}';
    erros_array TEXT[] := '{}';
    periodicidade INTEGER;
BEGIN
    FOR doc IN 
        SELECT id, empresa_id, tipo, versao, valido_ate, renovacao_automatica, periodicidade_meses, arquivo_url, observacoes
        FROM programas_sst 
        WHERE status = 'vigente' 
          AND valido_ate < CURRENT_DATE
          AND renovacao_automatica = true
    LOOP
        BEGIN
            -- Definir periodicidade padrão se não estiver definida
            periodicidade := COALESCE(doc.periodicidade_meses, 
                CASE doc.tipo 
                    WHEN 'LTCAT' THEN 24 
                    ELSE 12 
                END);

            -- Atualizar documento atual para status 'vencido'
            UPDATE programas_sst 
            SET status = 'vencido', atualizado_em = NOW()
            WHERE id = doc.id;

            -- Obter próxima versão
            nova_versao := doc.versao + 1;

            -- Inserir nova versão como vigentes
            INSERT INTO programas_sst (
                empresa_id,
                tipo,
                status,
                versao,
                valido_de,
                valido_ate,
                renovacao_automatica,
                periodicidade_meses,
                data_ultima_renovacao,
                arquivo_url,
                observacoes,
                criado_em,
                atualizado_em
            )
            VALUES (
                doc.empresa_id,
                doc.tipo,
                'vigente',
                nova_versao,
                CURRENT_DATE,
                CURRENT_DATE + (periodicidade || ' months')::interval,
                true,
                periodicidade,
                NOW(),
                doc.arquivo_url,
                'Renovação automática gerada em ' || NOW()::text || '. Versão anterior: ' || doc.versao::text,
                NOW(),
                NOW()
            )
            RETURNING id INTO doc_id;

            -- Adicionar à lista de renovados
            renovados_ids := array_append(renovados_ids, doc_id);

        EXCEPTION WHEN OTHERS THEN
            erros_array := array_append(erros_array, 'Erro ao renovar documento ' || doc.id::text || ': ' || SQLERRM);
        END;
    END LOOP;

    RETURN QUERY SELECT renovados_ids, erros_array;
END;
$$;

-- ============================================
-- 3. Criar índice para performance
-- ============================================

CREATE INDEX IF NOT EXISTS idx_programas_sst_renovacao 
ON public.programas_sst(status, valido_ate, renovacao_automatica)
WHERE status = 'vigente';

-- ============================================
-- 4. Comentários para documentação
-- ============================================

COMMENT ON COLUMN public.programas_sst.renovacao_automatica IS 'Ativar renovação automática do documento';
COMMENT ON COLUMN public.programas_sst.periodicidade_meses IS 'Periodicidade de renovação em meses';
COMMENT ON COLUMN public.programas_sst.data_ultima_renovacao IS 'Data da última renovação automática';

-- ============================================
-- 5. Função para listar documentos a vencer
-- ============================================

CREATE OR REPLACE FUNCTION public.fn_documentos_a_vencer(dias_antecipacao INTEGER DEFAULT 30)
RETURNS TABLE (
    id UUID,
    empresa_id UUID,
    empresa_nome TEXT,
    tipo TEXT,
    versao INTEGER,
    valido_ate DATE,
    dias_restantes INTEGER,
    renovacao_automatica BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.id,
        p.empresa_id,
        e.nome_fantasia,
        p.tipo,
        p.versao,
        p.valido_ate,
        (p.valido_ate - CURRENT_DATE)::integer AS dias_restantes,
        p.renovacao_automatica
    FROM programas_sst p
    JOIN empresas e ON e.id = p.empresa_id
    WHERE p.status = 'vigente'
      AND p.valido_ate <= CURRENT_DATE + dias_antecipacao
      AND p.valido_ate >= CURRENT_DATE
    ORDER BY p.valido_ate ASC;
END;
$$;

-- ============================================
-- 6. Função para obter estatísticas de renovação
-- ============================================

CREATE OR REPLACE FUNCTION public.fn_estatisticas_renovacao()
RETURNS TABLE (
    total_vigentes INTEGER,
    total_vencidos INTEGER,
    total_renovados_mes INTEGER,
    a_vencer_30_dias INTEGER,
    a_vencer_60_dias INTEGER,
    a_vencer_90_dias INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        (SELECT COUNT(*) FROM programas_sst WHERE status = 'vigente')::integer AS total_videntes,
        (SELECT COUNT(*) FROM programas_sst WHERE status = 'vencido')::integer AS total_vencidos,
        (SELECT COUNT(*) FROM programas_sst 
         WHERE data_ultima_renovacao >= DATE_TRUNC('month', CURRENT_DATE))::integer AS total_renovados_mes,
        (SELECT COUNT(*) FROM programas_sst WHERE status = 'vigente' AND valido_ate BETWEEN CURRENT_DATE AND CURRENT_DATE + 30)::integer AS a_vencer_30_dias,
        (SELECT COUNT(*) FROM programas_sst WHERE status = 'vigente' AND valido_ate BETWEEN CURRENT_DATE + 31 AND CURRENT_DATE + 60)::integer AS a_vencer_60_dias,
        (SELECT COUNT(*) FROM programas_sst WHERE status = 'vigente' AND valido_ate BETWEEN CURRENT_DATE + 61 AND CURRENT_DATE + 90)::integer AS a_vencer_90_dias;
END;
$$;

SELECT 'Migration 013 aplicada com sucesso!' AS resultado;