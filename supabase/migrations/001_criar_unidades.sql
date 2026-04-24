-- Migration: 001_criar_unidades.sql
-- Objetivo: Criar tabela de unidades para suportar múltiplas unidades por empresa cliente
-- Data: 2026-04-24
-- Módulo: Gestão de Clientes/Empresas
-- Dependências: Nenhuma
-- Impacto: Baixo - apenas cria tabela nova

-- ============================================
-- Tabela: unidades
-- Descrição: Permite cadastrar múltiplas unidades/estabelecimentos por empresa cliente
-- Uso: Vincular trabalhadores, documentos, programas SST a unidades específicas
-- ============================================

-- Criar tabela unidades
CREATE TABLE IF NOT EXISTS public.unidades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
    nome TEXT NOT NULL,
    cnpj TEXT,
    endereco TEXT,
    status TEXT DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo')),
    criado_em TIMESTAMPTZ DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

-- Constraint única: uma empresa não pode ter duas unidades com o mesmo nome
CREATE UNIQUE INDEX IF NOT EXISTS unidades_empresa_nome_unique 
    ON public.unidades (empresa_id, nome) WHERE nome IS NOT NULL;

-- ============================================
-- Row Level Security
-- ============================================

-- Ativar RLS
ALTER TABLE public.unidades ENABLE ROW LEVEL SECURITY;

-- Policy: Admin tem acesso total
CREATE POLICY "Admin gerencia unidades" ON public.unidades
    FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Policy: Cliente vê apenas unidades da própria empresa
CREATE POLICY "Empresa ve suas unidades" ON public.unidades
    FOR SELECT
    USING (
        empresa_id IN (
            SELECT id FROM public.empresas 
            WHERE gestor_id = auth.uid()
        )
    );

-- Policy: Parceiro vê unidades das empresas da sua carteira
CREATE POLICY "Parceiro ve unidades da carteira" ON public.unidades
    FOR SELECT
    USING (
        empresa_id IN (
            SELECT id FROM public.empresas 
            WHERE parceiro_id = auth.uid()
        )
    );

-- ============================================
-- Comentários para documentação
-- ============================================

COMMENT ON TABLE public.unidades IS 'Tabela de unidades/estabelecimentos vinculados a empresas clientes';
COMMENT ON COLUMN public.unidades.id IS 'Identificador único da unidade';
COMMENT ON COLUMN public.unidades.empresa_id IS 'FK para empresa cliente a qual a unidade pertence';
COMMENT ON COLUMN public.unidades.nome IS 'Nome fantasia ou identificação da unidade';
COMMENT ON COLUMN public.unidades.cnpj IS 'CNPJ da unidade (opcional)';
COMMENT ON COLUMN public.unidades.endereco IS 'Endereço completo da unidade';
COMMENT ON COLUMN public.unidades.status IS 'Status: ativo ou inativo';
COMMENT ON COLUMN public.unidades.criado_em IS 'Data/hora de criação do registro';
COMMENT ON COLUMN public.unidades.atualizado_em IS 'Data/hora da última atualização';