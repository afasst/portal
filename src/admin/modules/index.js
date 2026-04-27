// ============================================
// MAIN ENTRY POINT - Inicialização do Admin Modular
// AFA SST Portal
// Aguarda validação do guard antes de inicializar módulos
// ============================================

if (!window.AFAAdmin) window.AFAAdmin = {};

const initAdminModules = async function() {
    console.log('>>> INICIANDO AFA ADMIN...', window.supabase ? 'COM SUPABASE' : 'SEM SUPABASE');
    
    if (!window.supabase || !window.supabase.from) {
        console.error('>>> SUPABASE NAO DISPONIVEL!');
        return;
    }
    
    try {
        // Teste de conexao
        const { data: testData, error: testError } = await window.supabase.from('parceiros').select('id,nome').limit(5);
        console.log('>>> TESTE CONEXAO:', testData, testError);
        
        if (testError) {
            console.error('>>> ERRO:', testError);
            return;
        }
        
        console.log('>>> OK! Parceiros:', testData?.length);
        
        // Carregar filtros
        await AFAAdmin.carregarFiltros();
        
        // Init modulos
        if (AFAAdmin.NavigationModule && AFAAdmin.NavigationModule.init) AFAAdmin.NavigationModule.init();
        if (AFAAdmin.DashboardModule && AFAAdmin.DashboardModule.init) AFAAdmin.DashboardModule.init();
        if (AFAAdmin.CadastroModule && AFAAdmin.CadastroModule.init) AFAAdmin.CadastroModule.init();
        if (AFAAdmin.FechamentosModule && AFAAdmin.FechamentosModule.init) AFAAdmin.FechamentosModule.init();
        if (AFAAdmin.SSOModule && AFAAdmin.SSOModule.init) AFAAdmin.SSOModule.init();
        if (AFAAdmin.PGRModule && AFAAdmin.PGRModule.init) AFAAdmin.PGRModule.init();
        
        console.log('>>> TODOS OS MODULOS CARREGADOS');
        console.log('>>> MODULOS:', Object.keys(AFAAdmin));
        
    } catch (err) {
        console.error('>>> ERRO:', err);
    }
};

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

AFAAdmin.init = initAdminModules;