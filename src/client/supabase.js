// ============================================
// SUPABASE CLIENT - Reexport centralizado
// AFA SST Portal - Cliente Modular
// ============================================

import { supabase } from '/src/shared/supabaseClient.js';

export { supabase };
export default supabase;

export const empresaLogada = {
    id: null,
    nome_fantasia: '',
    razao_social: '',
    cnpj: '',
    email_contato: '',
    plano: '',
    init: async function() {
        const user = JSON.parse(localStorage.getItem('afa_user_session'));
        if(!user) return window.location.href = 'login.html';

        const { data: emp, error } = await supabase.from('empresas').select('*').eq('gestor_id', user.id).single();
        if(error || !emp) {
            alert('Empresa não encontrada');
            return window.location.href = 'login.html';
        }
        
        this.id = emp.id;
        this.nome_fantasia = emp.nome_fantasia || '';
        this.razao_social = emp.razao_social || '';
        this.cnpj = emp.cnpj || '';
        this.email_contato = emp.email_contato || '';
        this.plano = emp.plano || '';
        
        document.getElementById('nome-empresa').innerText = this.nome_fantasia || 'Empresa';
        
        return this;
    }
};