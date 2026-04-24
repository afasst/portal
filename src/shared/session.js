/**
 * Módulo de Sessão Centralizado
 * 
 * Este módulo gerencia autenticação e sessão usando o Supabase.
 * Gradualmente será integrado em todas as páginas que precisam de autenticação.
 * 
 * Fonte de verdade para permissões: Supabase (via RLS)
 * localStorage: apenas para cache temporário de UI, não para validação de segurança
 */

import { supabase } from '/src/shared/supabaseClient.js';

const SESSION_KEY = 'afa_user_session';
const SESSION_ALUNO_KEY = 'afa_aluno_session';

/**
 * Obtém a sessão atual do Supabase (fonte oficial)
 */
export async function getSupabaseSession() {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) {
        console.error('Erro ao obter sessão:', error);
        return null;
    }
    return session;
}

/**
 * Obtém o usuário atual autenticado
 */
export async function getCurrentUser() {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) {
        console.error('Erro ao obter usuário:', error);
        return null;
    }
    return user;
}

/**
 * Busca o perfil do usuário na tabela 'perfis'
 * @param {string} userId - ID do usuário
 * @returns {Promise<object|null>}
 */
export async function getUserProfile(userId) {
    const { data, error } = await supabase
        .from('perfis')
        .select('tipo, nome')
        .eq('id', userId)
        .single();
    
    if (error) {
        console.error('Erro ao buscar perfil:', error);
        return null;
    }
    return data;
}

/**
 * Verifica se o usuário tem um dos tipos permitidos
 * @param {string|Array<string>} allowedTypes - Tipo(s) permitido(s)
 * @returns {Promise<boolean>}
 */
export async function hasPermission(allowedTypes) {
    const user = await getCurrentUser();
    if (!user) return false;
    
    const perfil = await getUserProfile(user.id);
    if (!perfil) return false;
    
    const types = Array.isArray(allowedTypes) ? allowedTypes : [allowedTypes];
    return types.includes(perfil.tipo);
}

/**
 * Protege a rota: redireciona para login se não autenticado
 * @param {string} redirectTo - Página de login
 */
export async function requireAuth(redirectTo = 'login.html') {
    const session = await getSupabaseSession();
    if (!session) {
        window.location.href = redirectTo;
        return false;
    }
    return true;
}

/**
 * Protege a rota por perfil: redireciona se não tiver permissão
 * @param {string|Array<string>} allowedTypes - Tipo(s) permitido(s)
 * @param {string} redirectTo - Página de redirecionamento
 */
export async function requireRole(allowedTypes, redirectTo = 'login.html') {
    const hasAccess = await hasPermission(allowedTypes);
    if (!hasAccess) {
        window.location.href = redirectTo;
        return false;
    }
    return true;
}

/**
 * Faz logout seguro: encerra sessão Supabase e limpa dados locais
 */
export async function logout() {
    try {
        await supabase.auth.signOut();
    } catch (error) {
        console.error('Erro ao fazer signOut:', error);
    }
    
    // Limpa dados locais legados da AFA
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_ALUNO_KEY);
    
    window.location.href = 'login.html';
}

/**
 * Restaura sessão a partir do localStorage (para UI, não para segurança)
 * USE COM CAUTELA: dados do localStorage podem estar desatualizados
 * @returns {object|null}
 */
export function getStoredSession() {
    const stored = localStorage.getItem(SESSION_KEY);
    if (!stored) return null;
    
    try {
        return JSON.parse(stored);
    } catch {
        return null;
    }
}

/**
 * Salva sessão no localStorage (para cache de UI)
 * @param {object} sessionData - Dados da sessão
 */
export function setStoredSession(sessionData) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionData));
}

/**
 * Verifica se há usuário logado.
 * APENAS PARA ESTADO VISUAL DE UI (ex: mostrar/ocultar botão de login).
 * NÃO USAR PARA AUTORIZAÇÃO - usar getSupabaseSession() para validação real.
 * @returns {boolean}
 */
export function isLoggedIn() {
    const stored = getStoredSession();
    return stored !== null && stored.id !== undefined;
}
