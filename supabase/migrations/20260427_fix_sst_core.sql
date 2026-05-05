-- Migration: 20260427_fix_sst_core.sql

-- 1. Modificar trabalhadores (eSocial)
ALTER TABLE public.trabalhadores 
ADD COLUMN IF NOT EXISTS cbo TEXT,
ADD COLUMN IF NOT EXISTS matricula_esocial TEXT,
ADD COLUMN IF NOT EXISTS turno TEXT;

-- 2. Modificar asos (Controle Clínico)
ALTER TABLE public.asos
ADD COLUMN IF NOT EXISTS resultado TEXT CHECK (resultado IN ('Apto', 'Inapto')),
ADD COLUMN IF NOT EXISTS natureza_exame TEXT,
ADD COLUMN IF NOT EXISTS medico_examinador_crm TEXT,
ADD COLUMN IF NOT EXISTS riscos_avaliados TEXT,
ADD COLUMN IF NOT EXISTS exames_vinculados TEXT;

-- 3. Criar GHE
CREATE TABLE IF NOT EXISTS public.ghe (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID REFERENCES public.empresas(id),
    nome TEXT NOT NULL,
    descricao TEXT,
    qtde_trabalhadores INTEGER DEFAULT 0,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.ghe ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin gerencia ghe" ON public.ghe FOR ALL USING (public.is_admin());
CREATE POLICY "Cliente ver ghe" ON public.ghe FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));
CREATE POLICY "Parceiro ver ghe" ON public.ghe FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE parceiro_id = auth.uid()));

-- 4. Base de Riscos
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
ALTER TABLE public.base_conhecimento_riscos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Todos ver base_riscos" ON public.base_conhecimento_riscos FOR SELECT USING (true);
CREATE POLICY "Admin gerencia base_riscos" ON public.base_conhecimento_riscos FOR ALL USING (public.is_admin());

-- 5. Inventario PGR
CREATE TABLE IF NOT EXISTS public.pgr_inventario (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID REFERENCES public.empresas(id),
    id_ghe UUID REFERENCES public.ghe(id),
    id_risco UUID REFERENCES public.base_conhecimento_riscos(id),
    probabilidade INTEGER,
    severidade INTEGER,
    grau_risco INTEGER,
    medidas_controle TEXT,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.pgr_inventario ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin gerencia pgr_inventario" ON public.pgr_inventario FOR ALL USING (public.is_admin());
CREATE POLICY "Cliente ver pgr_inventario" ON public.pgr_inventario FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));
CREATE POLICY "Parceiro ver pgr_inventario" ON public.pgr_inventario FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE parceiro_id = auth.uid()));

-- 6. Plano de Ação PGR
CREATE TABLE IF NOT EXISTS public.pgr_plano_acao (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID REFERENCES public.empresas(id),
    id_inventario UUID REFERENCES public.pgr_inventario(id),
    o_que TEXT NOT NULL,
    quem TEXT,
    quando DATE,
    status TEXT DEFAULT 'pendente',
    criado_em TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.pgr_plano_acao ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin gerencia pgr_plano_acao" ON public.pgr_plano_acao FOR ALL USING (public.is_admin());
CREATE POLICY "Cliente ver pgr_plano_acao" ON public.pgr_plano_acao FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));
CREATE POLICY "Parceiro ver pgr_plano_acao" ON public.pgr_plano_acao FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE parceiro_id = auth.uid()));

-- 7. PCMSO Exames
CREATE TABLE IF NOT EXISTS public.pcmso_exames (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID REFERENCES public.empresas(id),
    id_risco UUID REFERENCES public.base_conhecimento_riscos(id),
    exame TEXT NOT NULL,
    periodicidade_meses INTEGER DEFAULT 12,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.pcmso_exames ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin gerencia pcmso_exames" ON public.pcmso_exames FOR ALL USING (public.is_admin());
CREATE POLICY "Cliente ver pcmso_exames" ON public.pcmso_exames FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE gestor_id = auth.uid()));
CREATE POLICY "Parceiro ver pcmso_exames" ON public.pcmso_exames FOR SELECT USING (empresa_id IN (SELECT id FROM public.empresas WHERE parceiro_id = auth.uid()));

-- 8. VIEW SCORE SST DASHBOARD
-- Calcula score e conformidade 100% no banco
DROP VIEW IF EXISTS public.vw_dashboard_score_sst;
CREATE OR REPLACE VIEW public.vw_dashboard_score_sst AS
SELECT 
    e.id AS empresa_id,
    e.nome_fantasia,
    e.cnpj,
    
    (SELECT COUNT(*) FROM public.trabalhadores t WHERE t.empresa_id = e.id AND t.status_vinculo = 'ativo') AS vidas_ativas,
    
    COALESCE(bool_or(d.tipo = 'PGR' AND d.status = 'ativo' AND (d.validade IS NULL OR d.validade >= CURRENT_DATE)), false) AS tem_pgr,
    COALESCE(bool_or(d.tipo = 'PCMSO' AND d.status = 'ativo' AND (d.validade IS NULL OR d.validade >= CURRENT_DATE)), false) AS tem_pcmso,
    
    (SELECT COUNT(*) FROM public.asos a WHERE a.empresa_id = e.id AND a.data_vencimento < CURRENT_DATE) AS asos_vencidos,
    
    (SELECT COUNT(*) FROM public.movimentacoes_mensais m WHERE m.empresa_id = e.id AND m.status_afa = 'erro') AS esocial_erros,
    
    GREATEST(0,
        100 
        - CASE WHEN COALESCE(bool_or(d.tipo = 'PGR' AND d.status = 'ativo' AND (d.validade IS NULL OR d.validade >= CURRENT_DATE)), false) THEN 0 ELSE 20 END
        - CASE WHEN COALESCE(bool_or(d.tipo = 'PCMSO' AND d.status = 'ativo' AND (d.validade IS NULL OR d.validade >= CURRENT_DATE)), false) THEN 0 ELSE 20 END
        - ((SELECT COUNT(*) FROM public.asos a WHERE a.empresa_id = e.id AND a.data_vencimento < CURRENT_DATE) * 5)
        - ((SELECT COUNT(*) FROM public.movimentacoes_mensais m WHERE m.empresa_id = e.id AND m.status_afa = 'erro') * 10)
        - CASE WHEN e.cnpj IS NULL OR TRIM(e.cnpj) = '' THEN 15 ELSE 0 END
    ) AS score
    
FROM public.empresas e
LEFT JOIN public.documentos d ON d.empresa_id = e.id
GROUP BY e.id, e.nome_fantasia, e.cnpj;

