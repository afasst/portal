import { supabase, empresaLogada } from '../supabase.js';

export async function carregarConfiguracoes() {
    const container = document.getElementById('view-configuracoes');
    if(!container) return;

    try {
        // Preencher dados da empresa no perfil
        const campos = {
            'conf-razao': empresaLogada.razao_social,
            'conf-fantasia': empresaLogada.nome_fantasia,
            'conf-cnpj': empresaLogada.cnpj,
            'conf-email': empresaLogada.email_contato
        };

        for (const [id, valor] of Object.entries(campos)) {
            const el = document.getElementById(id);
            if(el) el.value = valor || '';
        }

        // Carregar status do plano
        const { data: plano } = await supabase.from('empresas').select('plano').eq('id', empresaLogada.id).single();
        const planoEl = document.getElementById('conf-plano-badge');
        if(planoEl && plano) {
            planoEl.innerText = plano.plano || 'Essencial';
        }

    } catch (err) {
        console.error("Erro configuracoes:", err);
    }
}

export async function salvarConfiguracoes(e) {
    if(e) e.preventDefault();
    alert('As alterações de perfil devem ser solicitadas via suporte AFA para garantir a integridade do eSocial.');
}

window.carregarConfiguracoes = carregarConfiguracoes;
window.salvarConfiguracoes = salvarConfiguracoes;