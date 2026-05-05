if (!window.AFAAdmin) window.AFAAdmin = {};

AFAAdmin.DashboardModule = (function() {
    let _initialized = false;
    let dashboardData = {};
    let _filtroAtivo = 'todas';

    const PAGE = 1000;

    async function fetchAllFrom(table, columns, filters) {
        let all = [];
        let total = 0;
        let start = 0;
        while (true) {
            let q = window.supabase.from(table).select(columns, { count: 'exact', head: false });
            if (filters) {
                for (const k in filters) {
                    if (filters[k]) q = q.eq(k, filters[k]);
                }
            }
            q = q.range(start, start + PAGE - 1);
            const { data, count, error } = await q;
            if (error) throw error;
            if (data) all = all.concat(data);
            if (total === 0 && count !== null) total = count;
            if (!data || data.length < PAGE) break;
            if (total > 0 && all.length >= total) break;
            start += PAGE;
        }
        return { data: all, total };
    }

    async function fetchDashboardData() {
        const hoje = new Date();
        const hojeStr = hoje.toISOString().slice(0, 10);

        try {
            const { data: empresas } = await fetchAllFrom('empresas', 'id, nome_fantasia, razao_social');
            const { data: trabalhadores } = await fetchAllFrom('trabalhadores', 'id, empresa_id, status_vinculo, data_admissao, data_demissao');
            const { data: asos } = await fetchAllFrom('asos', 'id, trabalhador_id, empresa_id, data_vencimento, status');
            const { data: movimentacoes } = await fetchAllFrom('movimentacoes_mensais', 'id, empresa_id, status_afa');
            const { data: documentos } = await fetchAllFrom('documentos', 'id, empresa_id, tipo, status, validade');

            const empresasAtivas = empresas || [];
            const trabAtivos = (trabalhadores || []).filter(t => t.status_vinculo === 'ativo');
            const asosVencidos = (asos || []).filter(a => a.data_vencimento && a.data_vencimento < hojeStr);
            const errosEsocial = (movimentacoes || []).filter(m => m.status_afa === 'erro');

            const mesInicio = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
            const mesFim = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 1);
            const mesStr = mesInicio.toISOString().slice(0, 10);
            const mesFimStr = mesFim.toISOString().slice(0, 10);
            const admissoes = (trabalhadores || []).filter(t => t.data_admissao >= mesStr && t.data_admissao < mesFimStr).length;
            const demissoes = (trabalhadores || []).filter(t => t.data_demissao >= mesStr && t.data_demissao < mesFimStr).length;

            const empresasAtivasMap = {};
            empresasAtivas.forEach(e => { empresasAtivasMap[e.id] = e; });

            const todasEmpresasComPendencia = {};

            function addPendencia(empresaId, tipo, detalhe) {
                if (!todasEmpresasComPendencia[empresaId]) {
                    const e = empresasAtivasMap[empresaId];
                    todasEmpresasComPendencia[empresaId] = {
                        id: empresaId,
                        nome: e ? (e.nome_fantasia || e.razao_social) : 'Empresa',
                        pendencias: []
                    };
                }
                todasEmpresasComPendencia[empresaId].pendencias.push({ tipo, detalhe });
            }

            const empresaAsos = {};
            asosVencidos.forEach(a => {
                if (!empresaAsos[a.empresa_id]) empresaAsos[a.empresa_id] = [];
                empresaAsos[a.empresa_id].push(a);
            });
            Object.entries(empresaAsos).forEach(([empId, asosList]) => {
                addPendencia(empId, 'aso', asosList.length + ' ASO' + (asosList.length > 1 ? 's' : '') + ' vencido' + (asosList.length > 1 ? 's' : ''));
            });

            const empresaErros = {};
            errosEsocial.forEach(m => {
                if (!empresaErros[m.empresa_id]) empresaErros[m.empresa_id] = [];
                empresaErros[m.empresa_id].push(m);
            });
            Object.entries(empresaErros).forEach(([empId, errosList]) => {
                addPendencia(empId, 'esocial', errosList.length + ' erro' + (errosList.length > 1 ? 's' : '') + ' eSocial');
            });

            const empresaDocs = {};
            (documentos || []).forEach(d => {
                if (!empresaDocs[d.empresa_id]) empresaDocs[d.empresa_id] = [];
                empresaDocs[d.empresa_id].push(d);
            });
            empresasAtivas.forEach(emp => {
                const docs = empresaDocs[emp.id] || [];
                const temPgr = docs.some(d => d.tipo && d.tipo.toLowerCase().includes('pgr') && d.status === 'valido');
                const temPcmso = docs.some(d => d.tipo && d.tipo.toLowerCase().includes('pcmso') && d.status === 'valido');
                if (!temPgr) addPendencia(emp.id, 'documento', 'PGR');
                if (!temPcmso) addPendencia(emp.id, 'documento', 'PCMSO');
            });

            const empresasArray = Object.values(todasEmpresasComPendencia);
            empresasArray.sort((a, b) => b.pendencias.length - a.pendencias.length);

            dashboardData = {
                total_empresas: empresasAtivas.length,
                total_vidas: trabAtivos.length,
                total_asos_vencidos: asosVencidos.length,
                total_erros_esocial: errosEsocial.length,
                admissoes,
                demissoes,
                empresas_com_pendencia: empresasArray.length,
                empresasComPendencia: empresasArray
            };

        } catch (e) {
            console.error('[Dashboard] Erro ao carregar dados:', e);
            throw e;
        }
    }

    function loadKPIs() {
        const d = dashboardData;
        setText('kpi-empresas-ativas', d.total_empresas);
        setText('kpi-vidas', d.total_vidas);
        setText('kpi-asos-vencidos', d.total_asos_vencidos);
        setText('kpi-esocial-erros', d.total_erros_esocial);
        setText('kpi-empresas-com-pendencia', d.empresas_com_pendencia);
        setText('kpi-admissoes', d.admissoes);
        setText('kpi-demissoes', d.demissoes);
    }

    function setText(id, val) {
        const el = document.getElementById(id);
        if (el) el.textContent = val ?? 0;
    }

    function renderColunas() {
        const empresas = dashboardData.empresasComPendencia || [];

        const asoList = [];
        const esocialList = [];
        const documentoList = [];

        empresas.forEach(emp => {
            emp.pendencias.forEach(p => {
                if (p.tipo === 'aso') asoList.push(emp);
                else if (p.tipo === 'esocial') esocialList.push(emp);
                else if (p.tipo === 'documento') documentoList.push(emp);
            });
        });

        const asoUnicos = [...new Map(asoList.map(e => [e.id, e])).values()];
        const esocialUnicos = [...new Map(esocialList.map(e => [e.id, e])).values()];
        const documentoUnicos = [...new Map(documentoList.map(e => [e.id, e])).values()];

        setText('fila-count-aso', asoUnicos.length);
        setText('fila-count-esocial', esocialUnicos.length);
        setText('fila-count-documento', documentoUnicos.length);

        const totalEl = document.getElementById('fila-total-empresas');
        if (totalEl) totalEl.textContent = empresas.length + ' empresa' + (empresas.length !== 1 ? 's' : '') + ' com pendência';

        renderLista('fila-lista-aso', asoUnicos, 'aso', 'sso');
        renderLista('fila-lista-esocial', esocialUnicos, 'esocial', 'fechamentos');
        renderLista('fila-lista-documento', documentoUnicos, 'documento', 'documentos');

        aplicarFiltro(_filtroAtivo);
    }

    function renderLista(containerId, empresas, tipo, destinoView) {
        const container = document.getElementById(containerId);
        if (!container) return;

        if (empresas.length === 0) {
            container.innerHTML = '<div class="text-[10px] text-content-muted text-center py-4">Nenhum ' + (tipo === 'aso' ? 'ASO vencido' : tipo === 'esocial' ? 'erro eSocial' : 'documento faltando') + '</div>';
            return;
        }

        container.innerHTML = empresas.map(emp => {
            const pendTipo = emp.pendencias.find(p => p.tipo === tipo);
            const label = pendTipo ? pendTipo.detalhe : '';

            return `
                <div class="flex items-center justify-between p-2.5 rounded-lg border border-surface-border/30 hover:bg-surface-element/40 transition-colors group cursor-pointer"
                     onclick="AFAAdmin.NavigationModule.switchView('${destinoView}')">
                    <div class="flex-1 min-w-0">
                        <p class="text-xs font-bold text-content-primary truncate">${emp.nome}</p>
                        <p class="text-[9px] text-content-muted truncate">${label}</p>
                    </div>
                    <i class="ph ph-arrow-right text-content-muted text-xs group-hover:text-afa-brand transition-colors shrink-0 ml-2"></i>
                </div>`;
        }).join('');
    }

    function aplicarFiltro(filtro) {
        _filtroAtivo = filtro;

        document.querySelectorAll('.fila-filtro-btn').forEach(btn => {
            const f = btn.getAttribute('data-filtro');
            if (f === filtro) {
                btn.className = 'fila-filtro-btn text-[10px] font-bold px-3 py-1.5 rounded-full border transition-colors cursor-pointer bg-afa-brand text-white border-afa-brand';
            } else {
                btn.className = 'fila-filtro-btn text-[10px] font-bold px-3 py-1.5 rounded-full border border-surface-border text-content-muted hover:border-' + (f === 'aso' ? 'red' : f === 'esocial' ? 'orange' : 'yellow') + '-500 hover:text-' + (f === 'aso' ? 'red' : f === 'esocial' ? 'orange' : 'yellow') + '-500 transition-colors cursor-pointer';
            }
        });

        document.querySelectorAll('.fila-coluna').forEach(col => {
            const tipo = col.getAttribute('data-tipo');
            if (filtro === 'todas' || filtro === tipo) {
                col.style.display = 'block';
            } else {
                col.style.display = 'none';
            }
        });
    }

    function initFiltros() {
        document.querySelectorAll('.fila-filtro-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                aplicarFiltro(this.getAttribute('data-filtro'));
            });
        });
    }

    return {
        init: async function() {
            if (_initialized) return;
            if (!document.getElementById('view-dashboard') && !document.getElementById('kpi-empresas-ativas')) {
                return;
            }
            try {
                await fetchDashboardData();
                loadKPIs();
                renderColunas();
                initFiltros();
                _initialized = true;
            } catch (e) {
                console.error('[DashboardModule] Falha na inicialização', e);
            }
        },

        refresh: async function() {
            _initialized = false;
            try {
                await fetchDashboardData();
                loadKPIs();
                renderColunas();
                _initialized = true;
            } catch (e) {
                console.error('[DashboardModule] Falha no refresh', e);
            }
        },

        destroy: function() {
            dashboardData = {};
            _initialized = false;
        }
    };
})();