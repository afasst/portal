-- =====================================================
-- CRIAÇÃO COMPLETA DE TABELAS - Portal AFA SST
-- Execute este script no SQL Editor do Supabase Dashboard
-- =====================================================

-- 1. Tabela: perfis (usuários do sistema)
CREATE TABLE IF NOT EXISTS public.perfis (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome TEXT NOT NULL,
    tipo TEXT NOT NULL CHECK (tipo IN ('admin', 'parceiro', 'cliente')),
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabela: parceiros (escritórios contábeis)
CREATE TABLE IF NOT EXISTS public.parceiros (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome TEXT NOT NULL,
    email TEXT,
    telefone TEXT,
    tipo TEXT DEFAULT 'assessoria',
    cnpj TEXT,
    status TEXT DEFAULT 'ativo',
    criado_em TIMESTAMPTZ DEFAULT NOW(),
    categoria TEXT DEFAULT 'Contabilidade'
        CHECK (categoria IN ('Contabilidade', 'Administradora', 'Consultoria de RH')),
    responsavel TEXT,
    whatsapp TEXT,
    cidade TEXT,
    estado TEXT,
    observacoes TEXT
);

-- 3. Tabela: empresas (clientes)
CREATE TABLE IF NOT EXISTS public.empresas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome_fantasia TEXT,
    razao_social TEXT,
    cnpj TEXT,
    email TEXT,
    telefone TEXT,
    parceiro_id UUID REFERENCES public.parceiros(id),
    gestor_id UUID REFERENCES public.perfis(id),
    ramo_atividade TEXT,
    status TEXT DEFAULT 'ativo',
    url_pgr TEXT,
    url_pcmso TEXT,
    url_ltcat TEXT,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Tabela: trabalhadores (funcionários dos clientes)
CREATE TABLE IF NOT EXISTS public.trabalhadores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID REFERENCES public.empresas(id),
    nome TEXT NOT NULL,
    cpf TEXT,
    cargo TEXT,
    setor TEXT,
    data_admissao DATE,
    data_demissao DATE,
    sexo_biologico TEXT,
    status_vinculo TEXT DEFAULT 'ativo',
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Tabela: movimentacoes_mensais (fechamentos)
CREATE TABLE IF NOT EXISTS public.movimentacoes_mensais (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID REFERENCES public.empresas(id),
    mes_referencia DATE NOT NULL,
    tipo_envio TEXT,
    arquivo_url TEXT,
    dados_extraidos JSONB,
    processado_afa BOOLEAN DEFAULT false,
    status_afa TEXT DEFAULT 'pendente',
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Tabela: solicitacoes_aso (pedidos de ASO)
CREATE TABLE IF NOT EXISTS public.solicitacoes_aso (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID REFERENCES public.empresas(id),
    trabalhador_id UUID REFERENCES public.trabalhadores(id),
    motivo TEXT,
    status TEXT DEFAULT 'pendente',
    url_guia_gerada TEXT,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Tabela: contatos
CREATE TABLE IF NOT EXISTS public.contatos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome TEXT NOT NULL,
    email TEXT,
    telefone TEXT,
    parceiro_id UUID REFERENCES public.parceiros(id),
    empresa_id UUID REFERENCES public.empresas(id),
    status TEXT DEFAULT 'lead',
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Tabela: clinicas
CREATE TABLE IF NOT EXISTS public.clinicas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome TEXT NOT NULL,
    cnpj TEXT,
    telefone TEXT,
    endereco TEXT,
    status TEXT DEFAULT 'ativo',
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Tabela: profissionais
CREATE TABLE IF NOT EXISTS public.profissionais (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome TEXT NOT NULL,
    cpf TEXT,
    tipo TEXT,
    registro TEXT,
    clinica_id UUID REFERENCES public.clinicas(id),
    status TEXT DEFAULT 'ativo',
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Tabela: asos (ASOs realizados/pendentes)
CREATE TABLE IF NOT EXISTS public.asos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trabalhador_id UUID REFERENCES public.trabalhadores(id),
    empresa_id UUID REFERENCES public.empresas(id),
    tipo_aso TEXT,
    data_vencimento DATE,
    data_realizacao DATE,
    status TEXT DEFAULT 'pendente',
    url_documento TEXT,
    obs TEXT,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Tabela: documentos (PGR, PCMSO, LTCAT)
CREATE TABLE IF NOT EXISTS public.documentos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID REFERENCES public.empresas(id),
    tipo TEXT NOT NULL,
    nome TEXT,
    url TEXT,
    status TEXT DEFAULT 'ativo',
    validade DATE,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 12. Tabela: encaminhamentos
CREATE TABLE IF NOT EXISTS public.encaminhamentos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trabalhador_id UUID REFERENCES public.trabalhadores(id),
    empresa_id UUID REFERENCES public.empresas(id),
    clinica_id UUID REFERENCES public.clinicas(id),
    tipo_encaminhamento TEXT,
    observacoes TEXT,
    status TEXT DEFAULT 'pendente',
    data_conclusao DATE,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 13. Tabela: cursos (para EAD)
CREATE TABLE IF NOT EXISTS public.cursos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    titulo TEXT NOT NULL,
    descricao TEXT,
    duracao_minutos INTEGER,
    ativo BOOLEAN DEFAULT true,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 14. Tabela: matriculas (inscrições EAD)
CREATE TABLE IF NOT EXISTS public.matriculas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    curso_id UUID REFERENCES public.cursos(id),
    trabalhador_id UUID REFERENCES public.trabalhadores(id),
    status TEXT DEFAULT 'pendente',
    progresso INTEGER DEFAULT 0,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 15. Tabela: servicos (catálogo de serviços disponíveis)
CREATE TABLE IF NOT EXISTS public.servicos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    categoria TEXT NOT NULL CHECK (categoria IN ('BASE', 'ERGONOMIA', 'OCUPACIONAL', 'CIPA', 'TREINAMENTO', 'EMERGENCIAL')),
    codigo TEXT NOT NULL,
    titulo TEXT NOT NULL,
    descricao TEXT,
    nr_referencia TEXT,
    obrigatorio BOOLEAN DEFAULT false,
    inclui_plano BOOLEAN DEFAULT false,
    preco_base DECIMAL(10,2),
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 16. Tabela: servicos_contratados (serviços por cliente)
CREATE TABLE IF NOT EXISTS public.servicos_contratados (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID REFERENCES public.empresas(id),
    servico_id UUID REFERENCES public.servicos(id),
    status TEXT DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo', 'pendente', 'vencido')),
    data_ativacao DATE,
    data_vencimento DATE,
    observacoes TEXT,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- FUNÇÃO DE SEGURANÇA (Evita Loop Infinito)
-- =====================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
DECLARE
  cargo TEXT;
BEGIN
  SELECT tipo INTO cargo FROM public.perfis WHERE id = auth.uid();
  RETURN COALESCE(cargo = 'admin', false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;


-- =====================================================
-- ATIVAR RLS EM TODAS AS TABELAS
-- =====================================================
ALTER TABLE public.perfis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parceiros ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.empresas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trabalhadores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movimentacoes_mensais ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.solicitacoes_aso ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contatos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinicas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profissionais ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.encaminhamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cursos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matriculas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.servicos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.servicos_contratados ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- LIMPEZA TOTAL DE POLÍTICAS (Garante idempotência)
-- =====================================================
DROP POLICY IF EXISTS "Admin acesso total perfis" ON public.perfis;
DROP POLICY IF EXISTS "Usuario ver proprio perfil" ON public.perfis;

DROP POLICY IF EXISTS "Admin acesso total parceiros" ON public.parceiros;
DROP POLICY IF EXISTS "Parceiro ver proprio" ON public.parceiros;

DROP POLICY IF EXISTS "Admin acesso total empresas" ON public.empresas;
DROP POLICY IF EXISTS "Parceiro ver carteira" ON public.empresas;
DROP POLICY IF EXISTS "Cliente ver propria empresa" ON public.empresas;

DROP POLICY IF EXISTS "Admin acesso total trabalhadores" ON public.trabalhadores;
DROP POLICY IF EXISTS "Parceiro gerencia trabalhadores" ON public.trabalhadores;
DROP POLICY IF EXISTS "Cliente gerencia trabalhadores" ON public.trabalhadores;

DROP POLICY IF EXISTS "Admin acesso total movimentacoes" ON public.movimentacoes_mensais;
DROP POLICY IF EXISTS "Parceiro ver movimentacoes" ON public.movimentacoes_mensais;
DROP POLICY IF EXISTS "Cliente ver movimentacoes" ON public.movimentacoes_mensais;

DROP POLICY IF EXISTS "Admin acesso total solicitacoes" ON public.solicitacoes_aso;
DROP POLICY IF EXISTS "Parceiro ver solicitacoes" ON public.solicitacoes_aso;
DROP POLICY IF EXISTS "Cliente ver solicitacoes" ON public.solicitacoes_aso;

DROP POLICY IF EXISTS "Admin acesso total contatos" ON public.contatos;
DROP POLICY IF EXISTS "Parceiro ver contatos" ON public.contatos;

DROP POLICY IF EXISTS "Todos ver clinicas" ON public.clinicas;
DROP POLICY IF EXISTS "Admin gerencia clinicas" ON public.clinicas;

DROP POLICY IF EXISTS "Todos ver profissionais" ON public.profissionais;
DROP POLICY IF EXISTS "Admin gerencia profissionais" ON public.profissionais;

DROP POLICY IF EXISTS "Admin gerencia asos" ON public.asos;
DROP POLICY IF EXISTS "Parceiro ver asos" ON public.asos;
DROP POLICY IF EXISTS "Cliente ver asos" ON public.asos;

DROP POLICY IF EXISTS "Admin gerencia documentos" ON public.documentos;
DROP POLICY IF EXISTS "Parceiro ver documentos" ON public.documentos;
DROP POLICY IF EXISTS "Cliente ver documentos" ON public.documentos;

DROP POLICY IF EXISTS "Admin gerencia encaminhamentos" ON public.encaminhamentos;
DROP POLICY IF EXISTS "Parceiro ver encaminhamentos" ON public.encaminhamentos;
DROP POLICY IF EXISTS "Cliente ver encaminhamentos" ON public.encaminhamentos;

DROP POLICY IF EXISTS "Todos ver cursos" ON public.cursos;
DROP POLICY IF EXISTS "Admin gerencia cursos" ON public.cursos;

DROP POLICY IF EXISTS "Admin gerencia matriculas" ON public.matriculas;
DROP POLICY IF EXISTS "Aluno ver propias matriculas" ON public.matriculas;

-- =====================================================
-- POLÍTICAS RLS OTIMIZADAS
-- =====================================================

-- PERFIS
CREATE POLICY "Admin acesso total perfis" ON public.perfis FOR ALL USING (public.is_admin());
CREATE POLICY "Usuario ver proprio perfil" ON public.perfis FOR SELECT USING (id = auth.uid());

-- PARCEIROS
CREATE POLICY "Admin acesso total parceiros" ON public.parceiros FOR ALL USING (public.is_admin());
CREATE POLICY "Parceiro ver proprio" ON public.parceiros FOR SELECT USING (id = auth.uid());

-- EMPRESAS
CREATE POLICY "Admin acesso total empresas" ON public.empresas FOR ALL USING (public.is_admin());
CREATE POLICY "Parceiro ver carteira" ON public.empresas FOR SELECT USING (parceiro_id = auth.uid());
CREATE POLICY "Cliente ver propria empresa" ON public.empresas FOR SELECT USING (gestor_id = auth.uid());

-- TRABALHADORES
CREATE POLICY "Admin acesso total trabalhadores" ON public.trabalhadores FOR ALL USING (public.is_admin());
CREATE POLICY "Parceiro gerencia trabalhadores" ON public.trabalhadores FOR ALL USING (empresa_id IN (SELECT id FROM public.empresas WHERE parceiro_id = auth.uid()));
CREATE POLICY "Cliente gerencia trabalhadores" ON public.trabalhadores FOR ALL USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));

-- MOVIMENTAÇÕES MENSAIS
CREATE POLICY "Admin acesso total movimentacoes" ON public.movimentacoes_mensais FOR ALL USING (public.is_admin());
CREATE POLICY "Parceiro gerencia movimentacoes" ON public.movimentacoes_mensais FOR ALL USING (empresa_id IN (SELECT id FROM public.empresas WHERE parceiro_id = auth.uid()));
CREATE POLICY "Cliente gerencia movimentacoes" ON public.movimentacoes_mensais FOR ALL USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));

-- SOLICITAÇÕES ASO
CREATE POLICY "Admin acesso total solicitacoes" ON public.solicitacoes_aso FOR ALL USING (public.is_admin());
CREATE POLICY "Parceiro ver solicitacoes" ON public.solicitacoes_aso FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE parceiro_id = auth.uid()));
CREATE POLICY "Cliente ver solicitacoes" ON public.solicitacoes_aso FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));

-- CONTATOS
CREATE POLICY "Admin acesso total contatos" ON public.contatos FOR ALL USING (public.is_admin());
CREATE POLICY "Parceiro ver contatos" ON public.contatos FOR SELECT USING (parceiro_id = auth.uid());

-- CLÍNICAS E PROFISSIONAIS
CREATE POLICY "Todos ver clinicas" ON public.clinicas FOR SELECT USING (true);
CREATE POLICY "Admin gerencia clinicas" ON public.clinicas FOR ALL USING (public.is_admin());

CREATE POLICY "Todos ver profissionais" ON public.profissionais FOR SELECT USING (true);
CREATE POLICY "Admin gerencia profissionais" ON public.profissionais FOR ALL USING (public.is_admin());

-- ASOS
CREATE POLICY "Admin gerencia asos" ON public.asos FOR ALL USING (public.is_admin());
CREATE POLICY "Parceiro ver asos" ON public.asos FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE parceiro_id = auth.uid()));
CREATE POLICY "Cliente ver asos" ON public.asos FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));

-- DOCUMENTOS
CREATE POLICY "Admin gerencia documentos" ON public.documentos FOR ALL USING (public.is_admin());
CREATE POLICY "Parceiro ver documentos" ON public.documentos FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE parceiro_id = auth.uid()));
CREATE POLICY "Cliente ver documentos" ON public.documentos FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));

-- ENCAMINHAMENTOS
CREATE POLICY "Admin gerencia encaminhamentos" ON public.encaminhamentos FOR ALL USING (public.is_admin());
CREATE POLICY "Parceiro ver encaminhamentos" ON public.encaminhamentos FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE parceiro_id = auth.uid()));
CREATE POLICY "Cliente ver encaminhamentos" ON public.encaminhamentos FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));

-- CURSOS E MATRÍCULAS
CREATE POLICY "Todos ver cursos" ON public.cursos FOR SELECT USING (true);
CREATE POLICY "Admin gerencia cursos" ON public.cursos FOR ALL USING (public.is_admin());

CREATE POLICY "Admin gerencia matriculas" ON public.matriculas FOR ALL USING (public.is_admin());
CREATE POLICY "Aluno ver propias matriculas" ON public.matriculas FOR SELECT USING (trabalhador_id = auth.uid());

-- SERVIÇOS
CREATE POLICY "Todos ver servicos" ON public.servicos FOR SELECT USING (true);
CREATE POLICY "Admin gerencia servicos" ON public.servicos FOR ALL USING (public.is_admin());

-- SERVIÇOS CONTRATADOS
CREATE POLICY "Admin gerencia servicos_contratados" ON public.servicos_contratados FOR ALL USING (public.is_admin());
CREATE POLICY "Parceiro ver servicos_contratados" ON public.servicos_contratados FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE parceiro_id = auth.uid()));
CREATE POLICY "Cliente ver servicos_contratados" ON public.servicos_contratados FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));

-- =====================================================
-- VIEW: STATUS DASHBOARD CLIENTE
-- =====================================================
DROP VIEW IF EXISTS public.vw_status_dashboard_cliente;
CREATE OR REPLACE VIEW public.vw_status_dashboard_cliente AS
SELECT 
    e.id AS empresa_id,
    e.nome_fantasia,
    e.cnpj,
    CASE 
        WHEN EXISTS (SELECT 1 FROM public.movimentacoes_mensais mm WHERE mm.empresa_id = e.id AND mm.mes_referencia >= DATE_TRUNC('month', CURRENT_DATE) AND mm.status_afa::text ILIKE 'concluido') THEN 'concluido'
        WHEN EXISTS (SELECT 1 FROM public.movimentacoes_mensais mm WHERE mm.empresa_id = e.id AND mm.mes_referencia >= DATE_TRUNC('month', CURRENT_DATE)) THEN 'pendente'
        ELSE 'nao_enviado'
    END AS status_mes_atual,
    (SELECT COUNT(*) FROM public.trabalhadores t WHERE t.empresa_id = e.id AND t.status_vinculo = 'ativo') AS vidas_ativas,
    (SELECT COUNT(*) FROM public.solicitacoes_aso sa WHERE sa.empresa_id = e.id AND sa.status::text ILIKE 'pendente') AS asos_pendentes
FROM public.empresas e;


-- =====================================================
-- VIEW: MOVIMENTAÇÕES MENSAIS
-- =====================================================
DROP VIEW IF EXISTS public.vw_movimentacoes_mensal;
CREATE OR REPLACE VIEW public.vw_movimentacoes_mensal AS
SELECT 
    mm.id,
    mm.empresa_id,
    e.nome_fantasia,
    e.cnpj,
    p.nome AS nome_parceiro,
    mm.mes_referencia,
    mm.tipo_envio,
    mm.status_afa,
    mm.arquivo_url,
    mm.criado_em
FROM public.movimentacoes_mensais mm
LEFT JOIN public.empresas e ON e.id = mm.empresa_id
LEFT JOIN public.parceiros p ON p.id = e.parceiro_id
ORDER BY mm.criado_em DESC;

SELECT 'Banco de dados, função e políticas configurados com sucesso!' AS resultado;