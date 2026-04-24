-- Migration: 007_criar_plano_acao_pgr.sql
-- Objetivo: Criar tabela de plano de ação do PGR para controle de riscos e medidas
-- Data: 2026-04-24
-- Módulo: Programas SST
-- Dependências: 006 (programas_sst)
-- Impacto: Baixo - apenas cria tabela nova

-- ============================================
-- Tabela: plano_acao_pgr
-- Descrição: Controlar plano de ação do PGR com riscos e medidas de controle
-- Uso: Gestão de riscos, responsáveis, prazos e evidências
-- ============================================

CREATE TABLE IF NOT EXISTS public.plano_acao_pgr (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    programa_sst_id UUID NOT NULL REFERENCES public.programas_sst(id) ON DELETE CASCADE,
    risco TEXT NOT NULL,
    medida_controle TEXT NOT NULL,
    prioridade TEXT DEFAULT 'media' CHECK (prioridade IN ('baixa', 'media', 'alta', 'critica')),
    responsavel_id UUID REFERENCES public.perfis(id) ON DELETE SET NULL,
    prazo DATE,
    status TEXT DEFAULT 'pendente' CHECK (status IN ('pendente', 'em_andamento', 'concluida', 'nao_aplicavel')),
    evidencia_documento_id UUID REFERENCES public.documentos(id) ON DELETE SET NULL,
    concluido_em DATE,
    criado_em TIMESTAMPTZ DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT plano_acao_pgr_risco_nao_vazio CHECK (risco IS NOT NULL AND risco <> ''),
    CONSTRAINT plano_acao_pgr_medida_nao_vazia CHECK (medida_controle IS NOT NULL AND medida_controle <> '')
);

-- ============================================
-- Row Level Security
-- ============================================

ALTER TABLE public.plano_acao_pgr ENABLE ROW LEVEL SECURITY;

-- Policy: Admin acesso total
CREATE POLICY "Admin gerencia plano_acao_pgr" ON public.plano_acao_pgr
    FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Policy: Empresa vê plano de ação dos seus programas
CREATE POLICY "Empresa ve plano_acao" ON public.plano_acao_pgr
    FOR SELECT
    USING (
        programa_sst_id IN (
            SELECT id FROM public.programas_sst
            WHERE empresa_id IN (
                SELECT id FROM public.empresas WHERE gestor_id = auth.uid()
            )
        )
    );

-- Policy: Parceiro vê plano de ação da carteira
CREATE POLICY "Parceiro ve plano_acao_carteira" ON public.plano_acao_pgr
    FOR SELECT
    USING (
        programa_sst_id IN (
            SELECT id FROM public.programas_sst
            WHERE empresa_id IN (
                SELECT id FROM public.empresas WHERE parceiro_id = auth.uid()
            )
        )
    );

-- ============================================
-- Comentários para documentação
-- ============================================

COMMENT ON TABLE public.plano_acao_pgr IS 'Tabela de plano de ação do PGR para controle de riscos e medidas';
COMMENT ON COLUMN public.plano_acao_pgr.id IS 'Identificador único da ação';
COMMENT ON COLUMN public.plano_acao_pgr.programa_sst_id IS 'FK para programa SST';
COMMENT ON COLUMN public.plano_acao_pgr.risco IS 'Descrição do risco identificado';
COMMENT ON COLUMN public.plano_acao_pgr.medida_controle IS 'Medida de controle correspondente';
COMMENT ON COLUMN public.plano_acao_pgr.prioridade IS 'Prioridade: baixa, media, alta, critica';
COMMENT ON COLUMN public.plano_acao_pgr.responsavel_id IS 'FK para responsável pela execução';
COMMENT ON COLUMN public.plano_acao_pgr.prazo IS 'Data limite para conclusão';
COMMENT ON COLUMN public.plano_acao_pgr.status IS 'Status: pendente, em_andamento, concluida, nao_aplicavel';
COMMENT ON COLUMN public.plano_acao_pgr.evidencia_documento_id IS 'FK para documento de evidência';
COMMENT ON COLUMN public.plano_acao_pgr.concluido_em IS 'Data de conclusão';
COMMENT ON COLUMN public.plano_acao_pgr.criado_em IS 'Data/hora de criação';
COMMENT ON COLUMN public.plano_acao_pgr.atualizado_em IS 'Data/hora da última atualização';