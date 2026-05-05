// ============================================
// MÓDULO NAVIGATION - Navegação entre Abas
// AFA SST Portal - Admin Modular
// ============================================

if (!window.AFAAdmin) window.AFAAdmin = {};

AFAAdmin.NavigationModule = {
    views: ['dashboard', 'cadastros', 'fechamentos', 'sso', 'documentos'],
    crmTabs: ['empresas', 'trabalhadores', 'parceiros', 'contatos', 'clinicas', 'profissionais'],
    currentView: 'dashboard',
    currentCrmTab: 'empresas',

    init: function() {
        this.setupEventListeners();
        console.log('[NavigationModule] Inicializado');
    },

    refresh: function() {
        console.log('[NavigationModule] Refresh chamado');
        this.loadAllData();
    },

    loadAllData: function() {
        console.log('[NavigationModule] Carregando dados...');
        if (AFAAdmin.DashboardModule) AFAAdmin.DashboardModule.refresh();
        if (AFAAdmin.CadastroModule) AFAAdmin.CadastroModule.loadInitialData();
        if (AFAAdmin.FechamentosModule) AFAAdmin.FechamentosModule.refresh();
        if (AFAAdmin.SSOModule) AFAAdmin.SSOModule.refresh();
    },

    setupEventListeners: function() {
        // Navigation buttons are already set up via onclick in HTML
    },

    onViewChange: function(viewId) {
        this.currentView = viewId;
        this.onViewChangeCallback(viewId);
        console.log('[NavigationModule] View alterada para:', viewId);
    },

    onViewChangeCallback: function(viewId) {
        switch(viewId) {
            case 'cadastros':
                if (AFAAdmin.CadastroModule) AFAAdmin.CadastroModule.refresh();
                break;
            case 'fechamentos':
                if (AFAAdmin.FechamentosModule) AFAAdmin.FechamentosModule.refresh();
                break;
            case 'sso':
                if (AFAAdmin.SSOModule) AFAAdmin.SSOModule.refresh();
                break;
            case 'documentos':
                if (AFAAdmin.DocumentosModule) AFAAdmin.DocumentosModule.refresh();
                break;
        }
    },

    switchView: function(viewId) {
        this.onViewChange(viewId);
    },

    switchCrmTab: function(tab) {
        if (!this.crmTabs.includes(tab)) {
            console.warn('[NavigationModule] Tab não reconhecida:', tab);
            return;
        }
        this.currentCrmTab = tab;
        
        // Atualiza tabs se needed (implementação depende do CadastroModule)
        if (AFAAdmin.CadastroModule && AFAAdmin.CadastroModule.onTabChange) {
            AFAAdmin.CadastroModule.onTabChange(tab);
        }
    },

    // Helper para navegar para sub-áreas específicas

    getViewTitle: function() {
        const titles = {
            'dashboard': 'Dashboard',
            'cadastros': 'Cadastros',
            'fechamentos': 'Fechamentos',
            'sso': 'Rotina Clínica (ASOs)',
            'documentos': 'Programas e Laudos'
        };
        return titles[this.currentView] || 'Dashboard';
    }
};

window.AFAAdminNavigate = function(view) {
    AFAAdmin.NavigationModule?.switchView(view);
};
