-- Migration: 004_criar_auditoria_logs.sql
-- Objetivo: Criar tabela de auditoria para registrar ações críticas da plataforma
-- Data: 2026-04-24
-- Módulo: Auditoria e Segurança
-- Dependências: Nenhuma (tabela nova)
-- Impacto: Baixo - apenas cria tabela nova

-- ============================================
-- Tabela: auditoria_logs
-- Descrição: Rastrear ações críticas para conformidade e segurança
-- Uso: Auditoria, rastreabilidade, compliance, investigação
-- ============================================

-- Criar tabela auditoria_logs
CREATE TABLE IF NOT EXISTS public.auditoria_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID REFERENCES public.perfis(id) ON DELETE SET NULL,
    acao TEXT NOT NULL,
    entidade TEXT NOT NULL,
    entidade_id UUID,
    empresa_id UUID REFERENCES public.empresas(id) ON DELETE SET NULL,
    parceiro_id UUID REFERENCES public.parceiros(id) ON DELETE SET NULL,
    antes JSONB,
    depois JSONB,
    ip TEXT,
    user_agent TEXT,
    criado_em TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT auditoria_logs_acao_nao_vazia CHECK (acao IS NOT NULL AND acao <> ''),
    CONSTRAINT auditoria_logs_entidade_nao_vazia CHECK (entidade IS NOT NULL AND entidade <> '')
);

-- ============================================
-- Row Level Security
-- ============================================

-- Ativar RLS
ALTER TABLE public.auditoria_logs ENABLE ROW LEVEL SECURITY;

-- Policy: Admin pode consultar todos os logs
CREATE POLICY "Admin consulta auditoria_logs" ON public.auditoria_logs
    FOR SELECT
    USING (public.is_admin());

-- Policy: Admin pode inserir, atualizar e excluir logs
CREATE POLICY "Admin gerencia auditoria_logs" ON public.auditoria_logs
    FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Policy: Usuários autenticados podem inserir logs próprios
CREATE POLICY "Usuario insere proprio log" ON public.auditoria_logs
    FOR INSERT
    TO authenticated
    WITH CHECK (
        usuario_id = auth.uid()
    );

-- Policy: Usuários não-admin não podem atualizar ou excluir
-- (Policies restritivas têm precedência - esta política não existe, então update/delete será(blocked by padrão)