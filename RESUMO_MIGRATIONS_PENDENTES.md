# RESUMO_MIGRATIONS_PENDENTES.md

## Visão Geral

Este documento lista as migrations Pendentes para a Plataforma AFA SST Portal.

**Decisão de produto:** O módulo financeiro não será desenvolvido nesta fase. Views dependentes de `financeiro` foram removidas.

---

## Migrations Criadas (006-011)

| # | Arquivo | Tabela(s)/View(s) | Objetivo |
|---|--------|-------------------|--------|
| 006 | 006_criar_programas_sst.sql | programas_sst | PGR, PCMSO, LTCAT com controle de versão |
| 007 | 007_criar_plano_acao_pgr.sql | plano_acao_pgr | Plano de ação do PGR |
| 008 | 008_estruturar_treinamentos.sql | treinamentos, treinamento_conteudos, treinamento_trabalhador | Catálogo EAD e progresso |
| 009 | 009_criar_views_operacionais.sql | vw_indicadores_operacionais, vw_asos_pendentes, vw_documentos_vencidos, vw_pendencias_abertas, vw_treinamentos_pendentes | Indicadores operacionais SST |
| 010 | 010_remover_views_financeiras.sql | Remove: vw_faturamento_por_ramo, vw_mrr_mensal, vw_top_clientes | Desativar views financeiras |
| 011 | 011_expandir_trabalhadores.sql | trabalhadores (ADD columns) | Expansão opcional de campos |

---

## Migrations Já Existentes (001-005)

| # | Arquivo | Tabela | Status |
|---|--------|--------|--------|
| 001 | 001_criar_unidades.sql | unidades | ✓ |
| 002 | 002_criar_cargos.sql | cargos | ✓ |
| 003 | 003_criar_importacoes.sql | importacoes | ✓ |
| 004 | 004_criar_auditoria_logs.sql | auditoria_logs | ✓ |
| 005 | 005_criar_pendencias.sql | pendencias | ✓ |

---

## Detalhamento por Migration

### 006 - programas_sst

| Campo | Tipo | Obrigatório | Descrição |
|-------|------|------------|-----------|
| id | UUID | PK | gen_random_uuid() |
| empresa_id | UUID | SIM | FK para empresas |
| unidade_id | UUID | NÃO | FK para unidades |
| tipo | TEXT | SIM | PGR, PCMSO, LTCAT, PPRA, PCA, PRA |
| status | TEXT | SIM | elaboracao, revisao, aprovado, vigente, vencido, cancelado |
| versao | INTEGER | SIM | default 1 |
| valido_de | DATE | NÃO | Início validade |
| valido_ate | DATE | NÃO | Fim validade |
| arquivo_url | TEXT | NÃO | Link para arquivo |
| responsavel_afa_id | UUID | NÃO | FK para responsável |
| observacoes | TEXT | NÃO | Observações |

**Riscos:**
- Versões paralelas podem gerar conflitos
- Sem controle de versão automático

---

### 007 - plano_acao_pgr

| Campo | Tipo | Obrigatório | Descrição |
|-------|------|------------|-----------|
| id | UUID | PK | gen_random_uuid() |
| programa_sst_id | UUID | SIM | FK para programas_sst |
| risco | TEXT | SIM | Descrição do risco |
| medida_controle | TEXT | SIM | Medida de controle |
| prioridade | TEXT | NÃO | baixa, media, alta, critica |
| responsavel_id | UUID | NÃO | FK para responsável |
| prazo | DATE | NÃO | Data limite |
| status | TEXT | SIM | pendente, em_andamento, concluida, nao_aplicavel |
| evidencia_documento_id | UUID | NÃO | FK para documento |
| concluido_em | DATE | NÃO | Data conclusão |

**Riscos:**
- Dependency on programas_sst must exist
- Evidências podem não estar vinculadas

---

### 008 - treinamentos (3 tabelas)

**treinamentos:**
| Campo | Tipo | Obrigatório | Descrição |
|-------|------|------------|-----------|
| id | UUID | PK | gen_random_uuid() |
| titulo | TEXT | SIM | Título |
| descricao | TEXT | NÃO | Descrição |
| tipo | TEXT | NÃO | obrigatorio, capacitacao, atualizacao |
| duracao_minutos | INTEGER | NÃO | Duração |
| validade_meses | INTEGER | NÃO | Validade em meses |
| ativo | BOOLEAN | NÃO | default true |

**treinamento_conteudos:**
| Campo | Tipo | Obrigatório | Descrição |
|-------|------|------------|-----------|
| id | UUID | PK | gen_random_uuid() |
| treinamento_id | UUID | SIM | FK para treinamentos |
| titulo | TEXT | SIM | Título |
| tipo | TEXT | NÃO | video, aula, arquivo, avaliacao |
| url | TEXT | NÃO | URL do conteúdo |
| ordem | INTEGER | NÃO | Ordem de exibição |
| duracao_minutos | INTEGER | NÃO | Duração |

**treinamento_trabalhador:**
| Campo | Tipo | Obrigatório | Descrição |
|-------|------|------------|-----------|
| id | UUID | PK | gen_random_uuid() |
| treinamento_id | UUID | SIM | FK para treinamentos |
| trabalhador_id | UUID | SIM | FK para trabalhadores |
| status | TEXT | NÃO | nao_iniciado, em_andamento, concluido, expirado |
| data_inicio | TIMESTAMPTZ | NÃO | Início |
| data_conclusao | TIMESTAMPTZ | NÃO | Conclusão |
| progresso | INTEGER | NÃO | 0-100% |
| certificado_url | TEXT | NÃO | URL certificado |

**Riscos:**
- Muitos conteúdos podem impactar performance
- Progresso deve ser validado frontend

---

### 009 - views_operacionais

| View | Descrição |
|------|----------|
| vw_indicadores_operacionais | Dashboard geral admin |
| vw_asos_pendentes | ASOs pendentes por empresa |
| vw_documentos_vencidos | Documentos vencidos |
| vw_pendencias_abertas | Pendências abertas |
| vw_treinamentos_pendentes | Treinamentos não iniziados |

**Riscos:**
- Views podem ser lentas com muitos dados
- Dependem de tabelas existentes

---

### 010 - remover_views_financeiras

| View Removida | Motivo |
|--------------|-------|
| vw_faturamento_por_ramo | Depende de financeiro |
| vw_mrr_mensal | Depende de financeiro |
| vw_top_clientes | Depende de financeiro |

**Riscos:**
- Views removidas não podem ser recovereas easily
- Frontend pode ter dependências

---

### 011 - expansao_trabalhadores (OPCIONAL)

| Coluna Adicionada | Tipo | Descrição |
|-----------------|------|-----------|
| data_nascimento | DATE | Data nascimento |
| email | TEXT | E-mail |
| telefone | TEXT | Telefone |
| cbo | TEXT | CBO |
| funcao | TEXT | Função |
| unidade_id | UUID | FK para unidades |

**Riscos:**
- Adicionar colunas é seguro
- RLS deve estar ativa

---

## Ordem Recomendada para Aplicação

```
1. 006 programas_sst         (independente)
2. 007 plano_acao_pgr       (depende: 006)
3. 008 treinamentos         (independente)
4. 009 views_operacionais   (depende: 005, 008)
5. 010 remover_views...     (independente)
6. 011 expansao_trabalhadores (OPCIONAL)
```

---

## Testes Manuais Após Aplicar

### Após 006 - programas_sst
- [ ] Admin pode criar programa
- [ ] Admin pode editar programa
- [ ] Admin pode vincular arquivo
- [ ] Versão é incrementada
- [ ] Cliente vê seus programas
- [ ] Parceiro vê programas da carteira

### Após 007 - plano_acao_pgr
- [ ] Admin cria ação vinculada ao programa
- [ ] Responsável recebe notificação
- [ ] Prazo é rastreável
- [ ] Evidência é vinculada
- [ ] Status é atualizado

### Após 008 - treinamentos
- [ ] Admin cria treinamento
- [ ] Admin adiciona conteúdos
- [ ] Admin matricula trabalhadores
- [ ] Trabalhador acessa conteúdo
- [ ] Progresso é salvo
- [ ] Certificado é gerado

### Após 009 - views_operacionais
- [ ] vw_indicadores_operacionais retorna dados
- [ ] vw_asos_pendentes retorna dados
- [ ] vw_documentos_vencidos retorna dados
- [ ] vw_pendencias_abertas retorna dados
- [ ] vw_treinamentos_pendentes retorna dados

### Após 010 - remover_views_financeiras
- [ ] Views antigas não existem mais
- [ ] Dashboard admin não quebra
- [ ] Outras views funcionam

### Após 011 - expansao_trabalhadores (OPCIONAL)
- [ ] Colunas são adicionadas
- [ ] Dados existentes permanecem
- [ ] FK para unidades funciona

---

## Pendências que Devem Ficar para Depois

1. **Módulo financeiro:** Fora do escopo atual
2. **Integrações eSocial:** S-2210, S-2220, S-2240
3. **Certificados automáticos:** Edge function necessária
4. **Notificações	push:** Future feature
5. **Relatórios PDF:**需要 biblioteca adicional
6. **Assinatura digital:** Não escopo atual
7. **Multi-tenancy:** Para futuras expansões
8. **Webhooks:** Para integrações externas

---

## Validações Pré-Deploy

```txt
[ ] Backup do banco realizado
[ ] RLS está ativo nas novas tabelas
[ ] Policies revisadas por perfil
[ ] Login testado por perfil
[ ] Admin acessa dados esperados
[ ] Cliente não acessa outro cliente
[ ] Parceiro não acessa outro parceiro
[ ] Views retornam dados corretos
[ ] Build do frontend continua funcionando
[ ] Rollback definido
```

---

**Data: 2026-04-24**
**Decisão: Módulo financeiro fora do escopo**