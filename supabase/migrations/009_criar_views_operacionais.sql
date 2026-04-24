-- Migration: 009_criar_views_operacionais.sql
-- Objetivo: Criar views operacionais SST para substituir indicadores financeiros
-- Data: 2026-04-24
-- Módulo: Views e Dashboards
-- Dependências: 005 (pendencias), 008 (treinamentos)
-- Impacto: Baixo - apenas cria views

-- ============================================
-- View: Indicadores Operacionais Gerais
-- Descrição: Dashboard geral admin com indicadores operacionais SST
-- Uso: Painel administrativo sem dependência financeira
-- ============================================

DROP VIEW IF EXISTS public.vw_indicadores_operacionais;
CREATE OR REPLACE VIEW public.vw_indicadores_operacionais AS
SELECT 
    (SELECT COUNT(*) FROM public.empresas WHERE status = 'ativo') AS empresas_ativas,
    (SELECT COUNT(*) FROM public.trabalhadores WHERE status_vinculo = 'ativo') AS vidas_ativas,
    (SELECT COUNT(*) FROM public.pendencias WHERE status = 'aberta') AS pendencias_abertas,
    (SELECT COUNT(*) FROM public.programas_sst WHERE status = 'vigente') AS programas_vigentes,
    (SELECT COUNT(*) FROM public.programas_sst WHERE status = 'vencido') AS programas_vencidos;

-- ============================================
-- View: ASOs Pendentes por Empresa
-- Descrição: ASOs pendentes de agendamento por empresa
-- Uso: Controle de ASO por empresa
-- ============================================

DROP VIEW IF EXISTS public.vw_asos_pendentes;
CREATE OR REPLACE VIEW public.vw_asos_pendentes AS
SELECT 
    e.id AS empresa_id,
    e.nome_fantasia,
    COUNT(sa.id) AS total_pendentes
FROM public.empresas e
LEFT JOIN public.solicitacoes_aso sa ON sa.empresa_id = e.id AND sa.status = 'pendente'
GROUP BY e.id, e.nome_fantasia
ORDER BY total_pendentes DESC;

-- ============================================
-- View: Documentos Vencidos
-- Descrição: Documentos SST vencidos por empresa
-- Uso: Controle de vencimento de documentos
-- ============================================

DROP VIEW IF EXISTS public.vw_documentos_vencidos;
CREATE OR REPLACE VIEW public.vw_documentos_vencidos AS
SELECT 
    d.id,
    d.empresa_id,
    e.nome_fantasia,
    d.tipo,
    d.nome,
    d.validade,
    d.status,
    CASE 
        WHEN d.validade < CURRENT_DATE THEN 'vencido'
        WHEN d.validade < CURRENT_DATE + INTERVAL '30 days' THEN 'a_vencer'
        ELSE 'valido'
    END AS status_vencimento
FROM public.documentos d
JOIN public.empresas e ON e.id = d.empresa_id
WHERE d.validade IS NOT NULL
ORDER BY d.validade;

-- ============================================
-- View: Pendências Abertas
-- Descrição: Pendências operacionais abertas
-- Uso: Gestão de pendências por empresa
-- ============================================

DROP VIEW IF EXISTS public.vw_pendencias_abertas;
CREATE OR REPLACE VIEW public.vw_pendencias_abertas AS
SELECT 
    p.id,
    p.empresa_id,
    e.nome_fantasia,
    p.tipo,
    p.titulo,
    p.prazo,
    p.status,
    p.prioridade,
    CASE 
        WHEN p.prazo < CURRENT_DATE AND p.status = 'aberta' THEN 'atrasada'
        WHEN p.prazo < CURRENT_DATE + INTERVAL '7 days' AND p.status = 'aberta' THEN 'proximo_prazo'
        ELSE 'no_prazo'
    END AS situacao_prazo
FROM public.pendencias p
JOIN public.empresas e ON e.id = p.empresa_id
WHERE p.status IN ('aberta', 'em_andamento')
ORDER BY p.prazo NULLS LAST;

-- ============================================
-- View: Treinamentos Não Iniciados
-- Descrição: Treinamentos não iniciados por empresa
-- Uso: Controle de capacitação
-- ============================================

DROP VIEW IF EXISTS public.vw_treinamentos_pendentes;
CREATE OR REPLACE VIEW public.vw_treinamentos_pendentes AS
SELECT 
    t.id AS treinamento_id,
    t.titulo AS treinamento_titulo,
    t.tipo,
    tt.trabalhador_id,
    tr.nome AS trabalhador_nome,
    e.id AS empresa_id,
    e.nome_fantasia AS empresa_nome,
    tt.status AS status_matricula
FROM public.treinamentos t
JOIN public.treinamento_trabalhador tt ON tt.treinamento_id = t.id
JOIN public.trabalhadores tr ON tr.id = tt.trabalhador_id
JOIN public.empresas e ON e.id = tr.empresa_id
WHERE tt.status = 'nao_iniciado'
ORDER BY e.nome_fantasia, t.titulo;

-- Comentários
COMMENT ON VIEW public.vw_indicadores_operacionais IS 'Indicadores operacionais gerais SST';
COMMENT ON VIEW public.vw_asos_pendentes IS 'ASOs pendentes por empresa';
COMMENT ON VIEW public.vw_documentos_vencidos IS 'Documentos SST vencidos ou a vencer';
COMMENT ON VIEW public.vw_pendencias_abertas IS 'Pendências operacionais abertas';
COMMENT ON VIEW public.vw_treinamentos_pendentes IS 'Treinamentos não iniciados por empresa';