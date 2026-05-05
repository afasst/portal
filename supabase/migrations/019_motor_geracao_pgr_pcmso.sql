-- Migration: 019_motor_geracao_pgr_pcmso.sql
-- Objetivo: Motor automático de geração de PGR e PCMSO
-- Data: 2026-04-27
-- Bloco: Motor de Receita - Geração Automática

-- ============================================
-- 1. Tabela: base_funcoes_riscos
-- Mapeamento função/CBO → riscos padrão
-- ============================================

CREATE TABLE IF NOT EXISTS public.base_funcoes_riscos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    funcao_cbo TEXT,
    funcao_nome TEXT NOT NULL,
    grupo_risco TEXT NOT NULL,
    riscos JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 2. Tabela: base_riscos_exames
-- Mapeamento risco → exames obrigatórios (NR-7)
-- ============================================

CREATE TABLE IF NOT EXISTS public.base_riscos_exames (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grupo_risco TEXT NOT NULL,
    risco TEXT,
    exames JSONB NOT NULL DEFAULT '[]'::jsonb,
    periodicidade TEXT DEFAULT 'Anual',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 3. Inserir dados base de funções e riscos
-- ============================================

INSERT INTO public.base_funcoes_riscos (funcao_nome, grupo_risco, riscos) VALUES
('Auxiliar Administrativo', 'Ergonômico', '["Postura sentada prolongada", "Movimentos repetitivos", "Stress"]'::jsonb),
('Analista de Recursos Humanos', 'Ergonômico', '["Stress", "Postura sentada prolongada", "Conflitos interpessoais"]'::jsonb),
('Analista Financeiro', 'Ergonômico', '["Stress", "Postura sentada prolongada", "Fadiga visual"]'::jsonb),
('Auxiliar de Produção', 'Físico', '["Ruído", "Vibração", "Postura ortostática"]'::jsonb),
('Operador de Máquinas', 'Mecânico', '["Partes móveis", "Ruído", "Vibração"]'::jsonb),
('Técnico de Segurança', 'Químico/Biológico', '["Exposição a químicos", "Manuseio de EPS", "Visitas a áreas de risco"]'::jsonb),
('Motorista', 'Ergonômico/Físico', '["Postura sentada prolongada", "Vibração whole body", "Stress"]'::jsonb),
('Operador de Empilhadeira', 'Mecânico', '["Risco de tombamento", "Ruído", "Vibração"]'::jsonb),
('Soldador', 'Químico/Físico', '["Fumos metálicos", "Radiação UV", "Ruído"]'::jsonb),
('Pedreiro', 'Físico/Mecânico', '["Exposição a poeiras", "Quedas de altura", "Esforço físico"]'::jsonb),
('Eletricista', 'Elétrico', '["Choque elétrico", "Arco elétrico", "Trabalho em altura"]'::jsonb),
('Analista de TI', 'Ergonômico', '["Fadiga visual", "Postura sentada prolongada", "Sedentarismo"]'::jsonb)
ON CONFLICT DO NOTHING;

-- ============================================
-- 4. Inserir dados base de riscos → exames
-- ============================================

INSERT INTO public.base_riscos_exames (grupo_risco, risco, exames, periodicidade) VALUES
('Físico', 'Ruído', '["Audiometria", "Avaliação Clínica"]'::jsonb, 'Admissional, 6 meses (1º), Anual'),
('Físico', 'Vibração', '["Avaliação Clínica", "Espirometria"]'::jsonb, 'Anual'),
('Físico', 'Calor', '["Avaliação Clínica"]'::jsonb, 'Anual'),
('Químico', 'Fumos metálicos', '["Espirometria", "Hemograma", "Raio X Tórax"]'::jsonb, 'Semestral'),
('Químico', 'Poeiras', '["Espirometria", "Raio X Tórax"]'::jsonb, 'Anual'),
('Químico', 'Solventes', '["Avaliação Clínica", "Hemograma", "Provas de função hepática"]'::jsonb, 'Semestral'),
('Biológico', 'Vírus/Bactérias', '["Sorologias", "Hemograma"]'::jsonb, 'Anual'),
('Ergonômico', 'Postura', '["Avaliação Clínica", "Avaliação Ergonômica"]'::jsonb, 'Anual'),
('Ergonômico', 'Stress', '["Avaliação Psicológica"]'::jsonb, 'Anual'),
('Mecânico', 'Partes móveis', '["Avaliação Clínica"]'::jsonb, 'Anual'),
('Elétrico', 'Choque/Arco', '["Avaliação Clínica", "ECG"]'::jsonb, 'Anual'),
('Altura', 'Quedas', '["Avaliação Clínica", "ECG", "Acuidade Visual"]'::jsonb, 'Anual')
ON CONFLICT DO NOTHING;

-- ============================================
-- 5. Função: gerar_pgr_pcmso_empresa
-- Gera automaticamente GHEs, inventário, plano e matriz
-- ============================================

CREATE OR REPLACE FUNCTION public.gerar_pgr_pcmso_empresa(p_empresa_id UUID)
RETURNS TABLE (ghe_criados INTEGER, riscos_criados INTEGER, acoes_criadas INTEGER, exames_criados INTEGER, erros TEXT[]) AS $$
DECLARE
    v_ghe_count INTEGER := 0;
    v_risco_count INTEGER := 0;
    v_acao_count INTEGER := 0;
    v_exame_count INTEGER := 0;
    v_erros TEXT[] := '{}';
    v_ghe_id UUID;
    v_inventario_id UUID;
    
    trab RECORD;
    func RECORD;
    risco RECORD;
BEGIN
    -- 1. Criar GHEs automaticamente baseado nas funções da empresa
    FOR func IN
        SELECT DISTINCT t.cargo AS funcao, COUNT(*) AS qtde
        FROM public.trabalhadores t
        WHERE t.empresa_id = p_empresa_id
          AND t.status_vinculo = 'ativo'
          AND t.cargo IS NOT NULL
        GROUP BY t.cargo
    LOOP
        BEGIN
            -- Verificar se já existe GHE para esta função
            SELECT id INTO v_ghe_id FROM public.ghe 
            WHERE empresa_id = p_empresa_id AND nome ILIKE '%' || func.funcao || '%'
            LIMIT 1;
            
            IF v_ghe_id IS NULL THEN
                INSERT INTO public.ghe (empresa_id, nome, qtde_trabalhadores)
                VALUES (p_empresa_id, func.funcao, func.qtde)
                RETURNING id INTO v_ghe_id;
                v_ghe_count := v_ghe_count + 1;
            END IF;
            
            -- 2. Gerar inventário de riscos baseado na função
            DECLARE
                riscos_func JSONB;
            BEGIN
                SELECT risks INTO riscos_func
                FROM public.base_funcoes_riscos
                WHERE funcao_nome ILIKE '%' || func.funcao || '%'
                LIMIT 1;
                
                IF riscos_func IS NOT NULL AND jsonb_array_length(riscos_func) > 0 THEN
                    FOR i IN 0..jsonb_array_length(riscos_func) - 1 LOOP
                        DECLARE
                            risk_name TEXT;
                            grp_risco TEXT;
                        BEGIN
                            risk_name := riscos_func->>i;
                            
                            -- Determinar grupo de risco
                            IF risk_name ILIKE '%ruído%' OR risk_name ILIKE '%vibração%' THEN
                                grp_risco := 'Físico';
                            ELSIF risk_name ILIKE '%química%' OR risk_name ILIKE '%fumo%' OR risk_name ILIKE '%poeira%' THEN
                                grp_risco := 'Químico';
                            ELSIF risk_name ILIKE '%postura%' OR risk_name ILIKE '%stress%' OR risk_name ILIKE '%sedentar%' THEN
                                grp_risco := 'Ergonômico';
                            ELSIF risk_name ILIKE '%elétrica%' OR risk_name ILIKE '%choque%' THEN
                                grp_risco := 'Elétrico';
                            ELSIF risk_name ILIKE '%queda%' OR risk_name ILIKE '%altura%' THEN
                                grp_risco := 'Físico';
                            ELSE
                                grp_risco := 'Ergonômico';
                            END IF;
                            
                            -- Inserir risco no inventário
                            INSERT INTO public.pgr_inventario (
                                empresa_id, id_ghe, perigo_fator_risco, grupo_risco,
                                probabilidade, severidade, fonte_geradora,
                                exposicao_qualitativa, grupo_exposto
                            ) VALUES (
                                p_empresa_id, v_ghe_id, risk_name, grp_risco,
                                2, 2, 'Atividade laboral',
                                'Habitual e permanente', 'Trabalhadores do setor'
                            )
                            RETURNING id INTO v_inventario_id;
                            
                            v_risco_count := v_risco_count + 1;
                            
                            -- 3. Gerar plano de ação básico
                            INSERT INTO public.pgr_plano_acao (
                                empresa_id, inventario_id, medida_prevencao,
                                tipo_medida, responsavel, prazo, status
                            ) VALUES (
                                p_empresa_id, v_inventario_id,
                                'Avaliar e implementar medidas de controle para ' || risk_name,
                                'Administrativa', 'RH / TST Local',
                                CURRENT_DATE + INTERVAL '90 days', 'Pendente'
                            );
                            v_acao_count := v_acao_count + 1;
                            
                            -- 4. Gerar matriz de exames (PCMSO)
                            DECLARE
                                exames_func JSONB;
                                perio TEXT;
                            BEGIN
                                SELECT exams, periodicidade INTO exames_func, perio
                                FROM public.base_riscos_exames
                                WHERE grupo_risco = grp_risco
                                LIMIT 1;
                                
                                IF exames_func IS NOT NULL AND jsonb_array_length(exames_func) > 0 THEN
                                    INSERT INTO public.pcmso_exames (
                                        empresa_id, inventario_id, id_ghe,
                                        exames, periodicidade, tipo_exame
                                    ) VALUES (
                                        p_empresa_id, v_inventario_id, v_ghe_id,
                                        exames_func::text, perio,
                                        'Admissional, Periódico, Retorno, Mudança de Risco, Demissional'
                                    );
                                    v_exame_count := v_exame_count + 1;
                                END IF;
                            END;
                        END;
                    END LOOP;
                END IF;
            END;
            
        EXCEPTION WHEN OTHERS THEN
            v_erros := array_append(v_erros, 'Erro função ' || func.funcao || ': ' || SQLERRM);
        END;
    END LOOP;

    RETURN QUERY SELECT v_ghe_count, v_risco_count, v_acao_count, v_exame_count, v_erros;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 6. RLS para novas tabelas
-- ============================================

ALTER TABLE public.base_funcoes_riscos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.base_riscos_exames ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Todos veem base_funcoes_riscos" ON public.base_funcoes_riscos FOR SELECT USING (true);
CREATE POLICY "Admin gerencia base_funcoes_riscos" ON public.base_funcoes_riscos FOR ALL USING (public.is_admin());

CREATE POLICY "Todos veem base_riscos_exames" ON public.base_riscos_exames FOR SELECT USING (true);
CREATE POLICY "Admin gerencia base_riscos_exames" ON public.base_riscos_exames FOR ALL USING (public.is_admin());

-- ============================================
-- 7. Comentários
-- ============================================

COMMENT ON TABLE public.base_funcoes_riscos IS 'Base de funções e riscos padrão por CBO';
COMMENT ON TABLE public.base_riscos_exames IS 'Base de riscos e exames obrigatórios (NR-7)';
COMMENT ON FUNCTION public.gerar_pgr_pcmso_empresa(UUID) IS 'Gera GHEs, inventário, plano de ação e matriz de exames automaticamente';

SELECT 'Migration 019 aplicada: motor de geração PGR/PCMSO criado!' AS resultado;