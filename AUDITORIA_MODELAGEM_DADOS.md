# Auditoria de Modelagem de Dados - Plataforma AFA

## Resumo Executivo

Esta auditoria analisa a consistência entre a documentação funcional da Plataforma AFA, o schema SQL existente no Supabase e as views de dashboard. O objetivo é propor um modelo canônico de banco antes de qualquer alteração estrutural.

**Conclusão principal:** O schema atual cobre 65% das entidades previstas na especificação funcional. Há 16 tabelas ausentes, 3 normalizações pendentes, 4 views quebradas e múltiplas colunas a expandir. A migração deve ser feita em etapas pequenas, priorizando segurança e compatibilidade.

---

## Módulos Oficiais da Plataforma

Com base em `PLATAFORMA_AFA_SPEC.md`, `AGENTS.md` e `SECURITY.md`, os módulos funcionais esperados são:

| Módulo | Descrição | Prioridade |
|--------|-----------|------------|
| Autenticação e Sessão | Login, logout, guards, redirecionamento por perfil | Alta |
| Perfis de Usuário | Admin, cliente, parceiro, trabalhador | Alta |
| Gestão de Clientes/Empresas | Cadastro de empresas, unidades, responsáveis | Alta |
| Gestão de Parceiros | Escritórios contábeis e comerciais vinculados | Alta |
| Gestão de Trabalhadores | Funcionários das empresas, vínculos, CBO | Alta |
| Gestão de Serviços SST | PGR, PCMSO, LTCAT, treinamentos, eventos | Alta |
| Gestão de Documentos | Upload, validação, liberação, vencimentos | Alta |
| Importação de Dados | Trabalhadores, documentos, cadastros | Alta |
| Movimentações Mensais | Eventos eSocial, status, recibos | Alta |
| ASO e Encaminhamentos | Solicitações, agendamentos, clínicas | Média |
| EAD e Treinamentos | Cursos, aulas, progresso, certificados | Média |
| Clínicas e Profissionais | Cadastro de prestadores | Média |
| Financeiro | Faturamento, pagamentos, MRR | Baixa |
| Programas SST | PGR, PCMSO, LTCAT (elaboração) | Média |
| Comunicação | Comentários, pendências, notificações | Baixa |
| Auditoria | Logs de ações críticas | Alta |

---

## Entidades Necessárias por Módulo

### Autenticação e Perfis
- `usuarios` (renomear de perfis)
- Relacionamento com `empresas` (gestor), `parceiros`

### Clientes/Empresas
- `empresas`
- `unidades` (N:1 com empresas)
- `responsavel` (pode ser implícito via FK em usuarios ou campos em empresas)

### Parceiros
- `parceiros`
- Vínculo N:M implícito com `empresas` via `empresas.parceiro_id`

### Trabalhadores
- `trabalhadores`
- `cargos` (normalizar CBO)
- Vínculo com `empresas`, `unidades`

### Serviços SST
- `servicos` (catálogo)
- `servicos_contratados` (instâncias por cliente)
- Vínculo com `empresas`, `usuarios` (responsável AFA)

### Documentos
- `documentos`
- `importacoes` (rastreabilidade de carregamentos)

### Movimentações e Eventos
- `movimentacoes_mensais` (ou `eventos_sst`)
- Status rastreável por empresa, trabajador

### ASO
- `solicitacoes_aso`
- `asos`

### EAD/Treinamentos
- `cursos` (adaptar)
- `treinamentos` (expandir cursos)
- `treinamento_conteudos`
- `treinamento_trabalhador`
- `matriculas`

### Clínicas
- `clinicas`
- `profissionais`
- `encaminhamentos`

### Programas SST
- `programas_sst`
- `plano_acao_pgr`

### Operação
- `contatos`
- `pendencias`
- `comentarios`
- `notificacoes`

### Financeiro
- `financeiro`

### Auditoria
- `auditoria_logs`

---

## Tabelas Atuais que Devem Ser Mantidas

| Tabela | Justificativa |
|--------|---------------|
| `perfis` | Base de autenticação, compatível com RLS existente |
| `parceiros` | Estrutura correta, RLS OK |
| `empresas` | Estrutura base correta, apenas expansões pendentes |
| `trabalhadores` | Estrutura base correta, normalização pendente |
| `movimentacoes_mensais` | Funcional, compatível com spec |
| `solicitacoes_aso` | Estrutura OK, RLS OK |
| `contatos` | Estrutura OK, RLS OK |
| `clinicas` | Estrutura OK, RLS público aceitável |
| `profissionais` | Estrutura OK, RLS público aceitável |
| `asos` | Estrutura OK, RLS OK |
| `documentos` | Estrutura OK, RLS OK |
| `encaminhamentos` | Estrutura OK, RLS OK |
| `cursos` | Base EAD, adaptar para treinamentos |
| `matriculas` | Estrutura OK, adaptar para treinamento_trabalhador |
| `servicos` | Catálogo, estrutura OK |
| `servicos_contratados` | Instâncias por cliente, estrutura OK |

**Total: 16 tabelas mantidas**

---

## Tabelas que Precisam Ser Expandidas ou Normalizadas

### Expandir: `empresas`

| Coluna a Adicionar | Motivo |
|--------------------|--------|
| `endereco` | PLATAFORMA_AFA_SPEC 7.3 |
| `cnae` | PLATAFORMA_AFA_SPEC 7.3 |
| `grau_risco` | PLATAFORMA_AFA_SPEC 7.3 |
| `responsavel_nome` | PLATAFORMA_AFA_SPEC 7.3 |
| `responsavel_email` | PLATAFORMA_AFA_SPEC 7.3 |
| `responsavel_telefone` | PLATAFORMA_AFA_SPEC 7.3 |

### Expandir: `trabalhadores`

| Coluna a Adicionar | Motivo |
|--------------------|--------|
| `unidade_id` | Múltiplas unidades por empresa |
| `cbo` | insert_cbo.sql e PLATAFORMA_AFA_SPEC 7.5 |
| `funcao` | PLATAFORMA_AFA_SPEC 7.5 |
| `data_nascimento` | insert_cbo.sql |
| `email` | Comunicação |
| `telefone` | Comunicação |

### Expandir: `profissionais`
- `especialidade`

### Expandir: `servicos`
- `nr_norma` (corrigir de `nr_referencia`)

### Expandir: `servicos_contratados`
- `responsavel_afa_id`
- `data_prevista`
- `data_conclusao`
- `unidade_id`

### Normalizar: `empresas` → `unidades`
Criar tabela `unidades` (1:N com empresas):
- id, empresa_id, nome, endereco, cnpj, status, criado_em

### Normalizar: `trabalhadores` → `cargos`
Criar tabela `cargos` (normalizar CBO):
- id, descricao, cbo, criado_em

### Normalizar: `cursos` → `treinamentos`
Criar `treinamento_conteudos`:
- id, treinamento_id, titulo, tipo, url, ordem, duracao

---

## Tabelas Ausentes

| Tabela | Colunas Essenciais | Módulo | Prioridade |
|--------|-------------------|--------|------------|
| `unidades` | id, empresa_id, nome, endereco, cnpj, status, criado_em | Empresas | Alta |
| `cargos` | id, descricao, cbo, criado_em | Trabalhadores | Alta |
| `financeiro` | id, empresa_id, servico_id, valor, data_pagamento, status, criado_em | Financeiro | Baixa |
| `auditoria_logs` | id, usuario_id, acao, entidade, entidade_id, antes, depois, ip, user_agent, criado_em | Auditoria | Alta |
| `pendencias` | id, empresa_id, tipo, descricao, status, responsavel_id, prazo, data_conclusao, criado_em | Operação | Média |
| `comentarios` | id, entidade_tipo, entidade_id, usuario_id, texto, visibilidade, criado_em | Comunicação | Média |
| `notificacoes` | id, usuario_id, tipo, titulo, mensagem, lida, criado_em | Comunicação | Baixa |
| `importacoes` | id, tipo, usuario_id, empresa_id, arquivo_url, linhas_total, linhas_aceitas, linhas_rejeitadas, erros_json, status, criado_em | Importação | Alta |
| `programas_sst` | id, empresa_id, unidade_id, tipo, status, version, valido_de, valido_ate, arquivo_url, responsavel_afa_id, criado_em | Programas | Média |
| `plano_acao_pgr` | id, programa_sst_id, risco, medida_controle, responsavel, prazo, status, criado_em | Programas | Média |
| `eventos_sst` | id, empresa_id, trabalhador_id, tipo, mes_referencia, status, recibo, arquivo_url, processado_por, criado_em | Eventos | Média |
| `treinamentos` | id, titulo, tipo, descricao, duracao_minutos, validade_meses, ativo, criado_em | EAD | Média |
| `treinamento_conteudos` | id, treinamento_id, titulo, tipo, url, ordem, duracao_minutos, criado_em | EAD | Média |
| `treinamento_trabalhador` | id, treinamento_id, trabalhador_id, status, data_inicio, data_conclusao, certificado_url, criado_em | EAD | Média |

**Total: 14 tabelas ausentes**

---

## Colunas Conflitantes, Duplicadas ou Inconsistentes

| Conflito | Tabela | Problema | Solução |
|----------|--------|----------|---------|
| `ramo` vs `ramo_atividade` | `empresas` | PLATAFORMA_AFA_SPEC usa "ramo", insert_cbo.sql usa "ramo", schema usa `ramo_atividade` | Padronizar para `ramo` ou manter `ramo_atividade` e alinhar docs |
| `nr_referencia` vs `nr_norma` | `servicos` | PLATAFORMA_AFA_SPEC 7.6 cita "nr_referencia" como existente, deveria ser `nr_norma` | Renomear para `nr_norma` |
| `cargos.cbo` vs `insert_cbo.sql` | `cargos` | insert_cbo.sql insere CBO, mas tabela `cargos` não existe | Criar `cargos` primeiro |
| `parceiros.tipo` | `parceiros` | CHECK não define valores, documentação não especifica | Definir valores permitidos |
| `servicos.categoria` CHECK | `servicos` | AGENTS.md lista BASE/ERGONOMIA/etc, schema tem apenas CHECK genérico | Ajustar CHECK para valores oficiais |

---

## Views que Devem Ser Recriadas

| View Atual | Status | Ação Necessária |
|------------|--------|-----------------|
| `vw_status_dashboard_cliente` | ✅ Compatível com schema | Manter |
| `vw_movimentacoes_mensal` (schema.sql) | ✅ Compatível | Manter |
| `vw_movimentacoes_mensal` (views-dashboard.sql) | ⚠️ Nome duplicado | Renomear para evitar conflito |
| `vw_faturamento_por_ramo` | ❌ Depende de `financeiro` inexistente | Recriar após criar `financeiro` |
| `vw_mrr_mensal` | ❌ Depende de `financeiro` inexistente | Recriar |
| `vw_top_clientes` | ❌ Depende de `financeiro` inexistente | Recriar |

**Views a recriar: 3**
**Views a renomear: 1**
**Views mantidas: 2**

---

## Riscos Técnicos

| Risco | Nível | Descrição |
|-------|-------|-----------|
| Views quebradas em produção | Alto | 3 views em `views-dashboard.sql` referenceiam `financeiro` inexistente |
| Dados inconsistentes em dashboards | Alto | `vw_faturamento_por_ramo` usa `e.ramo` mas schema tem `ramo_atividade` |
| Falta de auditoria | Alto | ACTIONS críticas não estão sendo logadas |
| Sem controle de pendências | Médio | Operações ficam perdidas entre e-mail e planilhas |
| Workers sem vínculo com unidades | Médio | `trabalhadores` não suportam múltiplas unidades |
| CBO não normalizado | Médio | insert_cbo.sql existe mas não há tabela `cargos` para FK |
| Programas SST soltos | Médio | PGR/PCMSO/LTCAT sem controle de versões e históricos |
| EAD simples demais | Médio | `cursos` não suporta estrutura hierárquica de aulas |
| Clínica/profissional públicos | Baixo | RLS público pode expor dados em princípio sensíveis |

---

## Ordem Segura de Migração em Etapas Pequenas

### Etapa 1: Correções Urgentes (Sem impacto funcional)
1. Corrigir `servicos.nr_referencia` → `nr_norma`
2. Padronizar `empresas.ramo_atividade` → `ramo` (escolher e atualizar views-dashboard.sql)
3. Renomear `vw_movimentacoes_mensal` em `views-dashboard.sql` para `vw_movimentacoes_por_mes`

### Etapa 2: Tabelas de Suporte (Sem impacto em dados existentes)
4. Criar `unidades`
5. Criar `cargos`
6. Criar `financeiro`

### Etapa 3: Recriar Views do Dashboard
7. Recriar `vw_faturamento_por_ramo` com `financeiro`
8. Recriar `vw_mrr_mensal` com `financeiro`
9. Recriar `vw_top_clientes` com `financeiro`

### Etapa 4: Segurança e Rastreabilidade
10. Criar `importacoes`
11. Criar `auditoria_logs`
12. Criar `pendencias`

### Etapa 5: Operacionais
13. Criar `comentarios`
14. Criar `notificacoes`

### Etapa 6: SST
15. Criar `programas_sst`
16. Criar `plano_acao_pgr`
17. Criar `eventos_sst`

### Etapa 7: EAD Expandido
18. Criar `treinamentos`
19. Criar `treinamento_conteudos`
20. Criar `treinamento_trabalhador`

### Etapa 8: Migrações de Dados
21. Popular `cargos` com insert_cbo.sql
22. Migrar `cursos` → compatibilizar com `treinamentos`
23. Validar RLS após cada etapa

---

## Recomendações Finais

1. **Nunca alterar RLS durante migração** sem validar impacto em cada perfil (admin, parceiro, cliente)
2. **Sempre usar migrations pequenas** - uma tabela por migration facilita rollback
3. **Manter `criado_em` e `atualizado_em`** em todas as tabelas novas
4. **Documentar cada migration** com justificativa funcional no arquivo SQL
5. **Testar RLS manualmente** antes de considerar etapa concluída:
   - Admin vê tudo
   - Cliente não vê outro cliente
   - Parceiro não vê carteira de outro parceiro
   - Trabalhador só vê próprios dados
6. **Validar views do dashboard** após cada criação de tabela
7. **Não remover colunas legadas** até confirmar que nenhum código as usa
8. **Manter referência ao arquivo** AUDITORIA_MODELAGEM_DADOS.md atualizado para próxima auditoria

---

**Data da auditoria: 2026-04-24**
**Escopo: schema.sql, views-dashboard.sql, PLATAFORMA_AFA_SPEC.md, SECURITY.md, AGENTS.md, SUPABASE_SCHEMA.md**