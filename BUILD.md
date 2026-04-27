# BUILD.md

## 1. Finalidade deste arquivo

Este arquivo documenta como preparar, rodar, testar, compilar e publicar o projeto `afa_sst_portal` com segurança.

Ele deve ser usado por desenvolvedores, operadores técnicos e agentes de IA antes de alterar configurações, dependências, build, variáveis de ambiente, Supabase ou deploy.

A regra principal é: nenhuma alteração de build ou deploy deve ser feita no improviso.

---

## 2. Visão técnica do projeto

O projeto é uma aplicação web baseada em:

1. Vite.
2. JavaScript/HTML/CSS.
3. Tailwind CSS.
4. Supabase.
5. Estrutura modular em `src/`.
6. Páginas HTML de entrada na raiz.

Estrutura observada:

```txt
afa_sst_portal/
├── src/
│   ├── admin/
│   ├── assets/
│   ├── auth/
│   ├── client/
│   ├── parceiro/
│   ├── shared/
│   └── style.css
├── supabase/
│   ├── functions/
│   ├── config.toml
│   ├── insert_cbo.sql
│   ├── insert_servicos...
│   ├── schema.sql
│   └── views-dashboard...
├── public/
├── dist/
├── admin.html
├── cliente.html
├── ead.html
├── index.html
├── login.html
├── parceiro.html
├── player.html
├── template.html
├── package.json
├── package-lock.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── .env
└── .gitignore
```

---

## 3. Pré-requisitos locais

Antes de rodar o projeto, confirmar que o ambiente possui:

1. Node.js instalado.
2. npm instalado.
3. Acesso ao repositório do projeto.
4. Arquivo `.env` configurado localmente.
5. Permissão de acesso ao projeto Supabase correto.
6. Navegador moderno para testes.

Versões recomendadas:

```txt
Node.js: versão LTS atual
npm: versão compatível com o Node LTS
```

Para verificar:

```bash
node -v
npm -v
```

---

## 4. Instalação das dependências

Após clonar ou abrir o projeto, instalar dependências com:

```bash
npm install
```

Evitar usar comandos alternativos sem necessidade, como:

```bash
npm update
npm audit fix --force
```

Esses comandos podem alterar versões e quebrar compatibilidade.

Se houver `package-lock.json`, ele deve ser preservado para manter instalação reproduzível.

---

## 5. Variáveis de ambiente

O arquivo `.env` deve existir localmente e nunca deve ser exposto publicamente.

Variáveis esperadas para frontend com Vite:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Permitido no frontend:

```txt
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
```

Proibido no frontend:

```txt
SUPABASE_SERVICE_ROLE_KEY
SERVICE_ROLE_KEY
DATABASE_PASSWORD
JWT_SECRET
PRIVATE_KEY
ACCESS_TOKEN_PRIVADO
```

Importante:

A chave `anon` do Supabase pode ser usada no frontend quando combinada com RLS configurado corretamente. A chave `service_role` nunca deve ser usada no navegador.

---

## 6. Arquivos que não devem ser versionados

Confirmar no `.gitignore`:

```gitignore
node_modules/
dist/
.env
.env.local
.env.*.local
supabase/.temp/
```

Não remover `.env` do `.gitignore`.

Não enviar credenciais em commits, issues, prints ou documentação pública.

---

## 7. Rodando em desenvolvimento

Com dependências instaladas e `.env` configurado:

```bash
npm run dev
```

O Vite normalmente exibirá uma URL local, como:

```txt
http://localhost:5173/
```

Testar as páginas principais:

```txt
/login.html
/admin.html
/parceiro.html
/cliente.html
/ead.html
/player.html
```

A existência dessas páginas não garante que todas estejam prontas; cada uma deve ser validada conforme sua fase de implementação.

---

## 8. Build de produção

Para compilar o projeto:

```bash
npm run build
```

O resultado normalmente será gerado em:

```txt
dist/
```

O build deve ser executado antes de qualquer deploy ou alteração relevante em:

1. `vite.config.js`.
2. `tailwind.config.js`.
3. `postcss.config.js`.
4. `package.json`.
5. Arquivos de entrada HTML.
6. Imports em `src/`.
7. Configurações de Supabase no frontend.

---

## 9. Pré-visualização do build

Após gerar o build, testar localmente com:

```bash
npm run preview
```

Se o script não existir em `package.json`, considerar adicioná-lo:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  }
}
```

Não alterar scripts sem verificar o conteúdo real do `package.json`.

---

## 10. Checklist antes de buildar

Antes de rodar `npm run build`, verificar:

1. `.env` existe localmente.
2. Não há import quebrado.
3. Não há arquivo JS referenciado com caminho errado.
4. Supabase está centralizado em módulo compartilhado.
5. Não há `service_role` no frontend.
6. HTMLs da raiz importam scripts corretos.
7. Tailwind está apontando para os arquivos corretos.
8. Não há grandes blocos de código duplicado em HTML.
9. Login ainda funciona em desenvolvimento.
10. Admin/parceiro/cliente não compartilham acesso indevido.

---

## 11. Checklist após buildar

Após `npm run build`, verificar:

1. Build concluiu sem erro.
2. Pasta `dist/` foi gerada.
3. Não houve erro de import.
4. Não houve erro de variável de ambiente ausente.
5. Páginas principais abrem em preview.
6. Login carrega.
7. Rotas/páginas HTML funcionam.
8. CSS foi aplicado corretamente.
9. Não há erro crítico no console do navegador.
10. Supabase responde conforme esperado.

---

## 12. Testes manuais mínimos

Enquanto não houver suíte automatizada, executar testes manuais por perfil.

### Login

1. Acessar `/login.html`.
2. Tentar login com usuário válido.
3. Tentar login com usuário inválido.
4. Verificar mensagem de erro.
5. Verificar redirecionamento após login.
6. Verificar logout.

### Admin

1. Acessar `/admin.html` com usuário admin.
2. Confirmar carregamento do painel.
3. Confirmar acesso a dados globais.
4. Confirmar que dados principais não retornam erro.
5. Testar comportamento sem dados.

### Parceiro

1. Acessar `/parceiro.html` com usuário parceiro.
2. Confirmar carregamento da área.
3. Confirmar que só aparecem clientes vinculados ao parceiro.
4. Confirmar que dados de outro parceiro não aparecem.
5. Testar upload/importação, se já implementado.

### Cliente

1. Acessar `/cliente.html` com usuário cliente.
2. Confirmar que só aparecem dados da empresa vinculada.
3. Testar envio de arquivo, se já implementado.
4. Confirmar visualização de pendências próprias.

### Trabalhador/EAD

1. Acessar `/ead.html` ou fluxo equivalente.
2. Confirmar login ou identificação do trabalhador.
3. Abrir conteúdo liberado.
4. Testar `/player.html`, se aplicável.
5. Confirmar progresso/certificado, se já implementado.

---

## 13. Cuidados com Tailwind CSS

Arquivos relevantes:

```txt
tailwind.config.js
postcss.config.js
src/style.css
```

Antes de alterar Tailwind:

1. Verificar se o CSS está sendo importado corretamente.
2. Verificar se o `content` do Tailwind inclui HTMLs da raiz e arquivos em `src/`.
3. Evitar classes dinâmicas que o Tailwind não consegue detectar.
4. Testar build após qualquer alteração.

Exemplo de paths esperados no `tailwind.config.js`:

```js
content: [
  './index.html',
  './login.html',
  './admin.html',
  './parceiro.html',
  './cliente.html',
  './ead.html',
  './player.html',
  './src/**/*.{js,ts,jsx,tsx,html}'
]
```

Ajustar conforme estrutura real do projeto.

---

## 14. Cuidados com Vite

Arquivo relevante:

```txt
vite.config.js
```

Antes de alterar:

1. Confirmar entradas HTML necessárias.
2. Confirmar base path, se houver deploy em subpasta.
3. Confirmar se o deploy será em domínio raiz ou subdiretório.
4. Testar `npm run build`.
5. Testar `npm run preview`.

Se o projeto usa múltiplos HTMLs na raiz, o Vite pode precisar de configuração específica para múltiplas entradas, dependendo do deploy.

---

## 15. Cuidados com Supabase local/remoto

Arquivos relevantes:

```txt
supabase/config.toml
supabase/schema.sql
supabase/functions/
supabase/insert_cbo.sql
supabase/insert_servicos...
supabase/views-dashboard...
```

Antes de executar qualquer comando Supabase:

1. Confirmar ambiente correto.
2. Confirmar se está apontando para projeto local ou remoto.
3. Confirmar se a mudança é destrutiva.
4. Fazer backup quando houver risco.
5. Nunca aplicar alteração destrutiva em produção sem aprovação.

Comandos Supabase devem ser usados com cautela, especialmente:

```bash
supabase db reset
supabase db push
supabase db pull
supabase functions deploy
```

Não executar `db reset` em ambiente que possa conter dados importantes.

---

## 16. Supabase Edge Functions

A pasta abaixo indica uso ou preparação para funções:

```txt
supabase/functions/
```

Antes de criar ou alterar uma função:

1. Definir claramente o objetivo da função.
2. Confirmar quais secrets ela usa.
3. Confirmar se a função será pública ou protegida.
4. Validar autenticação.
5. Tratar erros.
6. Não expor dados sensíveis no retorno.
7. Documentar variáveis necessárias.

Funções são recomendadas para:

1. Operações que não devem ocorrer no frontend.
2. Processamento seguro de arquivos.
3. Uso de chaves privadas.
4. Integrações externas.
5. Regras administrativas sensíveis.
6. Processos de importação mais complexos.

---

## 17. Deploy

O projeto possui arquivo ou script relacionado a deploy GitHub:

```txt
deploy_github...
```

Antes de publicar:

1. Rodar `npm run build`.
2. Rodar preview local.
3. Testar login.
4. Testar páginas principais.
5. Confirmar variáveis de ambiente no ambiente de deploy.
6. Confirmar se o deploy usa domínio raiz ou subpasta.
7. Confirmar que `.env` não será enviado.
8. Confirmar que `dist/` é o output correto.
9. Confirmar que rotas HTML funcionam após publicação.
10. Confirmar que Supabase permite origem/domínio publicado, se aplicável.

---

## 18. Checklist de deploy seguro

Antes do deploy:

```txt
[ ] npm install executado sem erro
[ ] npm run build executado sem erro
[ ] npm run preview testado
[ ] login.html testado
[ ] admin.html testado
[ ] parceiro.html testado
[ ] cliente.html testado, se aplicável
[ ] ead.html/player.html testados, se aplicável
[ ] variáveis de ambiente conferidas
[ ] nenhuma chave privada no frontend
[ ] nenhuma alteração destrutiva no Supabase
[ ] RLS revisado para tabelas sensíveis
[ ] domínio de produção definido
[ ] rollback possível
```

Após deploy:

```txt
[ ] site abre no domínio final
[ ] login funciona
[ ] admin acessa corretamente
[ ] parceiro acessa corretamente
[ ] cliente acessa corretamente, se aplicável
[ ] trabalhador acessa treinamento, se aplicável
[ ] console sem erro crítico
[ ] Supabase responde
[ ] uploads funcionam, se aplicável
[ ] permissões continuam corretas
```

---

## 19. Rollback

Antes de deploy em produção, deve existir forma de voltar à versão anterior.

Opções possíveis:

1. Reverter commit.
2. Restaurar build anterior.
3. Restaurar configuração anterior do deploy.
4. Reverter migração de banco, quando possível.
5. Restaurar backup, em último caso.

Não fazer deploy sem saber como desfazer.

---

## 20. Cuidados com dependências

Antes de instalar nova dependência:

1. Confirmar se é realmente necessária.
2. Verificar manutenção do pacote.
3. Verificar impacto no bundle.
4. Verificar riscos de segurança.
5. Preferir solução nativa quando simples.
6. Documentar motivo da dependência.

Comando para instalar dependência:

```bash
npm install nome-do-pacote
```

Evitar instalar bibliotecas grandes para tarefas pequenas.

---

## 21. Manutenção do `package.json`

Não alterar `package.json` sem necessidade.

Scripts recomendados:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  }
}
```

Se forem adicionados scripts como `lint`, `test` ou `format`, documentar uso neste arquivo.

---

## 22. Tratamento de erros comuns

### Erro: variável de ambiente indefinida

Verificar:

1. `.env` existe.
2. Variável começa com `VITE_`.
3. Servidor Vite foi reiniciado após alteração no `.env`.
4. Código importa a variável corretamente via `import.meta.env`.

### Erro: Supabase não conecta

Verificar:

1. `VITE_SUPABASE_URL` correto.
2. `VITE_SUPABASE_ANON_KEY` correto.
3. Projeto Supabase ativo.
4. RLS não está bloqueando indevidamente.
5. Console do navegador.
6. Aba Network.

### Erro: página HTML não encontra script

Verificar:

1. Caminho do script.
2. Uso de `type="module"`.
3. Arquivo existe em `src/`.
4. Sensibilidade a maiúsculas/minúsculas.
5. Configuração do Vite.

### Erro: CSS não aplicado

Verificar:

1. `src/style.css` importado.
2. Tailwind configurado.
3. Paths no `tailwind.config.js`.
4. Build gerado corretamente.
5. Cache do navegador.

### Erro: acesso indevido entre perfis

Verificar imediatamente:

1. Guard no frontend.
2. Consulta filtrada.
3. Perfil do usuário.
4. Vínculo cliente/parceiro.
5. Política RLS.
6. Chaves usadas no Supabase.

Esse tipo de erro é crítico.

---

## 23. Ordem recomendada para agentes de IA

Ao receber uma tarefa técnica, o agente deve:

1. Ler `AGENTS.md`.
2. Ler `PLATAFORMA_AFA_SPEC.md`.
3. Ler este `BUILD.md` se a tarefa envolver execução, build, deploy, dependências ou estrutura.
4. Identificar arquivos afetados.
5. Fazer alteração mínima.
6. Rodar ou orientar testes.
7. Informar resultado e pendências.

---

## 24. Não fazer

Não executar sem autorização explícita:

1. `supabase db reset`.
2. Alteração destrutiva no banco.
3. Deploy em produção.
4. Instalação de várias dependências novas.
5. Remoção de `package-lock.json`.
6. Remoção de `.gitignore`.
7. Exposição de `.env`.
8. Uso de `service_role` no frontend.
9. Reescrita completa da estrutura.
10. Alteração de autenticação sem teste.

---

## 25. Critério de pronto técnico

Uma alteração técnica só deve ser considerada pronta quando:

1. O projeto roda em desenvolvimento.
2. O build passa.
3. Não há erro crítico no console.
4. Login não foi quebrado.
5. Perfis continuam protegidos.
6. Supabase continua centralizado.
7. Não foram expostas credenciais.
8. Arquivos alterados fazem sentido.
9. O comportamento foi explicado.
10. Pendências foram registradas.

---

## 26. Diretriz final

O build e o deploy da Plataforma AFA devem ser previsíveis, reproduzíveis e seguros.

A plataforma lidará com dados de empresas, trabalhadores, documentos e obrigações de SST. Por isso, qualquer alteração em build, ambiente, autenticação, banco ou deploy deve ser feita com cuidado, validação e rastreabilidade.

