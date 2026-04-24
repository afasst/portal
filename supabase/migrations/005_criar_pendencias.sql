-- Migration: 005_criar_pendencias.sql
-- Objetivo: Criar tabela de pendências para controle operacional de SST
-- Data: 2026-04-24
-- Módulo: Controle Operacional
-- Dependências: Nenhuma (tabela nova)
-- Impacto: Baixo - apenas cria tabela nova

-- ============================================
-- Tabela: pendencias
-- Descrição: Controlar tarefas, solicitações e pendências operacionais
-- Uso: Gestão de tarefas entre AFA, clientes e parceiros
-- ============================================

CREATE TABLE IF NOT EXISTS public.pendencias (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
    parceiro_id UUID REFERENCES public.parceiros(id) ON DELETE SET NULL,
    tipo TEXT NOT NULL,
    titulo TEXT NOT NULL,
    descricao TEXT,
    status TEXT DEFAULT 'aberta' CHECK (status IN ('aberta', 'em_andamento', 'concluida', 'cancelada')),
    prioridade TEXT DEFAULT 'media' CHECK (prioridade IN ('baixa', 'media', 'alta', 'critica')),
    responsavel_id UUID REFERENCES public.perfis(id) ON DELETE SET NULL,
    prazo DATE,
    data_conclusao DATE,
    criado_por UUID REFERENCES public.perfis(id) ON DELETE SET NULL,
    criado_em TIMESTAMPTZ DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT pendencias_tipo_nao_vazio CHECK (tipo IS NOT NULL AND tipo <> ''),
    CONSTRAINT pendencias_titulo_nao_vazio CHECK (titulo IS NOT NULL AND titulo <> '')
);

-- ============================================
-- Row Level Security
-- ============================================

ALTER TABLE public.pendencias ENABLE ROW LEVEL SECURITY;

-- Policy: Admin acesso total
CREATE POLICY "Admin gerencia pendencias" ON public.pendencias
    FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Policy: Parceiro vê pendências vinculadas ao parceiro ou à sua carteira
CREATE POLICY "Parceiro ve pendencias" ON public.pendencias
    FOR SELECT
    USING (
        parceiro_id = auth.uid()
        OR empresa_id IN (
            SELECT id FROM public.empresas WHERE parceiro_id = auth.uid()
        )
    );

-- Policy: Cliente vê pendências da própria empresa
CREATE POLICY "Empresa ve suas pendencias" ON public.pendencias
    FOR SELECT
    USING (
        empresa_id IN (
            SELECT id FROM public.empresas WHERE gestor_id = auth.uid()
        )
    );

-- Policy: Somente admin pode inserir/alterar/excluir
-- (A policy "Admin gerencia pendencias" com FOR ALL já блокирует insert/update/delete para não-admin)