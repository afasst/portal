-- Migration: 018_tarefas_sst.sql
-- Objetivo: Sistema de tarefas SST com geração automática por regras
-- Data: 2026-04-27
-- Bloco: Tarefas Operacionais SST

-- ============================================
-- 1. Tabela de tarefas SST
-- ============================================

CREATE TABLE IF NOT EXISTS public.tarefas_sst (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
    trabalhador_id UUID REFERENCES public.trabalhadores(id) ON DELETE SET NULL,
    
    tipo_tarefa TEXT NOT NULL CHECK (tipo_tarefa IN (
        'ASO', 'PGR', 'PCMSO', 'eSocial', 'Treinamento', 'Laudo', 
        'CIPA', 'CAT', 'Auditoria', 'Revisao', 'Outro'
    )),
    descricao TEXT NOT NULL,
    prioridade TEXT NOT NULL DEFAULT 'media' CHECK (prioridade IN ('alta', 'media', 'baixa')),
    status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'em_andamento', 'concluido')),
    
    responsavel_id UUID REFERENCES public.perfis(id) ON DELETE SET NULL,
    
    data_vencimento DATE,
    data_conclusao DATE,
    
    origem_tarefa TEXT,
    referencia_id UUID,
    
    obs TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 2. VIEW com dados relacionados
-- ============================================

DROP VIEW IF EXISTS public.vw_tarefas_sst;

CREATE OR REPLACE VIEW public.vw_tarefas_sst AS
SELECT 
    t.id,
    t.empresa_id,
    e.nome_fantasia AS empresa_nome,
    e.cnpj AS empresa_cnpj,
    t.trabalhador_id,
    tr.nome AS trabalhador_nome,
    t.tipo_tarefa,
    t.descricao,
    t.prioridade,
    t.status,
    t.responsavel_id,
    res.nome AS responsavel_nome,
    t.data_vencimento,
    t.data_conclusao,
    t.obs,
    t.created_at,
    
    CASE 
        WHEN t.status = 'concluido' THEN 'Concluída'
        WHEN t.status = 'em_andamento' THEN 'Em Andamento'
        WHEN t.data_vencimento < CURRENT_DATE AND t.status = 'pendente' THEN 'ATRASADA'
        ELSE 'Pendente'
    END AS status_display,
    
    CASE 
        WHEN t.prioridade = 'alta' THEN 1
        WHEN t.prioridade = 'media' THEN 2
        ELSE 3
    END AS prioridade_ordem

FROM public.tarefas_sst t
LEFT JOIN public.empresas e ON e.id = t.empresa_id
LEFT JOIN public.trabalhadores tr ON tr.id = t.trabalhador_id
LEFT JOIN public.perfis res ON res.id = t.responsavel_id
ORDER BY prioridade_ordem, t.data_vencimento ASC NULLS LAST;

-- ============================================
-- 3. VIEW Resumo para Dashboard
-- ============================================

DROP VIEW IF EXISTS public.vw_tarefas_sst_resumo;

CREATE OR REPLACE VIEW public.vw_tarefas_sst_resumo AS
SELECT 
    (SELECT COUNT(*) FROM public.tarefas_sst WHERE status = 'pendente') AS pendentes,
    (SELECT COUNT(*) FROM public.tarefas_sst WHERE status = 'em_andamento') AS em_andamento,
    (SELECT COUNT(*) FROM public.tarefas_sst WHERE status = 'concluido' AND DATE(data_conclusao) = CURRENT_DATE) AS concluidas_hoje,
    (SELECT COUNT(*) FROM public.tarefas_sst WHERE data_vencimento < CURRENT_DATE AND status = 'pendente') AS atrasadas,
    (SELECT COUNT(*) FROM public.tarefas_sst WHERE prioridade = 'alta' AND status = 'pendente') AS altas_pendentes;

-- ============================================
-- 4. Função: Gerar tarefas automáticas
-- ============================================

CREATE OR REPLACE FUNCTION public.fn_gerar_tarefas_sst()
RETURNS TABLE (tarefas_criadas INTEGER, erros TEXT[]) AS $$
DECLARE
    v_count INTEGER := 0;
    v_erros TEXT[] := '{}';
    v_now TIMESTAMPTZ := NOW();
    
    -- Cursors para buscar dados
    emp RECORD;
    trab RECORD;
BEGIN
    -- 1. Criar tarefas para ASOs vencidos
    FOR emp IN
        SELECT DISTINCT a.empresa_id, e.nome_fantasia
        FROM public.asos a
        JOIN public.empresas e ON e.id = a.empresa_id
        WHERE a.status = 'pendente' 
          AND a.data_vencimento < CURRENT_DATE
          AND NOT EXISTS (
              SELECT 1 FROM public.tarefas_sst t 
              WHERE t.empresa_id = a.empresa_id 
                AND t.tipo_tarefa = 'ASO' 
                AND t.origem_tarefa = 'aso_vencido'
                AND t.status = 'pendente'
          )
    LOOP
        BEGIN
            INSERT INTO public.tarefas_sst (
                empresa_id, tipo_tarefa, descricao, prioridade, status,
                data_vencimento, origem_tarefa, created_at, updated_at
            ) VALUES (
                emp.empresa_id, 'ASO', 
                'Realizar ASO de trabalhadores com exame vencido', 
                'alta', 'pendente', 
                CURRENT_DATE, 'aso_vencido', v_now, v_now
            );
            v_count := v_count + 1;
        EXCEPTION WHEN OTHERS THEN
            v_erros := array_append(v_erros, 'Erro ASO: ' || SQLERRM);
        END;
    END LOOP;

    -- 2. Criar tarefas para empresas sem PGR vigente
    FOR emp IN
        SELECT e.id AS empresa_id, e.nome_fantasia
        FROM public.empresas e
        WHERE e.status = 'ativo'
          AND NOT EXISTS (
              SELECT 1 FROM public.documentos d
              WHERE d.empresa_id = e.id
                AND d.tipo = 'PGR'
                AND d.status = 'ativo'
                AND (d.validade IS NULL OR d.validade >= CURRENT_DATE)
          )
          AND NOT EXISTS (
              SELECT 1 FROM public.tarefas_sst t
              WHERE t.empresa_id = e.id
                AND t.tipo_tarefa = 'PGR'
                AND t.origem_tarefa = 'pgr_ausente'
                AND t.status = 'pendente'
          )
    LOOP
        BEGIN
            INSERT INTO public.tarefas_sst (
                empresa_id, tipo_tarefa, descricao, prioridade, status,
                data_vencimento, origem_tarefa, created_at, updated_at
            ) VALUES (
                emp.empresa_id, 'PGR',
                'Elaborar ou atualizar o Programa de Gerenciamento de Riscos (PGR)',
                'alta', 'pendente',
                CURRENT_DATE + INTERVAL '30 days', 'pgr_ausente', v_now, v_now
            );
            v_count := v_count + 1;
        EXCEPTION WHEN OTHERS THEN
            v_erros := array_append(v_erros, 'Erro PGR: ' || SQLERRM);
        END;
    END LOOP;

    -- 3. Criar tarefas para empresas sem PCMSO vigente
    FOR emp IN
        SELECT e.id AS empresa_id, e.nome_fantasia
        FROM public.empresas e
        WHERE e.status = 'ativo'
          AND NOT EXISTS (
              SELECT 1 FROM public.documentos d
              WHERE d.empresa_id = e.id
                AND d.tipo = 'PCMSO'
                AND d.status = 'ativo'
                AND (d.validade IS NULL OR d.validade >= CURRENT_DATE)
          )
          AND NOT EXISTS (
              SELECT 1 FROM public.tarefas_sst t
              WHERE t.empresa_id = e.id
                AND t.tipo_tarefa = 'PCMSO'
                AND t.origem_tarefa = 'pcmso_ausente'
                AND t.status = 'pendente'
          )
    LOOP
        BEGIN
            INSERT INTO public.tarefas_sst (
                empresa_id, tipo_tarefa, descricao, prioridade, status,
                data_vencimento, origem_tarefa, created_at, updated_at
            ) VALUES (
                emp.empresa_id, 'PCMSO',
                'Elaborar ou atualizar o Programa de Controle Médico de Saúde Ocupacional (PCMSO)',
                'alta', 'pendente',
                CURRENT_DATE + INTERVAL '30 days', 'pcmso_ausente', v_now, v_now
            );
            v_count := v_count + 1;
        EXCEPTION WHEN OTHERS THEN
            v_erros := array_append(v_erros, 'Erro PCMSO: ' || SQLERRM);
        END;
    END LOOP;

    -- 4. Criar tarefas para erros eSocial
    FOR emp IN
        SELECT DISTINCT m.empresa_id, e.nome_fantasia
        FROM public.movimentacoes_mensais m
        JOIN public.empresas e ON e.id = m.empresa_id
        WHERE m.status_afa = 'erro'
          AND NOT EXISTS (
              SELECT 1 FROM public.tarefas_sst t
              WHERE t.empresa_id = m.empresa_id
                AND t.tipo_tarefa = 'eSocial'
                AND t.origem_tarefa = 'esocial_erro'
                AND t.status = 'pendente'
          )
    LOOP
        BEGIN
            INSERT INTO public.tarefas_sst (
                empresa_id, tipo_tarefa, descricao, prioridade, status,
                data_vencimento, origem_tarefa, created_at, updated_at
            ) VALUES (
                emp.empresa_id, 'eSocial',
                'Verificar e corrigir erros no processamento eSocial',
                'alta', 'pendente',
                CURRENT_DATE + INTERVAL '5 days', 'esocial_erro', v_now, v_now
            );
            v_count := v_count + 1;
        EXCEPTION WHEN OTHERS THEN
            v_erros := array_append(v_erros, 'Erro eSocial: ' || SQLERRM);
        END;
    END LOOP;

    RETURN QUERY SELECT v_count, v_erros;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 5. RLS
-- ============================================

ALTER TABLE public.tarefas_sst ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin total tarefas_sst" ON public.tarefas_sst
    FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Empresa ve tarefas_sst" ON public.tarefas_sst
    FOR SELECT USING (
        empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid())
    );

-- ============================================
-- 6. Comentários
-- ============================================

COMMENT ON TABLE public.tarefas_sst IS 'Tarefas SST com geração automática por regras';
COMMENT ON FUNCTION public.fn_gerar_tarefas_sst() IS 'Gera tarefas automaticamente: ASO vencido, PGR ausente, PCMSO ausente, eSocial erro';
COMMENT ON VIEW public.vw_tarefas_sst IS 'Tarefas SST com dados relacionados';

SELECT 'Migration 018 aplicada: tarefas SST com regras automáticas criadas!' AS resultado;