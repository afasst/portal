import { CopilotActionDefinition } from '../copilotTypes.js';
import { fetchAll } from './paginateHelper.js';

async function getSupabase() {
  if (window.supabase && typeof window.supabase.from === 'function') {
    return window.supabase;
  }
  return null;
}

function formatCompany(company) {
  const parts = [`• ${company.nome_fantasia || company.razao_social}`];
  if (company.cnpj) parts.push(`CNPJ: ${company.cnpj}`);
  if (company.status) parts.push(`Status: ${company.status}`);
  return parts.join(' | ');
}

export const countCompaniesAction = new CopilotActionDefinition(
  'countCompanies',
  'Contar o total de empresas cadastradas',
  'low',
  false,
  null,
  {},
  async () => {
    const supabase = await getSupabase();
    if (!supabase) {
      return { message: 'Banco de dados não disponível.', data: null };
    }

    const { count, error } = await supabase
      .from('empresas')
      .select('*', { count: 'exact', head: true });

    if (error) {
      return { message: `Erro na consulta: ${error.message}`, data: null };
    }

    return {
      message: `Total de empresas cadastradas: ${count ?? 0}.`,
      data: { total: count ?? 0 }
    };
  }
);

export const listAllCompaniesAction = new CopilotActionDefinition(
  'listAllCompanies',
  'Listar todas as empresas cadastradas sem limite',
  'low',
  false,
  null,
  {},
  async () => {
    const supabase = await getSupabase();
    if (!supabase) {
      return { message: 'Banco de dados não disponível.', data: null };
    }

    const { data, total, error } = await fetchAll(
      supabase,
      'empresas',
      'id, nome_fantasia, razao_social, cnpj, status',
      null,
      null,
      { column: 'nome_fantasia', ascending: true }
    );

    if (error) {
      return { message: `Erro na consulta: ${error}`, data: null };
    }

    if (!data || data.length === 0) {
      return { message: 'Nenhuma empresa cadastrada.', data: [] };
    }

    const lista = data.map(formatCompany).join('\n');

    return {
      message: `Total de ${total} empresa(s):\n${lista}`,
      data
    };
  }
);

export const findCompanyAction = new CopilotActionDefinition(
  'findCompany',
  'Localizar empresa pelo nome, CNPJ ou ID',
  'low',
  false,
  null,
  { query: { type: 'string', required: true } },
  async (input) => {
    const supabase = await getSupabase();
    if (!supabase) {
      return { message: 'Banco de dados não disponível. Tente novamente.', data: null };
    }

    const q = input.query.toLowerCase();
    const { data, total, error } = await fetchAll(
      supabase,
      'empresas',
      'id, nome_fantasia, razao_social, cnpj, status, created_at',
      null,
      { nome_fantasia: q, razao_social: q, cnpj: q },
      { column: 'nome_fantasia', ascending: true }
    );

    if (error) {
      return { message: `Erro na consulta: ${error}`, data: null };
    }

    if (!data || data.length === 0) {
      return { message: `Nenhuma empresa encontrada para "${input.query}".`, data: [] };
    }

    const lista = data.map(formatCompany).join('\n');

    return {
      message: `Encontrei ${total} empresa(s):\n${lista}`,
      data
    };
  }
);

export const getCompanyOperationalStatusAction = new CopilotActionDefinition(
  'getCompanyOperationalStatus',
  'Obter status operacional completo de uma empresa',
  'low',
  false,
  null,
  { companyId: { type: 'string', required: true } },
  async (input) => {
    const supabase = await getSupabase();
    if (!supabase) {
      return { message: 'Banco de dados não disponível.', data: null };
    }

    const { data: emp, error } = await supabase
      .from('empresas')
      .select('id, nome_fantasia, razao_social, cnpj, status')
      .eq('id', input.companyId)
      .single();

    if (error || !emp) {
      return { message: `Empresa não encontrada.`, data: null };
    }

    return {
      message: `Status da empresa ${emp.nome_fantasia}:\n• Status: ${emp.status}\n• CNPJ: ${emp.cnpj || '-'}`,
      data: emp
    };
  }
);