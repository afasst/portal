# SECURITY.md

## 1. Finalidade deste arquivo

Este arquivo define as diretrizes de segurança da Plataforma AFA SST Portal.

Ele deve orientar desenvolvedores, operadores técnicos e agentes de IA sobre como proteger dados de clientes, parceiros, trabalhadores, documentos, treinamentos, programas de SST, importações e permissões.

A plataforma lida com informações empresariais, dados pessoais de trabalhadores, documentos ocupacionais, controles de SST, arquivos enviados por clientes e parceiros e possíveis evidências técnicas. Portanto, segurança não é opcional: é requisito central do produto.

---

## 2. Princípio principal

A segurança da Plataforma AFA deve ser aplicada em camadas.

O frontend pode melhorar a experiência do usuário, esconder botões e organizar telas, mas não deve ser a única barreira de proteção.

A proteção real deve estar também no Supabase, por meio de:

1. autenticação;
2. perfis;
3. vínculos entre usuário, cliente, parceiro e trabalhador;
4. Row Level Security;
5. policies de storage;
6. funções seguras;
7. auditoria;
8. controle de variáveis sensíveis;
9. revisão antes de produção.

---

## 3. Dados sensíveis da plataforma

Devem ser tratados como sensíveis:

1. Dados cadastrais de clientes.
2. Dados cadastrais de parceiros.
3. Dados de trabalhadores.
4. CPF, e-mail, telefone e dados ocupacionais.
5. ASO e controles médicos/ocupacionais.
6. Documentos SST.
7. PGR, PCMSO, LTCAT e documentos técnicos.
8. Eventos SST e recibos relacionados.
9. Certificados de treinamento.
10. Arquivos importados por clientes e parceiros.
11. Pendências operacionais.
12. Logs de ações críticas.
13. Configurações internas da AFA.
14. Credenciais, tokens e chaves.

---

## 4. Perfis e níveis de acesso

A plataforma deve separar rigorosamente os perfis.

### 4.1 Admin AFA

Pode acessar dados globais da operação.

Permissões esperadas:

1. Ver todos os clientes.
2. Ver todos os parceiros.
3. Ver todos os trabalhadores.
4. Ver todos os documentos e arquivos.
5. Validar importações.
6. Gerenciar serviços SST.
7. Elaborar e liberar programas SST.
8. Criar e concluir pendências.
9. Acessar dashboards globais.
10. Consultar logs.

Risco principal:

Conta admin comprometida expõe a operação inteira.

Medidas recomendadas:

1. Senha forte.
2. MFA quando disponível.
3. Menor número possível de admins.
4. Auditoria de ações críticas.
5. Revisão periódica de usuários admin.

---

### 4.2 Cliente

Acessa somente dados da própria empresa ou grupo autorizado.

Pode, conforme regra definida:

1. Ver dados da empresa.
2. Importar cadastros.
3. Enviar documentos.
4. Ver pendências próprias.
5. Ver documentos liberados.
6. Acompanhar status de serviços.
7. Ver treinamentos e trabalhadores vinculados.

Não pode:

1. Ver outros clientes.
2. Ver carteira de parceiro.
3. Ver documentos não liberados.
4. Alterar status técnico final.
5. Acessar área admin.

---

### 4.3 Parceiro

Acessa somente clientes vinculados à sua carteira.

Pode, conforme regra definida:

1. Ver clientes vinculados.
2. Enviar documentos de clientes vinculados.
3. Importar cadastros autorizados.
4. Acompanhar pendências dos clientes vinculados.
5. Acompanhar status de serviços.

Não pode:

1. Ver clientes de outro parceiro.
2. Ver clientes não vinculados.
3. Ver configurações internas da AFA.
4. Aprovar documentos técnicos em nome da AFA sem permissão explícita.
5. Liberar documentos finais sem autorização.

---

### 4.4 Trabalhador

Acessa apenas sua área de treinamento e documentos próprios liberados.

Pode, conforme regra definida:

1. Acessar treinamentos liberados.
2. Assistir conteúdos.
3. Registrar progresso.
4. Baixar certificado próprio, se liberado.

Não pode:

1. Ver dados de outros trabalhadores.
2. Ver documentos administrativos da empresa.
3. Ver dados de parceiros.
4. Ver área cliente, parceiro ou admin.

---

## 5. Autenticação

A autenticação deve ser centralizada no módulo apropriado, preferencialmente em:

```txt
src/auth/
src/shared/supabaseClient.js
```

Evitar autenticação espalhada em:

```txt
login.html
admin.html
parceiro.html
cliente.html
ead.html
player.html
```

### 5.1 Regras obrigatórias

1. Validar sessão antes de carregar dados sensíveis.
2. Redirecionar usuário sem sessão para login.
3. Validar perfil antes de abrir telas protegidas.
4. Não confiar apenas em localStorage.
5. Não armazenar senha em localStorage, sessionStorage ou cookies próprios.
6. Não criar autenticação paralela fora do Supabase sem necessidade técnica formal.
7. Não manter sessão falsa apenas no frontend.

### 5.2 Fluxo mínimo seguro

1. Usuário acessa `login.html`.
2. Supabase autentica.
3. Sistema recupera perfil em `profiles` ou tabela equivalente.
4. Sistema identifica role: admin, cliente, parceiro ou trabalhador.
5. Sistema redireciona para área correta.
6. Página protegida valida novamente a sessão.
7. Banco aplica RLS nas consultas.

---

## 6. Variáveis de ambiente

O arquivo `.env` é sensível e não deve ser compartilhado.

Permitido no frontend Vite:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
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

### 6.1 Regras obrigatórias

1. `.env` deve estar no `.gitignore`.
2. Nunca copiar `.env` para documentação pública.
3. Nunca colar secrets em prompts de IA.
4. Nunca usar service role no navegador.
5. Reiniciar servidor Vite após alterar `.env`.
6. Separar variáveis de desenvolvimento e produção.

---

## 7. Supabase anon key e service role

### 7.1 `anon key`

A chave anon pode ser usada no frontend quando RLS está configurado corretamente.

Ela não deve ser tratada como segredo absoluto, mas deve ser usada com responsabilidade.

A segurança real vem de:

1. RLS ativa.
2. Policies corretas.
3. Autenticação.
4. Controle de storage.
5. Validação de permissões.

### 7.2 `service_role`

A chave service role é extremamente sensível.

Nunca usar em:

1. HTML.
2. JavaScript frontend.
3. Código enviado ao navegador.
4. Repositório público.
5. Prints.
6. Prompts.

Uso permitido apenas em ambientes seguros, como:

1. Supabase Edge Functions.
2. Backend protegido.
3. Scripts administrativos locais controlados.
4. Rotinas internas com acesso restrito.

---

## 8. Row Level Security

RLS deve estar ativa em todas as tabelas sensíveis.

Tabelas sensíveis incluem:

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

### 8.1 Regra central

Nenhum cliente, parceiro ou trabalhador pode acessar dados fora do seu vínculo.

### 8.2 Erros graves de RLS

São erros críticos:

1. Policy `using (true)` em tabela sensível.
2. Policy pública para documentos privados.
3. RLS desativada em tabela com dados de trabalhadores.
4. Parceiro conseguir ver cliente de outro parceiro.
5. Cliente conseguir ver dados de outro cliente.
6. Trabalhador conseguir ver outro trabalhador.
7. Documento não liberado aparecer para cliente/parceiro.
8. Storage público com documentos sensíveis.

---

## 9. Controle de acesso no frontend

O frontend deve aplicar guards por perfil, mas isso não substitui RLS.

Arquivos esperados:

```txt
src/auth/guards.js
src/auth/session.js
src/shared/permissions.js
```

### 9.1 Telas protegidas

Telas que exigem sessão e perfil:

```txt
admin.html
parceiro.html
cliente.html
ead.html
player.html
```

### 9.2 Comportamento esperado

1. Usuário sem sessão vai para login.
2. Usuário admin acessa área admin.
3. Usuário parceiro acessa área parceiro.
4. Usuário cliente acessa área cliente.
5. Trabalhador acessa apenas EAD/player liberado.
6. Usuário com perfil inválido recebe mensagem segura.

Evitar mensagens técnicas como:

```txt
RLS violation
JWT invalid
policy failed
```

Preferir mensagens compreensíveis:

```txt
Você não tem permissão para acessar esta área.
```

---

## 10. Uploads e arquivos

Uploads são uma das áreas mais críticas da plataforma.

### 10.1 Tipos de arquivos esperados

1. Planilhas de trabalhadores.
2. Documentos de clientes.
3. Documentos SST.
4. Programas técnicos.
5. ASO.
6. Certificados.
7. Evidências do plano de ação.
8. Arquivos de treinamento.
9. Recibos ou retornos de eventos SST.

### 10.2 Regras obrigatórias

1. Todo upload deve ter usuário responsável.
2. Todo upload deve estar vinculado a um cliente.
3. Todo upload deve registrar origem: admin, cliente, parceiro, trabalhador ou sistema.
4. Todo upload deve registrar status.
5. Todo upload sensível deve ficar em bucket protegido.
6. Todo arquivo liberado deve ter flag ou regra clara de liberação.
7. Cliente/parceiro só vê arquivo liberado ou enviado por ele, conforme regra.
8. Nome de arquivo não deve ser usado como única fonte de verdade.
9. Path de storage não deve conter CPF ou dados sensíveis se puder evitar.
10. Uploads devem ter limite de tamanho.

### 10.3 Buckets recomendados

```txt
documentos-clientes
programas-sst
treinamentos
certificados
importacoes
evidencias
```

### 10.4 Padrão de path recomendado

```txt
clientes/{cliente_id}/documentos/{documento_id}/{nome_arquivo}
clientes/{cliente_id}/programas/{programa_id}/{nome_arquivo}
clientes/{cliente_id}/importacoes/{importacao_id}/{nome_arquivo}
clientes/{cliente_id}/trabalhadores/{trabalhador_id}/{nome_arquivo}
treinamentos/{treinamento_id}/conteudos/{conteudo_id}/{nome_arquivo}
```

---

## 11. Importação de dados

Importações podem alterar grande volume de dados. Devem ser controladas.

### 11.1 Regras para importação

Toda importação deve registrar:

1. Usuário que importou.
2. Perfil do usuário.
3. Cliente relacionado.
4. Parceiro relacionado, se houver.
5. Arquivo original.
6. Data e hora.
7. Tipo de importação.
8. Status.
9. Quantidade de linhas.
10. Erros encontrados.
11. Resultado final.

### 11.2 Validação mínima

Antes de processar importação:

1. Confirmar se o usuário pode importar para aquele cliente.
2. Confirmar tipo de arquivo permitido.
3. Confirmar tamanho máximo.
4. Validar colunas obrigatórias.
5. Validar dados mínimos.
6. Evitar sobrescrever dados sem confirmação.
7. Registrar erros por linha quando possível.

### 11.3 Riscos comuns

1. Parceiro importar dados em cliente não vinculado.
2. Cliente importar dados sobrescrevendo registros errados.
3. Planilha malformada quebrar processamento.
4. Dados pessoais ficarem expostos em logs.
5. Importação duplicar trabalhadores.
6. Importação alterar vínculo de cliente indevidamente.

---

## 12. Dados de trabalhadores

Dados de trabalhadores exigem atenção especial.

Podem incluir:

1. Nome.
2. CPF.
3. E-mail.
4. Telefone.
5. Cargo.
6. CBO.
7. Unidade.
8. Treinamentos.
9. ASO.
10. Certificados.
11. Eventos de SST.
12. Histórico ocupacional necessário.

### 12.1 Regras obrigatórias

1. Trabalhador pertence a um cliente.
2. Cliente só acessa trabalhadores próprios.
3. Parceiro só acessa trabalhadores de clientes vinculados, se permitido.
4. Trabalhador só acessa dados próprios.
5. Dados médicos ou ocupacionais não devem ser exibidos sem necessidade.
6. Logs não devem expor CPF ou dados sensíveis em excesso.
7. Excluir ou anonimizar dados deve seguir regra definida pela AFA.

---

## 13. Programas e documentos SST

Documentos como PGR, PCMSO e LTCAT podem ter informações técnicas sensíveis.

### 13.1 Regras de liberação

1. Documento em elaboração não deve aparecer para cliente/parceiro.
2. Documento em revisão não deve ser liberado automaticamente.
3. Documento final deve ser liberado por admin autorizado.
4. Cliente só vê documentos da própria empresa.
5. Parceiro só vê documentos dos clientes vinculados e autorizados.
6. Histórico de versões deve ser preservado quando possível.
7. Documento substituído deve manter rastreabilidade.

### 13.2 Status recomendados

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

## 14. Treinamentos e EAD

A área de treinamento deve proteger acesso por trabalhador.

### 14.1 Regras obrigatórias

1. Trabalhador só acessa treinamento vinculado a ele.
2. Progresso deve ser salvo com identificação da matrícula.
3. Certificado só deve ser liberado após conclusão, se essa for a regra.
4. Cliente pode visualizar status dos trabalhadores da própria empresa, se permitido.
5. Parceiro pode visualizar status da carteira, se permitido.
6. Conteúdo pago ou restrito não deve ficar público sem controle.

### 14.2 Player

O `player.html` não deve permitir acesso livre a qualquer conteúdo apenas por URL.

Deve validar:

1. Sessão ou token autorizado.
2. Matrícula do trabalhador.
3. Conteúdo liberado.
4. Status do treinamento.

---

## 15. Eventos SST e ASO

Eventos SST e ASO podem envolver dados pessoais e ocupacionais.

### 15.1 Regras para ASO

1. ASO deve estar vinculado a trabalhador e cliente.
2. Cliente só acessa ASO dos seus trabalhadores, se permitido pela AFA.
3. Parceiro só acessa ASO de clientes vinculados, se permitido.
4. Trabalhador só acessa documento próprio, se liberado.
5. Vencimentos devem ser controlados sem expor dados indevidos.

### 15.2 Regras para eventos SST

Eventos como S-2210, S-2220 e S-2240 devem ter status rastreável.

Status sugeridos:

```txt
nao_iniciado
pendente_dados
pronto_para_envio
enviado
retornado_com_erro
aceito
cancelado
```

Recibos, protocolos e retornos devem ser armazenados com controle de acesso.

---

## 16. Auditoria

A plataforma deve registrar ações críticas.

### 16.1 Ações auditáveis

1. Login.
2. Logout.
3. Upload de arquivo.
4. Importação de planilha.
5. Validação de documento.
6. Rejeição de documento.
7. Liberação de documento.
8. Criação de cliente.
9. Edição de cliente.
10. Criação de parceiro.
11. Edição de parceiro.
12. Alteração de vínculo cliente-parceiro.
13. Criação de serviço.
14. Alteração de status de serviço.
15. Criação de pendência.
16. Conclusão de pendência.
17. Alteração de permissão.
18. Geração/liberação de certificado.

### 16.2 O que registrar

1. Usuário.
2. Ação.
3. Entidade afetada.
4. Cliente relacionado.
5. Data e hora.
6. Metadados mínimos.
7. IP e user-agent, quando disponível.

Evitar registrar dados sensíveis completos quando não necessário.

---

## 17. Logs e mensagens de erro

Logs são úteis, mas podem vazar dados.

### 17.1 Não registrar em console/logs

1. Senhas.
2. Tokens.
3. Service role key.
4. CPF completo sem necessidade.
5. Arquivos inteiros.
6. Dados médicos/ocupacionais detalhados sem necessidade.
7. Conteúdo completo de documentos sensíveis.

### 17.2 Tratamento de erro no frontend

No console técnico, registrar o necessário para depuração.

Na tela do usuário, mostrar mensagem simples e segura.

Exemplo:

```txt
Não foi possível carregar os dados. Tente novamente ou contate a AFA.
```

Evitar expor detalhes internos do banco, query, policy ou stack trace.

---

## 18. Edge Functions e backend seguro

Operações sensíveis devem ser feitas fora do frontend.

Usar Supabase Edge Functions ou backend protegido para:

1. Processar importações complexas.
2. Usar service role.
3. Gerar certificados.
4. Validar planilhas.
5. Executar rotinas administrativas.
6. Integrar sistemas externos.
7. Enviar notificações.
8. Criar relatórios sensíveis.

### 18.1 Regras para Edge Functions

1. Validar usuário autenticado.
2. Validar perfil.
3. Validar vínculo com cliente/parceiro.
4. Não confiar apenas nos dados enviados pelo frontend.
5. Tratar erros.
6. Não retornar dados sensíveis desnecessários.
7. Registrar auditoria quando necessário.
8. Guardar secrets apenas no ambiente da função.

---

## 19. Dependências e supply chain

Antes de instalar dependência nova:

1. Verificar necessidade real.
2. Preferir bibliotecas conhecidas e mantidas.
3. Evitar pacotes abandonados.
4. Evitar bibliotecas grandes para tarefas simples.
5. Revisar permissões e finalidade.
6. Testar build após instalação.

Evitar:

```bash
npm audit fix --force
```

sem revisar impacto, pois pode quebrar versões.

---

## 20. Desenvolvimento local

Ambiente local deve usar dados de teste sempre que possível.

### 20.1 Regras

1. Não usar dados reais sem necessidade.
2. Não baixar base de produção para máquina pessoal sem controle.
3. Não versionar arquivos reais de clientes.
4. Não deixar `.env` exposto.
5. Não compartilhar prints com dados sensíveis.
6. Não colar dados reais em ferramentas externas sem autorização.

---

## 21. Produção

Antes de liberar produção:

1. Revisar RLS.
2. Revisar storage policies.
3. Revisar variáveis de ambiente.
4. Revisar usuários admin.
5. Testar login por perfil.
6. Testar isolamento entre clientes.
7. Testar isolamento entre parceiros.
8. Testar upload/download.
9. Testar documentos liberados e não liberados.
10. Testar build final.
11. Confirmar backup.
12. Confirmar rollback.

---

## 22. Checklist de segurança antes de deploy

```txt
[ ] .env não versionado
[ ] service_role ausente do frontend
[ ] RLS habilitada nas tabelas sensíveis
[ ] policies revisadas
[ ] storage privado para documentos sensíveis
[ ] login testado
[ ] admin testado
[ ] cliente testado
[ ] parceiro testado
[ ] trabalhador testado, se aplicável
[ ] cliente não acessa outro cliente
[ ] parceiro não acessa outro parceiro
[ ] trabalhador não acessa outro trabalhador
[ ] documentos não liberados não aparecem
[ ] uploads vinculados ao cliente correto
[ ] logs não expõem secrets
[ ] build passou
[ ] rollback definido
```

---

## 23. Incidentes de segurança

Um incidente pode incluir:

1. Vazamento de chave.
2. Acesso indevido entre clientes.
3. Parceiro vendo cliente não vinculado.
4. Documento sensível público.
5. RLS desativada indevidamente.
6. Usuário admin indevido.
7. Upload malicioso.
8. Dados reais expostos em log.
9. Arquivo de cliente enviado para cliente errado.
10. Alteração indevida em dados de trabalhador.

### 23.1 Resposta mínima

Ao identificar incidente:

1. Parar a alteração/deploy relacionado.
2. Registrar o ocorrido.
3. Identificar escopo.
4. Revogar chave, se necessário.
5. Corrigir policy ou permissão.
6. Remover exposição pública.
7. Validar correção.
8. Auditar acessos afetados.
9. Comunicar responsáveis internos.
10. Documentar prevenção futura.

---

## 24. O que agentes de IA não devem fazer

Agentes não devem executar sem autorização explícita:

1. Desabilitar RLS.
2. Criar policy aberta em tabela sensível.
3. Usar service role no frontend.
4. Copiar `.env` para resposta ou arquivo público.
5. Apagar tabelas.
6. Apagar buckets.
7. Tornar bucket sensível público.
8. Remover guards de autenticação.
9. Remover validações de perfil.
10. Fazer deploy de produção.
11. Alterar autenticação sem teste.
12. Alterar schema sem explicar impacto.
13. Instalar dependência suspeita.
14. Registrar dados sensíveis em console sem necessidade.

---

## 25. Sinais de alerta

Parar e revisar imediatamente se ocorrer:

1. Admin e parceiro usando a mesma consulta sem filtro.
2. Cliente vendo lista global de clientes.
3. Parceiro vendo todos os documentos.
4. Trabalhador acessando dados por URL direta.
5. Arquivo abrindo sem autenticação quando deveria ser privado.
6. Erro de RLS sendo resolvido com policy ampla.
7. Uso de service role no browser.
8. `.env` aparecendo em commit.
9. Dados reais aparecendo no console.
10. Build funcionando, mas permissões quebradas.

---

## 26. Boas práticas de revisão de código

Antes de aprovar alteração:

1. Verificar arquivos modificados.
2. Verificar se há secrets.
3. Verificar se há código duplicado de Supabase.
4. Verificar se há query sem filtro por cliente/parceiro.
5. Verificar se há alteração em RLS.
6. Verificar se há mudança em storage.
7. Verificar se o HTML recebeu lógica complexa novamente.
8. Verificar se erros são tratados.
9. Verificar se build foi testado.
10. Verificar se há pendências documentadas.

---

## 27. Diretriz final

A Plataforma AFA deve proteger a confidencialidade, integridade e rastreabilidade dos dados de SST.

Nenhuma funcionalidade deve ser considerada pronta se permitir vazamento entre clientes, parceiros ou trabalhadores.

Segurança deve ser tratada como parte do desenvolvimento diário, não como etapa final.

