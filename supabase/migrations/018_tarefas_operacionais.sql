-- Migration: 018_tarefas_operacionais.sql
-- Objetivo: Sistema de tarefas operacionais (workflow interno AFA)
-- Data: 2026-04-27
-- Sistema de gestão de tarefas operacionais

-- ============================================
-- 1. Tabela de tarefas operacionais
-- ============================================

CREATE TABLE IF NOT EXISTS public.tarefas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    titulo TEXT NOT NULL,
    descricao TEXT,
    tipo TEXT NOT NULL CHECK (tipo IN (
        'cadastro', 'documento', 'aso', 'treinamento', 'esocial', 
        'analise', 'revisao', 'aprovacao', 'outro'
    )),
    prioridade TEXT NOT NULL DEFAULT 'media' CHECK (prioridade IN ('baixa', 'media', 'alta', 'urgente')),
    status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'em_andamento', 'concluida', 'cancelada', 'bloqueada')),
    
    -- Vinculação
    empresa_id UUID REFERENCES public.empresas(id) ON DELETE SET NULL,
    trabalhador_id UUID REFERENCES public.trabalhadores(id) ON DELETE SET NULL,
    parceiro_id UUID REFERENCES public.parceiros(id) ON DELETE SET NULL,
    
    -- Responsabilidade
    responsavel_id UUID REFERENCES public.perfis(id) ON DELETE SET NULL,
    created_by UUID REFERENCES public.perfis(id) ON DELETE SET NULL,
    
    -- Datas
    data_prazo DATE,
    data_inicio DATE,
    data_conclusao DATE,
    
    -- Observações
    observacoes TEXT,
    
    -- Log
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 2. Tabela de comentários/seguimento de tarefas
-- ============================================

CREATE TABLE IF NOT EXISTS public.tarefa_comentarios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tarefa_id UUID NOT NULL REFERENCES public.tarefas(id) ON DELETE CASCADE,
    usuario_id UUID REFERENCES public.perfis(id) ON DELETE SET NULL,
    comentario TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 3. VIEW de tarefas com dados relacionados
-- ============================================

DROP VIEW IF EXISTS public.vw_tarefas;

CREATE OR REPLACE VIEW public.vw_tarefas AS
SELECT 
    t.id,
    t.titulo,
    t.descricao,
    t.tipo,
    t.prioridade,
    t.status,
    t.empresa_id,
    e.nome_fantasia AS empresa_nome,
    t.trabalhador_id,
    tr.nome AS trabalhador_nome,
    t.parceiro_id,
    p.nome AS parceiro_nome,
    t.responsavel_id,
    res.nome AS responsavel_nome,
    t.created_by,
    cr.nome AS criado_por_nome,
    t.data_prazo,
    t.data_inicio,
    t.data_conclusao,
    t.observacoes,
    t.created_at,
    t.updated_at,
    
    -- Cálculos
    CASE 
        WHEN t.status = 'concluida' THEN 'Concluída'
        WHEN t.status = 'cancelada' THEN 'Cancelada'
        WHEN t.data_prazo IS NOT NULL AND t.data_prazo < CURRENT_DATE AND t.status NOT IN ('concluida', 'cancelada') THEN 'Atrasada'
        WHEN t.status = 'em_andamento' THEN 'Em Andamento'
        ELSE 'Pendente'
    END AS status_display,
    
    CASE 
        WHEN t.prioridade = 'urgente' THEN 1
        WHEN t.prioridade = 'alta' THEN 2
        WHEN t.prioridade = 'media' THEN 3
        ELSE 4
    END AS prioridade_ordem

FROM public.tarefas t
LEFT JOIN public.empresas e ON e.id = t.empresa_id
LEFT JOIN public.trabalhadores tr ON tr.id = t.trabalhador_id
LEFT JOIN public.parceiros p ON p.id = t.parceiro_id
LEFT JOIN public.perfis res ON res.id = t.responsavel_id
LEFT JOIN public.perfis cr ON cr.id = t.created_by
ORDER BY prioridade_ordem, t.data_prazo ASC NULLS LAST;

-- ============================================
-- 4. VIEW de resumo do dashboard de tarefas
-- ============================================

DROP VIEW IF EXISTS public.vw_tarefas_resumo;

CREATE OR REPLACE VIEW public.vw_tarefas_resumo AS
SELECT 
    (SELECT COUNT(*) FROM public.tarefas WHERE status = 'pendente') AS pendentes,
    (SELECT COUNT(*) FROM public.tarefas WHERE status = 'em_andamento') AS em_andamento,
    (SELECT COUNT(*) FROM public.tarefas WHERE status = 'concluida' AND DATE(data_conclusao) = CURRENT_DATE) AS concluidas_hoje,
    (SELECT COUNT(*) FROM public.tarefas WHERE data_prazo < CURRENT_DATE AND status NOT IN ('concluida', 'cancelada')) AS atrasadas,
    (SELECT COUNT(*) FROM public.tarefas WHERE prioridade = 'urgente' AND status NOT IN ('concluida', 'cancelada')) AS urgentes;

-- ============================================
-- 5. RLS
-- ============================================

ALTER TABLE public.tarefas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tarefa_comentarios ENABLE ROW LEVEL SECURITY;

-- Tarefas: admin vê todas, usuário vê as suas
CREATE POLICY "Admin ve todas tarefas" ON public.tarefas
    FOR ALL USING (public.is_admin());

CREATE POLICY "Usuario ve tarefas creadas" ON public.tarefas
    FOR SELECT USING (created_by = auth.uid() OR responsavel_id = auth.uid());

CREATE POLICY "Usuario cria tarefas" ON public.tarefas
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Usuario atualiza suas tarefas" ON public.tarefas
    FOR UPDATE USING (created_by = auth.uid() OR responsavel_id = auth.uid());

-- Comentários
CREATE POLICY "Todos veem comentarios" ON public.tarefa_comentarios
    FOR SELECT USING (true);

CREATE POLICY "Admin gerencia comentarios" ON public.tarefa_comentarios
    FOR ALL USING (public.is_admin());

-- ============================================
-- 6. Função para atualizar status com log
-- ============================================

CREATE OR REPLACE FUNCTION public.fn_atualizar_tarefa()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    
    -- Log automático de conclusão
    IF NEW.status = 'concluida' AND OLD.status != 'concluida' THEN
        NEW.data_conclusao := CURRENT_DATE;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_atualizar_tarefa ON public.tarefas;
CREATE TRIGGER trg_atualizar_tarefa
    BEFORE UPDATE ON public.tarefas
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_atualizar_tarefa();

-- ============================================
-- 7. Comentários
-- ============================================

COMMENT ON TABLE public.tarefas IS 'Tarefas operacionais do workflow interno AFA';
COMMENT ON TABLE public.tarefa_comentarios IS 'Comentários e follow-up das tarefas';
COMMENT ON VIEW public.vw_tarefas IS 'Tarefas com dados relacionados';
COMMENT ON VIEW public.vw_tarefas_resumo IS 'Resumo para dashboard de tarefas';

SELECT 'Migration 018 aplicada: sistema de tarefas operacionais criado!' AS resultado;