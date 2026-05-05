// ============================================
// MAIN ENTRY POINT - Inicialização do Admin Modular
// AFA SST Portal
// Aguarda validação do guard antes de inicializar módulos
// ============================================

if (!window.AFAAdmin) window.AFAAdmin = {};

// Carregar Copiloto IA (Navegação por linguagem natural)
(function() {
    const script = document.createElement('script');
    script.src = '/src/admin/copilot/adminCopilotPanel.js';
    script.async = true;
    document.head.appendChild(script);
})();

const initAdminModules = async function() {
    if (!window.supabase || !window.supabase.from) return;
    try {
        const { error: testError } = await window.supabase.from('parceiros').select('id', { count: 'exact', head: true });
        if (testError) throw testError;
        
        await AFAAdmin.carregarFiltros();
        
        if (AFAAdmin.NavigationModule?.init) AFAAdmin.NavigationModule.init();
        if (AFAAdmin.CadastroModule?.init) AFAAdmin.CadastroModule.init();
        if (AFAAdmin.FechamentosModule?.init) AFAAdmin.FechamentosModule.init();
        if (AFAAdmin.SSOModule?.init) AFAAdmin.SSOModule.init();
        if (AFAAdmin.PGRModule?.init) AFAAdmin.PGRModule.init();

        if (AFAAdmin.TarefasModule?.loadTarefas) {
            setTimeout(() => AFAAdmin.TarefasModule.loadTarefas(), 3000);
        }
        console.log('AFA Admin: todos os módulos carregados');
    } catch (err) {
        console.error('Erro ao inicializar admin:', err);
    }
};
window.AFAAdmin.init = initAdminModules;


// Aguarda guard E Supabase disponíveis
await Promise.all([
    new Promise(resolve => {
        if (window.adminAccessGranted) resolve();
        else document.addEventListener('admin:accessGranted', () => resolve(), { once: true });
    }),
    new Promise(resolve => {
        if (window.afaSupabaseReady) resolve();
        else document.addEventListener('supabase:ready', () => resolve(), { once: true });
    })
]);

// Auto-inicializa
initAdminModules();