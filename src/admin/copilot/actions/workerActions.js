import { CopilotActionDefinition } from '../copilotTypes.js';
import { fetchAll } from './paginateHelper.js';

async function getSupabase() {
  if (window.supabase && typeof window.supabase.from === 'function') {
    return window.supabase;
  }
  return null;
}

function formatWorker(worker) {
  const parts = [`\u2022 ${worker.nome}`];
  if (worker.cpf) parts.push(`CPF: ${worker.cpf}`);
  if (worker.cargo) parts.push(`Cargo: ${worker.cargo}`);
  if (worker.status_vinculo) parts.push(`Status: ${worker.status_vinculo}`);
  return parts.join(' | ');
}

export const countWorkersAction = new CopilotActionDefinition(
  'countWorkers',
  'Contar o total de trabalhadores cadastrados',
  'low',
  false,
  null,
  {},
  async () => {
    const supabase = await getSupabase();
    if (!supabase) {
      return { message: 'Banco de dados n\u00e3o dispon\u00edvel.', data: null };
    }

    const { count, error } = await supabase
      .from('trabalhadores')
      .select('*', { count: 'exact', head: true });

    if (error) {
      return { message: `Erro na consulta: ${error.message}`, data: null };
    }

    return {
      message: `Total de trabalhadores cadastrados: ${count ?? 0}.`,
      data: { total: count ?? 0 }
    };
  }
);

export const countWorkersByCompanyAction = new CopilotActionDefinition(
  'countWorkersByCompany',
  'Contar trabalhadores de uma empresa espec\u00edfica',
  'low',
  false,
  null,
  { companyId: { type: 'string', required: true } },
  async (input) => {
    const supabase = await getSupabase();
    if (!supabase) {
      return { message: 'Banco de dados n\u00e3o dispon\u00edvel.', data: null };
    }

    const { count, error } = await supabase
      .from('trabalhadores')
      .select('*', { count: 'exact', head: true })
      .eq('empresa_id', input.companyId);

    if (error) {
      return { message: `Erro na consulta: ${error.message}`, data: null };
    }

    return {
      message: `Total de trabalhadores na empresa: ${count ?? 0}.`,
      data: { total: count ?? 0 }
    };
  }
);

export const listAllWorkersAction = new CopilotActionDefinition(
  'listAllWorkers',
  'Listar todos os trabalhadores cadastrados sem limite',
  'low',
  false,
  null,
  {},
  async () => {
    const supabase = await getSupabase();
    if (!supabase) {
      return { message: 'Banco de dados n\u00e3o dispon\u00edvel.', data: null };
    }

    const { data, total, error } = await fetchAll(
      supabase,
      'trabalhadores',
      'id, nome, cpf, cargo, status_vinculo',
      null,
      null,
      { column: 'nome', ascending: true }
    );

    if (error) {
      return { message: `Erro na consulta: ${error}`, data: null };
    }

    if (!data || data.length === 0) {
      return { message: 'Nenhum trabalhador cadastrado.', data: [] };
    }

    const lista = data.map(formatWorker).join('\n');

    return {
      message: `Total de ${total} trabalhador(es):\n${lista}`,
      data
    };
  }
);

export const findWorkerAction = new CopilotActionDefinition(
  'findWorker',
  'Localizar trabalhador por nome, CPF ou ID',
  'low',
  false,
  null,
  { query: { type: 'string', required: true } },
  async (input) => {
    const supabase = await getSupabase();
    if (!supabase) {
      return { message: 'Banco de dados n\u00e3o dispon\u00edvel.', data: null };
    }

    const q = input.query.toLowerCase();
    const { data, total, error } = await fetchAll(
      supabase,
      'trabalhadores',
      'id, nome, cpf, cargo, data_admissao, status_vinculo, empresa_id',
      null,
      { nome: q, cpf: q },
      { column: 'nome', ascending: true }
    );

    if (error) {
      return { message: `Erro na consulta: ${error}`, data: null };
    }

    if (!data || data.length === 0) {
      return { message: `Nenhum trabalhador encontrado para "${input.query}".`, data: [] };
    }

    const lista = data.map(formatWorker).join('\n');

    return {
      message: `Encontrei ${total} trabalhador(es):\n${lista}`,
      data
    };
  }
);

export const listWorkersByCompanyAction = new CopilotActionDefinition(
  'listWorkersByCompany',
  'Listar todos os trabalhadores de uma empresa específica',
  'low',
  false,
  null,
  { companyId: { type: 'string', required: true } },
  async (input) => {
    const supabase = await getSupabase();
    if (!supabase) {
      return { message: 'Banco de dados não disponível.', data: null };
    }

    const { data, total, error } = await fetchAll(
      supabase,
      'trabalhadores',
      'id, nome, cpf, cargo, status_vinculo',
      { empresa_id: input.companyId },
      null,
      { column: 'nome', ascending: true }
    );

    if (error) {
      return { message: `Erro na consulta: ${error}`, data: null };
    }

    if (!data || data.length === 0) {
      return { message: 'Nenhum trabalhador encontrado para esta empresa.', data: [] };
    }

    const lista = data.map(t =>
      `• ${t.nome} | ${t.cargo || '-'} | ${t.status_vinculo}`
    ).join('\n');

    return {
      message: `Total de ${total} trabalhador(es) na empresa:\n${lista}`,
      data
    };
  }
);