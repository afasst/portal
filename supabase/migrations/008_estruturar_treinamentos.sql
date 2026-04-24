-- Migration: 008_estruturar_treinamentos.sql
-- Objetivo: Criar tabelas de treinamentos EAD para catálogo e progresso de trabalhadores
-- Data: 2026-04-24
-- Módulo: EAD e Treinamentos
-- Dependências: Nenhuma
-- Impacto: Baixo - apenas cria tabelas novas

-- ============================================
-- Tabela: treinamentos
-- Descrição: Catálogo de treinamentos disponíveis na plataforma
-- Uso: Gestão de treinamentos obrigatórios, Capacitação e atualizações
-- ============================================

CREATE TABLE IF NOT EXISTS public.treinamentos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    titulo TEXT NOT NULL,
    descricao TEXT,
    tipo TEXT DEFAULT 'obrigatorio' CHECK (tipo IN ('obrigatorio', 'capacitacao', 'atualizacao', 'outro')),
    duracao_minutos INTEGER,
    validade_meses INTEGER,
    ativo BOOLEAN DEFAULT true,
    criado_em TIMESTAMPTZ DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT treinamentos_titulo_nao_vazio CHECK (titulo IS NOT NULL AND titulo <> '')
);

-- ============================================
-- Tabela: treinamento_conteudos
-- Descrição: Aulas, módulos ou conteúdos do treinamento
-- Uso: Estrutura hierárquica de vídeos, PDFs, avaliações
-- ============================================

CREATE TABLE IF NOT EXISTS public.treinamento_conteudos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    treinamento_id UUID NOT NULL REFERENCES public.treinamentos(id) ON DELETE CASCADE,
    titulo TEXT NOT NULL,
    tipo TEXT DEFAULT 'video' CHECK (tipo IN ('video', 'aula', 'arquivo', 'avaliacao')),
    url TEXT,
    arquivo_nome TEXT,
    ordem INTEGER DEFAULT 0,
    duracao_minutos INTEGER,
    ativo BOOLEAN DEFAULT true,
    criado_em TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT treinamento_conteudos_titulo_nao_vazio CHECK (titulo IS NOT NULL AND titulo <> '')
);

-- ============================================
-- Tabela: treinamento_trabalhador
-- Descrição: Matrícula e progresso do trabalhador no treinamento
-- Uso: Controle de conclusão, certificados e validade
-- ============================================

CREATE TABLE IF NOT EXISTS public.treinamento_trabalhador (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    treinamento_id UUID NOT NULL REFERENCES public.treinamentos(id) ON DELETE CASCADE,
    trabalhador_id UUID NOT NULL REFERENCES public.trabalhadores(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'nao_iniciado' CHECK (status IN ('nao_iniciado', 'em_andamento', 'concluido', 'expirado')),
    data_inicio TIMESTAMPTZ,
    data_conclusao TIMESTAMPTZ,
    progresso INTEGER DEFAULT 0 CHECK (progresso >= 0 AND progresso <= 100),
    certificado_url TEXT,
    criado_em TIMESTAMPTZ DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- Row Level Security
-- ============================================

ALTER TABLE public.treinamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.treinamento_conteudos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.treinamento_trabalhador ENABLE ROW LEVEL SECURITY;

-- Policy: Treinamentos ativos são públicos para consulta
CREATE POLICY "Usuarios veem treinamentos ativos" ON public.treinamentos
    FOR SELECT
    USING (ativo = true);

-- Policy: Admin gerencia treinamentos
CREATE POLICY "Admin gerencia treinamentos" ON public.treinamentos
    FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Policy: Conteúdos visíveis para trabalhadores matriculados
CREATE POLICY "Conteudos visiveis para matriculados" ON public.treinamento_conteudos
    FOR SELECT
    USING (
        treinamento_id IN (
            SELECT treinamento_id FROM public.treinamento_trabalhador
            WHERE trabalhador_id = auth.uid()
        )
    );

-- Policy: Admin gerencia matrículas
CREATE POLICY "Admin gerencia matriculas" ON public.treinamento_trabalhador
    FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Policy: Trabalhador vê suas próprias matrículas
CREATE POLICY "Trabalhador ve suas matriculas" ON public.treinamento_trabalhador
    FOR SELECT
    USING (
        trabalhador_id = auth.uid()
    );

-- Policy: Empresa vê matrículas dos seus trabalhadores
CREATE POLICY "Empresa ve matriculas_workers" ON public.treinamento_trabalhador
    FOR SELECT
    USING (
        trabalhador_id IN (
            SELECT id FROM public.trabalhadores
            WHERE empresa_id IN (
                SELECT id FROM public.empresas WHERE gestor_id = auth.uid()
            )
        )
    );

-- ============================================
-- Comentários para documentação
-- ============================================

COMMENT ON TABLE public.treinamentos IS 'Catálogo de treinamentos disponíveis';
COMMENT ON COLUMN public.treinamentos.id IS 'Identificador único';
COMMENT ON COLUMN public.treinamentos.titulo IS 'Título do treinamento';
COMMENT ON COLUMN public.treinamentos.descricao IS 'Descrição do conteúdo';
COMMENT ON COLUMN public.treinamentos.tipo IS 'Tipo: obrigatorio, capacitacao, atualizacao, outro';
COMMENT ON COLUMN public.treinamentos.duracao_minutos IS 'Duração em minutos';
COMMENT ON COLUMN public.treinamentos.validade_meses IS 'Validade em meses para renovación';
COMMENT ON COLUMN public.treinamentos.ativo IS 'Se está ativo para uso';

COMMENT ON TABLE public.treinamento_conteudos IS 'Conteúdos/aulas do treinamento';
COMMENT ON COLUMN public.treinamento_conteudos.id IS 'Identificador único';
COMMENT ON COLUMN public.treinamento_conteudos.treinamento_id IS 'FK para treinamento';
COMMENT ON COLUMN public.treinamento_conteudos.titulo IS 'Título do conteúdo';
COMMENT ON COLUMN public.treinamento_conteudos.tipo IS 'Tipo: video, aula, arquivo, avaliacao';
COMMENT ON COLUMN public.treinamento_conteudos.url IS 'URL do conteúdo';
COMMENT ON COLUMN public.treinamento_conteudos.ordem IS 'Ordem de exibição';
COMMENT ON COLUMN public.treinamento_conteudos.duracao_minutos IS 'Duração em minutos';

COMMENT ON TABLE public.treinamento_trabalhador IS 'Matrícula e progresso do trabalhador';
COMMENT ON COLUMN public.treinamento_trabalhador.id IS 'Identificador único';
COMMENT ON COLUMN public.treinamento_trabalhador.treinamento_id IS 'FK para treinamento';
COMMENT ON COLUMN public.treinamento_trabalhador.trabalhador_id IS 'FK para trabalhador';
COMMENT ON COLUMN public.treinamento_trabalhador.status IS 'Status: nao_iniciado, em_andamento, concluido, expirado';
COMMENT ON COLUMN public.treinamento_trabalhador.data_inicio IS 'Data de início';
COMMENT ON COLUMN public.treinamento_trabalhador.data_conclusao IS 'Data de conclusão';
COMMENT ON COLUMN public.treinamento_trabalhador.progresso IS 'Porcentagem de progresso (0-100)';
COMMENT ON COLUMN public.treinamento_trabalhador.certificado_url IS 'URL do certificado gerado';