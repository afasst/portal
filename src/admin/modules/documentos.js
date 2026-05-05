// ============================================
// MÓDULO DOCUMENTOS TÉCNICOS E PROGRAMAS
// Interface de Dashboard de Engenharia (Inventário e Plano de Ação)
// ============================================

if (!window.AFAAdmin) window.AFAAdmin = {};

AFAAdmin.DocumentosModule = {
    initialized: false,
    currentEmpresaId: null,
    ghesMap: {},

    init: async function() {
        if (this.initialized) return;
        console.log('[DocumentosModule] Inicializado v2');
        
        // Garante que os filtros estão carregados
        if (window.AFAAdmin && AFAAdmin.carregarFiltros) {
            await AFAAdmin.carregarFiltros();
        }

        // Renderiza placeholders iniciais
        this.renderInitialPlaceholders();
        
        this.initialized = true;
    },

    renderInitialPlaceholders: function() {
        ['lista-pgr-arquivos', 'lista-pcmso-arquivos'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.innerHTML = this.renderPlaceholder();
        });
    },

    onEmpresaChange: function() {
        const empId = document.getElementById('filtro-pgr-empresa').value;
        this.currentEmpresaId = empId;
        
        // Se mudou a empresa, recarrega a lista de arquivos do repositório
        if (empId) {
            this.carregarArquivos('pgr');
            this.carregarEngenharia();
        } else {
            document.getElementById('lista-pgr-arquivos').innerHTML = this.renderPlaceholder();
        }
    },

    renderPlaceholder: function() {
        return `
            <div class="p-8 text-center border-2 border-dashed border-surface-border rounded-2xl opacity-50">
                <i class="ph ph-file-pdf text-4xl mb-2 block"></i>
                <p class="text-xs font-bold uppercase tracking-widest">Nenhum documento carregado</p>
                <p class="text-[10px] text-content-muted">Selecione uma empresa para visualizar o repositório.</p>
            </div>
        `;
    },

    voltarParaLista: function() {
        document.getElementById('pgr-elaboration-view').classList.add('hidden');
        document.getElementById('pgr-list-view').classList.remove('hidden');
    },

    iniciarElaboracao: async function() {
        this.iniciarWizardIntegrado();
    },

    carregarEngenharia: async function() {
        const { data: ghes } = await window.supabase.from('ghe').select('*').eq('empresa_id', this.currentEmpresaId);
        if (!ghes) return;
        
        this.ghesMap = {};
        ghes.forEach(g => this.ghesMap[g.id] = g.nome);

        const gheIds = ghes.map(g => g.id);
        const { data: inventario } = await window.supabase.from('pgr_inventario').select('*, base_conhecimento_riscos(*)').in('id_ghe', gheIds);
        const { data: plano } = await window.supabase.from('pgr_plano_acao').select('*').eq('empresa_id', this.currentEmpresaId);

        // Atualizar KPIs
        const criticos = inventario ? inventario.filter(i => ((i.probabilidade || 1) + (i.severidade || 1)) >= 5).length : 0;
        const medios = inventario ? inventario.filter(i => ((i.probabilidade || 1) + (i.severidade || 1)) === 4).length : 0;
        const pendentes = plano ? plano.filter(p => p.status !== 'Concluído').length : 0;
        const scoreMedio = plano?.length ? (plano.reduce((acc, p) => acc + (p.score_gut || 0), 0) / plano.length).toFixed(0) : 0;

        document.getElementById('pgr-kpi-criticos').innerText = criticos;
        document.getElementById('pgr-kpi-acoes').innerText = pendentes;
        document.getElementById('pgr-kpi-ghes').innerText = ghes.length;
        document.getElementById('pgr-kpi-score').innerText = scoreMedio;

        this.renderInventarioCards(inventario, ghes);
        this.carregarPlanoAcao();
    },

    renderInventarioCards: function(data, ghes) {
        const container = document.getElementById('pgr-inventario-cards');
        if (!data || !data.length) {
            container.innerHTML = `<div class="p-12 text-center text-content-muted bg-surface-element/10 rounded-2xl border-2 border-dashed border-surface-border">Nenhum risco detectado. Clique no botão de IA.</div>`;
            return;
        }

        // Agrupar por GHE
        const grouped = {};
        data.forEach(item => {
            const gheId = item.id_ghe;
            if (!grouped[gheId]) grouped[gheId] = [];
            grouped[gheId].push(item);
        });

        const optionsGhe = ghes.map(g => `<option value="${g.id}">${g.nome}</option>`).join('');

        container.innerHTML = Object.entries(grouped).map(([gheId, risks]) => {
            const gheNome = this.ghesMap[gheId] || 'Setor Não Identificado';
            return `
                <div class="pgr-card">
                    <div class="flex items-center justify-between mb-4">
                        <h5 class="font-black text-sm uppercase tracking-wider text-afa-brand flex items-center gap-2">
                            <i class="ph ph-factory text-lg"></i> ${gheNome}
                        </h5>
                        <div class="flex items-center gap-2">
                            <span class="text-[10px] font-black px-2 py-1 bg-surface-element rounded text-content-muted">${risks.length} RISCO(S)</span>
                        </div>
                    </div>
                    <div class="overflow-x-auto">
                        <table class="w-full text-[11px] text-left">
                            <thead class="text-content-muted font-black uppercase text-[9px]">
                                <tr class="border-b border-surface-border/50 text-afa-brand">
                                    <th class="pb-2">Fator de Risco / Perigo / Grupo</th>
                                    <th class="pb-2">Fonte Geradora / Possíveis Lesões</th>
                                    <th class="pb-2">Medidas de Controle Existentes</th>
                                    <th class="pb-2 text-center w-12">P</th>
                                    <th class="pb-2 text-center w-12">S</th>
                                    <th class="pb-2 text-center w-28">Nível de Risco</th>
                                    <th class="pb-2 text-center w-10"></th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-surface-border/30">
                                ${risks.map(item => {
                                    const nivel = (item.probabilidade || 1) + (item.severidade || 1);
                                    let cor = nivel <= 3 ? 'text-green-500' : (nivel <= 4 ? 'text-yellow-500' : 'text-red-500 font-bold');
                                    let label = nivel <= 3 ? 'Baixo' : (nivel <= 4 ? 'Médio' : 'Alto');
                                    const nomeRisco = item.perigo_fator_risco || item.base_conhecimento_riscos?.perigo_fator_risco || 'Risco não identificado';
                                    const grupoRisco = item.grupo_risco || item.base_conhecimento_riscos?.grupo_risco || 'Outros';
                                    
                                    return `
                                        <tr class="hover:bg-surface-element transition-colors">
                                            <td class="py-3 pr-4">
                                                <div class="flex flex-col gap-0.5">
                                                    <span class="text-[8px] font-black uppercase text-content-muted tracking-tight flex items-center gap-1">
                                                        <span class="w-1.5 h-1.5 rounded-full ${grupoRisco === 'Biológico' ? 'bg-green-500' : (grupoRisco === 'Químico' ? 'bg-red-500' : (grupoRisco === 'Ergonômico' ? 'bg-blue-500' : 'bg-afa-brand'))}"></span>
                                                        ${grupoRisco} - Cargo: ${item.funcao_nome || 'N/D'}
                                                    </span>
                                                    <input type="text" value="${nomeRisco}" onchange="AFAAdmin.DocumentosModule.updateMatrix('${item.id}', 'perigo_fator_risco', this.value)" class="bg-transparent border-none focus:ring-0 w-full p-0 font-bold text-content-primary text-xs">
                                                </div>
                                            </td>
                                            <td class="py-3 pr-4">
                                                <div class="flex flex-col gap-1">
                                                    <input type="text" value="${item.fonte_geradora || item.base_conhecimento_riscos?.fontes_geradoras_padrao || ''}" 
                                                           onchange="AFAAdmin.DocumentosModule.updateMatrix('${item.id}', 'fonte_geradora', this.value)" 
                                                           class="bg-surface-element/30 border-none rounded-lg text-[10px] px-2 py-1 focus:ring-1 focus:ring-afa-brand" placeholder="Fonte Geradora">
                                                    <input type="text" value="${item.lesoes_agravos || item.base_conhecimento_riscos?.consequencias_possiveis || ''}" 
                                                           onchange="AFAAdmin.DocumentosModule.updateMatrix('${item.id}', 'lesoes_agravos', this.value)" 
                                                           class="bg-surface-element/30 border-none rounded-lg text-[10px] px-2 py-1 focus:ring-1 focus:ring-afa-brand" placeholder="Lesões/Agravos">
                                                </div>
                                            </td>
                                            <td class="py-3 pr-4">
                                                <textarea onchange="AFAAdmin.DocumentosModule.updateMatrix('${item.id}', 'medidas_preexistentes', this.value)" 
                                                          class="w-full bg-surface-element/30 border-none rounded-xl text-[10px] px-3 py-2 focus:ring-1 focus:ring-afa-brand resize-none" rows="2" 
                                                          placeholder="Medidas já existentes na empresa...">${item.medidas_preexistentes || ''}</textarea>
                                            </td>
                                            <td class="py-3 text-center">
                                                <select onchange="AFAAdmin.DocumentosModule.updateMatrix('${item.id}', 'probabilidade', this.value)" class="matrix-badge">
                                                    <option ${item.probabilidade==1?'selected':''}>1</option>
                                                    <option ${item.probabilidade==2?'selected':''}>2</option>
                                                    <option ${item.probabilidade==3?'selected':''}>3</option>
                                                </select>
                                            </td>
                                            <td class="py-3 text-center">
                                                <select onchange="AFAAdmin.DocumentosModule.updateMatrix('${item.id}', 'severidade', this.value)" class="matrix-badge">
                                                    <option ${item.severidade==1?'selected':''}>1</option>
                                                    <option ${item.severidade==2?'selected':''}>2</option>
                                                    <option ${item.severidade==3?'selected':''}>3</option>
                                                </select>
                                            </td>
                                            <td class="py-3 text-center">
                                                <span class="${cor} px-2.5 py-1 rounded-full bg-surface-element/50 border border-surface-border/30 text-[9px] font-black uppercase tracking-tighter shadow-sm">
                                                    ${label} (${nivel})
                                                </span>
                                            </td>
                                            <td class="py-3 text-right">
                                                <button onclick="AFAAdmin.DocumentosModule.deletarRisco('${item.id}')" class="w-7 h-7 flex items-center justify-center text-content-muted hover:text-red-500 hover:bg-red-500/10 rounded transition-all">
                                                    <i class="ph ph-trash-simple"></i>
                                                </button>
                                            </td>
                                        </tr>
                                    `;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        }).join('');
    },

    // ============================================
    // NOVO MOTOR DE ELABORAÇÃO GUIADA (NR1 WIZARD)
    // ============================================
    // ============================================
    // NOVO FLUXO UNIFICADO (PGR + PCMSO)
    // ============================================
    unifiedState: {
        step: 1,
        ghes: [],
        funcoes: [],
        inventario: [],
        planoAcao: [],
        pcmsoMatriz: [],
        versao: 1,
        data_revisao: null,
        metadata: {
            pgr_objetivo: 'Estabelecer as diretrizes e requisitos para o gerenciamento de riscos ocupacionais da empresa, visando à prevenção de acidentes e doenças do trabalho, conforme Norma Regulamentadora nº 01 (NR-01).',
            pgr_metodologia: 'A avaliação dos riscos ocupacionais é realizada por meio de Matriz de Risco 3×3, onde o Nível de Risco é obtido pela SOMA da Probabilidade (P) com a Severidade (S). Probabilidade: 1 = Improvável, 2 = Possível, 3 = Provável. Severidade: 1 = Leve, 2 = Moderada, 3 = Grave. Nível = P + S (escala 2 a 6). Classificação: 2–3 = Baixo (aceitável com monitoramento), 4 = Médio (requer medidas de controle), 5–6 = Alto (ação imediata obrigatória).',
            pcmso_objetivo: 'Promoção e preservação da saúde do conjunto dos trabalhadores da empresa, por meio de rastreamento e diagnóstico precoce dos agravos à saúde relacionados ao trabalho, conforme Norma Regulamentadora nº 07 (NR-07).',
            base_normativa: 'NR-01 (PGR), NR-07 (PCMSO), NR-09 (Agentes Ambientais), NR-15 (Insalubridade), NR-17 (Ergonomia).'
        }
    },

    // Helper: Classificação de Risco (soma 3x3)
    classificarRisco: function(p, s) {
        const nivel = (p || 1) + (s || 1);
        if (nivel <= 3) return { nivel, label: 'Baixo', cor: 'green', css: 'text-green-500 bg-green-500/10' };
        if (nivel === 4) return { nivel, label: 'Médio', cor: 'yellow', css: 'text-yellow-500 bg-yellow-500/10' };
        return { nivel, label: 'Alto', cor: 'red', css: 'text-red-500 bg-red-500/10' };
    },

    // Validação obrigatória antes de avançar steps
    validarInventario: function() {
        const erros = [];
        this.unifiedState.inventario.forEach((r, i) => {
            const n = i + 1;
            if (!r.fonte_geradora || r.fonte_geradora.trim() === '') erros.push(`Risco ${n}: sem fonte geradora`);
            if (!r.lesoes_agravos || r.lesoes_agravos.trim() === '') erros.push(`Risco ${n}: sem lesão/agravo`);
            if (!r.exposicao_qualitativa || r.exposicao_qualitativa.trim() === '') erros.push(`Risco ${n}: sem exposição qualitativa`);
            if (!r.grupo_exposto || r.grupo_exposto.trim() === '') erros.push(`Risco ${n}: sem grupo exposto`);
            if (!r.probabilidade || !r.severidade) erros.push(`Risco ${n}: sem P ou S`);
        });
        return erros;
    },

    validarPlanoAcao: function() {
        const erros = [];
        // Todo risco médio ou alto deve ter ação
        this.unifiedState.inventario.forEach(r => {
            const cls = this.classificarRisco(r.probabilidade, r.severidade);
            if (cls.label !== 'Baixo') {
                const temAcao = this.unifiedState.planoAcao.find(a => a.risco === r.perigo_fator_risco && a.medida && a.medida.trim() !== '');
                if (!temAcao) erros.push(`Risco "${r.perigo_fator_risco}" (${cls.label}) sem ação no plano`);
            }
        });
        this.unifiedState.planoAcao.forEach((a, i) => {
            if (!a.medida || a.medida.trim() === '') erros.push(`Ação ${i+1}: descrição vazia — descreva a medida corretiva`);
        });
        return erros;
    },

    iniciarWizardIntegrado: async function() {
        const empId = document.getElementById('filtro-pgr-empresa').value;
        if (!empId) return AFAAdmin.showToast('Selecione uma empresa primeiro.', 'warning');
        
        this.currentEmpresaId = empId;
        const { data: emp } = await window.supabase.from('empresas').select('nome_fantasia').eq('id', empId).single();
        document.getElementById('pgr-empresa-nome').innerText = `Gestão Integrada - ${emp?.nome_fantasia || 'Empresa'}`;

        AFAAdmin.showToast('Iniciando Inteligência AFA (NR1 + NR7)...', 'info');
        
        // Limpar estado preservando metadata
        const meta = this.unifiedState.metadata;
        this.unifiedState = { step: 1, ghes: [], funcoes: [], inventario: [], planoAcao: [], pcmsoMatriz: [], versao: 1, data_revisao: null, metadata: meta };

        // Carregar estrutura base da empresa
        const { data: ghes } = await window.supabase.from('ghe').select('*').eq('empresa_id', this.currentEmpresaId);
        this.unifiedState.ghes = ghes || [];

        // Exibir View de Elaboração
        document.getElementById('pgr-list-view').classList.add('hidden');
        document.getElementById('pgr-elaboration-view').classList.remove('hidden');
        document.getElementById('pgr-dashboard-content').classList.add('hidden');
        document.getElementById('unified-wizard-container').classList.remove('hidden');

        this.uProximo(1);
    },

    uProximo: async function(step) {
        // Validações de bloqueio antes de avançar
        if (step === 3 && this.unifiedState.step === 2) {
            const erros = this.validarInventario();
            if (erros.length > 0) {
                AFAAdmin.showToast('Corrija antes de avançar: ' + erros[0], 'error');
                return;
            }
        }
        if (step === 4 && this.unifiedState.step === 3) {
            const erros = this.validarPlanoAcao();
            if (erros.length > 0) {
                AFAAdmin.showToast('Corrija antes de avançar: ' + erros[0], 'error');
                return;
            }
        }

        this.unifiedState.step = step;
        
        // Atualizar Progress Bar e Círculos
        for(let i=1; i<=4; i++) {
            const circle = document.getElementById(`u-step-${i}-circle`);
            const bar = document.getElementById(`u-progress-bar-${i-1}`);
            const stepDiv = document.getElementById(`u-step-${i}`);
            
            if(i < step) {
                if(circle) {
                    circle.className = "w-10 h-10 rounded-full bg-green-500 text-white flex items-center justify-center font-black z-10 shadow-lg transition-all";
                    circle.innerHTML = '<i class="ph ph-check"></i>';
                }
                if(bar) bar.style.width = "100%";
            } else if (i === step) {
                if(circle) {
                    circle.className = "w-10 h-10 rounded-full bg-afa-brand text-white flex items-center justify-center font-black z-10 shadow-lg shadow-afa-brand/20 transition-all";
                    circle.innerHTML = i;
                }
                if(bar) bar.style.width = "0%";
            } else {
                if(circle) {
                    circle.className = "w-10 h-10 rounded-full bg-surface-element text-content-muted flex items-center justify-center font-black z-10 border border-surface-border transition-all";
                    circle.innerHTML = i;
                }
                if(bar) bar.style.width = "0%";
            }
            
            if(stepDiv) stepDiv.classList.toggle('hidden', i !== step);
        }

        // Renderizar conteúdo do passo atual
        if (step === 1) this.uRenderStep1();
        if (step === 2) this.uRenderStep2();
        if (step === 3) this.uRenderStep3();
        if (step === 4) this.uRenderStep4();
        
        window.scrollTo({ top: 0, behavior: 'smooth' });
    },

    uRenderStep1: async function() {
        const gheCont = document.getElementById('u-step1-ghes');
        const funcCont = document.getElementById('u-step1-funcoes');

        gheCont.innerHTML = this.unifiedState.ghes.map(g => `
            <div class="p-3 bg-surface-element/50 rounded-lg flex justify-between items-center border border-surface-border mb-2">
                <span class="text-xs font-black">${g.nome}</span>
                <i class="ph ph-check-circle text-green-500"></i>
            </div>
        `).join('') || '<p class="text-[10px] text-content-muted">Nenhum GHE cadastrado.</p>';

        const { data: funcoes } = await window.supabase.from('trabalhadores').select('cargo, cbo').eq('empresa_id', this.currentEmpresaId);
        const uniqueFunc = [...new Set(funcoes?.map(f => f.cargo))].filter(Boolean);
        
        funcCont.innerHTML = uniqueFunc.map(f => `
            <div class="p-3 bg-surface-element/50 rounded-lg flex justify-between items-center border border-surface-border mb-2">
                <span class="text-xs font-black">${f}</span>
                <i class="ph ph-check-circle text-green-500"></i>
            </div>
        `).join('') || '<p class="text-[10px] text-content-muted">Nenhuma função detectada.</p>';
    },

    uRenderStep2: async function() {
        const container = document.getElementById('u-step2-inventario');
        container.innerHTML = '<div class="p-12 text-center animate-pulse text-afa-brand font-black">Motor AFA cruzando riscos...</div>';

        if (this.unifiedState.inventario.length === 0) {
            const { data: base } = await window.supabase.from('base_conhecimento_riscos').select('*');
            this.unifiedState.inventario = base.map(b => ({
                id_temp: Math.random().toString(36).substr(2, 9),
                perigo_fator_risco: b.perigo_fator_risco,
                grupo_risco: b.grupo_risco,
                fonte_geradora: b.fontes_geradoras_padrao,
                lesoes_agravos: b.consequencias_possiveis,
                medidas_preexistentes: 'Uso de EPIs básicos e treinamentos.',
                probabilidade: 2,
                severidade: 2,
                ghe_id: this.unifiedState.ghes[0]?.id
            }));
        }

        container.innerHTML = this.unifiedState.inventario.map((r, idx) => {
            const cls = this.classificarRisco(r.probabilidade, r.severidade);
            return `
            <div class="card p-5 bg-surface-card/50 border-l-4 ${cls.cor === 'red' ? 'border-red-500' : cls.cor === 'yellow' ? 'border-yellow-500' : 'border-green-500'} mb-4">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                    <div>
                        <p class="text-[9px] font-black text-afa-brand uppercase tracking-widest">${r.grupo_risco}</p>
                        <h5 class="font-black text-xs text-content-primary">${r.perigo_fator_risco}</h5>
                    </div>
                    <div class="flex items-center justify-end gap-4">
                        <div class="text-center">
                            <p class="text-[8px] font-black text-content-muted uppercase mb-1">P + S = Nível</p>
                            <div class="flex gap-1 items-center">
                                <select onchange="AFAAdmin.DocumentosModule.unifiedState.inventario[${idx}].probabilidade = parseInt(this.value); AFAAdmin.DocumentosModule.uRenderStep2()" class="bg-surface-element border-none rounded text-[10px] p-1 font-black">
                                    <option value="1" ${r.probabilidade==1?'selected':''}>1</option>
                                    <option value="2" ${r.probabilidade==2?'selected':''}>2</option>
                                    <option value="3" ${r.probabilidade==3?'selected':''}>3</option>
                                </select>
                                <span class="text-content-muted font-black">+</span>
                                <select onchange="AFAAdmin.DocumentosModule.unifiedState.inventario[${idx}].severidade = parseInt(this.value); AFAAdmin.DocumentosModule.uRenderStep2()" class="bg-surface-element border-none rounded text-[10px] p-1 font-black">
                                    <option value="1" ${r.severidade==1?'selected':''}>1</option>
                                    <option value="2" ${r.severidade==2?'selected':''}>2</option>
                                    <option value="3" ${r.severidade==3?'selected':''}>3</option>
                                </select>
                                <span class="text-content-muted font-black">=</span>
                                <span class="px-3 py-1 rounded-lg ${cls.css} text-xs font-black">${cls.nivel} ${cls.label}</span>
                            </div>
                        </div>
                        <button onclick="AFAAdmin.DocumentosModule.unifiedState.inventario.splice(${idx},1); AFAAdmin.DocumentosModule.uRenderStep2()" class="text-red-500 hover:bg-red-500/10 p-2 rounded-lg transition-all"><i class="ph ph-trash"></i></button>
                    </div>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <p class="text-[8px] font-black text-content-muted uppercase">Fonte Geradora *</p>
                        <textarea onchange="AFAAdmin.DocumentosModule.unifiedState.inventario[${idx}].fonte_geradora = this.value" 
                                  class="w-full bg-surface-element/30 border-none rounded-lg text-[10px] p-2 resize-none h-14">${r.fonte_geradora || ''}</textarea>
                    </div>
                    <div>
                        <p class="text-[8px] font-black text-content-muted uppercase">Lesões / Agravos *</p>
                        <textarea onchange="AFAAdmin.DocumentosModule.unifiedState.inventario[${idx}].lesoes_agravos = this.value" 
                                  class="w-full bg-surface-element/30 border-none rounded-lg text-[10px] p-2 resize-none h-14">${r.lesoes_agravos || ''}</textarea>
                    </div>
                    <div>
                        <p class="text-[8px] font-black text-content-muted uppercase">Medidas Existentes</p>
                        <textarea onchange="AFAAdmin.DocumentosModule.unifiedState.inventario[${idx}].medidas_preexistentes = this.value" 
                                  class="w-full bg-surface-element/30 border-none rounded-lg text-[10px] p-2 resize-none h-14">${r.medidas_preexistentes || ''}</textarea>
                    </div>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                    <div>
                        <p class="text-[8px] font-black text-content-muted uppercase">Exposição Qualitativa</p>
                        <input type="text" value="${r.exposicao_qualitativa || 'Habitual e permanente'}" onchange="AFAAdmin.DocumentosModule.unifiedState.inventario[${idx}].exposicao_qualitativa = this.value" 
                               class="w-full bg-surface-element/30 border-none rounded-lg text-[10px] p-2">
                    </div>
                    <div>
                        <p class="text-[8px] font-black text-content-muted uppercase">Grupo Exposto</p>
                        <input type="text" value="${r.grupo_exposto || 'Todos os trabalhadores do GHE'}" onchange="AFAAdmin.DocumentosModule.unifiedState.inventario[${idx}].grupo_exposto = this.value" 
                               class="w-full bg-surface-element/30 border-none rounded-lg text-[10px] p-2">
                    </div>
                </div>
            </div>`;
        }).join('');
    },

    uRenderStep3: async function() {
        const tbody = document.getElementById('u-step3-plano-body');
        if (this.unifiedState.planoAcao.length === 0) {
            this.unifiedState.planoAcao = this.unifiedState.inventario.map(r => ({
                id_temp: Math.random().toString(36).substr(2, 9),
                risco: r.perigo_fator_risco,
                medida: '',
                tipo_medida: 'Administrativa',
                responsavel: 'RH / TST Local',
                prazo: new Date(Date.now() + 30*24*60*60*1000).toISOString().split('T')[0],
                g: 3, u: 3, t: 3, status: 'Pendente'
            }));
        }

        tbody.innerHTML = this.unifiedState.planoAcao.map((p, idx) => `
            <tr>
                <td class="p-4 font-black text-[10px] text-content-muted">${p.risco}</td>
                <td class="p-4">
                    <select onchange="AFAAdmin.DocumentosModule.unifiedState.planoAcao[${idx}].tipo_medida = this.value" class="bg-surface-element/50 border-none rounded-lg text-[9px] w-full p-2">
                        <option value="Eliminação" ${p.tipo_medida=='Eliminação'?'selected':''}>Eliminação</option>
                        <option value="Substituição" ${p.tipo_medida=='Substituição'?'selected':''}>Substituição</option>
                        <option value="Engenharia" ${p.tipo_medida=='Engenharia'?'selected':''}>Engenharia</option>
                        <option value="Administrativa" ${p.tipo_medida=='Administrativa'?'selected':''}>Administrativa</option>
                        <option value="EPI" ${p.tipo_medida=='EPI'?'selected':''}>EPI</option>
                    </select>
                </td>
                <td class="p-4"><textarea onchange="AFAAdmin.DocumentosModule.unifiedState.planoAcao[${idx}].medida = this.value" class="bg-surface-element/30 border-none rounded-lg text-[10px] p-2 w-full h-12">${p.medida}</textarea></td>
                <td class="p-4">
                    <select onchange="AFAAdmin.DocumentosModule.unifiedState.planoAcao[${idx}].responsavel = this.value" class="bg-surface-element/50 border-none rounded-lg text-[10px] w-full p-2">
                        <option value="RH / TST Local">RH / TST Local</option>
                        <option value="Amonique (AFA)">Amonique (AFA)</option>
                    </select>
                </td>
                <td class="p-4"><input type="date" value="${p.prazo}" onchange="AFAAdmin.DocumentosModule.unifiedState.planoAcao[${idx}].prazo = this.value" class="bg-surface-element/50 border-none rounded-lg text-[10px] w-full p-2"></td>
                <td class="p-4 text-center font-black text-afa-brand">${p.g * p.u * p.t}</td>
                <td class="p-4"><span class="badge bg-yellow-500/20 text-yellow-500 text-[8px] uppercase font-black">${p.status}</span></td>
            </tr>
        `).join('');
    },

    uRenderStep4: async function() {
        const container = document.getElementById('u-step4-pcmso');
        if (this.unifiedState.pcmsoMatriz.length === 0) {
            this.unifiedState.pcmsoMatriz = this.unifiedState.inventario.map(r => {
                return {
                    id_temp: Math.random().toString(36).substr(2, 9),
                    risco: r.perigo_fator_risco,
                    grupo: r.grupo_risco,
                    exames: '',
                    periodicidade: 'Anual',
                    tipo_exame: 'Admissional, Periódico, Retorno, Mudança de Risco, Demissional',
                    justificativa: `Exposição ao risco "${r.perigo_fator_risco}" (${r.grupo_risco}) identificado no inventário PGR.`
                };
            });
        }

        container.innerHTML = this.unifiedState.pcmsoMatriz.map((m, idx) => `
            <div class="card p-5 bg-surface-card/50 border-l-4 border-emerald-500 mb-4">
                <div class="flex items-center justify-between mb-3">
                    <div>
                        <p class="text-[8px] font-black text-emerald-500 uppercase tracking-widest">Risco PGR: ${m.grupo}</p>
                        <h5 class="font-black text-xs text-content-primary">${m.risco}</h5>
                    </div>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <p class="text-[8px] font-black text-content-muted uppercase">Exames Clínicos e Complementares *</p>
                        <textarea onchange="AFAAdmin.DocumentosModule.unifiedState.pcmsoMatriz[${idx}].exames = this.value" 
                                  class="w-full bg-surface-element/30 border-none rounded-lg text-[10px] p-2 resize-none h-16">${m.exames}</textarea>
                    </div>
                    <div>
                        <p class="text-[8px] font-black text-content-muted uppercase">Justificativa Técnica *</p>
                        <textarea onchange="AFAAdmin.DocumentosModule.unifiedState.pcmsoMatriz[${idx}].justificativa = this.value" 
                                  class="w-full bg-surface-element/30 border-none rounded-lg text-[10px] p-2 resize-none h-16">${m.justificativa}</textarea>
                    </div>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                    <div>
                        <p class="text-[8px] font-black text-content-muted uppercase">Periodicidade</p>
                        <input type="text" value="${m.periodicidade}" onchange="AFAAdmin.DocumentosModule.unifiedState.pcmsoMatriz[${idx}].periodicidade = this.value" 
                               class="w-full bg-surface-element/50 border-none rounded-lg text-[10px] px-3 py-2 font-bold">
                    </div>
                    <div>
                        <p class="text-[8px] font-black text-content-muted uppercase">Tipos de Exame</p>
                        <input type="text" value="${m.tipo_exame}" onchange="AFAAdmin.DocumentosModule.unifiedState.pcmsoMatriz[${idx}].tipo_exame = this.value" 
                               class="w-full bg-surface-element/50 border-none rounded-lg text-[10px] px-3 py-2 font-bold">
                    </div>
                </div>
            </div>
        `).join('');
    },

    uFinalizar: async function() {
        // ========================================
        // VALIDAÇÃO OBRIGATÓRIA ANTES DE SALVAR
        // ========================================
        const errosInv = this.validarInventario();
        const errosPlano = this.validarPlanoAcao();
        
        // Validar PCMSO: exame sem justificativa
        const errosPcmso = [];
        this.unifiedState.pcmsoMatriz.forEach((m, i) => {
            if (!m.justificativa || m.justificativa.trim() === '') errosPcmso.push(`Exame ${i+1} (${m.risco}): sem justificativa técnica`);
            if (!m.exames || m.exames.trim() === '') errosPcmso.push(`Exame ${i+1} (${m.risco}): sem exames definidos`);
        });

        const todosErros = [...errosInv, ...errosPlano, ...errosPcmso];
        if (todosErros.length > 0) {
            AFAAdmin.showToast('Bloqueado: ' + todosErros[0], 'error');
            console.warn('[PGR/PCMSO] Erros de validação:', todosErros);
            return;
        }

        AFAAdmin.showToast('Salvando Documentação Integrada...', 'info');
        try {
            for(const r of this.unifiedState.inventario) {
                // Upsert no Inventário (Garante rastreabilidade)
                const { data: invData } = await window.supabase.from('pgr_inventario').upsert({
                    empresa_id: this.currentEmpresaId,
                    id_ghe: r.ghe_id,
                    perigo_fator_risco: r.perigo_fator_risco,
                    grupo_risco: r.grupo_risco,
                    fonte_geradora: r.fonte_geradora,
                    lesoes_agravos: r.lesoes_agravos,
                    medidas_preexistentes: r.medidas_preexistentes,
                    exposicao_qualitativa: r.exposicao_qualitativa || 'Habitual e permanente',
                    grupo_exposto: r.grupo_exposto || 'Todos os trabalhadores do GHE',
                    probabilidade: r.probabilidade,
                    severidade: r.severidade,
                    necessidade_acao: true
                }, { onConflict: 'empresa_id, id_ghe, perigo_fator_risco' }).select().single();

                const acao = this.unifiedState.planoAcao.find(a => a.risco === r.perigo_fator_risco);
                if(acao && invData) {
                    await window.supabase.from('pgr_plano_acao').upsert({
                        empresa_id: this.currentEmpresaId,
                        inventario_id: invData.id,
                        medida_prevencao: acao.medida,
                        tipo_medida: acao.tipo_medida,
                        responsavel: acao.responsavel,
                        prazo: acao.prazo,
                        status: acao.status,
                        score_gut: acao.g * acao.u * acao.t
                    }, { onConflict: 'empresa_id, inventario_id' });
                }

                const matriz = this.unifiedState.pcmsoMatriz.find(m => m.risco === r.perigo_fator_risco);
                if(matriz && invData) {
                    await window.supabase.from('pcmso_exames').upsert({
                        empresa_id: this.currentEmpresaId,
                        inventario_id: invData.id,
                        exames: matriz.exames,
                        periodicidade: matriz.periodicidade,
                        tipo_exame: matriz.tipo_exame,
                        observacoes: matriz.justificativa
                    }, { onConflict: 'empresa_id, inventario_id' });
                }
            }

            // Logar geração nos documentos da empresa
            await window.supabase.from('documentos').insert([
                { empresa_id: this.currentEmpresaId, tipo: 'PGR', nome: `PGR Integrado v${this.unifiedState.versao || 1}`, status: 'Gerado via Portal' },
                { empresa_id: this.currentEmpresaId, tipo: 'PCMSO', nome: `PCMSO Integrado v${this.unifiedState.versao || 1}`, status: 'Gerado via Portal' }
            ]);

            AFAAdmin.showToast('Documentos Gerados e Salvos!', 'success');
            document.getElementById('unified-wizard-container').classList.add('hidden');
            this.carregarEngenharia();
            
            // Abrir PDFs para conferência final
            setTimeout(() => {
                this.gerarPDFInventario();
                setTimeout(() => this.gerarPDFPCMSO(), 1500);
            }, 500);
        } catch (e) {
            AFAAdmin.showToast('Erro ao salvar.', 'error');
        }
    },

    adicionarLinhaInventario: async function() {
        const gheIds = Object.keys(this.ghesMap);
        if (!gheIds.length) return AFAAdmin.showToast('Crie ao menos um setor (GHE) primeiro', 'error');

        const { data, error } = await window.supabase.from('pgr_inventario').insert({
            empresa_id: this.currentEmpresaId,
            id_ghe: gheIds[0],
            perigo_fator_risco: 'Novo Risco Identificado',
            probabilidade: 1,
            severidade: 1
        }).select().single();

        if (data) {
            AFAAdmin.showToast('Linha adicionada ao inventário', 'success');
            this.carregarEngenharia();
        }
    },

    gerarPDFInventario: async function() {
        AFAAdmin.showToast('Compilando Inventário Técnico PGR...', 'info');
        
        const { data: emp } = await window.supabase.from('empresas').select('*').eq('id', this.currentEmpresaId).single();
        const { data: ghes } = await window.supabase.from('ghe').select('*').eq('empresa_id', this.currentEmpresaId);
        const { data: inventario } = await window.supabase.from('pgr_inventario').select('*').eq('empresa_id', this.currentEmpresaId);

        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <html>
            <head>
                <title>PGR - Inventário de Riscos - ${emp.nome_fantasia}</title>
                <style>
                    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&display=swap');
                    body { font-family: 'Inter', sans-serif; color: #111; padding: 0; margin: 0; line-height: 1.6; }
                    .page { padding: 50px; page-break-after: always; min-height: 100vh; position: relative; }
                    .capa { display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; height: 100vh; }
                    .capa h1 { font-size: 42px; font-weight: 900; margin-bottom: 10px; text-transform: uppercase; }
                    .capa h2 { font-size: 18px; color: #666; margin-bottom: 50px; }
                    .section { margin-top: 40px; }
                    .section-title { background: #000; color: #fff; padding: 10px 20px; font-weight: 900; text-transform: uppercase; margin-bottom: 20px; }
                    table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 10px; }
                    th { background: #f0f0f0; border: 1px solid #ccc; padding: 10px; text-align: left; text-transform: uppercase; font-weight: 900; }
                    td { border: 1px solid #ccc; padding: 10px; vertical-align: top; }
                    .badge { font-weight: 900; padding: 2px 6px; border-radius: 4px; }
                    .footer { position: absolute; bottom: 30px; left: 0; right: 0; text-align: center; font-size: 10px; color: #999; }
                </style>
            </head>
            <body>
                <!-- CAPA -->
                <div class="page capa">
                    <div>
                        <p style="font-weight: 900; color: #afa; background: #000; display: inline-block; padding: 5px 15px; margin-bottom: 20px;">AFA CONSULTORIA SST</p>
                        <h1>PGR</h1>
                        <h2>PROGRAMA DE GERENCIAMENTO DE RISCOS</h2>
                        <div style="margin-top: 100px; text-align: left; border-left: 5px solid #000; padding-left: 20px;">
                            <p><strong>EMPRESA:</strong> ${emp.razao_social || emp.nome_fantasia}</p>
                            <p><strong>CNPJ:</strong> ${emp.cnpj}</p>
                            <p><strong>UNIDADE:</strong> MATRIZ</p>
                            <p><strong>DATA DE EMISSÃO:</strong> ${new Date().toLocaleDateString('pt-BR')}</p>
                            <p><strong>VALIDADE:</strong> ${new Date(new Date().setFullYear(new Date().getFullYear() + 2)).toLocaleDateString('pt-BR')}</p>
                            <p><strong>VERSÃO:</strong> ${this.unifiedState.versao || 1}</p>
                        </div>
                    </div>
                </div>

                <!-- OBJETIVO E METODOLOGIA -->
                <div class="page">
                    <div class="section">
                        <div class="section-title">1. Objetivo do Programa</div>
                        <p>${this.unifiedState.metadata.pgr_objetivo}</p>
                    </div>
                    <div class="section">
                        <div class="section-title">2. Metodologia de Avaliação de Riscos</div>
                        <p>${this.unifiedState.metadata.pgr_metodologia}</p>
                        <table style="margin-top: 15px; font-size: 11px;">
                            <thead><tr><th></th><th>Severidade 1 (Leve)</th><th>Severidade 2 (Moderada)</th><th>Severidade 3 (Grave)</th></tr></thead>
                            <tbody>
                                <tr><td style="font-weight:900">Probabilidade 1 (Improvável)</td><td style="background:#d4edda">2 - Baixo</td><td style="background:#d4edda">3 - Baixo</td><td style="background:#fff3cd">4 - Médio</td></tr>
                                <tr><td style="font-weight:900">Probabilidade 2 (Possível)</td><td style="background:#d4edda">3 - Baixo</td><td style="background:#fff3cd">4 - Médio</td><td style="background:#f8d7da">5 - Alto</td></tr>
                                <tr><td style="font-weight:900">Probabilidade 3 (Provável)</td><td style="background:#fff3cd">4 - Médio</td><td style="background:#f8d7da">5 - Alto</td><td style="background:#f8d7da">6 - Alto</td></tr>
                            </tbody>
                        </table>
                    </div>
                    <div class="section">
                        <div class="section-title">3. Base Normativa</div>
                        <p>Este documento foi elaborado em conformidade com a Norma Regulamentadora nº 01 (NR-01), Portaria SEPRT nº 6.730/20, e demais normas aplicáveis: ${this.unifiedState.metadata.base_normativa}.</p>
                    </div>
                    <div class="section">
                        <div class="section-title">4. Caracterização da Empresa</div>
                        <table>
                            <tr><td style="width:30%; font-weight:900">Razão Social</td><td>${emp.razao_social || emp.nome_fantasia}</td></tr>
                            <tr><td style="font-weight:900">CNPJ</td><td>${emp.cnpj}</td></tr>
                            <tr><td style="font-weight:900">CNAE / Atividade</td><td>${emp.cnae || 'A definir'} - ${emp.atividade_principal || 'A definir'}</td></tr>
                            <tr><td style="font-weight:900">Grau de Risco</td><td>${emp.grau_risco || 'A definir'}</td></tr>
                            <tr><td style="font-weight:900">Endereço</td><td>${emp.endereco_logradouro || 'A definir'}</td></tr>
                        </table>
                    </div>
                </div>

                <!-- INVENTÁRIO POR GHE -->
                ${ghes.map(ghe => {
                    const risks = inventario.filter(r => r.id_ghe === ghe.id);
                    if(risks.length === 0) return '';
                    return `
                        <div class="page">
                            <div class="section-title">Inventário de Riscos - GHE: ${ghe.nome}</div>
                            <table>
                                <thead>
                                    <tr>
                                        <th style="width: 25%">Fator de Risco / Cargo</th>
                                        <th style="width: 25%">Fonte / Danos</th>
                                        <th style="width: 30%">Medidas Existentes</th>
                                        <th style="width: 20%; text-align: center;">Avaliação (P + S)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${risks.map(r => `
                                        <tr>
                                            <td><strong>${r.perigo_fator_risco}</strong><br/><small>${r.grupo_risco}</small><br/><br/><strong>Cargo:</strong> ${r.funcao_nome || 'Diversos'}</td>
                                            <td>
                                                <strong>Fonte:</strong> ${r.fonte_geradora}<br/><br/>
                                                <strong>Danos:</strong> ${r.lesoes_agravos || 'N/D'}<br/><br/>
                                                <strong>Grupo Exposto:</strong> ${r.grupo_exposto || 'Todos do GHE'}<br/>
                                                <strong>Exposição:</strong> ${r.exposicao_qualitativa || 'Habitual/Permanente'}
                                            </td>
                                            <td>${r.medidas_preexistentes}</td>
                                            <td style="text-align: center">
                                                P: ${r.probabilidade} + S: ${r.severidade}<br/>
                                                <div style="margin-top: 10px; font-weight: 900; font-size: 14px;">Nível: ${(r.probabilidade||1) + (r.severidade||1)}</div>
                                                <div style="font-size: 9px; margin-top: 4px;">${((r.probabilidade||1)+(r.severidade||1)) <= 3 ? 'BAIXO' : ((r.probabilidade||1)+(r.severidade||1)) === 4 ? 'MÉDIO' : 'ALTO'}</div>
                                            </td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    `;
                }).join('')}

                <!-- ASSINATURAS -->
                <div class="page">
                    <div class="section">
                        <div class="section-title">Responsabilidade Técnica</div>
                        <div style="margin-top: 100px; display: flex; justify-content: space-between;">
                            <div style="width: 45%; border-top: 1px solid #000; text-align: center; padding-top: 10px;">
                                <p><strong>Amonique de Souza</strong></p>
                                <p>Responsável Técnica AFA</p>
                            </div>
                            <div style="width: 45%; border-top: 1px solid #000; text-align: center; padding-top: 10px;">
                                <p><strong>Responsável pela Empresa</strong></p>
                                <p>${emp.nome_fantasia}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </body>
            </html>
        `);
        printWindow.document.close();
        setTimeout(() => printWindow.print(), 1000);
    },

    gerarPDFPlanoAcao: async function() {
        AFAAdmin.showToast('Gerando Cronograma de Ações PGR...', 'info');
        
        const { data: emp } = await window.supabase.from('empresas').select('*').eq('id', this.currentEmpresaId).single();
        const { data: plano } = await window.supabase.from('pgr_plano_acao')
            .select('*, pgr_inventario(*)')
            .eq('empresa_id', this.currentEmpresaId)
            .order('score_gut', { ascending: false });

        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <html>
            <head>
                <title>PGR - Plano de Ação - ${emp.nome_fantasia}</title>
                <style>
                    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&display=swap');
                    body { font-family: 'Inter', sans-serif; padding: 40px; font-size: 10px; }
                    .header { background: #000; color: #fff; padding: 20px; margin-bottom: 30px; display: flex; justify-content: space-between; }
                    table { width: 100%; border-collapse: collapse; }
                    th { background: #f0f0f0; border: 1px solid #ccc; padding: 8px; text-align: left; text-transform: uppercase; }
                    td { border: 1px solid #ccc; padding: 8px; }
                    .gut-badge { font-weight: 900; color: #afa; background: #000; padding: 2px 5px; border-radius: 3px; }
                </style>
            </head>
            <body>
                <div class="header">
                    <div>
                        <h1 style="margin: 0; font-size: 18px;">CRONOGRAMA DE AÇÕES / PLANO DE AÇÃO</h1>
                        <p style="margin: 0;">PGR - PROGRAMA DE GERENCIAMENTO DE RISCOS</p>
                    </div>
                    <div style="text-align: right">
                        <p style="margin: 0; font-weight: 900;">${emp.nome_fantasia}</p>
                        <p style="margin: 0;">CNPJ: ${emp.cnpj}</p>
                    </div>
                </div>
                
                <table>
                    <thead>
                        <tr>
                            <th>Risco Vinculado</th>
                            <th>Tipo</th>
                            <th>Medida Corretiva / Preventiva</th>
                            <th>Responsável</th>
                            <th>Prazo</th>
                            <th style="text-align: center">GUT</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${plano.map(p => `
                            <tr>
                                <td><strong>${p.pgr_inventario?.perigo_fator_risco}</strong></td>
                                <td>${p.tipo_medida || 'Administrativa'}</td>
                                <td>${p.medida_prevencao}</td>
                                <td>${p.responsavel}</td>
                                <td>${p.prazo ? new Date(p.prazo).toLocaleDateString('pt-BR') : '-'}</td>
                                <td style="text-align: center"><span class="gut-badge">${p.score_gut}</span></td>
                                <td style="font-weight: 900; text-transform: uppercase;">${p.status}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </body>
            </html>
        `);
        printWindow.document.close();
        setTimeout(() => printWindow.print(), 1000);
    },
    carregarPlanoAcao: async function() {
        const tbody = document.getElementById('tabela-plano-body');
        tbody.innerHTML = '<tr><td colspan="9" class="p-8 text-center text-content-muted">Carregando plano de ação...</td></tr>';

        const { data, error } = await window.supabase.from('pgr_plano_acao')
            .select('*, pgr_inventario(*, base_conhecimento_riscos(perigo_fator_risco))')
            .eq('empresa_id', this.currentEmpresaId)
            .order('score_gut', { ascending: false });

        if (!data || !data.length) {
            tbody.innerHTML = '<tr><td colspan="9" class="p-8 text-center text-content-muted">Nenhuma ação mitigativa encontrada.</td></tr>';
            return;
        }

        tbody.innerHTML = data.map(item => {
            const score = item.score_gut || (item.gravidade_gut * item.urgencia_gut * item.tendencia_gut);
            let heatClass = score >= 60 ? 'gut-heat-high' : (score >= 30 ? 'gut-heat-med' : 'gut-heat-low');

            return `
                <tr class="hover:bg-surface-element transition-colors gut-heat-item ${heatClass}">
                    <td class="p-3 align-middle">
                        <p class="text-[10px] text-content-muted font-black uppercase truncate max-w-[150px]" title="${item.pgr_inventario?.perigo_fator_risco || item.pgr_inventario?.base_conhecimento_riscos?.perigo_fator_risco}">${item.pgr_inventario?.perigo_fator_risco || item.pgr_inventario?.base_conhecimento_riscos?.perigo_fator_risco || 'Risco'}</p>
                    </td>
                    <td class="p-3 align-middle">
                        <textarea onchange="AFAAdmin.DocumentosModule.updatePlano('${item.id}', 'medida_prevencao', this.value)" class="bg-transparent border-none focus:ring-0 w-full p-0 font-bold text-content-primary text-xs resize-none h-10">${item.medida_prevencao}</textarea>
                    </td>
                    <td class="p-3 align-middle">
                        <select onchange="AFAAdmin.DocumentosModule.updatePlano('${item.id}', 'responsavel', this.value)" class="bg-surface-element border-none text-[10px] font-bold rounded-lg px-2 py-1">
                            <option ${item.responsavel=='RH / TST Local'?'selected':''}>RH / TST Local</option>
                            <option ${item.responsavel=='Amonique (AFA SST)'?'selected':''}>Amonique (AFA SST)</option>
                            <option ${item.responsavel=='Diretoria da Empresa'?'selected':''}>Diretoria da Empresa</option>
                        </select>
                    </td>
                    <td class="p-3 text-center align-middle">
                        <input type="date" value="${item.prazo || ''}" onchange="AFAAdmin.DocumentosModule.updatePlano('${item.id}', 'prazo', this.value)" class="bg-transparent border-none text-[10px] font-bold w-full text-center">
                    </td>
                    <td class="p-3 text-center align-middle">
                        <select onchange="AFAAdmin.DocumentosModule.updatePlano('${item.id}', 'gravidade_gut', this.value)" class="matrix-badge">
                            ${[1,2,3,4,5].map(v => `<option value="${v}" ${item.gravidade_gut==v?'selected':''}>${v}</option>`).join('')}
                        </select>
                    </td>
                    <td class="p-3 text-center align-middle">
                        <select onchange="AFAAdmin.DocumentosModule.updatePlano('${item.id}', 'urgencia_gut', this.value)" class="matrix-badge">
                            ${[1,2,3,4,5].map(v => `<option value="${v}" ${item.urgencia_gut==v?'selected':''}>${v}</option>`).join('')}
                        </select>
                    </td>
                    <td class="p-3 text-center align-middle">
                        <select onchange="AFAAdmin.DocumentosModule.updatePlano('${item.id}', 'tendencia_gut', this.value)" class="matrix-badge">
                            ${[1,2,3,4,5].map(v => `<option value="${v}" ${item.tendencia_gut==v?'selected':''}>${v}</option>`).join('')}
                        </select>
                    </td>
                    <td class="p-3 text-center align-middle font-black text-afa-brand text-xs">
                        ${score}
                    </td>
                    <td class="p-3 text-center align-middle">
                        <select onchange="AFAAdmin.DocumentosModule.updatePlano('${item.id}', 'status', this.value)" 
                                class="px-3 py-1 rounded-full text-[9px] font-black uppercase border-none focus:ring-1 focus:ring-afa-brand ${item.status=='Concluído' ? 'bg-green-500/20 text-green-500' : 'bg-yellow-500/20 text-yellow-500'}">
                            <option value="Pendente" ${item.status=='Pendente'?'selected':''}>Pendente</option>
                            <option value="Em Andamento" ${item.status=='Em Andamento'?'selected':''}>Em Andamento</option>
                            <option value="Concluído" ${item.status=='Concluído'?'selected':''}>Concluído</option>
                            <option value="Atrasado" ${item.status=='Atrasado'?'selected':''}>Atrasado</option>
                        </select>
                    </td>
                    <td class="p-3 align-middle">
                        <input type="text" value="${item.evidencia || ''}" onchange="AFAAdmin.DocumentosModule.updatePlano('${item.id}', 'evidencia', this.value)" 
                               class="bg-surface-element/30 border-none rounded-lg text-[9px] px-2 py-1 w-full focus:ring-1 focus:ring-afa-brand" placeholder="Ex: Foto, Nota Fiscal...">
                    </td>
                </tr>
            `;
        }).join('');
    },

    updatePlano: async function(itemId, field, value) {
        let updates = { [field]: value };
        
        // Recalcular Score GUT se um dos campos GUT mudar
        if (['gravidade_gut', 'urgencia_gut', 'tendencia_gut'].includes(field)) {
            const { data: item } = await window.supabase.from('pgr_plano_acao').select('*').eq('id', itemId).single();
            if (item) {
                const g = field === 'gravidade_gut' ? parseInt(value) : (item.gravidade_gut || 1);
                const u = field === 'urgencia_gut' ? parseInt(value) : (item.urgencia_gut || 1);
                const t = field === 'tendencia_gut' ? parseInt(value) : (item.tendencia_gut || 1);
                updates.score_gut = g * u * t;
                updates[field] = parseInt(value);
            }
        }

        await window.supabase.from('pgr_plano_acao').update(updates).eq('id', itemId);
        AFAAdmin.showToast('Ação ajustada automaticamente', 'success');
        
        if(field === 'status' || field.includes('_gut')) this.carregarPlanoAcao(); 
    },

    salvarPlanoAcao: function() {
        AFAAdmin.showToast('As ações já estão sendo salvas automaticamente a cada alteração.', 'info');
    },



    // ============================================
    // GESTÃO MÉDICA - PCMSO
    // ============================================
    currentEmpresaIdPCMSO: null,
    
    onEmpresaChangePCMSO: function() {
        const empId = document.getElementById('filtro-pcmso-empresa').value;
        this.currentEmpresaIdPCMSO = empId;
        
        if (empId) {
            this.carregarArquivos('pcmso');
        } else {
            document.getElementById('lista-pcmso-arquivos').innerHTML = this.renderPlaceholder();
        }
    },

    voltarParaListaPCMSO: function() {
        document.getElementById('pcmso-elaboration-view').classList.add('hidden');
        document.getElementById('pcmso-list-view').classList.remove('hidden');
    },

    iniciarElaboracaoPCMSO: async function() {
        const empId = document.getElementById('filtro-pcmso-empresa').value;
        if (!empId) return AFAAdmin.showToast('Selecione uma empresa primeiro', 'error');

        this.currentEmpresaIdPCMSO = empId;
        
        const { data: emp } = await window.supabase.from('empresas').select('nome_fantasia').eq('id', empId).single();
        document.querySelectorAll('#pcmso-empresa-nome').forEach(el => {
            el.innerText = `Gestão Médica - ${emp?.nome_fantasia || 'Empresa'}`;
        });

        document.getElementById('pcmso-list-view').classList.add('hidden');
        document.getElementById('pcmso-elaboration-view').classList.remove('hidden');

        await this.renderPCMSODashboard();
        await this.carregarMatrizExames();
    },

    switchPCMSOTab: function(tab) {
        document.getElementById('pcmso-tab-content-matriz').classList.toggle('hidden', tab !== 'matriz');
        document.getElementById('pcmso-tab-content-coordenacao').classList.toggle('hidden', tab !== 'coordenacao');

        const btnMatriz = document.getElementById('tab-pcmso-matriz');
        const btnCoord = document.getElementById('tab-pcmso-coordenacao');

        if (tab === 'matriz') {
            btnMatriz.className = "px-6 py-2 rounded-lg text-xs font-black uppercase transition-all bg-afa-brand text-white shadow-lg";
            btnCoord.className = "px-6 py-2 rounded-lg text-xs font-black uppercase transition-all text-content-muted hover:bg-surface-element";
        } else {
            btnCoord.className = "px-6 py-2 rounded-lg text-xs font-black uppercase transition-all bg-afa-brand text-white shadow-lg";
            btnMatriz.className = "px-6 py-2 rounded-lg text-xs font-black uppercase transition-all text-content-muted hover:bg-surface-element";
        }
    },

    renderPCMSODashboard: async function() {
        if (!this.currentEmpresaIdPCMSO) return;

        // Buscar exames no controle_exames para calculo de KPIs
        const { data: exames } = await window.supabase.from('controle_exames').select('*').eq('empresa_id', this.currentEmpresaIdPCMSO);
        const { data: asos } = await window.supabase.from('asos').select('status').eq('empresa_id', this.currentEmpresaIdPCMSO);

        let vencidos = 0;
        let proximos = 0;
        let inaptos = asos ? asos.filter(a => a.status === 'Inapto').length : 0;

        if (exames) {
            const hoje = new Date();
            const trintaDias = new Date();
            trintaDias.setDate(hoje.getDate() + 30);

            exames.forEach(ex => {
                const dataVen = new Date(ex.data_vencimento);
                if (dataVen < hoje) vencidos++;
                else if (dataVen <= trintaDias) proximos++;
            });
        }

        const totalExames = exames?.length || 0;
        const conformidade = totalExames > 0 ? (((totalExames - vencidos) / totalExames) * 100).toFixed(0) : 100;

        document.getElementById('pcmso-kpi-vencidos').innerText = vencidos;
        document.getElementById('pcmso-kpi-proximos').innerText = proximos;
        document.getElementById('pcmso-kpi-inaptos').innerText = inaptos;
        document.getElementById('pcmso-kpi-conformidade').innerText = `${conformidade}%`;
    },

    herdarRiscosPCMSO: async function() {
        if (!this.currentEmpresaIdPCMSO) return;
        AFAAdmin.showToast('Cruzando dados com PGR...', 'info');

        // 1. Pega os GHEs
        const { data: ghes } = await window.supabase.from('ghe').select('id, nome').eq('empresa_id', this.currentEmpresaIdPCMSO);
        if(!ghes || !ghes.length) return AFAAdmin.showToast('Nenhum GHE encontrado no PGR.', 'error');

        // 2. Pega os riscos técnicos (Inventário)
        const gheIds = ghes.map(g => g.id);
        const { data: inventario } = await window.supabase.from('pgr_inventario').select('*, base_conhecimento_riscos(*)').in('id_ghe', gheIds);
        
        if(!inventario || !inventario.length) return AFAAdmin.showToast('Inventário de Riscos vazio no PGR.', 'error');

        // 3. Cria registros vazios na matriz de exames (sem sugestão automática)
        let count = 0;
        for (const inv of inventario) {
            let nomeRisco = inv.perigo_fator_risco || inv.base_conhecimento_riscos?.perigo_fator_risco || '';
            let grupoRisco = inv.grupo_risco || inv.base_conhecimento_riscos?.grupo_risco || '';

            const { data: exist } = await window.supabase.from('pcmso_exames').select('id').eq('inventario_id', inv.id).single();
            if (!exist) {
                await window.supabase.from('pcmso_exames').insert({
                    empresa_id: this.currentEmpresaIdPCMSO,
                    inventario_id: inv.id,
                    exames: '',
                    periodicidade: 'Anual',
                    tipo_exame: 'Admissional, Periódico, Retorno, Mudança de Risco, Demissional',
                    observacoes: `Vincular risco: ${nomeRisco} (${grupoRisco})`
                });
                count++;
            }
        }

        AFAAdmin.showToast(`${count} riscos importados para a matriz PCMSO! Preencha os exames manualmente.`, 'success');
        this.carregarMatrizExames();
    },

    carregarMatrizExames: async function() {
        const container = document.getElementById('pcmso-cards-container');
        container.innerHTML = '<div class="p-8 text-center text-content-muted">Carregando matriz de exames...</div>';

        if (!this.currentEmpresaIdPCMSO) return;

        const { data, error } = await window.supabase.from('pcmso_exames')
            .select('*, pgr_inventario( id_ghe, funcao_nome, grupo_risco, perigo_fator_risco, base_conhecimento_riscos(perigo_fator_risco) )')
            .eq('empresa_id', this.currentEmpresaIdPCMSO);

        if (!data || !data.length) {
            container.innerHTML = '<div class="p-12 text-center text-content-muted opacity-50">Matriz vazia. Clique em "Importar Riscos" para sincronizar com o PGR.</div>';
            return;
        }

        const { data: ghes } = await window.supabase.from('ghe').select('id, nome').eq('empresa_id', this.currentEmpresaIdPCMSO);
        let gMap = {};
        if(ghes) ghes.forEach(g => gMap[g.id] = g.nome);

        container.innerHTML = data.map(item => {
            let gheNome = gMap[item.pgr_inventario?.id_ghe] || 'Setor/GHE';
            let riscoNome = item.pgr_inventario?.perigo_fator_risco || item.pgr_inventario?.base_conhecimento_riscos?.perigo_fator_risco || 'Risco';
            let grupoRisco = item.pgr_inventario?.grupo_risco || 'N/A';
            let cargo = item.pgr_inventario?.funcao_nome || 'N/A';
            
            return `
            <div class="card p-5 bg-surface-card/50 border-l-4 border-afa-brand group hover:-translate-y-1 transition-all">
                <div class="flex flex-wrap md:flex-nowrap gap-6 items-start">
                    <div class="w-48">
                        <p class="text-[9px] font-black uppercase text-afa-brand mb-1 tracking-widest">${gheNome}</p>
                        <h5 class="font-bold text-[11px] text-content-primary leading-tight">${cargo}</h5>
                        <div class="mt-2 p-2 bg-surface-element/50 rounded-lg">
                            <p class="text-[8px] font-black uppercase text-content-muted">Risco PGR</p>
                            <p class="text-[9px] font-bold text-amber-500">${riscoNome} (${grupoRisco})</p>
                        </div>
                    </div>
                    <div class="flex-1">
                        <p class="text-[9px] font-black uppercase text-content-muted mb-2 tracking-widest">Exame Clínico e Complementares (NR7)</p>
                        <textarea onchange="AFAAdmin.DocumentosModule.updatePCMSO('${item.id}', 'exames', this.value)" 
                               class="w-full bg-surface-element/50 border-none rounded-xl px-4 py-2 text-xs font-bold focus:ring-1 focus:ring-afa-brand transition-all resize-none h-20"
                               placeholder="Descreva os exames necessários...">${item.exames}</textarea>
                    </div>
                    <div class="w-48">
                        <p class="text-[9px] font-black uppercase text-content-muted mb-2 tracking-widest">Periodicidade / Regra</p>
                        <input type="text" value="${item.periodicidade}" onchange="AFAAdmin.DocumentosModule.updatePCMSO('${item.id}', 'periodicidade', this.value)" 
                               class="w-full bg-surface-element/50 border-none rounded-xl px-4 py-2 text-xs font-black focus:ring-1 focus:ring-afa-brand transition-all mb-2">
                        <textarea onchange="AFAAdmin.DocumentosModule.updatePCMSO('${item.id}', 'observacoes', this.value)" 
                               class="w-full bg-surface-element/50 border-none rounded-lg px-3 py-1 text-[9px] focus:ring-1 focus:ring-afa-brand transition-all resize-none h-12"
                               placeholder="Justificativa Técnica...">${item.observacoes || ''}</textarea>
                    </div>
                </div>
            </div>`;
        }).join('');
    },

    salvarConfiguracaoNR7: async function() {
        const config = {
            medico_nome: document.getElementById('pcmso-medico-nome').value,
            medico_crm: document.getElementById('pcmso-medico-crm').value,
            medico_cpf: document.getElementById('pcmso-medico-cpf').value,
            clinica_nome: document.getElementById('pcmso-clinica-nome').value,
            clinica_endereco: document.getElementById('pcmso-clinica-endereco').value,
            empresa_id: this.currentEmpresaIdPCMSO
        };

        // Salvar em uma tabela de configuração (upsert)
        const { error } = await window.supabase.from('matriz_pcmso_config').upsert(config, { onConflict: 'empresa_id' });
        
        if (!error) AFAAdmin.showToast('Configurações NR7 salvas com sucesso!', 'success');
        else AFAAdmin.showToast('Erro ao salvar configurações', 'error');
    },

    updatePCMSO: async function(itemId, field, value) {
        await window.supabase.from('pcmso_exames').update({ [field]: value }).eq('id', itemId);
        AFAAdmin.showToast('Exames atualizados silenciosamente', 'success');
    },

    salvarPCMSO: function() {
        AFAAdmin.showToast('As manutenções na Matriz já estão sincronizadas com o banco.', 'info');
    },

    gerarPDFPCMSO: async function() {
        AFAAdmin.showToast('Compilando Documento Base PCMSO...', 'info');
        
        const { data: emp } = await window.supabase.from('empresas').select('*').eq('id', this.currentEmpresaIdPCMSO).single();
        const { data: config } = await window.supabase.from('matriz_pcmso_config').select('*').eq('empresa_id', this.currentEmpresaIdPCMSO).single();
        const { data: matriz } = await window.supabase.from('pcmso_exames')
            .select('*, pgr_inventario( id_ghe, funcao_nome, perigo_fator_risco, grupo_risco )')
            .eq('empresa_id', this.currentEmpresaIdPCMSO);

        const { data: ghes } = await window.supabase.from('ghe').select('id, nome').eq('empresa_id', this.currentEmpresaIdPCMSO);
        let gMap = {};
        if(ghes) ghes.forEach(g => gMap[g.id] = g.nome);

        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <html>
            <head>
                <title>PCMSO - NR7 - ${emp.nome_fantasia}</title>
                <style>
                    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&display=swap');
                    body { font-family: 'Inter', sans-serif; padding: 0; margin: 0; color: #111; line-height: 1.6; }
                    .page { padding: 50px; page-break-after: always; min-height: 100vh; position: relative; }
                    .capa { display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; height: 100vh; }
                    .section { margin-top: 40px; }
                    .section-title { background: #000; color: #fff; padding: 10px 20px; font-weight: 900; text-transform: uppercase; margin-bottom: 20px; }
                    table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 10px; }
                    th { background: #f0f0f0; border: 1px solid #ccc; padding: 10px; text-align: left; text-transform: uppercase; font-weight: 900; }
                    td { border: 1px solid #ccc; padding: 10px; vertical-align: top; }
                    .footer { position: absolute; bottom: 30px; left: 0; right: 0; text-align: center; font-size: 10px; color: #999; }
                </style>
            </head>
            <body>
                <!-- CAPA -->
                <div class="page capa">
                    <p style="font-weight: 900; color: #afa; background: #000; display: inline-block; padding: 5px 15px; margin-bottom: 20px;">AFA CONSULTORIA SST</p>
                    <h1 style="font-size: 42px; font-weight: 900; margin: 0;">PCMSO</h1>
                    <h2 style="font-size: 18px; color: #666; margin-bottom: 50px;">PROGRAMA DE CONTROLE MÉDICO DE SAÚDE OCUPACIONAL</h2>
                    <div style="margin-top: 100px; text-align: left; border-left: 5px solid #000; padding-left: 20px;">
                        <p><strong>EMPRESA:</strong> ${emp.razao_social || emp.nome_fantasia}</p>
                        <p><strong>CNPJ:</strong> ${emp.cnpj}</p>
                        <p><strong>DATA DE EMISSÃO:</strong> ${new Date().toLocaleDateString('pt-BR')}</p>
                        <p><strong>REVISÃO:</strong> ${new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toLocaleDateString('pt-BR')}</p>
                        <p><strong>VERSÃO:</strong> ${this.unifiedState.versao || 1}</p>
                    </div>
                </div>

                <!-- OBJETIVOS -->
                <div class="page">
                    <div class="section">
                        <div class="section-title">1. Objetivo e Diretrizes</div>
                        <p>${this.unifiedState.metadata.pcmso_objetivo}</p>
                        <p>Este PCMSO tem caráter preventivo, rastreamento e diagnóstico precoce dos agravos à saúde relacionados ao trabalho, inclusive de natureza subclínica, além da constatação de casos de doenças profissionais ou danos irreversíveis à saúde dos trabalhadores.</p>
                    </div>
                    <div class="section">
                        <div class="section-title">2. Responsabilidade Técnica</div>
                        <div style="border: 2px solid #000; padding: 20px; border-radius: 8px;">
                            <p><strong>Médico Coordenador:</strong> ${config?.medico_nome || 'A DEFINIR'}</p>
                            <p><strong>CRM/UF:</strong> ${config?.medico_crm || '-'}</p>
                            <p><strong>Clínica:</strong> ${config?.clinica_nome || 'REDE CREDENCIADA AFA'}</p>
                            <p><strong>Endereço:</strong> ${config?.clinica_endereco || 'Conforme Guia de Encaminhamento'}</p>
                        </div>
                    </div>
                    <div class="section">
                        <div class="section-title">3. Base Normativa</div>
                        <p>Este programa foi elaborado em conformidade com a Norma Regulamentadora nº 07 (NR-07), Portaria SEPRT nº 6.734/20.</p>
                    </div>
                    <div class="section">
                        <div class="section-title">4. Relação com o PGR</div>
                        <p>O presente PCMSO foi elaborado com base no inventário de riscos ocupacionais do Programa de Gerenciamento de Riscos (PGR) da empresa, conforme exigência do item 7.5.3 da NR-07. Os exames médicos ocupacionais foram definidos a partir dos riscos identificados no PGR e devem ser revisados sempre que houver alteração nos ambientes ou processos de trabalho.</p>
                    </div>
                    <div class="section">
                        <div class="section-title">5. Critérios para Definição de Exames</div>
                        <p>Os exames clínicos e complementares foram definidos com base nos agentes de risco identificados no PGR, considerando: natureza do agente, intensidade/concentração da exposição, tempo de exposição, características individuais do trabalhador e legislação vigente. A periodicidade segue os critérios da NR-07 e normas específicas de cada agente.</p>
                    </div>
                </div>

                <!-- MATRIZ -->
                <div class="page">
                <div class="section-title">6. Matriz de Exames por Função (NR-07)</div>
                    <table>
                        <thead>
                            <tr>
                                <th style="width: 15%">Setor / GHE</th>
                                <th style="width: 15%">Cargo / Função</th>
                                <th style="width: 15%">Riscos PGR</th>
                                <th style="width: 25%">Exames Clínicos e Complementares</th>
                                <th style="width: 10%">Periodicidade</th>
                                <th style="width: 20%">Justificativa Técnica</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${matriz.map(m => `
                                <tr>
                                    <td><strong>${gMap[m.pgr_inventario?.id_ghe] || '-'}</strong></td>
                                    <td>${m.pgr_inventario?.funcao_nome || '-'}</td>
                                    <td>${m.pgr_inventario?.perigo_fator_risco}<br/><small>(${m.pgr_inventario?.grupo_risco})</small></td>
                                    <td><strong>${m.exames}</strong></td>
                                    <td>${m.periodicidade}</td>
                                    <td style="font-size: 9px">${m.observacoes || '-'}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>

                <!-- ORIENTAÇÕES ASO -->
                <div class="page">
                    <div class="section">
                        <div class="section-title">7. Orientações para Emissão de ASO</div>
                        <p>O Atestado de Saúde Ocupacional (ASO) deve ser emitido em conformidade com o item 7.5.19 da NR-07, contendo obrigatoriamente:</p>
                        <ul style="margin-top: 10px; padding-left: 20px;">
                            <li>Nome completo do trabalhador, CPF e função</li>
                            <li>Riscos ocupacionais específicos ou ausência deles</li>
                            <li>Exames realizados com data</li>
                            <li>Resultado: Apto, Inapto ou Apto com Restrição</li>
                            <li>Nome e CRM do médico examinador</li>
                            <li>Data e assinatura</li>
                        </ul>
                        <p style="margin-top: 15px;"><strong>Tipos de ASO:</strong> Admissional, Periódico, Retorno ao Trabalho, Mudança de Risco Ocupacional, Demissional.</p>
                    </div>
                </div>

                <!-- ASSINATURAS -->
                <div class="page">
                    <div style="margin-top: 150px; display: flex; justify-content: space-between;">
                        <div style="width: 45%; border-top: 1px solid #000; text-align: center; padding-top: 10px;">
                            <p><strong>Médico Coordenador do PCMSO</strong></p>
                            <p>${config?.medico_nome || 'A DEFINIR'}</p>
                            <p>CRM/UF: ${config?.medico_crm || '-'}</p>
                        </div>
                        <div style="width: 45%; border-top: 1px solid #000; text-align: center; padding-top: 10px;">
                            <p><strong>Responsável pela Empresa</strong></p>
                            <p>${emp.nome_fantasia}</p>
                        </div>
                    </div>
                    <div class="footer">
                        PCMSO - Programa de Controle Médico de Saúde Ocupacional<br/>
                        AFA Consultoria em SST - Blindagem Jurídica e Suavidade Operacional
                    </div>
                </div>
            </body>
            </html>
        `);
        printWindow.document.close();
        setTimeout(() => printWindow.print(), 1000);
    },

    // ============================================
    // GESTÃO DE ARQUIVOS (REPOSITÓRIO)
    // ============================================
    carregarArquivos: async function(tipo) {
        const empId = tipo === 'pgr' ? this.currentEmpresaId : this.currentEmpresaIdPCMSO;
        const containerId = tipo === 'pgr' ? 'lista-pgr-arquivos' : 'lista-pcmso-arquivos';
        const container = document.getElementById(containerId);
        
        if (!container) return;
        if (!empId) {
            container.innerHTML = this.renderPlaceholder();
            return;
        }

        container.innerHTML = '<div class="p-4 text-center animate-pulse text-xs font-bold uppercase">Buscando documentos...</div>';

        try {
            const { data, error } = await window.supabase
                .from('documentos')
                .select('*')
                .eq('empresa_id', empId)
                .eq('tipo', tipo)
                .order('criado_em', { ascending: false });

            if (error) throw error;

            if (!data || data.length === 0) {
                container.innerHTML = this.renderPlaceholder();
                return;
            }

            container.innerHTML = `
                <div class="grid grid-cols-1 gap-3">
                    ${data.map(doc => `
                        <div class="flex items-center justify-between p-4 bg-surface-card border border-surface-border rounded-xl hover:border-afa-brand transition-all group">
                            <div class="flex items-center gap-4">
                                <div class="w-10 h-10 bg-red-500/10 text-red-500 rounded-lg flex items-center justify-center">
                                    <i class="ph ph-file-pdf text-xl"></i>
                                </div>
                                <div>
                                    <p class="text-sm font-bold text-content-primary">${doc.nome}</p>
                                    <p class="text-[10px] text-content-muted font-mono uppercase">Carregado em: ${new Date(doc.criado_em).toLocaleDateString('pt-BR')}</p>
                                </div>
                            </div>
                            <div class="flex items-center gap-2">
                                <a href="${doc.url}" target="_blank" class="w-9 h-9 flex items-center justify-center bg-surface-element text-content-muted hover:text-afa-brand rounded-lg transition-all" title="Visualizar">
                                    <i class="ph ph-eye text-lg"></i>
                                </a>
                                <button onclick="AFAAdmin.DocumentosModule.excluirArquivo('${doc.id}', '${tipo}')" class="w-9 h-9 flex items-center justify-center bg-surface-element text-content-muted hover:text-red-500 rounded-lg transition-all" title="Excluir">
                                    <i class="ph ph-trash text-lg"></i>
                                </button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        } catch (error) {
            console.error(`[DocumentosModule] Erro ao carregar arquivos ${tipo}:`, error);
            container.innerHTML = `<div class="p-4 text-center text-red-500 text-[10px] font-bold uppercase">Erro ao carregar repositório</div>`;
        }
    },

    uploadArquivo: async function(tipo) {
        const empId = tipo === 'pgr' ? this.currentEmpresaId : this.currentEmpresaIdPCMSO;
        if (!empId) return AFAAdmin.showToast('Selecione uma empresa primeiro', 'error');

        // Criar input de arquivo dinamicamente
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.pdf';
        
        input.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            AFAAdmin.showToast('Enviando documento...', 'info');

            try {
                // 1. Upload para o Storage
                const fileExt = file.name.split('.').pop();
                const fileName = `${tipo}_${empId}_${Date.now()}.${fileExt}`;
                const filePath = `documentos/${fileName}`;

                const { data: uploadData, error: uploadError } = await window.supabase.storage
                    .from('documentos')
                    .upload(filePath, file);

                if (uploadError) throw uploadError;

                // 2. Obter URL Pública
                const { data: { publicUrl } } = window.supabase.storage
                    .from('documentos')
                    .getPublicUrl(filePath);

                // 3. Salvar no Banco
                const { error: dbError } = await window.supabase
                    .from('documentos')
                    .insert({
                        empresa_id: empId,
                        tipo: tipo,
                        nome: file.name,
                        url: publicUrl,
                        status: 'valido'
                    });

                if (dbError) throw dbError;

                AFAAdmin.showToast('Documento enviado com sucesso!', 'success');
                this.carregarArquivos(tipo);

            } catch (error) {
                console.error('[DocumentosModule] Erro no upload:', error);
                AFAAdmin.showToast('Erro ao enviar documento: ' + error.message, 'error');
            }
        };

        input.click();
    },

    excluirArquivo: async function(id, tipo) {
        if (!confirm('Tem certeza que deseja excluir este documento permanentemente?')) return;

        try {
            const { error } = await window.supabase
                .from('documentos')
                .delete()
                .eq('id', id);

            if (error) throw error;

            AFAAdmin.showToast('Documento removido', 'success');
            this.carregarArquivos(tipo);
        } catch (error) {
            console.error('[DocumentosModule] Erro ao excluir arquivo:', error);
            AFAAdmin.showToast('Erro ao excluir documento', 'error');
        }
    },

    salvarConfigRenovacao: async function(programaId, config) {
        try {
            const { error } = await window.supabase
                .from('programas_sst')
                .update({
                    renovacao_automatica: config.renovacao_automatica,
                    periodicidade_meses: config.periodicidade_meses,
                    atualizado_em: new Date().toISOString()
                })
                .eq('id', programaId);

            if (error) throw error;
            AFAAdmin.showToast('Configuração de renovação salva!', 'success');
        } catch (error) {
            console.error('[DocumentosModule] Erro ao salvar config:', error);
            AFAAdmin.showToast('Erro ao salvar configuração', 'error');
        }
    },

    carregarDocumentosAVencer: async function() {
        // TODO: reativar chamada a fn_documentos_a_vencer quando a RPC existir no Supabase
        // const { data, error } = await window.supabase.rpc('fn_documentos_a_vencer', { dias_antecipacao: 90 });
        console.info('[DocumentosModule] carregarDocumentosAVencer: RPC fn_documentos_a_vencer desativada temporariamente');
        return [];
    },

    carregarEstatisticasRenovacao: async function() {
        // TODO: reativar chamada a fn_estatisticas_renovacao quando a RPC existir no Supabase
        // const { data, error } = await window.supabase.rpc('fn_estatisticas_renovacao');
        console.info('[DocumentosModule] carregarEstatisticasRenovacao: RPC fn_estatisticas_renovacao desativada temporariamente');
        return { total_documentos: 0, vencidos: 0, vencem_30_dias: 0, vencem_60_dias: 0, vencem_90_dias: 0, em_dia: 0 };
    },

    forcarRenovacao: async function(programaId) {
        if (!confirm('Deseja forçar a renovação deste documento agora?')) return;
        
        AFAAdmin.showToast('Processando renovação...', 'info');
        
        try {
            const supabaseUrl = window.VITE_SUPABASE_URL || window.AFA_SUPABASE_URL;
            const supabaseKey = window.VITE_SUPABASE_ANON_KEY || window.AFA_SUPABASE_KEY;
            
            const response = await fetch(`${supabaseUrl}/functions/v1/renovar-documentos`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${supabaseKey}`
                },
                body: JSON.stringify({ action: 'force-renew', documentoId: programaId })
            });
            
            const result = await response.json();
            
            if (!response.ok || !result.success) {
                throw new Error(result.error || 'Erro na API');
            }
            
            AFAAdmin.showToast(result.message, 'success');
        } catch (error) {
            console.error('[DocumentosModule] Erro ao forçar renovação:', error);
            AFAAdmin.showToast('Erro ao processar renovação: ' + error.message, 'error');
        }
    },

    renderPainelRenovacao: async function() {
        const container = document.getElementById('painel-renovacao');
        if (!container) return;
        
        container.innerHTML = '<div class="p-8 text-center text-content-muted animate-pulse">Carregando...</div>';
        
        const stats = await this.carregarEstatisticasRenovacao();
        const aVencer = await this.carregarDocumentosAVencer();
        
        if (!stats || Object.keys(stats).length === 0) {
            container.innerHTML = '<div class="p-8 text-center text-content-muted">Nenhum dado disponível</div>';
            return;
        }
        
        container.innerHTML = `
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div class="card p-4 bg-green-500/10 border border-green-500/20">
                    <p class="text-[10px] font-black uppercase text-green-500">Vigentes</p>
                    <p class="text-2xl font-black text-green-500">${stats.total_vigentes || 0}</p>
                </div>
                <div class="card p-4 bg-red-500/10 border border-red-500/20">
                    <p class="text-[10px] font-black uppercase text-red-500">Vencidos</p>
                    <p class="text-2xl font-black text-red-500">${stats.total_vencidos || 0}</p>
                </div>
                <div class="card p-4 bg-amber-500/10 border border-amber-500/20">
                    <p class="text-[10px] font-black uppercase text-amber-500">A Vencer (30d)</p>
                    <p class="text-2xl font-black text-amber-500">${stats.a_vencer_30_dias || 0}</p>
                </div>
                <div class="card p-4 bg-afa-brand/10 border border-afa-brand/20">
                    <p class="text-[10px] font-black uppercase text-afa-brand">Renovados (Mês)</p>
                    <p class="text-2xl font-black text-afa-brand">${stats.total_renovados_mes || 0}</p>
                </div>
            </div>
            
            ${aVencer && aVencer.length > 0 ? `
                <div class="card p-4">
                    <h4 class="font-black text-sm uppercase mb-3 text-content-primary">Documentos a Vencer</h4>
                    <div class="space-y-2 max-h-64 overflow-y-auto">
                        ${aVencer.map(doc => {
                            const dias = doc.dias_restantes;
                            let badgeClass = dias <= 7 ? 'bg-red-500 text-white' : (dias <= 30 ? 'bg-amber-500 text-white' : 'bg-yellow-500/30 text-amber-600');
                            return `
                                <div class="flex items-center justify-between p-3 bg-surface-element/50 rounded-lg">
                                    <div>
                                        <p class="text-xs font-black">${doc.empresa_nome}</p>
                                        <p class="text-[10px] text-content-muted">${doc.tipo} v${doc.versao}</p>
                                    </div>
                                    <div class="text-right">
                                        <span class="text-[10px] font-black px-2 py-1 rounded ${badgeClass}">${dias} dias</span>
                                        ${doc.renovacao_automatica ? '<i class="ph ph-arrows-clockwise text-afa-brand text-xs ml-1" title="Renovação automática"></i>' : ''}
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            ` : '<div class="p-4 text-center text-content-muted">Nenhum documento próximo do vencimento</div>'}
        `;
    },

    carregarReceitaTreinamentos: async function() {
        // TODO: reativar chamada a vw_receita_treinamentos quando a view existir no Supabase
        // const { data, error } = await window.supabase.from('vw_receita_treinamentos')...
        console.info('[DocumentosModule] carregarReceitaTreinamentos: View vw_receita_treinamentos desativada temporariamente');
        
        const container = document.getElementById('painel-receita-treinamentos');
        if (container) container.innerHTML = '<div class="text-xs text-content-muted text-center py-4">Receita de treinamentos em configuração.</div>';
        return;
    },
    // TODO: reativar quando vw_receita_treinamentos existir no Supabase
    // Function backup: _carregarReceitaTreinamentosOriginal (removida temporariamente)
    
    // Funções que estavam faltando nos onclick handlers
    iniciarPGRComIA: function() {
        AFAAdmin.showToast('Função iniciarPGRComIA não implementada', 'info');
    },
    
    wizardAdicionarGhe: function() {
        AFAAdmin.showToast('Função wizardAdicionarGhe não implementada', 'info');
    },
    
wizardProsseguirPasso2: function() {
        // AFAAdmin.DocumentosModule.uProximo(2);
        AFAAdmin.showToast('Função wizardProsseguirPasso2 não implementada', 'info');
    },
    
    wizardVoltarPasso1: function() {
        // AFAAdmin.DocumentosModule.uProximo(1);
        AFAAdmin.showToast('Função wizardVoltarPasso1 não implementada', 'info');
    },
    
    wizardFinalizar: function() {
        // AFAAdmin.DocumentosModule.uProximo(4);
        AFAAdmin.showToast('Função wizardFinalizar não implementada', 'info');
    },
    
    wizardVoltarPasso1: function() {
        AFAAdmin.DocumentosModule.uProximo(1);
    },
    
    wizardFinalizar: function() {
        AFAAdmin.DocumentosModule.uProximo(4);
    }
};

document.addEventListener('DOMContentLoaded', () => {
    AFAAdmin.DocumentosModule.init();
});

window.showDocTab = function(tab, btn) {
    const tabs = document.querySelectorAll('.doc-tab');
    const contents = document.querySelectorAll('.doc-content');
    
    tabs.forEach(t => t.classList.remove('active'));
    contents.forEach(c => c.classList.add('hidden'));
    
    if (btn) btn.classList.add('active');
    
    const content = document.getElementById('doc-' + tab);
    if (content) content.classList.remove('hidden');
    
    if (tab === 'pcmso') {
        AFAAdmin.DocumentosModule.onEmpresaChangePCMSO();
    } else if (tab === 'pgr') {
        AFAAdmin.DocumentosModule.onEmpresaChange();
    }
};
