// ============================================
// MÓDULO DASHBOARD - KPIs e Gráficos
// AFA SST Portal - Admin Modular
// ============================================

if (!window.AFAAdmin) window.AFAAdmin = {};

AFAAdmin.DashboardModule = (function() {
    let _initialized = false;
    let _charts = {};

    function _destroyChart(canvasId) {
        try {
            const existingChart = Chart.getChart(canvasId);
            if (existingChart) {
                existingChart.destroy();
            }
        } catch (e) {
            console.warn('Erro ao destruir chart:', canvasId);
        }
    }

    function _createChart(canvasId, config) {
        _destroyChart(canvasId);
        
        const canvas = document.getElementById(canvasId);
        if (!canvas) return null;
        
        const chart = new Chart(canvas, config);
        _charts[canvasId] = chart;
        return chart;
    }

    async function loadKPIs() {
        try {
            console.log('>>> Carregando KPIs...');
            
            // Contagem simples sem filtros complexos
            const { count: parceirosCount } = await window.supabase
                .from('parceiros')
                .select('id', { count: 'exact', head: true });
            
            const { count: empresasCount } = await window.supabase
                .from('empresas')
                .select('id', { count: 'exact', head: true });
            
            // Vidas ativas (apenas status_vinculo = ativo, sem filtro de data demissão)
            const { count: vidasCount } = await window.supabase
                .from('trabalhadores')
                .select('id', { count: 'exact', head: true })
                .eq('status_vinculo', 'ativo');
            
            console.log('>>> Counts:', { parceiros: parceirosCount, empresas: empresasCount, vidas: vidasCount });

            // Contar fechamentos do mês atual
            const mesInicio = new Date();
            mesInicio.setDate(1);
            mesInicio.setHours(0, 0, 0, 0);
            const { count: fechamentos } = await window.supabase
                .from('movimentacoes_mensais')
                .select('id', { count: 'exact', head: true })
                .eq('status_afa', 'pendente');

            document.getElementById('kpi-parceiros').textContent = parceirosCount || 0;
            document.getElementById('kpi-empresas').textContent = empresasCount || 0;
            document.getElementById('kpi-vidas').textContent = vidasCount || 0;
            document.getElementById('kpi-fechamentos').textContent = fechamentos || 0;

            // KPIs de admissões e demissões do mês
            const mesStr = mesInicio.toISOString().slice(0, 7) + '-01';
            const mesFimStr = new Date(mesInicio.getFullYear(), mesInicio.getMonth() + 1, 1).toISOString().slice(0, 10);

            const [{ count: admissoes }, { count: demissoes }] = await Promise.all([
                window.supabase.from('trabalhadores').select('id', { count: 'exact', head: true })
                    .gte('data_admissao', mesStr).lt('data_admissao', mesFimStr),
                window.supabase.from('trabalhadores').select('id', { count: 'exact', head: true })
                    .gte('data_demissao', mesStr).lt('data_demissao', mesFimStr)
            ]);

            const elAdm = document.getElementById('kpi-admissoes');
            const elDem = document.getElementById('kpi-demissoes');
            if (elAdm) elAdm.textContent = admissoes || 0;
            if (elDem) elDem.textContent = demissoes || 0;

        } catch (err) {
            console.error('KPIs error:', err);
        }
    }

    async function loadCharts() {
        if (typeof Chart === 'undefined') return;
        
        Chart.defaults.color = '#a3a3a3';
        Chart.defaults.font.family = "'Outfit', sans-serif";
        
        await loadChartEcossistema();
        await loadChartEmpresas();
        // chartMov removido: canvas não existe no HTML e os dados são carregados nos KPIs
    }

    async function loadChartEcossistema() {
        try {
            // Buscar empresas e parceiros separadamente
            const { data: empresas } = await window.supabase.from('empresas').select('parceiro_id');
            const { data: parceiros } = await window.supabase.from('parceiros').select('id, nome');
            
            if (!empresas || !parceiros) return;
            
            // Mapear IDs de parceiros para nomes
            const parceirosMap = {};
            parceiros.forEach(p => parceirosMap[p.id] = p.nome);
            
            const contagem = {};
            empresas.forEach(e => {
                const nome = parceirosMap[e.parceiro_id] || 'Sem parceiro';
                contagem[nome] = (contagem[nome] || 0) + 1;
            });

            const sorted = Object.entries(contagem).sort((a, b) => b[1] - a[1]).slice(0, 8);
            const cores = ['#b21212', '#dc2626', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899'];

            _createChart('chartEcossistema', {
                type: 'bar',
                data: {
                    labels: sorted.map(s => s[0]),
                    datasets: [{
                        label: 'Empresas',
                        data: sorted.map(s => s[1]),
                        backgroundColor: cores.slice(0, sorted.length),
                        borderRadius: 4
                    }]
                },
                options: {
                    indexAxis: 'y',
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: false,
                    plugins: { legend: { display: false } },
                    scales: {
                        x: { grid: { color: '#222' }, ticks: { stepSize: 1 } },
                        y: { grid: { display: false } }
                    }
                }
            });
        } catch (e) {
            console.error('chartEcossistema error:', e);
        }
    }

    async function loadChartEmpresas() {
        try {
            // Buscar trabalhadores e empresas separadamente
            const { data: trab } = await window.supabase.from('trabalhadores').select('empresa_id').eq('status_vinculo', 'ativo');
            const { data: empresas } = await window.supabase.from('empresas').select('id, nome_fantasia');
            
            if (!trab || !empresas) return;
            
            // Mapear IDs para nomes
            const empresasMap = {};
            empresas.forEach(e => empresasMap[e.id] = e.nome_fantasia);
            
            const contagem = {};
            trab.forEach(t => {
                const nome = empresasMap[t.empresa_id] || 'Sem empresa';
                contagem[nome] = (contagem[nome] || 0) + 1;
            });

            const top10 = Object.entries(contagem).sort((a, b) => b[1] - a[1]).slice(0, 8);

            _createChart('chartEmpresas', {
                type: 'bar',
                data: {
                    labels: top10.map(t => t[0].substring(0, 12) + (t[0].length > 12 ? '...' : '')),
                    datasets: [{
                        label: 'Vidas',
                        data: top10.map(t => t[1]),
                        backgroundColor: '#b21212',
                        borderRadius: 3
                    }]
                },
                options: {
                    indexAxis: 'y',
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: false,
                    plugins: { legend: { display: false } },
                    scales: {
                        x: { grid: { color: '#222' } },
                        y: { grid: { display: false } }
                    }
                }
            });
        } catch (e) {
            console.error('chartEmpresas error:', e);
        }
    }

    async function loadChartMov() {
        try {
            const meses = [];
            const admissoes = [];
            const demissoes = [];

            for (let i = 5; i >= 0; i--) {
                const d = new Date();
                d.setMonth(d.getMonth() - i);
                const mes = d.toLocaleString('pt-BR', { month: 'short' });
                meses.push(mes.charAt(0).toUpperCase() + mes.slice(1));

                const mesInicio = d.toISOString().slice(0, 7) + '-01';
                const mesFim = new Date(d.getFullYear(), d.getMonth() + 1, 1).toISOString().slice(0, 10);

                const { count: admi } = await window.supabase.from('trabalhadores')
                    .select('id', { count: 'exact', head: true })
                    .gte('data_admissao', mesInicio)
                    .lt('data_admissao', mesFim);
                admissoes.push(admi || 0);

                const { count: dem } = await window.supabase.from('trabalhadores')
                    .select('id', { count: 'exact', head: true })
                    .gte('data_demissao', mesInicio)
                    .lt('data_demissao', mesFim);
                demissoes.push(dem || 0);
            }

            _createChart('chartMov', {
                type: 'line',
                data: {
                    labels: meses,
                    datasets: [
                        {
                            label: 'Admissões',
                            data: admissoes,
                            borderColor: '#22c55e',
                            backgroundColor: 'rgba(34, 197, 94, 0.1)',
                            tension: 0.4,
                            fill: true
                        },
                        {
                            label: 'Demissões',
                            data: demissoes,
                            borderColor: '#ef4444',
                            backgroundColor: 'rgba(239, 68, 68, 0.1)',
                            tension: 0.4,
                            fill: true
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: false,
                    plugins: { legend: { labels: { font: { size: 9 } } } },
                    scales: {
                        x: { grid: { display: false } },
                        y: { grid: { color: '#222' } }
                    }
                }
            });
        } catch (e) {
            console.error('chartMov error:', e);
        }
    }

    return {
        init: function() {
            if (_initialized) return;
            
            loadKPIs();
            loadCharts();
            
            _initialized = true;
            console.log('[DashboardModule] Inicializado');
        },
        
        refresh: function() {
            _initialized = false;
            loadKPIs();
            loadCharts();
            _initialized = true;
        },
        
        destroy: function() {
            Object.keys(_charts).forEach(key => {
                try {
                    if (_charts[key]) _charts[key].destroy();
                } catch (e) {}
            });
            _charts = {};
            _initialized = false;
        }
    };
})();
