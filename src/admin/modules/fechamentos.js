if (!window.AFAAdmin) window.AFAAdmin = {};

AFAAdmin.FechamentosModule = {
    initialized: false,
    _page: 0,
    _pageSize: 50,
    _hasMore: false,

    init: function() {
        this.carregarFiltroParceiros();
        this.filtrarFechamentos();
        this.initialized = true;
    },

    refresh: function() {
        this._page = 0;
        if (!this.initialized) this.init();
        else this.filtrarFechamentos();
    },

    carregarFiltroParceiros: async function() {
        const select = document.getElementById('filtro-fecho-parceiro');
        if (!select) return;
        try {
            const { data } = await window.supabase.from('parceiros').select('id, nome').order('nome');
            if (data) {
                select.innerHTML = '<option value="">Todos os Parceiros</option>' +
                    data.map(p => `<option value="${p.id}">${p.nome}</option>`).join('');
            }
        } catch (e) {
            console.error('[Fechamentos] Erro ao carregar parceiros:', e);
        }
    },

    filtrarFechamentos: async function() {
        const container = document.getElementById('container-fechamentos');
        if (!container) return;

        this._page = 0;
        container.innerHTML = '<div class="p-8 text-center text-content-muted text-sm">Carregando...</div>';

        const parId = document.getElementById('filtro-fecho-parceiro')?.value;
        const nomeBusca = document.getElementById('filtro-fecho-busca')?.value?.trim() || '';

        try {
            const PAGE = 1000;
            let allMov = [];
            let start = 0;
            while (true) {
                let q = window.supabase
                    .from('movimentacoes_mensais')
                    .select('*, empresas:empresa_id(id, nome_fantasia, razao_social, cnpj, parceiro_id, parceiros:parceiro_id(nome))')
                    .order('criado_em', { ascending: false })
                    .range(start, start + PAGE - 1);

                if (parId) {
                    q = q.eq('empresas.parceiro_id', parId);
                }

                const { data: page, error } = await q;
                if (error) throw error;
                if (page) allMov = allMov.concat(page);
                if (!page || page.length < PAGE) break;
                start += PAGE;
            }
            const movimentacoes = allMov;

            if (error) {
                container.innerHTML = `<div class="p-8 text-center text-red-500 text-sm">Erro: ${error.message}</div>`;
                return;
            }

            let filtrados = (movimentacoes || []).map(m => {
                const emp = m.empresas || {};
                return {
                    ...m,
                    empresa_nome: emp.nome_fantasia || emp.razao_social || '-',
                    empresa_cnpj: emp.cnpj || '',
                    empresa_parceiro_nome: emp.parceiros?.nome || '-'
                };
            });

            if (nomeBusca) {
                const q = nomeBusca.toLowerCase();
                filtrados = filtrados.filter(m =>
                    (m.empresa_nome || '').toLowerCase().includes(q) ||
                    (m.empresa_cnpj || '').includes(q)
                );
            }

            this.renderizarLista(container, filtrados);
            this.atualizarStats(filtrados);

        } catch (e) {
            container.innerHTML = `<div class="p-8 text-center text-red-500 text-sm">Erro: ${e.message}</div>`;
        }
    },

    renderizarLista: function(container, dados) {
        if (dados.length === 0) {
            container.innerHTML = '<div class="p-16 text-center text-content-muted"><i class="ph ph-tray text-4xl mb-3 opacity-20 block"></i>Nenhuma movimentação encontrada</div>';
            return;
        }

        const pendentes = dados.filter(m => (m.status_afa || 'pendente').toLowerCase() === 'pendente');
        const erros = dados.filter(m => (m.status_afa || '').toLowerCase() === 'erro');
        const concluidos = dados.filter(m => (m.status_afa || '').toLowerCase() === 'concluido');
        const outros = dados.filter(m => {
            const s = (m.status_afa || '').toLowerCase();
            return s !== 'pendente' && s !== 'erro' && s !== 'concluido';
        });

        let html = '';

        if (pendentes.length > 0) {
            html += `<div class="bg-surface-element/20 px-5 py-2 text-[10px] font-bold uppercase tracking-wider text-yellow-500 border-b border-surface-border/30">Pendentes (${pendentes.length})</div>`;
            html += pendentes.map(m => this.renderItem(m)).join('');
        }
        if (erros.length > 0) {
            html += `<div class="bg-surface-element/20 px-5 py-2 text-[10px] font-bold uppercase tracking-wider text-red-500 border-b border-surface-border/30">Erros (${erros.length})</div>`;
            html += erros.map(m => this.renderItem(m)).join('');
        }
        if (outros.length > 0) {
            html += `<div class="bg-surface-element/20 px-5 py-2 text-[10px] font-bold uppercase tracking-wider text-blue-500 border-b border-surface-border/30">Processando (${outros.length})</div>`;
            html += outros.map(m => this.renderItem(m)).join('');
        }
        if (concluidos.length > 0) {
            html += `<div class="bg-surface-element/20 px-5 py-2 text-[10px] font-bold uppercase tracking-wider text-emerald-500 border-b border-surface-border/30">Concluídos (${concluidos.length})</div>`;
            html += concluidos.map(m => this.renderItem(m)).join('');
        }

        container.innerHTML = html;
    },

    renderItem: function(m) {
        const statusInfo = this.getStatusInfo(m.status_afa);
        const dataRef = m.mes_referencia ? new Date(m.mes_referencia).toLocaleDateString('pt-BR') : '-';

        return `<div class="flex items-center justify-between p-4 border-b border-surface-border/30 hover:bg-surface-element/20 transition-colors group cursor-pointer last:border-b-0"
                    onclick="AFAAdmin.FechamentosModule.abrirDetalhesFechamento('${m.id}')">
            <div class="flex items-center gap-3 min-w-0 flex-1">
                <span class="w-9 h-9 rounded-lg bg-surface-element flex items-center justify-center text-content-muted shrink-0">
                    <i class="ph ph-files text-lg"></i>
                </span>
                <div class="min-w-0">
                    <p class="text-sm font-bold text-content-primary truncate">${m.empresa_nome}</p>
                    <p class="text-[10px] text-content-muted mt-0.5 flex flex-wrap gap-x-3">
                        <span><i class="ph ph-calendar-blank mr-0.5"></i>Ref: ${dataRef}</span>
                        <span><i class="ph ph-swap mr-0.5"></i>${m.tipo_envio || '-'}</span>
                        ${m.empresa_cnpj ? `<span class="font-mono"><i class="ph ph-identification-card mr-0.5"></i>${m.empresa_cnpj}</span>` : ''}
                    </p>
                </div>
            </div>
            <div class="flex items-center gap-3 shrink-0">
                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold ${statusInfo.class}">
                    <span class="w-1.5 h-1.5 rounded-full ${statusInfo.dot}"></span>${statusInfo.label}
                </span>
                <i class="ph ph-caret-right text-content-muted text-sm group-hover:text-afa-brand transition-colors"></i>
            </div>
        </div>`;
    },

    atualizarStats: function(dados) {
        const pendentes = dados.filter(m => (m.status_afa || 'pendente').toLowerCase() === 'pendente').length;
        const concluidos = dados.filter(m => (m.status_afa || '').toLowerCase() === 'concluido').length;
        const erros = dados.filter(m => (m.status_afa || '').toLowerCase() === 'erro').length;

        this.setText('fecho-stat-pendentes', pendentes);
        this.setText('fecho-stat-concluidos', concluidos);
        this.setText('fecho-stat-erros', erros);
    },

    setText: function(id, val) {
        const el = document.getElementById(id);
        if (el) el.textContent = val ?? 0;
    },

    renderEmptyState: function() {
        return '<div class="p-16 text-center text-content-muted"><i class="ph ph-tray text-4xl mb-3 opacity-20 block"></i>Nenhuma movimentação encontrada</div>';
    },

    getStatusInfo: function(status) {
        const st = (status || 'pendente').toLowerCase();
        const map = {
            pendente: { label: 'Pendente', class: 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20', dot: 'bg-yellow-500' },
            processando: { label: 'Processando', class: 'bg-blue-500/10 text-blue-500 border border-blue-500/20', dot: 'bg-blue-500' },
            concluido: { label: 'Concluído', class: 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20', dot: 'bg-emerald-500' },
            erro: { label: 'Erro', class: 'bg-red-500/10 text-red-500 border border-red-500/20', dot: 'bg-red-500' }
        };
        return map[st] || map.pendente;
    },

    abrirDetalhesFechamento: async function(id) {
        try {
            const { data: m, error } = await window.supabase
                .from('movimentacoes_mensais')
                .select('*, empresas:empresa_id(nome_fantasia, razao_social)')
                .eq('id', id)
                .single();

            if (error || !m) return AFAAdmin.showToast('Erro ao carregar detalhes', 'error');

            const dados = m.dados_extraidos || {};
            const isPendente = m.status_afa === 'pendente';
            const empNome = m.empresas?.nome_fantasia || m.empresas?.razao_social || 'Empresa';
            const statusInfo = this.getStatusInfo(m.status_afa);

            const modalHtml = `
                <div id="modal-revisao" class="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fade-in">
                    <div class="card w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
                        <div class="p-5 border-b border-surface-border flex justify-between items-center bg-surface-card">
                            <div>
                                <div class="flex items-center gap-2 mb-1">
                                    <h3 class="text-base font-bold">${empNome}</h3>
                                    <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${statusInfo.class}">
                                        <span class="w-1.5 h-1.5 rounded-full ${statusInfo.dot}"></span>${statusInfo.label}
                                    </span>
                                </div>
                                <p class="text-[10px] text-content-muted font-mono">Evento ${m.id.substring(0,8)} · ${m.tipo_envio || '-'} · Ref: ${this.formatDate(m.mes_referencia)}</p>
                            </div>
                            <button onclick="window.fecharModal()" class="w-8 h-8 rounded-full hover:bg-surface-element flex items-center justify-center transition-colors">
                                <i class="ph ph-x text-lg"></i>
                            </button>
                        </div>

                        <div class="flex-1 overflow-y-auto p-5 md:p-6 space-y-6 bg-surface-base">
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div class="space-y-4">
                                    <h4 class="text-[10px] font-black text-content-muted uppercase tracking-wider border-b border-surface-border pb-2">Dados da Triagem</h4>
                                    <div class="space-y-3">
                                        <div>
                                            <label class="text-[9px] font-bold text-content-muted uppercase block mb-1">Nome</label>
                                            <p class="text-sm font-medium p-2.5 bg-surface-element/50 rounded-lg border border-surface-border/50">${dados.nome || dados.nome_completo || 'N/A'}</p>
                                        </div>
                                        <div class="grid grid-cols-2 gap-3">
                                            <div>
                                                <label class="text-[9px] font-bold text-content-muted uppercase block mb-1">CPF</label>
                                                <p class="text-sm font-medium p-2.5 bg-surface-element/50 rounded-lg border border-surface-border/50">${dados.cpf || 'N/A'}</p>
                                            </div>
                                            <div>
                                                <label class="text-[9px] font-bold text-content-muted uppercase block mb-1">Ação</label>
                                                <p class="text-sm font-medium p-2.5 bg-surface-element/50 rounded-lg border border-surface-border/50 uppercase">${m.tipo_envio || 'N/A'}</p>
                                            </div>
                                        </div>
                                        <div class="grid grid-cols-2 gap-3">
                                            <div>
                                                <label class="text-[9px] font-bold text-content-muted uppercase block mb-1">Cargo</label>
                                                <p class="text-sm font-medium p-2.5 bg-surface-element/50 rounded-lg border border-surface-border/50">${dados.cargo || 'N/A'}</p>
                                            </div>
                                            <div>
                                                <label class="text-[9px] font-bold text-content-muted uppercase block mb-1">Data Mov.</label>
                                                <p class="text-sm font-medium p-2.5 bg-surface-element/50 rounded-lg border border-surface-border/50">${dados.data_admissao || dados.data_demissao || dados.data || 'N/A'}</p>
                                            </div>
                                        </div>
                                        ${m.arquivo_url ? `
                                        <div class="pt-2">
                                            <a href="${m.arquivo_url}" target="_blank" class="inline-flex items-center gap-1.5 text-xs font-bold text-afa-brand hover:underline">
                                                <i class="ph ph-file-pdf"></i> Visualizar documento original
                                            </a>
                                        </div>` : ''}
                                    </div>
                                </div>

                                <div class="space-y-4">
                                    <h4 class="text-[10px] font-black text-content-muted uppercase tracking-wider border-b border-surface-border pb-2">Retorno eSocial</h4>
                                    <div class="space-y-3">
                                        <div>
                                            <label class="text-[9px] font-bold text-content-muted uppercase block mb-1">Protocolo</label>
                                            <input type="text" id="rev-protocolo" value="${m.protocolo_envio || ''}"
                                                class="input-field w-full px-3 py-2.5 rounded-lg text-sm" placeholder="Ex: 1.23456.789..." ${!isPendente ? 'disabled' : ''}>
                                        </div>
                                        <div>
                                            <label class="text-[9px] font-bold text-content-muted uppercase block mb-1">Recibo</label>
                                            <input type="text" id="rev-recibo" value="${m.recibo_esocial || ''}"
                                                class="input-field w-full px-3 py-2.5 rounded-lg text-sm" placeholder="Ex: 1.22222.000000..." ${!isPendente ? 'disabled' : ''}>
                                        </div>
                                        ${isPendente ? `
                                        <div class="p-3 rounded-lg bg-afa-brand/5 border border-afa-brand/10">
                                            <p class="text-[10px] text-content-muted leading-relaxed">
                                                <i class="ph ph-info text-afa-brand mr-1"></i>
                                                Ao inserir o recibo e efetivar, os dados ficam disponíveis para o Cliente e Parceiro.
                                            </p>
                                        </div>` : ''}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="p-4 border-t border-surface-border bg-surface-card flex justify-end gap-2">
                            <button onclick="window.fecharModal()" class="px-5 py-2 text-xs font-bold text-content-muted hover:text-content-primary transition-colors uppercase">Fechar</button>
                            ${isPendente ? `
                                <button onclick="AFAAdmin.FechamentosModule.efetivarEnvio('${m.id}')" class="px-6 py-2 bg-afa-brand text-white text-xs font-bold rounded-lg hover:bg-afa-brand-hover transition-all uppercase">
                                    <i class="ph ph-check"></i> Efetivar Envio
                                </button>
                            ` : `
                                <button disabled class="px-6 py-2 bg-emerald-500/30 text-white/60 text-xs font-bold rounded-lg cursor-not-allowed uppercase">
                                    <i class="ph ph-check-circle"></i> Efetivado
                                </button>
                            `}
                        </div>
                    </div>
                </div>
            `;

            document.getElementById('modal-container').innerHTML = modalHtml;

        } catch (e) {
            console.error('[Fechamentos] Erro ao abrir modal:', e);
            AFAAdmin.showToast('Erro ao carregar detalhes', 'error');
        }
    },

    efetivarEnvio: async function(id) {
        const protocolo = document.getElementById('rev-protocolo')?.value || '';
        const recibo = document.getElementById('rev-recibo')?.value || '';

        if (!recibo) return AFAAdmin.showToast('O número do recibo é obrigatório.', 'error');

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
            if (window.AFAAdmin.DashboardModule) AFAAdmin.DashboardModule.refresh();

        } catch (e) {
            AFAAdmin.showToast('Erro ao efetivar: ' + e.message, 'error');
        }
    },

    formatDate: function(dateStr) {
        if (!dateStr) return '';
        return new Date(dateStr).toLocaleDateString('pt-BR');
    }
};