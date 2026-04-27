// ============================================
// TREINAMENTOS - Módulo de Capacitações e NRs
// AFA SST Portal - Cliente Modular
// ============================================

import { supabase, empresaLogada } from '../supabase.js';
import { formatDate } from '../main.js';

export async function carregarTreinamentos() {
    const container = document.getElementById('container-treinamentos');
    if(!container) return;

    try {
        if (!empresaLogada.id) return;
        
        container.innerHTML = `<div class="col-span-full py-12 text-center opacity-30"><i class="ph ph-spinner-gap animate-spin text-4xl mb-2"></i><p class="text-[10px] font-black uppercase">Carregando...</p></div>`;

        const { data: trabs, error } = await supabase
            .from('trabalhadores')
            .select('id, nome, funcao, setor, data_admissao')
            .eq('empresa_id', empresaLogada.id)
            .eq('status_vinculo', 'ativo');

        if (error) throw error;

        if (trabs && trabs.length > 0) {
            const { data: cursos } = await supabase.from('cursos').select('id, titulo').eq('ativo', true);
            const cursosAtivos = cursos || [];
            
            container.innerHTML = trabs.map(trab => {
                const treinamentos = cursosAtivos.slice(0, 2).map(c => ({
                    nome: c.titulo,
                    status: "Pendente",
                    data_conclusao: null
                }));
                
                return `
                    <div class="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 items-center bg-surface-element/20 rounded-2xl border border-surface-border hover:bg-surface-element/50 transition-colors">
                        <div class="col-span-1 md:col-span-4">
                            <h5 class="text-sm font-bold truncate">${trab.nome}</h5>
                            <p class="text-[10px] text-content-muted mt-1 font-mono">${trab.funcao || 'Função não definida'}</p>
                        </div>
                        <div class="col-span-1 md:col-span-3">
                            <p class="text-xs font-black text-content-secondary uppercase">${trab.setor || 'Sem setor'}</p>
                        </div>
                        <div class="col-span-1 md:col-span-4">
                            <div class="flex flex-col gap-1">
                                ${treinamentos.length > 0 ? treinamentos.map(m => `
                                    <div class="flex justify-between items-center bg-surface-card p-2 rounded-lg border border-surface-border text-[9px] font-bold uppercase tracking-widest">
                                        <span class="truncate">${m.nome}</span>
                                        <span class="text-yellow-500">${m.data_conclusao ? formatDate(m.data_conclusao) : 'Pendente'}</span>
                                    </div>
                                `).join('') : '<p class="text-[9px] text-content-muted">Nenhum curso disponível</p>'}
                            </div>
                        </div>
                        <div class="col-span-1 md:col-span-1 text-right">
                            <button class="px-2 py-1 bg-afa-brand/10 text-afa-brand rounded text-[9px] font-black uppercase">Ver</button>
                        </div>
                    </div>
                `;
            }).join('');
        } else {
            container.innerHTML = `<div class="col-span-full py-12 text-center opacity-30 border-2 border-dashed border-surface-border rounded-3xl"><i class="ph ph-student text-4xl mb-2"></i><p class="text-[10px] font-black uppercase">Nenhum trabalhador ativo</p></div>`;
        }
    } catch (err) {
        console.error("Erro ao carregar treinamentos:", err);
        container.innerHTML = `<div class="col-span-full py-12 text-center text-afa-brand opacity-80"><i class="ph ph-warning-circle text-4xl mb-2"></i><p class="text-[10px] font-black uppercase">Erro ao carregar matriz SST</p></div>`;
    }
}

// Modal actions
export function abrirModalMatriz() {
    document.getElementById('modal-matriz').classList.remove('hidden');
    // Mock load
    const container = document.getElementById('container-matriz-regras');
    if(container) {
        container.innerHTML = `
            <div class="flex justify-between items-center p-3 bg-surface-card rounded-xl border border-surface-border">
                <span class="text-xs font-black uppercase text-content-secondary">Geral (Todos)</span>
                <span class="text-[9px] font-bold uppercase tracking-widest text-content-muted">NR-01, NR-06</span>
            </div>
            <div class="flex justify-between items-center p-3 bg-surface-card rounded-xl border border-surface-border">
                <span class="text-xs font-black uppercase text-content-secondary">Manutenção</span>
                <span class="text-[9px] font-bold uppercase tracking-widest text-content-muted">NR-10, NR-33</span>
            </div>
        `;
    }
}

export function fecharModalMatriz() {
    document.getElementById('modal-matriz').classList.add('hidden');
}

window.carregarTreinamentos = carregarTreinamentos;
window.abrirModalMatriz = abrirModalMatriz;
window.fecharModalMatriz = fecharModalMatriz;