-- Migration: 002_criar_cargos.sql
-- Objetivo: Criar tabela de cargos para normalizar CBO e funções dos trabalhadores
-- Data: 2026-04-24
-- Módulo: Gestão de Trabalhadores
-- Dependências: Nenhuma
-- Impacto: Baixo - apenas cria tabela nova

-- ============================================
-- Tabela: cargos
-- Descrição: Catálogo de cargos/funções com CBO para vinculação com trabalhadores
-- Uso: Vincular trabalhadores a cargos com CBO padronizado, facilitar filtros e relatórios
-- ============================================

-- Criar tabela cargos
CREATE TABLE IF NOT EXISTS public.cargos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    descricao TEXT NOT NULL,
    cbo TEXT,
    grupo TEXT,
    atividades TEXT,
    ativo BOOLEAN DEFAULT true,
    criado_em TIMESTAMPTZ DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

-- Constraint única: descricao + cbo não podem se repetir
CREATE UNIQUE INDEX IF NOT EXISTS cargos_descricao_cbo_unique 
    ON public.cargos (descricao, cbo) WHERE cbo IS NOT NULL;

-- ============================================
-- Row Level Security
-- ============================================

-- Ativar RLS
ALTER TABLE public.cargos ENABLE ROW LEVEL SECURITY;

-- Policy: Usuários autenticados podem consultar cargos ativos
CREATE POLICY "Usuarios veem cargos ativos" ON public.cargos
    FOR SELECT
    USING (ativo = true);

-- Policy: Admin tem acesso total
CREATE POLICY "Admin gerencia cargos" ON public.cargos
    FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- ============================================
-- Comentários para documentação
-- ============================================

COMMENT ON TABLE public.cargos IS 'Catálogo de cargos/funções com CBO para vinculação com trabalhadores';
COMMENT ON COLUMN public.cargos.id IS 'Identificador único do cargo';
COMMENT ON COLUMN public.cargos.descricao IS 'Nome ou descrição do cargo/função';
COMMENT ON COLUMN public.cargos.cbo IS 'Código Brasileiro de Occupações (opcional)';
COMMENT ON COLUMN public.cargos.grupo IS 'Grupo ou categoria do cargo para organização';
COMMENT ON COLUMN public.cargos.atividades IS 'Descrição das atividades principais do cargo';
COMMENT ON COLUMN public.cargos.ativo IS 'Indica se o cargo está ativo para uso';
COMMENT ON COLUMN public.cargos.criado_em IS 'Data/hora de criação do registro';
COMMENT ON COLUMN public.cargos.atualizado_em IS 'Data/hora da última atualização';