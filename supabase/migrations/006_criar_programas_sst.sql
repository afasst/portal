-- Migration: 006_criar_programas_sst.sql
-- Objetivo: Criar tabela de programas SST para controle de PGR, PCMSO, LTCAT e versões
-- Data: 2026-04-24
-- Módulo: Programas SST
-- Dependências: 001 (unidades)
-- Impacto: Baixo - apenas cria tabela nova

-- ============================================
-- Tabela: programas_sst
-- Descrição: Controlar programas e documentos técnicos (PGR, PCMSO, LTCAT)
-- Uso: Elaboração, versionamento, validade e liberação de documentos SST
-- ============================================

CREATE TABLE IF NOT EXISTS public.programas_sst (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
    unidade_id UUID REFERENCES public.unidades(id) ON DELETE SET NULL,
    tipo TEXT NOT NULL CHECK (tipo IN ('PGR', 'PCMSO', 'LTCAT', 'PPRA', 'PCA', 'PRA')),
    status TEXT DEFAULT 'elaboracao' CHECK (status IN (
        'elaboracao',
        'revisao',
        'aprovado',
        'vigente',
        'vencido',
        'cancelado'
    )),
    versao INTEGER DEFAULT 1 CHECK (versao >= 1),
    valido_de DATE,
    valido_ate DATE,
    arquivo_url TEXT,
    responsavel_afa_id UUID REFERENCES public.perfis(id) ON DELETE SET NULL,
    observacoes TEXT,
    criado_em TIMESTAMPTZ DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT programas_sst_tipo_nao_vazio CHECK (tipo IS NOT NULL AND tipo <> '')
);

-- ============================================
-- Row Level Security
-- ============================================

ALTER TABLE public.programas_sst ENABLE ROW LEVEL SECURITY;

-- Policy: Admin acesso total
CREATE POLICY "Admin gerencia programas_sst" ON public.programas_sst
    FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Policy: Empresa vê seus programas
CREATE POLICY "Empresa ve seus programas" ON public.programas_sst
    FOR SELECT
    USING (
        empresa_id IN (
            SELECT id FROM public.empresas WHERE gestor_id = auth.uid()
        )
    );

-- Policy: Parceiro vê programas da carteira
CREATE POLICY "Parceiro ve programas da carteira" ON public.programas_sst
    FOR SELECT
    USING (
        empresa_id IN (
            SELECT id FROM public.empresas WHERE parceiro_id = auth.uid()
        )
    );

-- ============================================
-- Comentários para documentação
-- ============================================

COMMENT ON TABLE public.programas_sst IS 'Tabela de programas e documentos técnicos de SST (PGR, PCMSO, LTCAT)';
COMMENT ON COLUMN public.programas_sst.id IS 'Identificador único do programa';
COMMENT ON COLUMN public.programas_sst.empresa_id IS 'FK para empresa cliente';
COMMENT ON COLUMN public.programas_sst.unidade_id IS 'FK para unidade (opcional)';
COMMENT ON COLUMN public.programas_sst.tipo IS 'Tipo: PGR, PCMSO, LTCAT, PPRA, PCA, PRA';
COMMENT ON COLUMN public.programas_sst.status IS 'Status: elaboracao, revisao, aprovado, vigente, vencido, cancelado';
COMMENT ON COLUMN public.programas_sst.versao IS 'Número da versão do programa';
COMMENT ON COLUMN public.programas_sst.valido_de IS 'Data de início de validade';
COMMENT ON COLUMN public.programas_sst.valido_ate IS 'Data de fim de validade';
COMMENT ON COLUMN public.programas_sst.arquivo_url IS 'URL do arquivo do programa no storage';
COMMENT ON COLUMN public.programas_sst.responsavel_afa_id IS 'FK para responsável técnico da AFA';
COMMENT ON COLUMN public.programas_sst.observacoes IS 'Observações internas';
COMMENT ON COLUMN public.programas_sst.criado_em IS 'Data/hora de criação';
COMMENT ON COLUMN public.programas_sst.atualizado_em IS 'Data/hora da última atualização';