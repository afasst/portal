/**
 * Guard de Proteção da Área Parceiro
 * 
 * Verifica autenticação e perfil antes de permitir acesso.
 * Executado antes de main.js do parceiro.
 * 
 * Fonte de verdade: Supabase (via session.js)
 */

import { getSupabaseSession, getUserProfile, logout } from '/src/shared/session.js';

async function checkParceiroAccess() {
    // Verifica sessão Supabase ativa
    const session = await getSupabaseSession();
    if (!session) {
        window.location.href = 'login.html';
        return false;
    }

    // Busca perfil na tabela perfis
    const perfil = await getUserProfile(session.user.id);
    if (!perfil) {
        alert('Perfil não configurado. Contate o administrador.');
        window.location.href = 'login.html';
        return false;
    }

    // Permite apenas tipo "parceiro"
    if (perfil.tipo !== 'parceiro') {
        alert('Acesso restrito a parceiros.');
        window.location.href = 'login.html';
        return false;
    }

    // Parceiro autorizado - marca acesso granted
    window.parceiroAccessGranted = true;
    
    // Expõe nome no header
    const nomeEl = document.getElementById('nome-parceiro');
    if (nomeEl) {
        nomeEl.textContent = perfil.nome || session.user.email;
    }
    console.log('>>> Parceiro autenticado:', perfil.nome);
    return true;
}

// Sobrescreve logout com função segura do session.js
window.logout = logout;

// Executa verificação antes de tudo
const parceiroAccessChecked = checkParceiroAccess().then(isAuthorized => {
    if (!isAuthorized) {
        console.log('>>> Acesso negado - redirecionando para login');
    } else {
        console.log('>>> Acesso autorizado - carregando módulos parceiro');
        document.dispatchEvent(new CustomEvent('parceiro:accessGranted'));
    }
});

export { parceiroAccessChecked };