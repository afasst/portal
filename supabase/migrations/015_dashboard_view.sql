-- Migration: 015_dashboard_view.sql
-- Objetivo: Criar VIEW consolidada para dashboard e endpoint de resumo
-- Data: 2026-04-27
-- Bloco 2: Dashboard Confiável e Escalável

-- ============================================
-- 1. VIEW: vw_status_sst_empresas
-- Calcula conformidade SST por empresa
-- ============================================

DROP VIEW IF EXISTS public.vw_status_sst_empresas;

CREATE OR REPLACE VIEW public.vw_status_sst_empresas AS
SELECT
    e.id AS empresa_id,
    e.nome_fantasia,
    e.razao_social,
    e.cnpj,
    e.status AS empresa_status,
    e.parceiro_id,

    -- Contagem de trabalhadores ativos
    (SELECT COUNT(*) FROM public.trabalhadores t WHERE t.empresa_id = e.id AND t.status_vinculo = 'ativo') AS total_vidas,

    -- ASOs: Total, Válidos, Vencidos, Pendentes
    (SELECT COUNT(*) FROM public.asos a WHERE a.empresa_id = e.id) AS total_asos,
    (SELECT COUNT(*) FROM public.asos a WHERE a.empresa_id = e.id AND a.status = 'realizado' AND (a.data_vencimento IS NULL OR a.data_vencimento >= CURRENT_DATE)) AS asos_validos,
    (SELECT COUNT(*) FROM public.asos a WHERE a.empresa_id = e.id AND a.status = 'pendente' AND a.data_vencimento < CURRENT_DATE) AS asos_vencidos,
    (SELECT COUNT(*) FROM public.asos a WHERE a.empresa_id = e.id AND a.status = 'pendente' AND (a.data_vencimento IS NULL OR a.data_vencimento >= CURRENT_DATE)) AS asos_pendentes,

    -- Cálculo de % ASOs válidos
    CASE
        WHEN (SELECT COUNT(*) FROM public.asos a WHERE a.empresa_id = e.id) > 0
        THEN ROUND(
            (SELECT COUNT(*) FROM public.asos a WHERE a.empresa_id = e.id AND a.status = 'realizado' AND (a.data_vencimento IS NULL OR a.data_vencimento >= CURRENT_DATE)) * 100.0 /
            (SELECT COUNT(*) FROM public.asos a WHERE a.empresa_id = e.id),
            1
        )
        ELSE 100.0
    END AS pct_aso_validos,

    -- PGR: Verifica se existe documento PGR vigente
    CASE
        WHEN EXISTS (
            SELECT 1 FROM public.documentos d
            WHERE d.empresa_id = e.id
            AND d.tipo = 'PGR'
            AND d.status = 'ativo'
            AND (d.validade IS NULL OR d.validade >= CURRENT_DATE)
        ) THEN true
        ELSE false
    END AS tem_pgr_vigente,

    -- PCMSO: Verifica se existe documento PCMSO vigente
    CASE
        WHEN EXISTS (
            SELECT 1 FROM public.documentos d
            WHERE d.empresa_id = e.id
            AND d.tipo = 'PCMSO'
            AND d.status = 'ativo'
            AND (d.validade IS NULL OR d.validade >= CURRENT_DATE)
        ) THEN true
        ELSE false
    END AS tem_pcmso_vigente,

    -- LTCAT: Verifica se existe documento LTCAT vigente
    CASE
        WHEN EXISTS (
            SELECT 1 FROM public.documentos d
            WHERE d.empresa_id = e.id
            AND d.tipo = 'LTCAT'
            AND d.status = 'ativo'
            AND (d.validade IS NULL OR d.validade >= CURRENT_DATE)
        ) THEN true
        ELSE false
    END AS tem_ltcat_vigente,

    -- eSocial: Último mês processado
    (
        SELECT mm.status_afa
        FROM public.movimentacoes_mensais mm
        WHERE mm.empresa_id = e.id
        ORDER BY mm.mes_referencia DESC
        LIMIT 1
    ) AS esocial_ultimo_status,

    -- Contagem de erros eSocial
    (SELECT COUNT(*) FROM public.movimentacoes_mensais m WHERE m.empresa_id = e.id AND m.status_afa = 'erro') AS esocial_erros_count,

    -- Score de Conformidade SST (0-100)
    CASE
        WHEN (SELECT COUNT(*) FROM public.trabalhadores t WHERE t.empresa_id = e.id AND t.status_vinculo = 'ativo') = 0
        THEN 50.0
        ELSE GREATEST(0,
            100.0
            - CASE WHEN (SELECT COUNT(*) FROM public.asos a WHERE a.empresa_id = e.id AND a.status = 'pendente' AND a.data_vencimento < CURRENT_DATE) > 0 THEN 25 ELSE 0 END
            - CASE WHEN NOT EXISTS (SELECT 1 FROM public.documentos d WHERE d.empresa_id = e.id AND d.tipo = 'PGR' AND d.status = 'ativo' AND (d.validade IS NULL OR d.validade >= CURRENT_DATE)) THEN 25 ELSE 0 END
            - CASE WHEN NOT EXISTS (SELECT 1 FROM public.documentos d WHERE d.empresa_id = e.id AND d.tipo = 'PCMSO' AND d.status = 'ativo' AND (d.validade IS NULL OR d.validade >= CURRENT_DATE)) THEN 25 ELSE 0 END
            - CASE WHEN (SELECT COUNT(*) FROM public.movimentacoes_mensais m WHERE m.empresa_id = e.id AND m.status_afa = 'erro') > 0 THEN 15 ELSE 0 END
            - CASE WHEN e.cnpj IS NULL OR TRIM(e.cnpj) = '' THEN 10 ELSE 0 END
        )
    END AS score_conformidade,

    -- Classificação
    CASE
        WHEN GREATEST(0,
            100.0
            - CASE WHEN (SELECT COUNT(*) FROM public.asos a WHERE a.empresa_id = e.id AND a.status = 'pendente' AND a.data_vencimento < CURRENT_DATE) > 0 THEN 25 ELSE 0 END
            - CASE WHEN NOT EXISTS (SELECT 1 FROM public.documentos d WHERE d.empresa_id = e.id AND d.tipo = 'PGR' AND d.status = 'ativo' AND (d.validade IS NULL OR d.validade >= CURRENT_DATE)) THEN 25 ELSE 0 END
            - CASE WHEN NOT EXISTS (SELECT 1 FROM public.documentos d WHERE d.empresa_id = e.id AND d.tipo = 'PCMSO' AND d.status = 'ativo' AND (d.validade IS NULL OR d.validade >= CURRENT_DATE)) THEN 25 ELSE 0 END
            - CASE WHEN (SELECT COUNT(*) FROM public.movimentacoes_mensais m WHERE m.empresa_id = e.id AND m.status_afa = 'erro') > 0 THEN 15 ELSE 0 END
            - CASE WHEN e.cnpj IS NULL OR TRIM(e.cnpj) = '' THEN 10 ELSE 0 END
        ) >= 80 THEN 'Conforme'
        WHEN GREATEST(0,
            100.0
            - CASE WHEN (SELECT COUNT(*) FROM public.asos a WHERE a.empresa_id = e.id AND a.status = 'pendente' AND a.data_vencimento < CURRENT_DATE) > 0 THEN 25 ELSE 0 END
            - CASE WHEN NOT EXISTS (SELECT 1 FROM public.documentos d WHERE d.empresa_id = e.id AND d.tipo = 'PGR' AND d.status = 'ativo' AND (d.validade IS NULL OR d.validade >= CURRENT_DATE)) THEN 25 ELSE 0 END
            - CASE WHEN NOT EXISTS (SELECT 1 FROM public.documentos d WHERE d.empresa_id = e.id AND d.tipo = 'PCMSO' AND d.status = 'ativo' AND (d.validade IS NULL OR d.validade >= CURRENT_DATE)) THEN 25 ELSE 0 END
            - CASE WHEN (SELECT COUNT(*) FROM public.movimentacoes_mensais m WHERE m.empresa_id = e.id AND m.status_afa = 'erro') > 0 THEN 15 ELSE 0 END
            - CASE WHEN e.cnpj IS NULL OR TRIM(e.cnpj) = '' THEN 10 ELSE 0 END
        ) >= 50 THEN 'Parcial'
        ELSE 'Crítico'
    END AS classificacao,

    -- Total de pendências
    (
        (SELECT COUNT(*) FROM public.asos a WHERE a.empresa_id = e.id AND a.status = 'pendente' AND a.data_vencimento < CURRENT_DATE) +
        CASE WHEN NOT EXISTS (SELECT 1 FROM public.documentos d WHERE d.empresa_id = e.id AND d.tipo = 'PGR' AND d.status = 'ativo' AND (d.validade IS NULL OR d.validade >= CURRENT_DATE)) THEN 1 ELSE 0 END +
        CASE WHEN NOT EXISTS (SELECT 1 FROM public.documentos d WHERE d.empresa_id = e.id AND d.tipo = 'PCMSO' AND d.status = 'ativo' AND (d.validade IS NULL OR d.validade >= CURRENT_DATE)) THEN 1 ELSE 0 END +
        (SELECT COUNT(*) FROM public.movimentacoes_mensais m WHERE m.empresa_id = e.id AND m.status_afa = 'erro')
    ) AS total_pendencias,

    -- Data de update
    NOW() AS atualizado_em

FROM public.empresas e
WHERE e.status = 'ativo'
ORDER BY
    -- Priorizar empresas com mais pendências e menor score
    (
        (SELECT COUNT(*) FROM public.asos a WHERE a.empresa_id = e.id AND a.status = 'pendente' AND a.data_vencimento < CURRENT_DATE) +
        CASE WHEN NOT EXISTS (SELECT 1 FROM public.documentos d WHERE d.empresa_id = e.id AND d.tipo = 'PGR' AND d.status = 'ativo' AND (d.validade IS NULL OR d.validade >= CURRENT_DATE)) THEN 1 ELSE 0 END +
        CASE WHEN NOT EXISTS (SELECT 1 FROM public.documentos d WHERE d.empresa_id = e.id AND d.tipo = 'PCMSO' AND d.status = 'ativo' AND (d.validade IS NULL OR d.validade >= CURRENT_DATE)) THEN 1 ELSE 0 END +
        (SELECT COUNT(*) FROM public.movimentacoes_mensais m WHERE m.empresa_id = e.id AND m.status_afa = 'erro')
    ) DESC,
    e.nome_fantasia ASC;

-- ============================================
-- 2. Função: getDashboardResumo()
-- Retorna dados consolidados para o dashboard
-- ============================================

DROP FUNCTION IF EXISTS public.getDashboardResumo();

CREATE OR REPLACE FUNCTION public.getDashboardResumo()
RETURNS TABLE (
    total_empresas INTEGER,
    total_vidas INTEGER,
    empresas_conformes INTEGER,
    empresas_parciais INTEGER,
    empresas_criticas INTEGER,
    total_asos_vencidos INTEGER,
    total_erros_esocial INTEGER,
    empresas_sem_pgr INTEGER,
    empresas_sem_pcmso INTEGER,
    score_medio_conformidade DECIMAL(5,2),
    top_10_criticas JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    WITH base AS (
        SELECT * FROM public.vw_status_sst_empresas
    )
    SELECT
        (SELECT COUNT(*) FROM base)::INTEGER AS total_empresas,
        (SELECT COALESCE(SUM(total_vidas), 0) FROM base)::INTEGER AS total_vidas,
        (SELECT COUNT(*) FROM base WHERE classificacao = 'Conforme')::INTEGER AS empresas_conformes,
        (SELECT COUNT(*) FROM base WHERE classificacao = 'Parcial')::INTEGER AS empresas_parciais,
        (SELECT COUNT(*) FROM base WHERE classificacao = 'Crítico')::INTEGER AS empresas_criticas,
        (SELECT COALESCE(SUM(asos_vencidos), 0) FROM base)::INTEGER AS total_asos_vencidos,
        (SELECT COALESCE(SUM(esocial_erros_count), 0) FROM base)::INTEGER AS total_erros_esocial,
        (SELECT COUNT(*) FROM base WHERE tem_pgr_vigente = false)::INTEGER AS empresas_sem_pgr,
        (SELECT COUNT(*) FROM base WHERE tem_pcmso_vigente = false)::INTEGER AS empresas_sem_pcmso,
        (SELECT COALESCE(AVG(score_conformidade), 0)::DECIMAL(5,2) FROM base) AS score_medio_conformidade,
        (
            SELECT jsonb_agg(row_to_json(t))
            FROM (
                SELECT empresa_id, nome_fantasia, cnpj, score_conformidade, classificacao, total_pendencias, pct_aso_validos, tem_pgr_vigente, tem_pcmso_vigente
                FROM base
                ORDER BY total_pendencias DESC, score_conformidade ASC
                LIMIT 10
            ) t
        )::JSONB AS top_10_criticas;
END;
$$;

-- ============================================
-- 3. Policies para a VIEW
-- ============================================

-- A view herda permissões das tabelas base
-- RLS das tabelas subjacentes já controlam acesso

COMMENT ON VIEW public.vw_status_sst_empresas IS 'View consolidada de status SST por empresa para dashboard';
COMMENT ON FUNCTION public.getDashboardResumo() IS 'Função que retorna resumo consolidado do dashboard SST';

SELECT 'Migration 015 aplicada: dashboard view criada com sucesso!' AS resultado;