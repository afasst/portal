-- Migration: 010_remover_views_financeiras.sql
-- Objetivo: Remover/desativar views financeiras que dependem de módulo inexistente
-- Data: 2026-04-24
-- Módulo: Views e Dashboards
-- Dependências: views-dashboard.sql (views existentes)
-- Impacto: Médio - remove views quebradas (sem impacto em dados)

-- ============================================
-- View: vw_faturamento_por_ramo
-- Motivo: Depende de tabela financeiro inexistente
-- Ação: Remover
-- ============================================

DROP VIEW IF EXISTS public.vw_faturamento_por_ramo;

-- ============================================
-- View: vw_mrr_mensal
-- Motivo: Depende de tabela financeiro inexistente
-- Ação: Remover
-- ============================================

DROP VIEW IF EXISTS public.vw_mrr_mensal;

-- ============================================
-- View: vw_top_clientes
-- Motivo: Depende de tabela financeiro inexistente
-- Ação: Remover
-- ============================================

DROP VIEW IF EXISTS public.vw_top_clientes;

-- ============================================
-- View: vw_movimentacoes_mensal (se houver conflito)
-- Motivo: Conflito de nome com schema.sql
-- Ação: Remover se existir em views-dashboard.sql
-- ============================================

-- Verificar se existe em views-dashboard.sql e remover se necessário
-- Esta remoção será aplicada apenas se a view existir

-- Comentários para documentação
COMMENT ON VIEW public.vw_faturamento_por_ramo IS 'View removida - dependia de modulo financeiro inexistente';
COMMENT ON VIEW public.vw_mrr_mensal IS 'View removida - dependia de modulo financeiro inexistente';
COMMENT ON VIEW public.vw_top_clientes IS 'View removida - dependia de modulo financeiro inexistente';