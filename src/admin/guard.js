/**
 * Guard de Proteção da Área Admin
 * 
 * Verifica autenticação e perfil antes de permitir acesso.
 * Este módulo será executado antes dos demais módulos admin.
 * 
 * Fonte de verdade: Supabase (via session.js)
 */

import { getSupabaseSession, getUserProfile, logout as sessionLogout } from '/src/shared/session.js';

async function checkAdminAccess() {
    // Verifica sessão Supabase
    const session = await getSupabaseSession();
    if (!session) {
        window.location.href = 'login.html';
        return false;
    }

    // Busca perfil do usuário
    const perfil = await getUserProfile(session.user.id);
    if (!perfil) {
        alert('Perfil não configurado. Contate o administrador.');
        window.location.href = 'login.html';
        return false;
    }

    // Verifica se é admin
    if (perfil.tipo !== 'admin') {
        alert('Acesso restrito a administradores.');
        window.location.href = 'login.html';
        return false;
    }

// Admin autorizado - marca acesso granted e mantém compatibilidade com módulos legacy
    window.adminAccessGranted = true;
    console.log('>>> Admin autenticado:', perfil.nome);
    return true;
}

// Substitui logout legacy pelo logout seguro
window.logout = async function() {
    await sessionLogout();
};

// Executa verificação antes de tudo
const adminAccessChecked = checkAdminAccess().then(isAuthorized => {
    if (!isAuthorized) {
        console.log('>>> Acesso negado - redirecionando para login');
    } else {
        console.log('>>> Acesso autorizado - carregando módulos admin');
        document.dispatchEvent(new CustomEvent('admin:accessGranted'));
    }
});

export { adminAccessChecked };