# GEMINI.md — Instruções para o Antigravity

Este projeto é a Plataforma AFA SST Portal.

A plataforma serve para a AFA se comunicar com clientes, parceiros e trabalhadores, receber/importar dados e arquivos, gerenciar serviços e documentos de SST, elaborar e acompanhar PGR, PCMSO, LTCAT, eventos de SST, treinamentos, plano de ação do PGR e controle de ASO.

## Regra obrigatória inicial

Antes de alterar qualquer código, leia e siga:

1. `AGENTS.md`
2. `README.md`
3. `PLATAFORMA_AFA_SPEC.md`
4. `ROADMAP.md`
5. `BUILD.md`
6. `SECURITY.md`
7. `SUPABASE_SCHEMA.md`

Após a leitura, não altere nada imediatamente em tarefas amplas.

Primeiro apresente:

1. entendimento resumido da tarefa;
2. riscos técnicos envolvidos;
3. arquivos que pretende alterar;
4. plano de execução em etapas pequenas;
5. testes que serão feitos após a alteração.

## Regras obrigatórias de desenvolvimento

- Não duplicar inicialização do Supabase.
- Não usar `service_role` no frontend.
- Não inserir lógica complexa em arquivos HTML.
- Não alterar autenticação sem explicar impacto.
- Não alterar RLS, schema, storage, Edge Functions, variáveis de ambiente ou deploy sem explicar impacto antes.
- Preservar separação entre `admin`, `cliente`, `parceiro` e `trabalhador`.
- Preferir mudanças pequenas, reversíveis e testáveis.
- Antes de remover arquivo, função, tabela ou política, explicar motivo e impacto.
- Não mascarar erro de permissão criando policy ampla.
- Não expor `.env`, tokens, senhas ou chaves privadas.

## Estrutura esperada

Páginas HTML da raiz devem funcionar como entradas leves:

- `login.html`
- `admin.html`
- `parceiro.html`
- `cliente.html`
- `ead.html`
- `player.html`

A lógica principal deve ficar em `src/`, preferencialmente em:

- `src/auth/`
- `src/admin/`
- `src/client/`
- `src/parceiro/`
- `src/shared/`

## Supabase

O Supabase é parte crítica da plataforma.

Antes de mexer em banco, views, policies, storage ou Edge Functions, consulte obrigatoriamente:

- `SUPABASE_SCHEMA.md`
- `SECURITY.md`
- `BUILD.md`

Nunca use chaves privadas no navegador.

## Segurança

A plataforma lida com dados de empresas, trabalhadores, documentos de SST, treinamentos, ASO, PGR, PCMSO, LTCAT e eventos de SST.

Portanto:

- cliente não pode acessar dados de outro cliente;
- parceiro não pode acessar clientes fora da sua carteira;
- trabalhador não pode acessar dados de outro trabalhador;
- documentos não liberados não devem aparecer para cliente/parceiro;
- uploads devem ser vinculados ao cliente correto;
- ações críticas devem ser rastreáveis.

## Critério de conclusão

Uma tarefa só deve ser considerada concluída quando:

1. o fluxo principal foi testado;
2. `npm run build` foi executado quando aplicável;
3. não houve regressão visível;
4. permissões continuam corretas;
5. não foram adicionadas chaves sensíveis;
6. os arquivos alterados foram informados;
7. pendências ou riscos foram registrados.