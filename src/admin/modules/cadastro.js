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
        this.setupEventListeners();
        await this.loadInitialData();
        this.initialized = true;
        console.log('[CadastroModule] Inicializado');
    },

    refresh: async function() {
        console.log('[CadastroModule] Refresh...');
        await this.loadInitialData();
    },

    loadInitialData: async function() {
        console.log('[CadastroModule] Carregando dados...');
        await Promise.all([
            this.filtrarEmpresas(),
            this.filtrarTrabalhadores(),
            this.filtrarContatos(),
            this.filtrarClinicas(),
            this.filtrarProfissionais(),
            this.carregarParceiros()
        ]);
        console.log('[CadastroModule] Dados OK!');
    },

    refresh: async function() {
        console.log('[CadastroModule] Refresh llamado...');
        await this.loadInitialData();
    },

    // --------------------------------------------
    // NAVEGAÇÃO DE TABS
    // --------------------------------------------
    showTab: function(tabId, button) {
        const tabs = ['empresas', 'trabalhadores', 'parceiros', 'contatos', 'clinicas', 'profissionais'];
        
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
    },

    setupEventListeners: function() {
        // Enter key listeners for search inputs
        const searchInputs = [
            'filtro-empresa-nome',
            'filtro-trab-nome',
            'filtro-contato-nome',
            'filtro-clinicas-nome',
            'filtro-profissionais-nome'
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

    loadInitialData: async function() {
        console.log('[CadastroModule] Carregando dados iniciais...');
        await this.filtrarEmpresas();
        await this.filtrarTrabalhadores();
        await this.filtrarContatos();
        await this.filtrarClinicas();
        await this.filtrarProfissionais();
        await this.carregarParceiros();
        console.log('[CadastroModule] Dados carregados!');
    },

    // --------------------------------------------
    // EMPRESAS
    // --------------------------------------------
    filtrarEmpresas: async function() {
        console.log('>>> Filtrando Empresas...');
        
        const nomeBusca = document.getElementById('filtro-empresa-nome')?.value?.toLowerCase() || '';
        const parId = document.getElementById('filtro-empresa-parceiro')?.value;
        const status = document.getElementById('filtro-empresa-status')?.value;

        // Buscar empresas
        let query = window.supabase.from('empresas').select('*', { count: 'exact' }).order('nome_fantasia');
        
        if (parId) query = query.eq('parceiro_id', parId);
        if (status) query = query.eq('status', status);
        
        const { data: empresasRaw, count, error } = await query;
        console.log('>>> Empresas raw:', empresasRaw, 'count:', count, 'error:', error);
        
        if (error) {
            console.error('Erro ao buscar empresas:', error);
            return;
        }
        
        // Buscar parceiros para exibir nomes
        let parceirosMap = {};
        const { data: parceiros } = await window.supabase.from('parceiros').select('id, nome');
        if (parceiros) {
            parceiros.forEach(p => parceirosMap[p.id] = p.nome);
        }
        
        // Adicionar nome do parceiro aos dados e filtrar por nome
        let empresas = (empresasRaw || []).map(e => ({
            ...e,
            parceiro_nome: parceirosMap[e.parceiro_id] || '-'
        }));
        
        // Filtrar por nome/CNPJ após buscar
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
    },

    renderEmpresaRow: function(e) {
        return `<tr class="hover:bg-gray-50 transition-colors group cursor-pointer" onclick="AFAAdmin.CadastroModule.abrirModalEmpresa('${e.id}')">
            <td class="p-4">
                <div class="flex items-center gap-3">
                    ${AFAAdmin.getAvatar(e.nome_fantasia, 'company')}
                    <div>
                        <p class="text-gray-800 font-bold text-xs">${e.nome_fantasia || '-'}</p>
                        <p class="text-[10px] text-gray-500 mt-0.5">ID: ${e.id.substring(0,6)}...</p>
                    </div>
                </div>
            </td>
            <td class="p-4 text-gray-600 font-mono text-xs">${this.formatCNPJ(e.cnpj)}</td>
            <td class="p-4 text-gray-700 text-xs flex items-center gap-1">
                <i class="ph ph-handshake text-gray-400"></i> ${e.parceiro_nome || '-'}
            </td>
            <td class="p-4">${AFAAdmin.getBadge(e.status_esocial || 'ativo')}</td>
            <td class="p-4 text-right" onclick="event.stopPropagation()">
                <button onclick="AFAAdmin.editarEmpresa('${e.id}')" class="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors mr-1" title="Editar">
                    <i class="ph ph-pencil-simple text-lg"></i>
                </button>
                <button onclick="AFAAdmin.excluirEmpresa('${e.id}')" class="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors" title="Excluir">
                    <i class="ph ph-trash text-lg"></i>
                </button>
            </td>
        </tr>`;
    },

    // --------------------------------------------
    // TRABALHADORES
    // --------------------------------------------
    filtrarTrabalhadores: async function() {
        console.log('>>> Filtrando Trabalhadores...');
        const empId = document.getElementById('filtro-trab-empresa')?.value;
        const status = document.getElementById('filtro-trab-status')?.value;
        const nomeBusca = document.getElementById('filtro-trab-nome')?.value?.toLowerCase() || '';

        let query = window.supabase.from('trabalhadores').select('*', { count: 'exact' }).order('nome');
        
        if (empId) query = query.eq('empresa_id', empId);
        if (status) query = query.eq('status_vinculo', status);
        
        const { data: trabRaw, count, error } = await query;
        console.log('>>> Trabalhadores raw:', trabRaw, 'count:', count, 'error:', error);
        
        if (error) {
            console.error('Erro ao buscar trabalhadores:', error);
            return;
        }
        
        // Buscar empresas para exibir nomes
        let empresasMap = {};
        const { data: empresas } = await window.supabase.from('empresas').select('id, nome_fantasia');
        if (empresas) {
            empresas.forEach(e => empresasMap[e.id] = e.nome_fantasia);
        }
        
        // Processar trabalhadores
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
    },

    renderTrabalhadorRow: function(t) {
        return `<tr class="hover:bg-gray-50 transition-colors group cursor-pointer" onclick="AFAAdmin.CadastroModule.abrirModalTrabalhador('${t.id}')">
            <td class="p-4">
                <div class="flex items-center gap-3">
                    ${AFAAdmin.getAvatar(t.nome, 'person')}
                    <div>
                        <p class="text-gray-800 font-bold text-xs">${t.nome || '-'}</p>
                        <p class="text-[10px] text-gray-500 mt-0.5">${this.getSexoLabel(t.sexo_biologico)}</p>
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
                <button onclick="AFAAdmin.editarTrabalhador('${t.id}')" class="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors mr-1" title="Editar">
                    <i class="ph ph-pencil-simple text-lg"></i>
                </button>
                <button onclick="AFAAdmin.excluirTrabalhador('${t.id}')" class="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors" title="Excluir">
                    <i class="ph ph-trash text-lg"></i>
                </button>
            </td>
        </tr>`;
    },

    // --------------------------------------------
    // PARCEIROS
    // --------------------------------------------
    carregarParceiros: async function() {
        const { data: parceiros } = await window.supabase.from('parceiros').select('*').order('nome');

        // Tenta preencher a tabela (novo HTML)
        const tbody = document.getElementById('tbody-parceiros');
        if (tbody && parceiros) {
            tbody.innerHTML = parceiros.map(p => this.renderParceiroRow(p)).join('');
        }

        // Compatibilidade com grid antigo (caso ainda exista)
        const listaP = document.getElementById('lista-parceiros');
        if (listaP && parceiros) {
            listaP.innerHTML = parceiros.map(p => this.renderParceiroCard(p)).join('');
        }
    },

    renderParceiroRow: function(p) {
        return `<tr class="hover:bg-gray-50 transition-colors cursor-pointer" onclick="AFAAdmin.CadastroModule.abrirModalParceiro('${p.id}')">
            <td class="p-4 font-bold text-gray-800 text-xs">${p.nome || '-'}</td>
            <td class="p-4 text-gray-500 text-xs">${p.email || '-'}</td>
            <td class="p-4 text-gray-600 font-mono text-xs">${p.cnpj || '-'}</td>
            <td class="p-4">${AFAAdmin.getBadge(p.status || 'ativo')}</td>
            <td class="p-4 text-right">
                <button onclick="event.stopPropagation();AFAAdmin.CadastroModule.abrirModalParceiro('${p.id}')" class="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors" title="Editar">
                    <i class="ph ph-pencil-simple text-lg"></i>
                </button>
            </td>
        </tr>`;
    },

    renderParceiroCard: function(p) {
        return `<div class="bg-[#111] border border-afa-border p-5 rounded-xl hover:border-afa-red hover:shadow-lg hover:shadow-red-900/10 cursor-pointer transition-all group relative" onclick="AFAAdmin.CadastroModule.abrirModalParceiro('${p.id}')">
            <div class="absolute top-4 right-4 text-afa-text group-hover:text-white">
                <i class="ph ph-dots-three text-xl"></i>
            </div>
            <div class="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white mb-4">
                <i class="ph ph-handshake text-xl"></i>
            </div>
            <p class="text-white font-bold text-sm mb-1">${p.nome || '-'}</p>
            <p class="text-afa-text text-[11px] truncate flex items-center gap-1">
                <i class="ph ph-envelope-simple"></i> ${p.email || 'Sem email'}
            </p>
        </div>`;
    },

    // --------------------------------------------
    // CONTATOS
    // --------------------------------------------
    filtrarContatos: async function() {
        const nomeBusca = document.getElementById('filtro-contato-nome')?.value?.toLowerCase() || '';
        const parId = document.getElementById('filtro-contato-parceiro')?.value;
        const status = document.getElementById('filtro-contato-status')?.value;
        
        // Buscar contatos sem join
        let query = window.supabase.from('contatos').select('*');
        
        if (parId) query = query.eq('parceiro_id', parId);
        if (status) query = query.eq('status', status);
        
        const { data: contatosRaw, error } = await query;
        
        if (error) {
            console.error('Erro buscar contatos:', error);
            return;
        }
        
        // Buscar empresas para exibir nomes
        let empresasMap = {};
        const { data: empresas } = await window.supabase.from('empresas').select('id, nome_fantasia');
        if (empresas) {
            empresas.forEach(e => empresasMap[e.id] = e.nome_fantasia);
        }
        
        // Adicionar nome da empresa aos dados
        let contatos = (contatosRaw || []).map(c => ({
            ...c,
            empresa_nome: empresasMap[c.empresa_id] || '-'
        }));

        if (nomeBusca) {
            contatos = contatos.filter(c => 
                (c.nome || '').toLowerCase().includes(nomeBusca) || 
                (c.email || '').toLowerCase().includes(nomeBusca)
            );
        }

        const tbody = document.getElementById('tbody-contatos');
        if (tbody && contatos) {
            tbody.innerHTML = contatos.map(c => this.renderContatoRow(c)).join('');
        }
    },

    renderContatoRow: function(c) {
        return `<tr class="hover:bg-gray-50 transition-colors cursor-pointer" onclick="AFAAdmin.CadastroModule.abrirModalContato('${c.id}')">
            <td class="p-4 text-gray-800 font-bold text-xs">
                <div class="flex items-center gap-2">
                    <i class="ph ph-user-circle text-xl text-gray-400"></i> ${c.nome || '-'}
                </div>
            </td>
            <td class="p-4 text-gray-600 text-xs">${c.email || '-'}</td>
            <td class="p-4 text-gray-600 text-xs">${c.empresa_nome || '-'}</td>
            <td class="p-4">${AFAAdmin.getBadge(c.status || 'ativo')}</td>
            <td class="p-4 text-right">
                <button onclick="event.stopPropagation();AFAAdmin.CadastroModule.abrirModalContato('${c.id}')" class="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors" title="Editar">
                    <i class="ph ph-pencil-simple text-lg"></i>
                </button>
            </td>
        </tr>`;
    },

    // --------------------------------------------
    // CLÍNICAS
    // --------------------------------------------
    filtrarClinicas: async function() {
        const nomeBusca = document.getElementById('filtro-clinicas-nome')?.value?.toLowerCase() || '';
        const status = document.getElementById('filtro-clinicas-status')?.value;
        
        const { data: clinicasRaw } = await window.supabase.from('clinicas').select('*').order('nome');
        
        // FIX: let mutável e .filter() atribuído corretamente
        let clinicas = clinicasRaw || [];
        if (nomeBusca) clinicas = clinicas.filter(c => (c.nome || '').toLowerCase().includes(nomeBusca));
        if (status) clinicas = clinicas.filter(c => c.status === status);

        const tbody = document.getElementById('tbody-clinicas');
        if (tbody) {
            tbody.innerHTML = clinicas.map(c => this.renderClinicaRow(c)).join('');
        }
    },

renderClinicaRow: function(c) {
        return `<tr class="hover:bg-gray-50 transition-colors cursor-pointer" onclick="AFAAdmin.CadastroModule.abrirModalClinica('${c.id}')">
            <td class="p-4 text-gray-800 font-bold text-xs">
                <div class="flex items-center gap-2">
                    <i class="ph ph-first-aid-kit text-xl text-gray-400"></i> ${c.nome || '-'}
                </div>
            </td>
            <td class="p-4 text-gray-600 font-mono text-xs">${this.formatCNPJ(c.cnpj)}</td>
            <td class="p-4 text-gray-600 font-mono text-xs">${c.telefone || '-'}</td>
            <td class="p-4">${AFAAdmin.getBadge(c.status || 'ativo')}</td>
            <td class="p-4 text-right">
                <button onclick="event.stopPropagation();AFAAdmin.CadastroModule.abrirModalClinica('${c.id}')" class="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors" title="Editar">
                    <i class="ph ph-pencil-simple text-lg"></i>
                </button>
            </td>
        </tr>`;
    },

    // --------------------------------------------
    // PROFISSIONAIS
    // --------------------------------------------
    filtrarProfissionais: async function() {
        const nomeBusca = document.getElementById('filtro-profissionais-nome')?.value?.toLowerCase() || '';
        const tipo = document.getElementById('filtro-profissionais-tipo')?.value;
        
        const { data: profissionaisRaw, error } = await window.supabase.from('profissionais').select('*').order('nome');
        
        if (error) {
            console.error('Erro buscar profissionais:', error);
            return;
        }
        
        // Buscar clínicas para exibir nomes
        let clinicasMap = {};
        const { data: clinicas } = await window.supabase.from('clinicas').select('id, nome');
        if (clinicas) {
            clinicas.forEach(c => clinicasMap[c.id] = c.nome);
        }
        
        // Adicionar nome da clínica aos dados
        let profissionais = (profissionaisRaw || []).map(p => ({
            ...p,
            clinica_nome: clinicasMap[p.clinica_id] || '-'
        }));
        
        if (nomeBusca) profissionais = profissionais.filter(p => (p.nome || '').toLowerCase().includes(nomeBusca));
        if (tipo) profissionais = profissionais.filter(p => p.tipo === tipo);

        const tbody = document.getElementById('tbody-profissionais');
        if (tbody) {
            tbody.innerHTML = profissionais.map(p => this.renderProfissionalRow(p)).join('');
        }
    },

renderProfissionalRow: function(p) {
        return `<tr class="hover:bg-gray-50 transition-colors cursor-pointer" onclick="AFAAdmin.CadastroModule.abrirModalProfissional('${p.id}')">
            <td class="p-4 text-gray-800 font-bold text-xs">
                <div class="flex items-center gap-2">
                    <i class="ph ph-stethoscope text-xl text-gray-400"></i> ${p.nome || '-'}
                </div>
            </td>
            <td class="p-4 text-gray-600 uppercase">
                <span class="bg-gray-100 px-2 py-1 rounded text-[10px]">${p.tipo || '-'}</span>
            </td>
            <td class="p-4 text-gray-600 text-xs">${p.registro || '-'}</td>
            <td class="p-4 text-gray-600 text-xs">${p.clinica_nome || '-'}</td>
            <td class="p-4 text-right">
                <button onclick="event.stopPropagation();AFAAdmin.CadastroModule.abrirModalProfissional('${p.id}')" class="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors" title="Editar">
                    <i class="ph ph-pencil-simple text-lg"></i>
                </button>
            </td>
        </tr>`;
    },

    // --------------------------------------------
    // HELPERS
    // --------------------------------------------
    applyFilter: function(tab) {
        switch(tab) {
            case 'empresas': this.filtrarEmpresas(); break;
            case 'trabalhadores': this.filtrarTrabalhadores(); break;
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
            empresas: '<i class="ph ph-buildings text-4xl mb-3 opacity-20"></i>',
            trabalhadores: '<i class="ph ph-users-three text-4xl mb-3 opacity-20"></i>'
        };
        const msgs = {
            empresas: 'Nenhuma empresa localizada com os filtros atuais.',
            trabalhadores: 'Nenhum trabalhador localizado.'
        };
        return `<tr><td colspan="7" class="p-16 text-center text-afa-text">
            <div class="flex flex-col items-center">${icons[type] || ''}${msgs[type] || 'Nenhum registro encontrado.'}</div>
        </td></tr>`;
    },

    // --------------------------------------------
    // MODAIS (Professional Edition)
    // --------------------------------------------
    abrirModalEmpresa: async function(id) {
        const { data: parceiros } = await window.supabase.from('parceiros').select('id, nome').order('nome');
        
        let emp = null;
        if (id) {
            const result = await window.supabase.from('empresas').select('*').eq('id', id).single();
            emp = result.data;
        }
        
        const isNovo = !id;
        const titulo = isNovo ? 'Nova Empresa' : 'Editar Empresa';
        const botaoSalvar = isNovo ? 'Criar Empresa' : 'Salvar';
        
        const modal = this.criarModal('modal-empresa', `
            <div class="bg-afa-card border border-afa-border rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl">
                <div class="p-6 border-b border-afa-border flex justify-between items-center bg-white/[0.02]">
                    <h3 class="text-xl font-bold text-white">${titulo}</h3>
                    <button onclick="fecharModal()" class="text-afa-text hover:text-white"><i class="ph ph-x text-2xl"></i></button>
                </div>
                <div class="p-6 overflow-y-auto max-h-[calc(90vh-140px)] space-y-4">
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <label class="block text-xs font-bold text-afa-text mb-2">Nome Fantasia</label>
                            <input type="text" id="modal-emp-nome" value="${emp?.nome_fantasia || ''}" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-afa-text mb-2">Razão Social</label>
                            <input type="text" id="modal-emp-razao" value="${emp?.razao_social || ''}" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                        </div>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">CNPJ</label>
                        <input type="text" id="modal-emp-cnpj" value="${emp?.cnpj || ''}" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none font-mono">
                    </div>
<div class="grid grid-cols-2 gap-4">
                        <div>
                            <label class="block text-xs font-bold text-afa-text mb-2">Cargo</label>
                            <input type="text" id="modal-trab-cargo" value="${trab?.cargo || ''}" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-afa-text mb-2">Função</label>
                            <input type="text" id="modal-trab-funcao" value="${trab?.funcao || ''}" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none" placeholder="Função/CBO">
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <label class="block text-xs font-bold text-afa-text mb-2">Setor</label>
                            <input type="text" id="modal-trab-setor" value="${trab?.setor || ''}" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-afa-text mb-2">Situação</label>
                            <select id="modal-trab-situacao" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                                <option value="ativo" ${!trab?.situacao || trab?.situacao === 'ativo' ? 'selected' : ''}>Ativo</option>
                                <option value="desligado" ${trab?.situacao === 'desligado' ? 'selected' : ''}>Desligado</option>
                                <option value="ferias" ${trab?.situacao === 'ferias' ? 'selected' : ''}>Férias</option>
                                <option value="afastado" ${trab?.situacao === 'afastado' ? 'selected' : ''}>Afastado</option>
                                <option value="licenca" ${trab?.situacao === 'licenca' ? 'selected' : ''}>Licença</option>
                            </select>
                        </div>
                    </div>
                        <div>
                            <label class="block text-xs font-bold text-afa-text mb-2">Telefone</label>
                            <input type="text" id="modal-emp-tel" value="${emp?.telefone || ''}" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                        </div>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">Parceiro</label>
                        <select id="modal-emp-parceiro" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                            <option value="">Selecione...</option>
                            ${parceiros?.map(p => `<option value="${p.id}" ${p.id === emp?.parceiro_id ? 'selected' : ''}>${p.nome}</option>`).join('') || ''}
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">Ramo de Atividade</label>
                        <input type="text" id="modal-emp-ramo" value="${emp?.ramo_atividade || ''}" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                    </div>
                    ${!isNovo ? `
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">Status</label>
                        <select id="modal-emp-status" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                            <option value="ativo" ${emp?.status === 'ativo' ? 'selected' : ''}>Ativo</option>
                            <option value="inativo" ${emp?.status === 'inativo' ? 'selected' : ''}>Inativo</option>
                        </select>
                    </div>
                    ` : ''}
                </div>
                <div class="p-6 border-t border-afa-border flex justify-end gap-3">
                    <button onclick="fecharModal()" class="px-6 py-3 rounded-xl text-white text-sm font-bold hover:bg-white/5 transition-colors">Cancelar</button>
                    <button onclick="AFAAdmin.CadastroModule.salvarEmpresa('${id || ''}')" class="px-6 py-3 bg-emerald-600 rounded-xl text-white text-sm font-bold hover:bg-emerald-700 transition-colors">${botaoSalvar}</button>
                </div>
            </div>
        `);
        document.body.appendChild(modal);
        setTimeout(() => modal.classList.remove('hidden'), 10);
    },

    salvarEmpresa: async function(id) {
        const dados = {
            nome_fantasia: document.getElementById('modal-emp-nome')?.value,
            razao_social: document.getElementById('modal-emp-razao')?.value,
            cnpj: document.getElementById('modal-emp-cnpj')?.value,
            email: document.getElementById('modal-emp-email')?.value || null,
            telefone: document.getElementById('modal-emp-tel')?.value || null,
            parceiro_id: document.getElementById('modal-emp-parceiro')?.value || null,
            ramo_atividade: document.getElementById('modal-emp-ramo')?.value || null,
            status: document.getElementById('modal-emp-status')?.value || 'ativo'
        };

        if (!dados.nome_fantasia || !dados.cnpj) {
            AFAAdmin.showToast('Preencha nome e CNPJ', 'error');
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

    abrirModalTrabalhador: async function(id) {
        const { data: empresas } = await window.supabase.from('empresas').select('id, nome_fantasia').order('nome_fantasia');
        
        let trab = null;
        if (id) {
            const result = await window.supabase.from('trabalhadores').select('*, empresas(nome_fantasia)').eq('id', id).single();
            trab = result.data;
        }
        
        const isNovo = !id;
        const titulo = isNovo ? 'Novo Trabalhador' : 'Editar Trabalhador';
        const botaoSalvar = isNovo ? 'Criar Trabalhador' : 'Salvar';
        
        const optsEmp = empresas?.map(e => `<option value="${e.id}" ${e.id === trab?.empresa_id ? 'selected' : ''}>${e.nome_fantasia}</option>`).join('') || '';

        const modal = this.criarModal('modal-trabalhador', `
            <div class="bg-afa-card border border-afa-border rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl">
                <div class="p-6 border-b border-afa-border flex justify-between items-center bg-white/[0.02]">
                    <h3 class="text-xl font-bold text-white">${titulo}</h3>
                    <button onclick="fecharModal()" class="text-afa-text hover:text-white"><i class="ph ph-x text-2xl"></i></button>
                </div>
                <div class="p-6 overflow-y-auto max-h-[calc(90vh-140px)] space-y-4">
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <label class="block text-xs font-bold text-afa-text mb-2">Nome Completo</label>
                            <input type="text" id="modal-trab-nome" value="${trab?.nome || ''}" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-afa-text mb-2">CPF</label>
                            <input type="text" id="modal-trab-cpf" value="${this.formatCPF(trab?.cpf)}" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none font-mono">
                        </div>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">Empresa</label>
                        <select id="modal-trab-empresa" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                            <option value="">Selecione...</option>
                            ${optsEmp}
                        </select>
                    </div>
<div class="grid grid-cols-2 gap-4">
                        <div>
                            <label class="block text-xs font-bold text-afa-text mb-2">CPF</label>
                            <input type="text" id="modal-trab-cpf" value="${this.formatCPF(trab?.cpf)}" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none font-mono">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-afa-text mb-2">Matrícula eSocial *</label>
                            <input type="text" id="modal-trab-matricula" value="${trab?.matricula_esocial || ''}" required class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none font-mono" placeholder="ID no eSocial">
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <label class="block text-xs font-bold text-afa-text mb-2">Data Nascimento</label>
                            <input type="date" id="modal-trab-nascimento" value="${trab?.data_nascimento || ''}" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-afa-text mb-2">Sexo</label>
                            <select id="modal-trab-sexo" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                                <option value="">Selecione...</option>
                                <option value="M" ${trab?.sexo === 'M' || trab?.sexo_biologico === 'masculino' ? 'selected' : ''}>Masculino</option>
                                <option value="F" ${trab?.sexo === 'F' || trab?.sexo_biologico === 'feminino' ? 'selected' : ''}>Feminino</option>
                                <option value="O" ${trab?.sexo === 'O' ? 'selected' : ''}>Outro</option>
                            </select>
                        </div>
                    </div>
                        <div>
                            <label class="block text-xs font-bold text-afa-text mb-2">Setor</label>
                            <input type="text" id="modal-trab-setor" value="${trab?.setor || ''}" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <label class="block text-xs font-bold text-afa-text mb-2">Data Admissão</label>
                            <input type="date" id="modal-trab-admissao" value="${trab?.data_admissao || ''}" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-afa-text mb-2">Data Demissão</label>
                            <input type="date" id="modal-trab-demissao" value="${trab?.data_demissao || ''}" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <label class="block text-xs font-bold text-afa-text mb-2">Sexo Biológico</label>
                            <select id="modal-trab-sexo" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                                <option value="">Selecione...</option>
                                <option value="masculino" ${trab?.sexo_biologico === 'masculino' ? 'selected' : ''}>Masculino</option>
                                <option value="feminino" ${trab?.sexo_biologico === 'feminino' ? 'selected' : ''}>Feminino</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-afa-text mb-2">Status</label>
                            <select id="modal-trab-status" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                                <option value="ativo" ${trab?.status_vinculo === 'ativo' ? 'selected' : ''}>Ativo</option>
                                <option value="inativo" ${trab?.status_vinculo === 'inativo' ? 'selected' : ''}>Inativo</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="p-6 border-t border-afa-border flex justify-end gap-3">
                    <button onclick="fecharModal()" class="px-6 py-3 rounded-xl text-white text-sm font-bold hover:bg-white/5 transition-colors">Cancelar</button>
                    <button onclick="AFAAdmin.CadastroModule.salvarTrabalhador('${id || ''}')" class="px-6 py-3 bg-emerald-600 rounded-xl text-white text-sm font-bold hover:bg-emerald-700 transition-colors">${botaoSalvar}</button>
                </div>
            </div>
        `);
        document.body.appendChild(modal);
        setTimeout(() => modal.classList.remove('hidden'), 10);
    },

    salvarTrabalhador: async function(id) {
        const dados = {
            nome: document.getElementById('modal-trab-nome')?.value,
            cpf: document.getElementById('modal-trab-cpf')?.value.replace(/\D/g, ''),
            empresa_id: document.getElementById('modal-trab-empresa')?.value,
            matricula_esocial: document.getElementById('modal-trab-matricula')?.value || null,
            data_nascimento: document.getElementById('modal-trab-nascimento')?.value || null,
            sexo: document.getElementById('modal-trab-sexo')?.value || null,
            cargo: document.getElementById('modal-trab-cargo')?.value || null,
            funcao: document.getElementById('modal-trab-funcao')?.value || null,
            setor: document.getElementById('modal-trab-setor')?.value || null,
            situacao: document.getElementById('modal-trab-situacao')?.value || 'ativo',
            data_admissao: document.getElementById('modal-trab-admissao')?.value || null,
            data_demissao: document.getElementById('modal-trab-demissao')?.value || null,
            status_vinculo: document.getElementById('modal-trab-situacao')?.value === 'desligado' ? 'inativo' : 'ativo'
        };

        if (!dados.nome || !dados.cpf || !dados.empresa_id) {
            AFAAdmin.showToast('Preencha nome, CPF e empresa', 'error');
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

    abrirModalParceiro: async function(id) {
        let parc = null;
        if (id) {
            const result = await window.supabase.from('parceiros').select('*').eq('id', id).single();
            parc = result.data;
        }
        
        const isNovo = !id;
        const titulo = isNovo ? 'Novo Parceiro' : 'Editar Parceiro';
        const botaoSalvar = isNovo ? 'Criar Parceiro' : 'Salvar';
        
        const modal = this.criarModal('modal-parceiro', `
            <div class="bg-afa-card border border-afa-border rounded-2xl w-full max-w-xl max-h-[90vh] overflow-hidden shadow-2xl">
                <div class="p-6 border-b border-afa-border flex justify-between items-center bg-white/[0.02]">
                    <h3 class="text-xl font-bold text-white">${titulo}</h3>
                    <button onclick="fecharModal()" class="text-afa-text hover:text-white"><i class="ph ph-x text-2xl"></i></button>
                </div>
                <div class="p-6 overflow-y-auto max-h-[calc(90vh-140px)] space-y-4">
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">Nome</label>
                        <input type="text" id="modal-parc-nome" value="${parc?.nome || ''}" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">Email</label>
                        <input type="email" id="modal-parc-email" value="${parc?.email || ''}" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">Telefone</label>
                        <input type="text" id="modal-parc-tel" value="${parc?.telefone || ''}" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">Tipo</label>
                        <select id="modal-parc-tipo" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                            <option value="assessoria" ${parc?.tipo === 'assessoria' ? 'selected' : ''}>Assessoria</option>
                            <option value="contabilidade" ${parc?.tipo === 'contabilidade' ? 'selected' : ''}>Contabilidade</option>
                            <option value="revenda" ${parc?.tipo === 'revenda' ? 'selected' : ''}>Revenda</option>
                        </select>
                    </div>
                </div>
                <div class="p-6 border-t border-afa-border flex justify-end gap-3">
                    <button onclick="fecharModal()" class="px-6 py-3 rounded-xl text-white text-sm font-bold hover:bg-white/5 transition-colors">Cancelar</button>
                    <button onclick="AFAAdmin.CadastroModule.salvarParceiro('${id || ''}')" class="px-6 py-3 bg-emerald-600 rounded-xl text-white text-sm font-bold hover:bg-emerald-700 transition-colors">${botaoSalvar}</button>
                </div>
            </div>
        `);
        document.body.appendChild(modal);
        setTimeout(() => modal.classList.remove('hidden'), 10);
    },

    salvarParceiro: async function(id) {
        const dados = {
            nome: document.getElementById('modal-parc-nome')?.value,
            email: document.getElementById('modal-parc-email')?.value || null,
            telefone: document.getElementById('modal-parc-tel')?.value || null,
            tipo: document.getElementById('modal-parc-tipo')?.value || 'assessoria'
        };

        if (!dados.nome) {
            AFAAdmin.showToast('Preencha o nome', 'error');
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
            this.carregarParceiros();
            fecharModal();
        }
    },

    abrirModalContato: async function(id) {
        AFAAdmin.showToast('Modal de Contato em desenvolvimento', 'info');
    },

    abrirModalClinica: async function(id) {
        AFAAdmin.showToast('Modal de Clínica em desenvolvimento', 'info');
    },

    abrirModalProfissional: async function(id) {
        AFAAdmin.showToast('Modal de Profissional em desenvolvimento', 'info');
    },

    // --------------------------------------------
    // NOVOS CADASTROS
    // --------------------------------------------
    novaEmpresa: function() {
        this.abrirModalEmpresa(null);
    },

    novoTrabalhador: function() {
        this.abrirModalTrabalhador(null);
    },

    novoParceiro: function() {
        this.abrirModalParceiro(null);
    },

    novoContato: async function() {
        const { data: parceiros } = await window.supabase.from('parceiros').select('id, nome').order('nome');
        
        const modal = this.criarModal('modal-novo-contato', `
            <div class="bg-afa-card border border-afa-border rounded-2xl w-full max-w-lg max-h-[90vh] overflow-hidden shadow-2xl">
                <div class="p-6 border-b border-afa-border flex justify-between items-center bg-white/[0.02]">
                    <h3 class="text-xl font-bold text-white">Novo Contato</h3>
                    <button onclick="fecharModal()" class="text-afa-text hover:text-white"><i class="ph ph-x text-2xl"></i></button>
                </div>
                <div class="p-6 overflow-y-auto max-h-[calc(90vh-140px)] space-y-4">
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">Nome</label>
                        <input type="text" id="novo-contato-nome" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none" placeholder="Nome completo">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">Email</label>
                        <input type="email" id="novo-contato-email" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none" placeholder="email@exemplo.com">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">Telefone</label>
                        <input type="text" id="novo-contato-telefone" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none" placeholder="(00) 00000-0000">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">Parceiro</label>
                        <select id="novo-contato-parceiro" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                            <option value="">Selecione...</option>
                            ${parceiros?.map(p => `<option value="${p.id}">${p.nome}</option>`).join('') || ''}
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">Status</label>
                        <select id="novo-contato-status" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                            <option value="lead">Lead</option>
                            <option value="cliente">Cliente</option>
                        </select>
                    </div>
                </div>
                <div class="p-6 border-t border-afa-border flex justify-end gap-3">
                    <button onclick="fecharModal()" class="px-6 py-3 rounded-xl text-white text-sm font-bold hover:bg-white/5 transition-colors">Cancelar</button>
                    <button onclick="AFAAdmin.CadastroModule.salvarNovoContato()" class="px-6 py-3 bg-emerald-600 rounded-xl text-white text-sm font-bold hover:bg-emerald-700 transition-colors">Salvar</button>
                </div>
            </div>
        `);
        document.body.appendChild(modal);
        setTimeout(() => modal.classList.remove('hidden'), 10);
    },

    salvarNovoContato: async function() {
        const dados = {
            nome: document.getElementById('novo-contato-nome')?.value,
            email: document.getElementById('novo-contato-email')?.value || null,
            telefone: document.getElementById('novo-contato-telefone')?.value || null,
            parceiro_id: document.getElementById('novo-contato-parceiro')?.value || null,
            status: document.getElementById('novo-contato-status')?.value || 'lead'
        };

        if (!dados.nome) {
            AFAAdmin.showToast('Preencha o nome', 'error');
            return;
        }

        const { error } = await window.supabase.from('contatos').insert(dados);

        if (error) {
            AFAAdmin.showToast('Erro: ' + error.message, 'error');
        } else {
            AFAAdmin.showToast('Contato criado!', 'success');
            this.filtrarContatos();
            fecharModal();
        }
    },

    novaClinica: async function() {
        const modal = this.criarModal('modal-nova-clinica', `
            <div class="bg-afa-card border border-afa-border rounded-2xl w-full max-w-lg max-h-[90vh] overflow-hidden shadow-2xl">
                <div class="p-6 border-b border-afa-border flex justify-between items-center bg-white/[0.02]">
                    <h3 class="text-xl font-bold text-white">Nova Clínica</h3>
                    <button onclick="fecharModal()" class="text-afa-text hover:text-white"><i class="ph ph-x text-2xl"></i></button>
                </div>
                <div class="p-6 overflow-y-auto max-h-[calc(90vh-140px)] space-y-4">
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">Nome</label>
                        <input type="text" id="nova-clinica-nome" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none" placeholder="Nome da clínica">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">CNPJ</label>
                        <input type="text" id="nova-clinica-cnpj" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none" placeholder="00.000.000/0001-00">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">Telefone</label>
                        <input type="text" id="nova-clinica-telefone" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none" placeholder="(00) 00000-0000">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">Endereço</label>
                        <input type="text" id="nova-clinica-endereco" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none" placeholder="Endereço completo">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">Status</label>
                        <select id="nova-clinica-status" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                            <option value="ativo">Ativo</option>
                            <option value="inativo">Inativo</option>
                        </select>
                    </div>
                </div>
                <div class="p-6 border-t border-afa-border flex justify-end gap-3">
                    <button onclick="fecharModal()" class="px-6 py-3 rounded-xl text-white text-sm font-bold hover:bg-white/5 transition-colors">Cancelar</button>
                    <button onclick="AFAAdmin.CadastroModule.salvarNovaClinica()" class="px-6 py-3 bg-emerald-600 rounded-xl text-white text-sm font-bold hover:bg-emerald-700 transition-colors">Salvar</button>
                </div>
            </div>
        `);
        document.body.appendChild(modal);
        setTimeout(() => modal.classList.remove('hidden'), 10);
    },

    salvarNovaClinica: async function() {
        const dados = {
            nome: document.getElementById('nova-clinica-nome')?.value,
            cnpj: document.getElementById('nova-clinica-cnpj')?.value?.replace(/\D/g, '') || null,
            telefone: document.getElementById('nova-clinica-telefone')?.value || null,
            endereco: document.getElementById('nova-clinica-endereco')?.value || null,
            status: document.getElementById('nova-clinica-status')?.value || 'ativo'
        };

        if (!dados.nome) {
            AFAAdmin.showToast('Preencha o nome', 'error');
            return;
        }

        const { error } = await window.supabase.from('clinicas').insert(dados);

        if (error) {
            AFAAdmin.showToast('Erro: ' + error.message, 'error');
        } else {
            AFAAdmin.showToast('Clínica criada!', 'success');
            this.filtrarClinicas();
            fecharModal();
        }
    },

    novoProfissional: async function() {
        const modal = this.criarModal('modal-novo-profissional', `
            <div class="bg-afa-card border border-afa-border rounded-2xl w-full max-w-lg max-h-[90vh] overflow-hidden shadow-2xl">
                <div class="p-6 border-b border-afa-border flex justify-between items-center bg-white/[0.02]">
                    <h3 class="text-xl font-bold text-white">Novo Profissional</h3>
                    <button onclick="fecharModal()" class="text-afa-text hover:text-white"><i class="ph ph-x text-2xl"></i></button>
                </div>
                <div class="p-6 overflow-y-auto max-h-[calc(90vh-140px)] space-y-4">
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">Nome</label>
                        <input type="text" id="novo-prof-nome" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none" placeholder="Nome completo">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">CPF</label>
                        <input type="text" id="novo-prof-cpf" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none" placeholder="000.000.000-00">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">Tipo</label>
                        <select id="novo-prof-tipo" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none">
                            <option value="medico">Médico</option>
                            <option value="enfermeiro">Enfermeiro</option>
                            <option value="tecnico">Técnico</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2">Registro Profissional</label>
                        <input type="text" id="novo-prof-registro" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-red outline-none" placeholder="CRM/ Coren">
                    </div>
                </div>
                <div class="p-6 border-t border-afa-border flex justify-end gap-3">
                    <button onclick="fecharModal()" class="px-6 py-3 rounded-xl text-white text-sm font-bold hover:bg-white/5 transition-colors">Cancelar</button>
                    <button onclick="AFAAdmin.CadastroModule.salvarNovoProfissional()" class="px-6 py-3 bg-emerald-600 rounded-xl text-white text-sm font-bold hover:bg-emerald-700 transition-colors">Salvar</button>
                </div>
            </div>
        `);
        document.body.appendChild(modal);
        setTimeout(() => modal.classList.remove('hidden'), 10);
    },

    salvarNovoProfissional: async function() {
        const dados = {
            nome: document.getElementById('novo-prof-nome')?.value,
            cpf: document.getElementById('novo-prof-cpf')?.value?.replace(/\D/g, '') || null,
            tipo: document.getElementById('novo-prof-tipo')?.value,
            registro: document.getElementById('novo-prof-registro')?.value || null
        };

        if (!dados.nome) {
            AFAAdmin.showToast('Preencha o nome', 'error');
            return;
        }

        const { error } = await window.supabase.from('profissionais').insert(dados);

        if (error) {
            AFAAdmin.showToast('Erro: ' + error.message, 'error');
        } else {
            AFAAdmin.showToast('Profissional criado!', 'success');
            this.filtrarProfissionais();
            fecharModal();
        }
    },
    // --------------------------------------------
    // CATÁLOGO DE FUNÇÕES MESTRE
    // --------------------------------------------
    filtrarFuncoes: async function() {
        const nomeBusca = document.getElementById('filtro-funcao-nome')?.value?.toLowerCase() || '';
        const grupo = document.getElementById('filtro-funcao-grupo')?.value;
        
        let query = window.supabase.from('base_conhecimento_funcoes').select('*').order('nome_funcao');
        
        if (grupo) query = query.eq('grupo_economico', grupo);
        
        const { data: funcoesRaw, error } = await query;
        
        if (error) {
            console.error('Erro ao buscar funções:', error);
            return;
        }
        
        let funcoes = funcoesRaw || [];
        if (nomeBusca) {
            funcoes = funcoes.filter(f => f.nome_funcao.toLowerCase().includes(nomeBusca));
        }

        const tbody = document.getElementById('tbody-funcoes');
        if (tbody) {
            tbody.innerHTML = funcoes.length ? funcoes.map(f => this.renderFuncaoRow(f)).join('') : `<tr><td colspan="5" class="p-8 text-center text-content-muted">Nenhuma função encontrada.</td></tr>`;
        }
    },

    renderFuncaoRow: function(f) {
        return `<tr class="hover:bg-gray-50 transition-colors group cursor-pointer" onclick="AFAAdmin.CadastroModule.abrirModalFuncao('${f.id}')">
            <td class="p-4">
                <div class="flex items-center gap-3">
                    <div class="w-8 h-8 rounded-lg bg-surface-element flex items-center justify-center text-content-muted group-hover:bg-afa-brand/10 group-hover:text-afa-brand transition-colors">
                        <i class="ph ph-identification-card text-lg"></i>
                    </div>
                    <span class="font-bold text-gray-800 text-xs">${f.nome_funcao}</span>
                </div>
            </td>
            <td class="p-4 text-xs text-gray-600">${f.grupo_economico}</td>
            <td class="p-4 text-xs font-mono text-gray-500">${f.codigo_esocial_risco || '09.01.001'}</td>
            <td class="p-4 text-xs text-gray-700">${f.periodicidade_meses} meses</td>
            <td class="p-4 text-right" onclick="event.stopPropagation()">
                <button onclick="AFAAdmin.CadastroModule.excluirFuncao('${f.id}')" class="p-1.5 text-gray-400 hover:text-red-500 transition-colors">
                    <i class="ph ph-trash text-lg"></i>
                </button>
            </td>
        </tr>`;
    },

    abrirModalFuncao: async function(id) {
        let func = null;
        if (id) {
            const { data } = await window.supabase.from('base_conhecimento_funcoes').select('*').eq('id', id).single();
            func = data;
        }
        
        const isNovo = !id;
        const titulo = isNovo ? 'Nova Função Mestre' : 'Editar Função Mestre';
        
        const modal = this.criarModal('modal-funcao', `
            <div class="bg-afa-card border border-afa-border rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
                <div class="p-6 border-b border-afa-border flex justify-between items-center">
                    <h3 class="text-xl font-bold text-white">${titulo}</h3>
                    <button onclick="fecharModal()" class="text-afa-text hover:text-white"><i class="ph ph-x text-2xl"></i></button>
                </div>
                <div class="p-6 space-y-4">
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2 uppercase">Nome da Função</label>
                        <input type="text" id="modal-f-nome" value="${func?.nome_funcao || ''}" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-brand outline-none" placeholder="Ex: Auxiliar Administrativo">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-afa-text mb-2 uppercase">Grupo Econômico</label>
                        <select id="modal-f-grupo" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm focus:border-afa-brand outline-none">
                            <option value="Universais" ${func?.grupo_economico === 'Universais' ? 'selected' : ''}>Universais</option>
                            <option value="Educação" ${func?.grupo_economico === 'Educação' ? 'selected' : ''}>Educação</option>
                            <option value="Serviços Automotivos" ${func?.grupo_economico === 'Serviços Automotivos' ? 'selected' : ''}>S. Automotivos</option>
                            <option value="Comércio Varejista" ${func?.grupo_economico === 'Comércio Varejista' ? 'selected' : ''}>Comércio</option>
                            <option value="Saúde e Estética" ${func?.grupo_economico === 'Saúde e Estética' ? 'selected' : ''}>Saúde/Estética</option>
                            <option value="Tecnologia e Escritórios" ${func?.grupo_economico === 'Tecnologia e Escritórios' ? 'selected' : ''}>Tecnologia/Escritório</option>
                            <option value="Logística e Transportes" ${func?.grupo_economico === 'Logística e Transportes' ? 'selected' : ''}>Logística</option>
                            <option value="Alimentação" ${func?.grupo_economico === 'Alimentação' ? 'selected' : ''}>Alimentação</option>
                            <option value="Indústria e Manufatura" ${func?.grupo_economico === 'Indústria e Manufatura' ? 'selected' : ''}>Indústria</option>
                            <option value="Construção e Reformas" ${func?.grupo_economico === 'Construção e Reformas' ? 'selected' : ''}>Construção</option>
                            <option value="Agronegócio e Rural" ${func?.grupo_economico === 'Agronegócio e Rural' ? 'selected' : ''}>Agro/Rural</option>
                            <option value="Entretenimento e Eventos" ${func?.grupo_economico === 'Entretenimento e Eventos' ? 'selected' : ''}>Eventos</option>
                            <option value="Jurídico e Contábil" ${func?.grupo_economico === 'Jurídico e Contábil' ? 'selected' : ''}>Jurídico/Contábil</option>
                            <option value="Condomínios e Imobiliárias" ${func?.grupo_economico === 'Condomínios e Imobiliárias' ? 'selected' : ''}>Condomínio/Imob</option>
                            <option value="Consultórios Odontológicos" ${func?.grupo_economico === 'Consultórios Odontológicos' ? 'selected' : ''}>Odonto</option>
                            <option value="Academias e Esportes" ${func?.grupo_economico === 'Academias e Esportes' ? 'selected' : ''}>Academias/Esporte</option>
                            <option value="Farmácias e Drogarias" ${func?.grupo_economico === 'Farmácias e Drogarias' ? 'selected' : ''}>Farmácia</option>
                            <option value="Pet Shops e Veterinárias" ${func?.grupo_economico === 'Pet Shops e Veterinárias' ? 'selected' : ''}>Pet/Vet</option>
                            <option value="Supermercados" ${func?.grupo_economico === 'Supermercados' ? 'selected' : ''}>Supermercados</option>
                            <option value="Hotéis e Turismo" ${func?.grupo_economico === 'Hotéis e Turismo' ? 'selected' : ''}>Hotel/Turismo</option>
                            <option value="Indústria Têxtil e Moda" ${func?.grupo_economico === 'Indústria Têxtil e Moda' ? 'selected' : ''}>Têxtil/Moda</option>
                            <option value="Serviços Terceirizados (Facility)" ${func?.grupo_economico === 'Serviços Terceirizados (Facility)' ? 'selected' : ''}>Facilities</option>
                        </select>
                    </div>
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <label class="block text-xs font-bold text-afa-text mb-2 uppercase">Risco eSocial</label>
                            <input type="text" id="modal-f-risco" value="${func?.codigo_esocial_risco || '09.01.001'}" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm outline-none font-mono">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-afa-text mb-2 uppercase">Periodicidade (Meses)</label>
                            <input type="number" id="modal-f-meses" value="${func?.periodicidade_meses || 24}" class="w-full bg-[#0a0a0a] border border-afa-border px-4 py-3 rounded-xl text-white text-sm outline-none">
                        </div>
                    </div>
                </div>
                <div class="p-6 border-t border-afa-border flex justify-end gap-3 bg-white/[0.02]">
                    <button onclick="fecharModal()" class="px-6 py-3 rounded-xl text-white text-xs font-bold hover:bg-white/5 transition-colors">Cancelar</button>
                    <button onclick="AFAAdmin.CadastroModule.salvarFuncao('${id || ''}')" class="px-8 py-3 bg-afa-brand text-white text-xs font-black uppercase rounded-xl hover:bg-afa-brand-hover tracking-widest shadow-lg shadow-afa-brand/20">Salvar Função</button>
                </div>
            </div>
        `);
        document.body.appendChild(modal);
        setTimeout(() => modal.classList.remove('hidden'), 10);
    },

    salvarFuncao: async function(id) {
        const dados = {
            nome_funcao: document.getElementById('modal-f-nome').value,
            grupo_economico: document.getElementById('modal-f-grupo').value,
            codigo_esocial_risco: document.getElementById('modal-f-risco').value,
            periodicidade_meses: parseInt(document.getElementById('modal-f-meses').value)
        };

        if (!dados.nome_funcao) return AFAAdmin.showToast('Nome da função é obrigatório', 'error');

        let error;
        if (id) {
            ({ error } = await window.supabase.from('base_conhecimento_funcoes').update(dados).eq('id', id));
        } else {
            ({ error } = await window.supabase.from('base_conhecimento_funcoes').insert(dados));
        }

        if (error) {
            AFAAdmin.showToast('Erro ao salvar: ' + error.message, 'error');
        } else {
            AFAAdmin.showToast(id ? 'Função atualizada!' : 'Função criada!', 'success');
            this.filtrarFuncoes();
            fecharModal();
        }
    },

    excluirFuncao: async function(id) {
        if (!confirm('Tem certeza que deseja excluir esta função do catálogo mestre?')) return;
        
        const { error } = await window.supabase.from('base_conhecimento_funcoes').delete().eq('id', id);
        if (error) {
            AFAAdmin.showToast('Erro ao excluir: ' + error.message, 'error');
        } else {
            AFAAdmin.showToast('Função excluída', 'success');
            this.filtrarFuncoes();
        }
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
    }
};

// Global functions for window onclick
window.showTabCadastro = function(tabId, button) {
    if (AFAAdmin.CadastroModule) AFAAdmin.CadastroModule.showTab(tabId, button);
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

window.filtrarFuncoes = function() {
    if (AFAAdmin.CadastroModule) AFAAdmin.CadastroModule.filtrarFuncoes();
};

window.importarEmpresas = function(evt) {
    if (AFAAdmin) AFAAdmin.importarEmpresas(evt);
};

window.importarTrabalhadores = function(evt) {
    if (AFAAdmin) AFAAdmin.importarTrabalhadores(evt);
};

// Export
if (!window.AFAAdmin) window.AFAAdmin = AFAAdmin;
