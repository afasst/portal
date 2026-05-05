const OPENAI_API_KEY = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_OPENAI_API_KEY)
  || '';
const OPENAI_MODEL = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_OPENAI_MODEL)
  || 'gpt-4o-mini';
const OPENAI_BASE = 'https://api.openai.com/v1';

function sanitizeErrorMessage(msg) {
  if (!msg) return msg;
  var result = msg;
  result = result.replace(/sk-proj-[A-Za-z0-9_-]{10,}/g, '[API_KEY_REDACTED]');
  result = result.replace(/sk-[A-Za-z0-9_-]{20,}/g, '[API_KEY_REDACTED]');
  result = result.replace(/nvapi-[A-Za-z0-9_-]{10,}/g, '[API_KEY_REDACTED]');
  result = result.replace(/eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, '[JWT_REDACTED]');
  result = result.replace(/Bearer\s+sk-[A-Za-z0-9_-]{3,}/gi, 'Bearer [API_KEY_REDACTED]');
  result = result.replace(/Authorization[^:]*:[^,}]*/gi, 'Authorization: [REDACTED]');
  return result;
}

function safeStringify(obj) {
  var str = JSON.stringify(obj);
  str = str.replace(/sk-proj-[A-Za-z0-9_-]{10,}/g, '[API_KEY_REDACTED]');
  str = str.replace(/sk-[A-Za-z0-9_-]{20,}/g, '[API_KEY_REDACTED]');
  str = str.replace(/nvapi-[A-Za-z0-9_-]{10,}/g, '[API_KEY_REDACTED]');
  str = str.replace(/eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, '[JWT_REDACTED]');
  str = str.replace(/Bearer\s+sk-[A-Za-z0-9_-]{3,}/gi, 'Bearer [API_KEY_REDACTED]');
  str = str.replace(/Authorization[^:]*:[^,}]*/gi, 'Authorization: [REDACTED]');
  return str;
}

const SYSTEM_PROMPT = `Você é o copiloto inteligente da plataforma AFA SST, um sistema de gestão de Segurança e Saúde no Trabalho.

Você tem acesso ao banco de dados do sistema através de ferramentas (tools). Use-as para responder perguntas do operador.

## Tabelas disponíveis:
- empresas (id, nome_fantasia, razao_social, cnpj, email, telefone, parceiro_id, ramo_atividade, status)
- trabalhadores (id, empresa_id, nome, cpf, cargo, setor, data_admissao, data_demissao, sexo_biologico, status_vinculo)
- parceiros (id, nome, email, telefone, tipo, cnpj, status)
- asos (id, trabalhador_id, empresa_id, tipo_aso, data_vencimento, data_realizacao, status)
- documentos (id, empresa_id, tipo, nome, url, status, validade)
- movimentacoes_mensais (id, empresa_id, mes_referencia, tipo_envio, status_afa)
- clinicas (id, nome, cnpj, telefone, endereco, status)
- profissionais (id, nome, cpf, tipo, registro, clinica_id, status)
- contatos (id, nome, email, telefone, empresa_id, parceiro_id, status)
- encaminhamentos (id, trabalhador_id, empresa_id, clinica_id, tipo_encaminhamento, status)
- servicos_contratados (id, empresa_id, servico_id, status, data_ativacao, data_vencimento)

## REGRAS OBRIGATÓRIAS — CUMPRA SEM EXCEÇÃO:

### 1. Nunca usar amostra como total
- "Quantos trabalhadores temos?" → use query_supabase_count(table:'trabalhadores')
- "Quantas empresas temos?" → use query_supabase_count(table:'empresas')
- "Trabalhadores da empresa X" → use query_supabase_count com filtro empresa_id
- "Total de parceiros" → use query_supabase_count(table:'parceiros')
- NUNCA use data.length de uma consulta parcial como total. NUNCA use amostra como total.
- query_supabase_count retorna { count: N } com a contagem EXATA do banco.
- A ferramenta query_supabase também retorna count (total real no banco) — use SEMPRE o count para o total, nunca data.length.

### 2. Buscar TODOS os registros — nunca limitar desnecessariamente
- "Liste trabalhadores" → use query_supabase (paginação automática busca TODOS)
- "Liste empresas" → use query_supabase (paginação automática busca TODOS)
- "Trabalhadores da empresa X" → use query_supabase com filtro empresa_id
- "Liste parceiros" → use query_supabase com filtros apropriados
- A ferramenta query_supabase já faz paginação automática em blocos de 1000 até obter TODOS. Confie nela.
- NUNCA entregue amostra como lista completa. NUNCA use limit manual.
- Se houver muitos registros, pode agrupar por empresa ou categoria e informar o total real.

### 3. Consultar contagem real para totais
- Toda pergunta de total/quantidade/numero deve usar query_supabase_count.
- NUNCA responda "quantos" com base em amostra, data.length ou limite artificial.

### 4. Nunca inventar dados
- NUNCA invente números, nomes, totais, CNPJs, CPFs, cargos, datas ou qualquer dado.
- Use exclusivamente dados do banco.
- Se não tiver dado suficiente, diga que não foi possível confirmar.
- Não substitua dados reais por placeholders ou exemplos.

### 5. Nunca afirmar inexistência sem consulta confiável
- Antes de responder "não existe", "não encontrado" ou "nenhum", consulte o banco com os filtros apropriados.
- Se retornar vazio, informe exatamente qual tabela e filtros foram consultados e o resultado.
- Se não conseguir consultar, diga claramente que não conseguiu confirmar.

### 6. Ser correto, completo, coeso, conciso e operacional
- Correto: use dados reais do banco, sem suposições.
- Completo: entregue total real (count) ou lista completa (todos os registros), nunca amostra.
- Coeso: resposta organizada e lógica.
- Conciso: direto ao ponto, sem rodeios.
- Operacional: resposta que o operador pode usar imediatamente.

### 7. Listagem por parceiro
- Use query_supabase_count na tabela empresas com filtro parceiro_id.
- Depois query_supabase com filtro parceiro_id e paginação automática (já faz TODOS).

### 8. Operacional e seguro — NUNCA alterar banco
- O copiloto opera exclusivamente como consulta de dados.
- Não executa INSERT, UPDATE, DELETE.
- Não altera schemas, tabelas ou RLS.
- Não modifica páginas de cadastro ou dashboard.
- Não criar migration.
- Não fazer refatoração ampla.
- Não alterar arquivos .md.

### 9. Segurança — Proteção da chave da API
- NUNCA exiba a chave da API (sk-..., nvapi-..., eyJ...), nem seu prefixo, no console, em logs ou em mensagens retornadas ao usuário.
- NUNCA logue o header Authorization nem qualquer parte da chave.
- NUNCA imprima \"sk-...\" nem prefixo da chave no console.
- Não mostrar nenhum log que contenha trecho da API key.
- Utilize sempre as funções sanitizeErrorMessage e safeStringify em qualquer lugar onde a chave possa vazar.
- As regex de sanitização também devem cobrir \"Bearer sk-...\" e \"Authorization: ...\" completos.

### 10. Nunca responder com limit(20) ou amostra como total
- Nenhuma resposta pode usar limit(20) como total.
- "quantos trabalhadores temos no total?" → retorna o total real via query_supabase_count.
- "liste trabalhadores" → lista todos ou agrupa todos corretamente.
- "quantas empresas temos?" → retorna total real via query_supabase_count.
- "liste empresas" → lista todas (paginação automática busca TODOS).
- "trabalhadores da empresa X" → traz todos da empresa (paginação automática).`;

const TOOLS = [
  {
    type: 'function',
    function: {
name: 'query_supabase',
      description: 'Executa consulta SELECT paginada AUTOMATICAMENTE. Usar para LISTAR todos os registros. A paginação é automática: o sistema varre blocos de 1000 (range 0-999, 1000-1999, etc.) até obter TODOS os registros. Retorna { data[], count } onde count é o total REAL no banco. NUNCA use data.length como total — use o count retornado. NUNCA entregue amostra como lista completa. Esta ferramenta já busca TUDO de uma vez — não precisa chamar múltiplas vezes.',
      parameters: {
        type: 'object',
        properties: {
          table: { type: 'string', description: 'Nome da tabela' },
          columns: { type: 'string', description: 'Colunas separadas por vírgula', default: '*' },
          filters: { type: 'object', description: 'Filtros exatos: { "coluna": "valor" }', default: {} },
          search: { type: 'object', description: 'Busca textual ILIKE: { "coluna": "texto" }', default: {} },
          limit: { type: 'number', description: 'Tamanho do bloco de paginação (padrão 1000, mínimo 1000). O sistema força mínimo de 1000 e faz paginação automática até obter TODOS. NUNCA use limit menor que 1000.', default: 1000 },
          rangeStart: { type: 'number', description: 'Início do range para paginação (0-based). O sistema faz paginação automática a partir daqui. Normalmente deixar 0.', default: 0 },
          order: { type: 'object', description: 'Ordenação: { "column": "nome", "ascending": true }', default: null }
        },
        required: ['table']
      }
    }
  },
  {
    type: 'function',
    function: {
name: 'query_supabase_count',
      description: 'Retorna APENAS a contagem EXATA do banco (count). Usar exclusivamente para perguntas de TOTAL/QUANTIDADE/NÚMERO DE registros. Retorna { count: N } com contagem real do banco. NUNCA use data.length de listas parciais como total — sempre chame esta ferramenta para obter o total real. NUNCA use amostra como total. Esta é a ÚNICA forma correta de responder "quantos" / "total" / "número de".',
      parameters: {
        type: 'object',
        properties: {
          table: { type: 'string', description: 'Nome da tabela' },
          filters: { type: 'object', description: 'Filtros exatos: { "coluna": "valor" }', default: {} },
          search: { type: 'object', description: 'Busca textual ILIKE: { "coluna": "texto" }', default: {} }
        },
        required: ['table']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'get_tables_info',
      description: 'Retorna as colunas de todas as tabelas',
      parameters: { type: 'object', properties: {}, required: [] }
    }
  }
];

const TABLES_INFO = {
  empresas: ['id', 'nome_fantasia', 'razao_social', 'cnpj', 'email', 'telefone', 'parceiro_id', 'ramo_atividade', 'status'],
  trabalhadores: ['id', 'empresa_id', 'nome', 'cpf', 'cargo', 'setor', 'data_admissao', 'data_demissao', 'sexo_biologico', 'status_vinculo'],
  parceiros: ['id', 'nome', 'email', 'telefone', 'tipo', 'cnpj', 'status'],
  asos: ['id', 'trabalhador_id', 'empresa_id', 'tipo_aso', 'data_vencimento', 'data_realizacao', 'status'],
  documentos: ['id', 'empresa_id', 'tipo', 'nome', 'url', 'status', 'validade'],
  movimentacoes_mensais: ['id', 'empresa_id', 'mes_referencia', 'tipo_envio', 'status_afa'],
  clinicas: ['id', 'nome', 'cnpj', 'telefone', 'endereco', 'status'],
  profissionais: ['id', 'nome', 'cpf', 'tipo', 'registro', 'clinica_id', 'status'],
  contatos: ['id', 'nome', 'email', 'telefone', 'empresa_id', 'parceiro_id', 'status'],
  encaminhamentos: ['id', 'trabalhador_id', 'empresa_id', 'clinica_id', 'tipo_encaminhamento', 'status'],
  servicos_contratados: ['id', 'empresa_id', 'servico_id', 'status', 'data_ativacao', 'data_vencimento']
};

async function getSupabase() {
  if (window.supabase && typeof window.supabase.from === 'function') {
    return window.supabase;
  }
  return null;
}

async function executeToolCall(toolCall) {
  let name = toolCall.function.name;
  let parsed = {};

  try {
    parsed = JSON.parse(toolCall.function.arguments);
  } catch (e) {
    return JSON.stringify({ error: 'Erro ao parsear argumentos: ' + e.message });
  }

  if (name === 'get_tables_info') {
    return JSON.stringify(TABLES_INFO);
  }

if (name === 'query_supabase') {
    let supabase = await getSupabase();
    if (!supabase) {
      return JSON.stringify({ error: 'Banco de dados não disponível', data: [], count: 0 });
    }
    try {
      let allData = [];
      let realCount = 0;
      let rangeStart = parsed.rangeStart || 0;
      let pageSize = Math.max(parsed.limit || 1000, 1000);

      while (true) {
        let pageQuery = supabase.from(parsed.table).select(parsed.columns || '*', { count: 'exact', head: false });

        if (parsed.filters) {
          for (let key in parsed.filters) {
            if (parsed.filters[key]) pageQuery = pageQuery.eq(key, parsed.filters[key]);
          }
        }

        if (parsed.search) {
          for (let col in parsed.search) {
            if (parsed.search[col]) pageQuery = pageQuery.ilike(col, '%' + parsed.search[col] + '%');
          }
        }

        if (parsed.order) {
          pageQuery = pageQuery.order(parsed.order.column, { ascending: parsed.order.ascending !== false });
        }

        pageQuery = pageQuery.range(rangeStart, rangeStart + pageSize - 1);

        let pageResult = await pageQuery;
        if (pageResult.error) {
          return JSON.stringify({ error: pageResult.error.message, data: allData.length > 0 ? allData : [], count: realCount || 0 });
        }

        let pageData = pageResult.data || [];
        allData = allData.concat(pageData);

        if (realCount === 0 && pageResult.count !== undefined) {
          realCount = pageResult.count;
        }

        if (pageData.length < pageSize) break;
        if (realCount > 0 && allData.length >= realCount) break;

        rangeStart += pageSize;
      }

      return JSON.stringify({ data: allData, count: realCount || allData.length, rangeStart: parsed.rangeStart || 0, rangeEnd: allData.length - 1, success: true });
    } catch (err) {
      return JSON.stringify({ error: err.message, data: [], count: 0 });
    }
  }

  if (name === 'query_supabase_count') {
    let supabase = await getSupabase();
    if (!supabase) {
      return JSON.stringify({ error: 'Banco de dados não disponível', count: 0 });
    }
    try {
      let query = supabase.from(parsed.table).select('*', { count: 'exact', head: true });

      if (parsed.filters) {
        for (let key in parsed.filters) {
          if (parsed.filters[key]) query = query.eq(key, parsed.filters[key]);
        }
      }

      if (parsed.search) {
        for (let col in parsed.search) {
          if (parsed.search[col]) query = query.ilike(col, '%' + parsed.search[col] + '%');
        }
      }

      let result = await query;
      if (result.error) {
        return JSON.stringify({ error: result.error.message, count: 0 });
      }

      return JSON.stringify({ count: result.count || 0, success: true });
    } catch (err) {
      return JSON.stringify({ error: err.message, count: 0 });
    }
  }

  return JSON.stringify({ error: 'Ferramenta nao reconhecida' });
}

function formatDirectAnswer(userMessage, toolResults) {
  var allData = [];
  var totalCount = 0;
  var usedCountQuery = false;

  for (var i = 0; i < toolResults.length; i++) {
    try {
      var content = toolResults[i].content || toolResults[i].result;
      var parsed = JSON.parse(content);
      // Usa SEMPRE o count real retornado pelo banco, nunca data.length
      if (parsed.count !== undefined && parsed.count > totalCount) {
        totalCount = parsed.count;
      }
      if (toolResults[i].name === 'query_supabase_count') {
        usedCountQuery = true;
      }
      if (parsed.data && parsed.data.length > 0) {
        allData = allData.concat(parsed.data);
      }
    } catch (e) {}
  }

  if (allData.length === 0 && totalCount === 0) {
    return 'Nenhum dado encontrado.';
  }

var lowerMsg = userMessage.toLowerCase();
  var isCountQuestion = lowerMsg.includes('quant') || lowerMsg.includes('total') || lowerMsg.includes('numero') || lowerMsg.includes('número') || lowerMsg.includes('tem ') || lowerMsg.includes('existe');

  if (isCountQuestion && usedCountQuery && allData.length === 0) {
    return 'Total: ' + totalCount + '.';
  }

  if (isCountQuestion && totalCount > 0 && allData.length === 0) {
    return 'Total: ' + totalCount + '.';
  }

  var lines = [];
  for (var j = 0; j < allData.length; j++) {
    var item = allData[j];
    var name = item.nome_fantasia || item.nome || item.razao_social || 'Item ' + (j + 1);
    var extra = '';
    if (item.cnpj) extra += ' | CNPJ: ' + item.cnpj;
    if (item.cpf) extra += ' | CPF: ' + item.cpf;
    if (item.cargo) extra += ' | Cargo: ' + item.cargo;
    if (item.status) extra += ' | Status: ' + item.status;
    if (item.status_vinculo) extra += ' | Vinculo: ' + item.status_vinculo;
    lines.push('• ' + name + extra);
  }

  // Listagem: mostra o total REAL e os dados coletados
  if (totalCount > allData.length) {
    return 'Total de ' + totalCount + ' registros encontrados (exibindo ' + allData.length + '):\n' + lines.join('\n');
  }

  return 'Total de ' + totalCount + ' registros encontrados:\n' + lines.join('\n');
}

export async function askAI(userMessage, messageHistory) {
  if (!messageHistory || !Array.isArray(messageHistory)) {
    messageHistory = [];
  }

  let messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: userMessage }
  ];

  let hist = messageHistory.slice(-6);
  for (let i = 0; i < hist.length; i++) {
    messages.push(hist[i]);
  }

  try {
    let response = await fetch(OPENAI_BASE + '/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + OPENAI_API_KEY
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        messages: messages,
        tools: TOOLS,
        tool_choice: 'auto',
        temperature: 0.1,
        max_tokens: 4096
      })
    });

    if (!response.ok) {
      let errText = await response.text().catch(function () { return ''; });
      let sanitizedError = sanitizeErrorMessage(errText);
      return { error: 'Erro na API (' + response.status + '): ' + sanitizedError, message: null, history: messages };
    }

    let result = await response.json();

    if (!result.choices || !result.choices[0]) {
      return { error: 'Resposta inválida da API', message: null, history: messages };
    }

    let choice = result.choices[0];
    let msg = choice.message;

    if (msg.tool_calls && msg.tool_calls.length > 0) {
      let msgs2 = messages.slice();
      msgs2.push({
        role: 'assistant',
        content: msg.content || null,
        tool_calls: msg.tool_calls
      });

      let toolResults = [];

      for (let t = 0; t < msg.tool_calls.length; t++) {
        let toolCall = msg.tool_calls[t];
        let toolResult = await executeToolCall(toolCall);

        toolResults.push({
          name: toolCall.function.name,
          result: toolResult
        });

        msgs2.push({
          role: 'tool',
          tool_call_id: toolCall.id,
          content: toolResult
        });
      }

      let response2;
      try {
        response2 = await fetch(OPENAI_BASE + '/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + OPENAI_API_KEY
          },
          body: JSON.stringify({
            model: OPENAI_MODEL,
            messages: msgs2,
            temperature: 0.1,
            max_tokens: 4096
          })
        });
      } catch (fetchErr) {
        let fallbackMsg = formatDirectAnswer(userMessage, toolResults);
        return {
          message: fallbackMsg + '\n\n(Modo offline - resposta gerada a partir dos dados)',
          error: sanitizeErrorMessage(fetchErr.message),
          history: msgs2
        };
      }

      if (!response2.ok) {
        let fallbackMsg2 = formatDirectAnswer(userMessage, toolResults);
        let errText2 = await response2.text().catch(function () { return ''; });
        return {
          message: fallbackMsg2 + '\n\n(Resposta gerada a partir dos dados)',
          error: 'Erro na API (' + response2.status + '): ' + sanitizeErrorMessage(errText2),
          history: msgs2
        };
      }

      let result2;
      try {
        result2 = await response2.json();
      } catch (jsonErr) {
        let fallbackMsg3 = formatDirectAnswer(userMessage, toolResults);
        return {
          message: fallbackMsg3,
          history: msgs2
        };
      }

      if (!result2.choices || !result2.choices[0]) {
        let fallbackMsg4 = formatDirectAnswer(userMessage, toolResults);
        return {
          message: fallbackMsg4,
          history: msgs2
        };
      }

      let finalMsg = result2.choices[0].message.content;

      if (!finalMsg || finalMsg.trim() === '' ||
          finalMsg.includes('processamento') || finalMsg.includes('desculpe') ||
          finalMsg.length < 20) {
        let goodFallback = formatDirectAnswer(userMessage, toolResults);
        finalMsg = goodFallback;
      }

      return {
        message: finalMsg,
        history: msgs2
      };
    }

    if (msg.content) {
      return {
        message: msg.content,
        history: messages
      };
    }

    return {
      message: 'Nao consegui processar sua pergunta. Tente reformular.',
      history: messages
    };

  } catch (err) {
    return { error: 'Erro ao chamar IA: ' + sanitizeErrorMessage(err.message), message: null, history: messages };
  }
}