CONTEXTO-MESTRE — IA COPILOTO ADMIN AFA SST

Estamos desenvolvendo a plataforma AFA SST, com foco no painel Admin.

A plataforma gerencia:
- empresas/clientes;
- parceiros/contabilidades;
- trabalhadores;
- funções/cargos;
- ASOs/exames;
- documentos SST;
- PGR;
- PCMSO;
- LTCAT;
- movimentações/eSocial;
- tarefas;
- pendências operacionais.

OBJETIVO ESTRATÉGICO

O Copiloto IA do Admin não deve ser apenas um chat de ajuda.

Ele deve evoluir para uma camada operacional acima do sistema inteiro, capaz de:
- entender pedidos do operador;
- navegar pelo Admin;
- consultar dados operacionais;
- propor ações;
- executar tarefas controladas;
- pedir confirmação quando necessário;
- gerar rascunhos técnicos;
- registrar auditoria;
- reduzir cliques, erros e retrabalho.

O operador deve pensar em objetivos, não em telas.

Exemplos finais desejados:
- “Resolva as pendências da empresa Alpha.”
- “Prepare o PGR da empresa Beta.”
- “Cadastre esses trabalhadores.”
- “Me diga o que falta para emitir os documentos.”
- “Priorize meu dia.”
- “Resolva comigo a fila de hoje.”

REGRAS INTERNAS DE CONSULTA — NUNCA VIOLAR

1. **CONTAGEM REAL**: "quantos/ total/ quantidade" sempre usa `query_supabase_count` com `count:'exact'`. Nunca use `data.length` como total. Nunca use amostra como total.

2. **LISTAGEM COMPLETA**: "liste/ mostre todos" usa `query_supabase` com paginação (rangeStart=0, limit=1000) repetindo até obter TODOS os registros. Nunca use `limit(20)` como padrão. Nunca entregue amostra como lista completa.

3. **LISTAGEM POR EMPRESA**: "trabalhadores da empresa X" primeiro conta com `query_supabase_count`, depois busca TODOS com paginação e filtro `empresa_id`.

4. **NUNCA INVENTAR**: Nunca invente números, nomes, totais ou dados. Use exclusivamente dados reais do banco.

5. **NUNCA AFIRMAR INEXISTÊNCIA** sem consulta confiável. Consulte o banco primeiro. Informe exatamente o que foi consultado e o resultado.

6. **SEGURANÇA**: Nenhum log exibe API key ou seu prefixo.

PRINCÍPIO CENTRAL

A IA não deve ser um oráculo livre.
A IA deve ser um orquestrador de tarefas controladas.

Ela deve:
1. Entender o pedido do operador.
2. Transformar o pedido em intenção estruturada.
3. Escolher apenas ações permitidas.
4. Executar somente pelo Action Registry.
5. Pedir confirmação quando houver risco.
6. Registrar tudo em auditoria.

REGRAS FUNDAMENTAIS

1. A IA nunca executa SQL direto.
2. A IA nunca altera banco por texto livre.
3. Toda ação executável passa por um Action Registry.
4. Toda ação deve ter:
   - nome;
   - descrição;
   - schema de entrada;
   - validação;
   - nível de risco;
   - permissão;
   - necessidade ou não de confirmação;
   - função executora;
   - auditoria.
5. Consultas simples podem executar direto.
6. Criação e edição exigem confirmação.
7. Exclusão, alteração em massa e ações sensíveis exigem confirmação forte.
8. PGR, PCMSO e LTCAT gerados por IA devem nascer como rascunho, nunca como documento emitido.
9. Status obrigatório para documentos gerados por IA:
   - draft_ai → em_revisao → aprovado_tecnico → emitido
10. Toda ação da IA deve gerar log/auditoria.
11. O operador humano e/ou responsável técnico sempre valida documentos e decisões técnicas.
12. Em caso de dúvida, a IA deve propor e pedir confirmação, não executar.

ESTADO ATUAL DO PROJETO

O antigo admin.html era monolítico e causava estouro de contexto no OpenCode/Antigravity.

A arquitetura foi refatorada para App Shell em Vanilla JS.

O admin.html mantém:
- layout base;
- sidebar;
- header;
- scripts principais.

As views foram extraídas para:
- src/admin/views/dashboard.html
- src/admin/views/cadastros.html
- src/admin/views/fechamentos.html
- src/admin/views/sso.html
- src/admin/views/documentos.html

A navegação carrega views via fetch dentro de:

- #app-root

O Copiloto IA foi separado do App Shell e deve ficar fora de:

- #app-root

Arquivo atual do painel do Copiloto:

- src/admin/copilot/adminCopilotPanel.js

Esse arquivo deve continuar pequeno e atuar principalmente como interface:
- botão IA;
- painel lateral;
- chat;
- input;
- mensagens;
- comandos locais simples;
- ponte futura com backend.

Não transformar adminCopilotPanel.js em arquivo monolítico.

ARQUITETURA DESEJADA DO COPILOTO IA

Camada 1 — Interface conversacional

Local:
- src/admin/copilot/adminCopilotPanel.js

Responsabilidade:
- renderizar painel;
- receber mensagens;
- exibir respostas;
- navegar localmente quando for comando simples;
- enviar ações futuras ao backend;
- não conter regra pesada de negócio.

Camada 2 — Interpretador

Responsabilidade:
- transformar texto do operador em intenção estruturada.

Exemplo:

{
  "intent": "create_worker",
  "confidence": 0.91,
  "entities": {
    "workerName": "João Silva",
    "companyName": "Alpha",
    "roleName": "Porteiro"
  }
}

No início, pode ser parser local simples.
Depois, pode usar modelo barato.

Camada 3 — Executor seguro

Responsabilidade:
- executar apenas ações registradas no Action Registry;
- validar entrada;
- checar permissão;
- gerar preview;
- pedir confirmação;
- executar handler autorizado;
- auditar resultado.

Camada 4 — Conhecimento SST

Responsabilidade:
- base técnica interna da AFA;
- riscos por função;
- medidas preventivas;
- textos padrão;
- checklists NR-1, NR-7 e LTCAT;
- regras internas;
- modelos documentais.

ACTION REGISTRY

O verdadeiro pulo do gato é criar um Action Registry.

A IA não inventa ações.
A IA escolhe uma ação permitida.

Exemplos de ações futuras:

- openCompany
- findCompany
- listPendingCompanies
- getCompanyOperationalStatus
- createWorker
- updateWorker
- proposeCreateWorker
- findRole
- createRole
- linkWorkerToRole
- createTask
- proposeCreateTask
- validateCompanyBeforePgr
- createRiskInventoryItem
- createActionPlanItem
- generatePgrDraft
- generatePcmsoDraft
- generateLtcatDraft
- auditLog

Cada ação deve ter:

- name
- description
- inputSchema
- risk
- requiredPermission
- requiresConfirmation
- handler
- audit

Níveis de risco:

- low: consulta/navegação, sem alteração de dados;
- medium: criação/edição simples com confirmação;
- high: documentos técnicos, alteração sensível ou impacto operacional relevante;
- critical: exclusão, emissão oficial, alteração em massa ou ação irreversível.

FASES DO COPILOTO IA

FASE 1 — IA NAVEGADORA LOCAL

Objetivo:
Permitir ao operador navegar pelo Admin usando linguagem natural simples.

Status:
Já foi implementada no arquivo:

- src/admin/copilot/adminCopilotPanel.js

Comandos esperados:
- “abrir empresas”
- “mostrar trabalhadores”
- “abrir ASOs”
- “ir para mensageria/eSocial”
- “abrir PGR”
- “abrir PCMSO”
- “abrir LTCAT”
- “abrir dashboard”

Regras:
- sem backend;
- sem API de IA;
- sem tools/function calling;
- sem SQL;
- sem alteração de dados;
- apenas navegação local.

FASE 2 — IA CONSULTORA OPERACIONAL BÁSICA

Objetivo:
Responder consultas simples usando informações visíveis no front-end, sem banco ainda.

Status:
Foi iniciada/local.

Exemplos:
- “ajuda”
- “o que você faz?”
- “onde estou?”
- “status da tela”
- “mostre pendências”
- “empresas críticas”
- “ASOs vencidos”
- “PGR vencido”
- “você pode cadastrar?”
- “você pode gerar PGR?”

Limitações:
- não consulta banco real;
- não consulta todas as empresas;
- só analisa informações visíveis na tela;
- deve dizer claramente quando não há backend conectado.

FASE 3 — IA EXECUTORA COM CONFIRMAÇÃO / FUNDAÇÃO SEGURA

Objetivo:
Criar a base segura para o Copiloto executar ações controladas.

Esta fase deve criar:

src/server/copilot/
  copilotTypes.ts ou .js
  actionRegistry.ts ou .js
  copilotExecutor.ts ou .js
  copilotAudit.ts ou .js
  copilotPermissions.ts ou .js
  actions/
    companyActions.ts ou .js
    workerActions.ts ou .js
    roleActions.ts ou .js
    taskActions.ts ou .js

Escolher TypeScript ou JavaScript conforme o padrão real do projeto.

Não forçar TypeScript se o backend atual estiver em JavaScript.

Entregáveis da Fase 3:

1. copilotTypes

Estruturas para:

CopilotActionRisk:
- low
- medium
- high
- critical

CopilotActionStatus:
- proposed
- awaiting_confirmation
- executed
- rejected
- failed

CopilotActionDefinition:
- name
- description
- risk
- requiresConfirmation
- requiredPermission
- inputSchema
- handler

CopilotActionRequest:
- actionName
- input
- requestedBy
- source
- confirmationToken opcional

CopilotActionResult:
- ok
- status
- message
- data opcional
- requiresConfirmation opcional
- confirmationToken opcional
- preview opcional
- error opcional

2. actionRegistry

Funções:
- registerAction(actionDefinition)
- getAction(actionName)
- listActions()
- hasAction(actionName)

Regras:
- impedir ação duplicada;
- manter registry central;
- não deixar a IA chamar função fora do registry.

3. copilotPermissions

Função:
- canRunCopilotAction(user, actionDefinition)

Regra inicial:
- sem usuário: negar;
- admin: permitir;
- se ação exigir permissão específica, checar permissão;
- não criar sistema complexo se o projeto ainda não tiver permissões maduras.

4. copilotAudit

Função:
- auditCopilotEvent(event)

Nesta fase:
- se ainda não houver tabela de auditoria, usar console.info estruturado;
- deixar comentário indicando onde conectar persistência depois.

Evento deve conter:
- timestamp;
- userId;
- actionName;
- status;
- input;
- message;
- risk;
- source.

Evitar salvar dados sensíveis em excesso.

5. copilotExecutor

Função principal:
- executeCopilotAction(request, context)

Fluxo:
1. localizar ação no registry;
2. validar existência;
3. checar permissão;
4. validar input conforme schema simples;
5. se requiresConfirmation for true e não houver confirmação válida:
   - retornar awaiting_confirmation;
   - retornar preview;
   - retornar confirmationToken;
   - não executar handler;
6. se confirmação for válida:
   - executar handler;
   - registrar auditoria;
   - retornar resultado;
7. em erro:
   - registrar auditoria de falha;
   - retornar resposta segura.

6. Ações iniciais

companyActions:
- findCompany
  - risco low;
  - sem confirmação;
  - input: companyName;
  - pode retornar mock seguro ou serviço existente;
  - não executar SQL direto.

- getCompanyOperationalStatus
  - risco low;
  - sem confirmação;
  - input: companyId ou companyName;
  - se não houver serviço pronto, retornar integração pendente.

workerActions:
- proposeCreateWorker
  - risco medium;
  - exige confirmação;
  - input: companyId/companyName, workerName, cpf opcional, roleName opcional;
  - nesta fase pode apenas retornar preview;
  - não gravar no banco se não houver serviço seguro existente.

roleActions:
- findRole
  - risco low;
  - sem confirmação;
  - input: roleName;
  - retorno mock ou serviço existente;
  - sem SQL direto.

taskActions:
- proposeCreateTask
  - risco medium;
  - exige confirmação;
  - input: title, companyId/companyName opcional, dueDate opcional, priority opcional;
  - retornar preview;
  - não gravar no banco se não houver serviço seguro existente.

Critério de aceite da Fase 3:
- Action Registry funcional;
- Executor central;
- Permissões básicas;
- Auditoria estrutural;
- Tipos/estruturas;
- ações registráveis:
  - findCompany;
  - getCompanyOperationalStatus;
  - proposeCreateWorker;
  - findRole;
  - proposeCreateTask.
- ações low risk executam sem confirmação;
- ações medium risk retornam awaiting_confirmation antes de executar.

FASE 4 — IA TÉCNICA SST

Objetivo:
Permitir que a IA ajude em processos técnicos de SST, sempre com revisão humana.

Capacidades:
- criar GHE;
- vincular trabalhador a GHE;
- criar item de inventário de riscos;
- vincular risco à função/GHE;
- criar plano de ação;
- validar matriz de risco;
- apontar inconsistências técnicas.

Matriz de risco obrigatória do projeto:
- matriz 3x3 por soma, não multiplicação;
- probabilidade: 1, 2 ou 3;
- severidade: 1, 2 ou 3;
- score = probabilidade + severidade.

Mapeamento inicial:
- 2–3 = baixo;
- 4 = moderado;
- 5 = alto;
- 6 = crítico.

Regras:
- IA propõe;
- responsável técnico valida;
- nada técnico crítico deve ser aprovado automaticamente.

FASE 5 — IA DOCUMENTAL SST

Objetivo:
Gerar rascunhos técnicos, nunca documentos finais automáticos.

Documentos:
- PGR;
- PCMSO;
- LTCAT;
- inventário;
- plano de ação;
- revisão de inconsistências;
- checklists.

Status obrigatório:
- draft_ai;
- em_revisao;
- aprovado_tecnico;
- emitido.

Regra:
Documento gerado por IA sempre começa como draft_ai.

A IA nunca deve emitir documento oficial sozinha.

FASE 6 — IA GERENTE OPERACIONAL

Objetivo:
Transformar o Copiloto em gerente operacional assistente.

Perguntas finais desejadas:
- “O que preciso resolver hoje?”
- “Priorize minha fila.”
- “Resolva comigo as pendências da empresa X.”
- “Mostre empresas críticas.”
- “Prepare as tarefas de hoje.”
- “Comece pela primeira.”

Critérios de priorização:
- vencimento;
- risco;
- impacto;
- facilidade de resolução;
- pendências bloqueantes;
- criticidade do cliente/parceiro.

Fluxo ideal:
1. operador pergunta o que resolver;
2. IA prioriza;
3. operador escolhe ou manda começar;
4. IA abre empresa;
5. IA explica pendências;
6. IA propõe correções;
7. ações simples pedem confirmação;
8. IA cria tarefas;
9. IA prepara rascunhos;
10. IA registra auditoria;
11. IA mostra próximo item.

ESTRATÉGIA DE MODELOS BARATOS

Não usar modelo caro para tudo.

Arquitetura recomendada:

Modelo barato/nano:
- classificar intenção;
- abrir tela;
- responder comando simples;
- extrair entidades simples;
- rotear ação.

Modelo mini:
- cadastro assistido;
- validação de campos;
- resumos;
- diagnóstico operacional;
- transformar texto em JSON estruturado.

Modelo forte, só quando necessário:
- gerar minuta de PGR;
- revisar LTCAT;
- comparar documentos;
- raciocínio técnico mais complexo;
- explicar inconsistências técnicas.

Estratégias de economia:
- prompt pequeno;
- não enviar HTML inteiro;
- não enviar arquivos inteiros;
- contexto mínimo por ação;
- cache de instruções fixas;
- roteamento por tipo de tarefa;
- templates documentais;
- RAG interno com base técnica AFA;
- gerar blocos de documentos, não documentos enormes do zero.

REGRAS PARA TRABALHAR NO CÓDIGO

1. Não editar arquivos gigantes.
2. Não recriar telas do zero.
3. Não transformar adminCopilotPanel.js em monolito.
4. Preferir módulos pequenos.
5. Fazer uma etapa por vez.
6. Antes de editar, inspecionar o arquivo alvo.
7. Manter compatibilidade com a navegação existente.
8. Não alterar admin.html salvo necessidade explícita.
9. Não excluir arquivos .md.
10. Usar arquivos .md apenas como referência.
11. Não alterar package.json/configs sem necessidade real.
12. Ao final de cada etapa, informar:
    - arquivos criados;
    - arquivos alterados;
    - funções criadas;
    - limitações;
    - como testar.

PRÓXIMA ETAPA RECOMENDADA AGORA

Implementar a Fase 3 estrutural.

Não conectar API externa de IA ainda.
Não fazer CRUD real ainda se não houver serviço seguro existente.
Criar primeiro:
- Action Registry;
- Executor;
- Permissões;
- Auditoria;
- ações iniciais com mocks seguros ou 
serviços existentes.
Depois disso, avançar para:
- integração controlada do painel com o executor;
- confirmação visual no chat;
- ações reais de cadastro;
- consultas reais ao backend;
- IA barata para interpretar linguagem natural em JSON estruturado.