# AGENTS.md

## 1. Finalidade deste arquivo

Este arquivo orienta qualquer agente de IA, desenvolvedor ou assistente de programação que trabalhe no projeto `afa_sst_portal`.

A Plataforma AFA é uma plataforma web para gestão de Segurança e Saúde no Trabalho (SST), com foco em operação administrativa, parceiros, empresas clientes, documentos, serviços, indicadores e automações futuras.

Antes de alterar qualquer código, o agente deve ler este arquivo e respeitar suas regras. O objetivo é evitar retrabalho, duplicação de lógica, quebra de autenticação, exposição de dados sensíveis e decisões técnicas inconsistentes.

---

## 2. Contexto atual do projeto

O projeto atual possui estrutura baseada em frontend web com Vite, Tailwind CSS, Supabase e páginas HTML/JS. A estrutura observada inclui:

```txt
afa_sst_portal/
├── .agents/
├── .vscode/
├── dist/
├── node_modules/
├── public/
├── skills/
├── src/
│   ├── admin/
│   ├── assets/
│   ├── auth/
│   ├── client/
│   ├── parceiro/
│   ├── shared/
│   └── style.css
├── supabase/
│   ├── .temp/
│   ├── functions/
│   ├── config.toml
│   ├── insert_cbo.sql
│   ├── insert_servicos...
│   ├── schema.sql
│   └── views-dashboard...
├── .cursorignore
├── .env
├── .gitignore
├── admin.html
├── BUILD.md
├── cliente.html
├── deploy_github...
├── ead.html
├── fetch-data.js
├── index.html
├── login.html
├── package-lock.json
├── package.json
├── parceiro.html
├── player.html
├── postcss.config.js
├── README.md
├── tailwind.config.js
├── template.html
└── vite.config.js
```

O projeto já parece estar em processo de migração de páginas HTML soltas para uma estrutura mais organizada dentro de `src/`, com separação por áreas: `admin`, `auth`, `client`, `parceiro` e `shared`.

Essa separação deve ser preservada e evoluída. O agente não deve voltar a concentrar lógica complexa diretamente em arquivos HTML.

---

## 3. Objetivo funcional da Plataforma AFA

A Plataforma AFA deve permitir a gestão digital de processos ligados à SST, incluindo:

1. Administração geral da operação.
2. Gestão de empresas clientes.
3. Gestão de parceiros.
4. Gestão de documentos SST.
5. Gestão de serviços SST.
6. Controle de status, vencimentos e pendências.
7. Painel administrativo com indicadores.
8. Área restrita para parceiros.
9. Área futura para clientes.
10. Área futura para EAD, treinamentos ou player de conteúdo.

O desenvolvimento deve considerar que a plataforma poderá crescer para múltiplos perfis e regras de permissão.

---

## 4. Perfis previstos

### 4.1 Admin

Perfil interno da AFA. Deve ter acesso amplo à plataforma, incluindo cadastros, empresas, parceiros, serviços, documentos, dashboards e configurações.

### 4.2 Parceiro

Perfil externo ou comercial. Deve acessar apenas dados vinculados ao próprio parceiro, conforme regras de negócio definidas no Supabase e na aplicação.

### 4.3 Cliente

Perfil de empresa contratante. Pode ser parte do MVP ou etapa futura. Deve acessar apenas seus próprios dados, documentos, serviços contratados e pendências.

### 4.4 Usuário EAD/aluno

Perfil futuro ou complementar, relacionado a treinamentos, aulas, certificados, player e progresso.

---

## 5. Princípios obrigatórios de desenvolvimento

1. Segurança vem antes de velocidade.
2. Clareza vem antes de código “esperto”.
3. Reutilização vem antes de duplicação.
4. Mudanças pequenas são preferíveis a grandes reescritas.
5. Nenhuma regra sensível deve existir apenas no frontend.
6. Nenhuma chave privada deve ser exposta no código público.
7. Toda alteração deve respeitar a estrutura modular existente.
8. O agente deve preservar o funcionamento atual antes de propor melhorias grandes.
9. O código deve ser compreensível para outro desenvolvedor ou agente continuar depois.
10. A plataforma deve ser construída como produto real, não como protótipo descartável.

---

## 6. Regras para uso do Supabase

### 6.1 Configuração

A inicialização do Supabase deve ser centralizada. Não criar múltiplos clientes Supabase espalhados por arquivos HTML ou scripts soltos.

Recomendação de localização:

```txt
src/shared/supabaseClient.js
```

ou, se já houver padrão existente:

```txt
src/shared/
src/auth/
src/admin/
src/parceiro/
```

O agente deve procurar primeiro se já existe arquivo de inicialização antes de criar outro.

### 6.2 Chaves e variáveis

Permitido no frontend:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Proibido no frontend:

- `SUPABASE_SERVICE_ROLE_KEY`
- senhas
- tokens administrativos
- segredos de API
- credenciais privadas

A chave `service_role` nunca deve ser usada em código público do navegador.

### 6.3 Banco de dados

Arquivos SQL existentes em `supabase/` devem ser tratados como parte sensível do projeto. Exemplos:

```txt
supabase/schema.sql
supabase/insert_cbo.sql
supabase/insert_servicos...
supabase/views-dashboard...
```

Antes de alterar SQL, o agente deve explicar:

1. Qual tabela/view será afetada.
2. Se a mudança é destrutiva ou não.
3. Se altera dados existentes.
4. Se depende de migração.
5. Se impacta autenticação, permissões ou dashboards.

### 6.4 RLS e permissões

Sempre que houver dados por perfil, a regra principal deve estar no Supabase, preferencialmente com Row Level Security.

Não confiar apenas em:

- esconder botão no frontend;
- filtrar dados apenas com JavaScript;
- redirecionar tela sem validação no banco;
- checar perfil apenas no localStorage.

O frontend melhora a experiência. O banco protege os dados.

---

## 7. Regras para autenticação

A autenticação deve ficar concentrada em `src/auth/` ou módulo equivalente.

Evitar:

1. Código grande de login dentro de `login.html`.
2. Repetir lógica de sessão em `admin.html`, `parceiro.html`, `cliente.html` e `ead.html`.
3. Usar localStorage como única fonte de verdade para permissões.
4. Redirecionar usuários sem validar sessão ativa.
5. Criar fluxos diferentes de autenticação para cada página sem necessidade.

Recomendação de divisão:

```txt
src/auth/login.js
src/auth/logout.js
src/auth/session.js
src/auth/guards.js
src/shared/supabaseClient.js
```

Responsabilidades sugeridas:

- `login.js`: autenticar usuário.
- `logout.js`: encerrar sessão.
- `session.js`: recuperar sessão atual.
- `guards.js`: proteger rotas/telas por perfil.
- `supabaseClient.js`: criar e exportar o cliente Supabase.

---

## 8. Regras para páginas HTML da raiz

Arquivos como estes parecem atuar como entradas públicas da aplicação:

```txt
index.html
login.html
admin.html
parceiro.html
cliente.html
ead.html
player.html
template.html
```

Esses arquivos devem ser mantidos leves. Eles podem conter estrutura da página, containers e carregamento de scripts, mas não devem acumular regras complexas de negócio.

Evitar dentro dos HTML:

1. Grandes blocos `<script>`.
2. Inicialização direta do Supabase.
3. Consultas longas ao banco.
4. Regras de permissão.
5. Lógica de dashboard.
6. Manipulação complexa de dados.

Preferir importar scripts modulares em `src/`.

Exemplo conceitual:

```html
<script type="module" src="/src/admin/main.js"></script>
```

---

## 9. Organização recomendada da pasta `src/`

A estrutura existente deve ser evoluída de forma coerente:

```txt
src/
├── admin/
│   ├── main.js
│   ├── dashboard.js
│   ├── empresas.js
│   ├── parceiros.js
│   └── documentos.js
├── auth/
│   ├── login.js
│   ├── logout.js
│   ├── session.js
│   └── guards.js
├── client/
│   ├── main.js
│   ├── documentos.js
│   └── pendencias.js
├── parceiro/
│   ├── main.js
│   ├── empresas.js
│   └── painel.js
├── shared/
│   ├── supabaseClient.js
│   ├── constants.js
│   ├── formatters.js
│   ├── errors.js
│   └── permissions.js
├── assets/
└── style.css
```

O agente pode adaptar nomes conforme arquivos existentes, mas deve manter separação de responsabilidades.

---

## 10. Convenções de código

### 10.1 Nomeação

Usar nomes claros e específicos.

Bom:

```js
loadEmpresasDoParceiro()
verificarSessaoAtiva()
buscarDocumentosVencidos()
```

Ruim:

```js
loadData()
check()
getThings()
```

### 10.2 Funções

Funções devem fazer uma coisa principal. Se uma função busca dados, renderiza tela, valida permissão e trata erro ao mesmo tempo, provavelmente deve ser dividida.

### 10.3 Comentários

Comentários devem explicar decisões importantes, não repetir o óbvio.

Bom:

```js
// A validação final de permissão ocorre no Supabase via RLS.
```

Ruim:

```js
// Incrementa i em 1.
```

### 10.4 Erros

Não engolir erros silenciosamente.

Evitar:

```js
catch (e) {}
```

Preferir:

```js
catch (error) {
  console.error('Erro ao carregar empresas:', error);
  mostrarMensagemErro('Não foi possível carregar as empresas.');
}
```

---

## 11. Controle de acesso por área

### 11.1 Admin

Antes de carregar dados administrativos, validar:

1. Existe sessão ativa?
2. Usuário tem perfil admin?
3. O banco permite acesso aos dados solicitados?

### 11.2 Parceiro

Antes de carregar dados do parceiro, validar:

1. Existe sessão ativa?
2. Usuário tem perfil parceiro?
3. Existe vínculo entre usuário e parceiro?
4. As consultas filtram corretamente pelo parceiro?
5. RLS impede acesso a registros de outros parceiros?

### 11.3 Cliente

Antes de carregar dados do cliente, validar:

1. Existe sessão ativa?
2. Usuário está vinculado à empresa cliente?
3. A empresa acessada é a empresa permitida?
4. Documentos e pendências pertencem à empresa correta?

---

## 12. Regras para dashboards

Dashboards devem evitar consultas duplicadas e pesadas no frontend.

Se houver views SQL como `views-dashboard...`, o agente deve verificar se elas já entregam os dados necessários antes de criar múltiplas consultas manuais.

Dashboards devem, quando possível, usar:

1. Views no Supabase.
2. Funções RPC seguras, se necessário.
3. Consultas filtradas por perfil.
4. Estados de carregamento.
5. Tratamento de erro.
6. Dados vazios tratados visualmente.

---

## 13. Regras para documentos SST

Documentos SST devem ser tratados como dados sensíveis.

Ao implementar documentos, considerar campos como:

- empresa vinculada;
- tipo de documento;
- status;
- data de emissão;
- data de vencimento;
- arquivo/anexo;
- responsável;
- observações;
- criado em;
- atualizado em.

Status recomendados:

```txt
pendente
valido
a_vencer
vencido
nao_aplicavel
cancelado
```

O agente não deve inventar regras legais de SST sem validação. Quando uma regra depender de norma, legislação ou prática técnica, sinalizar como ponto a confirmar.

---

## 14. Regras para EAD e player

Arquivos como `ead.html` e `player.html` indicam possibilidade de módulo de treinamento/EAD.

Esse módulo deve ser tratado separadamente dos dados administrativos principais.

Antes de implementar funcionalidades de EAD, definir:

1. Quem acessa o treinamento.
2. Como o usuário é identificado.
3. Como progresso é salvo.
4. Como certificado é gerado.
5. Como validade do treinamento é controlada.
6. Como o treinamento se relaciona com a empresa cliente.

---

## 15. Regras para arquivos de build e deploy

Arquivos como estes devem ser alterados com cuidado:

```txt
package.json
package-lock.json
vite.config.js
tailwind.config.js
postcss.config.js
BUILD.md
deploy_github...
```

Antes de alterar dependências ou build, o agente deve explicar o motivo.

Não adicionar bibliotecas novas sem necessidade clara.

Sempre que alterar build, testar:

```bash
npm run build
```

Se houver script de lint/test, executar também.

---

## 16. Regras para `.env` e `.gitignore`

O arquivo `.env` não deve ser exposto, copiado para documentação pública ou enviado em resposta.

O `.gitignore` deve garantir que arquivos sensíveis e pastas geradas não sejam versionados indevidamente.

Itens que normalmente devem ser ignorados:

```txt
node_modules/
dist/
.env
.env.local
.env.*.local
.supabase/.temp/
```

Não remover `.env` do `.gitignore`.

---

## 17. Fluxo obrigatório antes de alterar código

Antes de modificar qualquer arquivo, o agente deve:

1. Identificar a tarefa solicitada.
2. Localizar arquivos afetados.
3. Verificar se já existe implementação semelhante.
4. Evitar duplicar lógica.
5. Verificar impacto em autenticação e permissões.
6. Fazer a menor alteração suficiente.
7. Informar os arquivos alterados.
8. Informar testes realizados ou pendentes.

---

## 18. Fluxo para refatoração

Refatorar somente quando houver benefício claro.

Ordem recomendada:

1. Preservar comportamento atual.
2. Extrair lógica duplicada.
3. Centralizar configuração.
4. Separar responsabilidades.
5. Testar fluxo principal.
6. Remover código antigo apenas quando não for mais usado.

Não fazer refatoração ampla junto com nova funcionalidade, salvo quando autorizado.

---

## 19. Checklist mínimo de teste manual

Após alterações relevantes, testar conforme área afetada.

### Login

- Página `login.html` carrega.
- Usuário válido consegue entrar.
- Usuário inválido recebe erro compreensível.
- Sessão é reconhecida após login.
- Logout funciona.

### Admin

- `admin.html` carrega.
- Usuário admin acessa painel.
- Usuário não admin não acessa painel.
- Dados principais carregam sem erro.
- Dashboard não quebra quando não há dados.

### Parceiro

- `parceiro.html` carrega.
- Parceiro acessa apenas seus dados.
- Parceiro não acessa dados de outro parceiro.
- Estado vazio é tratado.
- Erros de permissão são tratados.

### Cliente

- `cliente.html` carrega.
- Cliente acessa apenas dados próprios.
- Documentos e pendências pertencem à empresa correta.

### Build

- `npm run build` executa sem erro.
- Não há import quebrado.
- Arquivos públicos continuam acessíveis.

---

## 20. Commits recomendados

Commits devem ser pequenos e objetivos.

Exemplos:

```txt
refactor: centralize supabase client initialization
refactor: move parceiro page logic to src module
feat: add partner access guard
fix: handle empty dashboard state
chore: document agent development rules
```

Evitar commits genéricos:

```txt
update
fix stuff
changes
final
```

---

## 21. O que o agente não deve fazer sem autorização explícita

Proibido sem aprovação direta:

1. Apagar tabelas do Supabase.
2. Apagar dados de produção.
3. Alterar RLS em produção.
4. Usar `service_role` no frontend.
5. Remover autenticação.
6. Trocar Supabase por outro backend.
7. Reescrever a arquitetura inteira.
8. Instalar muitas dependências novas.
9. Fazer deploy em produção.
10. Remover arquivos HTML de entrada sem garantir substituição funcional.
11. Alterar regras de negócio de SST sem validação.
12. Criar permissões amplas para resolver erro rapidamente.

---

## 22. Sinais de alerta

O agente deve parar e pedir validação quando encontrar:

1. Inconsistência entre perfil admin/parceiro/cliente.
2. Consulta retornando dados de usuários diferentes.
3. Ausência de RLS em tabela sensível.
4. Chave sensível no frontend.
5. Erro de autenticação recorrente.
6. Necessidade de alterar schema do banco.
7. Necessidade de excluir arquivo importante.
8. Mudança que afeta várias telas ao mesmo tempo.
9. Regra legal/técnica de SST incerta.
10. Divergência entre documentação e código existente.

---

## 23. Prioridade técnica atual

Com base na estrutura atual, as prioridades recomendadas são:

1. Consolidar o uso de `src/auth/` para login, sessão e proteção de rotas.
2. Consolidar o uso de `src/shared/` para Supabase, permissões, constantes e utilitários.
3. Migrar lógica ainda existente em HTML para módulos dentro de `src/`.
4. Organizar `admin.html`, `parceiro.html`, `cliente.html`, `ead.html` e `player.html` como entradas leves.
5. Documentar schema, views e scripts SQL da pasta `supabase/`.
6. Validar separação real entre admin, parceiro e cliente.
7. Criar testes manuais mínimos para cada perfil.

---

## 24. Resultado esperado de cada tarefa feita por agente

Ao concluir uma tarefa, o agente deve informar objetivamente:

1. O que foi alterado.
2. Quais arquivos foram alterados.
3. Qual problema foi resolvido.
4. Como testar.
5. Quais riscos ou pendências permanecem.

Exemplo:

```txt
Alterado:
- src/shared/supabaseClient.js
- src/auth/session.js
- login.html

Resultado:
- A inicialização do Supabase foi centralizada.
- O login.html passou a importar lógica externa.

Teste recomendado:
- Rodar npm run dev.
- Acessar login.html.
- Fazer login com usuário admin e parceiro.

Pendência:
- Revisar parceiro.html para remover lógica inline restante.
```

---

## 25. Diretriz final

A Plataforma AFA deve ser desenvolvida como um sistema real de gestão SST, com segurança, organização e continuidade técnica.

O agente deve sempre favorecer decisões que reduzam retrabalho futuro, melhorem a rastreabilidade e mantenham a plataforma preparada para crescer.

