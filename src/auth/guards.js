// Arquivo para proteger rotas baseado no perfil do usuário
import { supabase } from '../shared/supabaseClient.js';
import { checkUserSession } from './session.js';

export async function requireAuth(requiredProfile = null) {
    const session = await checkUserSession();
    
    if (!session) {
        // Se não estiver logado, redireciona para login
        window.location.href = 'login.html';
        return false;
    }
    
    // Se não requer perfil específico, apenas estar logado é suficiente
    if (!requiredProfile) return true;
    
    // Se requer perfil específico, verifica se o usuário tem o perfil correto
    if (requiredProfile && session.perfil !== requiredProfile) {
        // Redireciona para a página correta baseado no perfil real do usuário
        const redirecionamentos = {
            'admin': 'admin.html',
            'parceiro': 'parceiro.html',
            'cliente': 'cliente.html'
        };
        
        // Redireciona para a página correta do perfil
        window.location.href = redirecionamentos[session.perfil] || 'login.html';
        return false;
    }
    
    return true;
}

export async function checkAndRedirect() {
    const session = await checkUserSession();
    if (!session) {
        window.location.href = 'login.html';
        return false;
    }
    
    return true;
}