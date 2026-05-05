// ============================================
// MÓDULO SSO - Segurança e Saúde Ocupacional
// AFA SST Portal - Admin Modular
// Inclui: Vencimentos ASO, PGR, PCMSO, Encaminhamentos
// ============================================

if (!window.AFAAdmin) window.AFAAdmin = {};

AFAAdmin.SSOModule = {
    initialized: false,
    currentTab: 'vencimentos',
    loadingASO: false,
    loadingEnc: false,
    autoRefreshInterval: null,

    init: function() {
        console.log('[SSOModule] Inicializando...');
        this.filtrarVencimentos();
        this.filtrarEncaminhamentos();
        this.startAutoRefresh();
        this.initialized = true;
    },

    refresh: function() {
        if (!this.initialized) return this.init();
        
        console.log('[SSOModule] Refreshing data...');
        // Só faz refresh se não estiver carregando
        if (!this.loadingASO) this.filtrarVencimentos();
        if (!this.loadingEnc) this.filtrarEncaminhamentos();
    },

    // --------------------------------------------
    // AUTO REFRESH
    // --------------------------------------------
    startAutoRefresh: function() {
        if (this.autoRefreshInterval) clearInterval(this.autoRefreshInterval);
        
        this.autoRefreshInterval = setInterval(() => {
            // Só executa se o módulo estiver visível e ativo
            const ssoView = document.getElementById('view-sso');
            if (ssoView && !ssoView.classList.contains('hidden')) {
                console.log('[SSOModule] Auto-refresh executando...');
                this.refresh();
            }
        }, 60000); // 60 segundos
    },

    stopAutoRefresh: function() {
        if (this.autoRefreshInterval) {
            clearInterval(this.autoRefreshInterval);
            this.autoRefreshInterval = null;
        }
    },

    // --------------------------------------------
    // TAB: VENCIMENTOS ASO
    // --------------------------------------------
    filtrarVencimentos: async function() {
        if (this.loadingASO) return;
        
        const tbody = document.getElementById('tbody-vencimentos-aso');
        if (!tbody) return;
        
        this.loadingASO = true;
        
        // Mantém os dados atuais mas mostra um indicador discreto se houver dados
        const hasData = tbody.querySelectorAll('tr').length > 1;
        if (!hasData) {
            tbody.innerHTML = '<tr><td colspan="6" class="p-8 text-center text-content-muted">Carregando...</td></tr>';
        }
        
        const parId = document.getElementById('filtro-sso-parceiro')?.value;
        const empId = document.getElementById('filtro-sso-empresa')?.value;
        const statusFiltro = document.getElementById('filtro-sso-status')?.value;

        try {
            const PAGE = 1000;
            let allAsos = [];
            let start = 0;
            while (true) {
                let q = window.supabase
                    .from('asos')
                    .select(`
                        *,
                        trabalhadores (
                            id, nome, cpf,
                            empresas (id, nome_fantasia, parceiro_id)
                        )
                    `)
                    .order('data_vencimento', { ascending: true })
                    .range(start, start + PAGE - 1);

                const { data: page, error } = await q;
                if (error) throw error;
                if (page) allAsos = allAsos.concat(page);
                if (!page || page.length < PAGE) break;
                start += PAGE;
            }
            const asos = allAsos;

            const hoje = new Date();
            hoje.setHours(0, 0, 0, 0);

            let filtered = (asos || []).map(a => {
                const dataVenc = a.data_vencimento ? new Date(a.data_vencimento + 'T12:00:00') : null;
                let statusEfetivo = a.status;

                if (dataVenc && dataVenc < hoje && a.status !== 'realizado') {
                    statusEfetivo = 'vencido';
                }

                return { ...a, statusEfetivo };
            });

            if (parId) {
                filtered = filtered.filter(a => a.trabalhadores?.empresas?.parceiro_id === parId);
            }
            if (empId) {
                filtered = filtered.filter(a => a.trabalhadores?.empresas?.id === empId);
            }
            if (statusFiltro) {
                filtered = filtered.filter(a => a.statusEfetivo === statusFiltro);
            }

            if (filtered.length === 0) {
                tbody.innerHTML = this.renderEmptyState('vencimentos');
            } else {
                tbody.innerHTML = filtered.map(a => this.renderVencimentoRow(a)).join('');
            }
        } catch (error) {
            console.error('[SSOModule] Erro ao carregar ASOs:', error);
            if (!hasData) tbody.innerHTML = this.renderErrorState(6, error.message);
        } finally {
            this.loadingASO = false;
        }
    },

    renderVencimentoRow: function(aso) {
        const trab = aso.trabalhadores;
        const empresa = trab?.empresas;
        const dataVenc = aso.data_vencimento ? new Date(aso.data_vencimento + 'T12:00:00').toLocaleDateString('pt-BR') : '-';
        
        let statusBadge = '';
        if (aso.statusEfetivo === 'realizado') {
            statusBadge = AFAAdmin.getBadge('realizado');
        } else if (aso.statusEfetivo === 'vencido') {
            statusBadge = `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-red-500/10 text-red-500 border border-red-500/20 shadow-sm">
                <span class="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>Vencido
            </span>`;
        } else {
            statusBadge = AFAAdmin.getBadge('pendente');
        }

        return `<tr class="hover:bg-surface-element/30 transition-all group border-b border-surface-border last:border-0">
            <td class="p-4">
                <div class="flex items-center gap-3">
                    ${AFAAdmin.getAvatar(trab?.nome, 'person')}
                    <div>
                        <p class="text-content-primary font-bold text-xs">${trab?.nome || 'N/A'}</p>
                        <p class="text-[10px] text-content-muted font-mono">${this.formatCPF(trab?.cpf)}</p>
                    </div>
                </div>
            </td>
            <td class="p-4">
                <p class="text-content-primary text-xs font-medium">${empresa?.nome_fantasia || '-'}</p>
            </td>
            <td class="p-4">
                <span class="px-2 py-1 bg-surface-element text-content-secondary rounded text-[10px] font-bold uppercase tracking-wider">${aso.tipo_aso || 'EXAME'}</span>
            </td>
            <td class="p-4">
                <p class="text-xs font-mono ${aso.statusEfetivo === 'vencido' ? 'text-red-500 font-bold' : 'text-content-secondary'}">${dataVenc}</p>
            </td>
            <td class="p-4">${statusBadge}</td>
            <td class="p-4 text-right">
                <div class="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onclick="AFAAdmin.SSOModule.abrirModalRegistroASO('${aso.id}')" class="p-2 text-emerald-500 hover:bg-emerald-500/10 rounded-lg transition-colors" title="Registrar Resultado">
                        <i class="ph ph-stethoscope text-lg"></i>
                    </button>
                    <button onclick="AFAAdmin.SSOModule.abrirModalEncaminhamento(null, '${trab?.id}')" class="p-2 text-afa-brand hover:bg-afa-brand/10 rounded-lg transition-colors" title="Novo Encaminhamento">
                        <i class="ph ph-paper-plane-tilt text-lg"></i>
                    </button>
                </div>
            </td>
        </tr>`;
    },

    // --------------------------------------------
    // TAB: ENCAMINHAMENTOS
    // --------------------------------------------
    filtrarEncaminhamentos: async function() {
        if (this.loadingEnc) return;
        
        const tbody = document.getElementById('tbody-encaminhamentos');
        if (!tbody) return;

        this.loadingEnc = true;
        
        const hasData = tbody.querySelectorAll('tr').length > 1;
        if (!hasData) {
            tbody.innerHTML = '<tr><td colspan="6" class="p-8 text-center text-content-muted">Carregando...</td></tr>';
        }
        
        const parId = document.getElementById('filtro-enc-parceiro')?.value;
        const empId = document.getElementById('filtro-enc-empresa')?.value;

        try {
            let query = window.supabase
                .from('encaminhamentos')
                .select(`
                    *,
                    trabalhadores (
                        id, nome, cpf, empresa_id,
                        empresas (id, nome_fantasia, parceiro_id)
                    ),
                    clinicas (id, nome)
                `)
                .order('criado_em', { ascending: false });

            const { data: encams, error } = await query;

            if (error) throw error;

            let filtered = encams || [];
            if (parId) {
                filtered = filtered.filter(e => e.trabalhadores?.empresas?.parceiro_id === parId);
            }
            if (empId) {
                filtered = filtered.filter(e => e.trabalhadores?.empresa_id === empId);
            }

            if (filtered.length === 0) {
                tbody.innerHTML = this.renderEmptyState('encaminhamentos');
            } else {
                tbody.innerHTML = filtered.map(e => this.renderEncaminhamentoRow(e)).join('');
            }
        } catch (error) {
            console.error('[SSOModule] Erro ao carregar encaminhamentos:', error);
            if (!hasData) tbody.innerHTML = this.renderErrorState(6, error.message);
        } finally {
            this.loadingEnc = false;
        }
    },

    renderEncaminhamentoRow: function(enc) {
        const trab = enc.trabalhadores;
        const empresa = trab?.empresas;
        const clinica = enc.clinicas;
        const dataEnc = enc.criado_em ? new Date(enc.criado_em).toLocaleDateString('pt-BR') : '-';
        
        const statusBadge = enc.status === 'concluido' ? 
            AFAAdmin.getBadge('realizado') : 
            AFAAdmin.getBadge('pendente');

        return `<tr class="hover:bg-surface-element/30 transition-all group border-b border-surface-border last:border-0">
            <td class="p-4 text-xs font-mono text-content-secondary">${dataEnc}</td>
            <td class="p-4">
                <div class="flex items-center gap-3">
                    ${AFAAdmin.getAvatar(trab?.nome, 'person')}
                    <div>
                        <p class="text-content-primary font-bold text-xs">${trab?.nome || 'N/A'}</p>
                        <p class="text-[10px] text-content-muted font-mono">${this.formatCPF(trab?.cpf)}</p>
                    </div>
                </div>
            </td>
            <td class="p-4">
                <p class="text-content-primary text-xs font-medium">${empresa?.nome_fantasia || '-'}</p>
                ${clinica ? `<p class="text-[10px] text-emerald-500 font-bold uppercase mt-0.5"><i class="ph ph-hospital-fill mr-1"></i>${clinica.nome}</p>` : ''}
            </td>
            <td class="p-4">
                <span class="px-2 py-1 bg-surface-element text-content-secondary rounded text-[10px] font-bold uppercase tracking-wider">${enc.tipo_encaminhamento || 'ASO'}</span>
            </td>
            <td class="p-4">${statusBadge}</td>
            <td class="p-4 text-right">
                <div class="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    ${enc.status !== 'concluido' ? `
                        <button onclick="AFAAdmin.SSOModule.abrirModalRegistroASO(null, '${enc.id}')" class="p-2 text-emerald-500 hover:bg-emerald-500/10 rounded-lg transition-colors" title="Registrar ASO">
                            <i class="ph ph-check-circle text-lg"></i>
                        </button>
                        <button onclick="AFAAdmin.SSOModule.abrirModalEncaminhamento('${enc.id}')" class="p-2 text-content-muted hover:text-content-primary hover:bg-surface-element rounded-lg transition-colors" title="Editar">
                            <i class="ph ph-pencil-simple text-lg"></i>
                        </button>
                    ` : ''}
                    <button onclick="AFAAdmin.SSOModule.excluirEncaminhamento('${enc.id}')" class="p-2 text-red-400 hover:bg-red-400/10 rounded-lg transition-colors" title="Excluir">
                        <i class="ph ph-trash text-lg"></i>
                    </button>
                </div>
            </td>
        </tr>`;
    },

    // --------------------------------------------
    // MODAL: ENCAMINHAMENTO
    // --------------------------------------------
    abrirModalEncaminhamento: async function(id = null, trabId = null) {
        try {
            const [{ data: empresas }, { data: clinicas }] = await Promise.all([
                window.supabase.from('empresas').select('id, nome_fantasia').order('nome_fantasia'),
                window.supabase.from('clinicas').select('id, nome').eq('status', 'ativo').order('nome')
            ]);

            let encData = null;
            if (id) {
                const { data } = await window.supabase.from('encaminhamentos').select('*').eq('id', id).single();
                encData = data;
            }

            const modal = this.criarModal('modal-encaminhamento', `
                <div class="bg-surface-card border border-surface-border rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl animate-fade-in-up">
                    <div class="p-6 border-b border-surface-border flex justify-between items-center bg-surface-element/20">
                        <div>
                            <h3 class="text-lg font-black uppercase tracking-tight">${id ? 'Editar' : 'Novo'} Encaminhamento</h3>
                            <p class="text-[10px] text-content-muted font-bold uppercase">Gestão de Saúde Ocupacional</p>
                        </div>
                        <button onclick="fecharModal()" class="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-surface-element transition-colors"><i class="ph ph-x text-2xl"></i></button>
                    </div>
                    <div class="p-8 overflow-y-auto max-h-[calc(90vh-160px)] space-y-6">
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div class="space-y-4">
                                <div>
                                    <label class="block text-[10px] font-black uppercase text-content-muted mb-1.5 ml-1">Empresa Cliente</label>
                                    <select id="modal-enc-empresa" onchange="AFAAdmin.SSOModule.carregarTrabalhadoresModal()" class="input-field w-full px-4 py-3 rounded-xl text-sm font-medium">
                                        <option value="">Selecione a Empresa...</option>
                                        ${(empresas || []).map(e => `<option value="${e.id}" ${encData?.empresa_id === e.id ? 'selected' : ''}>${e.nome_fantasia}</option>`).join('')}
                                    </select>
                                </div>
                                <div>
                                    <label class="block text-[10px] font-black uppercase text-content-muted mb-1.5 ml-1">Trabalhador</label>
                                    <select id="modal-enc-trabalhador" class="input-field w-full px-4 py-3 rounded-xl text-sm font-medium">
                                        <option value="">Selecione primeiro a empresa...</option>
                                    </select>
                                </div>
                                <div>
                                    <label class="block text-[10px] font-black uppercase text-content-muted mb-1.5 ml-1">Tipo de Exame</label>
                                    <select id="modal-enc-tipo" class="input-field w-full px-4 py-3 rounded-xl text-sm font-medium">
                                        <option value="admissional" ${encData?.tipo_encaminhamento === 'admissional' ? 'selected' : ''}>Admissional</option>
                                        <option value="periodico" ${encData?.tipo_encaminhamento === 'periodico' ? 'selected' : ''}>Periódico</option>
                                        <option value="demissional" ${encData?.tipo_encaminhamento === 'demissional' ? 'selected' : ''}>Demissional</option>
                                        <option value="mudanca_funcao" ${encData?.tipo_encaminhamento === 'mudanca_funcao' ? 'selected' : ''}>Mudança de Função</option>
                                        <option value="retorno_trabalho" ${encData?.tipo_encaminhamento === 'retorno_trabalho' ? 'selected' : ''}>Retorno ao Trabalho</option>
                                    </select>
                                </div>
                            </div>
                            <div class="space-y-4">
                                <div>
                                    <label class="block text-[10px] font-black uppercase text-content-muted mb-1.5 ml-1">Clínica (Opcional)</label>
                                    <select id="modal-enc-clinica" class="input-field w-full px-4 py-3 rounded-xl text-sm font-medium">
                                        <option value="">Rede Própria AFA</option>
                                        ${(clinicas || []).map(c => `<option value="${c.id}" ${encData?.clinica_id === c.id ? 'selected' : ''}>${c.nome}</option>`).join('')}
                                    </select>
                                </div>
                                <div>
                                    <label class="block text-[10px] font-black uppercase text-content-muted mb-1.5 ml-1">Data Agendada</label>
                                    <input type="date" id="modal-enc-data" class="input-field w-full px-4 py-3 rounded-xl text-sm font-medium" value="${encData?.data_encaminhamento || new Date().toISOString().split('T')[0]}">
                                </div>
                                <div>
                                    <label class="block text-[10px] font-black uppercase text-content-muted mb-1.5 ml-1">Status</label>
                                    <select id="modal-enc-status" class="input-field w-full px-4 py-3 rounded-xl text-sm font-medium">
                                        <option value="pendente" ${encData?.status === 'pendente' ? 'selected' : ''}>Pendente</option>
                                        <option value="concluido" ${encData?.status === 'concluido' ? 'selected' : ''}>Concluído</option>
                                        <option value="cancelado" ${encData?.status === 'cancelado' ? 'selected' : ''}>Cancelado</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                        <div>
                            <label class="block text-[10px] font-black uppercase text-content-muted mb-1.5 ml-1">Observações Técnicas</label>
                            <textarea id="modal-enc-obs" rows="3" class="input-field w-full px-4 py-3 rounded-xl text-sm font-medium" placeholder="Ex: Necessita jejum de 8h para exames complementares...">${encData?.observacoes || ''}</textarea>
                        </div>
                    </div>
                    <div class="p-6 border-t border-surface-border flex justify-end gap-3 bg-surface-element/10">
                        <button onclick="fecharModal()" class="px-6 py-3 rounded-xl text-xs font-bold text-content-muted hover:bg-surface-element transition-colors uppercase tracking-widest">Descartar</button>
                        <button onclick="AFAAdmin.SSOModule.salvarEncaminhamento('${id || ''}')" class="px-8 py-3 bg-afa-brand text-white text-xs font-black rounded-xl hover:shadow-lg hover:shadow-afa-brand/20 transition-all uppercase tracking-widest">
                            ${id ? 'Salvar Alterações' : 'Emitir Encaminhamento'}
                        </button>
                    </div>
                </div>
            `);

            document.body.appendChild(modal);
            setTimeout(() => modal.classList.remove('hidden'), 10);

            if (encData?.empresa_id || trabId) {
                const targetEmp = encData?.empresa_id || (await this.getEmpresaFromTrabalhador(trabId));
                if (document.getElementById('modal-enc-empresa')) {
                    document.getElementById('modal-enc-empresa').value = targetEmp;
                    await this.carregarTrabalhadoresModal(encData?.trabalhador_id || trabId);
                }
            }
        } catch (error) {
            console.error('[SSOModule] Erro ao abrir modal:', error);
            AFAAdmin.showToast('Erro ao preparar formulário', 'error');
        }
    },

    getEmpresaFromTrabalhador: async function(trabId) {
        const { data } = await window.supabase.from('trabalhadores').select('empresa_id').eq('id', trabId).single();
        return data?.empresa_id;
    },

    carregarTrabalhadoresModal: async function(selectedId = null) {
        const empId = document.getElementById('modal-enc-empresa')?.value;
        if (!empId) return;

        const { data: trabs } = await window.supabase
            .from('trabalhadores')
            .select('id, nome')
            .eq('empresa_id', empId)
            .order('nome');

        const select = document.getElementById('modal-enc-trabalhador');
        if (select) {
            select.innerHTML = '<option value="">Selecione o Trabalhador...</option>' + 
                (trabs || []).map(t => `<option value="${t.id}" ${selectedId === t.id ? 'selected' : ''}>${t.nome}</option>`).join('');
        }
    },

    salvarEncaminhamento: async function(id = '') {
        const dados = {
            empresa_id: document.getElementById('modal-enc-empresa')?.value,
            trabalhador_id: document.getElementById('modal-enc-trabalhador')?.value,
            tipo_encaminhamento: document.getElementById('modal-enc-tipo')?.value,
            clinica_id: document.getElementById('modal-enc-clinica')?.value || null,
            data_encaminhamento: document.getElementById('modal-enc-data')?.value,
            status: document.getElementById('modal-enc-status')?.value,
            observacoes: document.getElementById('modal-enc-obs')?.value
        };

        if (!dados.empresa_id || !dados.trabalhador_id) {
            return AFAAdmin.showToast('Empresa e Trabalhador são obrigatórios', 'warning');
        }

        try {
            let res;
            if (id) {
                res = await window.supabase.from('encaminhamentos').update(dados).eq('id', id);
            } else {
                res = await window.supabase.from('encaminhamentos').insert(dados);
            }

            if (res.error) throw res.error;

            AFAAdmin.showToast(id ? 'Encaminhamento atualizado!' : 'Encaminhamento criado!', 'success');
            fecharModal();
            this.filtrarEncaminhamentos();
        } catch (error) {
            AFAAdmin.showToast('Erro ao salvar: ' + error.message, 'error');
        }
    },

    excluirEncaminhamento: async function(id) {
        if (!confirm('Deseja realmente excluir este encaminhamento?')) return;
        try {
            const { error } = await window.supabase.from('encaminhamentos').delete().eq('id', id);
            if (error) throw error;
            AFAAdmin.showToast('Encaminhamento removido', 'success');
            this.filtrarEncaminhamentos();
        } catch (error) {
            AFAAdmin.showToast('Erro ao excluir: ' + error.message, 'error');
        }
    },

    // --------------------------------------------
    // MODAL: REGISTRO DE ASO (Operacional)
    // --------------------------------------------
    abrirModalRegistroASO: async function(asoId = null, encId = null) {
        try {
            let asoData = null;
            let encData = null;

            if (asoId) {
                const { data } = await window.supabase.from('asos').select('*, trabalhadores(nome, empresa_id)').eq('id', asoId).single();
                asoData = data;
            } else if (encId) {
                const { data } = await window.supabase.from('encaminhamentos').select('*, trabalhadores(nome, empresa_id)').eq('id', encId).single();
                encData = data;
            }

            const trab = asoData?.trabalhadores || encData?.trabalhadores;
            const trabNome = trab?.nome || 'Trabalhador';
            const { data: profissionais } = await window.supabase.from('profissionais').select('id, nome, tipo_profissional').eq('status', 'ativo').order('nome');

            const modal = this.criarModal('modal-registro-aso', `
                <div class="bg-surface-card border border-surface-border rounded-2xl w-full max-w-xl shadow-2xl animate-fade-in-up">
                    <div class="p-6 border-b border-surface-border flex justify-between items-center bg-emerald-500/5">
                        <div>
                            <h3 class="text-lg font-black uppercase tracking-tight text-emerald-500">Registrar Realização de ASO</h3>
                            <p class="text-[10px] text-content-muted font-bold uppercase">${trabNome}</p>
                        </div>
                        <button onclick="fecharModal()" class="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-surface-element transition-colors"><i class="ph ph-x text-2xl"></i></button>
                    </div>
                    <div class="p-8 space-y-6">
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-[10px] font-black uppercase text-content-muted mb-1.5 ml-1">Data Realização *</label>
                                <input type="date" id="modal-aso-data-real" class="input-field w-full px-4 py-3 rounded-xl text-sm font-medium" value="${new Date().toISOString().split('T')[0]}">
                            </div>
                            <div>
                                <label class="block text-[10px] font-black uppercase text-content-muted mb-1.5 ml-1">Próximo Vencimento *</label>
                                <input type="date" id="modal-aso-data-venc" class="input-field w-full px-4 py-3 rounded-xl text-sm font-medium" value="${this.calcularVencimentoPadrao()}">
                            </div>
                        </div>
                        <div>
                            <label class="block text-[10px] font-black uppercase text-content-muted mb-1.5 ml-1">Natureza do Exame *</label>
                            <select id="modal-aso-natureza" class="input-field w-full px-4 py-3 rounded-xl text-sm font-medium">
                                <option value="">Selecione...</option>
                                <option value="Admissional">Admissional</option>
                                <option value="Periódico">Periódico</option>
                                <option value="Retorno ao Trabalho">Retorno ao Trabalho</option>
                                <option value="Mudança de Função">Mudança de Função</option>
                                <option value="Demissional">Demissional</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-[10px] font-black uppercase text-content-muted mb-1.5 ml-1">Resultado Clínica *</label>
                            <div class="flex gap-2">
                                <label class="flex-1 cursor-pointer">
                                    <input type="radio" name="aso-resultado" value="Apto" class="hidden peer">
                                    <div class="p-3 text-center rounded-xl border border-surface-border text-[10px] font-black uppercase peer-checked:bg-emerald-500/10 peer-checked:border-emerald-500 peer-checked:text-emerald-500 transition-all">Apto</div>
                                </label>
                                <label class="flex-1 cursor-pointer">
                                    <input type="radio" name="aso-resultado" value="Inapto" class="hidden peer">
                                    <div class="p-3 text-center rounded-xl border border-surface-border text-[10px] font-black uppercase peer-checked:bg-red-500/10 peer-checked:border-red-500 peer-checked:text-red-500 transition-all">Inapto</div>
                                </label>
                                <label class="flex-1 cursor-pointer">
                                    <input type="radio" name="aso-resultado" value="Apto com Restrições" class="hidden peer">
                                    <div class="p-3 text-center rounded-xl border border-surface-border text-[10px] font-black uppercase peer-checked:bg-amber-500/10 peer-checked:border-amber-500 peer-checked:text-amber-500 transition-all">Apto c/ Restrição</div>
                                </label>
                            </div>
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-[10px] font-black uppercase text-content-muted mb-1.5 ml-1">Médico / Profissional *</label>
                                <select id="modal-aso-profissional" class="input-field w-full px-4 py-3 rounded-xl text-sm font-medium">
                                    <option value="">Selecione...</option>
                                    ${(profissionais || []).map(p => `<option value="${p.id}">${p.nome}</option>`).join('')}
                                </select>
                            </div>
                            <div>
                                <label class="block text-[10px] font-black uppercase text-content-muted mb-1.5 ml-1">CRM do Médico</label>
                                <input type="text" id="modal-aso-crm" class="input-field w-full px-4 py-3 rounded-xl text-sm font-medium" placeholder="Ex: CRM-SP 123456">
                            </div>
                        </div>
                        <div>
                            <label class="block text-[10px] font-black uppercase text-content-muted mb-1.5 ml-1">Observações do ASO</label>
                            <textarea id="modal-aso-obs" rows="2" class="input-field w-full px-4 py-3 rounded-xl text-sm font-medium" placeholder="Anotações complementares..."></textarea>
                        </div>
                    </div>
                    <div class="p-6 border-t border-surface-border flex justify-end gap-3 bg-surface-element/10">
                        <button onclick="fecharModal()" class="px-6 py-3 rounded-xl text-xs font-bold text-content-muted hover:bg-surface-element transition-colors uppercase tracking-widest">Cancelar</button>
                        <button onclick="AFAAdmin.SSOModule.salvarRegistroASO('${asoId || ''}', '${encId || ''}')" class="px-8 py-3 bg-emerald-500 text-white text-xs font-black rounded-xl hover:shadow-lg hover:shadow-emerald-500/20 transition-all uppercase tracking-widest">
                            Finalizar e Sincronizar
                        </button>
                    </div>
                </div>
            `);

            document.body.appendChild(modal);
            setTimeout(() => modal.classList.remove('hidden'), 10);
        } catch (error) {
            console.error('[SSOModule] Erro ao abrir registro ASO:', error);
            AFAAdmin.showToast('Erro ao carregar dados do registro', 'error');
        }
    },

    calcularVencimentoPadrao: function() {
        const d = new Date();
        d.setFullYear(d.getFullYear() + 1);
        return d.toISOString().split('T')[0];
    },

    salvarRegistroASO: async function(asoId, encId) {
        const dataReal = document.getElementById('modal-aso-data-real')?.value;
        const dataVenc = document.getElementById('modal-aso-data-venc')?.value;
        const natureza = document.getElementById('modal-aso-natureza')?.value;
        const resultado = document.querySelector('input[name="aso-resultado"]:checked')?.value;
        const profissionalId = document.getElementById('modal-aso-profissional')?.value;
        const crm = document.getElementById('modal-aso-crm')?.value;
        const obs = document.getElementById('modal-aso-obs')?.value;

        if (!dataReal || !dataVenc) {
            return AFAAdmin.showToast('Datas são obrigatórias', 'warning');
        }

        if (!natureza) {
            return AFAAdmin.showToast('Natureza do exame é obrigatória', 'warning');
        }

        if (!resultado) {
            return AFAAdmin.showToast('Resultado do ASO é obrigatório', 'warning');
        }

        if (!profissionalId) {
            return AFAAdmin.showToast('Profissional responsável é obrigatório', 'warning');
        }

        try {
            if (encId && !asoId) {
                const { data: enc } = await window.supabase.from('encaminhamentos').select('*').eq('id', encId).single();
                const { error: errAso } = await window.supabase.from('asos').insert({
                    trabalhador_id: enc.trabalhador_id,
                    empresa_id: enc.empresa_id,
                    tipo_aso: natureza,
                    natureza_exame: natureza,
                    data_realizacao: dataReal,
                    data_vencimento: dataVenc,
                    status: 'realizado',
                    resultado: resultado,
                    medico_examinador_crm: crm || null,
                    obs: obs || null
                });
                if (errAso) throw errAso;
                await window.supabase.from('encaminhamentos').update({ status: 'concluido', data_conclusao: dataReal }).eq('id', encId);
            }
            else if (asoId) {
                const { error: errUpd } = await window.supabase.from('asos').update({
                    tipo_aso: natureza,
                    natureza_exame: natureza,
                    data_realizacao: dataReal,
                    data_vencimento: dataVenc,
                    status: 'realizado',
                    resultado: resultado,
                    medico_examinador_crm: crm || null,
                    obs: obs || null,
                    atualizado_em: new Date().toISOString()
                }).eq('id',asoId);
                if (errUpd) throw errUpd;
            }

            AFAAdmin.showToast('ASO registrado com sucesso!', 'success');
            fecharModal();
            this.filtrarVencimentos();
            this.filtrarEncaminhamentos();
        } catch (error) {
            console.error('[SSOModule] Erro ao salvar ASO:', error);
            AFAAdmin.showToast('Erro ao salvar registro: ' + error.message, 'error');
        }
    },

    abrirNovoEncaminhamento: async function() {
        // Chamar a função abrirModalEncaminhamento sem parâmetros para abrir o modal para um novo encaminhamento
        AFAAdmin.SSOModule.abrirModalEncaminhamento();
    },

    showSSOTab: function(tabId, button) {
        document.querySelectorAll('.sso-tab').forEach(tab => {
            tab.classList.remove('active', 'text-white');
            tab.classList.add('text-content-muted');
        });
        
        if (button) {
            button.classList.add('active', 'text-white');
            button.classList.remove('text-content-muted');
        }

        document.querySelectorAll('.sso-content').forEach(content => {
            content.classList.add('hidden');
        });

        const target = document.getElementById('sso-' + tabId);
        if (target) target.classList.remove('hidden');
        this.currentTab = tabId;
        
        if (tabId === 'vencimentos') this.filtrarVencimentos();
        if (tabId === 'encaminhamentos') this.filtrarEncaminhamentos();
    },

    formatCPF: function(cpf) {
        if (!cpf) return '-';
        const c = cpf.replace(/\D/g, '');
        if (c.length === 11) {
            return c.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
        }
        return cpf;
    },

    renderEmptyState: function(type) {
        const msgs = {
            vencimentos: 'Nenhum vencimento de ASO mapeado.',
            encaminhamentos: 'Nenhum encaminhamento pendente ou realizado.'
        };
        return `<tr><td colspan="6" class="p-20 text-center">
            <div class="flex flex-col items-center justify-center opacity-30">
                <i class="ph ph-files text-6xl mb-4"></i>
                <p class="text-sm font-bold uppercase tracking-widest">${msgs[type]}</p>
            </div>
        </td></tr>`;
    },

    renderErrorState: function(cols, msg) {
        return `<tr><td colspan="${cols}" class="p-12 text-center">
            <div class="bg-red-500/10 border border-red-500/20 p-6 rounded-2xl inline-block max-w-md">
                <i class="ph ph-warning-circle text-3xl text-red-500 mb-2"></i>
                <p class="text-red-500 font-bold text-sm">Falha na Comunicação</p>
                <p class="text-red-500/70 text-[10px] uppercase font-bold mt-1">${msg}</p>
            </div>
        </td></tr>`;
    },

    criarModal: function(id, content) {
        const div = document.createElement('div');
        div.id = id;
        div.className = 'fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center hidden p-4';
        div.innerHTML = content;
        div.addEventListener('click', (e) => {
            if (e.target === div) fecharModal();
        });
        return div;
    }
};

window.showSSOTab = function(tabId, button) {
    if (AFAAdmin.SSOModule) AFAAdmin.SSOModule.showSSOTab(tabId, button);
};
