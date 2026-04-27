# Plataforma AFA SST Portal

## 1. Visão geral

A Plataforma AFA SST Portal é um sistema web desenvolvido para apoiar a comunicação e a operação entre a AFA, seus clientes, parceiros e trabalhadores.

A plataforma centraliza processos relacionados à Segurança e Saúde no Trabalho (SST), permitindo que clientes e parceiros enviem dados, importem cadastros, anexem documentos, acompanhem pendências e visualizem informações autorizadas. O operador admin da AFA pode visualizar tudo, validar arquivos, organizar cadastros, acompanhar serviços, elaborar programas de SST e liberar documentos ou retornos.

A plataforma também prevê acesso para trabalhadores que precisam realizar treinamentos de SST, acessar conteúdos, utilizar player de aulas e consultar certificados quando aplicável.

---

## 2. Objetivo do projeto

O objetivo da Plataforma AFA é reduzir comunicação dispersa por e-mail, WhatsApp e planilhas, criando um portal único para:

1. Clientes enviarem documentos e dados.
2. Parceiros acompanharem suas carteiras de clientes.
3. Trabalhadores acessarem treinamentos.
4. AFA controlar pendências, documentos, vencimentos e serviços SST.
5. AFA elaborar e gerenciar PGR, PCMSO, LTCAT, eventos de SST, treinamentos, plano de ação do PGR e controle de ASO.
6. AFA manter rastreabilidade das ações, arquivos e importações.

---

## 3. Perfis de usuário

A plataforma considera quatro perfis principais.

### 3.1 Admin AFA

Usuário interno da AFA. Possui visão ampla da plataforma.

Pode:

1. Visualizar todos os clientes.
2. Visualizar todos os parceiros.
3. Visualizar trabalhadores.
4. Receber e validar arquivos.
5. Importar dados.
6. Gerenciar serviços SST.
7. Elaborar programas e documentos técnicos.
8. Controlar vencimentos.
9. Criar pendências.
10. Liberar documentos para cliente/parceiro.
11. Consultar dashboards e indicadores.

### 3.2 Cliente

Empresa atendida pela AFA.

Pode, conforme regra definida:

1. Acessar área própria.
2. Enviar documentos.
3. Importar cadastros.
4. Acompanhar pendências.
5. Ver status de serviços.
6. Consultar documentos liberados.
7. Acompanhar treinamentos e trabalhadores vinculados.

### 3.3 Parceiro

Parceiro da AFA, geralmente contador, escritório contábil, administradora de condomínios, administrador, representante ou consultor que indica sua carteira de clientes para a AFA.

Pode, conforme regra definida:

1. Acessar carteira vinculada.
2. Importar documentos e cadastros dos clientes vinculados.
3. Acompanhar pendências.
4. Consultar status de serviços SST.
5. Apoiar a comunicação entre cliente e AFA.

### 3.4 Trabalhador

Usuário vinculado a uma empresa cliente que precisa acessar treinamentos de SST.

Pode:

1. Acessar treinamentos liberados.
2. Assistir conteúdos no player.
3. Registrar progresso.
4. Consultar certificados próprios, quando aplicável.

---

## 4. Escopo funcional principal

A plataforma deve evoluir para contemplar:

1. Login e controle de sessão.
2. Separação de perfis e permissões.
3. Cadastro de clientes.
4. Cadastro de parceiros.
5. Vínculo cliente-parceiro.
6. Cadastro/importação de trabalhadores.
7. Upload e validação de arquivos.
8. Gestão de documentos SST.
9. Gestão de serviços SST.
10. PGR.
11. PCMSO.
12. LTCAT.
13. Eventos de SST.
14. Treinamentos de SST.
15. Plano de ação do PGR.
16. Controle de vencimento de ASO.
17. Pendências e comunicação.
18. Dashboards e indicadores.
19. Auditoria e rastreabilidade.
20. Automação futura de processos operacionais.

---

## 5. Stack técnica

A estrutura atual do projeto indica uso de:

1. Vite.
2. JavaScript.
3. HTML/CSS.
4. Tailwind CSS.
5. Supabase.
6. Supabase Auth.
7. Supabase Database.
8. Supabase Storage.
9. Possíveis Supabase Edge Functions.

---

## 6. Estrutura observada do projeto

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

---

## 7. Documentação principal

Antes de alterar o projeto, leia os arquivos de documentação.

```txt
AGENTS.md
PLATAFORMA_AFA_SPEC.md
ROADMAP.md
BUILD.md
SUPABASE_SCHEMA.md
SECURITY.md
README.md
```

### 7.1 `AGENTS.md`

Regras para agentes de IA e desenvolvedores. Define como trabalhar no projeto sem quebrar segurança, autenticação, Supabase ou estrutura.

### 7.2 `PLATAFORMA_AFA_SPEC.md`

Documento mestre do produto. Explica finalidade, usuários, módulos, regras de negócio e visão funcional.

### 7.3 `ROADMAP.md`

Plano de evolução da plataforma até a conclusão. Organiza fases, prioridades e critérios de pronto.

### 7.4 `BUILD.md`

Instruções para instalação, execução local, build, preview, deploy, ambiente, Vite, Tailwind e Supabase.

### 7.5 `SUPABASE_SCHEMA.md`

Documentação da modelagem esperada no Supabase: tabelas, relacionamentos, RLS, storage, views, auditoria e importações.

### 7.6 `SECURITY.md`

Diretrizes de segurança para perfis, dados sensíveis, uploads, RLS, service role, frontend guards, produção e incidentes.

---

## 8. Como rodar o projeto localmente

### 8.1 Instalar dependências

```bash
npm install
```

### 8.2 Configurar variáveis de ambiente

Criar ou revisar o arquivo `.env` local com:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Não usar `service_role` no frontend.

### 8.3 Rodar em desenvolvimento

```bash
npm run dev
```

O Vite normalmente abrirá em:

```txt
http://localhost:5173/
```

### 8.4 Build de produção

```bash
npm run build
```

### 8.5 Preview do build

```bash
npm run preview
```

Se o script `preview` não existir, verificar `BUILD.md` antes de alterar `package.json`.

---

## 9. Páginas principais

Páginas HTML observadas na raiz:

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

Regra recomendada:

Esses arquivos devem ser entradas leves. A lógica principal deve ficar em `src/`.

Evitar colocar lógica complexa diretamente em HTML.

---

## 10. Organização recomendada do código

```txt
src/
├── admin/
│   ├── main.js
│   ├── dashboard.js
│   ├── clientes.js
│   ├── parceiros.js
│   ├── documentos.js
│   └── servicos.js
├── auth/
│   ├── login.js
│   ├── logout.js
│   ├── session.js
│   └── guards.js
├── client/
│   ├── main.js
│   ├── documentos.js
│   ├── importacoes.js
│   └── pendencias.js
├── parceiro/
│   ├── main.js
│   ├── clientes.js
│   ├── documentos.js
│   └── pendencias.js
├── shared/
│   ├── supabaseClient.js
│   ├── permissions.js
│   ├── constants.js
│   ├── formatters.js
│   └── errors.js
├── assets/
└── style.css
```

A estrutura real deve ser conferida antes de criar ou renomear arquivos.

---

## 11. Supabase

O Supabase é o núcleo da plataforma.

Deve ser usado para:

1. Autenticação.
2. Banco de dados.
3. Storage.
4. Policies RLS.
5. Views de dashboard.
6. Possíveis Edge Functions.

### 11.1 Regras essenciais

1. Centralizar inicialização do Supabase.
2. Não duplicar cliente Supabase em vários arquivos.
3. Não usar service role no frontend.
4. Aplicar RLS em tabelas sensíveis.
5. Proteger arquivos no storage.
6. Não confiar apenas no frontend para permissões.

---

## 12. Segurança

A plataforma lida com dados sensíveis de empresas, trabalhadores e documentos de SST.

Regras essenciais:

1. `.env` não deve ser versionado.
2. `service_role` nunca deve ir para o navegador.
3. Admin, cliente, parceiro e trabalhador devem ter permissões separadas.
4. Cliente não pode acessar outro cliente.
5. Parceiro não pode acessar carteira de outro parceiro.
6. Trabalhador não pode acessar dados de outro trabalhador.
7. Documentos não liberados não devem aparecer para cliente/parceiro.
8. Uploads devem ser vinculados ao cliente correto.
9. Ações críticas devem ser auditáveis.
10. Consultar `SECURITY.md` antes de mexer em autenticação, RLS ou storage.

---

## 13. Fluxo operacional esperado

Fluxo simplificado:

1. Cliente ou parceiro acessa a plataforma.
2. Cliente ou parceiro envia arquivos, planilhas ou cadastros.
3. AFA recebe e valida os dados.
4. AFA cria ou atualiza serviços SST.
5. AFA elabora ou acompanha PGR, PCMSO, LTCAT, eventos SST, treinamentos, ASO e plano de ação.
6. AFA solicita correções quando necessário.
7. Cliente/parceiro acompanha pendências.
8. Trabalhador acessa treinamentos quando liberado.
9. Documentos finais são liberados conforme regra.
10. Dashboards exibem status, pendências e vencimentos.

---

## 14. Serviços SST centrais

A plataforma deve considerar como serviços centrais:

1. PGR — Programa de Gerenciamento de Riscos.
2. PCMSO — Programa de Controle Médico de Saúde Ocupacional.
3. LTCAT — Laudo Técnico das Condições Ambientais do Trabalho.
4. Eventos de SST ao eSocial.
5. Treinamentos de SST.
6. Plano de ação do PGR.
7. Controle de vencimento de ASO.
8. Documentos e laudos complementares.
9. Consultorias e acompanhamentos.

---

## 15. Testes mínimos manuais

Antes de considerar uma alteração concluída, testar conforme impacto.

### 15.1 Login

```txt
[ ] login.html carrega
[ ] usuário válido entra
[ ] usuário inválido recebe erro
[ ] sessão é reconhecida
[ ] logout funciona
```

### 15.2 Admin

```txt
[ ] admin.html carrega
[ ] admin acessa área correta
[ ] admin visualiza dados esperados
[ ] dashboard não quebra sem dados
```

### 15.3 Parceiro

```txt
[ ] parceiro.html carrega
[ ] parceiro acessa apenas carteira própria
[ ] parceiro não acessa cliente de outro parceiro
[ ] upload/importação funciona, se implementado
```

### 15.4 Cliente

```txt
[ ] cliente.html carrega
[ ] cliente acessa apenas dados próprios
[ ] cliente envia documentos, se implementado
[ ] cliente vê pendências próprias
```

### 15.5 Trabalhador/EAD

```txt
[ ] ead.html carrega
[ ] player.html carrega
[ ] trabalhador acessa apenas treinamento liberado
[ ] progresso é salvo, se implementado
```

### 15.6 Build

```txt
[ ] npm run build executa sem erro
[ ] npm run preview funciona
[ ] console do navegador sem erro crítico
```

---

## 16. Comandos principais

```bash
npm install
npm run dev
npm run build
npm run preview
```

Consultar `package.json` para scripts reais disponíveis.

---

## 17. Regras para commits

Commits devem ser pequenos, objetivos e rastreáveis.

Exemplos:

```txt
refactor: centralize supabase client initialization
refactor: move parceiro page logic to src module
feat: add client document upload flow
feat: add partner portfolio dashboard
fix: prevent partner from accessing unrelated clients
chore: update project documentation
```

Evitar:

```txt
update
fix
final
changes
ajustes
```

---

## 18. O que não fazer sem autorização

Não executar sem aprovação explícita:

1. Apagar tabelas.
2. Apagar buckets.
3. Desabilitar RLS.
4. Usar service role no frontend.
5. Remover autenticação.
6. Fazer deploy em produção.
7. Instalar várias dependências novas.
8. Reescrever a arquitetura inteira.
9. Remover páginas HTML principais sem substituição funcional.
10. Alterar schema do banco sem explicar impacto.
11. Expor `.env`.
12. Tornar públicos documentos sensíveis.

---

## 19. Status atual recomendado

A plataforma está em fase de organização técnica e consolidação da base.

Prioridades imediatas:

1. Garantir documentação base.
2. Centralizar Supabase.
3. Centralizar autenticação.
4. Proteger rotas por perfil.
5. Modularizar HTMLs restantes.
6. Mapear schema real do Supabase.
7. Validar RLS.
8. Implementar fluxo inicial admin-cliente-parceiro.
9. Implementar importação/upload controlado.
10. Construir serviços SST principais.

---

## 20. Diretriz final

A Plataforma AFA deve ser tratada como um produto operacional real de SST.

O desenvolvimento deve priorizar segurança, clareza, rastreabilidade e continuidade. A plataforma deve crescer em camadas, começando por autenticação, permissões, dados e fluxos essenciais antes de avançar para dashboards, automações e inteligência operacional.

