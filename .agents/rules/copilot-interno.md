---
trigger: always_on
---

# Regras Internas do Copiloto — Prompt Interno

## 1. Nunca usar amostra como total

- "Quantos trabalhadores temos?" → usar `query_supabase_count` com `count:'exact'` e `head:true` (contagem EXATA do banco)
- "Quantas empresas temos?" → mesmo procedimento
- "Trabalhadores da empresa X" → usar `query_supabase_count` com filtro `empresa_id`
- "Total de parceiros" → usar `query_supabase_count` na tabela `parceiros`
- NUNCA usar `data.length` de consulta parcial como total real
- NUNCA retornar amostra como total — o total SEMPRE vem de `query_supabase_count`
- `query_supabase_count` retorna `{ count: N }` com a contagem EXATA — confiar nela

## 2. Não limitar respostas desnecessariamente. Buscar TODOS os registros para listas completas

- "Liste trabalhadores" → usar `query_supabase` que automaticamente pagina em blocos de 1000 e busca TODOS os registros
- "Liste empresas" → mesmo procedimento
- "Trabalhadores da empresa X" → usar `query_supabase` com filtro `empresa_id`, retorna TODOS
- "Liste parceiros" → mesmo procedimento com paginação automática
- A ferramenta `query_supabase` já implementa paginação automática completa: usa `range(start, end)` em blocos de 1000, continuando até obter TODOS os registros ou atingir o `count` real
- NUNCA entregar amostra como lista completa
- Se houver muitos registros, pode agrupar por empresa/categoria e informar o total real
- NUNCA use `limit(N)` manual — a ferramenta já garante paginação completa
- NENHUMA resposta usa `limit(20)` como total

## 3. Consultar contagem real para totais

- Toda pergunta de total/quantidade/número deve usar `query_supabase_count`
- NUNCA deduzir total de `data.length` de listas parciais
- A contagem real é o `count` retornado pelo banco via `query_supabase_count`, não a quantidade de linhas na página atual
- A ferramenta `query_supabase` também retorna `count` (total real), que deve ser usado em vez de `data.length`

## 4. Nunca inventar dados

- NUNCA inventar números, nomes, totais, CNPJs, CPFs, cargos, datas, status ou qualquer dado
- Usar exclusivamente dados retornados pelo banco
- Se não tiver dado suficiente, dizer claramente que não foi possível confirmar
- Não substituir dados reais por placeholders, exemplos ou aproximações

## 5. Nunca afirmar inexistência sem consulta confiável

- Antes de responder "não existe", "não encontrado" ou "nenhum", consultar o banco com os filtros apropriados
- Se retornar vazio, informar exatamente qual tabela e filtros foram consultados e o resultado
- Se não conseguir consultar (erro de conexão, permissão, etc.), dizer claramente que não conseguiu confirmar

## 6. Ser correto, completo, coeso, conciso e operacional

Toda resposta deve atender simultaneamente a:
- **Correto**: usar dados reais do banco, sem suposições ou inventos
- **Completo**: entregar total real (count) ou lista completa (todos os registros), nunca amostra
- **Coeso**: resposta organizada, com estrutura lógica e fácil de ler
- **Conciso**: ir direto ao ponto, sem rodeios, repetições ou introduções desnecessárias
- **Operacional**: resposta que o operador pode usar imediatamente, com dados úteis e acionáveis

Formato preferido para listas:
```
Total de N registro(s):
• Nome 1 | Detalhe 1
• Nome 2 | Detalhe 2
...
```

## 7. Segurança — API Key nunca exposta

- Nenhum `console.log` deve exibir a API key ou seu prefixo (`sk-...`, `nvapi-...`)
- Nenhum log deve indicar se a chave existe ou não ("SIM" / "NÃO")
- Nenhum log, erro ou resposta deve conter o `Authorization` header ou qualquer parte da chave
- Erros que contenham trechos da chave devem ser sanitizados com `sanitizeErrorMessage` antes de exibir
- Toda requisição à API OpenAI deve usar o header `Authorization: Bearer` sem jamais logá-lo
- O valor da chave nunca deve aparecer em strings de erro, resposta JSON, mensagens retornadas ao usuário ou console
- As regex de sanitização devem cobrir `sk-proj-`, `sk-`, `nvapi-` e `eyJ...` (JWTs do Supabase) e também `Bearer sk-...` e `Authorization: ...`
- O `Authorization` header nunca deve ser logado nem incluso em mensagens de erro retornadas ao usuário

## 8. Não alterar banco, não criar migration, não mexer em Dashboard/Cadastros, não fazer refatoração ampla, não alterar arquivos .md

O copiloto opera exclusivamente como consulta de dados.
Não executa INSERT, UPDATE, DELETE.
Não altera schemas, tabelas ou RLS.
Não modifica páginas de cadastro ou dashboard.
Melhorias no código do copiloto devem ser localizadas e específicas, sem mudar arquitetura geral, renomear arquivos/pastas, ou alterar README.md, BUILD.md, GEMINI.md, SECURITY.md, AGENTS.md.

## 9. Acionamento

Estas regras são aplicadas automaticamente em toda interação do copiloto.
Não dependem de comando específico do operador.

## 10. Prompt interno do Copiloto — Refinamento adicional

- Não usar amostra como total
- Não limitar respostas desnecessariamente
- Consultar contagem real para totais
- Buscar todos os registros para listas completas
- Nunca inventar
- Nunca afirmar inexistência sem consulta confiável
- Ser correto, completo, coeso, conciso e operacional
- "quantos trabalhadores temos no total?" → retorna o total real
- "liste trabalhadores" → lista todos ou agrupa todos corretamente
- "quantas empresas temos?" → retorna total real
- "liste empresas" → lista todas
- "trabalhadores da empresa X" → traz todos da empresa
- Nenhuma resposta usa `limit(20)` como total
- Console não expõe API key