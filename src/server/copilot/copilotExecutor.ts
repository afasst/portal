import { createClient } from '@supabase/supabase-js';
import { getActionById } from './actionRegistry';
import { copilotAudit, type AuditLog } from './copilotAudit';
import type { CopilotContext, ActionResult, ProposedAction, RiskLevel } from './copilotTypes';
import { MATRIX_3x3 } from './copilotTypes';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const serviceKey = import.meta.env.VITE_SUPABASE_SERVICE_KEY;

const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false },
});

async function executeListPendingCompanies(): Promise<ActionResult> {
  const { data, error } = await supabaseAdmin
    .from('empresas')
    .select('id, nome_fantasia, cnpj, status, parceiro_id')
    .eq('status', 'pendente');

  if (error) return { success: false, error: error.message };
  return { success: true, data };
}

async function executeSummarizeCurrentCompany(context: CopilotContext): Promise<ActionResult> {
  const companyId = context.currentCompanyId;
  if (!companyId) return { success: false, error: 'Nenhuma empresa selecionada' };

  const [empresa, trabalhadores, documentos, asos] = await Promise.all([
    supabaseAdmin.from('empresas').select('*').eq('id', companyId).single(),
    supabaseAdmin.from('trabalhadores').select('*').eq('empresa_id', companyId),
    supabaseAdmin.from('documentos').select('*').eq('empresa_id', companyId),
    supabaseAdmin.from('asos').select('*').eq('empresa_id', companyId),
  ]);

  const resumo = {
    empresa: empresa.data,
    totalTrabalhadores: trabalhadores.data?.length || 0,
    trabajadores: trabalhadores.data || [],
    documentos: documentos.data || [],
    asos: asos.data || [],
    asosPendentes: asos.data?.filter((a) => a.status === 'pendente').length || 0,
    asosVencidos: asos.data?.filter((a) => a.status === 'pendente' && a.data_vencimento < new Date().toISOString().split('T')[0]).length || 0,
  };

  return { success: true, data: resumo };
}

async function executeListWorkersWithoutRole(context: CopilotContext): Promise<ActionResult> {
  const companyId = context.currentCompanyId;
  if (!companyId) return { success: false, error: 'Nenhuma empresa selecionada' };

  const { data, error } = await supabaseAdmin
    .from('trabalhadores')
    .select('*')
    .eq('empresa_id', companyId)
    .is('cargo', null)
    .eq('status_vinculo', 'ativo');

  if (error) return { success: false, error: error.message };
  return { success: true, data };
}

async function executeListPendingAsos(context: CopilotContext): Promise<ActionResult> {
  const companyId = context.currentCompanyId;
  if (!companyId) return { success: false, error: 'Nenhuma empresa selecionada' };

  const hoje = new Date().toISOString().split('T')[0];
  const { data, error } = await supabaseAdmin
    .from('asos')
    .select('*, trabalhadores(nome), empresas(nome_fantasia)')
    .eq('empresa_id', companyId)
    .or('status.eq.pendente,data_vencimento.lt.' + hoje)
    .order('data_vencimento', { ascending: true });

  if (error) return { success: false, error: error.message };
  return { success: true, data };
}

async function executeCreateWorker(params: { nome: string; cpf: string; cargo?: string; setor?: string; dataAdmissao?: string }, context: CopilotContext): Promise<ActionResult> {
  const companyId = context.currentCompanyId;
  if (!companyId) return { success: false, error: 'Nenhuma empresa selecionada' };

  const { data, error } = await supabaseAdmin
    .from('trabalhadores')
    .insert({
      empresa_id: companyId,
      nome: params.nome,
      cpf: params.cpf.replace(/\D/g, ''),
      cargo: params.cargo,
      setor: params.setor,
      data_admissao: params.dataAdmissao,
      status_vinculo: 'ativo',
    })
    .select()
    .single();

  if (error) return { success: false, error: error.message };
  return {
    success: true,
    data: data.id,
    createdEntity: { type: 'trabalhador', id: data.id, name: params.nome },
  };
}

async function executeCreateRole(params: { codigo?: string; nome: string }): Promise<ActionResult> {
  const { data, error } = await supabaseAdmin
    .from('cargos')
    .insert({
      codigo: params.codigo,
      nome: params.nome,
    })
    .select()
    .single();

  if (error) return { success: false, error: error.message };
  return {
    success: true,
    data: data.id,
    createdEntity: { type: 'cargo', id: data.id, name: params.nome },
  };
}

async function executeAssignWorkerToRole(params: { trabalhadorId: string; cargo: string }): Promise<ActionResult> {
  const { error } = await supabaseAdmin
    .from('trabalhadores')
    .update({ cargo: params.cargo })
    .eq('id', params.trabalhadorId);

  if (error) return { success: false, error: error.message };
  return { success: true, data: true };
}

async function executeUpdateCompany(params: { nomeFantasia?: string; email?: string; telefone?: string }, context: CopilotContext): Promise<ActionResult> {
  const companyId = context.currentCompanyId;
  if (!companyId) return { success: false, error: 'Nenhuma empresa selecionada' };

  const updates: Record<string, unknown> = {};
  if (params.nomeFantasia) updates.nome_fantasia = params.nomeFantasia;
  if (params.email) updates.email = params.email;
  if (params.telefone) updates.telefone = params.telefone;

  const { error } = await supabaseAdmin
    .from('empresas')
    .update(updates)
    .eq('id', companyId);

  if (error) return { success: false, error: error.message };
  return { success: true, data: true };
}

async function executeCreateRiskInventoryItem(params: {
  gheId: string;
  risco: string;
  grupoRisco: string;
  probabilidade: number;
  severidade: number;
  fonteGeradora?: string;
  exposicaoQualitativa?: string;
}, context: CopilotContext): Promise<ActionResult> {
  const companyId = context.currentCompanyId;
  if (!companyId) return { success: false, error: 'Nenhuma empresa selecionada' };

  const score = MATRIX_3x3.calculateScore(params.probabilidade, params.severidade);
  const grauRisco = MATRIX_3x3.getLevel(score);

  const { data, error } = await supabaseAdmin
    .from('pgr_inventario')
    .insert({
      empresa_id: companyId,
      id_ghe: params.gheId,
      perigo_fator_risco: params.risco,
      grupo_risco: params.grupoRisco,
      probabilidade: params.probabilidade,
      severidade: params.severidade,
      grau_risco: score,
      fonte_geradora: params.fonteGeradora,
      exposicao_qualitativa: params.exposicaoQualitativa || 'Habitual e permanente',
      grupo_exposto: 'Trabalhadores do setor',
    })
    .select()
    .single();

  if (error) return { success: false, error: error.message };
  return {
    success: true,
    data: data.id,
    requiresHumanValidation: true,
    createdEntity: { type: 'risco', id: data.id, name: params.risco },
  };
}

async function executeUpdateRiskInventoryItem(params: {
  riscoId: string;
  probabilidade?: number;
  severidade?: number;
  medidasControle?: string;
}): Promise<ActionResult> {
  const updates: Record<string, unknown> = {};
  if (params.probabilidade) updates.probabilidade = params.probabilidade;
  if (params.severidade) updates.severidade = params.severidade;
  if (params.medidasControle) updates.medidas_controle = params.medidasControle;

  if (params.probabilidade && params.severidade) {
    updates.grau_risco = MATRIX_3x3.calculateScore(params.probabilidade, params.severidade);
  }

  const { error } = await supabaseAdmin
    .from('pgr_inventario')
    .update(updates)
    .eq('id', params.riscoId);

  if (error) return { success: false, error: error.message };
  return { success: true, data: true };
}

async function executeCreateGhe(params: { nome: string; descricao?: string; qtdeTrabalhadores?: number }, context: CopilotContext): Promise<ActionResult> {
  const companyId = context.currentCompanyId;
  if (!companyId) return { success: false, error: 'Nenhuma empresa selecionada' };

  const { data, error } = await supabaseAdmin
    .from('ghe')
    .insert({
      empresa_id: companyId,
      nome: params.nome,
      descricao: params.descricao,
      qtde_trabalhadores: params.qtdeTrabalhadores || 0,
    })
    .select()
    .single();

  if (error) return { success: false, error: error.message };
  return {
    success: true,
    data: data.id,
    createdEntity: { type: 'ghe', id: data.id, name: params.nome },
  };
}

async function executeAssignWorkerToGhe(params: { trabalhadorId: string; gheId: string }): Promise<ActionResult> {
  const { error } = await supabaseAdmin
    .from('trabalhadores')
    .update({ ghe_id: params.gheId })
    .eq('id', params.trabalhadorId);

  if (error) return { success: false, error: error.message };
  return { success: true, data: true };
}

async function executeCreateActionPlanItem(params: {
  inventarioId: string;
  oQue: string;
  quem?: string;
  quando?: string;
  prioridade?: string;
}, context: CopilotContext): Promise<ActionResult> {
  const companyId = context.currentCompanyId;
  if (!companyId) return { success: false, error: 'Nenhuma empresa selecionada' };

  const { data, error } = await supabaseAdmin
    .from('pgr_plano_acao')
    .insert({
      empresa_id: companyId,
      inventario_id: params.inventarioId,
      o_que: params.oQue,
      quem: params.quem,
      quando: params.quando,
      prioridade: params.prioridade || 'media',
      status: 'pendente',
    })
    .select()
    .single();

  if (error) return { success: false, error: error.message };
  return {
    success: true,
    data: data.id,
    requiresHumanValidation: true,
    createdEntity: { type: 'acao', id: data.id, name: params.oQue },
  };
}

async function executeGeneratePgrDraft(params: { empresaId: string }): Promise<ActionResult> {
  const { data: existing } = await supabaseAdmin
    .from('documentos')
    .select('id')
    .eq('empresa_id', params.empresaId)
    .eq('tipo', 'PGR')
    .eq('status', 'draft_ai')
    .single();

  if (existing) {
    return {
      success: true,
      data: existing.id,
      requiresHumanValidation: true,
      createdEntity: { type: 'documento', id: existing.id, name: 'PGR (rascunho)' },
    };
  }

  const { data, error } = await supabaseAdmin
    .from('documentos')
    .insert({
      empresa_id: params.empresaId,
      tipo: 'PGR',
      status: 'draft_ai',
      url: null,
    })
    .select()
    .single();

  if (error) return { success: false, error: error.message };
  return {
    success: true,
    data: data.id,
    requiresHumanValidation: true,
    createdEntity: { type: 'documento', id: data.id, name: 'PGR (rascunho)' },
  };
}

async function executeGeneratePcmsoDraft(params: { empresaId: string }): Promise<ActionResult> {
  const { data: existing } = await supabaseAdmin
    .from('documentos')
    .select('id')
    .eq('empresa_id', params.empresaId)
    .eq('tipo', 'PCMSO')
    .eq('status', 'draft_ai')
    .single();

  if (existing) {
    return {
      success: true,
      data: existing.id,
      requiresHumanValidation: true,
      createdEntity: { type: 'documento', id: existing.id, name: 'PCMSO (rascunho)' },
    };
  }

  const { data, error } = await supabaseAdmin
    .from('documentos')
    .insert({
      empresa_id: params.empresaId,
      tipo: 'PCMSO',
      status: 'draft_ai',
      url: null,
    })
    .select()
    .single();

  if (error) return { success: false, error: error.message };
  return {
    success: true,
    data: data.id,
    requiresHumanValidation: true,
    createdEntity: { type: 'documento', id: data.id, name: 'PCMSO (rascunho)' },
  };
}

async function executeGenerateLtcatDraft(params: { empresaId: string }): Promise<ActionResult> {
  const { data: existing } = await supabaseAdmin
    .from('documentos')
    .select('id')
    .eq('empresa_id', params.empresaId)
    .eq('tipo', 'LTCAT')
    .eq('status', 'draft_ai')
    .single();

  if (existing) {
    return {
      success: true,
      data: existing.id,
      requiresHumanValidation: true,
      createdEntity: { type: 'documento', id: existing.id, name: 'LTCAT (rascunho)' },
    };
  }

  const { data, error } = await supabaseAdmin
    .from('documentos')
    .insert({
      empresa_id: params.empresaId,
      tipo: 'LTCAT',
      status: 'draft_ai',
      url: null,
    })
    .select()
    .single();

  if (error) return { success: false, error: error.message };
  return {
    success: true,
    data: data.id,
    requiresHumanValidation: true,
    createdEntity: { type: 'documento', id: data.id, name: 'LTCAT (rascunho)' },
  };
}

async function executeValidateBeforeIssue(params: { documentoId: string; tipo: string }): Promise<ActionResult> {
  const { data: inventario } = await supabaseAdmin
    .from('pgr_inventario')
    .select('id, perigo_fator_risco, grau_risco')
    .eq('empresa_id', (await supabaseAdmin.from('documentos').select('empresa_id').eq('id', params.documentoId).single()).data?.empresa_id);

  const validacoes = {
    riscosDefinidos: inventario?.length || 0,
    riscosSemGravidade: inventario?.filter((i) => !i.grau_risco).length || 0,
    temPlanoAcao: false,
    recomendacoes: [] as string[],
  };

  if (validacoes.riscosDefinidos === 0) {
    validacoes.recomendacoes.push('Adicione riscos ao inventário antes de emitir');
  }
  if (validacoes.riscosSemGravidade > 0) {
    validacoes.recomendacoes.push('Defina probabilidade e severidade para todos os riscos');
  }

  return { success: true, data: validacoes };
}

const actionExecutors: Record<string, (params: unknown, context: CopilotContext) => Promise<ActionResult>> = {
  listPendingCompanies: () => executeListPendingCompanies(),
  summarizeCurrentCompany: (_p, ctx) => executeSummarizeCurrentCompany(ctx),
  listWorkersWithoutRole: (_p, ctx) => executeListWorkersWithoutRole(ctx),
  listPendingAsos: (_p, ctx) => executeListPendingAsos(ctx),
  createWorker: (p, ctx) => executeCreateWorker(p as { nome: string; cpf: string; cargo?: string; setor?: string; dataAdmissao?: string }, ctx),
  createRole: (p) => executeCreateRole(p as { codigo?: string; nome: string }),
  assignWorkerToRole: (p) => executeAssignWorkerToRole(p as { trabalhadorId: string; cargo: string }),
  updateCompany: (p, ctx) => executeUpdateCompany(p as { nomeFantasia?: string; email?: string; telefone?: string }, ctx),
  createRiskInventoryItem: (p, ctx) => executeCreateRiskInventoryItem(p as {
    gheId: string;
    risco: string;
    grupoRisco: string;
    probabilidade: number;
    severidade: number;
    fonteGeradora?: string;
    exposicaoQualitativa?: string;
  }, ctx),
  updateRiskInventoryItem: (p) => executeUpdateRiskInventoryItem(p as {
    riscoId: string;
    probabilidade?: number;
    severidade?: number;
    medidasControle?: string;
  }),
  createGhe: (p, ctx) => executeCreateGhe(p as { nome: string; descricao?: string; qtdeTrabalhadores?: number }, ctx),
  assignWorkerToGhe: (p) => executeAssignWorkerToGhe(p as { trabalhadorId: string; gheId: string }),
  createActionPlanItem: (p, ctx) => executeCreateActionPlanItem(p as {
    inventarioId: string;
    oQue: string;
    quem?: string;
    quando?: string;
    prioridade?: string;
  }, ctx),
  generatePgrDraft: (p) => executeGeneratePgrDraft(p as { empresaId: string }),
  generatePcmsoDraft: (p) => executeGeneratePcmsoDraft(p as { empresaId: string }),
  generateLtcatDraft: (p) => executeGenerateLtcatDraft(p as { empresaId: string }),
  validateBeforeIssue: (p) => executeValidateBeforeIssue(p as { documentoId: string; tipo: string }),
};

export async function executeAction(
  actionId: string,
  params: Record<string, unknown>,
  userId: string,
  context: CopilotContext
): Promise<ActionResult> {
  const action = getActionById(actionId);
  if (!action) {
    return { success: false, error: 'Ação não encontrada' };
  }

  const auditId = await copilotAudit.startAction(actionId, action.name, userId, params, context, action.riskLevel);

  try {
    const executor = actionExecutors[actionId];
    if (!executor) {
      throw new Error('Executor não implementado');
    }

    const result = await executor(params, context);

    await copilotAudit.completeAction(auditId, result, context);

    return result;
  } catch (error) {
    const errorResult = { success: false, error: (error as Error).message };
    await copilotAudit.failAction(auditId, errorResult);
    return errorResult;
  }
}

export function createProposedAction(
  actionId: string,
  params: Record<string, unknown>,
  context: CopilotContext,
  userId: string
): ProposedAction | null {
  const action = getActionById(actionId);
  if (!action) return null;

  const risk = action.riskLevel;
  let riskDisplay = '';
  switch (risk) {
    case 'low': riskDisplay = '🟢 Baixo'; break;
    case 'medium': riskDisplay = '🟡 Médio'; break;
    case 'high': riskDisplay = '🟠 Alto'; break;
    case 'technical': riskDisplay = '🔵 Técnico'; break;
  }

  if (action.technical) {
    riskDisplay += ' (precisa validação)';
  }
  if (action.createsDraftAi) {
    riskDisplay += ' (rascunho AI)';
  }

  let summary = action.description;
  if (Object.keys(params).length > 0) {
    summary += '\n\nParâmetros: ' + Object.entries(params)
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');
  }

  return {
    id: crypto.randomUUID(),
    action,
    parameters: params,
    context,
    summary,
    riskDisplay,
  };
}