-- Migration: 003_criar_importacoes.sql
-- Objetivo: Criar tabela de importações para rastrear uploads, planilhas e documentos importados
-- Data: 2026-04-24
-- Módulo: Importação de Dados
-- Dependências: Nenhuma
-- Impacto: Baixo - apenas cria tabela nova

-- ============================================
-- Tabela: importacoes
-- Descrição: Rastrear operações de importação de dados (trabalhadores, empresas, documentos)
-- Uso: Auditoria de imports, controle de qualidade, reprocessamento em caso de erro
-- ============================================

-- Criar tabela importacoes
CREATE TABLE IF NOT EXISTS public.importacoes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tipo TEXT NOT NULL CHECK (tipo IN ('trabalhadores', 'empresas', 'documentos', 'movimentacoes')),
    origem TEXT CHECK (origem IN ('admin', 'parceiro', 'cliente', 'sistema')),
    usuario_id UUID REFERENCES public.perfis(id) ON DELETE SET NULL,
    empresa_id UUID REFERENCES public.empresas(id) ON DELETE SET NULL,
    parceiro_id UUID REFERENCES public.parceiros(id) ON DELETE SET NULL,
    arquivo_url TEXT,
    arquivo_nome TEXT,
    arquivo_mime TEXT,
    linhas_total INTEGER DEFAULT 0 CHECK (linhas_total >= 0),
    linhas_aceitas INTEGER DEFAULT 0 CHECK (linhas_aceitas >= 0),
    linhas_rejeitadas INTEGER DEFAULT 0 CHECK (linhas_rejeitadas >= 0),
    erros_json JSONB,
    status TEXT DEFAULT 'pendente' CHECK (status IN ('pendente', 'processando', 'concluido', 'erro', 'cancelado')),
    criado_em TIMESTAMPTZ DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- Row Level Security
-- ============================================

-- Ativar RLS
ALTER TABLE public.importacoes ENABLE ROW LEVEL SECURITY;

-- Policy: Admin tem acesso total
CREATE POLICY "Admin gerencia importacoes" ON public.importacoes
    FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Policy: Parceiro vê importações vinculadas ao próprio parceiro ou às empresas da sua carteira
CREATE POLICY "Parceiro ve importacoes da carteira" ON public.importacoes
    FOR SELECT
    USING (
        -- Own imports
        usuario_id = auth.uid()
        OR
        -- Imports from his companies
        empresa_id IN (
            SELECT id FROM public.empresas WHERE parceiro_id = auth.uid()
        )
    );

-- Policy: Cliente vê importações da própria empresa
CREATE POLICY "Empresa ve suas importacoes" ON public.importacoes
    FOR SELECT
    USING (
        empresa_id IN (
            SELECT id FROM public.empresas WHERE gestor_id = auth.uid()
        )
    );

-- ============================================
-- Comentários para documentação
-- ============================================

COMMENT ON TABLE public.importacoes IS 'Tabela de rastreamento de importações de dados (trabalhadores, empresas, documentos)';
COMMENT ON COLUMN public.importacoes.id IS 'Identificador único da importação';
COMMENT ON COLUMN public.importacoes.tipo IS 'Tipo de importação: trabalhadores, empresas, documentos, movimentacoes';
COMMENT ON COLUMN public.importacoes.origem IS 'Origem da importação: admin, parceiro, cliente, sistema';
COMMENT ON COLUMN public.importacoes.usuario_id IS 'Usuário que realizou a importação';
COMMENT ON COLUMN public.importacoes.empresa_id IS 'Empresa relacionada à importação';
COMMENT ON COLUMN public.importacoes.parceiro_id IS 'Parceiro relacionado à importação';
COMMENT ON COLUMN public.importacoes.arquivo_url IS 'URL do arquivo importado no storage';
COMMENT ON COLUMN public.importacoes.arquivo_nome IS 'Nome original do arquivo';
COMMENT ON COLUMN public.importacoes.arquivo_mime IS 'Tipo MIME do arquivo';
COMMENT ON COLUMN public.importacoes.linhas_total IS 'Total de linhasprocessadas';
COMMENT ON COLUMN public.importacoes.linhas_aceitas IS 'Linhas importadas com sucesso';
COMMENT ON COLUMN public.importacoes.linhas_rejeitadas IS 'Linhas rejeitadas por erro';
COMMENT ON COLUMN public.importacoes.erros_json IS 'JSON com detalhes dos erros por linha';
COMMENT ON COLUMN public.importacoes.status IS 'Status: pendente, processando, concluido, erro, cancelado';
COMMENT ON COLUMN public.importacoes.criado_em IS 'Data/hora de criação do registro';
COMMENT ON COLUMN public.importacoes.atualizado_em IS 'Data/hora da última atualização';