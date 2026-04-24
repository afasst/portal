-- Migration: 011_expandir_trabalhadores.sql
-- Objetivo: Adicionar campos úteis na tabela trabalhadores sem remover existentes
-- Data: 2026-04-24
-- Módulo: Trabalhadores
-- Dependências: 001 (unidades)
-- Impacto: Baixo - apenas adiciona colunas (não remove dados)
-- Status: OPCIONAL - aplicar apenas se necessário

-- ============================================
-- Adicionar colunas opcionais
-- ============================================

-- Campos úteis para gestão de trabalhadores
ALTER TABLE public.trabalhadores 
    ADD COLUMN IF NOT EXISTS data_nascimento DATE,
    ADD COLUMN IF NOT EXISTS email TEXT,
    ADD COLUMN IF NOT EXISTS telefone TEXT,
    ADD COLUMN IF NOT EXISTS cbo TEXT,
    ADD COLUMN IF NOT EXISTS funcao TEXT,
    ADD COLUMN IF NOT EXISTS unidade_id UUID REFERENCES public.unidades(id);

-- ============================================
-- Comentários para documentação
-- ============================================

COMMENT ON COLUMN public.trabalhadores.data_nascimento IS 'Data de nascimento do trabalhador';
COMMENT ON COLUMN public.trabalhadores.email IS 'E-mail do trabalhador';
COMMENT ON COLUMN public.trabalhadores.telefone IS 'Telefone do trabalhador';
COMMENT ON COLUMN public.trabalhadores.cbo IS 'Código Brasileiro de Ocupações';
COMMENT ON COLUMN public.trabalhadores.funcao IS 'Função exercida';
COMMENT ON COLUMN public.trabalhadores.unidade_id IS 'FK para unidade de trabalho';

-- ============================================
-- Notas de segurança
-- ============================================

-- ATENÇÃO: RLS deve estar ativa nesta tabela
-- Verificar se RLS está habilitado antes de aplicar
-- Estes campos são opcionais - a tabela pode funcionar sem eles