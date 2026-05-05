// Arquivo para verificar e gerenciar a sessão do usuário
import { supabase } from '/src/shared/supabaseClient.js';

export async function checkUserSession() {
    // Verifica se o usuário está logado
    const { data: { session } } = await supabase.auth.getSession();
    
    if (session) {
        // Verifica o perfil do usuário
        const { data: perfil, error } = await supabase
            .from('perfis')
            .select('tipo')
            .eq('id', session.user.id)
            .single();
            
        if (error) {
            console.log('Usuário sem perfil definido');
            return null;
        }
        
        return {
            user: session.user,
            perfil: perfil?.tipo
        };
    }
    
    return null;
}

export function logout() {
    localStorage.removeItem('afa_user_session');
    localStorage.removeItem('afa_aluno_session');
    supabase.auth.signOut();
}