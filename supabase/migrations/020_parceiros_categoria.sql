-- ============================================================
-- MIGRATION 020: Expansão da tabela parceiros
-- Adiciona campos para estratégia de captação PME
-- Categorias: Contabilidade, Administradora, Consultoria de RH
-- ============================================================

-- Adicionar coluna categoria (substitui o campo tipo genérico)
ALTER TABLE public.parceiros
    ADD COLUMN IF NOT EXISTS categoria TEXT DEFAULT 'Contabilidade'
        CHECK (categoria IN ('Contabilidade', 'Administradora', 'Consultoria de RH'));

-- Adicionar nome do responsável pelo parceiro
ALTER TABLE public.parceiros
    ADD COLUMN IF NOT EXISTS responsavel TEXT;

-- Adicionar WhatsApp separado do telefone (para automação)
ALTER TABLE public.parceiros
    ADD COLUMN IF NOT EXISTS whatsapp TEXT;

-- Adicionar cidade e estado para filtros regionais
ALTER TABLE public.parceiros
    ADD COLUMN IF NOT EXISTS cidade TEXT;

ALTER TABLE public.parceiros
    ADD COLUMN IF NOT EXISTS estado TEXT;

-- Adicionar campo de observações livres
ALTER TABLE public.parceiros
    ADD COLUMN IF NOT EXISTS observacoes TEXT;

-- Definir categoria padrão para registros existentes sem valor
UPDATE public.parceiros
SET categoria = 'Contabilidade'
WHERE categoria IS NULL;

SELECT 'Migration 020: Parceiros expandidos com sucesso!' AS resultado;
