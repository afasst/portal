# ROADMAP.md

## 1. Finalidade deste arquivo

Este arquivo define o caminho de desenvolvimento da Plataforma AFA SST Portal até sua conclusão funcional.

Ele deve ser usado por desenvolvedores, agentes de IA e operadores técnicos para entender a ordem correta de construção da plataforma, evitando retrabalho, funcionalidades soltas, duplicação de código e decisões fora da estratégia do produto.

A Plataforma AFA tem como finalidade permitir que a AFA se comunique com clientes, parceiros e trabalhadores, receba dados e arquivos, elabore e acompanhe programas de SST, controle obrigações legais e disponibilize treinamentos.

---

## 2. Visão geral do produto

A plataforma deve atender quatro grupos principais:

1. Admin AFA.
2. Clientes da AFA.
3. Parceiros da AFA.
4. Trabalhadores vinculados às empresas clientes.

O admin AFA deve visualizar tudo, importar dados, receber documentos, validar informações, elaborar programas de SST, acompanhar serviços, controlar vencimentos e liberar retornos para clientes e parceiros.

Clientes e parceiros devem visualizar informações autorizadas, importar cadastros, enviar documentos, acompanhar pendências e consultar status dos serviços.

Trabalhadores devem acessar treinamentos, conteúdos, player, certificados e eventualmente responder avaliações ou confirmações.

---

## 3. Estrutura técnica atual considerada

A estrutura atual observada no projeto é:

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

A evolução deve respeitar essa base e reduzir progressivamente a lógica solta em arquivos HTML da raiz.

---

## 4. Princípios de priorização

As fases abaixo seguem uma ordem lógica. A plataforma deve evoluir primeiro em segurança, autenticação e estrutura de dados; depois em operação SST; depois em automações e inteligência.

Prioridades absolutas:

1. Autenticação segura.
2. Separação correta de perfis.
3. Estrutura de banco confiável.
4. Importação de dados e arquivos.
5. Fluxo operacional admin-cliente-parceiro.
6. Programas e documentos SST.
7. Treinamentos dos trabalhadores.
8. Dashboards e alertas.
9. Automação e otimização.

---

## 5. Fase 0 — Fundação técnica e documentação

### Objetivo

Criar base mínima para que a plataforma possa ser desenvolvida por humanos e agentes de IA sem perder contexto técnico e de produto.

### Entregáveis

1. Criar ou revisar `AGENTS.md`.
2. Criar ou revisar `PLATAFORMA_AFA_SPEC.md`.
3. Criar ou revisar `ROADMAP.md`.
4. Criar ou revisar `BUILD.md`.
5. Criar documentação do Supabase em `SUPABASE_SCHEMA.md` ou `DATABASE.md`.
6. Criar documentação de segurança em `SECURITY.md`.
7. Atualizar `README.md` com visão geral e comandos principais.

### Critério de conclusão

Esta fase está concluída quando qualquer agente ou desenvolvedor conseguir entender:

1. O que é a plataforma.
2. Quem usa a plataforma.
3. Quais módulos existem.
4. Como rodar o projeto.
5. Como não quebrar autenticação, Supabase e permissões.
6. Qual é a ordem de evolução do produto.

### Status sugerido

Em andamento.

---

## 6. Fase 1 — Organização do frontend e modularização

### Objetivo

Reduzir código inline, centralizar integrações e organizar a estrutura técnica para permitir crescimento seguro.

### Entregáveis

1. Centralizar cliente Supabase em `src/shared/`.
2. Centralizar autenticação em `src/auth/`.
3. Organizar lógica do admin em `src/admin/`.
4. Organizar lógica do parceiro em `src/parceiro/`.
5. Organizar lógica do cliente em `src/client/`.
6. Manter HTML da raiz como entrada leve.
7. Remover inicializações duplicadas do Supabase.
8. Remover scripts extensos de dentro de `admin.html`, `parceiro.html`, `cliente.html`, `login.html`, `ead.html` e `player.html`.
9. Criar utilitários compartilhados para mensagens, erros, formatação, permissões e sessão.

### Arquivos prioritários

```txt
src/shared/supabaseClient.js
src/auth/session.js
src/auth/login.js
src/auth/logout.js
src/auth/guards.js
src/admin/main.js
src/parceiro/main.js
src/client/main.js
login.html
admin.html
parceiro.html
cliente.html
```

### Critério de conclusão

1. `npm run build` executa sem erro.
2. Login continua funcionando.
3. Admin acessa sua área.
4. Parceiro acessa sua área.
5. Cliente acessa sua área, se já implementada.
6. Não existe Supabase duplicado em vários HTML.
7. Não há chave sensível no frontend.

### Status sugerido

Prioridade imediata.

---

## 7. Fase 2 — Autenticação, sessão e perfis

### Objetivo

Garantir que cada tipo de usuário acesse apenas o que deve acessar.

### Perfis mínimos

1. Admin AFA.
2. Cliente.
3. Parceiro.
4. Trabalhador.

### Entregáveis

1. Login funcional.
2. Logout funcional.
3. Recuperação segura de sessão.
4. Proteção de rotas/telas.
5. Redirecionamento por perfil.
6. Tabela ou mecanismo de perfis de usuário.
7. Vínculo entre usuário e cliente.
8. Vínculo entre usuário e parceiro.
9. Vínculo entre trabalhador e empresa cliente.
10. Tratamento de usuário sem perfil configurado.

### Regras de acesso

Admin AFA:

1. Visualiza todos os clientes.
2. Visualiza todos os parceiros.
3. Visualiza todos os trabalhadores.
4. Visualiza todos os documentos e serviços.
5. Importa e valida dados.
6. Elabora programas SST.
7. Libera documentos e retornos.

Cliente:

1. Visualiza apenas sua própria empresa ou grupo autorizado.
2. Importa dados e arquivos próprios.
3. Acompanha pendências e status dos serviços.
4. Acessa documentos liberados pela AFA.
5. Visualiza trabalhadores vinculados à empresa.

Parceiro:

1. Visualiza apenas sua carteira vinculada.
2. Importa dados e arquivos de clientes vinculados.
3. Acompanha status dos clientes indicados.
4. Acompanha pendências operacionais.
5. Não acessa clientes de outro parceiro.

Trabalhador:

1. Acessa apenas seus treinamentos.
2. Acessa player e conteúdos liberados.
3. Visualiza certificados próprios, quando aplicável.
4. Não acessa dados administrativos da empresa.

### Critério de conclusão

1. Cada perfil entra em sua área correta.
2. Usuário sem permissão não acessa área indevida.
3. RLS ou regra equivalente protege dados sensíveis no Supabase.
4. Frontend e banco seguem a mesma lógica de permissão.

### Status sugerido

Prioridade imediata após Fase 1.

---

## 8. Fase 3 — Modelagem Supabase e dados centrais

### Objetivo

Consolidar a estrutura de dados necessária para operação da plataforma.

### Entidades centrais

1. Usuários.
2. Perfis.
3. Clientes/empresas.
4. Parceiros.
5. Vínculo cliente-parceiro.
6. Trabalhadores.
7. Unidades ou estabelecimentos.
8. Cargos.
9. CBO.
10. Serviços SST.
11. Documentos.
12. Arquivos enviados.
13. Programas SST.
14. Treinamentos.
15. Matrículas ou convites de treinamento.
16. ASO.
17. Eventos SST.
18. Planos de ação.
19. Pendências.
20. Mensagens/comunicações.
21. Logs de importação.
22. Logs de auditoria.

### Entregáveis

1. Revisar `supabase/schema.sql`.
2. Revisar scripts de carga como `insert_cbo.sql` e `insert_servicos...`.
3. Revisar views existentes em `views-dashboard...`.
4. Criar documentação das tabelas.
5. Definir campos obrigatórios por entidade.
6. Definir relacionamentos.
7. Definir índices importantes.
8. Definir políticas RLS.
9. Definir storage para arquivos.
10. Definir padrão de auditoria.

### Critério de conclusão

1. As tabelas principais estão documentadas.
2. Os relacionamentos estão claros.
3. O admin consegue consultar tudo.
4. Cliente e parceiro só consultam dados autorizados.
5. Arquivos estão vinculados à entidade correta.
6. Importações possuem rastreabilidade.

### Status sugerido

Prioridade alta.

---

## 9. Fase 4 — Cadastro e gestão de clientes

### Objetivo

Permitir que a AFA, clientes e parceiros trabalhem com cadastros empresariais de forma organizada.

### Entregáveis

1. Cadastro de empresa cliente pelo admin.
2. Cadastro ou solicitação de cadastro pelo parceiro.
3. Cadastro ou complemento de dados pelo cliente.
4. Visualização de empresa pelo admin.
5. Visualização limitada pelo parceiro.
6. Visualização própria pelo cliente.
7. Status do cliente.
8. Vínculo com parceiro.
9. Dados de CNPJ, razão social, nome fantasia e contatos.
10. Dados de unidades, se aplicável.
11. Histórico de alterações.

### Status recomendados para cliente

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

### Critério de conclusão

1. Admin cadastra e edita clientes.
2. Parceiro visualiza sua carteira.
3. Cliente visualiza seus dados.
4. Dados sensíveis não vazam entre perfis.
5. Cliente pode ser vinculado a parceiro.

### Status sugerido

Após Fases 1, 2 e modelagem mínima da Fase 3.

---

## 10. Fase 5 — Importação de dados e arquivos

### Objetivo

Permitir que clientes e parceiros enviem informações para a AFA de forma controlada, rastreável e validável.

### Tipos de importação

1. Cadastro de empresas.
2. Cadastro de trabalhadores.
3. Cadastro de cargos.
4. CBO.
5. Lotação/unidade/setor.
6. Documentos administrativos.
7. Documentos SST.
8. Planilhas.
9. Arquivos complementares.
10. Informações para elaboração de PGR, PCMSO, LTCAT e eventos de SST.

### Entregáveis

1. Upload de arquivos pelo cliente.
2. Upload de arquivos pelo parceiro.
3. Registro de origem do arquivo.
4. Status de validação do arquivo.
5. Tela admin para revisar arquivos recebidos.
6. Log de importação.
7. Tratamento de erro em planilhas.
8. Mensagens de pendência para cliente/parceiro.
9. Associação do arquivo ao cliente correto.
10. Associação do arquivo ao serviço correto, quando aplicável.

### Status de importação

```txt
recebido
aguardando_validacao
validado
rejeitado
processado
processado_com_erros
substituido
cancelado
```

### Critério de conclusão

1. Cliente envia arquivo.
2. Parceiro envia arquivo.
3. Admin visualiza arquivo recebido.
4. Admin aprova, rejeita ou solicita correção.
5. Arquivo fica vinculado ao cliente correto.
6. Histórico da importação é mantido.

### Status sugerido

Prioridade alta, pois é parte central da comunicação operacional.

---

## 11. Fase 6 — Gestão de serviços SST

### Objetivo

Controlar os serviços prestados pela AFA aos clientes indicados ou atendidos diretamente.

### Serviços centrais

1. PGR.
2. PCMSO.
3. LTCAT.
4. Eventos de SST ao eSocial.
5. Treinamentos de SST.
6. Plano de ação do PGR.
7. Controle de vencimento de ASO.
8. Documentos técnicos complementares.
9. Consultorias e acompanhamentos.

### Entregáveis

1. Cadastro de serviço contratado.
2. Vínculo serviço-cliente.
3. Vínculo serviço-parceiro, quando houver.
4. Status do serviço.
5. Responsável interno AFA.
6. Arquivos necessários.
7. Arquivos recebidos.
8. Arquivos gerados.
9. Pendências associadas.
10. Prazo previsto.
11. Data de conclusão.
12. Visibilidade para cliente/parceiro.

### Status de serviço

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

### Critério de conclusão

1. Admin cria serviço para cliente.
2. Cliente/parceiro acompanha status permitido.
3. Arquivos e pendências são vinculados ao serviço.
4. Serviço concluído pode gerar documento liberado.
5. Dashboard reflete status dos serviços.

### Status sugerido

Após importação básica estar funcional.

---

## 12. Fase 7 — Programas e documentos técnicos SST

### Objetivo

Permitir que o admin AFA elabore, acompanhe, armazene e libere programas e documentos técnicos de SST.

### Documentos/programas centrais

1. PGR.
2. PCMSO.
3. LTCAT.
4. Plano de ação do PGR.
5. Inventário de riscos.
6. Relatórios técnicos.
7. Comprovantes e recibos de eventos SST.
8. Controles de ASO.
9. Certificados de treinamento.
10. Outros documentos definidos pela AFA.

### Entregáveis

1. Registro de programa SST por cliente.
2. Status do programa.
3. Upload de documento final.
4. Controle de versão simples.
5. Vencimento, quando aplicável.
6. Liberação para cliente.
7. Liberação para parceiro, quando aplicável.
8. Pendências relacionadas.
9. Histórico de alterações.
10. Observações internas e externas.

### Status de documento/programa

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

### Critério de conclusão

1. Admin registra e acompanha programa.
2. Arquivos recebidos alimentam a elaboração.
3. Documento final é armazenado.
4. Cliente/parceiro só vê documento liberado.
5. Vencimento e status aparecem no painel.

### Status sugerido

Fase essencial do produto.

---

## 13. Fase 8 — Trabalhadores e treinamentos SST

### Objetivo

Permitir acesso dos trabalhadores a treinamentos, conteúdos e certificados.

### Entidades principais

1. Trabalhador.
2. Empresa cliente.
3. Cargo.
4. CBO.
5. Treinamento.
6. Matrícula.
7. Aula ou conteúdo.
8. Player.
9. Avaliação.
10. Certificado.
11. Validade do treinamento.

### Entregáveis

1. Cadastro/importação de trabalhadores.
2. Vínculo trabalhador-empresa.
3. Vínculo trabalhador-treinamento.
4. Área do trabalhador.
5. Player de treinamento.
6. Registro de progresso.
7. Conclusão de treinamento.
8. Emissão ou disponibilização de certificado.
9. Controle de validade.
10. Dashboard de treinamentos pendentes.

### Arquivos relacionados

```txt
ead.html
player.html
src/client/
src/shared/
```

### Critério de conclusão

1. Trabalhador acessa conteúdo autorizado.
2. Progresso é salvo.
3. Treinamento concluído é registrado.
4. Certificado fica disponível, se aplicável.
5. Empresa/admin visualizam status dos treinamentos.

### Status sugerido

Após estrutura de usuários e clientes estar confiável.

---

## 14. Fase 9 — ASO, vencimentos e controles periódicos

### Objetivo

Controlar vencimentos e pendências críticas de SST.

### Controles iniciais

1. ASO.
2. PGR.
3. PCMSO.
4. LTCAT.
5. Treinamentos.
6. Plano de ação.
7. Eventos de SST.
8. Documentos obrigatórios.

### Entregáveis

1. Cadastro de vencimento por item.
2. Status automático ou semiautomático.
3. Alertas de vencimento.
4. Listagem de itens vencidos.
5. Listagem de itens a vencer.
6. Filtros por cliente, parceiro, serviço e tipo.
7. Painel admin.
8. Visão limitada para cliente/parceiro.

### Status recomendados

```txt
regular
proximo_vencimento
vencido
pendente
nao_aplicavel
```

### Critério de conclusão

1. Admin visualiza vencimentos globais.
2. Cliente visualiza vencimentos próprios.
3. Parceiro visualiza vencimentos da carteira.
4. Sistema diferencia vencido, a vencer e regular.

### Status sugerido

Fase crítica para valor operacional.

---

## 15. Fase 10 — Plano de ação do PGR

### Objetivo

Permitir acompanhamento das ações preventivas e corretivas derivadas do PGR.

### Entregáveis

1. Cadastro de ação.
2. Cliente vinculado.
3. Risco ou item relacionado, quando aplicável.
4. Responsável.
5. Prazo.
6. Prioridade.
7. Status.
8. Evidências anexadas.
9. Comentários.
10. Histórico.
11. Visibilidade para cliente/parceiro.

### Status de ação

```txt
aberta
em_andamento
aguardando_cliente
aguardando_evidencia
concluida
vencida
cancelada
```

### Critério de conclusão

1. Admin registra plano de ação.
2. Cliente visualiza ações próprias.
3. Parceiro visualiza ações da carteira, se permitido.
4. Evidências podem ser anexadas.
5. Ações vencidas aparecem no painel.

### Status sugerido

Após PGR estar modelado minimamente.

---

## 16. Fase 11 — Eventos de SST ao eSocial

### Objetivo

Controlar o status operacional dos eventos de SST enviados ou pendentes.

### Eventos possíveis

1. S-2210 — Comunicação de Acidente de Trabalho.
2. S-2220 — Monitoramento da Saúde do Trabalhador.
3. S-2240 — Condições Ambientais do Trabalho.

A plataforma pode inicialmente controlar status e documentos, mesmo que o envio direto ao eSocial não esteja implementado.

### Entregáveis

1. Registro do evento.
2. Cliente vinculado.
3. Trabalhador vinculado, quando aplicável.
4. Serviço relacionado.
5. Status do evento.
6. Data de envio.
7. Protocolo ou recibo.
8. Arquivo de retorno.
9. Pendências.
10. Visibilidade para cliente/parceiro.

### Status de evento

```txt
nao_iniciado
pendente_dados
pronto_para_envio
enviado
retornado_com_erro
aceito
cancelado
```

### Critério de conclusão

1. Admin controla eventos por cliente.
2. Cliente visualiza status autorizado.
3. Pendências são associadas ao evento.
4. Recibos ou arquivos de retorno podem ser armazenados.

### Status sugerido

Após cadastros, trabalhadores e serviços estarem estruturados.

---

## 17. Fase 12 — Comunicação, pendências e tarefas

### Objetivo

Substituir comunicação dispersa por fluxos rastreáveis dentro da plataforma.

### Entregáveis

1. Pendências por cliente.
2. Pendências por serviço.
3. Pendências por documento.
4. Comentários internos.
5. Comentários visíveis ao cliente/parceiro.
6. Solicitação de correção de arquivo.
7. Notificações básicas dentro da plataforma.
8. Histórico de interações.
9. Responsável pela pendência.
10. Prazo da pendência.

### Critério de conclusão

1. Admin cria pendência.
2. Cliente/parceiro visualiza e responde pendência autorizada.
3. Arquivos podem ser anexados à pendência.
4. Pendência concluída fica registrada.
5. Painel mostra pendências abertas e vencidas.

### Status sugerido

Fase de grande impacto operacional.

---

## 18. Fase 13 — Dashboards e indicadores

### Objetivo

Dar visão gerencial para a AFA e visão limitada para clientes e parceiros.

### Dashboard admin

Indicadores recomendados:

1. Clientes ativos.
2. Clientes por parceiro.
3. Serviços em andamento.
4. PGR em elaboração.
5. PCMSO pendente/vigente.
6. LTCAT pendente/vigente.
7. Eventos SST pendentes.
8. ASO vencidos.
9. ASO próximos do vencimento.
10. Treinamentos pendentes.
11. Documentos recebidos aguardando validação.
12. Planos de ação vencidos.
13. Pendências por responsável.
14. Arquivos importados no período.

### Dashboard cliente

1. Serviços contratados.
2. Pendências abertas.
3. Documentos liberados.
4. Trabalhadores cadastrados.
5. Treinamentos pendentes.
6. Vencimentos relevantes.
7. Plano de ação do PGR.

### Dashboard parceiro

1. Clientes vinculados.
2. Pendências da carteira.
3. Serviços em andamento por cliente.
4. Documentos pendentes por cliente.
5. Treinamentos pendentes por cliente.
6. Vencimentos críticos da carteira.

### Critério de conclusão

1. Views ou consultas performáticas alimentam painéis.
2. Cada perfil vê apenas seus indicadores permitidos.
3. Estados vazios são tratados.
4. Indicadores batem com os dados reais.

### Status sugerido

Após dados operacionais estarem consistentes.

---

## 19. Fase 14 — Auditoria, logs e rastreabilidade

### Objetivo

Permitir rastrear ações importantes dentro da plataforma.

### Ações auditáveis

1. Login.
2. Upload de arquivo.
3. Importação de planilha.
4. Validação de documento.
5. Rejeição de documento.
6. Alteração de cadastro de cliente.
7. Alteração de trabalhador.
8. Liberação de documento.
9. Conclusão de serviço.
10. Emissão/liberação de certificado.
11. Alteração de permissão.
12. Exclusão ou cancelamento de registro.

### Entregáveis

1. Tabela de logs.
2. Registro de usuário executor.
3. Registro de entidade afetada.
4. Data e hora.
5. Tipo de ação.
6. Dados mínimos antes/depois, quando necessário.
7. Tela admin para consultar logs críticos.

### Critério de conclusão

1. Ações críticas são registradas.
2. Admin consegue auditar eventos importantes.
3. Dados sensíveis não são expostos em excesso nos logs.

### Status sugerido

Implementar progressivamente desde as fases iniciais.

---

## 20. Fase 15 — Automação e inteligência operacional

### Objetivo

Automatizar tarefas repetitivas e reduzir esforço manual da AFA.

### Possíveis automações

1. Alertas de vencimento.
2. Alertas de pendências.
3. Classificação de arquivos recebidos.
4. Validação preliminar de planilhas.
5. Geração de listas de pendências.
6. Sugestão de próximos passos por cliente.
7. Priorização de serviços atrasados.
8. Notificações automáticas.
9. Relatórios periódicos.
10. Geração assistida de documentos, com validação humana.

### Critério de conclusão

1. Automação não substitui validação técnica quando necessária.
2. Toda automação crítica tem rastreabilidade.
3. Admin pode revisar antes de liberar resultado sensível.

### Status sugerido

Somente após dados e fluxos principais estarem estáveis.

---

## 21. Fase 16 — Produção, estabilidade e governança

### Objetivo

Preparar a plataforma para uso real com estabilidade, segurança e rotina de manutenção.

### Entregáveis

1. Separar ambiente de desenvolvimento e produção.
2. Revisar variáveis de ambiente.
3. Revisar Supabase production.
4. Revisar RLS.
5. Revisar políticas de storage.
6. Criar checklist de deploy.
7. Criar plano de backup.
8. Criar plano de rollback.
9. Criar rotina de atualização de dependências.
10. Criar monitoramento mínimo de erros.

### Critério de conclusão

1. Deploy previsível.
2. Dados protegidos.
3. Erros críticos são rastreáveis.
4. Existe procedimento de recuperação.
5. Produção não depende de improviso manual.

### Status sugerido

Antes de operação ampla com clientes reais.

---

## 22. MVP recomendado

O MVP não deve tentar fazer tudo. Ele deve provar o fluxo operacional principal.

### MVP técnico

1. Login.
2. Perfis admin, cliente e parceiro.
3. Estrutura inicial do trabalhador.
4. Supabase centralizado.
5. HTMLs leves com lógica em `src/`.
6. Build funcionando.
7. RLS básica.

### MVP operacional

1. Admin cadastra cliente.
2. Admin cadastra parceiro.
3. Admin vincula cliente a parceiro.
4. Cliente importa documentos/cadastros.
5. Parceiro importa documentos/cadastros de cliente vinculado.
6. Admin visualiza arquivos recebidos.
7. Admin valida ou rejeita arquivos.
8. Admin cria serviço SST.
9. Admin controla status de PGR, PCMSO, LTCAT, ASO, treinamentos e eventos.
10. Cliente/parceiro acompanha pendências.
11. Trabalhador acessa treinamento básico.

### MVP de valor

1. Reduz troca de arquivos por WhatsApp/e-mail.
2. Centraliza pendências por cliente.
3. Dá visibilidade à carteira dos parceiros.
4. Dá controle à AFA sobre documentos e vencimentos.
5. Permite início dos treinamentos online.

---

## 23. Ordem prática de execução imediata

Esta é a ordem recomendada para os próximos ciclos de desenvolvimento:

### Ciclo 1 — Segurança e base

1. Revisar `AGENTS.md`.
2. Revisar `PLATAFORMA_AFA_SPEC.md`.
3. Revisar `ROADMAP.md`.
4. Revisar `BUILD.md`.
5. Confirmar scripts do `package.json`.
6. Rodar build.
7. Mapear lógica Supabase duplicada.

### Ciclo 2 — Modularização

1. Centralizar Supabase.
2. Centralizar sessão.
3. Centralizar login/logout.
4. Criar guards por perfil.
5. Limpar `login.html`.
6. Limpar `admin.html`.
7. Limpar `parceiro.html`.
8. Limpar `cliente.html`.

### Ciclo 3 — Perfis

1. Validar tabela de perfis.
2. Validar relação usuário-cliente.
3. Validar relação usuário-parceiro.
4. Validar relação trabalhador-empresa.
5. Implementar bloqueios de rota.
6. Testar acesso indevido.

### Ciclo 4 — Clientes e parceiros

1. Cadastro de cliente.
2. Cadastro de parceiro.
3. Vínculo cliente-parceiro.
4. Listagem admin.
5. Listagem parceiro.
6. Visão cliente.

### Ciclo 5 — Upload e importação

1. Upload de arquivo.
2. Registro de importação.
3. Tela admin de validação.
4. Status de importação.
5. Correção/rejeição.
6. Histórico.

### Ciclo 6 — Serviços SST

1. Criar serviço por cliente.
2. Associar documentos e pendências.
3. Status de PGR.
4. Status de PCMSO.
5. Status de LTCAT.
6. Status de ASO.
7. Status de eventos SST.
8. Status de treinamentos.

### Ciclo 7 — Treinamentos

1. Cadastro/importação de trabalhador.
2. Vincular treinamento.
3. Acesso do trabalhador.
4. Player.
5. Progresso.
6. Certificado.

### Ciclo 8 — Dashboards

1. Dashboard admin.
2. Dashboard cliente.
3. Dashboard parceiro.
4. Indicadores por vencimento.
5. Indicadores por pendência.
6. Indicadores por serviço.

---

## 24. Critérios gerais de qualidade

Uma entrega só deve ser considerada pronta quando:

1. O fluxo principal foi testado.
2. Não houve regressão visível.
3. Não foram expostas chaves sensíveis.
4. Não houve duplicação de Supabase.
5. A separação de perfis foi respeitada.
6. Erros são tratados de forma compreensível.
7. O build executa sem erro.
8. O código está organizado no diretório correto.
9. Mudanças sensíveis foram documentadas.
10. Há clareza sobre pendências restantes.

---

## 25. Pendências de definição com o gestor

Antes da conclusão completa, ainda é necessário definir:

1. Se o cliente poderá criar usuários trabalhadores diretamente.
2. Se o parceiro poderá criar clientes sem aprovação prévia da AFA.
3. Se haverá cobrança, plano ou comissão dentro da plataforma.
4. Se treinamentos terão prova obrigatória.
5. Se certificados serão gerados automaticamente.
6. Se haverá assinatura digital de documentos.
7. Se haverá integração direta com eSocial ou apenas controle documental/status.
8. Se PGR, PCMSO e LTCAT serão gerados dentro da plataforma ou apenas armazenados e controlados.
9. Se haverá chat interno ou apenas comentários/pendências.
10. Quais documentos serão obrigatórios por tipo de serviço.

---

## 26. Diretriz final

A Plataforma AFA deve ser concluída em camadas.

Primeiro, segurança e estrutura. Depois, cadastros e permissões. Em seguida, importações, documentos, serviços SST e treinamentos. Por fim, dashboards, automações e inteligência operacional.

A ordem importa. Pular diretamente para telas bonitas sem resolver autenticação, dados, permissões e fluxo operacional aumentará retrabalho e risco técnico.

