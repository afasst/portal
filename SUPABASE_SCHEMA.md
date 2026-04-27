# SUPABASE_SCHEMA.md

## 1. Finalidade deste arquivo

Este arquivo documenta a estrutura de dados esperada para a Plataforma AFA SST Portal no Supabase.

Ele deve orientar desenvolvedores e agentes de IA na criação, revisão e manutenção de tabelas, relacionamentos, views, storage, políticas RLS, funções e fluxos de importação.

A plataforma lida com dados empresariais, documentos de SST, informações de trabalhadores, treinamentos, vencimentos, programas técnicos e comunicação com clientes e parceiros. Por isso, o banco de dados deve ser tratado como parte crítica do sistema.

---

## 2. Princípios de modelagem

A modelagem deve seguir estes princípios:

1. Segurança por padrão.
2. Separação clara entre admin, cliente, parceiro e trabalhador.
3. Rastreabilidade de importações e alterações.
4. Vínculo explícito entre dados e empresa cliente.
5. Vínculo explícito entre cliente e parceiro, quando houver.
6. Controle de status em entidades operacionais.
7. Controle de vencimentos quando aplicável.
8. Uso de RLS em tabelas sensíveis.
9. Evitar regras críticas apenas no frontend.
10. Preferir dados normalizados, mas sem exagerar a ponto de travar o desenvolvimento.

---

## 3. Arquivos Supabase existentes no projeto

A estrutura observada possui:

```txt
supabase/
├── .temp/
├── functions/
├── config.toml
├── insert_cbo.sql
├── insert_servicos...
├── schema.sql
└── views-dashboard...
```

Esses arquivos devem ser preservados e evoluídos com cuidado.

### 3.1 `schema.sql`

Deve conter ou refletir a estrutura principal do banco.

Antes de alterar:

1. Verificar se a alteração é destrutiva.
2. Verificar se afeta RLS.
3. Verificar se afeta views.
4. Verificar se afeta frontend.
5. Verificar se exige migração de dados.

### 3.2 `insert_cbo.sql`

Indica existência ou planejamento de carga de CBO.

Uso esperado:

1. Apoiar cadastro de cargos/funções.
2. Relacionar trabalhadores a ocupações.
3. Apoiar treinamentos, riscos e documentos relacionados a função.

### 3.3 `insert_servicos...`

Indica existência ou planejamento de carga de serviços SST.

Uso esperado:

1. PGR.
2. PCMSO.
3. LTCAT.
4. Eventos SST.
5. Treinamentos.
6. ASO.
7. Plano de ação.
8. Serviços complementares.

### 3.4 `views-dashboard...`

Indica existência ou planejamento de views para indicadores.

Views devem evitar consultas pesadas e duplicadas no frontend.

---

## 4. Perfis principais de acesso

A plataforma deve considerar quatro tipos principais de usuário.

### 4.1 Admin AFA

Usuário interno da AFA. Deve poder visualizar e operar todos os dados da plataforma.

Permissões esperadas:

1. Ver todos os clientes.
2. Ver todos os parceiros.
3. Ver todos os trabalhadores.
4. Ver todos os serviços.
5. Ver todos os documentos.
6. Validar importações.
7. Elaborar e liberar documentos SST.
8. Criar pendências.
9. Acessar dashboards globais.
10. Consultar logs.

### 4.2 Cliente

Usuário vinculado a uma empresa cliente.

Permissões esperadas:

1. Ver apenas sua empresa ou grupo autorizado.
2. Ver trabalhadores da sua empresa.
3. Enviar arquivos próprios.
4. Ver pendências próprias.
5. Ver documentos liberados pela AFA.
6. Acompanhar serviços contratados.
7. Acompanhar treinamentos dos seus trabalhadores, quando permitido.

### 4.3 Parceiro

Usuário vinculado a um parceiro da AFA, como contador, escritório contábil, administradora de condomínios ou parceiro comercial.

Permissões esperadas:

1. Ver apenas clientes vinculados ao parceiro.
2. Importar dados de clientes vinculados.
3. Enviar documentos de clientes vinculados.
4. Acompanhar pendências da carteira.
5. Acompanhar status de serviços da carteira.
6. Não acessar clientes de outro parceiro.

### 4.4 Trabalhador

Usuário vinculado a uma empresa cliente e aos treinamentos liberados.

Permissões esperadas:

1. Ver apenas seus próprios treinamentos.
2. Acessar player/conteúdo liberado.
3. Ver certificados próprios.
4. Não acessar dados administrativos da empresa.

---

## 5. Entidades centrais recomendadas

Abaixo está a modelagem conceitual recomendada. Os nomes exatos devem ser conferidos com o `schema.sql` real antes de implementar.

### 5.1 `profiles`

Tabela complementar ao `auth.users` do Supabase.

Finalidade:

Guardar informações operacionais do usuário autenticado.

Campos recomendados:

```txt
id uuid primary key references auth.users(id)
nome text
email text
role text
status text
cliente_id uuid nullable
parceiro_id uuid nullable
trabalhador_id uuid nullable
created_at timestamptz
updated_at timestamptz
```

Roles recomendados:

```txt
admin
cliente
parceiro
trabalhador
```

Observações:

1. Um usuário admin não precisa de `cliente_id` ou `parceiro_id`.
2. Um usuário cliente deve estar vinculado a um cliente.
3. Um usuário parceiro deve estar vinculado a um parceiro.
4. Um trabalhador pode estar vinculado a um registro em `trabalhadores`.

---

### 5.2 `clientes`

Representa empresas atendidas pela AFA.

Campos recomendados:

```txt
id uuid primary key
cnpj text
razao_social text
nome_fantasia text
email_principal text
telefone_principal text
responsavel_nome text
responsavel_email text
responsavel_telefone text
status text
parceiro_id uuid nullable
created_at timestamptz
updated_at timestamptz
created_by uuid
updated_by uuid
```

Status recomendados:

```txt
lead
em_cadastro
ativo
pendente_documentos
em_execucao
suspenso
inativo
cancelado
```

Regras:

1. Admin vê todos.
2. Cliente vê apenas o próprio cliente vinculado.
3. Parceiro vê apenas clientes vinculados ao seu `parceiro_id`.
4. Trabalhador não deve acessar diretamente a tabela inteira.

---

### 5.3 `parceiros`

Representa parceiros comerciais ou operacionais da AFA.

Campos recomendados:

```txt
id uuid primary key
tipo text
nome text
razao_social text nullable
cnpj_cpf text nullable
email text
telefone text
responsavel_nome text
status text
created_at timestamptz
updated_at timestamptz
created_by uuid
updated_by uuid
```

Tipos recomendados:

```txt
contador
escritorio_contabil
administradora_condominios
administrador
consultor
representante
outro
```

Status recomendados:

```txt
ativo
inativo
suspenso
em_cadastro
cancelado
```

Regras:

1. Admin vê todos.
2. Parceiro vê apenas o próprio registro.
3. Cliente pode ver o parceiro vinculado somente se a AFA permitir.

---

### 5.4 `cliente_parceiro`

Tabela de vínculo entre clientes e parceiros.

Mesmo que `clientes.parceiro_id` exista inicialmente, uma tabela de vínculo pode ser necessária caso um cliente tenha mais de um parceiro ou histórico de vinculação.

Campos recomendados:

```txt
id uuid primary key
cliente_id uuid references clientes(id)
parceiro_id uuid references parceiros(id)
tipo_vinculo text
status text
inicio_em date
fim_em date nullable
created_at timestamptz
created_by uuid
```

Regras:

1. Admin gerencia vínculos.
2. Parceiro visualiza vínculos próprios.
3. Cliente visualiza vínculo próprio se permitido.

---

### 5.5 `unidades`

Representa unidades, estabelecimentos, obras, condomínios ou locais vinculados ao cliente.

Campos recomendados:

```txt
id uuid primary key
cliente_id uuid references clientes(id)
nome text
cnpj text nullable
cep text
endereco text
numero text
complemento text
bairro text
cidade text
uf text
status text
created_at timestamptz
updated_at timestamptz
```

Regras:

1. Unidade sempre pertence a um cliente.
2. Parceiro só acessa unidades dos clientes vinculados.
3. Cliente só acessa unidades próprias.

---

### 5.6 `cargos`

Representa cargos/funções existentes na empresa cliente.

Campos recomendados:

```txt
id uuid primary key
cliente_id uuid references clientes(id)
nome text
descricao text nullable
cbo_id uuid nullable
status text
created_at timestamptz
updated_at timestamptz
```

Regras:

1. Cargo pertence a um cliente.
2. Pode ser vinculado a CBO.
3. Pode se relacionar com riscos, treinamentos e trabalhadores.

---

### 5.7 `cbo`

Tabela de Classificação Brasileira de Ocupações.

Campos recomendados:

```txt
id uuid primary key
codigo text
nome text
descricao text nullable
created_at timestamptz
```

Regras:

1. Tabela de referência.
2. Geralmente leitura ampla para usuários autenticados autorizados.
3. Alteração restrita ao admin ou carga técnica.

---

### 5.8 `trabalhadores`

Representa trabalhadores vinculados a empresas clientes.

Campos recomendados:

```txt
id uuid primary key
cliente_id uuid references clientes(id)
unidade_id uuid nullable references unidades(id)
cargo_id uuid nullable references cargos(id)
nome text
cpf text nullable
email text nullable
telefone text nullable
data_nascimento date nullable
status text
created_at timestamptz
updated_at timestamptz
created_by uuid
updated_by uuid
```

Status recomendados:

```txt
ativo
inativo
afastado
desligado
pendente_cadastro
```

Regras:

1. Admin vê todos.
2. Cliente vê trabalhadores da própria empresa.
3. Parceiro vê trabalhadores de clientes vinculados, se permitido.
4. Trabalhador vê apenas seu próprio registro ou dados mínimos necessários.

Atenção:

Dados de trabalhadores são sensíveis e devem ter RLS rigorosa.

---

## 6. Entidades operacionais SST

### 6.1 `servicos_sst`

Representa serviços de SST contratados, solicitados ou executados pela AFA.

Campos recomendados:

```txt
id uuid primary key
cliente_id uuid references clientes(id)
parceiro_id uuid nullable references parceiros(id)
tipo_servico_id uuid nullable
nome text
status text
responsavel_admin_id uuid nullable
solicitado_em date
previsto_para date nullable
concluido_em date nullable
observacoes_internas text nullable
observacoes_externas text nullable
created_at timestamptz
updated_at timestamptz
created_by uuid
updated_by uuid
```

Tipos centrais:

```txt
PGR
PCMSO
LTCAT
EVENTOS_SST
TREINAMENTO_SST
PLANO_ACAO_PGR
ASO
OUTRO
```

Status recomendados:

```txt
solicitado
aguardando_documentos
em_analise
em_elaboracao
aguardando_cliente
aguardando_parceiro
aguardando_terceiro
concluido
cancelado
suspenso
```

---

### 6.2 `tipos_servicos`

Tabela de referência para tipos de serviço.

Campos recomendados:

```txt
id uuid primary key
codigo text
nome text
descricao text
ativo boolean
created_at timestamptz
```

Exemplos:

```txt
pgr
pcmso
ltcat
eventos_sst
treinamento_sst
plano_acao_pgr
controle_aso
```

---

### 6.3 `programas_sst`

Representa programas e documentos técnicos como PGR, PCMSO e LTCAT.

Campos recomendados:

```txt
id uuid primary key
cliente_id uuid references clientes(id)
servico_id uuid nullable references servicos_sst(id)
tipo text
status text
versao text nullable
data_inicio date nullable
data_vencimento date nullable
arquivo_final_id uuid nullable
liberado_cliente boolean default false
liberado_parceiro boolean default false
observacoes_internas text nullable
observacoes_externas text nullable
created_at timestamptz
updated_at timestamptz
created_by uuid
updated_by uuid
```

Tipos recomendados:

```txt
pgr
pcmso
ltcat
inventario_riscos
plano_acao_pgr
relatorio_tecnico
outro
```

Status recomendados:

```txt
pendente_dados
em_elaboracao
em_revisao
aguardando_aprovacao
liberado
vigente
vencido
substituido
cancelado
```

---

### 6.4 `documentos`

Representa documentos enviados, recebidos, gerados ou liberados.

Campos recomendados:

```txt
id uuid primary key
cliente_id uuid references clientes(id)
parceiro_id uuid nullable references parceiros(id)
trabalhador_id uuid nullable references trabalhadores(id)
servico_id uuid nullable references servicos_sst(id)
programa_id uuid nullable references programas_sst(id)
tipo text
nome text
status text
origem text
storage_path text nullable
mime_type text nullable
tamanho_bytes bigint nullable
data_emissao date nullable
data_vencimento date nullable
liberado_cliente boolean default false
liberado_parceiro boolean default false
observacoes text nullable
created_at timestamptz
updated_at timestamptz
created_by uuid
updated_by uuid
```

Tipos exemplos:

```txt
contrato
cartao_cnpj
pgr
pcmso
ltcat
aso
certificado_treinamento
recibo_esocial
planilha_trabalhadores
documento_complementar
outro
```

Status recomendados:

```txt
recebido
aguardando_validacao
validado
rejeitado
em_analise
liberado
vigente
vencido
substituido
cancelado
```

Origem recomendada:

```txt
admin
cliente
parceiro
trabalhador
sistema
```

---

### 6.5 `arquivos_importados`

Representa arquivos enviados para processamento, validação ou histórico.

Campos recomendados:

```txt
id uuid primary key
cliente_id uuid references clientes(id)
parceiro_id uuid nullable references parceiros(id)
usuario_id uuid references auth.users(id)
tipo_importacao text
nome_arquivo text
storage_path text
status text
total_linhas integer nullable
linhas_processadas integer nullable
linhas_com_erro integer nullable
mensagem_erro text nullable
created_at timestamptz
processed_at timestamptz nullable
```

Tipos de importação:

```txt
clientes
trabalhadores
cargos
aso
documentos
treinamentos
servicos
outro
```

Status:

```txt
recebido
aguardando_validacao
validado
rejeitado
processando
processado
processado_com_erros
cancelado
```

---

## 7. Entidades de treinamento/EAD

### 7.1 `treinamentos`

Representa treinamentos disponíveis.

Campos recomendados:

```txt
id uuid primary key
codigo text
nome text
descricao text nullable
carga_horaria numeric nullable
validade_meses integer nullable
ativo boolean
created_at timestamptz
updated_at timestamptz
```

---

### 7.2 `treinamento_conteudos`

Representa aulas, módulos ou conteúdos do treinamento.

Campos recomendados:

```txt
id uuid primary key
treinamento_id uuid references treinamentos(id)
titulo text
tipo text
ordem integer
url_conteudo text nullable
storage_path text nullable
duracao_minutos integer nullable
ativo boolean
created_at timestamptz
updated_at timestamptz
```

Tipos:

```txt
video
pdf
aula_texto
quiz
avaliacao
outro
```

---

### 7.3 `matriculas_treinamento`

Vincula trabalhadores a treinamentos.

Campos recomendados:

```txt
id uuid primary key
cliente_id uuid references clientes(id)
trabalhador_id uuid references trabalhadores(id)
treinamento_id uuid references treinamentos(id)
status text
iniciado_em timestamptz nullable
concluido_em timestamptz nullable
validade_ate date nullable
certificado_documento_id uuid nullable references documentos(id)
created_at timestamptz
updated_at timestamptz
```

Status:

```txt
nao_iniciado
em_andamento
concluido
vencido
cancelado
```

---

### 7.4 `progresso_treinamento`

Registra progresso por conteúdo/aula.

Campos recomendados:

```txt
id uuid primary key
matricula_id uuid references matriculas_treinamento(id)
conteudo_id uuid references treinamento_conteudos(id)
status text
percentual numeric
tempo_assistido_segundos integer nullable
concluido_em timestamptz nullable
updated_at timestamptz
```

---

## 8. Entidades de ASO, eventos e plano de ação

### 8.1 `asos`

Controle de Atestados de Saúde Ocupacional.

Campos recomendados:

```txt
id uuid primary key
cliente_id uuid references clientes(id)
trabalhador_id uuid references trabalhadores(id)
tipo text
status text
data_emissao date
data_vencimento date nullable
medico_nome text nullable
arquivo_documento_id uuid nullable references documentos(id)
created_at timestamptz
updated_at timestamptz
created_by uuid
updated_by uuid
```

Tipos:

```txt
admissional
periodico
mudanca_risco
retorno_trabalho
demissional
outro
```

Status:

```txt
regular
proximo_vencimento
vencido
pendente
cancelado
```

---

### 8.2 `eventos_sst`

Controle operacional de eventos de SST/eSocial.

Campos recomendados:

```txt
id uuid primary key
cliente_id uuid references clientes(id)
trabalhador_id uuid nullable references trabalhadores(id)
servico_id uuid nullable references servicos_sst(id)
tipo_evento text
status text
data_referencia date nullable
data_envio date nullable
protocolo text nullable
recibo_documento_id uuid nullable references documentos(id)
mensagem_retorno text nullable
created_at timestamptz
updated_at timestamptz
created_by uuid
updated_by uuid
```

Tipos:

```txt
S-2210
S-2220
S-2240
```

Status:

```txt
nao_iniciado
pendente_dados
pronto_para_envio
enviado
retornado_com_erro
aceito
cancelado
```

---

### 8.3 `plano_acao_pgr`

Controle do plano de ação do PGR.

Campos recomendados:

```txt
id uuid primary key
cliente_id uuid references clientes(id)
programa_id uuid nullable references programas_sst(id)
titulo text
descricao text
responsavel text nullable
prioridade text
status text
prazo date nullable
concluido_em date nullable
evidencia_documento_id uuid nullable references documentos(id)
created_at timestamptz
updated_at timestamptz
created_by uuid
updated_by uuid
```

Prioridade:

```txt
baixa
media
alta
critica
```

Status:

```txt
aberta
em_andamento
aguardando_cliente
aguardando_evidencia
concluida
vencida
cancelada
```

---

## 9. Comunicação, pendências e auditoria

### 9.1 `pendencias`

Representa tarefas, solicitações ou pendências operacionais.

Campos recomendados:

```txt
id uuid primary key
cliente_id uuid references clientes(id)
parceiro_id uuid nullable references parceiros(id)
servico_id uuid nullable references servicos_sst(id)
documento_id uuid nullable references documentos(id)
titulo text
descricao text
status text
prioridade text
responsavel_tipo text
responsavel_id uuid nullable
visivel_cliente boolean default false
visivel_parceiro boolean default false
prazo date nullable
concluida_em timestamptz nullable
created_at timestamptz
updated_at timestamptz
created_by uuid
updated_by uuid
```

Status:

```txt
aberta
em_andamento
aguardando_cliente
aguardando_parceiro
aguardando_admin
concluida
cancelada
vencida
```

---

### 9.2 `comentarios`

Comentários em pendências, documentos ou serviços.

Campos recomendados:

```txt
id uuid primary key
cliente_id uuid references clientes(id)
entidade_tipo text
entidade_id uuid
mensagem text
visibilidade text
created_at timestamptz
created_by uuid
```

Visibilidade:

```txt
interno_admin
cliente
parceiro
todos_autorizados
```

---

### 9.3 `audit_logs`

Logs de auditoria para ações críticas.

Campos recomendados:

```txt
id uuid primary key
usuario_id uuid nullable references auth.users(id)
acao text
entidade_tipo text
entidade_id uuid nullable
cliente_id uuid nullable
metadata jsonb nullable
ip text nullable
user_agent text nullable
created_at timestamptz
```

Ações recomendadas:

```txt
login
logout
upload_arquivo
validar_documento
rejeitar_documento
criar_cliente
editar_cliente
criar_parceiro
editar_parceiro
criar_servico
alterar_status_servico
liberar_documento
criar_pendencia
concluir_pendencia
importar_planilha
alterar_permissao
```

---

## 10. Storage Supabase

A plataforma precisará armazenar documentos enviados por clientes, parceiros, admin e trabalhadores.

Buckets recomendados:

```txt
documentos-clientes
programas-sst
treinamentos
certificados
importacoes
evidencias
```

### 10.1 Regras gerais de storage

1. Não tornar buckets sensíveis públicos sem necessidade.
2. Usar URLs assinadas quando apropriado.
3. Vincular cada arquivo a um registro em tabela.
4. Registrar `storage_path` no banco.
5. Registrar origem do upload.
6. Registrar usuário que enviou.
7. Controlar liberação para cliente/parceiro no banco.
8. Usar RLS/policies de storage compatíveis com os perfis.

### 10.2 Padrão de path recomendado

```txt
clientes/{cliente_id}/documentos/{documento_id}/{nome_arquivo}
clientes/{cliente_id}/programas/{programa_id}/{nome_arquivo}
clientes/{cliente_id}/importacoes/{importacao_id}/{nome_arquivo}
clientes/{cliente_id}/trabalhadores/{trabalhador_id}/{nome_arquivo}
treinamentos/{treinamento_id}/conteudos/{conteudo_id}/{nome_arquivo}
```

Não usar CPF, CNPJ ou dados sensíveis diretamente no path quando puder evitar.

---

## 11. Views e dashboards

Views devem ser usadas para simplificar dashboards e evitar múltiplas consultas no frontend.

Views recomendadas:

```txt
vw_dashboard_admin
vw_dashboard_cliente
vw_dashboard_parceiro
vw_clientes_por_parceiro
vw_documentos_vencidos
vw_documentos_a_vencer
vw_servicos_em_andamento
vw_treinamentos_pendentes
vw_asos_vencidos
vw_pendencias_abertas
vw_eventos_sst_pendentes
```

### 11.1 Regras para views

1. Views não devem expor dados além do permitido.
2. Se a view for usada por cliente/parceiro, confirmar RLS nas tabelas base ou usar estratégia segura.
3. Não usar view para contornar permissão.
4. Views de admin podem ser separadas das views de cliente/parceiro.

---

## 12. RLS — Row Level Security

RLS deve ser habilitado em tabelas sensíveis.

Tabelas que devem ter RLS:

```txt
profiles
clientes
parceiros
cliente_parceiro
unidades
cargos
trabalhadores
servicos_sst
programas_sst
documentos
arquivos_importados
treinamentos
matriculas_treinamento
progresso_treinamento
asos
eventos_sst
plano_acao_pgr
pendencias
comentarios
audit_logs
```

### 12.1 Funções auxiliares recomendadas

Para simplificar policies, considerar funções SQL seguras:

```sql
is_admin()
current_profile_role()
current_cliente_id()
current_parceiro_id()
user_can_access_cliente(cliente_uuid uuid)
user_can_access_documento(documento_uuid uuid)
```

Essas funções devem ser revisadas com cuidado para não gerar brechas.

---

## 13. Exemplos conceituais de políticas RLS

Atenção: os exemplos abaixo são conceituais. Antes de aplicar, comparar com o schema real.

### 13.1 Admin vê tudo

```sql
create policy "admin_select_all_clientes"
on clientes
for select
to authenticated
using (
  exists (
    select 1
    from profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
  )
);
```

### 13.2 Cliente vê apenas seus dados

```sql
create policy "cliente_select_own_cliente"
on clientes
for select
to authenticated
using (
  id = (
    select p.cliente_id
    from profiles p
    where p.id = auth.uid()
      and p.role = 'cliente'
  )
);
```

### 13.3 Parceiro vê clientes vinculados

```sql
create policy "parceiro_select_linked_clientes"
on clientes
for select
to authenticated
using (
  parceiro_id = (
    select p.parceiro_id
    from profiles p
    where p.id = auth.uid()
      and p.role = 'parceiro'
  )
);
```

Se houver tabela `cliente_parceiro`, preferir validar pelo vínculo ativo:

```sql
create policy "parceiro_select_clientes_vinculados"
on clientes
for select
to authenticated
using (
  exists (
    select 1
    from cliente_parceiro cp
    join profiles p on p.parceiro_id = cp.parceiro_id
    where p.id = auth.uid()
      and p.role = 'parceiro'
      and cp.cliente_id = clientes.id
      and cp.status = 'ativo'
  )
);
```

---

## 14. Índices recomendados

Criar índices para colunas usadas em filtros frequentes.

Recomendados:

```sql
create index idx_clientes_parceiro_id on clientes(parceiro_id);
create index idx_unidades_cliente_id on unidades(cliente_id);
create index idx_cargos_cliente_id on cargos(cliente_id);
create index idx_trabalhadores_cliente_id on trabalhadores(cliente_id);
create index idx_servicos_cliente_id on servicos_sst(cliente_id);
create index idx_servicos_status on servicos_sst(status);
create index idx_documentos_cliente_id on documentos(cliente_id);
create index idx_documentos_status on documentos(status);
create index idx_documentos_vencimento on documentos(data_vencimento);
create index idx_pendencias_cliente_id on pendencias(cliente_id);
create index idx_pendencias_status on pendencias(status);
create index idx_asos_trabalhador_id on asos(trabalhador_id);
create index idx_asos_vencimento on asos(data_vencimento);
create index idx_eventos_cliente_id on eventos_sst(cliente_id);
create index idx_matriculas_trabalhador_id on matriculas_treinamento(trabalhador_id);
```

A criação real deve considerar o volume de dados e o schema final.

---

## 15. Campos de auditoria recomendados

Tabelas operacionais devem possuir:

```txt
created_at timestamptz default now()
updated_at timestamptz
created_by uuid nullable
updated_by uuid nullable
```

Para `updated_at`, considerar trigger:

```sql
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;
```

E aplicar nas tabelas relevantes.

---

## 16. Padrões de status

Manter status padronizados evita filtros inconsistentes no frontend.

Evitar misturar:

```txt
Ativo
ativo
ATIVO
active
```

Preferir lowercase sem acento:

```txt
ativo
inativo
pendente
concluido
cancelado
```

Se necessário, criar tabelas de domínio para status.

---

## 17. Regras para importação

Toda importação deve registrar:

1. Quem enviou.
2. Quando enviou.
3. Para qual cliente.
4. Para qual parceiro, se aplicável.
5. Tipo de importação.
6. Arquivo original.
7. Status.
8. Erros encontrados.
9. Linhas processadas.
10. Resultado final.

Nenhuma importação deve inserir dados críticos sem validação mínima.

---

## 18. Segurança de dados pessoais

A plataforma pode armazenar dados de trabalhadores, incluindo nome, CPF, cargo, empresa, treinamentos, ASO e documentos.

Cuidados obrigatórios:

1. Coletar apenas dados necessários.
2. Restringir acesso por perfil.
3. Não expor dados em logs desnecessariamente.
4. Não colocar CPF/CNPJ em paths públicos.
5. Não usar buckets públicos para documentos sensíveis.
6. Não exportar dados sem controle.
7. Não permitir acesso entre clientes.
8. Auditar ações críticas.

---

## 19. Edge Functions recomendadas

Funções podem ser úteis para processos que não devem ocorrer diretamente no frontend.

Possíveis funções:

```txt
processar-importacao-trabalhadores
validar-planilha-clientes
gerar-certificado-treinamento
notificar-pendencias
classificar-documento-recebido
registrar-auditoria
```

Cada função deve documentar:

1. Entrada esperada.
2. Saída esperada.
3. Variáveis de ambiente.
4. Permissões.
5. Erros possíveis.
6. Tabelas afetadas.

---

## 20. O que não fazer no banco

Não fazer sem autorização explícita:

1. Apagar tabelas.
2. Apagar colunas com dados.
3. Desabilitar RLS.
4. Criar policy ampla usando `true` em tabela sensível.
5. Usar service role para mascarar problema de permissão.
6. Dar acesso público a documentos sensíveis.
7. Misturar dados de clientes diferentes.
8. Criar relacionamento ambíguo sem documentação.
9. Alterar status sem padronização.
10. Executar `supabase db reset` em ambiente com dados importantes.

---

## 21. Checklist antes de alterar schema

Antes de alterar qualquer tabela:

```txt
[ ] A alteração é necessária?
[ ] Existe tabela parecida?
[ ] O nome segue padrão?
[ ] Há impacto em RLS?
[ ] Há impacto em views?
[ ] Há impacto no frontend?
[ ] Há dados existentes?
[ ] Precisa de migração?
[ ] Precisa de índice?
[ ] Precisa atualizar documentação?
```

---

## 22. Checklist após alterar schema

Após alterar schema:

```txt
[ ] Build do frontend continua funcionando
[ ] Consultas principais continuam funcionando
[ ] Login não quebrou
[ ] Admin acessa dados esperados
[ ] Cliente não acessa dados de outro cliente
[ ] Parceiro não acessa dados de outro parceiro
[ ] Trabalhador não acessa dados indevidos
[ ] Views foram revisadas
[ ] RLS foi revisado
[ ] Documentação foi atualizada
```

---

## 23. Pendências de validação com a AFA

Antes de fechar o schema definitivo, validar:

1. Cliente pode ter mais de um parceiro?
2. Parceiro pode cadastrar cliente diretamente?
3. Cliente pode cadastrar trabalhadores diretamente?
4. Parceiro pode cadastrar trabalhadores?
5. Quem pode editar dados de trabalhador?
6. Quem pode liberar documento final?
7. Quem pode visualizar ASO?
8. O envio ao eSocial será integrado ou apenas controlado?
9. Treinamentos terão avaliação/prova?
10. Certificado será gerado pela plataforma?
11. PGR/PCMSO/LTCAT serão gerados dentro da plataforma ou apenas anexados?
12. Haverá assinatura digital?
13. Haverá versionamento formal de documentos?
14. Haverá múltiplas unidades por cliente?
15. Haverá grupos empresariais?

---

## 24. Diretriz final

O Supabase é o núcleo operacional da Plataforma AFA.

A modelagem deve garantir que admin, cliente, parceiro e trabalhador acessem somente o que devem acessar, com rastreabilidade suficiente para operação real de SST.

Qualquer mudança no banco deve ser feita com cautela, documentação e validação de permissões.

