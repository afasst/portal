-- =====================================================
-- CONSOLIDADO DE MIGRATIONS - Portal AFA SST
-- Execute este script no SQL Editor do Supabase Dashboard
-- Data: 2026-04-28
-- =====================================================

-- =====================================================
-- 1. TABELAS BÁSICAS (se ainda não existirem)
-- =====================================================

-- tabelas_base:unidades
CREATE TABLE IF NOT EXISTS public.unidades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome TEXT NOT NULL,
    endereco TEXT,
    empresa_id UUID REFERENCES public.empresas(id),
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- tabelas_base:cargos
CREATE TABLE IF NOT EXISTS public.cargos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo TEXT,
    nome TEXT NOT NULL,
    cbo TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- tabelas_base:pendencias
CREATE TABLE IF NOT EXISTS public.pendencias (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID REFERENCES public.empresas(id),
    tipo TEXT NOT NULL,
    descricao TEXT,
    prioridade TEXT DEFAULT 'media',
    status TEXT DEFAULT 'pendente',
    responsable_id UUID,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 2. GHE, INVENTÁRIO PGR, PLANO DE AÇÃO
-- =====================================================

-- ghe
CREATE TABLE IF NOT EXISTS public.ghe (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID REFERENCES public.empresas(id),
    nome TEXT NOT NULL,
    descricao TEXT,
    qtde_trabalhadores INTEGER DEFAULT 0,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- base_conhecimento_riscos
CREATE TABLE IF NOT EXISTS public.base_conhecimento_riscos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    categoria TEXT,
    risco TEXT NOT NULL,
    perigo TEXT,
    fonte_geradora TEXT,
    limite_tolerancia TEXT,
    nivel_acao TEXT,
    meios_propagacao TEXT,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- pgr_inventario
CREATE TABLE IF NOT EXISTS public.pgr_inventario (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID REFERENCES public.empresas(id),
    id_ghe UUID REFERENCES public.ghe(id),
    id_risco UUID REFERENCES public.base_conhecimento_riscos(id),
    probabilidade INTEGER,
    severidade INTEGER,
    grau_risco INTEGER,
    medidas_controle TEXT,
    perigo_fator_risco TEXT,
    fonte_geradora TEXT,
    exposicao_qualitativa TEXT DEFAULT 'Habitual e permanente',
    grupo_exposto TEXT DEFAULT 'Todos os trabalhadores do GHE',
    funcao_nome TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- pgr_plano_acao
CREATE TABLE IF NOT EXISTS public.pgr_plano_acao (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID REFERENCES public.empresas(id),
    inventario_id UUID REFERENCES public.pgr_inventario(id),
    o_que TEXT NOT NULL,
    quem TEXT,
    quando DATE,
    prioridade TEXT DEFAULT 'media',
    status TEXT DEFAULT 'pendente',
    medida_prevencao TEXT,
    tipo_medida TEXT DEFAULT 'Administrativa',
    responsavel TEXT,
    prazo DATE,
    score_gut INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- pcmso_exames (versão consolidada)
CREATE TABLE IF NOT EXISTS public.pcmso_exames (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID REFERENCES public.empresas(id),
    inventario_id UUID REFERENCES public.pgr_inventario(id),
    id_ghe UUID REFERENCES public.ghe(id),
    exames TEXT NOT NULL,
    periodicidade TEXT DEFAULT 'Anual',
    tipo_exame TEXT,
    observacoes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 3. TREINAMENTOS (EAD)
-- =====================================================

-- treinamentos
CREATE TABLE IF NOT EXISTS public.treinamentos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    titulo TEXT NOT NULL,
    descricao TEXT,
    tipo TEXT,
    duracao_minutos INTEGER,
    validade_meses INTEGER,
    nr_norma TEXT,
    ativo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- treinamento_conteudos
CREATE TABLE IF NOT EXISTS public.treinamento_conteudos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    treinamento_id UUID REFERENCES public.treinamentos(id),
    titulo TEXT NOT NULL,
    tipo TEXT,
    url TEXT,
    ordem INTEGER,
    duracao_minutos INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- treinamento_trabalhador
CREATE TABLE IF NOT EXISTS public.trabalhador_treinamentos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    treinamento_id UUID REFERENCES public.treinamentos(id),
    trabalhador_id UUID REFERENCES public.trabalhadores(id),
    status TEXT DEFAULT 'nao_iniciado',
    data_inicio TIMESTAMPTZ,
    data_conclusao TIMESTAMPTZ,
    progresso INTEGER DEFAULT 0,
    certificado_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 4. PROGRAMAS SST
-- =====================================================

-- programas_sst
CREATE TABLE IF NOT EXISTS public.programas_sst (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID REFERENCES public.empresas(id),
    tipo TEXT NOT NULL,
    status TEXT DEFAULT 'elaboracao',
    versao INTEGER DEFAULT 1,
    valido_de DATE,
    valido_ate DATE,
    arquivo_url TEXT,
    renovacao_automatica BOOLEAN DEFAULT false,
    periodicidade_meses INTEGER,
    data_ultima_renovacao TIMESTAMPTZ,
    observacoes TEXT,
    criado_em TIMESTAMPTZ DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 5. MATRIZ PCMSO CONFIG
-- =====================================================

-- matriz_pcmso_config
CREATE TABLE IF NOT EXISTS public.matriz_pcmso_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES public.empresas(id),
    responsavel_tecnico TEXT,
    crm_responsavel TEXT,
    clinica_nome TEXT,
    clinica_cnpj TEXT,
    clinica_endereco TEXT,
    clinica_telefone TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 6. CONTROLE EXAMES
-- =====================================================

-- controle_exames
CREATE TABLE IF NOT EXISTS public.controle_exames (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES public.empresas(id),
    trabalhador_id UUID REFERENCES public.trabalhadores(id),
    tipo_exame TEXT NOT NULL,
    data_vencimento DATE NOT NULL,
    status TEXT DEFAULT 'pendente',
    observacoes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 7. TAREFAS SST
-- =====================================================

-- tarefas_sst
CREATE TABLE IF NOT EXISTS public.tarefas_sst (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES public.empresas(id),
    trabalhador_id UUID REFERENCES public.trabalhadores(id),
    tipo_tarefa TEXT NOT NULL,
    descricao TEXT NOT NULL,
    prioridade TEXT DEFAULT 'media',
    status TEXT DEFAULT 'pendente',
    responsavel_id UUID,
    data_vencimento DATE,
    data_conclusao DATE,
    origem_tarefa TEXT,
    referencia_id UUID,
    obs TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 8. BASE DE RISCOS (motor PGR)
-- =====================================================

-- base_funcoes_riscos
CREATE TABLE IF NOT EXISTS public.base_funcoes_riscos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    funcao_cbo TEXT,
    funcao_nome TEXT NOT NULL,
    grupo_risco TEXT NOT NULL,
    riscos JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- base_riscos_exames
CREATE TABLE IF NOT EXISTS public.base_riscos_exames (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grupo_risco TEXT NOT NULL,
    risco TEXT,
    exames JSONB DEFAULT '[]'::jsonb,
    periodicidade TEXT DEFAULT 'Anual',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 9. INSERIR DADOS BASE (se vazio)
-- =====================================================

-- Inserir funções e riscos base
INSERT INTO public.base_funcoes_riscos (funcao_nome, grupo_risco, riscos) VALUES
('Auxiliar Comercial', 'Ergonômico', '["Postura sentada prolongada", "Movimentos repetitivos", "Stress"]'::jsonb),
('Analista de RH', 'Ergonômico', '["Stress", "Postura sentada prolongada", "Conflitos interpessoais"]'::jsonb),
('Auxiliar de Produção', 'Físico', '["Ruído", "Vibração", "Postura ortostática"]'::jsonb),
('Operador de Máquinas', 'Mecânico', '["Partes móveis", "Ruído", "Vibração"]'::jsonb),
('Técnico de Segurança', 'Químico/Biológico', '["Exposição a químicos", "Manuseio de EPS", "Visitas a áreas de risco"]'::jsonb),
('Motorista', 'Ergonômico/Físico', '["Postura sentada prolongada", "Vibração whole body", "Stress"]'::jsonb),
('Operador de Empilhadeira', 'Mecânico', '["Risco de tombamento", "Ruído", "Vibração"]'::jsonb),
('Pedreiro', 'Físico/Mecânico', '["Exposição a poeiras", "Quedas de altura", "Esforço físico"]'::jsonb),
('Eletricista', 'Elétrico', '["Choque elétrico", "Arco elétrico", "Trabalho em altura"]'::jsonb),
('Analista de TI', 'Ergonômico', '["Fadiga visual", "Postura sentada prolongada", "Sedentarismo"]'::jsonb)
ON CONFLICT DO NOTHING;

-- Inserir riscos → exames base
INSERT INTO public.base_riscos_exames (grupo_risco, risco, exames, periodicidade) VALUES
('Físico', 'Ruído', '["Audiometria", "Avaliação Clínica"]'::jsonb, 'Anual'),
('Físico', 'Vibração', '["Avaliação Clínica", "Espirometria"]'::jsonb, 'Anual'),
('Químico', 'Fumos metálicos', '["Espirometria", "Hemograma", "Raio X Tórax"]'::jsonb, 'Semestral'),
('Químico', 'Poeiras', '["Espirometria", "Raio X Tórax"]'::jsonb, 'Anual'),
('Ergonômico', 'Postura', '["Avaliação Clínica", "Avaliação Ergonômica"]'::jsonb, 'Anual'),
('Ergonômico', 'Stress', '["Avaliação Psicológica"]'::jsonb, 'Anual'),
('Mecânico', 'Partes móveis', '["Avaliação Clínica"]'::jsonb, 'Anual'),
('Elétrico', 'Choque/Arco', '["Avaliação Clínica", "ECG"]'::jsonb, 'Anual'),
('Físico', 'Quedas', '["Avaliação Clínica", "ECG", "Acuidade Visual"]'::jsonb, 'Anual')
ON CONFLICT DO NOTHING;

-- =====================================================
-- 10. ATIVAR RLS EM TODAS AS NOVAS TABELAS
-- =====================================================

ALTER TABLE public.ghe ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.base_conhecimento_riscos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pgr_inventario ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pgr_plano_acao ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pcmso_exames ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.treinamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.treinamento_conteudos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trabalhador_treinamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programas_sst ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matriz_pcmso_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.controle_exames ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tarefas_sst ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.base_funcoes_riscos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.base_riscos_exames ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- 11. POLÍTICAS RLS
-- =====================================================

-- ghe
DROP POLICY IF EXISTS "Admin gerencia ghe" ON public.ghe;
CREATE POLICY "Admin gerencia ghe" ON public.ghe FOR ALL USING (public.is_admin());
DROP POLICY IF EXISTS "Empresa ve ghe" ON public.ghe;
CREATE POLICY "Empresa ve ghe" ON public.ghe FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));

-- base_conhecimento_riscos
DROP POLICY IF EXISTS "Todos veem base_riscos" ON public.base_conhecimento_riscos;
CREATE POLICY "Todos veem base_riscos" ON public.base_conhecimento_riscos FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admin gerencia base_riscos" ON public.base_conhecimento_riscos;
CREATE POLICY "Admin gerencia base_riscos" ON public.base_conhecimento_riscos FOR ALL USING (public.is_admin());

-- pgr_inventario
DROP POLICY IF EXISTS "Admin gerencia pgr_inventario" ON public.pgr_inventario;
CREATE POLICY "Admin gerencia pgr_inventario" ON public.pgr_inventario FOR ALL USING (public.is_admin());
DROP POLICY IF EXISTS "Empresa ve pgr_inventario" ON public.pgr_inventario;
CREATE POLICY "Empresa ve pgr_inventario" ON public.pgr_inventario FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));

-- pgr_plano_acao
DROP POLICY IF EXISTS "Admin gerencia pgr_plano_acao" ON public.pgr_plano_acao;
CREATE POLICY "Admin gerencia pgr_plano_acao" ON public.pgr_plano_acao FOR ALL USING (public.is_admin());
DROP POLICY IF EXISTS "Empresa ve pgr_plano_acao" ON public.pgr_plano_acao;
CREATE POLICY "Empresa ve pgr_plano_acao" ON public.pgr_plano_acao FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));

-- pcmso_exames
DROP POLICY IF EXISTS "Admin gerencia pcmso_exames" ON public.pcmso_exames;
CREATE POLICY "Admin gerencia pcmso_exames" ON public.pcmso_exames FOR ALL USING (public.is_admin());
DROP POLICY IF EXISTS "Empresa ve pcmso_exames" ON public.pcmso_exames;
CREATE POLICY "Empresa ve pcmso_exames" ON public.pcmso_exames FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));

-- treinamentos
DROP POLICY IF EXISTS "Todos veem treinamentos" ON public.treinamentos;
CREATE POLICY "Todos veem treinamentos" ON public.treinamentos FOR SELECT USING (ativo = true);
DROP POLICY IF EXISTS "Admin gerencia treinamentos" ON public.treinamentos;
CREATE POLICY "Admin gerencia treinamentos" ON public.treinamentos FOR ALL USING (public.is_admin());

-- treinamento_conteudos
DROP POLICY IF EXISTS "Todos veem treinamento_conteudos" ON public.treinamento_conteudos;
CREATE POLICY "Todos veem treinamento_conteudos" ON public.treinamento_conteudos FOR SELECT USING (true);

-- trabalhador_treinamentos
DROP POLICY IF EXISTS "Admin gerencia trabalhador_treinamentos" ON public.trabalhador_treinamentos;
CREATE POLICY "Admin gerencia trabalhador_treinamentos" ON public.trabalhador_treinamentos FOR ALL USING (public.is_admin());
DROP POLICY IF EXISTS "Aluno ve propria treinamento" ON public.trabalhador_treinamentos;
CREATE POLICY "Aluno ve propria treinamento" ON public.trabalhador_treinamentos FOR SELECT USING (trabalhador_id = auth.uid());

-- programas_sst
DROP POLICY IF EXISTS "Admin gerencia programas_sst" ON public.programas_sst;
CREATE POLICY "Admin gerencia programas_sst" ON public.programas_sst FOR ALL USING (public.is_admin());
DROP POLICY IF EXISTS "Empresa ve programas_sst" ON public.programas_sst;
CREATE POLICY "Empresa ve programas_sst" ON public.programas_sst FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));

-- matriz_pcmso_config
DROP POLICY IF EXISTS "Admin total matriz_pcmso_config" ON public.matriz_pcmso_config;
CREATE POLICY "Admin total matriz_pcmso_config" ON public.matriz_pcmso_config FOR ALL USING (public.is_admin());
DROP POLICY IF EXISTS "Empresa ve propria config" ON public.matriz_pcmso_config;
CREATE POLICY "Empresa ve propria config" ON public.matriz_pcmso_config FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));

-- controle_exames
DROP POLICY IF EXISTS "Admin total controle_exames" ON public.controle_exames;
CREATE POLICY "Admin total controle_exames" ON public.controle_exames FOR ALL USING (public.is_admin());
DROP POLICY IF EXISTS "Empresa ve proprio controle_exames" ON public.controle_exames;
CREATE POLICY "Empresa ve proprio controle_exames" ON public.controle_exames FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));

-- tarefas_sst
DROP POLICY IF EXISTS "Admin total tarefas_sst" ON public.tarefas_sst;
CREATE POLICY "Admin total tarefas_sst" ON public.tarefas_sst FOR ALL USING (public.is_admin());
DROP POLICY IF EXISTS "Empresa ve tarefas_sst" ON public.tarefas_sst;
CREATE POLICY "Empresa ve tarefas_sst" ON public.tarefas_sst FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));

-- base_funcoes_riscos
DROP POLICY IF EXISTS "Todos veem base_funcoes_riscos" ON public.base_funcoes_riscos;
CREATE POLICY "Todos veem base_funcoes_riscos" ON public.base_funcoes_riscos FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admin gerencia base_funcoes_riscos" ON public.base_funcoes_riscos;
CREATE POLICY "Admin gerencia base_funcoes_riscos" ON public.base_funcoes_riscos FOR ALL USING (public.is_admin());

-- base_riscos_exames
DROP POLICY IF EXISTS "Todos veem base_riscos_exames" ON public.base_riscos_exames;
CREATE POLICY "Todos veem base_riscos_exames" ON public.base_riscos_exames FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admin gerencia base_riscos_exames" ON public.base_riscos_exames;
CREATE POLICY "Admin gerencia base_riscos_exames" ON public.base_riscos_exames FOR ALL USING (public.is_admin());

-- =====================================================
-- 12. VIEWS DASHBOARD
-- =====================================================

-- View: vw_status_sst_empresas
DROP VIEW IF EXISTS public.vw_status_sst_empresas;
CREATE OR REPLACE VIEW public.vw_status_sst_empresas AS
SELECT
    e.id AS empresa_id,
    e.nome_fantasia,
    e.razao_social,
    e.cnpj,
    e.status AS empresa_status,
    (SELECT COUNT(*) FROM public.trabalhadores t WHERE t.empresa_id = e.id AND t.status_vinculo = 'ativo') AS total_vidas,
    (SELECT COUNT(*) FROM public.asos a WHERE a.empresa_id = e.id) AS total_asos,
    (SELECT COUNT(*) FROM public.asos a WHERE a.empresa_id = e.id AND a.status = 'pendente' AND a.data_vencimento < CURRENT_DATE) AS asos_vencidos,
    CASE
        WHEN EXISTS (SELECT 1 FROM public.documentos d WHERE d.empresa_id = e.id AND d.tipo = 'PGR' AND d.status = 'ativo' AND (d.validade IS NULL OR d.validade >= CURRENT_DATE)) THEN true
        ELSE false
    END AS tem_pgr_vigente,
    CASE
        WHEN EXISTS (SELECT 1 FROM public.documentos d WHERE d.empresa_id = e.id AND d.tipo = 'PCMSO' AND d.status = 'ativo' AND (d.validade IS NULL OR d.validade >= CURRENT_DATE)) THEN true
        ELSE false
    END AS tem_pcmso_vigente,
    NOW() AS atualizado_em
FROM public.empresas e
WHERE e.status = 'ativo';

-- View: vw_tarefas_sst
DROP VIEW IF EXISTS public.vw_tarefas_sst;
CREATE OR REPLACE VIEW public.vw_tarefas_sst AS
SELECT 
    t.id,
    t.empresa_id,
    e.nome_fantasia AS empresa_nome,
    t.trabalhador_id,
    tr.nome AS trabalhador_nome,
    t.tipo_tarefa,
    t.descricao,
    t.prioridade,
    t.status,
    t.data_vencimento,
    t.data_conclusao,
    t.obs,
    t.created_at,
    CASE 
        WHEN t.status = 'concluido' THEN 'Concluída'
        WHEN t.status = 'em_andamento' THEN 'Em Andamento'
        WHEN t.data_vencimento < CURRENT_DATE AND t.status = 'pendente' THEN 'ATRASADA'
        ELSE 'Pendente'
    END AS status_display
FROM public.tarefas_sst t
LEFT JOIN public.empresas e ON e.id = t.empresa_id
LEFT JOIN public.trabalhadores tr ON tr.id = t.trabalhador_id;

-- =====================================================
-- 13. COLUNAS EXTRAS EM tabelas existentes
-- =====================================================

-- trabajadores: campos eSocial
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'trabalhadores' AND column_name = 'cbo') THEN
        ALTER TABLE public.trabalhadores ADD COLUMN cbo TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'trabalhadores' AND column_name = 'matricula_esocial') THEN
        ALTER TABLE public.trabalhadores ADD COLUMN matricula_esocial TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'trabalhadores' AND column_name = 'turno') THEN
        ALTER TABLE public.trabalhadores ADD COLUMN turno TEXT;
    END IF;
END $$;

-- asos: campos validação
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'asos' AND column_name = 'resultado') THEN
        ALTER TABLE public.asos ADD COLUMN resultado TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'asos' AND column_name = 'natureza_exame') THEN
        ALTER TABLE public.asos ADD COLUMN natureza_exame TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'asos' AND column_name = 'medico_examinador_crm') THEN
        ALTER TABLE public.asos ADD COLUMN medico_examinador_crm TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'asos' AND column_name = 'riscos_avaliados') THEN
        ALTER TABLE public.asos ADD COLUMN riscos_avaliados TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'asos' AND column_name = 'exames_realizados') THEN
        ALTER TABLE public.asos ADD COLUMN exames_realizados JSONB;
    END IF;
END $$;

-- =====================================================
-- RESULTADO
-- =====================================================

SELECT 'Migrações consolidadas aplicadas com sucesso!' AS resultado;