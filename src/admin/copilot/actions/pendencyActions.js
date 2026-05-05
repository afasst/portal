// ============================================
// pendencyActions.js - Ações de consulta de pendências
// ============================================

import { CopilotActionDefinition } from '../copilotTypes.js';

async function getSupabase() {
  if (window.supabase && typeof window.supabase.from === 'function') {
    return window.supabase;
  }
  return null;
}

export const listPendingCompaniesAction = new CopilotActionDefinition(
  'listPendingCompanies',
  'Listar empresas com pendências operacionais',
  'low',
  false,
  null,
  {},
  async (input) => {
    const supabase = await getSupabase();
    if (!supabase) {
      return { message: 'Banco de dados não disponível.', data: null };
    }

    const { count: totalAsos, error: countError } = await supabase
      .from('asos')
      .select('*', { count: 'exact', head: true })
      .lt('data_vencimento', new Date().toISOString().split('T')[0])
      .neq('status', 'realizado');

    if (countError) {
      return { message: `Erro ao consultar pendências: ${countError.message}`, data: null };
    }

    if (!totalAsos || totalAsos === 0) {
      return { message: 'Nenhuma empresa com pendências críticas encontrada.', data: [] };
    }

    const PAGE_SIZE = 1000;
    let allAsos = [];

    for (let start = 0; start < totalAsos; start += PAGE_SIZE) {
      const end = start + PAGE_SIZE - 1;
      const { data: page, error: pageError } = await supabase
        .from('asos')
        .select('trabalhador_id, data_vencimento, status, trabalhadores!inner(empresa_id, empresas!inner(id, nome_fantasia))')
        .lt('data_vencimento', new Date().toISOString().split('T')[0])
        .neq('status', 'realizado')
        .range(start, end);

      if (pageError) {
        return { message: `Erro ao consultar pendências: ${pageError.message}`, data: null };
      }

      if (page) {
        allAsos = allAsos.concat(page);
      }
    }

    const empresasPendentes = new Map();
    if (allAsos) {
      allAsos.forEach(a => {
        const emp = a.trabalhadores?.empresas;
        if (emp) {
          const count = empresasPendentes.get(emp.id) || { nome: emp.nome_fantasia, asos: 0 };
          count.asos += 1;
          empresasPendentes.set(emp.id, count);
        }
      });
    }

    if (empresasPendentes.size === 0) {
      return { message: 'Nenhuma empresa com pendências críticas encontrada.', data: [] };
    }

    const lista = Array.from(empresasPendentes.entries()).map(([id, info]) =>
      `• ${info.nome} — ${info.asos} ASO(s) vencido(s)`
    ).join('\n');

    return {
      message: `Total de ${totalAsos} ASO(s) vencido(s). Empresas com pendências (${empresasPendentes.size}):\n${lista}`,
      data: Array.from(empresasPendentes.entries()).map(([id, info]) => ({ id, ...info }))
    };
  }
);

export const getCompanySummaryAction = new CopilotActionDefinition(
  'getCompanySummary',
  'Obter resumo completo de uma empresa (trabalhadores, ASOs, documentos)',
  'low',
  false,
  null,
  { companyId: { type: 'string', required: true } },
  async (input) => {
    const supabase = await getSupabase();
    if (!supabase) {
      return { message: 'Banco de dados não disponível.', data: null };
    }

    const { data: emp } = await supabase
      .from('empresas')
      .select('id, nome_fantasia, cnpj, status')
      .eq('id', input.companyId)
      .single();

    if (!emp) {
      return { message: 'Empresa não encontrada.', data: null };
    }

    const { count: totalWorkers } = await supabase
      .from('trabalhadores')
      .select('*', { count: 'exact', head: true })
      .eq('empresa_id', input.companyId);

    const { count: ativos } = await supabase
      .from('trabalhadores')
      .select('*', { count: 'exact', head: true })
      .eq('empresa_id', input.companyId)
      .eq('status_vinculo', 'ativo');

    const hoje = new Date().toISOString().split('T')[0];
    const { count: asosVenc } = await supabase
      .from('asos')
      .select('*', { count: 'exact', head: true })
      .eq('empresa_id', input.companyId)
      .lt('data_vencimento', hoje)
      .neq('status', 'realizado');

    const msg = [
      `Resumo da empresa **${emp.nome_fantasia}**:`,
      `• Status: ${emp.status}`,
      `• Total de trabalhadores: ${totalWorkers} (${ativos} ativos)`,
      `• ASOs vencidos: ${asosVenc || 0}`,
    ].join('\n');

    return {
      message: msg,
      data: {
        empresa: emp,
        totalTrabalhadores: totalWorkers,
        ativos,
        asosVencidos: asosVenc || 0
      }
    };
  }
);