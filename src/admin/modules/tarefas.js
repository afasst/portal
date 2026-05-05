// ============================================
// MÓDULO DE TAREFAS SST - Workflow Automático
// AFA SST Portal
// ============================================

if (!window.AFAAdmin) window.AFAAdmin = {};

AFAAdmin.TarefasModule = {
    init: async function() {
        console.log('[TarefasModule] Inicializado');
        await this.loadTarefas();
    },

    loadTarefas: async function() {
        const container = document.getElementById('painel-tarefas-sst');
        if (!container) return;

        container.innerHTML = '<div class="p-4 text-center text-content-muted animate-pulse">Carregando tarefas...</div>';

        try {
            const { data: tarefas, error } = await window.supabase
                .from('vw_tarefas_sst')
                .select('*')
                .order('prioridade_ordem', { ascending: true })
                .order('data_vencimento', { ascending: true });

            if (error) throw error;

            const { data: resumo } = await window.supabase
                .from('vw_tarefas_sst_resumo')
                .select('*')
                .single();

            if (!tarefas || tarefas.length === 0) {
                container.innerHTML = `
                    <div class="grid grid-cols-4 gap-4 mb-4">
                        <div class="p-3 bg-blue-500/10 rounded-lg text-center">
                            <p class="text-xl font-black text-blue-500">${resumo?.pendentes || 0}</p>
                            <p class="text-[10px] uppercase text-content-muted">Pendentes</p>
                        </div>
                        <div class="p-3 bg-amber-500/10 rounded-lg text-center">
                            <p class="text-xl font-black text-amber-500">${resumo?.em_andamento || 0}</p>
                            <p class="text-[10px] uppercase text-content-muted">Em Andamento</p>
                        </div>
                        <div class="p-3 bg-red-500/10 rounded-lg text-center">
                            <p class="text-xl font-black text-red-500">${resumo?.atrasadas || 0}</p>
                            <p class="text-[10px] uppercase text-content-muted">Atrasadas</p>
                        </div>
                        <div class="p-3 bg-green-500/10 rounded-lg text-center">
                            <p class="text-xl font-black text-green-500">${resumo?.concluidas_hoje || 0}</p>
                            <p class="text-[10px] uppercase text-content-muted">Concluídas Hoje</p>
                        </div>
                    </div>
                    <div class="p-8 text-center text-content-muted">
                        <i class="ph ph-check-circle text-4xl mb-2 block"></i>
                        <p class="text-xs font-bold uppercase">Todas as tarefas em dia!</p>
                    </div>
                `;
                return;
            }

            container.innerHTML = `
                <div class="grid grid-cols-4 gap-4 mb-4">
                    <div class="p-3 bg-blue-500/10 rounded-lg text-center">
                        <p class="text-xl font-black text-blue-500">${resumo?.pendentes || 0}</p>
                        <p class="text-[10px] uppercase text-content-muted">Pendentes</p>
                    </div>
                    <div class="p-3 bg-amber-500/10 rounded-lg text-center">
                        <p class="text-xl font-black text-amber-500">${resumo?.em_andamento || 0}</p>
                        <p class="text-[10px] uppercase text-content-muted">Em Andamento</p>
                    </div>
                    <div class="p-3 bg-red-500/10 rounded-lg text-center">
                        <p class="text-xl font-black text-red-500">${resumo?.atrasadas || 0}</p>
                        <p class="text-[10px] uppercase text-content-muted">Atrasadas</p>
                    </div>
                    <div class="p-3 bg-green-500/10 rounded-lg text-center">
                        <p class="text-xl font-black text-green-500">${resumo?.concluidas_hoje || 0}</p>
                        <p class="text-[10px] uppercase text-content-muted">Concluídas Hoje</p>
                    </div>
                </div>
                <div class="space-y-2">
                    ${tarefas.map(t => this.renderTarefaCard(t)).join('')}
                </div>
            `;
        } catch (error) {
            console.error('[TarefasModule] Erro ao carregar tarefas:', error);
            container.innerHTML = '<div class="text-xs text-red-500 text-center py-4">Erro ao carregar tarefas</div>';
        }
    },

    renderTarefaCard: function(t) {
        const prioridadeClass = t.prioridade === 'alta' ? 'bg-red-500/10 text-red-500 border-red-500/20' : 
                               t.prioridade === 'media' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : 
                               'bg-blue-500/10 text-blue-500 border-blue-500/20';

        const statusClass = t.status === 'concluido' ? 'bg-green-500/20 text-green-500' :
                           t.status === 'em_andamento' ? 'bg-amber-500/20 text-amber-500' :
                           t.status_display === 'ATRASADA' ? 'bg-red-500/20 text-red-500' :
                           'bg-surface-element text-content-muted';

        const iconeTipo = {
            'ASO': 'ph-heartbeat',
            'PGR': 'ph-shield-check',
            'PCMSO': 'ph-first-aid-kit',
            'eSocial': 'ph-cloud-arrow-up',
            'Treinamento': 'ph-graduation-cap',
            'Laudo': 'ph-file-text',
            'CIPA': 'ph-users',
            'CAT': 'ph-warning',
            'Auditoria': 'ph-magnifying-glass',
            'Revisao': 'ph-arrows-clockwise'
        };

        return `
            <div class="p-3 bg-surface-element/50 rounded-lg border border-surface-border hover:bg-surface-element transition-colors">
                <div class="flex items-start justify-between gap-3">
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-2 mb-1">
                            <i class="ph ${iconeTipo[t.tipo_tarefa] || 'ph-check-circle'} text-lg text-afa-brand"></i>
                            <span class="text-[10px] font-black uppercase ${prioridadeClass} px-2 py-0.5 rounded border">${t.prioridade}</span>
                            <span class="text-[10px] font-bold text-content-muted">${t.tipo_tarefa}</span>
                        </div>
                        <p class="text-xs font-bold text-content-primary truncate">${t.descricao}</p>
                        <p class="text-[10px] text-content-muted truncate">${t.empresa_nome || 'Empresa'}</p>
                    </div>
                    <div class="flex flex-col items-end gap-1">
                        <span class="text-[10px] font-bold px-2 py-0.5 rounded ${statusClass}">${t.status_display}</span>
                        ${t.data_vencimento ? `<span class="text-[10px] text-content-muted">${new Date(t.data_vencimento).toLocaleDateString('pt-BR')}</span>` : ''}
                    </div>
                </div>
                <div class="flex gap-2 mt-2">
                    ${t.status !== 'concluido' ? `
                        <button onclick="AFAAdmin.TarefasModule.concluirTarefa('${t.id}')" class="flex-1 py-1.5 text-[10px] font-bold bg-green-500/10 text-green-500 rounded hover:bg-green-500/20 transition-colors">
                            <i class="ph ph-check"></i> Concluir
                        </button>
                        <button onclick="AFAAdmin.TarefasModule.iniciarTarefa('${t.id}')" class="flex-1 py-1.5 text-[10px] font-bold bg-amber-500/10 text-amber-500 rounded hover:bg-amber-500/20 transition-colors">
                            <i class="ph ph-play"></i> Iniciar
                        </button>
                    ` : ''}
                    <button onclick="AFAAdmin.TarefasModule.irParaTarefa('${t.id}', '${t.tipo_tarefa}', '${t.empresa_id}')" class="px-3 py-1.5 text-[10px] font-bold bg-afa-brand/10 text-afa-brand rounded hover:bg-afa-brand/20 transition-colors">
                        <i class="ph ph-arrow-right"></i>
                    </button>
                </div>
            </div>
        `;
    },

    gerarTarefas: async function() {
        AFAAdmin.showToast('Gerando tarefas automáticas...', 'info');
        try {
            const { data, error } = await window.supabase.rpc('fn_gerar_tarefas_sst');
            if (error) throw error;
            
            const count = data?.[0]?.tarefas_criadas || 0;
            AFAAdmin.showToast(`${count} tarefas geradas automaticamente!`, 'success');
            this.loadTarefas();
        } catch (error) {
            console.error('[TarefasModule] Erro ao gerar tarefas:', error);
            AFAAdmin.showToast('Erro ao gerar tarefas: ' + error.message, 'error');
        }
    },

    concluirTarefa: async function(tarefaId) {
        try {
            const { error } = await window.supabase
                .from('tarefas_sst')
                .update({ 
                    status: 'concluido', 
                    data_conclusao: new Date().toISOString().split('T')[0],
                    updated_at: new Date().toISOString()
                })
                .eq('id', tarefaId);

            if (error) throw error;
            AFAAdmin.showToast('Tarefa concluída!', 'success');
            this.loadTarefas();
        } catch (error) {
            console.error('[TarefasModule] Erro ao concluir tarefa:', error);
            AFAAdmin.showToast('Erro ao concluir tarefa', 'error');
        }
    },

    iniciarTarefa: async function(tarefaId) {
        try {
            const { error } = await window.supabase
                .from('tarefas_sst')
                .update({ 
                    status: 'em_andamento',
                    updated_at: new Date().toISOString()
                })
                .eq('id', tarefaId);

            if (error) throw error;
            AFAAdmin.showToast('Tarefa iniciada!', 'success');
            this.loadTarefas();
        } catch (error) {
            console.error('[TarefasModule] Erro ao iniciar tarefa:', error);
            AFAAdmin.showToast('Erro ao iniciar tarefa', 'error');
        }
    },

    irParaTarefa: function(tarefaId, tipo, empresaId) {
        const viewMap = {
            'ASO': 'sso',
            'PGR': 'documentos',
            'PCMSO': 'documentos',
            'eSocial': 'fechamentos',
            'Treinamento': 'ead',
            'Laudo': 'documentos',
            'CIPA': 'documentos',
            'CAT': 'sso',
            'Auditoria': 'dashboard',
            'Revisao': 'documentos'
        };

        const view = viewMap[tipo] || 'dashboard';
        
        if (typeof showView === 'function') {
            showView(view);
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    if (window.AFAAdmin && window.adminAccessGranted) {
        AFAAdmin.TarefasModule.init();
    }
});