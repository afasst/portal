// ============================================
// MÓDULO CADASTRO - Central de Entidades (CRM)
// AFA SST Portal - Admin Modular
// Foco: Módulo mais completo e profissional
// ============================================

if (!window.AFAAdmin) window.AFAAdmin = {};

AFAAdmin.CadastroModule = {
    currentTab: 'empresas',
    pagination: {
        empresas: { page: 1, limit: 100, total: 0 },
        trabalhadores: { page: 1, limit: 100, total: 0 }
    },
    PAGE_SIZE: 1000,

    _fetchAllPaginated: async function(buildQuery) {
        let all = [];
        let total = 0;
        let start = 0;
        while (true) {
            const { data, count, error } = await buildQuery(start);
            if (error) throw error;
            if (data) all = all.concat(data);
            if (total === 0 && count !== null) total = count;
            if (!data || data.length < this.PAGE_SIZE) break;
            if (total > 0 && all.length >= total) break;
            start += this.PAGE_SIZE;
        }
        return { data: all, count: total };
    },
    filters: {
        empresas: {},
        trabalhadores: {},
        parceiros: {},
        contatos: {},
        clinicas: {},
        profissionais: {}
    },
    initialized: false,

    init: async function() {
        console.log('[CadastroModule] Init...');
        if (this.initialized) return;
        this.setupEventListeners();
        await this.loadInitialData();
        this.initialized = true;
    },

    refresh: async function() {
        console.log('[CadastroModule] Refreshing data...');
        await this.loadInitialData();
    },

    loadInitialData: async function() {
        console.log('[CadastroModule] Carregando dados...');
        // Garante que os filtros (dropdowns) estejam carregados antes das listagens
        if (window.AFAAdmin && AFAAdmin.carregarFiltros) {
            await AFAAdmin.carregarFiltros();
        }
        
        await Promise.all([
            this.filtrarEmpresas(),
            this.filtrarTrabalhadores(),
            this.filtrarContatos(),
            this.filtrarClinicas(),
            this.filtrarProfissionais(),
            this.filtrarParceiros(),
            this.filtrarFuncoes()
        ]);
        console.log('[CadastroModule] Dados OK!');
    },

    // --------------------------------------------
    // NAVEGAÇÃO DE TABS
    // --------------------------------------------
    showTab: function(tabId, button) {
        const tabs = ['empresas', 'trabalhadores', 'parceiros', 'contatos', 'clinicas', 'profissionais', 'funcoes'];
        
        // Update tab buttons
        document.querySelectorAll('.sub-tab').forEach(tab => {
            tab.classList.remove('active');
            tab.classList.remove('text-afa-brand');
            tab.classList.add('text-content-muted');
        });
        
        if (button) {
            button.classList.add('active');
            button.classList.remove('text-content-muted');
            button.classList.add('text-afa-brand');
        }

        // Hide all tab contents
        tabs.forEach(t => {
            const el = document.getElementById('tab-' + t);
            if (el) el.classList.add('hidden');
        });

        // Show selected tab
        const contentEl = document.getElementById('tab-' + tabId);
        if (contentEl) contentEl.classList.remove('hidden');

        this.currentTab = tabId;
        
        // Carrega dados específicos da tab ao trocar
        this.applyFilter(tabId);
    },

    applyFilter: function(tabId) {
        const tab = tabId || this.currentTab;
        console.log('[CadastroModule] Aplicando filtro para:', tab);
        
        switch(tab) {
            case 'empresas': this.filtrarEmpresas(); break;
            case 'trabalhadores': this.filtrarTrabalhadores(); break;
            case 'parceiros': this.filtrarParceiros(); break;
            case 'contatos': this.filtrarContatos(); break;
            case 'clinicas': this.filtrarClinicas(); break;
            case 'profissionais': this.filtrarProfissionais(); break;
            case 'funcoes': this.filtrarFuncoes(); break;
        }
    },

setupEventListeners: function() {
        // Enter key listeners for search inputs
        const searchInputs = [
            'filtro-empresa-nome',
            'filtro-trab-nome',
            'filtro-contato-nome',
            'filtro-clinicas-nome',
            'filtro-profissionais-nome',
            'filtro-funcao-nome'
        ];
        
        searchInputs.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter') {
                        this.applyFilter(this.currentTab);
                    }
                });
            }
        });
    },


    // --------------------------------------------
    // EMPRESAS
    // --------------------------------------------
    filtrarEmpresas: async function() {
        console.log('[CadastroModule] Filtrando Empresas...');
        try {
            const nomeBusca = document.getElementById('filtro-empresa-nome')?.value?.toLowerCase() || '';
            const parId = document.getElementById('filtro-empresa-parceiro')?.value;
            const status = document.getElementById('filtro-empresa-status')?.value;

            const { data: empresasRaw, count } = await this._fetchAllPaginated((start) => {
                let q = window.supabase.from('empresas').select('*', { count: 'exact', head: false }).order('nome_fantasia').range(start, start + this.PAGE_SIZE - 1);
                if (parId) q = q.eq('parceiro_id', parId);
                if (status) q = q.eq('status', status);
                return q;
            });
            
            console.log('[CadastroModule] Empresas encontradas:', empresasRaw?.length);
            
            // Buscar parceiros para exibir nomes
            let parceirosMap = {};
            const { data: parceiros } = await window.supabase.from('parceiros').select('id, nome');
            if (parceiros) {
                parceiros.forEach(p => parceirosMap[p.id] = p.nome);
            }
            
            let empresas = (empresasRaw || []).map(e => ({
                ...e,
                parceiro_nome: parceirosMap[e.parceiro_id] || '-'
            }));
            
            if (nomeBusca) {
                empresas = empresas.filter(e =>
                    (e.nome_fantasia || '').toLowerCase().includes(nomeBusca) ||
                    (e.cnpj || '').includes(nomeBusca)
                );
            }
            
            this.pagination.empresas.total = count || 0;

            const tbody = document.getElementById('tbody-empresas');
            if (tbody) {
                tbody.innerHTML = empresas.length ? empresas.map(e => this.renderEmpresaRow(e)).join('') : this.renderEmptyState('empresas');
            }
        } catch (error) {
            console.error('[CadastroModule] Erro ao buscar empresas:', error);
            AFAAdmin.showToast('Erro ao carregar empresas: ' + error.message, 'error');
            const tbody = document.getElementById('tbody-empresas');
            if (tbody) tbody.innerHTML = this.renderErrorState();
        }
    },

    renderEmpresaRow: function(e) {
        return `<tr class="hover:bg-gray-50 transition-colors group cursor-pointer" onclick="AFAAdmin.CadastroModule.abrirModalEmpresa('${e.id}')">
            <td class="p-4">
                <div class="flex items-center gap-3">
                    ${AFAAdmin.getAvatar(e.nome_fantasia, 'company')}
                    <div>
                        <p class="text-gray-800 font-bold text-xs">${e.nome_fantasia || '-'}</p>
                        <p class="text-[10px] text-gray-600 mt-0.5">ID: ${e.id.substring(0,6)}...</p>
                    </div>
                </div>
            </td>
            <td class="p-4 text-gray-600 font-mono text-xs">${this.formatCNPJ(e.cnpj)}</td>
            <td class="p-4 text-gray-700 text-xs flex items-center gap-1">
                <i class="ph ph-handshake text-gray-400"></i> ${e.parceiro_nome || '-'}
            </td>
            <td class="p-4">${AFAAdmin.getBadge(e.status_esocial || 'ativo')}</td>
            <td class="p-4 text-right" onclick="event.stopPropagation()">
                <button onclick="AFAAdmin.CadastroModule.abrirModalEmpresa('${e.id}')" class="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors mr-1" title="Editar">
                    <i class="ph ph-pencil-simple text-lg"></i>
                </button>
                <button onclick="AFAAdmin.CadastroModule.excluirEmpresa('${e.id}')" class="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors" title="Excluir">
                    <i class="ph ph-trash text-lg"></i>
                </button>
            </td>
        </tr>`;
    },

    // --------------------------------------------
    // TRABALHADORES
    // --------------------------------------------
    filtrarTrabalhadores: async function() {
        console.log('[CadastroModule] Filtrando Trabalhadores...');
        try {
            const empId = document.getElementById('filtro-trab-empresa')?.value;
            const status = document.getElementById('filtro-trab-status')?.value;
            const nomeBusca = document.getElementById('filtro-trab-nome')?.value?.toLowerCase() || '';

            const { data: trabRaw, count } = await this._fetchAllPaginated((start) => {
                let q = window.supabase.from('trabalhadores').select('*', { count: 'exact', head: false }).order('nome').range(start, start + this.PAGE_SIZE - 1);
                if (empId) q = q.eq('empresa_id', empId);
                if (status) q = q.eq('status_vinculo', status);
                return q;
            });
            
            console.log('[CadastroModule] Trabalhadores encontrados:', trabRaw?.length);
            
            // Buscar empresas para exibir nomes
            let empresasMap = {};
            const { data: empresas } = await window.supabase.from('empresas').select('id, nome_fantasia');
            if (empresas) {
                empresas.forEach(e => empresasMap[e.id] = e.nome_fantasia);
            }
            
            let trabList = (trabRaw || []).map(t => ({
                ...t,
                empresa_nome: empresasMap[t.empresa_id] || '-'
            }));
            
            if (nomeBusca) {
                trabList = trabList.filter(t =>
                    (t.nome || '').toLowerCase().includes(nomeBusca) ||
                    (t.cpf || '').includes(nomeBusca)
                );
            }
            
            this.pagination.trabalhadores.total = count || 0;

            const tbody = document.getElementById('tbody-trabalhadores');
            if (tbody) {
                tbody.innerHTML = trabList.length ? trabList.map(t => this.renderTrabalhadorRow(t)).join('') : this.renderEmptyState('trabalhadores');
            }
        } catch (error) {
            console.error('[CadastroModule] Erro ao buscar trabalhadores:', error);
            AFAAdmin.showToast('Erro ao carregar trabalhadores: ' + error.message, 'error');
            const tbody = document.getElementById('tbody-trabalhadores');
            if (tbody) tbody.innerHTML = this.renderErrorState();
        }
    },

    renderTrabalhadorRow: function(t) {
        return `<tr class="hover:bg-gray-50 transition-colors group cursor-pointer" onclick="AFAAdmin.CadastroModule.abrirModalTrabalhador('${t.id}')">
            <td class="p-4">
                <div class="flex items-center gap-3">
                    ${AFAAdmin.getAvatar(t.nome, 'person')}
                    <div>
                        <p class="text-gray-800 font-bold text-xs">${t.nome || '-'}</p>
                        <p class="text-[10px] text-gray-600 mt-0.5">${this.getSexoLabel(t.sexo_biologico)}</p>
                    </div>
                </div>
            </td>
            <td class="p-4 text-gray-600 font-mono text-xs">${this.formatCPF(t.cpf)}</td>
            <td class="p-4 text-gray-700 text-xs">
                <div class="flex items-center gap-1">
                    <i class="ph ph-buildings text-gray-400"></i> ${t.empresa_nome || '-'}
                </div>
            </td>
            <td class="p-4 text-gray-700 text-xs">${t.cargo || '-'}</td>
            <td class="p-4">${AFAAdmin.getBadge(t.status_vinculo || 'ativo')}</td>
            <td class="p-4 text-right" onclick="event.stopPropagation()">
                <button onclick="AFAAdmin.CadastroModule.abrirModalTrabalhador('${t.id}')" class="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors mr-1" title="Editar">
                    <i class="ph ph-pencil-simple text-lg"></i>
                </button>
                <button onclick="AFAAdmin.CadastroModule.excluirTrabalhador('${t.id}')" class="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors" title="Excluir">
                    <i class="ph ph-trash text-lg"></i>
                </button>
            </td>
        </tr>`;
    },

    // --------------------------------------------
    // PARCEIROS
    // --------------------------------------------
    filtrarParceiros: async function() {
        console.log('[CadastroModule] Filtrando Parceiros...');
        try {
            const nomeBusca = document.getElementById('filtro-parceiro-nome')?.value?.toLowerCase() || '';
            const categoria = document.getElementById('filtro-parceiro-categoria')?.value || '';
            const status = document.getElementById('filtro-parceiro-status')?.value || '';

            console.log('[CadastroModule] Buscando todos os parceiros...');
            const { data: parceirosRaw, error } = await this._fetchAllPaginated(async (start) => {
                let q = window.supabase.from('parceiros').select('*', { count: 'exact' });
                if (categoria) q = q.eq('categoria', categoria);
                if (status) q = q.eq('status', status);
                return q.range(start, start + this.PAGE_SIZE - 1).order('nome');
            });

            if (error) throw error;

            let parceiros = parceirosRaw || [];
            if (nomeBusca) {
                parceiros = parceiros.filter(p =>
                    (p.nome || '').toLowerCase().includes(nomeBusca) ||
                    (p.responsavel || '').toLowerCase().includes(nomeBusca) ||
                    (p.email || '').toLowerCase().includes(nomeBusca)
                );
            }

            console.log('[CadastroModule] Parceiros encontrados:', parceiros.length);

            const tbody = document.getElementById('tbody-parceiros');
            if (tbody) {
                tbody.innerHTML = parceiros.length ? parceiros.map(p => this.renderParceiroRow(p)).join('') : this.renderEmptyState('parceiros');
            }

            // Compatibilidade com lista-parceiros (grid cards)
            const listaP = document.getElementById('lista-parceiros');
            if (listaP) {
                listaP.innerHTML = parceiros.map(p => this.renderParceiroCard(p)).join('');
            }
        } catch (error) {
            console.error('[CadastroModule] Erro ao buscar parceiros:', error);
            AFAAdmin.showToast('Erro ao carregar parceiros: ' + error.message, 'error');
            const tbody = document.getElementById('tbody-parceiros');
            if (tbody) tbody.innerHTML = this.renderErrorState();
        }
    },

    // Alias para compatibilidade com chamadas legadas
    carregarParceiros: function() { return this.filtrarParceiros(); },

    _getCategoriaIcon: function(cat) {
        if (cat === 'Contabilidade') return 'ph-calculator';
        if (cat === 'Administradora') return 'ph-buildings';
        if (cat === 'Consultoria de RH') return 'ph-users-three';
        return 'ph-handshake';
    },

    _getCategoriaBadge: function(cat) {
        const map = {
            'Contabilidade':    'bg-blue-100 text-blue-700',
            'Administradora':   'bg-purple-100 text-purple-700',
            'Consultoria de RH':'bg-emerald-100 text-emerald-700'
        };
        const cls = map[cat] || 'bg-gray-100 text-gray-600';
        return `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${cls}">${cat || '-'}</span>`;
    },

    renderParceiroRow: function(p) {
        const catIcon = this._getCategoriaIcon(p.categoria);
        const catBadge = this._getCategoriaBadge(p.categoria);
        const waLink = p.whatsapp ? `https://wa.me/55${p.whatsapp.replace(/\D/g, '')}` : null;
        
        return `<tr class="hover:bg-gray-50/50 transition-colors cursor-pointer group" onclick="AFAAdmin.CadastroModule.abrirModalParceiro('${p.id}')">
            <td class="p-4">
                <div class="flex items-center gap-3">
                    <div class="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400 group-hover:bg-afa-brand/10 group-hover:text-afa-brand transition-colors">
                        <i class="ph ${catIcon} text-lg"></i>
                    </div>
                    <div>
                        <div class="text-xs font-bold text-gray-800">${p.nome || '-'}</div>
                        <div class="text-[10px] text-gray-500">${p.responsavel || 'Sem responsável'}</div>
                    </div>
                </div>
            </td>
            <td class="p-4">${catBadge}</td>
            <td class="p-4">
                <div class="flex flex-col">
                    <div class="text-xs text-gray-700 font-medium flex items-center gap-1">
                        ${p.email || '-'}
                    </div>
                    ${p.whatsapp ? `
                        <a href="${waLink}" target="_blank" onclick="event.stopPropagation()" class="text-[10px] text-emerald-600 font-bold hover:underline flex items-center gap-1">
                            <i class="ph ph-whatsapp-logo text-sm"></i> ${p.whatsapp}
                        </a>
                    ` : '<span class="text-[10px] text-gray-400">Sem WhatsApp</span>'}
                </div>
            </td>
            <td class="p-4">
                <div class="text-[10px] text-gray-600 font-medium">${p.cidade || '-'}</div>
                <div class="text-[10px] text-gray-400 uppercase tracking-widest">${p.estado || '-'}</div>
            </td>
            <td class="p-4">${AFAAdmin.getBadge ? AFAAdmin.getBadge(p.status || 'ativo') : `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${p.status === 'ativo' ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'}">${p.status}</span>`}</td>
            <td class="p-4 text-right" onclick="event.stopPropagation()">
                <div class="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onclick="AFAAdmin.CadastroModule.abrirModalParceiro('${p.id}')" class="p-2 text-gray-400 hover:text-afa-brand hover:bg-afa-brand/5 rounded-lg transition-all" title="Editar">
                        <i class="ph ph-pencil-simple text-lg"></i>
                    </button>
                    <button onclick="AFAAdmin.CadastroModule.excluirParceiro('${p.id}')" class="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all" title="Excluir">
                        <i class="ph ph-trash text-lg"></i>
                    </button>
                </div>
            </td>
        </tr>`;
    },

    renderParceiroCard: function(p) {
        const catIcon = this._getCategoriaIcon(p.categoria);
        const waLink = p.whatsapp ? `https://wa.me/55${p.whatsapp.replace(/\D/g, '')}` : null;
        
        return `
        <div class="bg-white border border-gray-100 rounded-2xl p-5 hover:shadow-xl hover:shadow-gray-200/40 transition-all cursor-pointer group relative overflow-hidden" onclick="AFAAdmin.CadastroModule.abrirModalParceiro('${p.id}')">
            <div class="absolute top-0 right-0 p-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                 <button onclick="event.stopPropagation(); AFAAdmin.CadastroModule.excluirParceiro('${p.id}')" class="w-8 h-8 flex items-center justify-center rounded-full bg-red-50 text-red-500 hover:bg-red-500 hover:text-white transition-all shadow-sm">
                    <i class="ph ph-trash"></i>
                 </button>
            </div>

            <div class="flex items-start gap-4 mb-4">
                <div class="w-12 h-12 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-400 group-hover:bg-afa-brand/10 group-hover:text-afa-brand transition-colors">
                    <i class="ph ${catIcon} text-2xl"></i>
                </div>
                <div class="flex-1">
                    <div class="text-[10px] font-black uppercase tracking-widest text-afa-brand/60 mb-1">${p.categoria || 'Parceiro'}</div>
                    <h4 class="text-sm font-bold text-gray-800 leading-tight">${p.nome}</h4>
                    <p class="text-[11px] text-gray-500 mt-1">${p.responsavel || 'Sem responsável'}</p>
                </div>
            </div>

            <div class="space-y-2 pt-4 border-t border-gray-50">
                <div class="flex items-center gap-2 text-xs text-gray-600">
                    <i class="ph ph-envelope-simple text-gray-400"></i>
                    <span class="truncate">${p.email || '-'}</span>
                </div>
                <div class="flex items-center justify-between">
                    <div class="flex items-center gap-2 text-xs text-gray-600">
                        <i class="ph ph-map-pin text-gray-400"></i>
                        <span>${p.cidade || 'Localização...'}</span>
                    </div>
                    ${p.whatsapp ? `
                        <a href="${waLink}" target="_blank" onclick="event.stopPropagation()" class="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center hover:bg-emerald-600 hover:text-white transition-all shadow-sm">
                            <i class="ph ph-whatsapp-logo text-lg"></i>
                        </a>
                    ` : ''}
                </div>
            </div>
        </div>`;
    },

    excluirParceiro: async function(id) {
        if (!confirm('Tem certeza que deseja excluir este parceiro comercial?')) return;
        try {
            const { error } = await window.supabase.from('parceiros').delete().eq('id', id);
            if (error) throw error;
            AFAAdmin.showToast('Parceiro excluído', 'success');
            this.filtrarParceiros();
        } catch (e) {
            AFAAdmin.showToast('Erro ao excluir: ' + e.message, 'error');
        }
    },

// --------------------------------------------
    // CONTATOS
    // --------------------------------------------
    filtrarContatos: async function() {
        console.log('[CadastroModule] Filtrando Contatos...');
        try {
            const nomeBusca = document.getElementById('filtro-contato-nome')?.value?.toLowerCase() || '';
            const parId = document.getElementById('filtro-contato-parceiro')?.value;
            const status = document.getElementById('filtro-contato-status')?.value;
            
            let query = window.supabase.from('contatos').select('*');
            if (parId) query = query.eq('parceiro_id', parId);
            if (status) query = query.eq('status', status);
            
            const { data: contatosRaw, error } = await query;
            if (error) throw error;
            
            console.log('[CadastroModule] Contatos encontrados:', contatosRaw?.length);
            
            const [{ data: empresas }, { data: parceiros }] = await Promise.all([
                window.supabase.from('empresas').select('id, nome_fantasia'),
                window.supabase.from('parceiros').select('id, nome')
            ]);

            let vinculosMap = {};
            if (empresas) empresas.forEach(e => vinculosMap[e.id] = { nome: e.nome_fantasia, tipo: 'Cliente' });
            if (parceiros) parceiros.forEach(p => vinculosMap[p.id] = { nome: p.nome, tipo: 'Parceiro' });
            
            let contatos = (contatosRaw || []).map(c => {
                const vinculo = vinculosMap[c.empresa_id] || vinculosMap[c.parceiro_id] || { nome: '-', tipo: '-' };
                return {
                    ...c,
                    vinculo_nome: vinculo.nome,
                    vinculo_tipo: vinculo.tipo
                };
            });

            if (nomeBusca) {
                contatos = contatos.filter(c => 
                    (c.nome || '').toLowerCase().includes(nomeBusca) || 
                    (c.email || '').toLowerCase().includes(nomeBusca)
                );
            }

            const tbody = document.getElementById('tbody-contatos');
            if (tbody) {
                tbody.innerHTML = contatos.length ? contatos.map(c => this.renderContatoRow(c)).join('') : this.renderEmptyState('contatos');
            }
        } catch (error) {
            console.error('[CadastroModule] Erro ao buscar contatos:', error);
            AFAAdmin.showToast('Erro ao carregar contatos: ' + error.message, 'error');
            const tbody = document.getElementById('tbody-contatos');
            if (tbody) tbody.innerHTML = this.renderErrorState();
        }
    },

    renderContatoRow: function(c) {
        return `<tr class="hover:bg-gray-50 transition-colors cursor-pointer" onclick="AFAAdmin.CadastroModule.abrirModalContato('${c.id}')">
            <td class="p-4 text-gray-800 font-bold text-xs">
                <div class="flex items-center gap-2">
                    <i class="ph ph-user-circle text-xl text-gray-400"></i> ${c.nome || '-'}
                </div>
            </td>
            <td class="p-4">
                <div class="text-xs text-gray-700 font-medium">${c.email || '-'}</div>
                <div class="text-[10px] text-gray-600 font-mono">${c.telefone || '-'}</div>
            </td>
            <td class="p-4 text-xs text-gray-600">
                <span class="px-2 py-0.5 bg-gray-100 rounded-full border border-gray-200">${c.tipo_contato || 'N/A'}</span>
            </td>
            <td class="p-4">
                <div class="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">${c.vinculo_tipo}</div>
                <div class="text-xs text-gray-600 truncate max-w-[150px]">${c.vinculo_nome}</div>
            </td>
            <td class="p-4">${AFAAdmin.getBadge(c.status || 'lead')}</td>
            <td class="p-4 text-right" onclick="event.stopPropagation()">
                <button onclick="AFAAdmin.CadastroModule.abrirModalContato('${c.id}')" class="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors mr-1" title="Editar">
                    <i class="ph ph-pencil-simple text-lg"></i>
                </button>
                <button onclick="AFAAdmin.CadastroModule.excluirContato('${c.id}')" class="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors" title="Excluir">
                    <i class="ph ph-trash text-lg"></i>
                </button>
            </td>
        </tr>`;
    },

    // --------------------------------------------
    // CLÍNICAS
    // --------------------------------------------
    filtrarClinicas: async function() {
        console.log('[CadastroModule] Filtrando Clínicas...');
        try {
            const nomeBusca = document.getElementById('filtro-clinicas-nome')?.value?.toLowerCase() || '';
            const status = document.getElementById('filtro-clinicas-status')?.value;
            
            const { data: clinicasRaw, error } = await window.supabase.from('clinicas').select('*').order('nome');
            if (error) throw error;
            
            console.log('[CadastroModule] Clínicas encontradas:', clinicasRaw?.length);

            let clinicas = clinicasRaw || [];
            if (nomeBusca) clinicas = clinicas.filter(c => (c.nome || '').toLowerCase().includes(nomeBusca));
            if (status) clinicas = clinicas.filter(c => c.status === status);

            const tbody = document.getElementById('tbody-clinicas');
            if (tbody) {
                tbody.innerHTML = clinicas.length ? clinicas.map(c => this.renderClinicaRow(c)).join('') : this.renderEmptyState('clinicas');
            }
        } catch (error) {
            console.error('[CadastroModule] Erro ao buscar clínicas:', error);
            AFAAdmin.showToast('Erro ao carregar clínicas: ' + error.message, 'error');
            const tbody = document.getElementById('tbody-clinicas');
            if (tbody) tbody.innerHTML = this.renderErrorState();
        }
    },

    renderClinicaRow: function(c) {
        return `<tr class="hover:bg-gray-50 transition-colors cursor-pointer" onclick="AFAAdmin.CadastroModule.abrirModalClinica('${c.id}')">
            <td class="p-4">
                <div class="flex flex-col">
                    <span class="text-gray-800 font-bold text-xs">${c.nome || '-'}</span>
                    <span class="text-[10px] text-gray-600 truncate max-w-[200px]">${c.endereco || '-'}</span>
                </div>
            </td>
            <td class="p-4 text-gray-600 font-mono text-xs">${this.formatCNPJ(c.cnpj)}</td>
            <td class="p-4 text-gray-600 font-mono text-xs">${c.telefone || '-'}</td>
            <td class="p-4">${AFAAdmin.getBadge(c.status || 'ativo')}</td>
            <td class="p-4 text-right" onclick="event.stopPropagation()">
                <button onclick="AFAAdmin.CadastroModule.abrirModalClinica('${c.id}')" class="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors mr-1" title="Editar">
                    <i class="ph ph-pencil-simple text-lg"></i>
                </button>
                <button onclick="AFAAdmin.CadastroModule.excluirClinica('${c.id}')" class="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors" title="Excluir">
                    <i class="ph ph-trash text-lg"></i>
                </button>
            </td>
        </tr>`;
    },

    // --------------------------------------------
    // PROFISSIONAIS
    // --------------------------------------------
    filtrarProfissionais: async function() {
        console.log('[CadastroModule] Filtrando Profissionais...');
        try {
            const nomeBusca = document.getElementById('filtro-profissionais-nome')?.value?.toLowerCase() || '';
            const tipo = document.getElementById('filtro-profissionais-tipo')?.value;
            
            const { data: profissionaisRaw, error } = await window.supabase.from('profissionais').select('*').order('nome');
            if (error) throw error;
            
            console.log('[CadastroModule] Profissionais encontrados:', profissionaisRaw?.length);
            
            // Buscar clínicas para exibir nomes
            let clinicasMap = {};
            const { data: clinicas } = await window.supabase.from('clinicas').select('id, nome');
            if (clinicas) {
                clinicas.forEach(c => clinicasMap[c.id] = c.nome);
            }
            
            let profissionais = (profissionaisRaw || []).map(p => ({
                ...p,
                clinica_nome: clinicasMap[p.clinica_id] || '-'
            }));
            
            if (nomeBusca) profissionais = profissionais.filter(p => (p.nome || '').toLowerCase().includes(nomeBusca));
            if (tipo) profissionais = profissionais.filter(p => p.tipo === tipo);

            const tbody = document.getElementById('tbody-profissionais');
            if (tbody) {
                tbody.innerHTML = profissionais.length ? profissionais.map(p => this.renderProfissionalRow(p)).join('') : this.renderEmptyState('profissionais');
            }
        } catch (error) {
            console.error('[CadastroModule] Erro ao buscar profissionais:', error);
            AFAAdmin.showToast('Erro ao carregar profissionais: ' + error.message, 'error');
            const tbody = document.getElementById('tbody-profissionais');
            if (tbody) tbody.innerHTML = this.renderErrorState();
        }
    },

    renderProfissionalRow: function(p) {
        const registroCompleto = `${p.conselho || ''} ${p.numero_registro || ''} / ${p.uf_registro || ''}`.trim();
        return `<tr class="hover:bg-gray-50 transition-colors cursor-pointer" onclick="AFAAdmin.CadastroModule.abrirModalProfissional('${p.id}')">
            <td class="p-4 text-gray-800 font-bold text-xs">
                <div class="flex items-center gap-2">
                    <i class="ph ph-stethoscope text-xl text-gray-400"></i> ${p.nome || '-'}
                </div>
            </td>
            <td class="p-4">
                <div class="text-[10px] font-bold text-gray-700 uppercase">${p.tipo_profissional || '-'}</div>
                <div class="text-[10px] text-gray-600 font-mono">${registroCompleto || '-'}</div>
            </td>
            <td class="p-4">
                <div class="text-xs text-gray-700 font-medium">${p.clinica_nome || 'Autônomo'}</div>
                <div class="text-[10px] text-gray-600">${p.email || p.telefone || '-'}</div>
            </td>
            <td class="p-4">${AFAAdmin.getBadge(p.status || 'ativo')}</td>
            <td class="p-4 text-right" onclick="event.stopPropagation()">
                <button onclick="AFAAdmin.CadastroModule.abrirModalProfissional('${p.id}')" class="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors mr-1" title="Editar">
                    <i class="ph ph-pencil-simple text-lg"></i>
                </button>
                <button onclick="AFAAdmin.CadastroModule.excluirProfissional('${p.id}')" class="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors" title="Excluir">
                    <i class="ph ph-trash text-lg"></i>
                </button>
            </td>
        </tr>`;
    },

    // --------------------------------------------
    // FUNÇÕES / CARGOS
    // --------------------------------------------
    filtrarFuncoes: async function() {
        console.log('[CadastroModule] Filtrando Funções...');
        try {
            const nomeBusca = document.getElementById('filtro-funcao-nome')?.value?.toLowerCase() || '';
            const grupo = document.getElementById('filtro-funcao-grupo')?.value;
            
            let query = window.supabase.from('funcoes').select('*').order('nome');
            if (grupo) query = query.eq('grupo_economico', grupo);

            const { data: funcoesRaw, error } = await query;
            if (error) throw error;
            
            let funcoes = funcoesRaw || [];
            if (nomeBusca) {
                funcoes = funcoes.filter(f => 
                    (f.nome || '').toLowerCase().includes(nomeBusca) ||
                    (f.cbo || '').toLowerCase().includes(nomeBusca)
                );
            }

            const tbody = document.getElementById('tbody-funcoes');
            if (tbody) {
                tbody.innerHTML = funcoes.length ? funcoes.map(f => this.renderFuncaoRow(f)).join('') : this.renderEmptyState('funções');
            }
        } catch (error) {
            console.error('[CadastroModule] Erro ao buscar funções:', error);
            const tbody = document.getElementById('tbody-funcoes');
            if (tbody) tbody.innerHTML = this.renderErrorState();
        }
    },

    renderFuncaoRow: function(f) {
        return `<tr class="hover:bg-gray-50/50 transition-colors cursor-pointer group" onclick="AFAAdmin.CadastroModule.abrirModalFuncao('${f.id}')">
            <td class="p-4">
                <div class="flex items-center gap-3">
                    <div class="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400 group-hover:bg-afa-brand/10 group-hover:text-afa-brand transition-colors">
                        <i class="ph ph-briefcase text-lg"></i>
                    </div>
                    <div>
                        <div class="text-xs font-bold text-gray-800">${f.nome || '-'}</div>
                        <div class="text-[10px] text-gray-500 uppercase tracking-widest font-black">CBO: ${f.cbo || '---'}</div>
                    </div>
                </div>
            </td>
            <td class="p-4">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700">${f.grupo_economico || 'Geral'}</span>
            </td>
            <td class="p-4 text-xs text-gray-600">${f.risco_esocial || 'Sem risco'}</td>
            <td class="p-4 text-xs text-gray-600">${f.periodicidade_exames || '12 meses'}</td>
            <td class="p-4 text-right" onclick="event.stopPropagation()">
                <div class="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onclick="AFAAdmin.CadastroModule.abrirModalFuncao('${f.id}')" class="p-2 text-gray-400 hover:text-afa-brand hover:bg-afa-brand/5 rounded-lg transition-all">
                        <i class="ph ph-pencil-simple text-lg"></i>
                    </button>
                    <button onclick="AFAAdmin.CadastroModule.excluirFuncao('${f.id}')" class="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all">
                        <i class="ph ph-trash text-lg"></i>
                    </button>
                </div>
            </td>
        </tr>`;
    },

    excluirFuncao: async function(id) {
        if (!confirm('Excluir esta função permanentemente?')) return;
        try {
            const { error } = await window.supabase.from('funcoes').delete().eq('id', id);
            if (error) throw error;
            AFAAdmin.showToast('Função excluída', 'success');
            this.filtrarFuncoes();
        } catch (e) {
            AFAAdmin.showToast('Erro ao excluir: ' + e.message, 'error');
        }
    },
    applyFilter: function(tab) {
        switch(tab) {
            case 'empresas': this.filtrarEmpresas(); break;
            case 'trabalhadores': this.filtrarTrabalhadores(); break;
            case 'parceiros': this.filtrarParceiros(); break;
            case 'contatos': this.filtrarContatos(); break;
            case 'clinicas': this.filtrarClinicas(); break;
            case 'profissionais': this.filtrarProfissionais(); break;
            case 'funcoes': this.filtrarFuncoes(); break;
        }
    },

    formatCNPJ: function(cnpj) {
        if (!cnpj) return '-';
        const c = cnpj.replace(/\D/g, '');
        if (c.length === 14) {
            return c.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
        }
        return cnpj;
    },

    formatCPF: function(cpf) {
        if (!cpf) return '-';
        const c = cpf.replace(/\D/g, '');
        if (c.length === 11) {
            return c.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
        }
        return cpf;
    },

    getSexoLabel: function(sexo) {
        if (sexo === 'masculino') return 'Masculino';
        if (sexo === 'feminino') return 'Feminino';
        return 'N/I';
    },

renderEmptyState: function(type) {
        const icons = {
            'empresas': '<i class="ph ph-buildings text-4xl mb-3 opacity-20"></i>',
            'trabalhadores': '<i class="ph ph-users-three text-4xl mb-3 opacity-20"></i>',
            'parceiros': '<i class="ph ph-handshake text-4xl mb-3 opacity-20"></i>',
            'contatos': '<i class="ph ph-user-list text-4xl mb-3 opacity-20"></i>',
            'clinicas': '<i class="ph ph-hospital text-4xl mb-3 opacity-20"></i>',
            'profissionais': '<i class="ph ph-stethoscope text-4xl mb-3 opacity-20"></i>',
            'funcoes': '<i class="ph ph-briefcase text-4xl mb-3 opacity-20"></i>'
        };
        const msgs = {
            'empresas': 'Nenhuma empresa localizada com os filtros atuais.',
            'trabalhadores': 'Nenhum trabalhador localizado.',
            'parceiros': 'Nenhum parceiro localizado.',
            'contatos': 'Nenhum contato localizado.',
            'clinicas': 'Nenhuma clínica localizada.',
            'profissionais': 'Nenhum profissional localizado.',
            'funcoes': 'Nenhuma função localizada.'
        };
        return `<tr><td colspan="7" class="p-16 text-center text-afa-text">
            <div class="flex flex-col items-center">
                ${icons[type] || ''}
                <p class="text-sm font-medium">${msgs[type] || 'Nenhum registro encontrado.'}</p>
            </div>
        </td></tr>`;
    },
        
        const isNovo = !id;
        const titulo = isNovo ? 'Nova Empresa Cliente' : 'Editar Empresa Cliente';
        const botaoSalvar = isNovo ? 'Cadastrar Cliente' : 'Salvar Alterações';
        
        const modal = this.criarModal('modal-empresa', `
            <div class="bg-[#0a0a0a] border border-white/10 rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-hidden shadow-[0_0_80px_rgba(0,0,0,0.8)] flex flex-col scale-95 transition-all duration-500 opacity-0 transform-gpu" onclick="event.stopPropagation()">
                <!-- Header Premium com Gradiente Sutil -->
                <div class="p-8 border-b border-white/5 flex justify-between items-center bg-gradient-to-br from-afa-brand/10 via-transparent to-transparent relative overflow-hidden">
                    <div class="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(var(--afa-brand-rgb),0.05),transparent)] pointer-events-none"></div>
                    <div class="flex items-center gap-5 relative z-10">
                        <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-afa-brand/20 to-afa-brand/5 flex items-center justify-center text-afa-brand border border-afa-brand/30 shadow-lg shadow-afa-brand/10">
                            <i class="ph-duotone ph-buildings text-4xl"></i>
                        </div>
                        <div>
                            <h3 class="text-2xl font-black text-white leading-tight tracking-tight">${titulo}</h3>
                            <p class="text-[10px] text-afa-brand/60 uppercase tracking-[0.3em] font-black mt-1">SST COMMAND CENTER • GOVERNANÇA</p>
                        </div>
                    </div>
                    <button onclick="fecharModal()" class="w-12 h-12 rounded-2xl hover:bg-white/5 flex items-center justify-center text-gray-500 hover:text-white transition-all border border-transparent hover:border-white/10">
                        <i class="ph ph-x text-2xl"></i>
                    </button>
                </div>

                <div class="p-10 overflow-y-auto space-y-10 hide-scroll flex-1 bg-[#0a0a0a]">
                    <!-- Seção 1: Identificação -->
                    <section class="space-y-6">
                        <div class="flex items-center gap-3 text-afa-brand/80">
                            <div class="w-1 h-4 bg-afa-brand rounded-full"></div>
                            <span class="text-[11px] font-black uppercase tracking-[0.25em]">Identificação Corporativa</span>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div class="space-y-2">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1 flex items-center gap-1.5">
                                    <i class="ph ph-tag"></i> Nome Fantasia
                                </label>
                                <input type="text" id="modal-emp-nome" value="${emp?.nome_fantasia || ''}" placeholder="Nome comercial..." class="w-full bg-white/[0.03] border border-white/10 px-5 py-4 rounded-2xl text-white text-sm focus:border-afa-brand focus:ring-4 focus:ring-afa-brand/10 outline-none transition-all placeholder:text-gray-700">
                            </div>
                            <div class="space-y-2">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1 flex items-center gap-1.5">
                                    <i class="ph ph-article"></i> Razão Social
                                </label>
                                <input type="text" id="modal-emp-razao" value="${emp?.razao_social || ''}" placeholder="Nome jurídico completo..." class="w-full bg-white/[0.03] border border-white/10 px-5 py-4 rounded-2xl text-white text-sm focus:border-afa-brand focus:ring-4 focus:ring-afa-brand/10 outline-none transition-all placeholder:text-gray-700">
                            </div>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div class="space-y-2">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1 flex items-center gap-1.5">
                                    <i class="ph ph-barcode"></i> CNPJ
                                </label>
                                <input type="text" id="modal-emp-cnpj" value="${emp?.cnpj || ''}" placeholder="00.000.000/0000-00" class="w-full bg-white/[0.03] border border-white/10 px-5 py-4 rounded-2xl text-white text-sm font-mono focus:border-afa-brand outline-none transition-all placeholder:text-gray-700">
                            </div>
                            <div class="space-y-2">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1 flex items-center gap-1.5">
                                    <i class="ph ph-chart-pie-slice"></i> Ramo de Atividade
                                </label>
                                <input type="text" id="modal-emp-ramo" value="${emp?.ramo_atividade || ''}" placeholder="Ex: Construção Civil, TI..." class="w-full bg-white/[0.03] border border-white/10 px-5 py-4 rounded-2xl text-white text-sm focus:border-afa-brand outline-none transition-all placeholder:text-gray-700">
                            </div>
                        </div>
                    </section>

                    <!-- Seção 2: Amarração de Governança (Destaque) -->
                    <section class="p-8 rounded-[2.5rem] bg-gradient-to-br from-afa-brand/[0.08] to-transparent border border-afa-brand/20 shadow-inner relative group">
                        <div class="absolute top-0 right-0 p-6 opacity-20 group-hover:opacity-40 transition-opacity">
                            <i class="ph ph-handshake text-5xl text-afa-brand"></i>
                        </div>
                        <div class="flex items-center justify-between mb-6">
                            <div class="flex items-center gap-3 text-afa-brand">
                                <i class="ph-duotone ph-link text-2xl"></i>
                                <span class="text-[12px] font-black uppercase tracking-[0.2em]">Vínculo de Parceria</span>
                            </div>
                            ${emp?.parceiro_id ? '<span class="px-3 py-1 bg-emerald-500/10 text-emerald-400 text-[10px] font-black rounded-full uppercase border border-emerald-500/20 shadow-sm shadow-emerald-500/10">Origem Parceiro</span>' : '<span class="px-3 py-1 bg-afa-brand/10 text-afa-brand text-[10px] font-black rounded-full uppercase border border-afa-brand/20 shadow-sm shadow-afa-brand/10">Venda Direta AFA</span>'}
                        </div>
                        <div class="space-y-3">
                            <label class="text-[10px] font-bold text-gray-400 uppercase ml-1 flex items-center gap-1.5">
                                <i class="ph ph-users-three"></i> Selecione o Parceiro Responsável
                            </label>
                            <div class="relative">
                                <select id="modal-emp-parceiro" class="w-full bg-black/40 border border-white/10 px-5 py-4 rounded-2xl text-white text-sm focus:border-afa-brand focus:ring-4 focus:ring-afa-brand/10 outline-none cursor-pointer appearance-none">
                                    <option value="">-- Atendimento Direto (Sem Parceria) --</option>
                                    ${parceiros?.map(p => `<option value="${p.id}" ${p.id === emp?.parceiro_id ? 'selected' : ''}>${p.nome} (${p.categoria || 'Parceiro'})</option>`).join('') || ''}
                                </select>
                                <div class="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-afa-brand">
                                    <i class="ph ph-caret-down font-bold"></i>
                                </div>
                            </div>
                            <p class="text-[10px] text-gray-600 font-medium mt-3 px-1 leading-relaxed">
                                <i class="ph ph-info mr-1"></i> A vinculação define quem receberá os alertas de conformidade e terá visibilidade sobre os documentos deste cliente.
                            </p>
                        </div>
                    </section>

                    <!-- Seção 3: Comunicação e Operacional -->
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-10">
                        <section class="space-y-6">
                            <div class="flex items-center gap-3 text-afa-brand/80">
                                <div class="w-1 h-4 bg-afa-brand rounded-full"></div>
                                <span class="text-[11px] font-black uppercase tracking-[0.25em]">Comunicação RH</span>
                            </div>
                            <div class="space-y-5">
                                <div class="space-y-2">
                                    <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Email de Contato</label>
                                    <input type="email" id="modal-emp-email" value="${emp?.email || ''}" placeholder="rh@empresa.com.br" class="w-full bg-white/5 border border-white/10 px-5 py-4 rounded-2xl text-white text-sm outline-none focus:border-afa-brand transition-all">
                                </div>
                                <div class="space-y-2">
                                    <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Telefone Principal</label>
                                    <input type="text" id="modal-emp-tel" value="${emp?.telefone || ''}" placeholder="(00) 00000-0000" class="w-full bg-white/5 border border-white/10 px-5 py-4 rounded-2xl text-white text-sm outline-none focus:border-afa-brand transition-all">
                                </div>
                            </div>
                        </section>
                        <section class="space-y-6">
                            <div class="flex items-center gap-3 text-afa-brand/80">
                                <div class="w-1 h-4 bg-afa-brand rounded-full"></div>
                                <span class="text-[11px] font-black uppercase tracking-[0.25em]">Status Operacional</span>
                            </div>
                            <div class="space-y-5">
                                <div class="space-y-2">
                                    <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Status do Ciclo</label>
                                    <div class="relative">
                                        <select id="modal-emp-status" class="w-full bg-white/5 border border-white/10 px-5 py-4 rounded-2xl text-white text-sm outline-none focus:border-afa-brand appearance-none cursor-pointer">
                                            <option value="ativo" ${!emp?.status || emp?.status === 'ativo' ? 'selected' : ''}>Ativo - Operando</option>
                                            <option value="inativo" ${emp?.status === 'inativo' ? 'selected' : ''}>Inativo - Suspenso</option>
                                            <option value="cancelado" ${emp?.status === 'cancelado' ? 'selected' : ''}>Cancelado - Offboard</option>
                                        </select>
                                        <div class="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-afa-brand">
                                            <i class="ph ph-caret-down font-bold"></i>
                                        </div>
                                    </div>
                                </div>
                                <div class="p-5 rounded-2xl bg-white/[0.02] border border-white/5">
                                    <p class="text-[10px] text-gray-500 leading-relaxed italic text-center">
                                        "A blindagem jurídica do cliente depende da precisão destes dados. Revise antes de salvar."
                                    </p>
                                </div>
                            </div>
                        </section>
                    </div>
                </div>

                <!-- Footer Premium -->
                <div class="p-10 border-t border-white/5 flex justify-end items-center gap-6 bg-black/40">
                    <button onclick="fecharModal()" class="text-xs font-bold text-gray-500 hover:text-white transition-all px-6 py-2 uppercase tracking-widest">Descartar</button>
                    <button onclick="AFAAdmin.CadastroModule.salvarEmpresa('${id || ''}')" class="px-8 py-4 bg-afa-brand rounded-2xl text-white text-xs font-black uppercase tracking-widest hover:shadow-[0_0_30px_rgba(var(--afa-brand-rgb),0.4)] hover:scale-[1.02] active:scale-95 transition-all">
                        ${botaoSalvar}
                    </button>
                </div>
            </div>
        `);
        document.body.appendChild(modal);
        setTimeout(() => {
            modal.classList.remove('opacity-0', 'scale-95');
        }, 10);
    }
        
        const isNovo = !id;
        const titulo = isNovo ? 'Nova Empresa Cliente' : 'Editar Empresa Cliente';
        const botaoSalvar = isNovo ? 'Cadastrar Cliente' : 'Salvar Alterações';
        
        const modal = this.criarModal('modal-empresa', `
            <div class="bg-[#0a0a0a] border border-white/10 rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-hidden shadow-[0_0_80px_rgba(0,0,0,0.8)] flex flex-col scale-95 transition-all duration-500 opacity-0 transform-gpu" onclick="event.stopPropagation()">
                <!-- Header Premium com Gradiente Sutil -->
                <div class="p-8 border-b border-white/5 flex justify-between items-center bg-gradient-to-br from-afa-brand/10 via-transparent to-transparent relative overflow-hidden">
                    <div class="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(var(--afa-brand-rgb),0.05),transparent)] pointer-events-none"></div>
                    <div class="flex items-center gap-5 relative z-10">
                        <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-afa-brand/20 to-afa-brand/5 flex items-center justify-center text-afa-brand border border-afa-brand/30 shadow-lg shadow-afa-brand/10">
                            <i class="ph-duotone ph-buildings text-4xl"></i>
                        </div>
                        <div>
                            <h3 class="text-2xl font-black text-white leading-tight tracking-tight">${titulo}</h3>
                            <p class="text-[10px] text-afa-brand/60 uppercase tracking-[0.3em] font-black mt-1">SST COMMAND CENTER • GOVERNANÇA</p>
                        </div>
                    </div>
                    <button onclick="fecharModal()" class="w-12 h-12 rounded-2xl hover:bg-white/5 flex items-center justify-center text-gray-500 hover:text-white transition-all border border-transparent hover:border-white/10">
                        <i class="ph ph-x text-2xl"></i>
                    </button>
                </div>

                <div class="p-10 overflow-y-auto space-y-10 hide-scroll flex-1 bg-[#0a0a0a]">
                    <!-- Seção 1: Identificação -->
                    <section class="space-y-6">
                        <div class="flex items-center gap-3 text-afa-brand/80">
                            <div class="w-1 h-4 bg-afa-brand rounded-full"></div>
                            <span class="text-[11px] font-black uppercase tracking-[0.25em]">Identificação Corporativa</span>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div class="space-y-2">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1 flex items-center gap-1.5">
                                    <i class="ph ph-tag"></i> Nome Fantasia
                                </label>
                                <input type="text" id="modal-emp-nome" value="${emp?.nome_fantasia || ''}" placeholder="Nome comercial..." class="w-full bg-white/[0.03] border border-white/10 px-5 py-4 rounded-2xl text-white text-sm focus:border-afa-brand focus:ring-4 focus:ring-afa-brand/10 outline-none transition-all placeholder:text-gray-700">
                            </div>
                            <div class="space-y-2">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1 flex items-center gap-1.5">
                                    <i class="ph ph-article"></i> Razão Social
                                </label>
                                <input type="text" id="modal-emp-razao" value="${emp?.razao_social || ''}" placeholder="Nome jurídico completo..." class="w-full bg-white/[0.03] border border-white/10 px-5 py-4 rounded-2xl text-white text-sm focus:border-afa-brand focus:ring-4 focus:ring-afa-brand/10 outline-none transition-all placeholder:text-gray-700">
                            </div>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div class="space-y-2">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1 flex items-center gap-1.5">
                                    <i class="ph ph-barcode"></i> CNPJ
                                </label>
                                <input type="text" id="modal-emp-cnpj" value="${emp?.cnpj || ''}" placeholder="00.000.000/0000-00" class="w-full bg-white/[0.03] border border-white/10 px-5 py-4 rounded-2xl text-white text-sm font-mono focus:border-afa-brand outline-none transition-all placeholder:text-gray-700">
                            </div>
                            <div class="space-y-2">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1 flex items-center gap-1.5">
                                    <i class="ph ph-chart-pie-slice"></i> Ramo de Atividade
                                </label>
                                <input type="text" id="modal-emp-ramo" value="${emp?.ramo_atividade || ''}" placeholder="Ex: Construção Civil, TI..." class="w-full bg-white/[0.03] border border-white/10 px-5 py-4 rounded-2xl text-white text-sm focus:border-afa-brand outline-none transition-all placeholder:text-gray-700">
                            </div>
                        </div>
                    </section>

                    <!-- Seção 2: Amarração de Governança (Destaque) -->
                    <section class="p-8 rounded-[2.5rem] bg-gradient-to-br from-afa-brand/[0.08] to-transparent border border-afa-brand/20 shadow-inner relative group">
                        <div class="absolute top-0 right-0 p-6 opacity-20 group-hover:opacity-40 transition-opacity">
                            <i class="ph ph-handshake text-5xl text-afa-brand"></i>
                        </div>
                        <div class="flex items-center justify-between mb-6">
                            <div class="flex items-center gap-3 text-afa-brand">
                                <i class="ph-duotone ph-link text-2xl"></i>
                                <span class="text-[12px] font-black uppercase tracking-[0.2em]">Vínculo de Parceria</span>
                            </div>
                            ${emp?.parceiro_id ? '<span class="px-3 py-1 bg-emerald-500/10 text-emerald-400 text-[10px] font-black rounded-full uppercase border border-emerald-500/20 shadow-sm shadow-emerald-500/10">Origem Parceiro</span>' : '<span class="px-3 py-1 bg-afa-brand/10 text-afa-brand text-[10px] font-black rounded-full uppercase border border-afa-brand/20 shadow-sm shadow-afa-brand/10">Venda Direta AFA</span>'}
                        </div>
                        <div class="space-y-3">
                            <label class="text-[10px] font-bold text-gray-400 uppercase ml-1 flex items-center gap-1.5">
                                <i class="ph ph-users-three"></i> Selecione o Parceiro Responsável
                            </label>
                            <div class="relative">
                                <select id="modal-emp-parceiro" class="w-full bg-black/40 border border-white/10 px-5 py-4 rounded-2xl text-white text-sm focus:border-afa-brand focus:ring-4 focus:ring-afa-brand/10 outline-none cursor-pointer appearance-none">
                                    <option value="">-- Atendimento Direto (Sem Parceria) --</option>
                                    ${parceiros?.map(p => `<option value="${p.id}" ${p.id === emp?.parceiro_id ? 'selected' : ''}>${p.nome} (${p.categoria || 'Parceiro'})</option>`).join('') || ''}
                                </select>
                                <div class="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-afa-brand">
                                    <i class="ph ph-caret-down font-bold"></i>
                                </div>
                            </div>
                            <p class="text-[10px] text-gray-600 font-medium mt-3 px-1 leading-relaxed">
                                <i class="ph ph-info mr-1"></i> A vinculação define quem receberá os alertas de conformidade e terá visibilidade sobre os documentos deste cliente.
                            </p>
                        </div>
                    </section>

                    <!-- Seção 3: Comunicação e Operacional -->
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-10">
                        <section class="space-y-6">
                            <div class="flex items-center gap-3 text-afa-brand/80">
                                <div class="w-1 h-4 bg-afa-brand rounded-full"></div>
                                <span class="text-[11px] font-black uppercase tracking-[0.25em]">Comunicação RH</span>
                            </div>
                            <div class="space-y-5">
                                <div class="space-y-2">
                                    <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Email de Contato</label>
                                    <input type="email" id="modal-emp-email" value="${emp?.email || ''}" placeholder="rh@empresa.com.br" class="w-full bg-white/[0.03] border border-white/10 px-5 py-4 rounded-2xl text-white text-sm outline-none focus:border-afa-brand transition-all">
                                </div>
                                <div class="space-y-2">
                                    <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Telefone Principal</label>
                                    <input type="text" id="modal-emp-tel" value="${emp?.telefone || ''}" placeholder="(00) 00000-0000" class="w-full bg-white/[0.03] border border-white/10 px-5 py-4 rounded-2xl text-white text-sm outline-none focus:border-afa-brand transition-all">
                                </div>
                            </div>
                        </section>
                        <section class="space-y-6">
                            <div class="flex items-center gap-3 text-afa-brand/80">
                                <div class="w-1 h-4 bg-afa-brand rounded-full"></div>
                                <span class="text-[11px] font-black uppercase tracking-[0.25em]">Status Operacional</span>
                            </div>
                            <div class="space-y-5">
                                <div class="space-y-2">
                                    <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Status do Ciclo</label>
                                    <div class="relative">
                                        <select id="modal-emp-status" class="w-full bg-white/[0.03] border border-white/10 px-5 py-4 rounded-2xl text-white text-sm outline-none focus:border-afa-brand appearance-none cursor-pointer">
                                            <option value="ativo" ${!emp?.status || emp?.status === 'ativo' ? 'selected' : ''}>Ativo - Operando</option>
                                            <option value="inativo" ${emp?.status === 'inativo' ? 'selected' : ''}>Inativo - Suspenso</option>
                                            <option value="cancelado" ${emp?.status === 'cancelado' ? 'selected' : ''}>Cancelado - Offboard</option>
                                        </select>
                                        <div class="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-afa-brand">
                                            <i class="ph ph-caret-down font-bold"></i>
                                        </div>
                                    </div>
                                </div>
                                <div class="p-5 rounded-2xl bg-white/[0.02] border border-white/5">
                                    <p class="text-[10px] text-gray-500 leading-relaxed italic text-center">
                                        "A blindagem jurídica do cliente depende da precisão destes dados. Revise antes de salvar."
                                    </p>
                                </div>
                            </div>
                        </section>
                    </div>
                </div>

                <!-- Footer Premium -->
                <div class="p-10 border-t border-white/5 flex justify-end items-center gap-6 bg-black/40">
                    <button onclick="fecharModal()" class="text-xs font-bold text-gray-500 hover:text-white transition-all px-6 py-2 uppercase tracking-widest">Descartar</button>
                    <button onclick="AFAAdmin.CadastroModule.salvarEmpresa('${id || ''}')" class="px-8 py-4 bg-afa-brand rounded-2xl text-white text-xs font-black uppercase tracking-widest hover:shadow-[0_0_30px_rgba(var(--afa-brand-rgb),0.4)] hover:scale-[1.02] active:scale-95 transition-all">
                        ${botaoSalvar}
                    </button>
                </div>
            </div>
        `);
        document.body.appendChild(modal);
        setTimeout(() => {
            modal.classList.remove('opacity-0', 'scale-95');
        }, 10);
    },

    salvarEmpresa: async function(id) {
        // Validação de entrada para evitar injeção de scripts
        const nome_fantasia = document.getElementById('modal-emp-nome')?.value?.trim();
        const razao_social = document.getElementById('modal-emp-razao')?.value?.trim();
        const cnpj = document.getElementById('modal-emp-cnpj')?.value?.replace(/\D/g, '');
        const email = document.getElementById('modal-emp-email')?.value?.trim() || null;
        const telefone = document.getElementById('modal-emp-tel')?.value?.trim() || null;
        const parceiro_id = document.getElementById('modal-emp-parceiro')?.value || null;
        const ramo_atividade = document.getElementById('modal-emp-ramo')?.value?.trim() || null;
        const status = document.getElementById('modal-emp-status')?.value || 'ativo';

        // Validação de campos obrigatórios
        if (!nome_fantasia || !cnpj) {
            AFAAdmin.showToast('Preencha nome e CNPJ', 'error');
            return;
        }

        const dados = {
            nome_fantasia,
            razao_social,
            cnpj,
            email,
            telefone,
            parceiro_id,
            ramo_atividade,
            status
        };

        // Validação de segurança adicional
        if (Object.values(dados).some(valor => valor && typeof valor === 'string' && /<script|javascript:|on\w+=/i.test(valor))) {
            AFAAdmin.showToast('Conteúdo inválido detectado', 'error');
            return;
        }

        let error;
        if (id) {
            ({ error } = await window.supabase.from('empresas').update(dados).eq('id', id));
        } else {
            ({ error } = await window.supabase.from('empresas').insert(dados));
        }
        
        if (error) {
            AFAAdmin.showToast('Erro: ' + error.message, 'error');
        } else {
            AFAAdmin.showToast(id ? 'Empresa atualizada!' : 'Empresa criada!', 'success');
            this.filtrarEmpresas();
            fecharModal();
        }
    },

    excluirEmpresa: async function(id) {
        if (!confirm('Tem certeza que deseja excluir esta empresa?')) return;
        const { error } = await window.supabase.from('empresas').delete().eq('id', id);
        if (error) {
            AFAAdmin.showToast('Erro: ' + error.message, 'error');
        } else {
            AFAAdmin.showToast('Empresa excluída!', 'success');
            this.filtrarEmpresas();
        }
    },

    abrirModalTrabalhador: async function(id) {
        const { data: empresas } = await window.supabase.from('empresas').select('id, nome_fantasia, cnpj').order('nome_fantasia');
        
        let trab = null;
        if (id) {
            const result = await window.supabase.from('trabalhadores').select('*, empresas(nome_fantasia)').eq('id', id).single();
            trab = result.data;
        }
        
        const isNovo = !id;
        const titulo = isNovo ? 'Novo Trabalhador' : 'Editar Trabalhador';
        const botaoSalvar = isNovo ? 'Efetivar Cadastro' : 'Atualizar Vínculo';
        
        const optsEmp = empresas?.map(e => `<option value="${e.id}" ${e.id === trab?.empresa_id ? 'selected' : ''}>${e.nome_fantasia} (${e.cnpj ? this.formatCNPJ(e.cnpj) : 'Sem CNPJ'})</option>`).join('') || '';

        const modal = this.criarModal('modal-trabalhador', `
            <div class="bg-[#0a0a0a] border border-white/10 rounded-[2.5rem] w-full max-w-4xl max-h-[92vh] overflow-hidden shadow-[0_0_100px_rgba(0,0,0,0.9)] flex flex-col scale-95 transition-all duration-500 opacity-0 transform-gpu" onclick="event.stopPropagation()">
                <!-- Header High-End -->
                <div class="p-8 border-b border-white/5 flex justify-between items-center bg-gradient-to-br from-emerald-500/10 via-transparent to-transparent relative">
                    <div class="flex items-center gap-5">
                        <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-emerald-500/5 flex items-center justify-center text-emerald-500 border border-emerald-500/30 shadow-lg shadow-emerald-500/10">
                            <i class="ph-duotone ph-user-circle-plus text-4xl"></i>
                        </div>
                        <div>
                            <h3 class="text-2xl font-black text-white leading-tight tracking-tight">${titulo}</h3>
                            <p class="text-[10px] text-emerald-500/60 uppercase tracking-[0.3em] font-black mt-1">GESTÃO OCUPACIONAL • VIDA DO TRABALHADOR</p>
                        </div>
                    </div>
                    <button onclick="fecharModal()" class="w-12 h-12 rounded-2xl hover:bg-white/5 flex items-center justify-center text-gray-500 hover:text-white transition-all border border-transparent hover:border-white/10">
                        <i class="ph ph-x text-2xl"></i>
                    </button>
                </div>

                <div class="p-10 overflow-y-auto space-y-10 hide-scroll flex-1 bg-[#0a0a0a]">
                    <!-- Seção 1: Amarração de Empresa (Obrigatório) -->
                    <section class="p-8 rounded-[2rem] bg-emerald-500/[0.04] border border-emerald-500/20 space-y-6 relative group overflow-hidden">
                        <div class="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity">
                            <i class="ph ph-buildings text-9xl text-emerald-500"></i>
                        </div>
                        <div class="flex items-center justify-between relative z-10">
                            <div class="flex items-center gap-3 text-emerald-500">
                                <i class="ph-duotone ph-link text-2xl"></i>
                                <span class="text-[12px] font-black uppercase tracking-[0.2em]">Vínculo Empregatício</span>
                            </div>
                            ${trab?.empresa_id ? '<span class="px-3 py-1 bg-emerald-500/20 text-emerald-400 text-[10px] font-black rounded-full uppercase border border-emerald-500/30 shadow-sm shadow-emerald-500/10">Vínculo Ativo</span>' : '<span class="px-3 py-1 bg-red-500/10 text-red-500 text-[10px] font-black rounded-full uppercase border border-red-500/20">Aguardando Empresa</span>'}
                        </div>
                        <div class="space-y-3 relative z-10">
                            <label class="text-[10px] font-bold text-gray-400 uppercase ml-1 flex items-center gap-1.5">
                                <i class="ph ph-buildings"></i> Empresa Contratante
                            </label>
                            <div class="relative">
                                <select id="modal-trab-empresa" class="w-full bg-black/60 border border-white/10 px-5 py-4 rounded-2xl text-white text-sm focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none cursor-pointer appearance-none transition-all">
                                    <option value="">--- Selecionar Empresa do Cadastro ---</option>
                                    ${optsEmp}
                                </select>
                                <div class="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-emerald-500">
                                    <i class="ph ph-caret-down font-bold"></i>
                                </div>
                            </div>
                        </div>
                    </section>

                    <div class="grid grid-cols-1 lg:grid-cols-2 gap-12">
                        <!-- Coluna A: Dados Pessoais -->
                        <div class="space-y-8">
                            <div class="flex items-center gap-3 text-emerald-500/80">
                                <div class="w-1 h-4 bg-emerald-500 rounded-full"></div>
                                <span class="text-[11px] font-black uppercase tracking-[0.25em]">Dados de Identificação</span>
                            </div>
                            
                            <div class="space-y-6">
                                <div class="space-y-2">
                                    <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Nome Completo</label>
                                    <input type="text" id="modal-trab-nome" value="${trab?.nome || ''}" class="w-full bg-white/[0.03] border border-white/10 px-5 py-4 rounded-2xl text-white text-sm outline-none focus:border-emerald-500 transition-all">
                                </div>
                                <div class="grid grid-cols-2 gap-5">
                                    <div class="space-y-2">
                                        <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">CPF</label>
                                        <input type="text" id="modal-trab-cpf" value="${trab?.cpf || ''}" class="w-full bg-white/[0.03] border border-white/10 px-5 py-4 rounded-2xl text-white text-sm font-mono outline-none focus:border-emerald-500">
                                    </div>
                                    <div class="space-y-2">
                                        <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Data Nascimento</label>
                                        <input type="date" id="modal-trab-nascimento" value="${trab?.data_nascimento || ''}" class="w-full bg-white/[0.03] border border-white/10 px-5 py-4 rounded-2xl text-white text-sm outline-none focus:border-emerald-500">
                                    </div>
                                </div>
                                <div class="space-y-2">
                                    <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Sexo Biológico</label>
                                    <div class="relative">
                                        <select id="modal-trab-sexo" class="w-full bg-white/[0.03] border border-white/10 px-5 py-4 rounded-2xl text-white text-sm outline-none focus:border-emerald-500 appearance-none cursor-pointer">
                                            <option value="">Selecione...</option>
                                            <option value="masculino" ${trab?.sexo_biologico === 'masculino' ? 'selected' : ''}>Masculino</option>
                                            <option value="feminino" ${trab?.sexo_biologico === 'feminino' ? 'selected' : ''}>Feminino</option>
                                        </select>
                                        <div class="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-emerald-500">
                                            <i class="ph ph-caret-down font-bold"></i>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Coluna B: Dados Profissionais -->
                        <div class="space-y-8">
                            <div class="flex items-center gap-3 text-emerald-500/80">
                                <div class="w-1 h-4 bg-emerald-500 rounded-full"></div>
                                <span class="text-[11px] font-black uppercase tracking-[0.25em]">Carreira e eSocial</span>
                            </div>

                            <div class="space-y-6">
                                <div class="grid grid-cols-2 gap-5">
                                    <div class="space-y-2">
                                        <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Matrícula</label>
                                        <input type="text" id="modal-trab-matricula" value="${trab?.matricula_esocial || ''}" placeholder="Matrícula..." class="w-full bg-white/[0.03] border border-white/10 px-5 py-4 rounded-2xl text-white text-sm font-mono outline-none">
                                    </div>
                                    <div class="space-y-2">
                                        <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">CBO</label>
                                        <input type="text" id="modal-trab-cbo" value="${trab?.cbo || ''}" placeholder="Código CBO..." class="w-full bg-white/[0.03] border border-white/10 px-5 py-4 rounded-2xl text-white text-sm font-mono outline-none">
                                    </div>
                                </div>
                                <div class="grid grid-cols-2 gap-5">
                                    <div class="space-y-2">
                                        <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Cargo</label>
                                        <input type="text" id="modal-trab-cargo" value="${trab?.cargo || ''}" placeholder="Nome do cargo..." class="w-full bg-white/[0.03] border border-white/10 px-5 py-4 rounded-2xl text-white text-sm outline-none focus:border-emerald-500">
                                    </div>
                                    <div class="space-y-2">
                                        <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Setor</label>
                                        <input type="text" id="modal-trab-setor" value="${trab?.setor || ''}" placeholder="Setor de trabalho..." class="w-full bg-white/[0.03] border border-white/10 px-5 py-4 rounded-2xl text-white text-sm outline-none focus:border-emerald-500">
                                    </div>
                                </div>
                                <div class="grid grid-cols-2 gap-5">
                                    <div class="space-y-2">
                                        <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Data Admissão</label>
                                        <input type="date" id="modal-trab-admissao" value="${trab?.data_admissao || ''}" class="w-full bg-white/[0.03] border border-white/10 px-5 py-4 rounded-2xl text-white text-sm outline-none">
                                    </div>
                                    <div class="space-y-2">
                                        <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Status Vínculo</label>
                                        <div class="relative">
                                            <select id="modal-trab-status" class="w-full bg-white/[0.03] border border-white/10 px-5 py-4 rounded-2xl text-white text-sm outline-none focus:border-emerald-500 appearance-none cursor-pointer">
                                                <option value="ativo" ${trab?.status_vinculo === 'ativo' ? 'selected' : ''}>Ativo</option>
                                                <option value="afastado" ${trab?.status_vinculo === 'afastado' ? 'selected' : ''}>Afastado</option>
                                                <option value="desligado" ${trab?.status_vinculo === 'desligado' ? 'selected' : ''}>Desligado</option>
                                                <option value="ferias" ${trab?.status_vinculo === 'ferias' ? 'selected' : ''}>Férias</option>
                                            </select>
                                            <div class="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-emerald-500">
                                                <i class="ph ph-caret-down font-bold"></i>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Footer High-End -->
                <div class="p-10 border-t border-white/5 flex justify-end items-center gap-6 bg-black/40">
                    <button onclick="fecharModal()" class="text-xs font-bold text-gray-500 hover:text-white transition-all px-6 py-2 uppercase tracking-widest">Cancelar</button>
                    <button onclick="AFAAdmin.CadastroModule.salvarTrabalhador('${id || ''}')" class="px-12 py-5 bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-2xl text-white text-xs font-black uppercase tracking-[0.2em] hover:shadow-[0_0_30px_rgba(16,185,129,0.4)] hover:scale-[1.02] active:scale-95 transition-all">
                        ${botaoSalvar}
                    </button>
                </div>
            </div>
        `);
        document.body.appendChild(modal);
        setTimeout(() => {
            modal.classList.remove('opacity-0', 'scale-95');
        }, 10);
    },

    salvarTrabalhador: async function(id) {
        // Validação de entrada para evitar injeção de scripts
        const nome = document.getElementById('modal-trab-nome')?.value?.trim();
        const cpf = document.getElementById('modal-trab-cpf')?.value?.replace(/\D/g, '');
        const empresa_id = document.getElementById('modal-trab-empresa')?.value;
        const matricula_esocial = document.getElementById('modal-trab-matricula')?.value?.trim() || null;
        const data_nascimento = document.getElementById('modal-trab-nascimento')?.value || null;
        const sexo_biologico = document.getElementById('modal-trab-sexo')?.value || null;
        const cargo = document.getElementById('modal-trab-cargo')?.value?.trim() || null;
        const funcao = document.getElementById('modal-trab-funcao')?.value?.trim() || null;
        const cbo = document.getElementById('modal-trab-cbo')?.value?.trim() || null;
        const setor = document.getElementById('modal-trab-setor')?.value?.trim() || null;
        const data_admissao = document.getElementById('modal-trab-admissao')?.value || null;
        const data_demissao = document.getElementById('modal-trab-demissao')?.value || null;
        const status_vinculo = document.getElementById('modal-trab-status')?.value || 'ativo';

        // Validação de campos obrigatórios
        if (!nome || !cpf || !empresa_id) {
            AFAAdmin.showToast('Preencha nome, CPF e empresa', 'error');
            return;
        }

        const dados = {
            nome,
            cpf,
            empresa_id,
            matricula_esocial,
            data_nascimento,
            sexo_biologico,
            cargo,
            funcao,
            cbo,
            setor,
            data_admissao,
            data_demissao,
            status_vinculo
        };

        // Validação de segurança adicional
        if (Object.values(dados).some(valor => valor && typeof valor === 'string' && /<script|javascript:|on\w+=/i.test(valor))) {
            AFAAdmin.showToast('Conteúdo inválido detectado', 'error');
            return;
        }

        let error;
        if (id) {
            ({ error } = await window.supabase.from('trabalhadores').update(dados).eq('id', id));
        } else {
            dados.status = 'ativo';
            ({ error } = await window.supabase.from('trabalhadores').insert(dados));
        }
        
        if (error) {
            AFAAdmin.showToast('Erro: ' + error.message, 'error');
        } else {
            AFAAdmin.showToast(id ? 'Trabalhador atualizado!' : 'Trabalhador criado!', 'success');
            this.filtrarTrabalhadores();
            fecharModal();
        }
    },

    excluirTrabalhador: async function(id) {
        if (!confirm('Tem certeza que deseja excluir este trabalhador?')) return;
        const { error } = await window.supabase.from('trabalhadores').delete().eq('id', id);
        if (error) {
            AFAAdmin.showToast('Erro: ' + error.message, 'error');
        } else {
            AFAAdmin.showToast('Trabalhador excluído!', 'success');
            this.filtrarTrabalhadores();
        }
    },

    abrirModalParceiro: async function(id) {
        let parc = null;
        if (id) {
            const result = await window.supabase.from('parceiros').select('*').eq('id', id).single();
            parc = result.data;
        }

        const isNovo = !id;
        const titulo = isNovo ? 'Novo Parceiro Comercial' : 'Editar Parceiro Comercial';
        const botaoSalvar = isNovo ? 'Efetivar Parceiro' : 'Salvar Dados';
        const sel = (v, opt) => v === opt ? 'selected' : '';

        const modal = this.criarModal('modal-parceiro', `
            <div class="bg-[#0c0c0c] border border-white/10 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col scale-95 transition-transform duration-300" onclick="event.stopPropagation()">
                <!-- Header -->
                <div class="p-6 border-b border-white/5 flex justify-between items-center bg-gradient-to-r from-afa-brand/5 to-transparent">
                    <div class="flex items-center gap-4">
                        <div class="w-12 h-12 rounded-2xl bg-afa-brand/10 flex items-center justify-center text-afa-brand border border-afa-brand/20">
                            <i class="ph-duotone ph-handshake text-3xl"></i>
                        </div>
                        <div>
                            <h3 class="text-xl font-bold text-white leading-tight">${titulo}</h3>
                            <p class="text-[10px] text-gray-500 uppercase tracking-widest font-black">Estratégia de Expansão e CRM</p>
                        </div>
                    </div>
                    <button onclick="fecharModal()" class="w-10 h-10 rounded-full hover:bg-white/5 flex items-center justify-center text-gray-400 hover:text-white transition-all"><i class="ph ph-x text-2xl"></i></button>
                </div>

                <div class="p-8 overflow-y-auto space-y-8 hide-scroll flex-1">
                    <!-- Seção 1: Perfil -->
                    <section class="space-y-4">
                        <div class="flex items-center gap-2 text-afa-brand">
                            <i class="ph ph-identification-card text-lg"></i>
                            <span class="text-[11px] font-black uppercase tracking-[0.2em]">Perfil Institucional</span>
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div class="space-y-1.5">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Razão Social / Nome</label>
                                <input type="text" id="modal-parc-nome" value="${parc?.nome || ''}" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none focus:border-afa-brand">
                            </div>
                            <div class="space-y-1.5">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Gestor Responsável</label>
                                <input type="text" id="modal-parc-responsavel" value="${parc?.responsavel || ''}" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none focus:border-afa-brand">
                            </div>
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div class="space-y-1.5">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Categoria do Negócio</label>
                                <select id="modal-parc-categoria" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none">
                                    <option value="Contabilidade" ${sel(parc?.categoria, 'Contabilidade')}>Contabilidade</option>
                                    <option value="Administradora" ${sel(parc?.categoria, 'Administradora')}>Administradora</option>
                                    <option value="Consultoria de RH" ${sel(parc?.categoria, 'Consultoria de RH')}>Consultoria de RH</option>
                                </select>
                            </div>
                            <div class="space-y-1.5">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Status de Parceria</label>
                                <select id="modal-parc-status" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none">
                                    <option value="ativo" ${sel(parc?.status, 'ativo')}>Parceria Ativa</option>
                                    <option value="inativo" ${sel(parc?.status, 'inativo')}>Parceria Suspensa</option>
                                </select>
                            </div>
                        </div>
                    </section>

                    <!-- Seção 2: Contato e Localização -->
                    <section class="space-y-4">
                        <div class="flex items-center gap-2 text-afa-brand">
                            <i class="ph ph-map-pin text-lg"></i>
                            <span class="text-[11px] font-black uppercase tracking-[0.2em]">Contato e Localização</span>
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div class="space-y-1.5">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">E-mail Corporativo</label>
                                <input type="email" id="modal-parc-email" value="${parc?.email || ''}" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none">
                            </div>
                            <div class="space-y-1.5">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">WhatsApp de Contato</label>
                                <input type="text" id="modal-parc-whatsapp" value="${parc?.whatsapp || ''}" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none">
                            </div>
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div class="space-y-1.5">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Cidade</label>
                                <input type="text" id="modal-parc-cidade" value="${parc?.cidade || ''}" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none">
                            </div>
                            <div class="space-y-1.5">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Estado (UF)</label>
                                <input type="text" id="modal-parc-estado" value="${parc?.estado || ''}" maxlength="2" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none uppercase">
                            </div>
                        </div>
                    </section>

                    <section class="space-y-1.5">
                        <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Observações Internas</label>
                        <textarea id="modal-parc-observacoes" class="w-full bg-white/5 border border-white/10 px-4 py-4 rounded-2xl text-white text-sm outline-none h-24 resize-none">${parc?.observacoes || ''}</textarea>
                    </section>
                </div>

                <!-- Footer -->
                <div class="p-8 border-t border-white/5 flex justify-end items-center gap-4 bg-white/[0.01]">
                    <button onclick="fecharModal()" class="text-xs font-bold text-gray-400 hover:text-white transition-colors px-6 py-2">Cancelar</button>
                    <button onclick="AFAAdmin.CadastroModule.salvarParceiro('${id || ''}')" class="px-10 py-4 bg-afa-brand rounded-2xl text-white text-xs font-black uppercase tracking-widest hover:bg-afa-brand-hover hover:scale-105 active:scale-95 transition-all shadow-xl shadow-afa-brand/20">
                        ${botaoSalvar}
                    </button>
                </div>
            </div>
        `);
        document.body.appendChild(modal);
        setTimeout(() => {
            modal.classList.remove('opacity-0', 'pointer-events-none');
            modal.querySelector('div').classList.remove('scale-95');
        }, 10);
    },

salvarParceiro: async function(id) {
        // Validação de entrada para evitar injeção de scripts
        const nome = document.getElementById('modal-parc-nome')?.value?.trim();
        const responsavel = document.getElementById('modal-parc-responsavel')?.value?.trim();
        const email = document.getElementById('modal-parc-email')?.value?.trim();
        const whatsapp = document.getElementById('modal-parc-whatsapp')?.value?.trim();
        const cidade = document.getElementById('modal-parc-cidade')?.value?.trim();
        const estado = document.getElementById('modal-parc-estado')?.value?.trim()?.toUpperCase();
        const observacoes = document.getElementById('modal-parc-observacoes')?.value?.trim();
        const categoria = document.getElementById('modal-parc-categoria')?.value;
        const status = document.getElementById('modal-parc-status')?.value;

        // Validação de campo obrigatório
        if (!nome) return AFAAdmin.showToast('Nome é obrigatório', 'error');

        const dados = {
            nome,
            responsavel,
            email,
            whatsapp,
            cidade,
            estado,
            observacoes,
            categoria,
            status
        };

        // Validação de segurança adicional
        if (Object.values(dados).some(valor => valor && typeof valor === 'string' && /<script|javascript:|on\w+=/i.test(valor))) {
            AFAAdmin.showToast('Conteúdo inválido detectado', 'error');
            return;
        }

        let error;
        if (id) {
            ({ error } = await window.supabase.from('parceiros').update(dados).eq('id', id));
        } else {
            ({ error } = await window.supabase.from('parceiros').insert(dados));
        }
        
        if (error) {
            AFAAdmin.showToast('Erro: ' + error.message, 'error');
        } else {
            AFAAdmin.showToast(id ? 'Parceiro atualizado!' : 'Parceiro criado!', 'success');
            this.filtrarParceiros();
            fecharModal();
        }
    },

    abrirModalContato: async function(id) {
        const [{ data: parceiros }, { data: empresas }] = await Promise.all([
            window.supabase.from('parceiros').select('id, nome, categoria').order('nome'),
            window.supabase.from('empresas').select('id, nome_fantasia, cnpj').order('nome_fantasia')
        ]);
        
        let cont = null;
        if (id) {
            const { data } = await window.supabase.from('contatos').select('*').eq('id', id).single();
            cont = data;
        }
        
        const isNovo = !id;
        const titulo = isNovo ? 'Novo Ponto de Contato' : 'Editar Ponto de Contato';
        const botaoSalvar = isNovo ? 'Efetivar Contato' : 'Atualizar Dados';
        const sel = (v, opt) => v === opt ? 'selected' : '';

        const modal = this.criarModal('modal-contato', `
            <div class="bg-[#0c0c0c] border border-white/10 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col scale-95 transition-transform duration-300" onclick="event.stopPropagation()">
                <!-- Header -->
                <div class="p-6 border-b border-white/5 flex justify-between items-center bg-gradient-to-r from-blue-500/5 to-transparent">
                    <div class="flex items-center gap-4">
                        <div class="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-500 border border-blue-500/20">
                            <i class="ph-duotone ph-user-list text-3xl"></i>
                        </div>
                        <div>
                            <h3 class="text-xl font-bold text-white leading-tight">${titulo}</h3>
                            <p class="text-[10px] text-gray-500 uppercase tracking-widest font-black">Gestão de Stakeholders e Comunicação</p>
                        </div>
                    </div>
                    <button onclick="fecharModal()" class="w-10 h-10 rounded-full hover:bg-white/5 flex items-center justify-center text-gray-400 hover:text-white transition-all"><i class="ph ph-x text-2xl"></i></button>
                </div>

                <div class="p-8 overflow-y-auto space-y-8 hide-scroll flex-1">
                    <!-- Seção 1: Vínculo de Governança -->
                    <section class="p-6 rounded-3xl bg-blue-500/[0.03] border border-blue-500/10 space-y-4">
                        <div class="flex items-center justify-between">
                            <div class="flex items-center gap-2 text-blue-500">
                                <i class="ph ph-link text-lg"></i>
                                <span class="text-[11px] font-black uppercase tracking-[0.2em]">Origem do Contato</span>
                            </div>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div class="space-y-1.5">
                                <label class="text-[10px] font-bold text-gray-400 uppercase ml-1">Vincular a Empresa Cliente</label>
                                <select id="modal-cont-empresa" class="w-full bg-[#111] border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none focus:border-blue-500">
                                    <option value="">-- Nenhuma --</option>
                                    ${empresas?.map(e => `<option value="${e.id}" ${sel(cont?.empresa_id, e.id)}>${e.nome_fantasia} (${this.formatCNPJ(e.cnpj)})</option>`).join('')}
                                </select>
                            </div>
                            <div class="space-y-1.5">
                                <label class="text-[10px] font-bold text-gray-400 uppercase ml-1">Vincular a Parceiro (Contabilidade)</label>
                                <select id="modal-cont-parceiro" class="w-full bg-[#111] border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none focus:border-blue-500">
                                    <option value="">-- Nenhum --</option>
                                    ${parceiros?.map(p => `<option value="${p.id}" ${sel(cont?.parceiro_id, p.id)}>${p.nome} (${p.categoria || 'Parceiro'})</option>`).join('')}
                                </select>
                            </div>
                        </div>
                        <p class="text-[9px] text-gray-500 italic">* Defina a qual entidade este contato pertence para garantir a rastreabilidade.</p>
                    </section>

                    <!-- Seção 2: Identidade -->
                    <section class="space-y-6">
                        <div class="flex items-center gap-2 text-blue-500">
                            <i class="ph ph-identification-card text-lg"></i>
                            <span class="text-[11px] font-black uppercase tracking-[0.2em]">Identidade e Perfil</span>
                        </div>
                        <div class="space-y-4">
                            <div class="space-y-1.5">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Nome Completo</label>
                                <input type="text" id="modal-cont-nome" value="${cont?.nome || ''}" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none focus:border-blue-500">
                            </div>
                            <div class="grid grid-cols-2 gap-4">
                                <div class="space-y-1.5">
                                    <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">E-mail</label>
                                    <input type="email" id="modal-cont-email" value="${cont?.email || ''}" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none focus:border-blue-500">
                                </div>
                                <div class="space-y-1.5">
                                    <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Telefone / WhatsApp</label>
                                    <input type="text" id="modal-cont-tel" value="${cont?.telefone || ''}" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none focus:border-blue-500">
                                </div>
                            </div>
                            <div class="grid grid-cols-2 gap-4">
                                <div class="space-y-1.5">
                                    <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Tipo de Contato</label>
                                    <select id="modal-cont-tipo" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none focus:border-blue-500">
                                        <option value="RH" ${sel(cont?.tipo_contato, 'RH')}>Recursos Humanos</option>
                                        <option value="financeiro" ${sel(cont?.tipo_contato, 'financeiro')}>Financeiro</option>
                                        <option value="responsável SST" ${sel(cont?.tipo_contato, 'responsável SST')}>Responsável SST</option>
                                        <option value="diretoria" ${sel(cont?.tipo_contato, 'diretoria')}>Diretoria</option>
                                        <option value="síndico" ${sel(cont?.tipo_contato, 'síndico')}>Síndico</option>
                                        <option value="contador" ${sel(cont?.tipo_contato, 'contador')}>Contador</option>
                                        <option value="outro" ${sel(cont?.tipo_contato, 'outro')}>Outro</option>
                                    </select>
                                </div>
                                <div class="space-y-1.5">
                                    <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Fase CRM</label>
                                    <select id="modal-cont-status" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none focus:border-blue-500">
                                        <option value="lead" ${sel(cont?.status, 'lead')}>Lead / Prospect</option>
                                        <option value="cliente" ${sel(cont?.status, 'cliente')}>Cliente Ativo</option>
                                        <option value="inativo" ${sel(cont?.status, 'inativo')}>Inativo / Perdido</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    </section>
                </div>

                <!-- Footer -->
                <div class="p-8 border-t border-white/5 flex justify-end items-center gap-4 bg-white/[0.01]">
                    <button onclick="fecharModal()" class="text-xs font-bold text-gray-400 hover:text-white transition-colors px-6 py-2">Cancelar</button>
                    <button onclick="AFAAdmin.CadastroModule.salvarContato('${id || ''}')" class="px-10 py-4 bg-blue-600 rounded-2xl text-white text-xs font-black uppercase tracking-widest hover:bg-blue-500 hover:scale-105 active:scale-95 transition-all shadow-xl shadow-blue-500/20">
                        ${botaoSalvar}
                    </button>
                </div>
            </div>
        `);
        document.body.appendChild(modal);
        setTimeout(() => {
            modal.classList.remove('opacity-0', 'pointer-events-none');
            modal.querySelector('div').classList.remove('scale-95');
        }, 10);
    },

salvarContato: async function(id) {
        const empId = document.getElementById('modal-cont-empresa')?.value || null;
        const parId = document.getElementById('modal-cont-parceiro')?.value || null;

        if (!empId && !parId) {
            return AFAAdmin.showToast('O contato deve estar vinculado a uma empresa ou parceiro.', 'error');
        }

        // Validação de entrada para evitar injeção de scripts
        const nome = document.getElementById('modal-cont-nome')?.value?.trim();
        const email = document.getElementById('modal-cont-email')?.value?.trim() || null;
        const telefone = document.getElementById('modal-cont-tel')?.value?.trim() || null;
        const tipo_contato = document.getElementById('modal-cont-tipo')?.value || null;
        const status = document.getElementById('modal-cont-status')?.value || 'lead';

        // Validação de campo obrigatório
        if (!nome) return AFAAdmin.showToast('Nome é obrigatório', 'error');

        const dados = {
            nome,
            email,
            telefone,
            tipo_contato,
            parceiro_id: parId,
            empresa_id: empId,
            status
        };

        // Validação de segurança adicional
        if (Object.values(dados).some(valor => valor && typeof valor === 'string' && /<script|javascript:|on\w+=/i.test(valor))) {
            AFAAdmin.showToast('Conteúdo inválido detectado', 'error');
            return;
        }

        let error;
        if (id) {
            ({ error } = await window.supabase.from('contatos').update(dados).eq('id', id));
        } else {
            ({ error } = await window.supabase.from('contatos').insert(dados));
        }

        if (error) {
            AFAAdmin.showToast('Erro ao salvar: ' + error.message, 'error');
        } else {
            AFAAdmin.showToast(id ? 'Contato atualizado!' : 'Contato criado!', 'success');
            this.filtrarContatos();
            this.filtrarParceiros();
        }
    }

        const dados = {
            nome: document.getElementById('modal-cont-nome')?.value,
            email: document.getElementById('modal-cont-email')?.value || null,
            telefone: document.getElementById('modal-cont-tel')?.value || null,
            tipo_contato: document.getElementById('modal-cont-tipo')?.value || null,
            parceiro_id: parId,
            empresa_id: empId,
            status: document.getElementById('modal-cont-status')?.value || 'lead'
        };

        if (!dados.nome) return AFAAdmin.showToast('Nome é obrigatório', 'error');

        let error;
        if (id) {
            ({ error } = await window.supabase.from('contatos').update(dados).eq('id', id));
        } else {
            ({ error } = await window.supabase.from('contatos').insert(dados));
        }

        if (error) {
            AFAAdmin.showToast('Erro ao salvar: ' + error.message, 'error');
        } else {
            AFAAdmin.showToast(id ? 'Contato atualizado!' : 'Contato criado!', 'success');
            this.filtrarContatos();
            fecharModal();
        }
    },

    excluirContato: async function(id) {
        if (!confirm('Tem certeza que deseja excluir este contato?')) return;
        try {
            const { error } = await window.supabase.from('contatos').delete().eq('id', id);
            if (error) throw error;
            AFAAdmin.showToast('Contato excluído', 'success');
            this.filtrarContatos();
        } catch (e) {
            AFAAdmin.showToast('Erro ao excluir: ' + e.message, 'error');
        }
    },

    abrirModalClinica: async function(id) {
        let clin = null;
        if (id) {
            const { data } = await window.supabase.from('clinicas').select('*').eq('id', id).single();
            clin = data;
        }
        
        const isNovo = !id;
        const titulo = isNovo ? 'Nova Unidade de Saúde' : 'Editar Unidade de Saúde';
        const botaoSalvar = isNovo ? 'Efetivar Clínica' : 'Salvar Alterações';
        const sel = (v, opt) => v === opt ? 'selected' : '';
        
        const modal = this.criarModal('modal-clinica', `
            <div class="bg-[#0c0c0c] border border-white/10 rounded-3xl w-full max-w-xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col scale-95 transition-transform duration-300" onclick="event.stopPropagation()">
                <!-- Header -->
                <div class="p-6 border-b border-white/5 flex justify-between items-center bg-gradient-to-r from-red-500/5 to-transparent">
                    <div class="flex items-center gap-4">
                        <div class="w-12 h-12 rounded-2xl bg-red-500/10 flex items-center justify-center text-red-500 border border-red-500/20">
                            <i class="ph-duotone ph-hospital text-3xl"></i>
                        </div>
                        <div>
                            <h3 class="text-xl font-bold text-white leading-tight">${titulo}</h3>
                            <p class="text-[10px] text-gray-500 uppercase tracking-widest font-black">Rede Credenciada e Atendimento</p>
                        </div>
                    </div>
                    <button onclick="fecharModal()" class="w-10 h-10 rounded-full hover:bg-white/5 flex items-center justify-center text-gray-400 hover:text-white transition-all"><i class="ph ph-x text-2xl"></i></button>
                </div>

                <div class="p-8 overflow-y-auto space-y-8 hide-scroll flex-1">
                    <div class="space-y-4">
                        <div class="space-y-1.5">
                            <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Nome da Unidade / Fantasia</label>
                            <input type="text" id="modal-clin-nome" value="${clin?.nome || ''}" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none focus:border-red-500">
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div class="space-y-1.5">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">CNPJ (apenas números)</label>
                                <input type="text" id="modal-clin-cnpj" value="${clin?.cnpj || ''}" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm font-mono outline-none focus:border-red-500">
                            </div>
                            <div class="space-y-1.5">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Telefone Central</label>
                                <input type="text" id="modal-clin-tel" value="${clin?.telefone || ''}" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none focus:border-red-500">
                            </div>
                        </div>
                        <div class="space-y-1.5">
                            <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Endereço Completo</label>
                            <input type="text" id="modal-clin-end" value="${clin?.endereco || ''}" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none">
                        </div>
                        <div class="space-y-1.5">
                            <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Status Operacional</label>
                            <select id="modal-clin-status" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none">
                                <option value="ativo" ${sel(clin?.status, 'ativo')}>Unidade Ativa</option>
                                <option value="inativo" ${sel(clin?.status, 'inativo')}>Unidade Suspensa</option>
                            </select>
                        </div>
                    </div>
                </div>

                <!-- Footer -->
                <div class="p-8 border-t border-white/5 flex justify-end items-center gap-4 bg-white/[0.01]">
                    <button onclick="fecharModal()" class="text-xs font-bold text-gray-400 hover:text-white transition-colors px-6 py-2">Cancelar</button>
                    <button onclick="AFAAdmin.CadastroModule.salvarClinica('${id || ''}')" class="px-10 py-4 bg-red-600 rounded-2xl text-white text-xs font-black uppercase tracking-widest hover:bg-red-500 hover:scale-105 active:scale-95 transition-all shadow-xl shadow-red-500/20">
                        ${botaoSalvar}
                    </button>
                </div>
            </div>
        `);
        document.body.appendChild(modal);
        setTimeout(() => {
            modal.classList.remove('opacity-0', 'pointer-events-none');
            modal.querySelector('div').classList.remove('scale-95');
        }, 10);
    },

    salvarClinica: async function(id) {
        const dados = {
            nome: document.getElementById('modal-clin-nome')?.value,
            cnpj: document.getElementById('modal-clin-cnpj')?.value?.replace(/\D/g, '') || null,
            telefone: document.getElementById('modal-clin-tel')?.value || null,
            endereco: document.getElementById('modal-clin-end')?.value || null,
            status: document.getElementById('modal-clin-status')?.value || 'ativo'
        };

        if (!dados.nome) return AFAAdmin.showToast('Nome é obrigatório', 'error');

        let error;
        if (id) {
            ({ error } = await window.supabase.from('clinicas').update(dados).eq('id', id));
        } else {
            ({ error } = await window.supabase.from('clinicas').insert(dados));
        }

        if (error) {
            AFAAdmin.showToast('Erro ao salvar: ' + error.message, 'error');
        } else {
            AFAAdmin.showToast(id ? 'Clínica atualizada!' : 'Clínica criada!', 'success');
            this.filtrarClinicas();
            fecharModal();
        }
    },

    excluirClinica: async function(id) {
        if (!confirm('Tem certeza que deseja excluir esta clínica?')) return;
        try {
            const { error } = await window.supabase.from('clinicas').delete().eq('id', id);
            if (error) throw error;
            AFAAdmin.showToast('Clínica excluída', 'success');
            this.filtrarClinicas();
        } catch (e) {
            AFAAdmin.showToast('Erro ao excluir: ' + e.message, 'error');
        }
    },

    abrirModalProfissional: async function(id) {
        const { data: clinicas } = await window.supabase.from('clinicas').select('id, nome').order('nome');
        
        let prof = null;
        if (id) {
            const { data } = await window.supabase.from('profissionais').select('*').eq('id', id).single();
            prof = data;
        }
        
        const isNovo = !id;
        const titulo = isNovo ? 'Novo Profissional SST' : 'Editar Profissional SST';
        const botaoSalvar = isNovo ? 'Efetivar Registro' : 'Salvar Dados';
        const sel = (v, opt) => v === opt ? 'selected' : '';
        
        const modal = this.criarModal('modal-profissional', `
            <div class="bg-[#0c0c0c] border border-white/10 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col scale-95 transition-transform duration-300" onclick="event.stopPropagation()">
                <!-- Header -->
                <div class="p-6 border-b border-white/5 flex justify-between items-center bg-gradient-to-r from-emerald-500/5 to-transparent">
                    <div class="flex items-center gap-4">
                        <div class="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 border border-emerald-500/20">
                            <i class="ph-duotone ph-stethoscope text-3xl"></i>
                        </div>
                        <div>
                            <h3 class="text-xl font-bold text-white leading-tight">${titulo}</h3>
                            <p class="text-[10px] text-gray-500 uppercase tracking-widest font-black">Corpo Técnico e Responsabilidade</p>
                        </div>
                    </div>
                    <button onclick="fecharModal()" class="w-10 h-10 rounded-full hover:bg-white/5 flex items-center justify-center text-gray-400 hover:text-white transition-all"><i class="ph ph-x text-2xl"></i></button>
                </div>

                <div class="p-8 overflow-y-auto space-y-8 hide-scroll flex-1">
                    <div class="space-y-6">
                        <div class="flex items-center gap-2 text-emerald-500">
                            <i class="ph ph-user-focus text-lg"></i>
                            <span class="text-[11px] font-black uppercase tracking-[0.2em]">Identificação Técnica</span>
                        </div>
                        
                        <div class="space-y-4">
                            <div class="space-y-1.5">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Nome Completo</label>
                                <input type="text" id="modal-prof-nome" value="${prof?.nome || ''}" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none focus:border-emerald-500">
                            </div>
                            
                            <div class="grid grid-cols-2 gap-4">
                                <div class="space-y-1.5">
                                    <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Tipo Profissional</label>
                                    <select id="modal-prof-tipo" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none">
                                        <option value="técnico de segurança" ${sel(prof?.tipo_profissional, 'técnico de segurança')}>Técnico de Segurança</option>
                                        <option value="engenheiro de segurança" ${sel(prof?.tipo_profissional, 'engenheiro de segurança')}>Engenheiro de Segurança</option>
                                        <option value="médico do trabalho" ${sel(prof?.tipo_profissional, 'médico do trabalho')}>Médico do Trabalho</option>
                                        <option value="médico examinador" ${sel(prof?.tipo_profissional, 'médico examinador')}>Médico Examinador</option>
                                        <option value="enfermeiro do trabalho" ${sel(prof?.tipo_profissional, 'enfermeiro do trabalho')}>Enfermeiro do Trabalho</option>
                                        <option value="psicólogo" ${sel(prof?.tipo_profissional, 'psicólogo')}>Psicólogo</option>
                                        <option value="outro" ${sel(prof?.tipo_profissional, 'outro')}>Outro</option>
                                    </select>
                                </div>
                                <div class="space-y-1.5">
                                    <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Vínculo com Clínica</label>
                                    <select id="modal-prof-clinica" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none">
                                        <option value="">-- Autônomo / Consultor --</option>
                                        ${clinicas?.map(c => `<option value="${c.id}" ${sel(prof?.clinica_id, c.id)}>${c.nome}</option>`).join('')}
                                    </select>
                                </div>
                            </div>

                            <div class="grid grid-cols-2 gap-4">
                                <div class="space-y-1.5">
                                    <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Conselho (CRM/CREA/MTE)</label>
                                    <input type="text" id="modal-prof-conselho" value="${prof?.conselho || ''}" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm font-mono outline-none">
                                </div>
                                <div class="space-y-1.5">
                                    <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">UF do Conselho</label>
                                    <input type="text" id="modal-prof-uf" value="${prof?.conselho_uf || ''}" maxlength="2" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none uppercase">
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Footer -->
                <div class="p-8 border-t border-white/5 flex justify-end items-center gap-4 bg-white/[0.01]">
                    <button onclick="fecharModal()" class="text-xs font-bold text-gray-400 hover:text-white transition-colors px-6 py-2">Cancelar</button>
                    <button onclick="AFAAdmin.CadastroModule.salvarProfissional('${id || ''}')" class="px-10 py-4 bg-emerald-600 rounded-2xl text-white text-xs font-black uppercase tracking-widest hover:bg-emerald-500 hover:scale-105 active:scale-95 transition-all shadow-xl shadow-emerald-500/20">
                        ${botaoSalvar}
                    </button>
                </div>
            </div>
        `);
        document.body.appendChild(modal);
        setTimeout(() => {
            modal.classList.remove('opacity-0', 'pointer-events-none');
            modal.querySelector('div').classList.remove('scale-95');
        }, 10);
    },

    salvarProfissional: async function(id) {
        const dados = {
            nome: document.getElementById('modal-prof-nome')?.value,
            tipo_profissional: document.getElementById('modal-prof-tipo')?.value,
            conselho: document.getElementById('modal-prof-conselho')?.value || null,
            numero_registro: document.getElementById('modal-prof-num-reg')?.value || null,
            uf_registro: document.getElementById('modal-prof-uf')?.value || null,
            telefone: document.getElementById('modal-prof-tel')?.value || null,
            email: document.getElementById('modal-prof-email')?.value || null,
            clinica_id: document.getElementById('modal-prof-clinica')?.value || null,
            status: document.getElementById('modal-prof-status')?.value || 'ativo'
        };

        if (!dados.nome) return AFAAdmin.showToast('Nome é obrigatório', 'error');

        let error;
        if (id) {
            ({ error } = await window.supabase.from('profissionais').update(dados).eq('id', id));
        } else {
            ({ error } = await window.supabase.from('profissionais').insert(dados));
        }

        if (error) {
            AFAAdmin.showToast('Erro ao salvar: ' + error.message, 'error');
        } else {
            AFAAdmin.showToast(id ? 'Profissional atualizado!' : 'Profissional criado!', 'success');
            this.filtrarProfissionais();
            fecharModal();
        }
    },

    excluirProfissional: async function(id) {
        if (!confirm('Tem certeza que deseja excluir este profissional?')) return;
        const { error } = await window.supabase.from('profissionais').delete().eq('id', id);
        if (error) AFAAdmin.showToast('Erro ao excluir: ' + error.message, 'error');
        else {
            AFAAdmin.showToast('Profissional excluído', 'success');
            this.filtrarProfissionais();
        }
    },

excluirParceiro: async function(id) {
        if (!confirm('Tem certeza que deseja excluir este parceiro?')) return;
        const { error } = await window.supabase.from('parceiros').delete().eq('id', id);
        if (error) {
            AFAAdmin.showToast('Erro: ' + error.message, 'error');
        } else {
            AFAAdmin.showToast('Parceiro excluído!', 'success');
            this.filtrarParceiros();
        }
    },


    // --------------------------------------------
    // FUNÇÕES MESTRE
    // --------------------------------------------
    abrirModalFuncao: async function(id) {
        let func = null;
        if (id) {
            const { data } = await window.supabase.from('funcoes').select('*').eq('id', id).single();
            func = data;
        }

        const isNovo = !id;
        const titulo = isNovo ? 'Nova Função SST' : 'Editar Função SST';
        
        const modal = this.criarModal('modal-funcao', `
            <div class="bg-[#0c0c0c] border border-white/10 rounded-3xl w-full max-w-xl shadow-2xl flex flex-col scale-95 transition-transform duration-300" onclick="event.stopPropagation()">
                <div class="p-6 border-b border-white/5 flex justify-between items-center bg-gradient-to-r from-afa-brand/5 to-transparent">
                    <div class="flex items-center gap-4">
                        <div class="w-12 h-12 rounded-2xl bg-afa-brand/10 flex items-center justify-center text-afa-brand border border-afa-brand/20">
                            <i class="ph-duotone ph-briefcase text-3xl"></i>
                        </div>
                        <div>
                            <h3 class="text-xl font-bold text-white leading-tight">${titulo}</h3>
                            <p class="text-[10px] text-gray-500 uppercase tracking-widest font-black">Catálogo de Cargos e CBO</p>
                        </div>
                    </div>
                    <button onclick="fecharModal()" class="w-10 h-10 rounded-full hover:bg-white/5 flex items-center justify-center text-gray-400 hover:text-white transition-all"><i class="ph ph-x text-2xl"></i></button>
                </div>

                <div class="p-8 space-y-6">
                    <div class="space-y-4">
                        <div class="space-y-1.5">
                            <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Nome da Função</label>
                            <input type="text" id="modal-func-nome" value="${func?.nome || ''}" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none focus:border-afa-brand">
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div class="space-y-1.5">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">CBO (Código Brasileiro de Ocupação)</label>
                                <input type="text" id="modal-func-cbo" value="${func?.cbo || ''}" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none">
                            </div>
                            <div class="space-y-1.5">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Grupo Econômico</label>
                                <input type="text" id="modal-func-grupo" value="${func?.grupo_economico || ''}" placeholder="Geral" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none">
                            </div>
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div class="space-y-1.5">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Risco eSocial (S-2240)</label>
                                <input type="text" id="modal-func-risco" value="${func?.risco_esocial || ''}" placeholder="Ausência de risco" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none">
                            </div>
                            <div class="space-y-1.5">
                                <label class="text-[10px] font-bold text-gray-500 uppercase ml-1">Periodicidade Exames (meses)</label>
                                <input type="number" id="modal-func-periodicidade" value="${func?.periodicidade_exames || '12'}" class="w-full bg-white/5 border border-white/10 px-4 py-3 rounded-2xl text-white text-sm outline-none">
                            </div>
                        </div>
                    </div>
                </div>

                <div class="p-8 border-t border-white/5 flex justify-end items-center gap-4">
                    <button onclick="fecharModal()" class="text-xs font-bold text-gray-400 hover:text-white transition-colors px-6 py-2">Cancelar</button>
                    <button onclick="AFAAdmin.CadastroModule.salvarFuncao('${id || ''}')" class="px-10 py-4 bg-afa-brand rounded-2xl text-white text-xs font-black uppercase tracking-widest hover:bg-red-500 hover:scale-105 transition-all">
                        Salvar Função
                    </button>
                </div>
            </div>
        `);
        document.body.appendChild(modal);
        setTimeout(() => {
            modal.classList.remove('opacity-0', 'pointer-events-none');
            modal.querySelector('div').classList.remove('scale-95');
        }, 10);
    },

    salvarFuncao: async function(id) {
        const dados = {
            nome: document.getElementById('modal-func-nome')?.value,
            cbo: document.getElementById('modal-func-cbo')?.value || null,
            grupo_economico: document.getElementById('modal-func-grupo')?.value || 'Geral',
            risco_esocial: document.getElementById('modal-func-risco')?.value || 'Ausência de risco',
            periodicidade_exames: parseInt(document.getElementById('modal-func-periodicidade')?.value || '12')
        };

        if (!dados.nome) return AFAAdmin.showToast('Nome é obrigatório', 'error');

        try {
            let error;
            if (id) {
                ({ error } = await window.supabase.from('funcoes').update(dados).eq('id', id));
            } else {
                ({ error } = await window.supabase.from('funcoes').insert(dados));
            }
            if (error) throw error;
            AFAAdmin.showToast('Função salva com sucesso', 'success');
            this.filtrarFuncoes();
            fecharModal();
        } catch (e) {
            AFAAdmin.showToast('Erro ao salvar: ' + e.message, 'error');
        }
    },


    criarModal: function(id, content) {
        const modal = document.createElement('div');
        modal.id = id;
        modal.className = 'fixed inset-0 z-[100] flex items-center justify-center p-4 opacity-0 transition-all duration-300 pointer-events-none bg-black/60 backdrop-blur-sm';
        modal.innerHTML = content;
        
        modal.onclick = (e) => {
            if (e.target === modal) window.fecharModal();
        };

        return modal;
    },

    // --------------------------------------------
    // IMPORTAÇÃO EMPRESAS
    // --------------------------------------------
    importarEmpresas: async function(event) {
        const file = event.target.files[0];
        if (!file) return;

        try {
            const data = await this.parseFile(file);
            
            if (!data || data.length === 0) {
                AFAAdmin.showToast('Nenhum dado encontrado no arquivo', 'error');
                return;
            }

            const primeiro = data[0];
            const colunas = Object.keys(primeiro).map(k => k.toLowerCase());
            
            const mapeamento = this.detectarMapeamento(colunas, ['nome_fantasia', 'razao_social', 'cnpj', 'email', 'telefone', 'parceiro', 'ramo_atividade']);
            
            if (!mapeamento.cnpj && !mapeamento.nome_fantasia) {
                AFAAdmin.showToast('Colunas obrigatórias não encontradas: CNPJ ou Nome Fantasia', 'error');
                return;
            }

            const { data: parceiros } = await window.supabase.from('parceiros').select('id, nome');
            const parceirosMap = {};
            parceiros?.forEach(p => { parceirosMap[p.nome.toLowerCase()] = p.id; });

            let inseridos = 0;
            let erros = 0;

            for (const row of data) {
                try {
                    const empresa = {
                        nome_fantasia: mapeamento.nome_fantasia ? this.getValue(row, mapeamento.nome_fantasia) : null,
                        razao_social: mapeamento.razao_social ? this.getValue(row, mapeamento.razao_social) : null,
                        cnpj: mapeamento.cnpj ? this.getValue(row, mapeamento.cnpj)?.replace(/\D/g, '') : null,
                        email: mapeamento.email ? this.getValue(row, mapeamento.email) : null,
                        telefone: mapeamento.telefone ? this.getValue(row, mapeamento.telefone) : null,
                        ramo_atividade: mapeamento.ramo_atividade ? this.getValue(row, mapeamento.ramo_atividade) : null,
                        status: 'ativo'
                    };

                    if (mapeamento.parceiro) {
                        const nomeParc = this.getValue(row, mapeamento.parceiro)?.toLowerCase();
                        if (nomeParc && parceirosMap[nomeParc]) {
                            empresa.parceiro_id = parceirosMap[nomeParc];
                        }
                    }

                    if (!empresa.cnpj && !empresa.nome_fantasia) continue;

                    const { error } = await window.supabase.from('empresas').insert(empresa);
                    if (!error) inseridos++;
                    else erros++;
                } catch (e) {
                    erros++;
                }
            }

            AFAAdmin.showToast(`Importação concluída: ${inseridos} empresas inseridas, ${erros} erros`, erros > 0 ? 'info' : 'success');
            this.filtrarEmpresas();
        } catch (err) {
            AFAAdmin.showToast('Erro ao processar arquivo: ' + err.message, 'error');
        }
        
        event.target.value = '';
    },

    // --------------------------------------------
    // IMPORTAÇÃO TRABALHADORES
    // --------------------------------------------
    importarTrabalhadores: async function(event) {
        const file = event.target.files[0];
        if (!file) return;

        try {
            const data = await this.parseFile(file);
            
            if (!data || data.length === 0) {
                AFAAdmin.showToast('Nenhum dado encontrado no arquivo', 'error');
                return;
            }

            const primeiro = data[0];
            const colunas = Object.keys(primeiro).map(k => k.toLowerCase());
            
            const mapeamento = this.detectarMapeamento(colunas, ['nome', 'cpf', 'empresa', 'cargo', 'setor', 'data_admissao', 'data_demissao', 'sexo']);
            
            if (!mapeamento.cpf && !mapeamento.nome) {
                AFAAdmin.showToast('Colunas obrigatórias não encontradas: CPF ou Nome', 'error');
                return;
            }

            const { data: empresas } = await window.supabase.from('empresas').select('id, nome_fantasia, cnpj');
            const empresasMap = {};
            empresas?.forEach(e => {
                empresasMap[e.nome_fantasia?.toLowerCase()] = e.id;
                empresasMap[e.cnpj?.replace(/\D/g, '')] = e.id;
            });

            let inseridos = 0;
            let erros = 0;

            for (const row of data) {
                try {
                    let empresa_id = null;
                    if (mapeamento.empresa) {
                        const valEmpresa = this.getValue(row, mapeamento.empresa)?.toLowerCase();
                        empresa_id = empresasMap[valEmpresa] || empresasMap[valEmpresa?.replace(/\D/g, '')];
                    }

                    const trab = {
                        nome: mapeamento.nome ? this.getValue(row, mapeamento.nome) : null,
                        cpf: mapeamento.cpf ? this.getValue(row, mapeamento.cpf)?.replace(/\D/g, '') : null,
                        empresa_id: empresa_id,
                        cargo: mapeamento.cargo ? this.getValue(row, mapeamento.cargo) : null,
                        setor: mapeamento.setor ? this.getValue(row, mapeamento.setor) : null,
                        data_admissao: mapeamento.data_admissao ? this.formatDateFromExcel(this.getValue(row, mapeamento.data_admissao)) : null,
                        data_demissao: mapeamento.data_demissao ? this.formatDateFromExcel(this.getValue(row, mapeamento.data_demissao)) : null,
                        sexo_biologico: mapeamento.sexo ? this.getValue(row, mapeamento.sexo)?.toLowerCase().includes('fem') ? 'feminino' : 'masculino' : null,
                        status_vinculo: mapeamento.data_demissao && this.getValue(row, mapeamento.data_demissao) ? 'desligado' : 'ativo'
                    };

                    if (!trab.cpf && !trab.nome) continue;

                    const { error } = await window.supabase.from('trabalhadores').insert(trab);
                    if (!error) inseridos++;
                    else erros++;
                } catch (e) {
                    erros++;
                }
            }

            AFAAdmin.showToast(`Importação concluída: ${inseridos} trabalhadores inseridos, ${erros} erros`, erros > 0 ? 'info' : 'success');
            this.filtrarTrabalhadores();
        } catch (err) {
            AFAAdmin.showToast('Erro ao processar arquivo: ' + err.message, 'error');
        }
        
        event.target.value = '';
    },

    // --------------------------------------------
    // HELPER FUNCTIONS
    // --------------------------------------------
    parseFile: async function(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = e.target.result;
                    let rows;
                    if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
                        const workbook = XLSX.read(data, { type: 'binary' });
                        const sheetName = workbook.SheetNames[0];
                        rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
                    } else {
                        const text = new TextDecoder('utf-8').decode(data);
                        const csvRows = text.split(/\r?\n/).filter(r => r.trim());
                        const headers = csvRows[0].split(/[,;]/).map(h => h.trim().replace(/"/g, ''));
                        rows = csvRows.slice(1).map(row => {
                            const values = row.split(/[,;]/).map(v => v.trim().replace(/"/g, ''));
                            const obj = {};
                            headers.forEach((h, i) => { obj[h] = values[i] || ''; });
                            return obj;
                        });
                    }
                    resolve(rows);
                } catch (err) {
                    reject(err);
                }
            };
            reader.onerror = reject;
            reader.readAsBinaryString(file);
        });
    },

    detectarMapeamento: function(colunas, campos) {
        const map = {};
        campos.forEach(campo => {
            const found = colunas.find(col => col.includes(campo) || campo.includes(col));
            if (found) map[campo] = found;
        });
        return map;
    },

    getValue: function(row, key) {
        if (!key) return null;
        const val = row[key] || row[key.toLowerCase()] || row[key.toUpperCase()];
        return val !== undefined ? String(val).trim() : null;
    },

    formatDateFromExcel: function(val) {
        if (!val) return null;
        if (val instanceof Date) return val.toISOString().split('T')[0];
        if (typeof val === 'number') {
            const date = new Date((val - 25569) * 86400 * 1000);
            return date.toISOString().split('T')[0];
        }
        const d = new Date(val);
        return isNaN(d) ? null : d.toISOString().split('T')[0];
    },

    renderEmptyState: function(tabName) {
        return `<tr><td colspan="10" class="p-12 text-center">
            <div class="flex flex-col items-center justify-center opacity-40">
                <i class="ph ph-folder-open text-5xl mb-3"></i>
                <p class="text-sm font-medium">Nenhum registro de ${tabName} encontrado</p>
                <p class="text-[10px] uppercase tracking-widest mt-1">Refine seus filtros ou adicione um novo</p>
            </div>
        </td></tr>`;
    },

    renderErrorState: function() {
        return `<tr><td colspan="10" class="p-12 text-center text-red-500">
            <div class="flex flex-col items-center justify-center">
                <i class="ph ph-warning-circle text-5xl mb-3"></i>
                <p class="text-sm font-bold">Erro ao carregar dados</p>
                <p class="text-[10px] uppercase tracking-widest mt-1">Verifique o console ou tente novamente</p>
            </div>
        </td></tr>`;
    },

    abrirWhatsApp: function(numero) {
        if (!numero) return;
        const clean = numero.replace(/\D/g, '');
        window.open(`https://wa.me/55${clean}`, '_blank');
    }
};

// Global functions for window onclick
window.showTabCadastro = function(tabId, button) {
    if (AFAAdmin.CadastroModule) {
        AFAAdmin.CadastroModule.showTab(tabId, button);
    }
};

window.fecharModal = function() {
    document.querySelectorAll('[id^="modal-"]').forEach(m => {
        m.classList.add('hidden');
        setTimeout(() => m.remove(), 300);
    });
};

window.filtrarEmpresas = function() {
    if (AFAAdmin.CadastroModule) AFAAdmin.CadastroModule.filtrarEmpresas();
};

window.filtrarTrabalhadores = function() {
    if (AFAAdmin.CadastroModule) AFAAdmin.CadastroModule.filtrarTrabalhadores();
};

window.filtrarContatos = function() {
    if (AFAAdmin.CadastroModule) AFAAdmin.CadastroModule.filtrarContatos();
};

window.filtrarClinicas = function() {
    if (AFAAdmin.CadastroModule) AFAAdmin.CadastroModule.filtrarClinicas();
};

window.filtrarProfissionais = function() {
    if (AFAAdmin.CadastroModule) AFAAdmin.CadastroModule.filtrarProfissionais();
};

window.filtrarParceiros = function() {
    if (AFAAdmin.CadastroModule) AFAAdmin.CadastroModule.filtrarParceiros();
};

window.importarEmpresas = function(evt) {
    if (AFAAdmin.CadastroModule) AFAAdmin.CadastroModule.importarEmpresas(evt);
};

window.importarTrabalhadores = function(evt) {
    if (AFAAdmin.CadastroModule) AFAAdmin.CadastroModule.importarTrabalhadores(evt);
};

// Export
if (!window.AFAAdmin) window.AFAAdmin = AFAAdmin;
