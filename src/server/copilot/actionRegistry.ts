import type { ActionDefinition, CopilotContext } from './copilotTypes';

export const actionRegistry: Record<string, ActionDefinition> = {
  listPendingCompanies: {
    id: 'listPendingCompanies',
    name: 'listPendingCompanies',
    description: 'Lista empresas com status pendente ou que precisam de atenção',
    schema: {
      name: 'listPendingCompanies',
      description: 'Lista empresas pendentes',
      parameters: {},
      returns: { type: 'array', description: 'Lista de empresas pendentes' },
    },
    riskLevel: 'low',
    requiresConfirmation: false,
    technical: false,
    createsDraftAi: false,
    category: 'operacional',
  },

  summarizeCurrentCompany: {
    id: 'summarizeCurrentCompany',
    name: 'summarizeCurrentCompany',
    description: 'Resume dados da empresa atual incluindo trabalhadores, documentos e conformity',
    schema: {
      name: 'summarizeCurrentCompany',
      description: 'Resumo da empresa atual',
      parameters: {},
      returns: { type: 'object', description: 'Resumo completo da empresa' },
    },
    riskLevel: 'low',
    requiresConfirmation: false,
    technical: false,
    createsDraftAi: false,
    category: 'operacional',
  },

  listWorkersWithoutRole: {
    id: 'listWorkersWithoutRole',
    name: 'listWorkersWithoutRole',
    description: 'Lista trabalhadores sem função/cargo definida',
    schema: {
      name: 'listWorkersWithoutRole',
      description: 'Lista trabalhadores sem cargo',
      parameters: {},
      returns: { type: 'array', description: 'Lista de trabalhadores' },
    },
    riskLevel: 'low',
    requiresConfirmation: false,
    technical: false,
    createsDraftAi: false,
    category: 'operacional',
  },

  listPendingAsos: {
    id: 'listPendingAsos',
    name: 'listPendingAsos',
    description: 'Lista ASOs pendentes ou vencidos',
    schema: {
      name: 'listPendingAsos',
      description: 'Lista ASOs pendentes',
      parameters: {},
      returns: { type: 'array', description: 'Lista de ASOs' },
    },
    riskLevel: 'low',
    requiresConfirmation: false,
    technical: false,
    createsDraftAi: false,
    category: 'operacional',
  },

  createWorker: {
    id: 'createWorker',
    name: 'createWorker',
    description: 'Cria um novo trabalhador para a empresa atual',
    schema: {
      name: 'createWorker',
      description: 'Cria trabalhador',
      parameters: {
        nome: { type: 'string', required: true, description: 'Nome completo' },
        cpf: { type: 'string', required: true, description: 'CPF (apenas números)', validation: '11 dígitos' },
        cargo: { type: 'string', required: false, description: 'Cargo/Função' },
        setor: { type: 'string', required: false, description: 'Setor' },
        dataAdmissao: { type: 'date', required: false, description: 'Data de admissão' },
      },
      returns: { type: 'uuid', description: 'ID do trabalhador criado' },
    },
    riskLevel: 'medium',
    requiresConfirmation: true,
    technical: false,
    createsDraftAi: false,
    category: 'operacional',
  },

  createRole: {
    id: 'createRole',
    name: 'createRole',
    description: 'Cria um novo cargo na base de dados',
    schema: {
      name: 'createRole',
      description: 'Cria cargo',
      parameters: {
        codigo: { type: 'string', required: false, description: 'Código CBO' },
        nome: { type: 'string', required: true, description: 'Nome do cargo' },
      },
      returns: { type: 'uuid', description: 'ID do cargo criado' },
    },
    riskLevel: 'low',
    requiresConfirmation: true,
    technical: false,
    createsDraftAi: false,
    category: 'operacional',
  },

  assignWorkerToRole: {
    id: 'assignWorkerToRole',
    name: 'assignWorkerToRole',
    description: 'Atribui um cargo a um trabalhador',
    schema: {
      name: 'assignWorkerToRole',
      description: 'Atribui cargo',
      parameters: {
        trabalhadorId: { type: 'uuid', required: true, description: 'ID do trabalhador' },
        cargo: { type: 'string', required: true, description: 'Nome do cargo' },
      },
      returns: { type: 'boolean', description: 'Sucesso' },
    },
    riskLevel: 'medium',
    requiresConfirmation: true,
    technical: false,
    createsDraftAi: false,
    category: 'operacional',
  },

  updateCompany: {
    id: 'updateCompany',
    name: 'updateCompany',
    description: 'Atualiza dados da empresa atual',
    schema: {
      name: 'updateCompany',
      description: 'Atualiza empresa',
      parameters: {
        nomeFantasia: { type: 'string', required: false, description: 'Nome fantasia' },
        email: { type: 'string', required: false, description: 'E-mail' },
        telefone: { type: 'string', required: false, description: 'Telefone' },
      },
      returns: { type: 'boolean', description: 'Sucesso' },
    },
    riskLevel: 'medium',
    requiresConfirmation: true,
    technical: false,
    createsDraftAi: false,
    category: 'operacional',
  },

  createRiskInventoryItem: {
    id: 'createRiskInventoryItem',
    name: 'createRiskInventoryItem',
    description: 'Cria item no inventário de riscos do PGR',
    schema: {
      name: 'createRiskInventoryItem',
      description: 'Cria risco no inventário',
      parameters: {
        gheId: { type: 'uuid', required: true, description: 'ID do GHE' },
        risco: { type: 'string', required: true, description: 'Nome do risco' },
        grupoRisco: { type: 'string', required: true, description: 'Grupo (Físico, Químico, Biológico, Ergonômico, Mecânico, Elétrico)' },
        probabilidade: { type: 'number', required: true, description: 'Probabilidade 1-3', validation: '1, 2 ou 3' },
        severidade: { type: 'number', required: true, description: 'Severidade 1-3', validation: '1, 2 ou 3' },
        fonteGeradora: { type: 'string', required: false, description: 'Fonte geradora' },
        exposicaoQualitativa: { type: 'string', required: false, description: 'Exposição qualitativa' },
      },
      returns: { type: 'uuid', description: 'ID do risco criado' },
    },
    riskLevel: 'technical',
    requiresConfirmation: true,
    technical: true,
    createsDraftAi: true,
    category: 'sst',
  },

  updateRiskInventoryItem: {
    id: 'updateRiskInventoryItem',
    name: 'updateRiskInventoryItem',
    description: 'Atualiza item do inventário de riscos',
    schema: {
      name: 'updateRiskInventoryItem',
      description: 'Atualiza risco',
      parameters: {
        riscoId: { type: 'uuid', required: true, description: 'ID do risco' },
        probabilidade: { type: 'number', required: false, description: 'Probabilidade 1-3' },
        severidade: { type: 'number', required: false, description: 'Severidade 1-3' },
        medidasControle: { type: 'string', required: false, description: 'Medidas de controle' },
      },
      returns: { type: 'boolean', description: 'Sucesso' },
    },
    riskLevel: 'technical',
    requiresConfirmation: true,
    technical: true,
    createsDraftAi: true,
    category: 'sst',
  },

  createGhe: {
    id: 'createGhe',
    name: 'createGhe',
    description: 'Cria Grupo Homogêneo de Exposição (GHE)',
    schema: {
      name: 'createGhe',
      description: 'Cria GHE',
      parameters: {
        nome: { type: 'string', required: true, description: 'Nome do GHE' },
        descricao: { type: 'string', required: false, description: 'Descrição' },
        QtdeTrabalhadores: { type: 'number', required: false, description: 'Quantidade de trabalhadores' },
      },
      returns: { type: 'uuid', description: 'ID do GHE criado' },
    },
    riskLevel: 'technical',
    requiresConfirmation: true,
    technical: true,
    createsDraftAi: false,
    category: 'sst',
  },

  assignWorkerToGhe: {
    id: 'assignWorkerToGhe',
    name: 'assignWorkerToGhe',
    description: 'Associa trabalhador a um GHE',
    schema: {
      name: 'assignWorkerToGhe',
      description: 'Associa trabalhador ao GHE',
      parameters: {
        trabalhadorId: { type: 'uuid', required: true, description: 'ID do trabalhador' },
        gheId: { type: 'uuid', required: true, description: 'ID do GHE' },
      },
      returns: { type: 'boolean', description: 'Sucesso' },
    },
    riskLevel: 'technical',
    requiresConfirmation: true,
    technical: true,
    createsDraftAi: false,
    category: 'sst',
  },

  createActionPlanItem: {
    id: 'createActionPlanItem',
    name: 'createActionPlanItem',
    description: 'Cria item no plano de ação do PGR',
    schema: {
      name: 'createActionPlanItem',
      description: 'Cria ação no plano',
      parameters: {
        inventarioId: { type: 'uuid', required: true, description: 'ID do inventário' },
        oQue: { type: 'string', required: true, description: 'O que fazer' },
        quem: { type: 'string', required: false, description: 'Responsável' },
        quando: { type: 'date', required: false, description: 'Prazo' },
        prioridade: { type: 'string', required: false, description: 'Prioridade (alta, media, baixa)' },
      },
      returns: { type: 'uuid', description: 'ID da ação criada' },
    },
    riskLevel: 'technical',
    requiresConfirmation: true,
    technical: true,
    createsDraftAi: true,
    category: 'sst',
  },

  generatePgrDraft: {
    id: 'generatePgrDraft',
    name: 'generatePgrDraft',
    description: 'Gera rascunho de PGR baseado nos riscos identificados',
    schema: {
      name: 'generatePgrDraft',
      description: 'Gera rascunho PGR',
      parameters: {
        empresaId: { type: 'uuid', required: true, description: 'ID da empresa' },
      },
      returns: { type: 'uuid', description: 'ID do documento criado' },
    },
    riskLevel: 'technical',
    requiresConfirmation: true,
    technical: true,
    createsDraftAi: true,
    category: 'documento',
  },

  generatePcmsoDraft: {
    id: 'generatePcmsoDraft',
    name: 'generatePcmsoDraft',
    description: 'Gera rascunho de PCMSO baseado nos riscos e exames',
    schema: {
      name: 'generatePcmsoDraft',
      description: 'Gera rascunho PCMSO',
      parameters: {
        empresaId: { type: 'uuid', required: true, description: 'ID da empresa' },
      },
      returns: { type: 'uuid', description: 'ID do documento criado' },
    },
    riskLevel: 'technical',
    requiresConfirmation: true,
    technical: true,
    createsDraftAi: true,
    category: 'documento',
  },

  generateLtcatDraft: {
    id: 'generateLtcatDraft',
    name: 'generateLtcatDraft',
    description: 'Gera rascunho de LTCAT paraEmpresa',
    schema: {
      name: 'generateLtcatDraft',
      description: 'Gera rascunho LTCAT',
      parameters: {
        empresaId: { type: 'uuid', required: true, description: 'ID da empresa' },
      },
      returns: { type: 'uuid', description: 'ID do documento criado' },
    },
    riskLevel: 'technical',
    requiresConfirmation: true,
    technical: true,
    createsDraftAi: true,
    category: 'documento',
  },

  validateBeforeIssue: {
    id: 'validateBeforeIssue',
    name: 'validateBeforeIssue',
    description: 'Valida documentos SST antes da emissão',
    schema: {
      name: 'validateBeforeIssue',
      description: 'Valida documentos',
      parameters: {
        documentoId: { type: 'uuid', required: true, description: 'ID do documento' },
        tipo: { type: 'string', required: true, description: 'Tipo (PGR, PCMSO, LTCAT)' },
      },
      returns: { type: 'object', description: 'Resultado da validação' },
    },
    riskLevel: 'high',
    requiresConfirmation: false,
    technical: true,
    createsDraftAi: false,
    category: 'documento',
  },
};

export function getActionById(id: string): ActionDefinition | undefined {
  return actionRegistry[id];
}

export function getActionsByCategory(category: string): ActionDefinition[] {
  return Object.values(actionRegistry).filter((a) => a.category === category);
}

export function getActionsByRiskLevel(riskLevel: string): ActionDefinition[] {
  return Object.values(actionRegistry).filter((a) => a.riskLevel === riskLevel);
}

export function getTechnicalActions(): ActionDefinition[] {
  return Object.values(actionRegistry).filter((a) => a.technical);
}