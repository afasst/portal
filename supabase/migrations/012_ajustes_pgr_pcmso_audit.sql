-- Migration: 012_ajustes_pgr_pcmso_audit.sql
-- Objetivo: Adicionar campos de auditoria e conformidade NR-1 e NR-7
-- Data: 2026-04-27

-- 1. Ajustes no Inventário PGR
ALTER TABLE public.pgr_inventario 
ADD COLUMN IF NOT EXISTS exposicao_qualitativa TEXT DEFAULT 'Habitual e permanente',
ADD COLUMN IF NOT EXISTS grupo_exposto TEXT DEFAULT 'Todos os trabalhadores do GHE';

COMMENT ON COLUMN public.pgr_inventario.exposicao_qualitativa IS 'Descrição qualitativa da exposição (ex: Habitual e permanente)';
COMMENT ON COLUMN public.pgr_inventario.grupo_exposto IS 'Identificação do grupo de trabalhadores expostos ao risco';

-- 2. Criação da Tabela de Exames PCMSO (Matriz de Exames)
CREATE TABLE IF NOT EXISTS public.pcmso_exames (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
    inventario_id UUID NOT NULL REFERENCES public.pgr_inventario(id) ON DELETE CASCADE,
    exames TEXT NOT NULL,
    periodicidade TEXT DEFAULT '24 meses',
    tipo_exame TEXT DEFAULT 'Admissional, Periódico, Retorno, Mudança de Risco, Demissional',
    observacoes TEXT,
    criado_em TIMESTAMPTZ DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ DEFAULT NOW(),
    
    -- Garante uma única configuração de exames por risco identificado
    CONSTRAINT unique_exame_risco UNIQUE(empresa_id, inventario_id)
);

-- Ativar RLS
ALTER TABLE public.pcmso_exames ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Admin total pcmso_exames" ON public.pcmso_exames FOR ALL USING (public.is_admin());
CREATE POLICY "Empresa ve proprios pcmso_exames" ON public.pcmso_exames FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));

COMMENT ON TABLE public.pcmso_exames IS 'Matriz de exames médicos por risco ocupacional (NR-7)';
