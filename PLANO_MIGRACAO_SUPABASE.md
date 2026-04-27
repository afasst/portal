# Plano de Migração Supabase - Plataforma AFA

## Visão Geral

Este documento define o plano de migração do banco de dados da Plataforma AFA. A migração será realizada em etapas pequenas, reversíveis e compatíveis com o sistema atual.

**Decisão de produto:** O módulo financeiro não será desenvolvido nesta fase. Views依赖entes de `financeiro`, faturamento, MRR, receita ou cobrança devem ser removidas, desativadas ou substituídas por indicadores operacionais de SST.

---

## Views Atuais - Destino

As seguintes views em `views-dashboard.sql` serão **removidas ou desativadas**:

| View | Motivo |
|------|--------|
| `vw_faturamento_por_ramo` | Depende de `financeiro` inexistente |
| `vw_mrr_mensal` | Depende de `financeiro` inexistente |
| `vw_top_clientes` | Depende de `financeiro` inexistente |
| `vw_movimentacoes_mensal` | Conflito de nome com view em schema.sql |

**Views a manter (indicadores operacionais SST):**
- `vw_status_dashboard_cliente` - Empresas ativas, vidas ativas, ASOs pendentes
- `vw_movimentacoes_mensal` (schema.sql) - Movimentações mensais de trabalhadores

**Views a criar como substitutas de indicadores operacionais:**

| View Proposta | Objetivo | Indicador SST |
|---------------|---------|---------------|
| `vw_indicadores_operacionais` | Dashboard geral admin | Empresas ativas, vidas, documentos vencidos |
| `vw_asos_pendentes` | ASOs pendentes de agendamento | Contagem por empresa |
| `vw_documentos_vencidos` | Documentos SST vencidos | PGR, PCMSO, LTCAT |
| `vw_treinamentos_pendentes` | Treinamentos não iniciados | Por trabalhador/empresa |
| `vw_pendencias_abertas` | Pendências operacionais | Por cliente, tipo, prazo |

---

## Etapas de Migração

### Etapa 1: Tabelas de Suporte (Sem impacto em dados existentes)

#### 1.1 Migration: `001_criar_unidades.sql`

| Campo | Descrição |
|-------|-----------|
| **Nome** | `001_criar_unidades.sql` |
| **Objetivo** | Permitir múltiplas unidades por empresa cliente |
| **Tabelas afetadas** | Nova: `unidades` |
| **Risco** | Baixo - apenas cria tabela nova |
| **Dependências** | Nenhuma |
| **Frontend** | Não |

```sql
-- Criar tabela unidades
CREATE TABLE IF NOT EXISTS public.unidades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES public.empresas(id) ON DELETE CASCADE,
    nome TEXT NOT NULL,
    endereco TEXT,
    cnpj TEXT,
    status TEXT DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo')),
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- RLS
ALTER TABLE public.unidades ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin gerencia unidades" ON public.unidades
    FOR ALL USING (public.is_admin());

CREATE POLICY "Empresa ve suas unidades" ON public.unidades
    FOR SELECT USING (empresa_id IN (
        SELECT id FROM public.empresas WHERE gestor_id = auth.uid()
    ));

CREATE POLICY "Parceiro ve unidades da carteira" ON public.unidades
    FOR SELECT USING (empresa_id IN (
        SELECT id FROM public.empresas WHERE parceiro_id = auth.uid()
    ));
```

**Critério de teste:**
- [ ] Admin vê todas as unidades
- [ ] Cliente vê apenas unidades da própria empresa
- [ ] Parceiro vê unidades dos clientes vinculados
- [ ] Foreign key com `empresas` funciona corretamente

---

#### 1.2 Migration: `002_criar_cargos.sql`

| Campo | Descrição |
|-------|-----------|
| **Nome** | `002_criar_cargos.sql` |
| **Objetivo** | Normalizar CBO/cargos para vinculação com trabalhadores |
| **Tabelas afetadas** | Nova: `cargos` |
| **Risco** | Baixo - apenas cria tabela nova |
| **Dependências** | Nenhuma |
| **Frontend** | Atualização futura de `trabalhadores` para usar FK |

```sql
CREATE TABLE IF NOT EXISTS public.cargos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    descricao TEXT NOT NULL,
    cbo TEXT,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.cargos ENABLE ROW LEVEL SECURITY;

-- Público para consulta, admin para edição
CREATE POLICY "Todos veem cargos" ON public.cargos
    FOR SELECT USING (true);

CREATE POLICY "Admin gerencia cargos" ON public.cargos
    FOR ALL USING (public.is_admin());
```

**Critério de teste:**
- [ ] Admin pode inserir/editar cargos
- [ ] Qualquer usuário autenticado pode consultar cargos
- [ ] CBO pode ser pesquisado

---

#### 1.3 Migration: `003_criar_importacoes.sql`

| Campo | Descrição |
|-------|-----------|
| **Nome** | `003_criar_importacoes.sql` |
| **Objetivo** | Rastrear todas as operações de importação de dados |
| **Tabelas afetadas** | Nova: `importacoes` |
| **Risco** | Baixo - apenas cria tabela nova |
| **Dependências** | Nenhuma |
| **Frontend** | Atualização futura de parceiros.html e cliente.html |

```sql
CREATE TABLE IF NOT EXISTS public.importacoes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tipo TEXT NOT NULL CHECK (tipo IN ('trabalhadores', 'empresas', 'documentos', 'movimentacoes')),
    usuario_id UUID REFERENCES public.perfis(id),
    empresa_id UUID REFERENCES public.empresas(id),
    arquivo_nome TEXT,
    arquivo_url TEXT,
    linhas_total INTEGER DEFAULT 0,
    linhas_aceitas INTEGER DEFAULT 0,
    linhas_rejeitadas INTEGER DEFAULT 0,
    erros_json JSONB,
    status TEXT DEFAULT 'pendente' CHECK (status IN ('pendente', 'processando', 'sucesso', 'erro_parcial', 'erro')),
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.importacoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin ve todas importacoes" ON public.importacoes
    FOR SELECT USING (public.is_admin());

CREATE POLICY "Empresa ve suas importacoes" ON public.importacoes
    FOR SELECT USING (empresa_id IN (
        SELECT id FROM public.empresas WHERE gestor_id = auth.uid()
    ));

CREATE POLICY "Parceiro ve importacoes da carteira" ON public.importacoes
    FOR SELECT USING (empresa_id IN (
        SELECT id FROM public.empresas WHERE parceiro_id = auth.uid()
    ));
```

**Critério de teste:**
- [ ] Importações são registradas com tipo, usuário e empresa
- [ ] Erros são armazenados em JSON
- [ ] Admin vê todas as importações
- [ ] Cliente/parceiro vê apenas importações vinculadas

---

### Etapa 2: Auditoria e Segurança

#### 2.1 Migration: `004_criar_auditoria_logs.sql`

| Campo | Descrição |
|-------|-----------|
| **Nome** | `004_criar_auditoria_logs.sql` |
| **Objetivo** | Registrar ações críticas para rastreabilidade |
| **Tabelas afetadas** | Nova: `auditoria_logs` |
| **Risco** | Baixo - apenas cria tabela nova |
| **Dependências** | Nenhuma |
| **Frontend** | Não diretamente - logs via backend |

```sql
CREATE TABLE IF NOT EXISTS public.auditoria_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id UUID,
    acao TEXT NOT NULL,
    entidade TEXT NOT NULL,
    entidade_id UUID,
    antes JSONB,
    depois JSONB,
    ip TEXT,
    user_agent TEXT,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.auditoria_logs ENABLE ROW LEVEL SECURITY;

-- Apenas admin consulta logs de auditoria
CREATE POLICY "Admin ve logs de auditoria" ON public.auditoria_logs
    FOR SELECT USING (public.is_admin());
```

**Ações a registrar:**
- Login/logout
- Upload de arquivos
- Importação de cadastros
- Validação de documentos
- Alteração de vínculo cliente-parceiro
- Liberação de documentos SST
- Emissão de certificados

**Critério de teste:**
- [ ] Logs são criados com usuario_id, ação, entidade
- [ ] IP e user_agent são registrados quando disponíveis
- [ ] Apenas admin acessa os logs
- [ ] Dados sensíveis não são expostos nos logs (CPF completo, senhas)

---

### Etapa 3: Controle Operacional

#### 3.1 Migration: `005_criar_pendencias.sql`

| Campo | Descrição |
|-------|-----------|
| **Nome** | `005_criar_pendencias.sql` |
| **Objetivo** | Controlar pendências operacionais entre AFA, clientes e parceiros |
| **Tabelas afetadas** | Nova: `pendencias` |
| **Risco** | Baixo - apenas cria tabela nova |
| **Dependências** | Nenhuma |
| **Frontend** | Atualização futura do admin.html |

```sql
CREATE TABLE IF NOT EXISTS public.pendencias (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID REFERENCES public.empresas(id),
    tipo TEXT NOT NULL CHECK (tipo IN (
        'documento_pendente',
        'treinamento_pendente',
        'aso_pendente',
        'dado_incompleto',
        'revisao_tecnica',
        'libertacao_documento',
        'outro'
    )),
    descricao TEXT NOT NULL,
    responsavel_id UUID REFERENCES public.perfis(id),
    prazo DATE,
    status TEXT DEFAULT 'aberta' CHECK (status IN ('aberta', 'em_andamento', 'resolvida', 'cancelada')),
    data_conclusao DATE,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.pendencias ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin gerencia pendencias" ON public.pendencias
    FOR ALL USING (public.is_admin());

CREATE POLICY "Empresa ve suas pendencias" ON public.pendencias
    FOR SELECT USING (empresa_id IN (
        SELECT id FROM public.empresas WHERE gestor_id = auth.uid()
    ));

CREATE POLICY "Parceiro ve pendencias da carteira" ON public.pendencias
    FOR SELECT USING (empresa_id IN (
        SELECT id FROM public.empresas WHERE parceiro_id = auth.uid()
    ));
```

**Critério de teste:**
- [ ] Admin cria, edita e conclude pendências
- [ ] Cliente vê pendências da própria empresa
- [ ] Parceiro vê pendências dos clientes vinculados
- [ ] Status é atualizado corretamente

---

### Etapa 4: Programas SST

#### 4.1 Migration: `006_criar_programas_sst.sql`

| Campo | Descrição |
|-------|-----------|
| **Nome** | `006_criar_programas_sst.sql` |
| **Objetivo** | Controlar PGR, PCMSO, LTCAT e versões |
| **Tabelas afetadas** | Nova: `programas_sst` |
| **Risco** | Baixo - apenas cria tabela nova |
| **Dependências** | Etapa 1 (unidades) recomendada |
| **Frontend** | Atualização futura do admin.html |

```sql
CREATE TABLE IF NOT EXISTS public.programas_sst (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id UUID NOT NULL REFERENCES public.empresas(id),
    unidade_id UUID REFERENCES public.unidades(id),
    tipo TEXT NOT NULL CHECK (tipo IN ('PGR', 'PCMSO', 'LTCAT', 'PPRA', 'PCA', 'PRA')),
    status TEXT DEFAULT 'elaboracao' CHECK (status IN (
        'elaboracao',
        'revisao',
        'aprovado',
        'vigente',
        'vencido',
        'cancelado'
    )),
    version INTEGER DEFAULT 1,
    valido_de DATE,
    valido_ate DATE,
    arquivo_url TEXT,
    responsavel_afa_id UUID REFERENCES public.perfis(id),
    observacoes TEXT,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.programas_sst ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin gerencia programas_sst" ON public.programas_sst
    FOR ALL USING (public.is_admin());

CREATE POLICY "Empresa ve seus programas" ON public.programas_sst
    FOR SELECT USING (empresa_id IN (
        SELECT id FROM public.empresas WHERE gestor_id = auth.uid()
    ));

CREATE POLICY "Parceiro ve programas da carteira" ON public.programas_sst
    FOR SELECT USING (empresa_id IN (
        SELECT id FROM public.empresas WHERE parceiro_id = auth.uid()
    ));
```

**Critério de teste:**
- [ ] Admin cadastra programas por empresa
- [ ] Controle de versões funciona
- [ ] Validade é rastreável
- [ ] Arquivo pode ser vinculado

---

#### 4.2 Migration: `007_criar_plano_acao_pgr.sql`

| Campo | Descrição |
|-------|-----------|
| **Nome** | `007_criar_plano_acao_pgr.sql` |
| **Objetivo** | Controlar plano de ação do PGR |
| **Tabelas afetadas** | Nova: `plano_acao_pgr` |
| **Risco** | Baixo - apenas cria tabela nova |
| **Dependências** | Etapa 4.1 (programas_sst) |
| **Frontend** | Atualização futura do admin.html |

```sql
CREATE TABLE IF NOT EXISTS public.plano_acao_pgr (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    programa_sst_id UUID REFERENCES public.programas_sst(id),
    risco TEXT NOT NULL,
    medida_controle TEXT NOT NULL,
    responsavel_id UUID REFERENCES public.perfis(id),
    prazo DATE,
    status TEXT DEFAULT 'pendente' CHECK (status IN ('pendente', 'em_andamento', 'concluida', 'nao_aplicavel')),
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.plano_acao_pgr ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin gerencia plano_acao" ON public.plano_acao_pgr
    FOR ALL USING (public.is_admin());
```

**Critério de teste:**
- [ ] Ações vinculadas ao programa SST correto
- [ ] Prazo e responsável rastreáveis
- [ ] Status atualizado corretamente

---

### Etapa 5: EAD e Treinamentos Expandidos

#### 5.1 Migration: `008_estruturar_treinamentos.sql`

| Campo | Descrição |
|-------|-----------|
| **Nome** | `008_estruturar_treinamentos.sql` |
| **Objetivo** | Expandir estrutura de cursos para treinamentos hierárquicos |
| **Tabelas afetadas** | Nova: `treinamentos`, `treinamento_conteudos`, `treinamento_trabalhador` |
| **Risco** | Baixo - cria tabelas novas, mantém `cursos` |
| **Dependências** | Nenhuma |
| **Frontend** | Atualização futura de ead.html e player.html |

```sql
-- Treinamentos (catálogo expandido)
CREATE TABLE IF NOT EXISTS public.treinamentos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    titulo TEXT NOT NULL,
    descricao TEXT,
    tipo TEXT DEFAULT 'obrigatorio' CHECK (tipo IN ('obrigatorio', 'capacitacao', 'atualizacao', 'outro')),
    duracao_minutos INTEGER,
    validade_meses INTEGER,
    ativo BOOLEAN DEFAULT true,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- Conteúdos (aulas/vídeos/materiais)
CREATE TABLE IF NOT EXISTS public.treinamento_conteudos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    treinamento_id UUID NOT NULL REFERENCES public.treinamentos(id) ON DELETE CASCADE,
    titulo TEXT NOT NULL,
    tipo TEXT DEFAULT 'video' CHECK (tipo IN ('video', 'aula', 'arquivo', 'avaliacao')),
    url TEXT,
    arquivo_nome TEXT,
    ordem INTEGER DEFAULT 0,
    duracao_minutos INTEGER,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- Matrícula e progresso
CREATE TABLE IF NOT EXISTS public.treinamento_trabalhador (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    treinamento_id UUID NOT NULL REFERENCES public.treinamentos(id),
    trabalhador_id UUID NOT NULL REFERENCES public.trabalhadores(id),
    status TEXT DEFAULT 'nao_iniciado' CHECK (status IN ('nao_iniciado', 'em_andamento', 'concluido', 'expirado')),
    data_inicio TIMESTAMPTZ,
    data_conclusao TIMESTAMPTZ,
    progresso INTEGER DEFAULT 0,
    certificado_url TEXT,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- RLS
ALTER TABLE public.treinamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.treinamento_conteudos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.treinamento_trabalhador ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Todos veem treinamentos ativos" ON public.treinamentos
    FOR SELECT USING (ativo = true);

CREATE POLICY "Admin gerencia treinamentos" ON public.treinamentos
    FOR ALL USING (public.is_admin());

CREATE POLICY "Conteudos visiveis para matriculados" ON public.treinamento_conteudos
    FOR SELECT USING (treinamento_id IN (
        SELECT treinamento_id FROM public.treinamento_trabalhador WHERE trabalhador_id = auth.uid()
    ));

CREATE POLICY "Admin gerencia matriculas" ON public.treinamento_trabalhador
    FOR ALL USING (public.is_admin());

CREATE POLICY "Trabalhador ve suas matriculas" ON public.treinamento_trabalhador
    FOR SELECT USING (trabalhador_id = auth.uid());
```

**Critério de teste:**
- [ ] Treinamentos ativos são listados
- [ ] Conteúdos só aparecem para trabalhadores matriculados
- [ ] Progresso é registrado
- [ ] Admin pode matricular trabalhadores

---

### Etapa 6: Views Operacionais SST

#### 6.1 Migration: `009_criar_views_operacionais.sql`

| Campo | Descrição |
|-------|-----------|
| **Nome** | `009_criar_views_operacionais.sql` |
| **Objetivo** | Substituir views financeiras por indicadores operacionais |
| **Tabelas afetadas** | Views novas |
| **Risco** | Baixo - apenas cria views |
| **Dependências** | Etapas anteriores (unidades, pendencias, treinamento_trabalhador) |
| **Frontend** | Atualização futura do admin.html |

```sql
-- View: Indicadores Operacionais Gerais
DROP VIEW IF EXISTS public.vw_indicadores_operacionais;
CREATE OR REPLACE VIEW public.vw_indicadores_operacionais AS
SELECT 
    (SELECT COUNT(*) FROM public.empresas WHERE status = 'ativo') AS empresas_ativas,
    (SELECT COUNT(*) FROM public.trabalhadores WHERE status_vinculo = 'ativo') AS vidas_ativas,
    (SELECT COUNT(*) FROM public.solicitacoes_aso WHERE status = 'pendente') AS solicitacoes_aso_pendentes,
    (SELECT COUNT(*) FROM public.treinamento_trabalhador WHERE status = 'nao_iniciado') AS treinamentos_nao_iniciados,
    (SELECT COUNT(*) FROM public.movimentacoes_mensais WHERE status_afa = 'pendente') AS movimentacoes_pendentes;

-- View: ASOs Pendentes por Empresa
DROP VIEW IF EXISTS public.vw_asos_pendentes;
CREATE OR REPLACE VIEW public.vw_asos_pendentes AS
SELECT 
    e.id AS empresa_id,
    e.nome_fantasia,
    COUNT(sa.id) AS total_pendentes
FROM public.empresas e
LEFT JOIN public.solicitacoes_aso sa ON sa.empresa_id = e.id AND sa.status = 'pendente'
GROUP BY e.id, e.nome_fantasia
ORDER BY total_pendentes DESC;

-- View: Documentos Vencidos
DROP VIEW IF EXISTS public.vw_documentos_vencidos;
CREATE OR REPLACE VIEW public.vw_documentos_vencidos AS
SELECT 
    d.id,
    d.empresa_id,
    e.nome_fantasia,
    d.tipo,
    d.nome,
    d.validade,
    d.status,
    CASE 
        WHEN d.validade < CURRENT_DATE THEN 'vencido'
        WHEN d.validade < CURRENT_DATE + INTERVAL '30 days' THEN 'a_vencer'
        ELSE 'valido'
    END AS status_vencimento
FROM public.documentos d
JOIN public.empresas e ON e.id = d.empresa_id
WHERE d.validade IS NOT NULL
ORDER BY d.validade;

-- View: Pendências Abertas
DROP VIEW IF EXISTS public.vw_pendencias_abertas;
CREATE OR REPLACE VIEW public.vw_pendencias_abertas AS
SELECT 
    p.id,
    p.empresa_id,
    e.nome_fantasia,
    p.tipo,
    p.descricao,
    p.prazo,
    p.status,
    CASE 
        WHEN p.prazo < CURRENT_DATE AND p.status = 'aberta' THEN 'atrasada'
        WHEN p.prazo < CURRENT_DATE + INTERVAL '7 days' AND p.status = 'aberta' THEN 'proximo_prazo'
        ELSE 'no_prazo'
    END AS situacao_prazo
FROM public.pendencias p
JOIN public.empresas e ON e.id = p.empresa_id
WHERE p.status IN ('aberta', 'em_andamento')
ORDER BY p.prazo NULLS LAST;
```

**Critério de teste:**
- [ ] Views retornam dados corretos
- [ ] Indicadores são calculados sem erro
- [ ] Filtros por empresa funcionam

---

### Etapa 7: Expansão de Colunas (Opcional - Sem Ruptura)

#### 7.1 Migration: `010_expandir_trabalhadores.sql`

| Campo | Descrição |
|-------|-----------|
| **Nome** | `010_expandir_trabalhadores.sql` |
| **Objetivo** | Adicionar campos úteis sem remover existentes |
| **Tabelas afetadas** | `trabalhadores` (ADD columns only) |
| **Risco** | Baixo - adiciona colunas, não remove |
| **Dependências** | Nenhuma |
| **Frontend** | Não requer atualização imediata |

```sql
-- Adicionar colunas opcionais (sem remover existentes)
ALTER TABLE public.trabalhadores 
    ADD COLUMN IF NOT EXISTS data_nascimento DATE,
    ADD COLUMN IF NOT EXISTS email TEXT,
    ADD COLUMN IF NOT EXISTS telefone TEXT,
    ADD COLUMN IF NOT EXISTS cbo TEXT,
    ADD COLUMN IF NOT EXISTS funcao TEXT,
    ADD COLUMN IF NOT EXISTS unidade_id UUID REFERENCES public.unidades(id);
```

**Critério de teste:**
- [ ] Colunas são adicionadas sem erro
- [ ] Dados existentes permanecem intactos
- [ ] FK para unidades funciona quando unidade_id é preenchido

---

## Primeira Migration Recomendada

Com base no plano e na decisão de produto (sem financeiro), a **primeira migration recomendada** é:

### `001_criar_unidades.sql`

**Justificativa:**
1. É a tabela mais fundamental para o modelo de empresas com múltiplas unidades
2. Não quebra nenhuma funcionalidade existente
3. Outras tabelas futuras (trabalhadores, programas_sst) podem referenciá-la
4. Permite testar o fluxo completo de criação, RLS e FK antes de avançar
5. Impacto mínimo se precisar rollback

**Antes de executar:**
- [ ] Backup do banco realizado
- [ ] RLS está ativo em todas as tabelas
- [ ] Teste em ambiente de homologação

**Após executar:**
- [ ] Verificar FK com `empresas`
- [ ] Testar RLS para admin, cliente e parceiro
- [ ] Verificar que nenhum código existente quebra

---

## Resumo do Plano

| Etapa | Migrations | Prioridade |
|-------|------------|------------|
| 1 | unidades, cargos, importacoes | Alta |
| 2 | auditoria_logs | Alta |
| 3 | pendencias | Alta |
| 4 | programas_sst, plano_acao_pgr | Média |
| 5 | treinamentos expandido | Média |
| 6 | views operacionais SST | Média |
| 7 | expansão trabalhadores | Baixa |

**Total de migrations: 9**

**Primeira migration: `001_criar_unidades.sql`**

---

**Data: 2026-04-24**  
**Escopo: PLATAFORMA_AFA_SPEC.md, AGENTS.md, SECURITY.md, AUDITORIA_MODELAGEM_DADOS.md**  
**Decisão: Módulo financeiro fora do escopo**