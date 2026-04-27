// ============================================
// MÓDULO FECHAMENTOS - Central de Fechamentos
// AFA SST Portal - Admin Modular
// ============================================

if (!window.AFAAdmin) window.AFAAdmin = {};

AFAAdmin.FechamentosModule = {
    initialized: false,

    init: function() {
        this.filtrarFechamentos();
        this.initialized = true;
        console.log('[FechamentosModule] Inicializado');
    },

    refresh: function() {
        if (!this.initialized) {
            this.init();
        } else {
            this.filtrarFechamentos();
        }
    },

    filtrarFechamentos: async function() {
        const container = document.getElementById('container-fechamentos');
        if (container) container.innerHTML = '<div class="p-8 text-center text-afa-text">Carregando...</div>';
        
        const parId = document.getElementById('filtro-fecho-parceiro')?.value;
        const nomeBusca = document.getElementById('filtro-fecho-busca')?.value?.toLowerCase() || '';

        try {
            console.log('[Fechamentos] Carregando movimentações...');
            
            // Buscar movimentações sem join
            const { data: movimentacoes, error } = await window.supabase
                .from('movimentacoes_mensais')
                .select('*')
                .order('criado_em', { ascending: false });

            console.log('[Fechamentos] Resultado:', { count: movimentacoes?.length, error });

            if (error) {
                console.error('[Fechamentos] Erro:', error);
                if (container) container.innerHTML = `<div class="p-8 text-center text-red-500">Erro: ${error.message}</div>`;
                return;
            }
            
            // Buscar empresas e parceiros para exibir nomes
            const { data: empresas } = await window.supabase.from('empresas').select('id, nome_fantasia, cnpj, parceiro_id');
            const { data: parceiros } = await window.supabase.from('parceiros').select('id, nome');
            
            const empresasMap = {};
            const parceirosMap = {};
            if (empresas) empresas.forEach(e => empresasMap[e.id] = e);
            if (parceiros) parceiros.forEach(p => parceirosMap[p.id] = p.nome);
            
            // Adicionar dados relacionados
            let filtrados = (movimentacoes || []).map(m => {
                const emp = empresasMap[m.empresa_id];
                return {
                    ...m,
                    empresa_nome: emp?.nome_fantasia || '-',
                    empresa_cnpj: emp?.cnpj || '',
                    empresa_parceiro_nome: parceirosMap[emp?.parceiro_id] || '-',
                    empresa_parceiro_id: emp?.parceiro_id
                };
            });
            
            if (parId) {
                filtrados = filtrados.filter(m => m.empresa_parceiro_id === parId);
            }
            if (nomeBusca) {
                filtrados = filtrados.filter(m => 
                    (m.empresa_nome || '').toLowerCase().includes(nomeBusca) ||
                    (m.empresa_cnpj || '').includes(nomeBusca)
                );
            }

            if (container) {
                if (filtrados.length > 0) {
                    container.innerHTML = filtrados.map(m => this.renderFechamentoItem(m)).join('');
                    this.atualizarBadgeFechamentos(filtrados.length);
                } else {
                    container.innerHTML = this.renderEmptyState();
                    this.atualizarBadgeFechamentos(0);
                }
            }
        } catch (e) {
            console.error('[Fechamentos] Exception:', e);
            if (container) container.innerHTML = `<div class="p-8 text-center text-red-500">Erro: ${e.message}</div>`;
        }
    },

    renderFechamentoItem: function(m) {
        const statusInfo = this.getStatusInfo(m.status_afa);
        
        return `<div class="p-5 border-b border-afa-border hover:bg-white/[0.02] transition-colors group cursor-pointer" onclick="AFAAdmin.FechamentosModule.abrirDetalhesFechamento('${m.id}')">
            <div class="flex justify-between items-start">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded bg-white/5 flex items-center justify-center text-afa-text">
                        <i class="ph ph-files text-xl"></i>
                    </div>
                    <div>
                        <p class="text-white font-bold text-sm">${m.empresa_nome || 'Empresa S/N'}</p>
                        <p class="text-afa-text text-[10px] font-mono mt-0.5">
                            <i class="ph ph-identification-card"></i> ${m.empresa_cnpj || ''}
                        </p>
                        <p class="text-afa-text text-[10px] mt-1">
                            <i class="ph ph-calendar-blank"></i> Ref: ${this.formatDate(m.mes_referencia)} • Tipo: ${m.tipo_envio}
                        </p>
                    </div>
                </div>
                <div class="flex flex-col items-end gap-2">
                    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${statusInfo.class}">
                        <span class="w-1.5 h-1.5 rounded-full ${statusInfo.dot}"></span>${statusInfo.label}
                    </span>
                    <button class="text-[10px] font-bold text-afa-text hover:text-white flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <i class="ph ph-download-simple"></i> BAIXAR
                    </button>
                </div>
            </div>
        </div>`;
    },

    renderEmptyState: function() {
        return `<div class="p-16 text-center text-afa-text">
            <i class="ph ph-tray text-4xl mb-3 opacity-20"></i>
            <br>Nenhuma movimentação encontrada
        </div>`;
    },

    getStatusInfo: function(status) {
        const st = (status || 'pendente').toLowerCase();
        const statuses = {
            pendente: { label: 'Pendente', class: 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20', dot: 'bg-yellow-500' },
            processando: { label: 'Processando', class: 'bg-blue-500/10 text-blue-500 border border-blue-500/20', dot: 'bg-blue-500' },
            concluido: { label: 'Concluído', class: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20', dot: 'bg-emerald-400' },
            erro: { label: 'Erro', class: 'bg-red-500/10 text-red-500 border border-red-500/20', dot: 'bg-red-500' }
        };
        return statuses[st] || statuses.pendente;
    },

    formatDate: function(dateStr) {
        if (!dateStr) return '';
        return new Date(dateStr).toLocaleDateString('pt-BR');
    },

    atualizarBadgeFechamentos: function(count) {
        const badge = document.getElementById('badge-fechamentos');
        if (badge) {
            if (count > 0) {
                badge.textContent = count > 99 ? '99+' : count;
                badge.classList.remove('hidden');
            } else {
                badge.classList.add('hidden');
            }
        }
    },

    abrirDetalhesFechamento: async function(id) {
        try {
            console.log('[Fechamentos] Abrindo detalhes para:', id);
            
            const { data: m, error } = await window.supabase
                .from('movimentacoes_mensais')
                .select('*')
                .eq('id', id)
                .single();

            if (error || !m) return AFAAdmin.showToast('Erro ao carregar detalhes', 'error');

            const dados = m.dados_extraidos || {};
            const isPendente = m.status_afa === 'pendente';

            const modalHtml = `
                <div id="modal-revisao" class="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fade-in">
                    <div class="card w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border-afa-brand/20">
                        <div class="p-6 border-b border-afa-border flex justify-between items-center bg-surface-card">
                            <div>
                                <h3 class="text-lg font-bold">Revisão eSocial - Evento ${m.id.substring(0,8)}</h3>
                                <p class="text-[10px] text-afa-text uppercase font-bold tracking-widest mt-1">
                                    Status: <span class="${isPendente ? 'text-yellow-500' : 'text-emerald-500'}">${m.status_afa.toUpperCase()}</span>
                                </p>
                            </div>
                            <button onclick="window.fecharModal()" class="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors">
                                <i class="ph ph-x text-xl"></i>
                            </button>
                        </div>

                        <div class="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 bg-surface-base">
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <!-- LADO ESQUERDO: DADOS PROCESSADOS -->
                                <div class="space-y-6">
                                    <h4 class="text-xs font-black text-afa-text uppercase border-b border-afa-border pb-2">Dados da Triagem (Confirmados pelo Cliente)</h4>
                                    
                                    <div class="grid grid-cols-1 gap-4">
                                        <div class="space-y-1">
                                            <label class="text-[10px] font-bold text-afa-text uppercase">Nome Completo</label>
                                            <p class="text-sm font-medium p-3 bg-white/5 rounded border border-white/10">${dados.nome || dados.nome_completo || 'N/A'}</p>
                                        </div>
                                        <div class="grid grid-cols-2 gap-4">
                                            <div class="space-y-1">
                                                <label class="text-[10px] font-bold text-afa-text uppercase">CPF</label>
                                                <p class="text-sm font-medium p-3 bg-white/5 rounded border border-white/10">${dados.cpf || 'N/A'}</p>
                                            </div>
                                            <div class="space-y-1">
                                                <label class="text-[10px] font-bold text-afa-text uppercase">Ação</label>
                                                <p class="text-sm font-medium p-3 bg-white/5 rounded border border-white/10 uppercase">${m.tipo_envio || 'N/A'}</p>
                                            </div>
                                        </div>
                                        <div class="grid grid-cols-2 gap-4">
                                            <div class="space-y-1">
                                                <label class="text-[10px] font-bold text-afa-text uppercase">Cargo/Função</label>
                                                <p class="text-sm font-medium p-3 bg-white/5 rounded border border-white/10">${dados.cargo || 'N/A'}</p>
                                            </div>
                                            <div class="space-y-1">
                                                <label class="text-[10px] font-bold text-afa-text uppercase">Data Mov.</label>
                                                <p class="text-sm font-medium p-3 bg-white/5 rounded border border-white/10">${dados.data_admissao || dados.data_demissao || dados.data || 'N/A'}</p>
                                            </div>
                                        </div>

                                        ${m.arquivo_url ? `
                                            <div class="pt-4">
                                                <a href="${m.arquivo_url}" target="_blank" class="flex items-center gap-2 text-xs font-bold text-afa-brand hover:text-afa-brand-hover transition-colors">
                                                    <i class="ph ph-file-pdf text-xl"></i> VISUALIZAR DOCUMENTO ORIGINAL
                                                </a>
                                            </div>
                                        ` : ''}
                                    </div>
                                </div>

                                <!-- LADO DIREITO: FEEDBACK ESOCIAL -->
                                <div class="space-y-6">
                                    <h4 class="text-xs font-black text-afa-text uppercase border-b border-afa-border pb-2">Retorno do Governo (eSocial)</h4>
                                    
                                    <div class="space-y-4">
                                        <div class="space-y-1">
                                            <label class="text-[10px] font-bold text-afa-text uppercase">Número do Protocolo</label>
                                            <input type="text" id="rev-protocolo" value="${m.protocolo_envio || ''}" 
                                                class="input-field w-full px-4 py-3 rounded text-sm" placeholder="Ex: 1.23456.789..." ${!isPendente ? 'disabled' : ''}>
                                        </div>
                                        <div class="space-y-1">
                                            <label class="text-[10px] font-bold text-afa-text uppercase">Número do Recibo</label>
                                            <input type="text" id="rev-recibo" value="${m.recibo_esocial || ''}" 
                                                class="input-field w-full px-4 py-3 rounded text-sm" placeholder="Ex: 1.22222.000000..." ${!isPendente ? 'disabled' : ''}>
                                        </div>
                                        
                                        <div class="pt-4 p-4 rounded-lg bg-afa-brand/5 border border-afa-brand/10 space-y-3">
                                            <p class="text-[10px] font-bold text-afa-brand uppercase tracking-widest"><i class="ph ph-info mr-1"></i> Auditoria de Governança</p>
                                            <p class="text-[11px] text-afa-text leading-relaxed">
                                                Ao inserir o recibo e clicar em "Efetivar", os dados ficam disponíveis para o Cliente e para o Parceiro, garantindo a conformidade da Blindagem SST.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="p-6 border-t border-afa-border bg-surface-card flex justify-end gap-3">
                            <button onclick="window.fecharModal()" class="px-6 py-2.5 text-xs font-bold text-afa-text hover:text-white transition-colors uppercase">Cancelar</button>
                            ${isPendente ? `
                                <button onclick="AFAAdmin.FechamentosModule.efetivarEnvio('${m.id}')" class="px-8 py-2.5 bg-afa-brand text-white text-xs font-bold rounded-lg hover:bg-afa-brand-hover transition-all shadow-lg shadow-afa-brand/20 uppercase tracking-wider">
                                    Efetivar Envio eSocial
                                </button>
                            ` : `
                                <button disabled class="px-8 py-2.5 bg-emerald-500/50 text-white text-xs font-bold rounded-lg cursor-not-allowed uppercase">
                                    <i class="ph ph-check-circle mr-1"></i> Já Efetivado
                                </button>
                            `}
                        </div>
                    </div>
                </div>
            `;

            document.getElementById('modal-container').innerHTML = modalHtml;

        } catch (e) {
            console.error('[Fechamentos] Erro ao abrir modal:', e);
            AFAAdmin.showToast('Erro ao abrir detalhes', 'error');
        }
    },

    efetivarEnvio: async function(id) {
        const protocolo = document.getElementById('rev-protocolo').value;
        const recibo = document.getElementById('rev-recibo').value;

        if (!recibo) return AFAAdmin.showToast('O número do recibo é obrigatório para efetivar.', 'error');

        try {
            AFAAdmin.showToast('Efetivando...', 'info');
            
            const { error } = await window.supabase
                .from('movimentacoes_mensais')
                .update({
                    status_afa: 'concluido',
                    protocolo_envio: protocolo,
                    recibo_esocial: recibo,
                    concluido_em: new Date().toISOString()
                })
                .eq('id', id);

            if (error) throw error;

            AFAAdmin.showToast('Evento efetivado com sucesso!', 'success');
            window.fecharModal();
            this.filtrarFechamentos();
            
            // Tentar atualizar KPI se estiver na view dashboard
            if (window.AFAAdmin.DashboardModule) AFAAdmin.DashboardModule.refresh();

        } catch (e) {
            console.error('[Fechamentos] Erro ao efetivar:', e);
            AFAAdmin.showToast('Erro ao salvar no banco: ' + e.message, 'error');
        }
    }
};

// Global wrapper
window.filtrarFechamentos = function() {
    if (AFAAdmin.FechamentosModule) AFAAdmin.FechamentosModule.filtrarFechamentos();
};
