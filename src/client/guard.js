/**
 * Guard de Proteção da Área Cliente
 * 
 * Verifica autenticação e perfil antes de permitir acesso.
 * Este módulo será executado antes do main.js do cliente.
 * 
 * Fonte de verdade: Supabase (via session.js)
 */

import { getSupabaseSession, getUserProfile, logout as sessionLogout } from '/src/shared/session.js';

async function checkClienteAccess() {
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

    // Verifica se é cliente
    if (perfil.tipo !== 'cliente') {
        alert('Acesso restrito a clientes.');
        window.location.href = 'login.html';
        return false;
    }

    // Cliente autorizado - marca acesso granted
    window.clienteAccessGranted = true;
    console.log('>>> Cliente autenticado:', perfil.nome);
    return true;
}

// Substitui logout legacy pelo logout seguro
window.logout = async function() {
    await sessionLogout();
};

// Executa verificação antes de tudo
const clienteAccessChecked = checkClienteAccess().then(isAuthorized => {
    if (!isAuthorized) {
        console.log('>>> Acesso negado - redirecionando para login');
    } else {
        console.log('>>> Acesso autorizado - carregando módulos cliente');
        document.dispatchEvent(new CustomEvent('cliente:accessGranted'));
    }
});

export { clienteAccessChecked };