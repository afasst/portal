// ============================================
// MAIN - Orquestrador de Abas e Funções Globais
// AFA SST Portal - Cliente Modular
// Aguarda validação do guard antes de inicializar
// ============================================

// Aguarda validação do guard E Supabase disponíveis
await new Promise(resolve => {
    if (window.clienteAccessGranted && window.afaSupabaseReady) {
        resolve();
    } else if (window.clienteAccessGranted) {
        document.addEventListener('supabase:ready', () => resolve(), { once: true });
    } else {
        document.addEventListener('cliente:accessGranted', () => {
            if (window.afaSupabaseReady) resolve();
            else document.addEventListener('supabase:ready', () => resolve(), { once: true });
        }, { once: true });
    }
});

import { supabase, empresaLogada } from './supabase.js';
import * as Dash from './tabs/dashboard.jsx';
import * as Equipe from './tabs/equipe.jsx';
import * as Exames from './tabs/exames.jsx';
import * as Docs from './tabs/documentos.jsx';
import * as Treino from './tabs/treinamentos.jsx';
import * as Config from './tabs/configuracoes.jsx';
import * as Sync from './tabs/sincronizar.jsx';

// Exportar para o console se necessário
window.AFA = { supabase, empresaLogada };

console.log('>>> main.js loaded');

export function showView(viewId) {
    console.log('>>> showView called:', viewId);
    
    // Encontrar o botão pelo onclick
    let btn = null;
    const navButtons = document.querySelectorAll('.nav-btn');
    for(const b of navButtons) {
        const onclick = b.getAttribute('onclick') || '';
        if(onclick.includes(`'${viewId}'`) || onclick.includes(`"${viewId}"`)) {
            btn = b;
            break;
        }
    }
    
    if(!btn) {
        console.log('>>> btn not found for view:', viewId);
        return;
    }
    
    // Esconder todas as views
    document.querySelectorAll('.tab-content').forEach(v => v.classList.add('hidden'));
    
    // Mostrar a view selecionada
    const targetView = document.getElementById(`view-${viewId}`);
    if(targetView) targetView.classList.remove('hidden');
    
    // Atualizar estado visual do botão
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active-nav'));
    btn.classList.add('active-nav');
    
    // Atualizar título do cabeçalho
    const titleEl = document.getElementById('view-title');
    if(titleEl) titleEl.innerText = btn.innerText.trim();

    // Orquestrar carregamento de dados por aba
    console.log(`>>> Navegando para: ${viewId}`);
    switch(viewId) {
        case 'dashboard': 
            Dash.carregarDashboard(); 
            Sync.carregarHistoricoSincronizacao();
            break;
        case 'sincronizar': 
            Sync.carregarHistoricoSincronizacao(); 
            break;
        case 'equipe': 
            Equipe.carregarEquipe(); 
            break;
        case 'exames': 
            Exames.carregarExames(); 
            break;
        case 'documentos': 
            Docs.carregarGestaoDocumental(); 
            break;
        case 'treinamentos': 
            Treino.carregarTreinamentos(); 
            break;
        case 'configuracoes': 
            Config.carregarConfiguracoes(); 
            break;
    }

    // Fechar menu mobile se estiver aberto
    toggleMobileMenu(true);
}

export function formatDate(d) {
    if(!d) return '-';
    const date = new Date(d);
    if(isNaN(date.getTime())) return '-';
    return date.toLocaleDateString('pt-BR');
}

export function formatDateFromExcel(val) {
    if (!val) return null;
    try {
        if (val instanceof Date) return val.toISOString().split('T')[0];
        if (typeof val === 'number') { 
            const d = new Date((val - 25569) * 86400 * 1000);
            if(isNaN(d.getTime())) return null;
            return d.toISOString().split('T')[0]; 
        }
        const d = new Date(val);
        return isNaN(d.getTime()) ? null : d.toISOString().split('T')[0];
    } catch(e) { return null; }
}

export function toggleMobileMenu(force) {
    const sidebar = document.getElementById('sidebar');
    if(!sidebar) return;
    
    const isOpen = force !== undefined ? !force : sidebar.classList.contains('translate-x-0');
    
    if (isOpen) {
        sidebar.classList.remove('translate-x-0');
        sidebar.classList.add('-translate-x-full');
    } else {
        sidebar.classList.remove('-translate-x-full');
        sidebar.classList.add('translate-x-0');
    }
}

export function logout() { 
    localStorage.clear(); 
    window.location.href = 'login.html'; 
}

// Inicialização Global
document.addEventListener('DOMContentLoaded', async () => {
    try {
        await empresaLogada.init();
        
        showView('dashboard');
    } catch (err) {
        console.error("Erro na inicialização:", err);
    }
});

// Expondo para o escopo global (onClick no HTML)
window.showView = showView;
window.toggleMobileMenu = toggleMobileMenu;
window.logout = logout;
window.formatDate = formatDate;
window.formatDateFromExcel = formatDateFromExcel;

console.log('>>> Functions exposed to window');

// Expondo Funções de Tabs
// Dashboard & Sync
window.carregarDashboard = Dash.carregarDashboard;
window.processarUploadArquivo = Sync.processarUploadArquivo;
window.declararSemAlteracao = Sync.declararSemAlteracao;
window.confirmarFechamento = Sync.confirmarFechamento;
window.abrirTriagem = Sync.abrirTriagem;
window.fecharTriagem = Sync.fecharTriagem;
window.validarCargoManual = Sync.validarCargoManual;
window.confirmarTriagem = Sync.confirmarTriagem;
window.importarTrabalhadores = Sync.importarTrabalhadores;

// Equipe
window.carregarEquipe = Equipe.carregarEquipe;
window.abrirModalFuncionario = Equipe.abrirModalFuncionario;
window.fecharModal = Equipe.fecharModal;
window.salvarFuncionario = Equipe.salvarFuncionario;
window.excluirFuncionario = Equipe.excluirFuncionario;

// Exames
window.carregarExames = Exames.carregarExames;
window.abrirModalAso = Exames.abrirModalAso;
window.fecharModalAso = Exames.fecharModalAso;
window.solicitarAso = Exames.solicitarAso;
window.setAsoType = Exames.setAsoType;
window.filtrarExames = Exames.filtrarExames;

// Documentos
window.carregarDocumentos = Docs.carregarDocumentos;
window.carregarGestaoDocumental = Docs.carregarGestaoDocumental;
window.abrirModalAcaoPGR = Docs.abrirModalAcaoPGR;
window.fecharModalAcaoPGR = Docs.fecharModalAcaoPGR;
window.salvarAcaoPGR = Docs.salvarAcaoPGR;
window.excluirAcaoPGR = Docs.excluirAcaoPGR;
window.toggleStatusAcaoPGR = Docs.toggleStatusAcaoPGR;

// Treinamentos
window.carregarTreinamentos = Treino.carregarTreinamentos;
window.abrirModalMatriz = Treino.abrirModalMatriz;
window.fecharModalMatriz = Treino.fecharModalMatriz;