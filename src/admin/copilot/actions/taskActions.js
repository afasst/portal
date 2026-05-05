// ============================================
// A��o do copiloto para proposta de cria��o de tarefa
// ============================================

import { CopilotActionDefinition, CopilotActionStatus } from '../copilotTypes.js';

export const proposeCreateTaskAction = new CopilotActionDefinition(
  'proposeCreateTask',
  'Propor cria��o de uma nova tarefa',
  'medium', // risco
  true,     // exige confirma��o
  null,     // sem permiss�o espec�fica
  { 
    title: { type: 'string', required: true },
    companyId: { type: 'string', required: false },
    dueDate: { type: 'string', required: false },
    priority: { type: 'string', required: false }
  },
  async (input) => {
    // Handler para proposta de cria��o de tarefa
    return { 
      success: true, 
      data: { 
        preview: `Proposta de cria��o de tarefa: ${input.title}`,
        title: input.title,
        companyId: input.companyId
      } 
    };
  }
);