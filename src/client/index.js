// ============================================
// CLIENTE ENTRY - Inicialização Principal do Cliente
// AFA SST Portal - Cliente Modular
// ============================================

import { empresaLogada, supabase } from './supabase.js';
import { showView, initTheme, logout, toggleMobileMenu } from './main.js';

import { carregarDashboard } from './tabs/dashboard.jsx';
import { carregarHistoricoSincronizacao } from './tabs/sincronizar.jsx';
import { carregarExames } from './tabs/exames.jsx';
import { carregarTreinamentos } from './tabs/treinamentos.jsx';
import { carregarDocumentosEPlano } from './tabs/documentos.jsx';
import { carregarEquipe } from './tabs/equipe.jsx';

window.AFACliente = {
    init,
    showView,
    logout,
    toggleMobileMenu,
    carregarDashboard,
    carregarHistoricoSincronizacao,
    carregarExames,
    carregarTreinamentos,
    carregarDocumentosEPlano,
    carregarEquipe
};

async function init() {
    try {
        await empresaLogada.init();
        
        initTheme();
        
        await carregarDashboard();
        await carregarHistoricoSincronizacao();
        carregarExames();
        carregarTreinamentos();
        carregarDocumentosEPlano();
        carregarEquipe();
        
        window.addEventListener('afa:viewchange', (e) => {
            const view = e.detail.view;
            if(view === 'dashboard') carregarDashboard();
            if(view === 'sincronizar') carregarHistoricoSincronizacao();
        });
        
    } catch (err) {
        console.error('Erro na inicialização:', err);
    }
}

window.addEventListener('DOMContentLoaded', init);

window.abrirTriagem = (dados, url, type) => {
    const modal = document.getElementById('modal-triagem');
    const preview = document.getElementById('triagem-preview');
    if(!modal) return;
    
    document.getElementById('t-nome').value = dados.nome || '';
    document.getElementById('t-cpf').value = dados.cpf || '';
    document.getElementById('t-cargo').value = dados.cargo || '';
    document.getElementById('t-admissao').value = dados.admissao || '';
    
    if (type.includes('image')) {
        preview.innerHTML = `<img src="${url}" class="w-full h-full object-contain">`;
    } else {
        preview.innerHTML = `<embed src="${url}" type="application/pdf" width="100%" height="100%">`;
    }

    modal.classList.remove('hidden');
};

window.fecharTriagem = () => {
    const modal = document.getElementById('modal-triagem');
    const preview = document.getElementById('triagem-preview');
    if(modal) modal.classList.add('hidden');
    if(preview) preview.innerHTML = '';
};

window.confirmarTriagem = async () => {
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
        await window.confirmarFechamento('triagem_ia');
        fecharTriagem();
        await carregarDashboard();
        await carregarHistoricoSincronizacao();
        alert("Dados sincronizados!");
    } else {
        alert("Erro: " + error.message);
    }
    if(btn) btn.disabled = false;
};