import { supabase, empresaLogada } from '../supabase.js';
import { formatDate } from '../main.js';

let asoType = 'existente';

export async function carregarExames(filtro = 'todos') {
    const container = document.getElementById('container-exames');
    const pedidoContainer = document.getElementById('container-pedidos-aso');
    if(!container || !pedidoContainer) return;

    const { data: trabs } = await supabase.from('trabalhadores').select('*, asos(*)').eq('empresa_id', empresaLogada.id).eq('status_vinculo', 'ativo');
    
    if(trabs && trabs.length > 0) {
        let filtered = trabs;
        if(filtro === 'vencidos') filtered = trabs.filter(t => t.asos?.some(a => new Date(a.data_vencimento) < new Date()));
        if(filtro === 'pendentes') filtered = trabs.filter(t => !t.asos || t.asos.length === 0);

        container.innerHTML = filtered.map(t => {
            const ultimoAso = t.asos?.sort((a,b) => new Date(b.data_vencimento) - new Date(a.data_vencimento))[0];
            let statusColor = 'text-green-500';
            let statusBg = 'bg-green-500/10';
            let label = 'Regular';

            if(!ultimoAso) { statusColor = 'text-afa-brand'; statusBg = 'bg-afa-brand/10'; label = 'Pendente'; }
            else if(new Date(ultimoAso.data_vencimento) < new Date()) { statusColor = 'text-afa-brand'; statusBg = 'bg-afa-brand/10'; label = 'Vencido'; }

            const nome = t.nome || 'Sem nome';
            const cargo = t.cargo || 'Cargo não definido';
            const ini = nome.substring(0,2).toUpperCase();
            const vcto = ultimoAso ? formatDate(ultimoAso.data_vencimento) : 'Sem Registro';
            
            return `
                <div class="card p-5 group hover:border-afa-brand/30 transition-all">
                    <div class="flex justify-between items-start mb-4">
                        <div class="w-10 h-10 rounded-xl bg-surface-element flex items-center justify-center font-black text-xs group-hover:bg-afa-brand group-hover:text-white transition-all">
                            ${ini}
                        </div>
                        <span class="${statusBg} ${statusColor} text-[9px] font-black px-2 py-1 rounded-lg uppercase tracking-widest border border-current/10">
                            ${label}
                        </span>
                    </div>
                    <h4 class="text-sm font-bold text-content-primary mb-1">${nome}</h4>
                    <p class="text-[10px] text-content-muted uppercase font-bold tracking-tighter mb-4">${cargo}</p>
                    
                    <div class="flex justify-between items-center pt-4 border-t border-surface-border">
                        <div>
                            <p class="text-[9px] text-content-muted uppercase font-bold">Vcto. ASO</p>
                            <p class="text-[11px] font-black ${statusColor}">${vcto}</p>
                        </div>
                        <div class="flex items-center gap-2">
                             ${ultimoAso?.url_documento ? `<a href="${ultimoAso.url_documento}" target="_blank" class="text-content-muted hover:text-afa-brand"><i class="ph ph-file-text text-lg"></i></a>` : ''}
                             <button onclick="abrirModalAso('${t.id}')" class="text-content-muted hover:text-afa-brand" title="Nova Solicitação"><i class="ph ph-plus-circle text-lg"></i></button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    } else {
        container.innerHTML = `<div class="col-span-full py-12 text-center opacity-30 border-2 border-dashed border-surface-border rounded-3xl"><i class="ph ph-users text-4xl mb-2"></i><p class="text-[10px] font-black uppercase">Nenhum trabalhador ativo</p></div>`;
    }

    const { data: pedidos } = await supabase.from('solicitacoes_aso').select('*, trabalhadores(nome)').eq('empresa_id', empresaLogada.id).eq('status', 'pendente');
    if(pedidos) {
        if(pedidos.length === 0) {
            pedidoContainer.innerHTML = `<p class="text-[10px] text-content-muted italic uppercase text-center py-4">Sem solicitações pendentes</p>`;
        } else {
            pedidoContainer.innerHTML = pedidos.map(p => `
                <div class="flex items-center justify-between p-3 glass rounded-xl border-afa-brand/10">
                    <div class="flex items-center gap-3">
                        <i class="ph ph-clock-countdown text-afa-brand"></i>
                        <div>
                            <p class="text-[10px] font-bold uppercase">${p.trabalhadores?.nome || p.nome_avulso || 'Identificando...'}</p>
                            <p class="text-[9px] text-content-muted uppercase font-bold">Motivo: ${p.motivo || '-'}</p>
                        </div>
                    </div>
                </div>
            `).join('');
        }
    }
}

export function setAsoType(type) {
    asoType = type;
    const btnExistente = document.getElementById('btn-aso-existente');
    const btnNovo = document.getElementById('btn-aso-novo');
    const wrapExistente = document.getElementById('wrapper-aso-existente');
    const wrapNovo = document.getElementById('wrapper-aso-novo');

    if(!btnExistente || !btnNovo || !wrapExistente || !wrapNovo) return;

    if(type === 'existente') {
        btnExistente.className = 'flex-1 py-2 text-[9px] font-black uppercase rounded-lg transition-all bg-surface-card shadow-sm text-content-primary';
        btnNovo.className = 'flex-1 py-2 text-[9px] font-black uppercase rounded-lg transition-all text-content-muted';
        wrapExistente.classList.remove('hidden');
        wrapNovo.classList.add('hidden');
    } else {
        btnNovo.className = 'flex-1 py-2 text-[9px] font-black uppercase rounded-lg transition-all bg-surface-card shadow-sm text-content-primary';
        btnExistente.className = 'flex-1 py-2 text-[9px] font-black uppercase rounded-lg transition-all text-content-muted';
        wrapNovo.classList.remove('hidden');
        wrapExistente.classList.add('hidden');
    }
}

export async function abrirModalAso(idTrabalhador = null) {
    const modal = document.getElementById('modal-aso');
    const select = document.getElementById('aso-trabalhador');
    if(!modal || !select) return;

    setAsoType('existente');
    document.getElementById('form-aso')?.reset();

    const { data } = await supabase.from('trabalhadores').select('id, nome').eq('empresa_id', empresaLogada.id).eq('status_vinculo', 'ativo').order('nome');
    if(data) {
        select.innerHTML = '<option value="">Selecione o funcionário...</option>' + data.map(t => `<option value="${t.id}" ${idTrabalhador === t.id ? 'selected' : ''}>${t.nome}</option>`).join('');
    }
    
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

export function fecharModalAso() {
    document.getElementById('modal-aso')?.classList.add('hidden');
}

export async function solicitarAso(e) {
    e.preventDefault();
    const payload = {
        empresa_id: empresaLogada.id,
        motivo: document.getElementById('aso-motivo').value,
        status: 'pendente'
    };

    if(asoType === 'existente') {
        payload.trabalhador_id = document.getElementById('aso-trabalhador').value;
    } else {
        payload.nome_avulso = document.getElementById('aso-nome-novo').value;
        payload.cpf_avulso = document.getElementById('aso-cpf-novo').value.replace(/\D/g, '');
    }

    const { error } = await supabase.from('solicitacoes_aso').insert(payload);
    if(!error) {
        alert('Solicitação enviada!');
        fecharModalAso();
        carregarExames();
    }
}

export function filtrarExames(tipo, btn) {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active', 'bg-surface-element'));
    if(btn) btn.classList.add('active', 'bg-surface-element');
    carregarExames(tipo);
}

window.carregarExames = carregarExames;
window.setAsoType = setAsoType;
window.abrirModalAso = abrirModalAso;
window.fecharModalAso = fecharModalAso;
window.solicitarAso = solicitarAso;
window.filtrarExames = filtrarExames;