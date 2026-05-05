-- Migration: 017_receita_treinamentos.sql
-- Objetivo: Motor de receita automática baseado em treinamentos obrigatórios
-- Data: 2026-04-27
-- Bloco 5: Receita Potencial

-- ============================================
-- 1. Tabela de mapeamento risco → NR/Treinamento
-- ============================================

CREATE TABLE IF NOT EXISTS public.treinamentos_obrigatorios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nr_norma TEXT NOT NULL,
    descricao TEXT NOT NULL,
    duracao_horas INTEGER NOT NULL,
    validade_meses INTEGER DEFAULT 12,
    ativo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT nr_unica UNIQUE(nr_norma)
);

-- ============================================
-- 2. Tabela de riscos por função que exigem treinamento
-- ============================================

CREATE TABLE IF NOT EXISTS public.funcao_treinamentos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    funcao_cbo TEXT,
    funcao_nome TEXT NOT NULL,
    treinamento_obrigatorio_id UUID REFERENCES public.treinamentos_obrigatorios(id) ON DELETE CASCADE,
    empresa_id UUID REFERENCES public.empresas(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT funcao_treinamento_unica UNIQUE(funcao_nome, empresa_id, treinamento_obrigatorio_id)
);

-- ============================================
-- 3. VIEW: Receita Potencial
-- Identifica trabalhadores com treinamentos vencidos
-- ============================================

DROP VIEW IF EXISTS public.vw_receita_treinamentos;

CREATE OR REPLACE VIEW public.vw_receita_treinamentos AS
WITH基础 AS (
    SELECT 
        t.id AS trabalhador_id,
        t.nome AS trabalhador_nome,
        t.cargo AS funcao_nome,
        t.empresa_id,
        e.nome_fantasia AS empresa_nome,
        tt.id AS matricula_id,
        tt.status AS matricula_status,
        tt.data_conclusao,
        tr.nr_norma,
        tr.descricao AS treinamento_desc,
        tr.duracao_horas,
        tr.validade_meses,
        tr.id AS treinamento_obrigatorio_id
    FROM public.trabalhadores t
    JOIN public.empresas e ON e.id = t.empresa_id
    LEFT JOIN public.treinamento_trabalhador tt ON tt.trabalhador_id = t.id
    LEFT JOIN public.treinamentos tr ON tr.id = tt.treinamento_id
    WHERE t.status_vinculo = 'ativo'
),
vencidos AS (
    SELECT 
        emp.id AS empresa_id,
        emp.nome_fantasia AS empresa_nome,
        COUNT(DISTINCT b.trabalhador_id) AS trabalhadores_vencidos,
        COUNT(*) AS total_treinamentos_vencidos,
        string_agg(DISTINCT b.nr_norma, ', ') AS nrs_vencidas
    FROM基础 b
    JOIN empresas emp ON emp.id = b.empresa_id
    WHERE b.matricula_status = 'concluido'
      AND b.data_conclusao IS NOT NULL
      AND b.validade_meses IS NOT NULL
      AND (b.data_conclusao + (b.validade_meses || ' months')::interval) < CURRENT_DATE
    GROUP BY emp.id, emp.nome_fantasia
),
nao_iniciados AS (
    SELECT 
        emp.id AS empresa_id,
        emp.nome_fantasia AS empresa_nome,
        COUNT(DISTINCT b.trabalhador_id) AS trabalhadores_nao_iniciados,
        COUNT(*) AS total_treinamentos_nao_iniciados,
        string_agg(DISTINCT b.nr_norma, ', ') AS nrs_faltando
    FROM基础 b
    JOIN empresas emp ON emp.id = b.empresa_id
    WHERE b.matricula_status IN ('nao_iniciado', NULL)
      AND b.nr_norma IS NOT NULL
    GROUP BY emp.id, emp.nome_fantasia
)
SELECT 
    v.empresa_id,
    v.empresa_nome,
    COALESCE(v.trabalhadores_vencidos, 0) AS trabajadores_vencidos,
    COALESCE(n.trabalhadores_nao_iniciados, 0) AS trabalhadores_nao_iniciados,
    COALESCE(v.total_treinamentos_vencidos, 0) + COALESCE(n.total_treinamentos_nao_iniciados, 0) AS total_servicos_pendentes,
    COALESCE(v.nrs_vencidas, '') || 
        CASE WHEN v.nrs_vencidas IS NOT NULL AND n.nrs_faltando IS NOT NULL THEN ', ' ELSE '' END ||
        COALESCE(n.nrs_faltando, '') AS nrs_pendentes,
    (
        COALESCE(v.trabalhadores_vencidos, 0) + COALESCE(n.trabalhadores_nao_iniciados, 0)
    ) * 150.00 AS receita_estimada
FROM vencidos v
FULL OUTER JOIN nao_iniciados n ON n.empresa_id = v.empresa_id
ORDER BY receita_estimada DESC;

-- ============================================
-- 4. VIEW detalhada por trabalhador
-- ============================================

DROP VIEW IF EXISTS public.vw_treinamentos_trabalhador;

CREATE OR REPLACE VIEW public.vw_treinamentos_trabalhador AS
SELECT 
    t.id AS trabalhador_id,
    t.nome AS trabalhador_nome,
    t.cargo AS funcao_nome,
    t.empresa_id,
    e.nome_fantasia AS empresa_nome,
    tr.id AS treinamento_id,
    tr.titulo AS treinamento_titulo,
    tr.nr_norma,
    tr.validade_meses,
    tt.status AS status_matricula,
    tt.data_conclusao,
    tt.data_conclusao + (tr.validade_meses || ' months')::interval AS data_vencimento,
    CASE 
        WHEN tt.status = 'concluido' AND tt.data_conclusao IS NOT NULL 
             AND (tt.data_conclusao + (tr.validade_meses || ' months')::interval) < CURRENT_DATE 
        THEN 'VENCIDO'
        WHEN tt.status = 'nao_iniciado' OR tt.status IS NULL THEN 'PENDENTE'
        WHEN tt.status = 'concluido' AND (tt.data_conclusao + (tr.validade_meses || ' months')::interval) >= CURRENT_DATE THEN 'EM_DIA'
        ELSE 'EM_ANDAMENTO'
    END AS status_validacao
FROM public.trabalhadores t
JOIN public.empresas e ON e.id = t.empresa_id
LEFT JOIN public.treinamento_trabalhador tt ON tt.trabalhador_id = t.id
LEFT JOIN public.treinamentos tr ON tr.id = tt.treinamento_id
WHERE t.status_vinculo = 'ativo'
ORDER BY t.nome, tr.nr_norma;

-- ============================================
-- 5. Inserir treinamentos obrigatórios base (NRs principais)
-- ============================================

INSERT INTO public.treinamentos_obrigatorios (nr_norma, descricao, duracao_horas, validade_meses) VALUES
('NR-01', 'Disposições Gerais e Gerenciamento de Riscos', 4, 24),
('NR-05', 'CIPA - Comissão Interna de Prevenção de Acidentes', 20, 12),
('NR-06', 'Equipamentos de Proteção Individual', 4, 12),
('NR-07', 'Programa de Controle Médico de Saúde Ocupacional', 4, 12),
('NR-09', 'Programa de Prevenção de Riscos Ambientais', 4, 12),
('NR-10', 'Segurança em Instalações Elétricas', 40, 12),
('NR-11', 'Operação de Empilhadeiras', 8, 12),
('NR-12', 'Segurança em Máquinas e Equipamentos', 8, 12),
('NR-17', 'Ergonomia', 4, 24),
('NR-18', 'Segurança na Construção Civil', 8, 12),
('NR-20', 'Segurança e Saúde no Trabalho com Inflamáveis e Combustíveis', 4, 12),
('NR-33', 'Trabalho em Altura', 8, 12),
('NR-35', 'Trabalho em Altura', 8, 12),
('NR-38', 'Segurança e Saúde no Trabalho na Indústria da Construção', 4, 12)
ON CONFLICT (nr_norma) DO NOTHING;

-- ============================================
-- 6. RLS para novas tabelas
-- ============================================

ALTER TABLE public.treinamentos_obrigatorios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.funcao_treinamentos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Todos veem treinamentos_obrigatorios" ON public.treinamentos_obrigatorios FOR SELECT USING (ativo = true);
CREATE POLICY "Admin gerencia treinamentos_obrigatorios" ON public.treinamentos_obrigatorios FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Admin gerencia funcao_treinamentos" ON public.funcao_treinamentos FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Empresa ve funcao_treinamentos" ON public.funcao_treinamentos FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));

-- ============================================
-- 7. Comentários
-- ============================================

COMMENT ON TABLE public.treinamentos_obrigatorios IS 'Catálogo de treinamentos obrigatórios por NR';
COMMENT ON TABLE public.funcao_treinamentos IS 'Mapeamento função → treinamentos obrigatórios';
COMMENT ON VIEW public.vw_receita_treinamentos IS 'Receita potencial por empresa';
COMMENT ON VIEW public.vw_treinamentos_trabalhador IS 'Status de treinamentos por trabalhador';

SELECT 'Migration 017 aplicada: motor de receita de treinamentos configurado!' AS resultado;