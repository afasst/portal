// ============================================
// SINCRONIZAR - Módulo de Sincronização eSocial
// AFA SST Portal - Cliente Modular
// ============================================

import { supabase, empresaLogada } from '../supabase.js';
import { carregarDashboard } from './dashboard.jsx';
import { carregarEquipe } from './equipe.jsx';

let dadosCatalogados = null;

export async function carregarHistoricoSincronizacao() {
    const container = document.getElementById('sync-history-container');
    if(!container) return;

    try {
        const { data, error } = await supabase
            .from('movimentacoes_mensais')
            .select('*')
            .eq('empresa_id', empresaLogada.id)
            .order('criado_em', { ascending: false })
            .limit(10);

        if (error) throw error;

        if (!data || data.length === 0) {
            container.innerHTML = `
                <div class="p-12 text-center glass rounded-3xl border-dashed border-2 border-surface-border opacity-50">
                    <i class="ph ph-folder-simple text-4xl mb-4 text-content-muted"></i>
                    <p class="text-xs font-bold uppercase tracking-[0.2em] text-content-muted">Histórico Vazio</p>
                </div>
            `;
            return;
        }

        container.innerHTML = data.map(m => {
            const statusColor = m.status_afa === 'concluido' ? 'text-green-500 bg-green-500/10' : 
                               m.status_afa === 'pendente' ? 'text-yellow-500 bg-yellow-500/10' : 
                               m.status_afa === 'em_revisao' ? 'text-afa-brand bg-afa-brand/10' : 'text-content-muted bg-surface-element';
            
            const labelTipo = m.tipo_envio === 'sem_alteracao' ? 'Declaração Sem Alteração' : 
                             m.tipo_envio === 'triagem_ia' ? 'Triagem Inteligente' : 'Envio de Documentação';
            
            return `
                <div class="card p-4 flex items-center justify-between group hover:border-afa-brand/30 transition-all">
                    <div class="flex items-center gap-4">
                        <div class="w-10 h-10 rounded-xl bg-surface-element flex items-center justify-center text-xl text-content-muted group-hover:bg-afa-brand group-hover:text-white transition-all">
                            <i class="${m.tipo_envio === 'sem_alteracao' ? 'ph ph-check-square' : 'ph ph-file-arrow-up'}"></i>
                        </div>
                        <div>
                            <p class="text-xs font-bold uppercase tracking-tighter">${labelTipo}</p>
                            <p class="text-[10px] text-content-muted uppercase font-bold tracking-widest">${new Date(m.criado_em || m.created_at).toLocaleDateString()} às ${new Date(m.criado_em || m.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                        </div>
                    </div>
                    <div class="flex items-center gap-4">
                        <span class="px-3 py-1 ${statusColor} text-[9px] font-black uppercase rounded-full border border-current/20">
                            ${m.status_afa || 'Pendente'}
                        </span>
                        ${m.arquivo_url ? `
                            <a href="${m.arquivo_url}" target="_blank" class="w-8 h-8 rounded-lg bg-surface-element flex items-center justify-center text-content-muted hover:text-afa-brand">
                                <i class="ph ph-eye"></i>
                            </a>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');
    } catch (err) {
        console.error("Erro histórico:", err);
    }
}

export async function processarUploadArquivo(event) {
    const file = event.target.files[0];
    if (!file) return;

    const btn = event.target.closest('label')?.querySelector('span') || event.target.nextElementSibling;
    const originalText = btn.innerHTML;
    
    try {
        btn.innerHTML = `<i class="ph ph-circle-notch animate-spin"></i> Analisando via IA...`;
        
        const fileName = `${empresaLogada.id}/triagem_${Date.now()}_${file.name}`;
        const { data: uploadData, error: uploadError } = await supabase.storage
            .from('triagem-temp')
            .upload(fileName, file);

        if(uploadError) throw uploadError;

        const { data: urlData } = supabase.storage.from('triagem-temp').getPublicUrl(fileName);
        const publicUrl = urlData.publicUrl;

        const aiResponse = await fetch('/api/ia/triagem', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ publicUrl })
        });

        const aiData = await aiResponse.json();
        const aiError = !aiResponse.ok;

        if (!aiError && aiData.success) {
            btn.innerHTML = originalText;
            btn.disabled = false;
            window.abrirTriagem(aiData.dados, publicUrl, file.type);
        } else {
            await confirmarFechamento('documentos', publicUrl);
            btn.innerHTML = originalText;
            btn.disabled = false;
        }
    } catch (err) {
        console.error(err);
        alert("Erro ao processar: " + err.message);
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

export async function confirmarFechamento(tipo, arquivoUrl) {
    const { error } = await supabase.from('movimentacoes_mensais').insert({
        empresa_id: empresaLogada.id,
        tipo_envio: tipo,
        arquivo_url: arquivoUrl || null,
        status_afa: 'pendente',
        dados_extraidos: null,
        mes_referencia: new Date().toISOString().slice(0, 10)
    });
    if(!error) {
        carregarHistoricoSincronizacao();
        carregarDashboard();
    }
    return !error;
}

export async function declararSemAlteracao() {
    const { error } = await supabase.from('movimentacoes_mensais').insert({
        empresa_id: empresaLogada.id,
        tipo_envio: 'sem_alteracao',
        arquivo_url: null,
        status_afa: 'concluido',
        dados_extraidos: { declaracao: 'sem movimentacao no periodo' },
        mes_referencia: new Date().toISOString().slice(0, 10)
    });
    if(!error) {
        alert('Declaração enviada com sucesso!');
        carregarHistoricoSincronizacao();
        carregarDashboard();
    }
    return !error;
}

export function abrirTriagem(dados, url, type) {
    const modal = document.getElementById('modal-triagem');
    const preview = document.getElementById('triagem-preview');
    if(!modal) return;
    
    document.getElementById('t-nome').value = dados?.nome || '';
    document.getElementById('t-cpf').value = dados?.cpf || '';
    document.getElementById('t-cargo').value = dados?.cargo || '';
    document.getElementById('t-admissao').value = dados?.admissao || '';
    
    if (type && type.includes('image')) {
        preview.innerHTML = `<img src="${url}" class="w-full h-full object-contain">`;
    } else {
        preview.innerHTML = `<embed src="${url}" type="application/pdf" width="100%" height="100%">`;
    }

    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

export function fecharTriagem() {
    const modal = document.getElementById('modal-triagem');
    const preview = document.getElementById('triagem-preview');
    if(modal) modal.classList.add('hidden');
    if(preview) preview.innerHTML = '';
}

export function validarCargoManual() {
    const cargo = document.getElementById('t-cargo')?.value;
    const statusEl = document.getElementById('t-cargo-status');
    if(cargo && cargo.length > 3) {
        if(statusEl) {
            statusEl.classList.remove('hidden');
            statusEl.innerHTML = '<i class="ph-fill ph-seal-check mr-1"></i> Validado AFA';
        }
    }
}

export async function confirmarTriagem(e) {
    if(e) e.preventDefault();
    const btn = document.getElementById('btn-confirmar-triagem');
    if(btn) btn.disabled = true;

    const payload = {
        empresa_id: empresaLogada.id,
        nome: document.getElementById('t-nome').value,
        cpf: document.getElementById('t-cpf').value.replace(/\D/g, ''),
        cargo: document.getElementById('t-cargo').value,
        data_admissao: document.getElementById('t-admissao').value || null,
        status_vinculo: 'ativo'
    };

    const { error } = await supabase.from('trabalhadores').insert(payload);
    
    if(!error) {
        await confirmarFechamento('triagem_ia', null);
        fecharTriagem();
        await carregarDashboard();
        await carregarHistoricoSincronizacao();
        await carregarEquipe();
        alert("Dados sincronizados!");
    } else {
        alert("Erro: " + error.message);
    }
    if(btn) btn.disabled = false;
}

export async function importarTrabalhadores(dados) {
    for(const item of dados) {
        await supabase.from('trabalhadores').insert({
            empresa_id: empresaLogada.id,
            nome: item.nome,
            cpf: item.cpf,
            cargo: item.cargo,
            data_admissao: item.admissao,
            status_vinculo: 'ativo'
        });
    }
    await carregarHistoricoSincronizacao();
    await carregarEquipe();
    await carregarDashboard();
}

window.carregarHistoricoSincronizacao = carregarHistoricoSincronizacao;
window.confirmarFechamento = confirmarFechamento;
window.declararSemAlteracao = declararSemAlteracao;
window.processarUploadArquivo = processarUploadArquivo;
window.abrirTriagem = abrirTriagem;
window.fecharTriagem = fecharTriagem;
window.validarCargoManual = validarCargoManual;
window.confirmarTriagem = confirmarTriagem;
window.importarTrabalhadores = importarTrabalhadores;