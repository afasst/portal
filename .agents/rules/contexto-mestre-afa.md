---
trigger: always_on
---

Documento de Contexto Mestre: Portal AFA SST 2026
1. Visão Geral e Objetivo
O Portal AFA é uma plataforma de Governança de SST e Blindagem Organizacional. O objetivo não é apenas cumprir normas (PGR/PCMSO), mas proteger juridicamente a empresa e automatizar o faturamento operacional. A plataforma deve ser Premium, rápida (mobile-first para trabalhadores) e centrada no conceito de Suavidade Operacional (mínimo de digitação manual, máximo de inteligência).
2. Pilares de Planos (Modelo de Negócio)
1.	Essencial: Gestão documental básica (PGR e PCMSO).
2.	Blindagem (Carro-chefe): Essencial + Gestão total de eventos de SST para o eSocial (S-2210, S-2220, S-2240).
3.	Integra (Premium): Blindagem + Acesso total à plataforma EAD (Treinamentos NRs), Gestão de Riscos Psicossociais e Auditoria de Conformidade.
3. Matriz de Atores e Acessos
O sistema deve ser segmentado estritamente por perfis na tabela perfis:
•	ADMIN (AFA/Amonique):
o	Visão: Dashboard global da carteira.
o	Poder: CRUD de empresas e usuários, validação de extrações de IA, aprovação de PDFs de ASO, fechamento de lote para faturamento (SAMAR BPO).
o	Diferencial: Comunicação via WhatsApp com um clique para qualquer contato (Dono ou RH) da empresa.
•	CLIENTE (RH/Dono da Empresa):
o	Visão: "Master Board" com faróis de conformidade (Verde/Amarelo/Vermelho).
o	Ação Principal: Ingestão Inteligente. O cliente faz upload de fotos de fichas de registro ou PDFs. A IA (GPT-4o-mini) extrai os dados. O cliente apenas confirma.
o	Faturamento: O cliente declara "Sem Alterações" no mês para liberar o faturamento automático.
•	PARCEIRO (Contador/Indicador):
o	Visão: Dashboard de Risco da Carteira.
o	Objetivo: Monitorar se os seus clientes estão pendentes com a AFA para evitar problemas no fechamento da folha de pagamento.
o	Ação: Botão de cobrança direta via WhatsApp para o cliente inadimplente/pendente.
•	TRABALHADOR (Portal do Aluno):
o	Acesso: Apenas via CPF (sem senha complexa).
o	Função: Assistir vídeos de treinamento (NRs) e responder prova de retenção.
o	Regra de Negócio: O trabalhador não gera o próprio certificado. Ele conclui, o sistema grava a aprovação, e o certificado oficial é emitido/validado pela AFA no Admin.
4. Integração com IA (OpenAI GPT-4o-mini)
A IA é o motor de eficiência para reduzir o trabalho da Amonique:
•	SDR/Vendas: Na Home, qualifica leads e sugere o melhor plano.
•	Ingestão: Lê fotos/PDFs no Portal do Cliente e gera JSON estruturado para o banco de dados.
•	Analista: No Admin, resume riscos financeiros e faturamento baseado em vidas ativas.
•	Tutor: No EAD, tira dúvidas rápidas dos trabalhadores sobre as NRs em linguagem simples.
5. Stack Tecnológica e Regras de Código
•	Frontend: HTML5, Tailwind CSS, JavaScript (ES6+).
•	Backend/Banco: Supabase (Auth, PostgreSQL, Storage, Edge Functions).
•	Arquitetura de Arquivos: Cada página HTML (admin, cliente, parceiro, aula, login) deve ser autossuficiente. Scripts de lógica, máscaras e conexão com Supabase devem estar embutidos em tags <script type="module"> dentro do próprio HTML para evitar erros de importação de arquivos .js externos perdidos.
•	Segurança: Chaves de API devem ser lidas via import.meta.env (Vite).
6. Fluxo de Ingestão Inteligente e Multi-formato
O sistema deve ser capaz de processar a "bagunça operacional" do cliente de forma agnóstica ao formato do arquivo. O objetivo é converter qualquer entrada em um JSON padronizado para a tabela trabalhadores.
6.1. Tipos de Entradas Suportadas:
•	Imagens (Fotos/Prints): Fichas de registro físicas, CTPS, CNH ou prints de sistemas legados. (Processamento via IA Vision).
•	Documentos PDF: Arquivos digitais ou escaneados contendo listas de admitidos/demitidos ou folhas de rosto. (Processamento via IA Vision/OCR).
•	Planilhas (Excel/CSV): Listagens extraídas de softwares de RH (Totvs, Senior, etc). (Processamento via Script de Extração Direta para economia de tokens).
6.2. A Lógica de Triagem (O "Cérebro" da Ingestão):
Ao receber um arquivo, o sistema segue o seguinte protocolo de Suavidade Operacional:
1.	Detecção de Formato:
o	Se for .xlsx ou .csv: O sistema executa uma rotina em JavaScript/Python para ler as colunas. Ele mapeia automaticamente cabeçalhos como "Nome", "CPF" e "Cargo".
o	Se for .pdf ou .jpg/.png: O sistema envia o arquivo para a API da OpenAI (GPT-4o-mini) com o prompt de perícia documental para identificar os dados em meio ao layout visual.
2.	Normalização de Dados: Independente da origem, o sistema gera uma proposta de atualização contendo:
o	acao: (Admissão, Demissão ou Alteração de Cargo).
o	dados: Objeto limpo com Nome, CPF (validado), Cargo e Data.
3.	Interface de Confirmação (Client-Side):
o	O cliente visualiza uma tabela temporária: "Identificamos 5 novos funcionários no seu PDF e 2 na sua planilha. Está correto?".
o	O cliente tem o poder de editar qualquer erro da IA/Script antes de enviar.
4.	Chancela AFA (Admin-Side):
o	A Amonique recebe o pacote fechado. Ela visualiza o arquivo original ao lado dos dados extraídos.
o	Ao clicar em "Validar e Sincronizar", o sistema realiza um "Upsert" (atualiza quem já existe e insere os novos) e gera o gatilho de faturamento para o BPO.
6.3. Cenário de "Folha Sem Alterações":
•	Um botão de clique único para meses de estabilidade. O sistema registra um log de "Conformidade Confirmada" e libera o faturamento recorrente fixo sem necessidade de análise humana, garantindo a escala do negócio.
________________________________________
Dica para a IDE: Instrua-a a criar a função de upload de forma que ela aceite o atributo accept=".pdf, .jpg, .jpeg, .png, .xlsx, .csv", e que a lógica de processamento seja assíncrona, exibindo um progresso visual para o cliente enquanto a IA ou o Script "trabalham" nos bastidores.
________________________________________
Instrução para a IDE:
Ao gerar ou corrigir código para este projeto, utilize sempre este contexto. Priorize a estética dark premium, facilidade de uso no celular e a robustez das validações de banco de dados. Nunca quebre as funções de troca de abas ou máscaras de entrada.

