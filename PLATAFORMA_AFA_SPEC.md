# PLATAFORMA_AFA_SPEC.md

## 1. Finalidade deste documento

Este documento define a visão funcional, operacional e técnica da Plataforma AFA.

Ele deve servir como referência central para desenvolvedores, agentes de IA, gestores, operadores internos e futuros responsáveis técnicos do sistema.

A Plataforma AFA não deve ser tratada como um conjunto isolado de páginas HTML. Ela deve ser construída como um produto digital de gestão e comunicação em Segurança e Saúde no Trabalho (SST), integrando a AFA, seus clientes, seus parceiros e os trabalhadores que precisam acessar treinamentos.

---

## 2. Visão geral da plataforma

A Plataforma AFA é um portal web para comunicação, gestão documental, gestão operacional e apoio à execução de serviços de SST.

Ela conecta quatro públicos principais:

1. AFA, por meio do operador/admin interno.
2. Clientes da AFA, normalmente empresas contratantes.
3. Parceiros da AFA, comerciais ou operacionais.
4. Trabalhadores vinculados aos clientes, especialmente para acesso a treinamentos, EAD, conteúdos e registros.

A plataforma deve permitir que clientes e parceiros consultem informações, importem arquivos, enviem cadastros e acompanhem demandas. O operador administrativo da AFA deve visualizar tudo, validar informações recebidas, importar dados, elaborar programas de SST, acompanhar pendências e gerir a operação.

---

## 3. Objetivo estratégico

O objetivo estratégico da Plataforma AFA é reduzir a dependência de comunicação fragmentada por e-mail, WhatsApp, planilhas e arquivos soltos, criando um ambiente centralizado para:

1. Receber documentos e cadastros de clientes e parceiros.
2. Organizar informações de empresas, unidades, trabalhadores e serviços.
3. Apoiar a elaboração de programas e documentos de SST.
4. Controlar pendências, vencimentos e status operacionais.
5. Disponibilizar treinamentos para trabalhadores.
6. Facilitar a comunicação entre AFA, clientes e parceiros.
7. Dar visibilidade gerencial ao operador admin da AFA.
8. Criar base estruturada para automações futuras.

---

## 4. Natureza do produto

A plataforma deve nascer como um portal operacional da AFA com múltiplos perfis de acesso.

Ela não é apenas um sistema interno, porque clientes, parceiros e trabalhadores terão acesso. Também não deve ser tratada inicialmente como SaaS genérico aberto para qualquer empresa externa contratar e configurar sozinha.

A abordagem correta é:

> Plataforma própria da AFA, multiusuário, com áreas restritas para clientes, parceiros e trabalhadores, podendo evoluir futuramente para modelo SaaS ou white-label se houver decisão estratégica.

Essa definição impacta diretamente autenticação, banco de dados, permissões, interface e arquitetura.

---

## 5. Perfis de usuário

## 5.1 Admin AFA

Usuário interno da AFA. É o perfil com maior nível de acesso.

Responsabilidades principais:

1. Visualizar todos os clientes.
2. Visualizar todos os parceiros.
3. Visualizar todos os trabalhadores cadastrados.
4. Receber e analisar arquivos enviados por clientes e parceiros.
5. Importar cadastros e arquivos.
6. Elaborar programas de SST.
7. Acompanhar status de documentos e serviços.
8. Corrigir, validar ou complementar dados importados.
9. Gerenciar permissões e vínculos.
10. Acompanhar dashboards e indicadores.

O admin deve conseguir enxergar a operação completa da AFA.

---

## 5.2 Cliente

Cliente é a empresa contratante dos serviços da AFA.

O cliente deve acessar uma área própria para consultar informações, enviar documentos, importar cadastros e acompanhar solicitações.

Possíveis permissões do cliente:

1. Visualizar dados da própria empresa.
2. Visualizar unidades/estabelecimentos vinculados.
3. Importar trabalhadores.
4. Importar documentos solicitados pela AFA.
5. Acompanhar pendências.
6. Visualizar programas/documentos SST liberados pela AFA.
7. Visualizar treinamentos disponíveis para seus trabalhadores.
8. Consultar status de serviços contratados.
9. Responder solicitações da AFA.
10. Atualizar dados cadastrais permitidos.

Restrições:

1. Cliente não pode ver dados de outros clientes.
2. Cliente não pode acessar documentos internos da AFA.
3. Cliente não pode alterar validações técnicas feitas pela AFA.
4. Cliente não pode acessar dados de parceiros sem autorização.

---

## 5.3 Parceiro

Parceiro é um usuário externo vinculado à AFA. Na realidade operacional da plataforma, os parceiros serão principalmente contadores, escritórios contábeis, administradoras de condomínios, administradores, consultores comerciais ou outros agentes que indicam suas carteiras de clientes para a AFA executar a gestão de SST.

O parceiro pode atuar como origem comercial, ponto de apoio administrativo e canal de comunicação entre a AFA e as empresas indicadas. Ele não substitui a responsabilidade técnica da AFA, salvo se houver contrato ou regra formal específica.

Finalidade do parceiro na plataforma:

1. Indicar empresas/clientes para a AFA.
2. Acompanhar a carteira de clientes vinculada a ele.
3. Enviar ou importar documentos e cadastros dos clientes vinculados.
4. Acompanhar pendências operacionais dos clientes indicados.
5. Acompanhar status de serviços SST executados pela AFA.
6. Facilitar a comunicação entre AFA e cliente.
7. Apoiar a coleta de informações necessárias para PGR, PCMSO, LTCAT, eventos de SST, treinamentos e demais serviços contratados.

Possíveis permissões do parceiro:

1. Visualizar clientes vinculados a ele.
2. Cadastrar leads ou empresas, se permitido pela AFA.
3. Importar documentos de clientes vinculados.
4. Importar cadastros operacionais autorizados.
5. Importar ou complementar informações de trabalhadores, quando permitido.
6. Acompanhar pendências dos clientes vinculados.
7. Visualizar status de PGR, PCMSO, LTCAT, treinamentos, eventos de SST, plano de ação e ASO dos clientes vinculados.
8. Enviar arquivos para análise da AFA.
9. Comunicar-se com o operador admin da AFA.
10. Acompanhar retorno de documentos e programas.
11. Visualizar indicadores limitados à sua carteira.

Restrições:

1. Parceiro não pode ver todos os clientes da AFA.
2. Parceiro não pode ver clientes vinculados a outro parceiro.
3. Parceiro não pode aprovar tecnicamente documentos em nome da AFA, salvo regra explícita.
4. Parceiro não pode acessar configurações administrativas globais.
5. Parceiro não pode alterar programas SST finalizados ou validados pela AFA.
6. Parceiro não pode liberar documentos técnicos ao cliente sem autorização da AFA.
7. Parceiro não pode acessar dados de trabalhadores de empresas fora da sua carteira vinculada.

---

## 5.4 Trabalhador

Trabalhador é a pessoa física vinculada a uma empresa cliente que precisa acessar treinamentos, conteúdos, certificados, vídeos, avaliações ou registros relacionados a SST.

Possíveis permissões do trabalhador:

1. Acessar treinamentos disponíveis.
2. Assistir aulas ou conteúdos.
3. Realizar avaliações, se existirem.
4. Visualizar seu progresso.
5. Emitir ou acessar certificado, se permitido.
6. Confirmar participação em treinamento.
7. Atualizar dados pessoais mínimos, se autorizado.

Restrições:

1. Trabalhador não deve acessar documentos administrativos da empresa.
2. Trabalhador não deve acessar dados de outros trabalhadores.
3. Trabalhador não deve acessar área de cliente, parceiro ou admin.
4. Trabalhador deve visualizar apenas treinamentos liberados para ele ou para sua empresa.

---

## 6. Áreas principais da plataforma

## 6.1 Área pública

Arquivos relacionados:

```txt
index.html
login.html
template.html
```

Finalidade:

1. Apresentar entrada da plataforma.
2. Permitir login.
3. Redirecionar usuário conforme perfil.
4. Exibir mensagens públicas básicas, se necessário.

A área pública não deve conter dados sensíveis.

---

## 6.2 Área Admin AFA

Arquivo atual provável:

```txt
admin.html
src/admin/
```

Finalidade:

1. Gestão global da operação.
2. Visualização completa de clientes, parceiros e trabalhadores.
3. Recebimento e validação de arquivos.
4. Importação e tratamento de cadastros.
5. Elaboração ou acompanhamento de programas SST.
6. Dashboards e indicadores.
7. Gestão de serviços.
8. Gestão de documentos.
9. Controle de pendências.
10. Configurações internas.

O admin deve ser o centro operacional da plataforma.

---

## 6.3 Área Cliente

Arquivo atual provável:

```txt
cliente.html
src/client/
```

Finalidade:

1. Comunicação entre cliente e AFA.
2. Envio de arquivos solicitados.
3. Importação de cadastros.
4. Acompanhamento de pendências.
5. Consulta de documentos liberados.
6. Consulta de serviços contratados.
7. Gestão ou consulta de trabalhadores vinculados.
8. Acompanhamento de treinamentos.

O cliente deve ver apenas dados da própria empresa e de suas unidades.

---

## 6.4 Área Parceiro

Arquivo atual provável:

```txt
parceiro.html
src/parceiro/
```

Finalidade:

1. Comunicação entre parceiro e AFA.
2. Acompanhamento de clientes vinculados.
3. Importação de arquivos e cadastros permitidos.
4. Envio de documentos.
5. Acompanhamento de pendências.
6. Visualização de status de serviços.
7. Apoio à operação comercial ou técnica.

O parceiro deve ver apenas informações autorizadas.

---

## 6.5 Área EAD/Treinamentos

Arquivos atuais prováveis:

```txt
ead.html
player.html
src/client/
src/shared/
```

Finalidade:

1. Listar treinamentos disponíveis.
2. Permitir acesso a conteúdos.
3. Exibir player de aula, vídeo ou material.
4. Registrar progresso.
5. Registrar conclusão.
6. Disponibilizar certificado, se aplicável.

Essa área pode ser acessada por trabalhadores, clientes, parceiros ou admins, conforme regra de negócio.

---

## 7. Módulos funcionais

## 7.1 Autenticação e sessão

Responsável por login, logout, sessão ativa e redirecionamento por perfil.

Requisitos:

1. Login seguro.
2. Controle de sessão.
3. Redirecionamento conforme perfil.
4. Proteção de rotas.
5. Tratamento de erro de autenticação.
6. Logout funcional.
7. Impedir acesso não autorizado por URL direta.

---

## 7.2 Gestão de usuários e perfis

Responsável por classificar usuários em admin, cliente, parceiro ou trabalhador.

Requisitos:

1. Usuário pode ter um ou mais vínculos, se necessário.
2. Perfil deve ser validado no banco.
3. Permissão não deve depender apenas do frontend.
4. Deve haver vínculo entre usuário e entidade operacional.

Exemplos de vínculos:

```txt
usuário admin -> AFA
usuário cliente -> empresa cliente
usuário parceiro -> parceiro
usuário trabalhador -> trabalhador/empresa
```

---

## 7.3 Gestão de clientes

Responsável por empresas contratantes da AFA.

Campos esperados:

1. Razão social.
2. Nome fantasia.
3. CNPJ.
4. CNAE.
5. Grau de risco, se aplicável.
6. Endereço.
7. Unidades.
8. Responsáveis.
9. Status.
10. Parceiro vinculado, se houver.
11. Serviços contratados.
12. Datas relevantes.

---

## 7.4 Gestão de parceiros

Responsável por cadastro e controle de parceiros.

Campos esperados:

1. Nome ou razão social.
2. CPF/CNPJ.
3. Tipo de parceiro.
4. E-mail.
5. Telefone.
6. Clientes vinculados.
7. Status.
8. Permissões.
9. Observações.
10. Histórico de relacionamento.

---

## 7.5 Gestão de trabalhadores

Responsável pelos trabalhadores vinculados aos clientes.

Campos esperados:

1. Nome.
2. CPF.
3. Data de nascimento, se necessário.
4. Empresa vinculada.
5. Unidade.
6. Cargo.
7. CBO.
8. Setor.
9. Função.
10. Status.
11. Treinamentos exigidos.
12. Treinamentos concluídos.

O arquivo `insert_cbo.sql` indica que CBO é relevante para a base da plataforma.

---

## 7.6 Gestão de serviços SST

Responsável por serviços oferecidos, contratados, executados ou acompanhados pela AFA.

O arquivo `insert_servicos...` indica que há ou haverá carga de serviços no Supabase. A lista final deve ser validada pela operação da AFA, mas a plataforma deve nascer preparada para controlar os principais serviços de SST que fazem parte da realidade informada.

Serviços e obrigações centrais:

1. PGR — Programa de Gerenciamento de Riscos.
2. PCMSO — Programa de Controle Médico de Saúde Ocupacional.
3. LTCAT — Laudo Técnico das Condições Ambientais do Trabalho.
4. Envio e gestão dos eventos de SST ao eSocial.
5. Treinamentos de SST.
6. Plano de ação do PGR.
7. Controle de vencimento de ASO.
8. Gestão de documentos ocupacionais.
9. Controle de pendências de documentação.
10. Consultorias e acompanhamentos técnicos.
11. Laudos e programas complementares definidos pela AFA.

Campos conceituais esperados para serviços:

1. Cliente vinculado.
2. Unidade vinculada, se aplicável.
3. Parceiro vinculado, se houver.
4. Tipo de serviço.
5. Status do serviço.
6. Responsável interno AFA.
7. Data de solicitação.
8. Data prevista.
9. Data de conclusão.
10. Documentos necessários.
11. Arquivos recebidos.
12. Arquivos gerados.
13. Pendências associadas.
14. Observações internas.
15. Observações externas visíveis ao cliente/parceiro.

Status recomendados para serviços:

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

## 7.7 Gestão de documentos e arquivos

Responsável por documentos importados, recebidos, gerados, validados e disponibilizados.

Tipos de origem:

1. Arquivo enviado pelo cliente.
2. Arquivo enviado pelo parceiro.
3. Arquivo importado pelo admin AFA.
4. Arquivo gerado pela AFA.
5. Arquivo de treinamento/certificado.

Campos esperados:

1. Tipo de documento.
2. Empresa vinculada.
3. Trabalhador vinculado, se aplicável.
4. Parceiro vinculado, se aplicável.
5. Serviço vinculado, se aplicável.
6. Status.
7. Data de envio.
8. Data de validade.
9. Responsável pelo envio.
10. Responsável pela validação.
11. Observações.
12. Caminho no storage.

Status recomendados:

```txt
pendente
enviado
em_analise
aprovado
reprovado
valido
a_vencer
vencido
cancelado
substituido
```

---

## 7.8 Importação de dados

Clientes, parceiros e admins poderão importar informações.

Exemplos:

1. Lista de trabalhadores.
2. Cadastro de empresas/unidades.
3. Documentos solicitados.
4. Arquivos técnicos.
5. Planilhas de dados.
6. Evidências de treinamento.

Requisitos:

1. Toda importação deve registrar origem.
2. Toda importação deve registrar usuário responsável.
3. Dados importados devem passar por validação.
4. Erros de importação devem ser exibidos de forma clara.
5. O admin deve conseguir revisar dados recebidos.
6. Importações não devem sobrescrever dados críticos sem confirmação.

---

## 7.9 Elaboração e gestão de programas SST

O admin AFA deve poder elaborar, acompanhar, revisar, armazenar e liberar programas e documentos técnicos de SST com base nos dados recebidos de clientes e parceiros.

Programas e documentos centrais:

1. PGR.
2. PCMSO.
3. LTCAT.
4. Plano de ação do PGR.
5. Relatórios técnicos.
6. Inventários de riscos.
7. Documentos de apoio ao eSocial SST.
8. Controles relacionados a ASO.
9. Controles relacionados a treinamentos obrigatórios.
10. Outros documentos definidos pela AFA.

Fluxo conceitual esperado:

1. Cliente ou parceiro envia/importa dados e arquivos.
2. Plataforma registra origem, usuário, data e cliente relacionado.
3. Admin AFA revisa as informações recebidas.
4. Admin solicita correções, se necessário.
5. Admin elabora ou atualiza o programa/documento SST.
6. Documento final é armazenado na plataforma.
7. Documento pode ser liberado para cliente e/ou parceiro conforme regra.
8. Sistema mantém histórico de status, revisões e vencimentos.

Observação importante:

O sistema pode apoiar a elaboração, organização, automação e controle desses programas, mas decisões técnicas, legais e metodológicas de SST devem ser validadas por profissional habilitado e conforme legislação vigente.

---

## 7.10 Comunicação e pendências

A plataforma deve reduzir comunicação dispersa.

Funcionalidades esperadas:

1. Solicitação de documentos ao cliente.
2. Solicitação de correções.
3. Avisos de pendência.
4. Status de análise.
5. Comentários internos ou externos.
6. Histórico de interações.
7. Notificações futuras por e-mail ou painel.

---

## 7.11 Dashboards

O admin deve ter visão global. Cliente e parceiro devem ter visão limitada.

Indicadores possíveis para admin:

1. Clientes ativos.
2. Parceiros ativos.
3. Documentos pendentes.
4. Documentos enviados.
5. Documentos vencidos.
6. Documentos em análise.
7. Treinamentos pendentes.
8. Trabalhadores cadastrados.
9. Serviços em andamento.
10. Pendências por cliente.
11. PGR em elaboração.
12. PCMSO pendente ou vigente.
13. LTCAT pendente ou vigente.
14. Eventos de SST pendentes de envio.
15. Planos de ação do PGR com ações vencidas.
16. ASO vencido ou próximo do vencimento.
17. Clientes por parceiro.
18. Arquivos importados aguardando validação.

Indicadores possíveis para cliente:

1. Pendências da empresa.
2. Trabalhadores cadastrados.
3. Treinamentos pendentes.
4. Documentos enviados.
5. Documentos aprovados/reprovados.
6. Serviços contratados.

Indicadores possíveis para parceiro:

1. Clientes vinculados.
2. Pendências dos clientes vinculados.
3. Documentos enviados.
4. Status dos serviços relacionados.

---

## 8. Regras de permissão

## 8.1 Regra-mãe

Todo dado deve pertencer a uma entidade acessível por regra clara:

```txt
AFA -> vê tudo
Cliente -> vê apenas sua empresa/unidades/trabalhadores
Parceiro -> vê apenas clientes e dados vinculados
Trabalhador -> vê apenas seus próprios treinamentos/dados permitidos
```

---

## 8.2 Admin

Pode:

1. Ver tudo.
2. Importar tudo.
3. Validar arquivos.
4. Corrigir cadastros.
5. Liberar documentos.
6. Gerenciar serviços.
7. Gerenciar vínculos.
8. Elaborar programas.
9. Acessar dashboards globais.

---

## 8.3 Cliente

Pode:

1. Ver dados da própria empresa.
2. Enviar arquivos.
3. Importar trabalhadores.
4. Consultar status.
5. Ver documentos liberados.
6. Acompanhar pendências.
7. Ver treinamentos relacionados à empresa.

Não pode:

1. Ver outros clientes.
2. Ver dados globais.
3. Aprovar tecnicamente documentos.
4. Alterar regras da AFA.
5. Ver dados internos de parceiros.

---

## 8.4 Parceiro

Pode:

1. Ver clientes vinculados.
2. Enviar arquivos permitidos.
3. Importar cadastros permitidos.
4. Acompanhar pendências vinculadas.
5. Consultar status de serviços relacionados.

Não pode:

1. Ver todos os clientes.
2. Ver outros parceiros.
3. Ver dados internos globais da AFA.
4. Alterar permissões.
5. Acessar documentos sem vínculo.

---

## 8.5 Trabalhador

Pode:

1. Acessar treinamentos liberados.
2. Visualizar progresso.
3. Emitir certificado, se permitido.
4. Visualizar dados próprios mínimos.

Não pode:

1. Ver outros trabalhadores.
2. Ver documentos administrativos da empresa.
3. Ver dados de parceiros.
4. Ver área admin ou cliente.

---

## 9. Requisitos técnicos

## 9.1 Stack atual

A estrutura atual indica uso de:

1. HTML.
2. JavaScript.
3. Vite.
4. Tailwind CSS.
5. Supabase.
6. SQL versionado na pasta `supabase/`.
7. Possível estrutura modular em `src/`.

Essa stack deve ser preservada até decisão contrária.

---

## 9.2 Estrutura técnica desejada

```txt
src/
├── admin/
├── auth/
├── client/
├── parceiro/
├── shared/
├── assets/
└── style.css
```

Responsabilidades:

- `admin/`: lógica da área administrativa.
- `auth/`: login, sessão, logout e guards.
- `client/`: lógica da área cliente.
- `parceiro/`: lógica da área parceiro.
- `shared/`: Supabase, permissões, constantes, utilitários, formatação e componentes reutilizáveis.
- `assets/`: imagens, ícones e recursos estáticos.

---

## 9.3 Arquivos HTML da raiz

Arquivos HTML devem ser entradas de página, não centros de lógica.

```txt
admin.html
cliente.html
ead.html
index.html
login.html
parceiro.html
player.html
template.html
```

Cada HTML deve importar um módulo JS correspondente em `src/`.

Exemplos:

```txt
admin.html -> src/admin/main.js
cliente.html -> src/client/main.js
parceiro.html -> src/parceiro/main.js
login.html -> src/auth/login.js
ead.html -> src/client/ead.js ou src/ead/main.js
player.html -> src/player/main.js ou src/client/player.js
```

---

## 9.4 Supabase

Supabase deve ser usado para:

1. Autenticação.
2. Banco de dados.
3. Storage de arquivos.
4. Views para dashboards.
5. Functions, se necessário.
6. RLS para segurança por perfil.

A inicialização deve ser centralizada.

---

## 10. Modelo conceitual de dados

Este modelo é conceitual e deve ser refinado conforme o schema real.

Entidades principais:

```txt
usuarios
perfis
clientes
unidades
parceiros
trabalhadores
servicos
documentos
arquivos
importacoes
treinamentos
matriculas_treinamento
progresso_treinamento
certificados
pendencias
programas_sst
comentarios
notificacoes
```

Relacionamentos conceituais:

```txt
cliente possui unidades
cliente possui trabalhadores
cliente possui documentos
cliente contrata serviços
cliente pode estar vinculado a parceiro
parceiro pode ter vários clientes vinculados
trabalhador pertence a cliente/unidade
trabalhador pode ter treinamentos
admin acessa todos os registros
arquivo pode estar ligado a cliente, trabalhador, serviço, documento ou programa
programa_sst pertence a cliente e pode usar documentos/importações como insumo
```

---

## 11. Estados e status importantes

## 11.1 Status de cliente

```txt
ativo
inativo
em_implantacao
pendente_documentos
suspenso
cancelado
```

## 11.2 Status de parceiro

```txt
ativo
inativo
em_analise
suspenso
cancelado
```

## 11.3 Status de documento

```txt
pendente
enviado
em_analise
aprovado
reprovado
valido
a_vencer
vencido
substituido
cancelado
```

## 11.4 Status de serviço

```txt
solicitado
em_andamento
aguardando_cliente
aguardando_afa
concluido
cancelado
```

## 11.5 Status de treinamento

```txt
nao_iniciado
em_andamento
concluido
expirado
cancelado
```

---

## 12. Segurança e privacidade

A plataforma lidará com dados empresariais, documentos, trabalhadores e possíveis informações pessoais. Portanto, segurança deve ser requisito central.

Diretrizes:

1. Usar RLS no Supabase para tabelas sensíveis.
2. Não expor chaves privadas no frontend.
3. Não confiar apenas no frontend para controle de acesso.
4. Registrar usuário que envia arquivos.
5. Registrar usuário que valida arquivos.
6. Isolar dados por cliente, parceiro e trabalhador.
7. Evitar links públicos permanentes para documentos sensíveis.
8. Usar buckets privados quando necessário.
9. Implementar logs/auditoria para ações críticas.
10. Tratar LGPD como requisito relevante.

---

## 13. Requisitos de auditoria

Ações importantes devem registrar:

1. Quem fez.
2. Quando fez.
3. Qual entidade foi afetada.
4. Qual era o status anterior, se aplicável.
5. Qual passou a ser o novo status.
6. Origem da ação: admin, cliente, parceiro, trabalhador ou sistema.

Ações auditáveis:

1. Login.
2. Upload de arquivo.
3. Importação de cadastro.
4. Validação de documento.
5. Reprovação de documento.
6. Alteração de dados de empresa.
7. Alteração de dados de trabalhador.
8. Liberação de treinamento.
9. Emissão de certificado.
10. Geração ou liberação de programa SST.

---

## 14. Requisitos de importação

Importações são parte central da plataforma.

A plataforma deve aceitar futuramente importações de:

1. Trabalhadores.
2. Empresas/unidades.
3. Documentos.
4. Serviços.
5. Dados para programas SST.
6. Bases auxiliares, como CBO e serviços.

Cada importação deve ter:

1. Arquivo original.
2. Tipo de importação.
3. Usuário responsável.
4. Origem: admin, cliente ou parceiro.
5. Data/hora.
6. Resultado da validação.
7. Quantidade de registros lidos.
8. Quantidade de registros aceitos.
9. Quantidade de registros rejeitados.
10. Erros identificados.

---

## 15. Requisitos para programas SST

A plataforma deve apoiar o admin AFA na elaboração e organização de programas SST.

Possíveis funcionalidades:

1. Coletar dados de empresa.
2. Coletar dados de trabalhadores, cargos, CBO e setores.
3. Receber documentos de entrada.
4. Organizar evidências.
5. Controlar status do programa.
6. Gerar ou armazenar documento final.
7. Liberar documento para cliente.
8. Registrar histórico de revisões.

A geração automática de programas SST, caso exista no futuro, deve ser tratada com validação técnica humana.

---

## 16. Requisitos para treinamentos

A plataforma deve permitir acesso de trabalhadores a treinamentos.

Funcionalidades mínimas esperadas:

1. Login ou acesso controlado do trabalhador.
2. Lista de treinamentos disponíveis.
3. Player de conteúdo.
4. Registro de progresso.
5. Registro de conclusão.
6. Controle de certificado.
7. Associação do treinamento ao trabalhador e à empresa.
8. Controle de validade, se aplicável.

Funcionalidades futuras:

1. Avaliações.
2. Questões.
3. Nota mínima.
4. Tentativas.
5. Certificado automático.
6. Assinatura digital.
7. Trilha por cargo/função.

---

## 17. Requisitos de comunicação

A plataforma deve permitir comunicação estruturada entre AFA, clientes e parceiros.

Possíveis recursos:

1. Comentários em pendências.
2. Solicitações de documentos.
3. Histórico de mensagens por cliente.
4. Alertas no painel.
5. Notificações por e-mail, futuramente.
6. Status de atendimento.
7. Observações internas visíveis apenas para admin.
8. Observações externas visíveis para cliente/parceiro.

---

## 18. MVP recomendado

O MVP deve priorizar o que gera valor operacional imediato e reduz retrabalho.

### 18.1 MVP técnico

1. Login funcional.
2. Redirecionamento por perfil.
3. Guardas de rota por perfil.
4. Supabase centralizado.
5. Estrutura modular em `src/`.
6. Separação entre admin, cliente, parceiro e trabalhador.
7. Storage preparado para arquivos.
8. Build estável.

### 18.2 MVP funcional

1. Área admin AFA.
2. Área cliente.
3. Área parceiro.
4. Área básica do trabalhador para treinamentos.
5. Cadastro/visualização de clientes.
6. Cadastro/visualização de parceiros.
7. Vínculo cliente-parceiro.
8. Importação simples de trabalhadores.
9. Upload de documentos pelo cliente/parceiro.
10. Validação de documentos pelo admin.
11. Painel de pendências.
12. Controle inicial de PGR, PCMSO e LTCAT por cliente.
13. Controle inicial de treinamentos de SST por trabalhador/empresa.
14. Controle inicial de vencimento de ASO.
15. Registro de status de eventos de SST.
16. Registro de plano de ação do PGR.

---

## 19. Prioridades de desenvolvimento

Ordem sugerida:

1. Consolidar autenticação.
2. Consolidar permissões.
3. Centralizar Supabase.
4. Organizar páginas HTML como entradas leves.
5. Estruturar modelos de dados principais.
6. Criar fluxo de upload/importação.
7. Criar fluxo admin de validação.
8. Criar área cliente.
9. Criar área parceiro.
10. Criar área trabalhador/EAD.
11. Criar dashboards.
12. Evoluir programas SST.

---

## 20. Critérios de qualidade

Uma funcionalidade só deve ser considerada concluída quando:

1. Funciona no fluxo principal.
2. Trata erro básico.
3. Respeita permissões.
4. Não expõe dados indevidos.
5. Não duplica lógica já existente.
6. Não coloca segredo no frontend.
7. Funciona após `npm run build`.
8. É compreensível para manutenção futura.
9. Está alinhada ao perfil correto.
10. Não cria dívida técnica desnecessária.

---

## 21. Limitações e pontos a confirmar

Algumas definições ainda precisam ser confirmadas pela AFA:

1. Cliente poderá cadastrar usuários próprios?
2. Parceiro poderá cadastrar novos clientes diretamente?
3. Trabalhador acessará por senha, link mágico ou código?
4. Quais documentos SST entram na primeira versão?
5. Quais treinamentos entram na primeira versão?
6. A plataforma terá cobrança, contratos ou financeiro no MVP?
7. Haverá assinatura eletrônica de documentos?
8. Haverá geração automática de certificados?
9. Haverá integração com eSocial ou sistemas externos?
10. Haverá ambientes separados de homologação e produção?

---

## 22. Diretriz final

A Plataforma AFA deve ser construída como um ambiente central de relacionamento e operação SST.

Clientes e parceiros devem conseguir enviar, importar e acompanhar informações. Trabalhadores devem conseguir acessar treinamentos. O admin AFA deve controlar, validar, visualizar e operar tudo com segurança.

Toda decisão técnica deve proteger essa visão: uma plataforma organizada, segura, escalável e preparada para reduzir retrabalho operacional da AFA.

