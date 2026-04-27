// ============================================
// MÓDULO SSO - Segurança e Saúde Ocupacional
// AFA SST Portal - Admin Modular
// Inclui: Vencimentos ASO, PGR, PCMSO, Encaminhamentos
// ============================================

if (!window.AFAAdmin) window.AFAAdmin = {};

AFAAdmin.SSOModule = {
    initialized: false,
    currentTab: 'vencimentos',

    init: function() {
        this.carregarFiltros();
        this.filtrarVencimentos();
        this.filtrarEncaminhamentos();
        this.initialized = true;
        console.log('[SSOModule] Inicializado');
    },

    refresh: function() {
        if (!this.initialized) {
            this.init();
        } else {
            this.filtrarVencimentos();
            this.filtrarEncaminhamentos();
        }
    },

    carregarFiltros: async function() {
        const [{ data: parceiros }, { data: empresas }] = await Promise.all([
            window.supabase.from('parceiros').select('id, nome').order('nome'),
            window.supabase.from('empresas').select('id, nome_fantasia').order('nome_fantasia')
        ]);

        const optsParceiros = '<option value="">Todos os Parceiros</option>' + 
            (parceiros || []).map(p => `<option value="${p.id}">${p.nome}</option>`).join('');
        
        const optsEmpresas = '<option value="">Todas as Empresas</option>' + 
            (empresas || []).map(e => `<option value="${e.id}">${e.nome_fantasia}</option>`).join('');

        ['filtro-sso-parceiro', 'filtro-enc-parceiro'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.innerHTML = optsParceiros;
        });

        ['filtro-sso-empresa', 'filtro-enc-empresa', 'filtro-pgr-empresa', 'filtro-pcmso-empresa'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.innerHTML = optsEmpresas;
        });
    },

    // --------------------------------------------
    // TAB: VENCIMENTOS ASO
    // --------------------------------------------
    filtrarVencimentos: async function() {
        const tbody = document.getElementById('tbody-vencimentos-aso');
        if (tbody) tbody.innerHTML = '<tr><td colspan="6" class="p-8 text-center text-afa-text">Carregando...</td></tr>';
        
        const parId = document.getElementById('filtro-sso-parceiro')?.value;
        const empId = document.getElementById('filtro-sso-empresa')?.value;
        const status = document.getElementById('filtro-sso-status')?.value;

        try {
            const { data: asos, error } = await window.supabase
                .from('asos')
                .select('*, trabalhadores(nome, cpf, empresas(id, nome_fantasia, parceiro_id))')
                .order('data_vencimento', { ascending: true });

            if (error) {
                console.error('[SSO] Erro:', error);
                if (tbody) tbody.innerHTML = `<tr><td colspan="6" class="p-8 text-center text-red-500">Erro: ${error.message}</td></tr>`;
                return;
            }

            let filtered = asos || [];
            
            if (parId) {
                filtered = filtered.filter(a => a.trabalhadores?.empresas?.parceiro_id === parId);
            }
            if (empId) {
                filtered = filtered.filter(a => a.trabalhadores?.empresas?.id === empId);
            }
            if (status) {
                filtered = filtered.filter(a => a.status === status);
            }

            if (tbody) {
                tbody.innerHTML = filtered.length ? filtered.map(a => this.renderVencimentoRow(a)).join('') : this.renderEmptyState('vencimentos');
            }
        } catch (e) {
            console.error('[SSO] Exception:', e);
            if (tbody) tbody.innerHTML = `<tr><td colspan="6" class="p-8 text-center text-red-500">Erro: ${e.message}</td></tr>`;
        }
    },

    renderVencimentoRow: function(aso) {
        const trab = aso.trabalhadores;
        const empresa = trab?.empresas;
        const dataVenc =aso.data_vencimento ? new Date(aso.data_vencimento).toLocaleDateString('pt-BR') : '-';
        const isVencido =aso.data_vencimento && new Date(aso.data_vencimento) < new Date();
        
        let statusBadge = '';
        if (aso.status === 'realizado') {
            statusBadge = AFAAdmin.getBadge('realizado');
        } else if (isVencido) {
            statusBadge = `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-red-500/10 text-red-500 border border-red-500/20">
                <span class="w-1.5 h-1.5 rounded-full bg-red-500"></span>Vencido
            </span>`;
        } else {
            statusBadge = AFAAdmin.getBadge('pendente');
        }

        return `<tr class="hover:bg-white/[0.04] transition-colors group">
            <td class="p-4">
                <div class="flex items-center gap-3">
                    ${AFAAdmin.getAvatar(trab?.nome, 'person')}
                    <div>
                        <p class="text-white font-bold text-xs">${trab?.nome || '-'}</p>
                        <p class="text-[10px] text-afa-text">${this.formatCPF(trab?.cpf)}</p>
                    </div>
                </div>
            </td>
            <td class="p-4 text-afa-text text-xs">${empresa?.nome_fantasia || '-'}</td>
            <td class="p-4 text-afa-text text-xs"><span class="bg-white/5 px-2 py-1 rounded">${aso.tipo_aso || '-'}</span></td>
            <td class="p-4 text-afa-text text-xs font-mono ${isVencido ? 'text-red-500' : ''}">${dataVenc}</td>
            <td class="p-4">${statusBadge}</td>
            <td class="p-4 text-right opacity-50 group-hover:opacity-100 transition-opacity">
                <button onclick="AFAAdmin.SSOModule.registrarASO('${aso.id}')" class="p-1.5 text-afa-text hover:text-emerald-500 hover:bg-emerald-500/10 rounded transition-colors mr-1" title="Registrar Realização">
                    <i class="ph ph-check-circle text-lg"></i>
                </button>
                <button onclick="AFAAdmin.SSOModule.gerarEncaminhamento('${aso.id}')" class="p-1.5 text-afa-text hover:text-blue-400 hover:bg-blue-400/10 rounded transition-colors" title="Encaminhar">
                    <i class="ph ph-arrow-right text-lg"></i>
                </button>
            </td>
        </tr>`;
    },

    registrarASO: async function(id) {
        const dataRealizacao = prompt('Data de realização do exame (DD/MM/AAAA):', new Date().toLocaleDateString('pt-BR'));
        if (!dataRealizacao) return;

        const parts = dataRealizacao.split('/');
        if (parts.length !== 3) {
            AFAAdmin.showToast('Data inválida. Use o formato DD/MM/AAAA', 'error');
            return;
        }

        const dataFormat = `${parts[2]}-${parts[1]}-${parts[0]}`;
        
        const { error } = await window.supabase.from('asos').update({
            status: 'realizado',
            data_realizacao: dataFormat,
            obs: 'Registrado via portal admin'
        }).eq('id', id);

        if (error) {
            AFAAdmin.showToast('Erro ao registrar: ' + error.message, 'error');
        } else {
            AFAAdmin.showToast('ASO registrado com sucesso!', 'success');
            this.filtrarVencimentos();
        }
    },

    gerarEncaminhamento: function(asoId) {
        this.abrirNovoEncaminhamento(asoId);
    },

    // --------------------------------------------
    // TAB: PGR
    // --------------------------------------------
    carregarPGR: async function() {
        const empId = document.getElementById('filtro-pgr-empresa')?.value;
        if (!empId) return AFAAdmin.showToast('Selecione uma empresa', 'error');

        const { data: pgrs } = await window.supabase.from('documentos')
            .select('*')
            .eq('empresa_id', empId)
            .eq('tipo', 'pgr')
            .order('criado_em', { ascending: false });

        const container = document.getElementById('lista-pgr');
        if (container) {
            if (pgrs && pgrs.length) {
                container.innerHTML = pgrs.map(p => this.renderDocumentoCard(p, 'pgr')).join('');
            } else {
                container.innerHTML = `<div class="p-8 text-center text-afa-text col-span-3">
                    <i class="ph ph-file-text text-4xl mb-3 opacity-20"></i>
                    <p>Nenhum PGR encontrado para esta empresa</p>
                </div>`;
            }
        }
    },

    importarPGR: async function(evt) {
        const empId = document.getElementById('filtro-pgr-empresa')?.value;
        if (!empId) {
            AFAAdmin.showToast('Selecione uma empresa primeiro', 'error');
            evt.target.value = '';
            return;
        }

        const file = evt.target.files[0];
        if (!file) return;

        try {
            const fileName = `pgr/${empId}/${Date.now()}_${file.name}`;
            
            const { error: uploadError } = await window.supabase.storage
                .from('documentos')
                .upload(fileName, file);

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = window.supabase.storage
                .from('documentos')
                .getPublicUrl(fileName);

            const { error: dbError } = await window.supabase.from('documentos').insert({
                empresa_id: empId,
                tipo: 'pgr',
                nome: file.name,
                url: publicUrl,
                status: 'ativo'
            });

            if (dbError) throw dbError;

            AFAAdmin.showToast('PGR importado com sucesso!', 'success');
            this.carregarPGR();
        } catch (e) {
            AFAAdmin.showToast('Erro ao importar: ' + e.message, 'error');
        } finally {
            evt.target.value = '';
        }
    },

    // --------------------------------------------
    // TAB: PCMSO
    // --------------------------------------------
    carregarPCMSO: async function() {
        const empId = document.getElementById('filtro-pcmso-empresa')?.value;
        if (!empId) return AFAAdmin.showToast('Selecione uma empresa', 'error');

        const { data: pcmso } = await window.supabase.from('documentos')
            .select('*')
            .eq('empresa_id', empId)
            .eq('tipo', 'pcmso')
            .order('criado_em', { ascending: false });

        const container = document.getElementById('lista-pcmso');
        if (container) {
            if (pcmso && pcmso.length) {
                container.innerHTML = pcmso.map(p => this.renderDocumentoCard(p, 'pcmso')).join('');
            } else {
                container.innerHTML = `<div class="p-8 text-center text-afa-text col-span-3">
                    <i class="ph ph-first-aid-kit text-4xl mb-3 opacity-20"></i>
                    <p>Nenhum PCMSO encontrado para esta empresa</p>
                </div>`;
            }
        }
    },

    importarPCMSO: async function(evt) {
        const empId = document.getElementById('filtro-pcmso-empresa')?.value;
        if (!empId) {
            AFAAdmin.showToast('Selecione uma empresa primeiro', 'error');
            evt.target.value = '';
            return;
        }

        const file = evt.target.files[0];
        if (!file) return;

        try {
            const fileName = `pcmso/${empId}/${Date.now()}_${file.name}`;
            
            const { error: uploadError } = await window.supabase.storage
                .from('documentos')
                .upload(fileName, file);

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = window.supabase.storage
                .from('documentos')
                .getPublicUrl(fileName);

            const { error: dbError } = await window.supabase.from('documentos').insert({
                empresa_id: empId,
                tipo: 'pcmso',
                nome: file.name,
                url: publicUrl,
                status: 'ativo'
            });

            if (dbError) throw dbError;

            AFAAdmin.showToast('PCMSO importado com sucesso!', 'success');
            this.carregarPCMSO();
        } catch (e) {
            AFAAdmin.showToast('Erro ao importar: ' + e.message, 'error');
        } finally {
            evt.target.value = '';
        }
    },

    renderDocumentoCard: function(doc, tipo) {
        const icon = tipo === 'pgr' ? 'ph-shield-check' : 'ph-first-aid-kit';
        const label = tipo === 'pgr' ? 'PGR' : 'PCMSO';
        
        return `<div class="bg-[#111] border border-afa-border p-5 rounded-xl hover:border-emerald-500/50 transition-all group">
            <div class="flex justify-between items-start mb-3">
                <div class="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-emerald-500">
                    <i class="ph ${icon} text-xl"></i>
                </div>
                <span class="text-[10px] text-afa-text">${doc.criado_em ? new Date(doc.criado_em).toLocaleDateString('pt-BR') : '-'}</span>
            </div>
            <p class="text-white font-bold text-sm mb-1">${label}</p>
            <p class="text-afa-text text-[11px] truncate mb-3">${doc.nome || '-'}</p>
            <div class="flex gap-2">
                <a href="${doc.url || '#'}" target="_blank" class="flex-1 px-3 py-2 bg-white/5 rounded-lg text-center text-xs font-bold text-white hover:bg-white/10 transition-colors">
                    <i class="ph ph-eye mr-1"></i> Visualizar
                </a>
                <button onclick="AFAAdmin.SSOModule.excluirDocumento('${doc.id}')" class="px-3 py-2 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500/20 transition-colors">
                    <i class="ph ph-trash"></i>
                </button>
            </div>
        </div>`;
    },

    excluirDocumento: async function(id) {
        if (!confirm('Tem certeza que deseja excluir este documento?')) return;
        
        // Descobrir o tipo antes de excluir para recarregar só o necessário
        const { data: doc } = await window.supabase.from('documentos').select('tipo').eq('id', id).single();
        const { error } = await window.supabase.from('documentos').delete().eq('id', id);
        
        if (error) {
            AFAAdmin.showToast('Erro ao excluir: ' + error.message, 'error');
        } else {
            AFAAdmin.showToast('Documento excluído!', 'success');
            // Recarregar apenas se empresa estiver selecionada
            if (doc?.tipo === 'pgr' && document.getElementById('filtro-pgr-empresa')?.value) this.carregarPGR();
            if (doc?.tipo === 'pcmso' && document.getElementById('filtro-pcmso-empresa')?.value) this.carregarPCMSO();
        }
    },

    // --------------------------------------------
    // TAB: ENCAMINHAMENTOS
    // --------------------------------------------
    filtrarEncaminhamentos: async function() {
        const tbody = document.getElementById('tbody-encaminhamentos');
        if (tbody) tbody.innerHTML = '<tr><td colspan="6" class="p-8 text-center text-afa-text">Carregando...</td></tr>';
        
        const parId = document.getElementById('filtro-enc-parceiro')?.value;
        const empId = document.getElementById('filtro-enc-empresa')?.value;
        const status = document.getElementById('filtro-enc-status')?.value;

        try {
            const { data: encams, error } = await window.supabase
                .from('encaminhamentos')
                .select('*, trabalhadores(nome, cpf, empresas(id, nome_fantasia, parceiro_id))')
                .order('criado_em', { ascending: false });

            if (error) {
                console.error('[Encaminhamentos] Erro:', error);
                if (tbody) tbody.innerHTML = `<tr><td colspan="6" class="p-8 text-center text-red-500">Erro: ${error.message}</td></tr>`;
                return;
            }

            let filtered = encams || [];
            
            if (parId) {
                filtered = filtered.filter(e => e.trabalhadores?.empresas?.parceiro_id === parId);
            }
            if (empId) {
                filtered = filtered.filter(e => e.trabalhadores?.empresa_id === empId);
            }
            if (status) {
                filtered = filtered.filter(e => e.status === status);
            }

            if (tbody) {
                tbody.innerHTML = filtered.length ? filtered.map(e => this.renderEncaminhamentoRow(e)).join('') : this.renderEmptyState('encaminhamentos');
            }
        } catch (e) {
            console.error('[Encaminhamentos] Exception:', e);
            if (tbody) tbody.innerHTML = `<tr><td colspan="6" class="p-8 text-center text-red-500">Erro: ${e.message}</td></tr>`;
        }
    },

    renderEncaminhamentoRow: function(enc) {
        const trab = enc.trabalhadores;
        const empresa = trab?.empresas;
        
        const statusBadge = enc.status === 'concluido' ? 
            AFAAdmin.getBadge('concluido') : 
            AFAAdmin.getBadge('pendente');

        return `<tr class="hover:bg-white/[0.04] transition-colors group">
            <td class="p-4 text-afa-text text-xs">${enc.criado_em ? new Date(enc.criado_em).toLocaleDateString('pt-BR') : '-'}</td>
            <td class="p-4">
                <p class="text-white font-bold text-xs">${trab?.nome || '-'}</p>
                <p class="text-[10px] text-afa-text">${this.formatCPF(trab?.cpf)}</p>
            </td>
            <td class="p-4 text-afa-text text-xs">${empresa?.nome_fantasia || '-'}</td>
            <td class="p-4 text-afa-text text-xs"><span class="bg-white/5 px-2 py-1 rounded">${enc.tipo_encaminhamento || '-'}</span></td>
            <td class="p-4">${statusBadge}</td>
            <td class="p-4 text-right opacity-50 group-hover:opacity-100 transition-opacity">
                <button onclick="AFAAdmin.SSOModule.editarEncaminhamento('${enc.id}')" class="p-1.5 text-afa-text hover:text-blue-400 hover:bg-blue-400/10 rounded transition-colors mr-1" title="Editar">
                    <i class="ph ph-pencil-simple text-lg"></i>
                </button>
                ${enc.status !== 'concluido' ? `
                <button onclick="AFAAdmin.SSOModule.concluirEncaminhamento('${enc.id}')" class="p-1.5 text-afa-text hover:text-emerald-500 hover:bg-emerald-500/10 rounded transition-colors mr-1" title="Concluir">
                    <i class="ph ph-check-circle text-lg"></i>
                </button>
                ` : ''}
                <button onclick="AFAAdmin.SSOModule.excluirEncaminhamento('${enc.id}')" class="p-1.5 text-afa-text hover:text-red-500 hover:bg-red-500/10 rounded transition-colors" title="Excluir">
                    <i class="ph ph-trash text-lg"></i>
                </button>
            </td>
        </tr>`;
    },

    abrirNovoEncaminhamento: async function(asoId = null) {
        // ✅ FIX: busca async correta antes de renderizar o modal
        const { data: empresas } = await window.supabase
            .from('empresas')
            .select('id, nome_fantasia')
            .order('nome_fantasia');
        
        const optsEmpresas = (empresas || [])
            .map(e => `<option value="${e.id}">${e.nome_fantasia}</option>`)
            .join('');

        const modal = this.criarModal('modal-encaminhamento', `
            <div class="bg-surface-card border border-surface-border rounded-2xl w-full max-w-xl max-h-[90vh] overflow-hidden shadow-2xl">
                <div class="p-6 border-b border-surface-border flex justify-between items-center">
                    <h3 class="text-lg font-bold">Novo Encaminhamento</h3>
                    <button onclick="fecharModal()" class="text-content-muted hover:text-content-primary"><i class="ph ph-x text-2xl"></i></button>
                </div>
                <div class="p-6 overflow-y-auto max-h-[calc(90vh-140px)] space-y-4">
                    <div>
                        <label class="block text-xs font-bold text-content-muted uppercase mb-2">Empresa</label>
                        <select id="modal-enc-empresa" onchange="AFAAdmin.SSOModule.carregarTrabalhadoresModal()" class="input-field w-full px-4 py-3 rounded-xl text-sm">
                            <option value="">Selecione...</option>
                            ${optsEmpresas}
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-content-muted uppercase mb-2">Trabalhador</label>
                        <select id="modal-enc-trabalhador" class="input-field w-full px-4 py-3 rounded-xl text-sm">
                            <option value="">Selecione a empresa primeiro...</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-content-muted uppercase mb-2">Tipo de Encaminhamento</label>
                        <select id="modal-enc-tipo" class="input-field w-full px-4 py-3 rounded-xl text-sm">
                            <option value="admissional">Admissional</option>
                            <option value="periodico">Periódico</option>
                            <option value="demissional">Demissional</option>
                            <option value="retorno">Retorno ao Trabalho</option>
                            <option value="mudanca">Mudança de Função</option>
                            <option value="exame">Exame Específico</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-content-muted uppercase mb-2">Clínica de Destino</label>
                        <select id="modal-enc-clinica" class="input-field w-full px-4 py-3 rounded-xl text-sm">
                            <option value="">Selecione...</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-content-muted uppercase mb-2">Observações</label>
                        <textarea id="modal-enc-obs" rows="3" class="input-field w-full px-4 py-3 rounded-xl text-sm" placeholder="Observações adicionais..."></textarea>
                    </div>
                </div>
                <div class="p-6 border-t border-surface-border flex justify-end gap-3">
                    <button onclick="fecharModal()" class="px-6 py-3 rounded-xl text-xs font-bold text-content-muted hover:text-content-primary transition-colors">Cancelar</button>
                    <button onclick="AFAAdmin.SSOModule.salvarEncaminhamento()" class="px-6 py-3 bg-afa-brand rounded-xl text-white text-xs font-bold hover:bg-afa-brand-hover transition-colors">Criar Encaminhamento</button>
                </div>
            </div>
        `);
        
        document.body.appendChild(modal);
        setTimeout(() => modal.classList.remove('hidden'), 10);
        
        this.carregarClinicasModal();
    },

    carregarTrabalhadoresModal: async function() {
        const empId = document.getElementById('modal-enc-empresa')?.value;
        if (!empId) return;

        const { data: trabs } = await window.supabase.from('trabalhadores')
            .select('id, nome')
            .eq('empresa_id', empId)
            .eq('status_vinculo', 'ativo')
            .order('nome');

        const select = document.getElementById('modal-enc-trabalhador');
        if (select && trabs) {
            select.innerHTML = '<option value="">Selecione...</option>' + 
                trabs.map(t => `<option value="${t.id}">${t.nome}</option>`).join('');
        }
    },

    carregarClinicasModal: async function() {
        const { data: clinicas } = await window.supabase.from('clinicas')
            .select('id, nome')
            .eq('status', 'ativo')
            .order('nome');

        const select = document.getElementById('modal-enc-clinica');
        if (select && clinicas) {
            select.innerHTML = '<option value="">Selecione...</option>' + 
                clinicas.map(c => `<option value="${c.id}">${c.nome}</option>`).join('');
        }
    },

    salvarEncaminhamento: async function() {
        const dados = {
            trabalhador_id: document.getElementById('modal-enc-trabalhador')?.value,
            empresa_id: document.getElementById('modal-enc-empresa')?.value,
            tipo_encaminhamento: document.getElementById('modal-enc-tipo')?.value,
            clinica_id: document.getElementById('modal-enc-clinica')?.value || null,
            observacoes: document.getElementById('modal-enc-obs')?.value || null,
            status: 'pendente'
        };

        if (!dados.trabalhador_id || !dados.empresa_id) {
            AFAAdmin.showToast('Preencha todos os campos obrigatórios', 'error');
            return;
        }

        const { error } = await window.supabase.from('encaminhamentos').insert(dados);

        if (error) {
            AFAAdmin.showToast('Erro ao criar: ' + error.message, 'error');
        } else {
            AFAAdmin.showToast('Encaminhamento criado com sucesso!', 'success');
            this.filtrarEncaminhamentos();
            fecharModal();
        }
    },

    concluirEncaminhamento: async function(id) {
        const dataConclusao = prompt('Data de conclusão (DD/MM/AAAA):', new Date().toLocaleDateString('pt-BR'));
        if (!dataConclusao) return;

        const parts = dataConclusao.split('/');
        if (parts.length !== 3) {
            AFAAdmin.showToast('Data inválida', 'error');
            return;
        }

        const dataFormat = `${parts[2]}-${parts[1]}-${parts[0]}`;

        const { error } = await window.supabase.from('encaminhamentos').update({
            status: 'concluido',
            data_conclusao: dataFormat
        }).eq('id', id);

        if (error) {
            AFAAdmin.showToast('Erro: ' + error.message, 'error');
        } else {
            AFAAdmin.showToast('Encaminhamento concluído!', 'success');
            this.filtrarEncaminhamentos();
        }
    },

    editarEncaminhamento: async function(id) {
        AFAAdmin.showToast('Funcionalidade em desenvolvimento', 'info');
    },

    excluirEncaminhamento: async function(id) {
        if (!confirm('Tem certeza que deseja excluir?')) return;
        
        const { error } = await window.supabase.from('encaminhamentos').delete().eq('id', id);
        
        if (error) {
            AFAAdmin.showToast('Erro: ' + error.message, 'error');
        } else {
            AFAAdmin.showToast('Excluído!', 'success');
            this.filtrarEncaminhamentos();
        }
    },

    // --------------------------------------------
    // HELPERS
    // --------------------------------------------
    showSSOTab: function(tabId, button) {
        document.querySelectorAll('.sso-tab').forEach(tab => {
            tab.classList.remove('active');
            tab.classList.remove('text-white');
        });
        
        if (button) {
            button.classList.add('active');
            button.classList.add('text-white');
        }

        document.querySelectorAll('.sso-content').forEach(content => {
            content.classList.add('hidden');
        });

        document.getElementById('sso-' + tabId)?.classList.remove('hidden');
        this.currentTab = tabId;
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
        const icons = {
            vencimentos: '<i class="ph ph-calendar-clock text-4xl mb-3 opacity-20"></i>',
            encaminhamentos: '<i class="ph ph-arrow-right text-4xl mb-3 opacity-20"></i>'
        };
        const msgs = {
            vencimentos: 'Nenhum ASO encontrado com os filtros atuais.',
            encaminhamentos: 'Nenhum encaminhamento encontrado.'
        };
        
        const cols = type === 'vencimentos' ? 6 : 6;
        return `<tr><td colspan="${cols}" class="p-16 text-center text-afa-text">
            <div class="flex flex-col items-center">${icons[type]}${msgs[type]}</div>
        </td></tr>`;
    },

    criarModal: function(id, content) {
        const div = document.createElement('div');
        div.id = id;
        div.className = 'fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center hidden';
        div.innerHTML = content;
        div.addEventListener('click', (e) => {
            if (e.target === div) fecharModal();
        });
        return div;
    }
};

// Global functions for window onclick
window.showSSOTab = function(tabId, button) {
    if (AFAAdmin.SSOModule) AFAAdmin.SSOModule.showSSOTab(tabId, button);
};
