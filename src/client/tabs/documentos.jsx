// ============================================
// DOCUMENTOS - Módulo de Documentação e Plano de Ação
// AFA SST Portal - Cliente Modular
// ============================================

import { supabase, empresaLogada } from '../supabase.js';
import { formatDate } from '../main.js';

export async function carregarDocumentos() {
    const container = document.getElementById('container-documentos');
    if(!container) return;

    try {
        const { data: docs } = await supabase.from('documentos').select('*').eq('empresa_id', empresaLogada.id).order('criado_em', { ascending: false });
        
        if (docs && docs.length > 0) {
            container.innerHTML = docs.map(d => {
                const isVencido = d.validade && new Date(d.validade) < new Date();
                const vctoStr = d.validade ? formatDate(d.validade) : 'Indeterminado';
                
                return `
                    <div class="card p-5 flex items-center justify-between group hover:border-afa-brand/30 transition-all">
                        <div class="flex items-center gap-4">
                            <div class="w-12 h-12 rounded-xl bg-surface-element flex items-center justify-center text-2xl text-content-muted group-hover:bg-afa-brand group-hover:text-white transition-all">
                                <i class="ph ph-file-pdf"></i>
                            </div>
                            <div>
                                <h4 class="text-sm font-bold text-content-primary uppercase">${d.tipo}</h4>
                                <p class="text-[10px] text-content-muted font-bold uppercase tracking-widest">Validade: ${vctoStr}</p>
                            </div>
                        </div>
                        <div class="flex items-center gap-4">
                            ${isVencido ? '<span class="px-2 py-0.5 bg-afa-brand/10 text-afa-brand text-[8px] font-black uppercase rounded border border-afa-brand/20">Vencido</span>' : ''}
                            <a href="${d.arquivo_url}" target="_blank" class="w-10 h-10 rounded-xl bg-surface-element flex items-center justify-center text-content-muted hover:text-afa-brand hover:bg-afa-brand/10 transition-all">
                                <i class="ph ph-download-simple"></i>
                            </a>
                        </div>
                    </div>
                `;
            }).join('');
        } else {
            container.innerHTML = `<div class="p-12 text-center opacity-30 border-2 border-dashed border-surface-border rounded-3xl"><i class="ph ph-files text-4xl mb-4"></i><p class="text-[10px] font-black uppercase tracking-widest">Nenhum documento técnico emitido</p></div>`;
        }
    } catch (err) {
        console.error("Erro docs:", err);
    }
}

export async function carregarGestaoDocumental() {
    await carregarDocumentos();
    
    const planoContainer = document.getElementById('container-plano-pgr');
    if(!planoContainer) return;

    const { data: acoes } = await supabase.from('plano_acao').select('*').eq('empresa_id', empresaLogada.id).order('prazo');
    if(acoes) {
        if(acoes.length === 0) {
            planoContainer.innerHTML = `<p class="text-[10px] text-content-muted italic text-center py-6 opacity-50 uppercase font-black">Nenhuma ação pendente</p>`;
        } else {
            planoContainer.innerHTML = acoes.map(a => {
                const isVencido = new Date(a.prazo) < new Date() && a.status !== 'concluido';
                const checked = a.status === 'concluido';
                return `
                    <div class="p-4 glass rounded-2xl flex flex-col gap-3 group border border-surface-border/50 hover:border-afa-brand/20 transition-all">
                        <div class="flex items-start justify-between">
                            <div class="flex items-center gap-3">
                                <button onclick="toggleStatusAcaoPGR('${a.id}', '${a.status}')" class="w-5 h-5 rounded-lg border-2 ${checked ? 'bg-afa-brand border-afa-brand' : 'border-surface-border'} flex items-center justify-center transition-all">
                                    ${checked ? '<i class="ph-bold ph-check text-[10px] text-white"></i>' : ''}
                                </button>
                                <p class="text-xs font-bold ${checked ? 'line-through text-content-muted' : 'text-content-primary'}">${a.descricao}</p>
                            </div>
                            <button onclick="excluirAcaoPGR('${a.id}')" class="opacity-0 group-hover:opacity-100 text-content-muted hover:text-afa-brand transition-all"><i class="ph ph-trash"></i></button>
                        </div>
                        <div class="flex justify-between items-center text-[9px] font-black uppercase tracking-widest pl-8">
                            <span class="${isVencido ? 'text-afa-brand' : 'text-content-muted'}">Prazo: ${formatDate(a.prazo)}</span>
                            <span class="text-content-muted">${a.responsavel || 'AFA'}</span>
                        </div>
                    </div>
                `;
            }).join('');
        }
    }
}

export async function toggleStatusAcaoPGR(id, statusAtual) {
    const novoStatus = statusAtual === 'concluido' ? 'pendente' : 'concluido';
    await supabase.from('plano_acao').update({ status: novoStatus }).eq('id', id);
    carregarGestaoDocumental();
}

export async function excluirAcaoPGR(id) {
    if(!confirm('Deseja excluir esta ação?')) return;
    await supabase.from('plano_acao').delete().eq('id', id);
    carregarGestaoDocumental();
}

export function abrirModalAcaoPGR() {
    const modal = document.getElementById('modal-acao-pgr');
    const form = document.getElementById('form-acao-pgr');
    if(!modal || !form) return;
    
    form.reset();
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

export function fecharModalAcaoPGR() {
    const modal = document.getElementById('modal-acao-pgr');
    if(modal) modal.classList.add('hidden');
}

export async function salvarAcaoPGR(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    if(btn) btn.disabled = true;

    const payload = {
        empresa_id: empresaLogada.id,
        descricao: document.getElementById('pgr-setor').value + ' | ' + document.getElementById('pgr-risco').value + ' → ' + document.getElementById('pgr-acao').value,
        responsavel: document.getElementById('pgr-responsavel').value,
        prazo: document.getElementById('pgr-prazo').value || new Date().toISOString().split('T')[0],
        status: 'pendente'
    };

    const { error } = await supabase.from('plano_acao').insert(payload);
    if(!error) {
        fecharModalAcaoPGR();
        carregarGestaoDocumental();
    }
    if(btn) btn.disabled = false;
}

window.carregarGestaoDocumental = carregarGestaoDocumental;
window.carregarDocumentos = carregarDocumentos;
window.toggleStatusAcaoPGR = toggleStatusAcaoPGR;
window.excluirAcaoPGR = excluirAcaoPGR;
window.abrirModalAcaoPGR = abrirModalAcaoPGR;
window.fecharModalAcaoPGR = fecharModalAcaoPGR;
window.salvarAcaoPGR = salvarAcaoPGR;