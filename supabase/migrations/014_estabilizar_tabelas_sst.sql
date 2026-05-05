-- Migration: 014_estabilizar_tabelas_sst.sql
-- Objetivo: Criar tabelas faltantes e estabilizar base de dados SST
-- Data: 2026-04-27
-- Bloco 1: Estabilização da base

-- ============================================
-- 1. Tabela de Configuração PCMSO (NR-7)
-- Armazena dados da clínica e responsáveis
-- ============================================

CREATE TABLE IF NOT EXISTS public.matriz_pcmso_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
    responsavel_tecnico TEXT,
    crm_responsavel TEXT,
    clinica_nome TEXT,
    clinica_cnpj TEXT,
    clinica_endereco TEXT,
    clinica_telefone TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_empresa_config UNIQUE(empresa_id)
);

ALTER TABLE public.matriz_pcmso_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin total matriz_pcmso_config" ON public.matriz_pcmso_config FOR ALL USING (public.is_admin());
CREATE POLICY "Empresa ve propria config" ON public.matriz_pcmso_config FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));

COMMENT ON TABLE public.matriz_pcmso_config IS 'Configuração do PCMSO por empresa (NR-7)';

-- ============================================
-- 2. Tabela de Controle de Exames
-- Usada para rastrear exames periódicos
-- ============================================

CREATE TABLE IF NOT EXISTS public.controle_exames (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
    trabajador_id UUID REFERENCES public.trabalhadores(id),
    tipo_exame TEXT NOT NULL,
    data_vencimento DATE NOT NULL,
    status TEXT DEFAULT 'pendente' CHECK (status IN ('pendente', 'realizado', 'vencido')),
    observacoes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.controle_exames ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin total controle_exames" ON public.controle_exames FOR ALL USING (public.is_admin());
CREATE POLICY "Empresa ve proprio controle_exames" ON public.controle_exames FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));

COMMENT ON TABLE public.controle_exames IS 'Controle de exames periódicos por trabalhador';

-- ============================================
-- 3. Verificar se pcmso_exames tem a coluna inventario_id
-- Se não existir, adicionar
-- ============================================

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'pcmso_exames' AND column_name = 'inventario_id'
    ) THEN
        ALTER TABLE public.pcmso_exames ADD COLUMN inventario_id UUID REFERENCES public.pgr_inventario(id) ON DELETE CASCADE;
    END IF;
END $$;

-- ============================================
-- 4. Verificar se pcmso_exames tem a coluna id_ghe
-- Adicionar se não existir (para linking com GHE)
-- ============================================

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'pcmso_exames' AND column_name = 'id_ghe'
    ) THEN
        ALTER TABLE public.pcmso_exames ADD COLUMN id_ghe UUID REFERENCES public.ghe(id) ON DELETE SET NULL;
    END IF;
END $$;

-- ============================================
-- 5. Adicionar campos que podem estar faltando em pgr_inventario
-- ============================================

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'pgr_inventario' AND column_name = 'perigo_fator_risco'
    ) THEN
        ALTER TABLE public.pgr_inventario ADD COLUMN perigo_fator_risco TEXT;
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'pgr_inventario' AND column_name = 'fonte_geradora'
    ) THEN
        ALTER TABLE public.pgr_inventario ADD COLUMN fonte_geradora TEXT;
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'pgr_inventario' AND column_name = 'lesoes_agravos'
    ) THEN
        ALTER TABLE public.pgr_inventario ADD COLUMN lesoes_agravos TEXT;
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'pgr_inventario' AND column_name = 'medidas_preexistentes'
    ) THEN
        ALTER TABLE public.pgr_inventario ADD COLUMN medidas_preexistentes TEXT;
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'pgr_inventario' AND column_name = 'funcao_nome'
    ) THEN
        ALTER TABLE public.pgr_inventario ADD COLUMN funcao_nome TEXT;
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'pgr_inventario' AND column_name = 'grau_risco'
    ) THEN
        ALTER TABLE public.pgr_inventario ADD COLUMN grau_risco INTEGER;
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'pgr_inventario' AND column_name = 'medidas_controle'
    ) THEN
        ALTER TABLE public.pgr_inventario ADD COLUMN medidas_controle TEXT;
    END IF;
END $$;

-- ============================================
-- 6. Verificar e adicionar campos em pgr_plano_acao
-- ============================================

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'pgr_plano_acao' AND column_name = 'medida_prevencao'
    ) THEN
        ALTER TABLE public.pgr_plano_acao ADD COLUMN medida_prevencao TEXT;
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'pgr_plano_acao' AND column_name = 'tipo_medida'
    ) THEN
        ALTER TABLE public.pgr_plano_acao ADD COLUMN tipo_medida TEXT DEFAULT 'Administrativa';
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'pgr_plano_acao' AND column_name = 'responsavel'
    ) THEN
        ALTER TABLE public.pgr_plano_acao ADD COLUMN responsavel TEXT;
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'pgr_plano_acao' AND column_name = 'prazo'
    ) THEN
        ALTER TABLE public.pgr_plano_acao ADD COLUMN prazo DATE;
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'pgr_plano_acao' AND column_name = 'score_gut'
    ) THEN
        ALTER TABLE public.pgr_plano_acao ADD COLUMN score_gut INTEGER;
    END IF;
    
    -- Garantir coluna inventario_id
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'pgr_plano_acao' AND column_name = 'inventario_id'
    ) THEN
        ALTER TABLE public.pgr_plano_acao ADD COLUMN inventario_id UUID REFERENCES public.pgr_inventario(id) ON DELETE SET NULL;
    END IF;
END $$;

SELECT 'Migration 014 aplicada: tabelas estabilizadas!' AS resultado;