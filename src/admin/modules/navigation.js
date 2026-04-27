// ============================================
// MÓDULO NAVIGATION - Navegação entre Abas
// AFA SST Portal - Admin Modular
// ============================================

if (!window.AFAAdmin) window.AFAAdmin = {};

AFAAdmin.NavigationModule = {
    views: ['dashboard', 'cadastros', 'fechamentos', 'sso', 'relatorios'],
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
        }
    },

    getViewTitle: function() {
        const titles = {
            'dashboard': 'Dashboard',
            'cadastros': 'Cadastros',
            'fechamentos': 'Fechamentos',
            'sso': 'SSO',
            'relatorios': 'Relatórios'
        };
        return titles[this.currentView] || 'Dashboard';
    }
};
