import { supabase, empresaLogada } from '../supabase.js';
import { carregarExames } from './exames.jsx';

let todosTrabalhadores = [];

export async function carregarEquipe() {
    const container = document.getElementById('container-equipe');
    if(!container) return;
    
    container.innerHTML = `<div class="col-span-full py-12 text-center opacity-30"><i class="ph ph-spinner-gap animate-spin text-4xl mb-2"></i><p class="text-[10px] font-black uppercase">Carregando...</p></div>`;
    
    const { data: trabs } = await supabase.from('trabalhadores').select('*').eq('empresa_id', empresaLogada.id).order('nome');
    todosTrabalhadores = trabs || [];
    renderizarEquipe(todosTrabalhadores);
}

function renderizarEquipe(trabs) {
    const container = document.getElementById('container-equipe');
    if(!container) return;
    
    if(trabs && trabs.length > 0) {
        container.innerHTML = trabs.map(t => {
            const situacao = t.situacao || 'ativo';
            const situacaoLabel = { ativo: 'Ativo', ferias: 'Ferias', afastado: 'Afastado', licenca: 'Licenca', desligado: 'Desligado' }[situacao] || 'Ativo';
            const situacaoCor = { ativo: 'text-green-500 bg-green-500/10', ferias: 'text-yellow-500 bg-yellow-500/10', afastado: 'text-orange-500 bg-orange-500/10', licenca: 'text-purple-500 bg-purple-500/10', desligado: 'text-red-500 bg-red-500/10' }[situacao] || 'text-green-500 bg-green-500/10';
            
            return `
                <div class="card p-4 flex items-center justify-between group hover:border-afa-brand/30 transition-all">
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-2 mb-1">
                            <p class="text-sm font-bold text-content-primary truncate">${t.nome || 'Sem nome'}</p>
                            <span class="px-2 py-0.5 ${situacaoCor} text-[8px] font-black uppercase rounded">${situacaoLabel}</span>
                        </div>
                        <p class="text-[10px] text-content-muted uppercase font-black tracking-widest">${t.funcao || t.cargo || '-'} - ${t.setor || 'Sem setor'}</p>
                    </div>
                    <div class="flex gap-2">
                        <button onclick="abrirModalFuncionario('${t.id}')" class="w-8 h-8 rounded-lg bg-surface-element flex items-center justify-center text-content-muted hover:text-content-primary hover:bg-surface-card transition-all">
                            <i class="ph ph-pencil"></i>
                        </button>
                        <button onclick="excluirFuncionario('${t.id}')" class="w-8 h-8 rounded-lg bg-surface-element flex items-center justify-center text-content-muted hover:text-afa-brand hover:bg-afa-brand/10 transition-all">
                            <i class="ph ph-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    } else {
        container.innerHTML = `<div class="col-span-full py-12 text-center opacity-30 border-2 border-dashed border-surface-border rounded-3xl"><i class="ph ph-users text-4xl mb-2"></i><p class="text-[10px] font-black uppercase">Nenhum trabalhador cadastrado</p></div>`;
    }
}

export function filtrarEquipe() {
    const busca = document.getElementById('busca-equipe')?.value?.toLowerCase() || '';
    if(!busca) {
        renderizarEquipe(todosTrabalhadores);
        return;
    }
    const filtrados = todosTrabalhadores.filter(t => 
        (t.nome || '').toLowerCase().includes(busca) || 
        (t.funcao || '').toLowerCase().includes(busca) ||
        (t.cargo || '').toLowerCase().includes(busca) ||
        (t.setor || '').toLowerCase().includes(busca)
    );
    renderizarEquipe(filtrados);
}

export function abrirModalFuncionario(id = null) {
    const modal = document.getElementById('modal-funcionario');
    const form = document.getElementById('form-funcionario');
    const fCargo = document.getElementById('f-cargo');
    const title = document.getElementById('modal-funcionario-title');
    
    if(!modal || !form) return;

    form.reset();
    document.getElementById('f-id').value = id || '';
    if(title) title.innerText = id ? 'Editar Vida' : 'Nova Vida';
    
    if(id) {
        supabase.from('trabalhadores').select('*').eq('id', id).single().then(({data}) => {
            if(data) {
                document.getElementById('f-nome').value = data.nome || '';
                document.getElementById('f-cpf').value = data.cpf || '';
                document.getElementById('f-matricula_esocial').value = data.matricula_esocial || '';
                document.getElementById('f-data_nascimento').value = data.data_nascimento || '';
                document.getElementById('f-sexo').value = data.sexo || '';
                document.getElementById('f-funcao').value = data.funcao || '';
                document.getElementById('f-descricao_atividades').value = data.descricao_atividades || '';
                document.getElementById('f-situacao').value = data.situacao || 'ativo';
                if(fCargo) {
                    fCargo.value = data.cargo || '';
                    fCargo.setAttribute('data-original', data.cargo || '');
                }
                document.getElementById('f-admissao').value = data.data_admissao || '';
                document.getElementById('f-periodicidade').value = data.periodicidade_exame_meses || 24;
            }
        });
    } else {
        if(fCargo) fCargo.removeAttribute('data-original');
        document.getElementById('f-periodicidade').value = 24;
        document.getElementById('f-data_nascimento').value = '';
        document.getElementById('f-sexo').value = '';
        document.getElementById('f-funcao').value = '';
        document.getElementById('f-descricao_atividades').value = '';
        document.getElementById('f-situacao').value = 'ativo';
    }
    
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

export function fecharModal() {
    document.getElementById('modal-funcionario')?.classList.add('hidden');
}

export async function salvarFuncionario(e) {
    e.preventDefault();
    const cpf = document.getElementById('f-cpf').value.replace(/\D/g, '');
    if(cpf.length !== 11) { alert('CPF deve ter 11 digitos'); return; }
    
    const matricula = document.getElementById('f-matricula_esocial')?.value?.trim();
    if(!matricula) { alert('Matricula eSocial e obrigatoria'); return; }
    
    const id = document.getElementById('f-id').value;
    const fCargo = document.getElementById('f-cargo');
    const cargoAnterior = fCargo?.getAttribute('data-original');
    const novoCargo = fCargo?.value;

    const payload = {
        empresa_id: empresaLogada.id,
        nome: document.getElementById('f-nome').value,
        cpf: cpf,
        matricula_esocial: matricula,
        data_nascimento: document.getElementById('f-data_nascimento').value || null,
        sexo: document.getElementById('f-sexo').value || null,
        funcao: document.getElementById('f-funcao').value || null,
        descricao_atividades: document.getElementById('f-descricao_atividades').value || null,
        situacao: document.getElementById('f-situacao').value || 'ativo',
        data_admissao: document.getElementById('f-admissao').value || null,
        periodicidade_exame_meses: parseInt(document.getElementById('f-periodicidade').value) || 24,
        status_vinculo: document.getElementById('f-situacao').value === 'desligado' ? 'inativo' : 'ativo'
    };

    const req = id ? supabase.from('trabalhadores').update(payload).eq('id', id) : supabase.from('trabalhadores').insert(payload);
    const { error } = await req;
    
    if(!error) {
        if (id && cargoAnterior && cargoAnterior !== novoCargo) {
            await supabase.from('movimentacoes_mensais').insert({
                empresa_id: empresaLogada.id,
                tipo_envio: 'alerta_sst',
                dados_extraidos: { tipo: 'alteracao_cargo', trabalhador: payload.nome, de: cargoAnterior, para: novoCargo },
                mes_referencia: new Date().toISOString()
            });
        }

        alert(id ? 'Atualizado!' : 'Inserido!');
        fecharModal();
        carregarEquipe();
        carregarExames();
    } else {
        alert('Erro: ' + error.message);
    }
}

export async function excluirFuncionario(id) {
    if(!confirm('Excluir este trabalhador?')) return;
    const { error } = await supabase.from('trabalhadores').delete().eq('id', id);
    if(!error) {
        carregarEquipe();
        carregarExames();
    }
}

window.carregarEquipe = carregarEquipe;
window.abrirModalFuncionario = abrirModalFuncionario;
window.fecharModal = fecharModal;
window.salvarFuncionario = salvarFuncionario;
window.excluirFuncionario = excluirFuncionario;
window.filtrarEquipe = filtrarEquipe;
