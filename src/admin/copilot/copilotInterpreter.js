// ============================================
// copilotInterpreter.js - Interpretador de Linguagem Natural
// Transforma texto do operador em intenção estruturada
// Prioriza comandos de navegação quando não há query específica
// ============================================

const INTENTS = [
  {
    patterns: ['quantos trabalhadores', 'total trabalhadores', 'numero de trabalhadores', 'quantos funcionarios', 'quantos colaboradores', 'total de trabalhadores', 'total de funcionarios', 'total de colaboradores', 'quantos trabalhadores temos', 'quantos trabalhadores temos no total', 'total de trabalhadores cadastrados'],
    intent: 'countWorkers',
    extractQuery: () => null
  },
  {
    patterns: ['quantas empresas', 'total empresas', 'numero de empresas', 'quantos clientes', 'total de empresas', 'total de clientes', 'numero de clientes', 'quantas empresas temos', 'quantas empresas temos no total', 'total de empresas cadastradas'],
    intent: 'countCompanies',
    extractQuery: () => null
  },
  {
    patterns: ['trabalhadores da empresa', 'trabalhadores do cliente', 'funcionarios da empresa', 'funcionarios do cliente', 'funcionarios da', 'quem trabalha na', 'quem trabalha da', 'trabalhadores de', 'funcionarios de'],
    intent: 'listWorkersByCompany',
    extractQuery: (text) => {
      const m = text.replace(/trabalhadores d[aeo]|funcionarios d[aeo]|quem trabalha na|quem trabalha da|trabalhadores de|funcionarios de|empresa|cliente/g, '').trim();
      return m || null;
    }
  },
  {
    patterns: ['liste todos os trabalhadores', 'lista todos trabalhadores', 'mostre todos trabalhadores', 'todos os trabalhadores', 'lista completa trabalhadores', 'listar trabalhadores', 'listar funcionarios', 'todos trabalhadores', 'lista de trabalhadores', 'lista de funcionarios', 'liste trabalhadores', 'liste funcionarios', 'mostre trabalhadores'],
    intent: 'listAllWorkers',
    extractQuery: () => null
  },
  {
    patterns: ['buscar empresa', 'localizar empresa', 'encontrar empresa', 'acha empresa'],
    intent: 'findCompany',
    extractQuery: (text) => {
      const m = text.replace(/buscar|localizar|encontrar|acha|empresa|cliente/g, '').trim();
      return m || null;
    }
  },
  {
    patterns: ['buscar trabalhador', 'localizar trabalhador', 'encontrar trabalhador', 'acha trabalhador', 'acha funcionario'],
    intent: 'findWorker',
    extractQuery: (text) => {
      const m = text.replace(/buscar|localizar|encontrar|acha|trabalhador|funcionario/g, '').trim();
      return m || null;
    }
  },
  {
    patterns: ['mostre empresa', 'mostrar empresa', 'lista empresa', 'exibe empresa', 'quais empresa', 'liste empresas', 'liste todas as empresas', 'lista completa empresas', 'mostre todas as empresas', 'lista de empresas', 'listar empresas', 'lista das empresas', 'lista de cliente', 'listar cliente', 'lista de clientes', 'listar clientes', 'mostre a lista de empresas', 'exiba todas as empresas', 'quais sao as empresas', 'liste todas', 'lista completa', 'mostre todas', 'liste todas as'],
    intent: 'listAllCompanies',
    extractQuery: () => null
  },
  {
    patterns: ['pendencia', 'pendência', 'pendente', 'urgente', 'critico', 'crítico', 'alerta', 'vencido'],
    intent: 'listPendingCompanies',
    extractQuery: () => null
  },
  {
    patterns: ['resumo da empresa', 'resumo do cliente', 'status da empresa', 'situacao da empresa', 'situação da empresa'],
    intent: 'getCompanySummary',
    extractQuery: (text) => {
      const m = text.replace(/resumo da empresa|resumo do cliente|status da empresa|situacao da empresa|situação da empresa/g, '').trim();
      return m || null;
    }
  },
  {
    patterns: ['ajuda', 'help', 'o que voce faz', 'o que voce faz', 'comandos', 'pode fazer'],
    intent: 'help',
    extractQuery: () => null
  }
];

export function interpret(text) {
  const normalized = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

  for (const entry of INTENTS) {
    for (const pattern of entry.patterns) {
      if (normalized.includes(pattern)) {
        const query = entry.extractQuery ? entry.extractQuery(normalized) : null;
        return {
          intent: entry.intent,
          confidence: 0.85,
          entities: query ? { query } : {}
        };
      }
    }
  }

  return {
    intent: 'unknown',
    confidence: 0,
    entities: {}
  };
}