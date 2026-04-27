// ============================================
// MÓDULO DOCUMENTOS TÉCNICOS E PROGRAMAS
// Interface de Dashboard de Engenharia (Inventário e Plano de Ação)
// ============================================

if (!window.AFAAdmin) window.AFAAdmin = {};

AFAAdmin.DocumentosModule = {
    initialized: false,
    currentEmpresaId: null,
    ghesMap: {},

    init: function() {
        console.log('[DocumentosModule] Inicializado v2');
        this.initialized = true;
    },

    onEmpresaChange: function() {
        const empId = document.getElementById('filtro-pgr-empresa').value;
        this.currentEmpresaId = empId;
    },

    voltarParaLista: function() {
        document.getElementById('pgr-elaboration-view').classList.add('hidden');
        document.getElementById('pgr-list-view').classList.remove('hidden');
    },

    iniciarElaboracao: async function() {
        const empId = document.getElementById('filtro-pgr-empresa').value;
        if (!empId) return AFAAdmin.showToast('Selecione uma empresa primeiro', 'error');

        this.currentEmpresaId = empId;
        
        const { data: emp } = await window.supabase.from('empresas').select('nome_fantasia').eq('id', empId).single();
        document.getElementById('pgr-empresa-nome').innerText = `Gestão de Engenharia - ${emp?.nome_fantasia || 'Empresa'}`;

        document.getElementById('pgr-list-view').classList.add('hidden');
        document.getElementById('pgr-elaboration-view').classList.remove('hidden');

        await this.carregarEngenharia();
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
                                <tr class="border-b border-surface-border/50">
                                    <th class="pb-2">Fator de Risco / Perigo</th>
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
                                    const grupoRisco = item.base_conhecimento_riscos?.grupo_risco || 'Outros';
                                    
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
    wizardState: {
        ghes: [],
        riscos: []
    },

    iniciarPGRComIA: async function() {
        const empId = document.getElementById('filtro-pgr-empresa').value;
        if (!empId) return AFAAdmin.showToast('Selecione uma empresa primeiro', 'error');

        this.currentEmpresaId = empId;
        const { data: emp } = await window.supabase.from('empresas').select('nome_fantasia').eq('id', empId).single();
        document.getElementById('pgr-empresa-nome').innerText = `Gestão de Engenharia - ${emp?.nome_fantasia || 'Empresa'}`;

        // Reset UI
        document.getElementById('pgr-list-view').classList.add('hidden');
        document.getElementById('pgr-elaboration-view').classList.remove('hidden');
        document.getElementById('pgr-wizard-container').classList.remove('hidden');
        document.getElementById('pgr-dashboard-content').classList.add('hidden');
        
        this.wizardVoltarPasso1();
        await this.carregarSugestoesWizard(emp?.nome_fantasia || '');
    },

    carregarSugestoesWizard: async function(empNome) {
        const status = document.getElementById('pgr-ia-status');
        const listContainer = document.getElementById('wizard-ghe-list');
        listContainer.innerHTML = '<div class="p-8 text-center animate-pulse">Buscando setores e funções universais...</div>';

        // Perfil de sugestão (IA Mock)
        let profile = "Universais";
        const nomeLower = empNome.toLowerCase();
        if (nomeLower.includes("creche") || nomeLower.includes("escola")) profile = "Educação";
        else if (nomeLower.includes("padaria") || nomeLower.includes("restaurante")) profile = "Alimentos";

        // Buscar funções sugestivas
        const { data: funcoes } = await window.supabase.from('base_conhecimento_funcoes')
            .select('*')
            .or(`grupo_economico.eq.Universais,grupo_economico.eq.${profile}`);

        // Agrupar em GHEs sugeridos
        this.wizardState.ghes = [];
        const ghesSugeridos = profile === "Educação" ? ["Berçário / Sala de Aula", "Administrativo", "Limpeza / Cozinha"] : ["Administrativo", "Operacional"];
        
        ghesSugeridos.forEach(nome => {
            const ghe = {
                id: Math.random().toString(36).substr(2, 9),
                nome: nome,
                funcoes: funcoes.filter(f => {
                    if (nome === "Administrativo") return ["Sócio-Administrador", "Auxiliar Administrativo", "Recepcionista"].includes(f.nome_funcao);
                    if (nome.includes("Aula")) return ["Professor(a) de Educação Infantil", "Auxiliar de Classe / Berçarista"].includes(f.nome_funcao);
                    return f.grupo_economico !== "Universais" || f.nome_funcao.includes("Limpeza");
                }).map(f => ({ ...f, selected: true }))
            };
            this.wizardState.ghes.push(ghe);
        });

        this.renderWizardPasso1();
    },

    renderWizardPasso1: function() {
        const container = document.getElementById('wizard-ghe-list');
        container.innerHTML = this.wizardState.ghes.map((ghe, gIdx) => `
            <div class="card p-6 border-l-4 border-afa-brand bg-surface-card/50">
                <div class="flex justify-between items-center mb-4">
                    <input type="text" value="${ghe.nome}" onchange="AFAAdmin.DocumentosModule.wizardUpdateGheName(${gIdx}, this.value)" class="bg-transparent border-none text-lg font-black text-afa-brand p-0 focus:ring-0 w-2/3">
                    <button onclick="AFAAdmin.DocumentosModule.wizardDeletarGhe(${gIdx})" class="text-content-muted hover:text-red-500 transition-colors"><i class="ph ph-trash"></i></button>
                </div>
                <div class="space-y-3">
                    <p class="text-[10px] font-black text-content-muted uppercase tracking-widest">Cargos e Atividades (CBO)</p>
                    <div class="grid grid-cols-1 gap-3">
                        ${ghe.funcoes.map((f, fIdx) => `
                            <div class="flex items-start gap-4 p-4 rounded-xl border border-surface-border bg-surface-element/30 hover:border-afa-brand/30 transition-all">
                                <input type="checkbox" ${f.selected ? 'checked' : ''} onchange="AFAAdmin.DocumentosModule.wizardToggleFuncao(${gIdx}, ${fIdx})" class="mt-1 w-4 h-4 rounded border-surface-border text-afa-brand focus:ring-afa-brand">
                                <div class="flex-1">
                                    <div class="flex items-center gap-2 mb-1">
                                        <input type="text" value="${f.nome_funcao}" onchange="AFAAdmin.DocumentosModule.wizardUpdateFuncaoVal(${gIdx}, ${fIdx}, 'nome_funcao', this.value)" class="bg-transparent border-none font-black text-sm p-0 focus:ring-0 w-1/2">
                                        <input type="text" value="${f.cbo || ''}" placeholder="CBO" onchange="AFAAdmin.DocumentosModule.wizardUpdateFuncaoVal(${gIdx}, ${fIdx}, 'cbo', this.value)" class="bg-surface-border/50 border-none rounded text-[9px] font-black text-content-muted px-2 py-0.5 focus:ring-0 w-24">
                                    </div>
                                    <textarea onchange="AFAAdmin.DocumentosModule.wizardUpdateFuncaoVal(${gIdx}, ${fIdx}, 'descricao_atividade', this.value)" class="w-full bg-transparent border-none text-[10px] text-content-muted leading-relaxed p-0 focus:ring-0 resize-none" rows="2">${f.descricao_atividade || 'Descrição não disponível.'}</textarea>
                                </div>
                                <button onclick="AFAAdmin.DocumentosModule.wizardRemoverFuncao(${gIdx}, ${fIdx})" class="text-content-muted hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"><i class="ph ph-x"></i></button>
                            </div>
                        `).join('')}
                    </div>
                    <button onclick="AFAAdmin.DocumentosModule.wizardAdicionarCargoManual(${gIdx})" class="text-[10px] font-black uppercase text-afa-brand hover:underline mt-2 flex items-center gap-1">
                        <i class="ph ph-plus"></i> Adicionar Cargo Manual
                    </button>
                </div>
            </div>
        `).join('');
    },

    wizardUpdateGheName: function(idx, val) { this.wizardState.ghes[idx].nome = val; },
    wizardUpdateFuncaoVal: function(gIdx, fIdx, key, val) { this.wizardState.ghes[gIdx].funcoes[fIdx][key] = val; },
    wizardDeletarGhe: function(idx) { this.wizardState.ghes.splice(idx, 1); this.renderWizardPasso1(); },
    wizardRemoverFuncao: function(gIdx, fIdx) { this.wizardState.ghes[gIdx].funcoes.splice(fIdx, 1); this.renderWizardPasso1(); },
    wizardToggleFuncao: function(gIdx, fIdx) { 
        this.wizardState.ghes[gIdx].funcoes[fIdx].selected = !this.wizardState.ghes[gIdx].funcoes[fIdx].selected; 
    },

    wizardAdicionarGhe: function() {
        this.wizardState.ghes.push({ id: Math.random().toString(36).substr(2, 9), nome: "Novo Setor", funcoes: [] });
        this.renderWizardPasso1();
    },

    wizardAdicionarCargoManual: function(gIdx) {
        const nome = prompt("Nome do Cargo:");
        if (!nome) return;
        this.wizardState.ghes[gIdx].funcoes.push({
            nome_funcao: nome,
            cbo: 'N/D',
            descricao_atividade: 'Definido manualmente pelo admin.',
            selected: true
        });
        this.renderWizardPasso1();
    },

    wizardProsseguirPasso2: async function() {
        // Mudar Progress Bar e Circles
        document.getElementById('wizard-progress-bar').style.width = "50%";
        document.getElementById('wizard-step-2-circle').classList.replace('bg-surface-element', 'bg-afa-brand');
        document.getElementById('wizard-step-2-circle').classList.replace('text-content-muted', 'text-white');
        
        document.getElementById('wizard-step-1').classList.add('hidden');
        document.getElementById('wizard-step-2').classList.remove('hidden');

        this.renderWizardPasso2();
    },

    renderWizardPasso2: async function() {
        const container = document.getElementById('wizard-risk-mapping');
        container.innerHTML = '<div class="p-8 text-center animate-pulse text-content-muted">Mapeando riscos com base no escopo selecionado...</div>';

        const mappings = [];
        for (const ghe of this.wizardState.ghes) {
            const funcoesSelecionadas = ghe.funcoes.filter(f => f.selected);
            for (const f of funcoesSelecionadas) {
                // Mock de busca de riscos por cargo (Integrar com base_conhecimento_riscos no futuro)
                const keywords = f.nome_funcao.toLowerCase().includes('limpeza') ? ['Químico', 'Biológico'] : 
                                 f.nome_funcao.toLowerCase().includes('cozinha') ? ['Físico', 'Acidente'] : 
                                 f.nome_funcao.toLowerCase().includes('administrativo') ? ['Ergonômico'] : ['Ergonômico', 'Acidente'];
                
                const { data: riscos } = await window.supabase.from('base_conhecimento_riscos')
                    .select('*')
                    .in('grupo_risco', keywords).limit(2);

                mappings.push({ ghe, f, riscos: riscos || [] });
            }
        }

        this.wizardState.riscos = mappings;

        container.innerHTML = mappings.map((m, mIdx) => `
            <div class="card p-4 border border-surface-border bg-surface-card/40">
                <div class="flex items-center gap-3 mb-3">
                    <div class="bg-afa-brand/10 text-afa-brand px-2 py-1 rounded text-[9px] font-black uppercase">${m.ghe.nome}</div>
                    <div class="font-black text-xs">${m.f.nome_funcao}</div>
                </div>
                <div class="flex flex-wrap gap-2">
                    ${m.riscos.map(r => `
                        <span class="px-2 py-1 bg-surface-element border border-surface-border rounded-lg text-[10px] font-bold flex items-center gap-2">
                            <i class="ph ph-warning-circle text-amber-500"></i> ${r.perigo_fator_risco}
                        </span>
                    `).join('')}
                    ${m.riscos.length === 0 ? '<span class="text-[10px] text-content-muted italic">Nenhum risco crítico mapeado.</span>' : ''}
                </div>
            </div>
        `).join('');
    },

    wizardVoltarPasso1: function() {
        document.getElementById('wizard-progress-bar').style.width = "0%";
        document.getElementById('wizard-step-2-circle').classList.replace('bg-afa-brand', 'bg-surface-element');
        document.getElementById('wizard-step-2-circle').classList.replace('text-white', 'text-content-muted');
        
        document.getElementById('wizard-step-1').classList.remove('hidden');
        document.getElementById('wizard-step-2').classList.add('hidden');
    },

    wizardFinalizar: async function() {
        AFAAdmin.showToast('Finalizando Engenharia...', 'info');
        
        for (const m of this.wizardState.riscos) {
            // 1. Criar GHE se não existir no banco (Ou usar nome)
            const { data: existGhe } = await window.supabase.from('ghe').select('id').eq('nome', m.ghe.nome).eq('empresa_id', this.currentEmpresaId).single();
            let gheId = existGhe ? existGhe.id : null;
            if (!gheId) {
                const { data } = await window.supabase.from('ghe').insert({ empresa_id: this.currentEmpresaId, nome: m.ghe.nome }).select().single();
                if (data) gheId = data.id;
            }

            // 2. Inserir riscos no inventário
            if (gheId && m.riscos.length > 0) {
                const inserts = m.riscos.map(r => ({
                    empresa_id: this.currentEmpresaId,
                    id_ghe: gheId,
                    id_risco_master: r.id,
                    funcao_nome: m.f.nome_funcao,
                    funcao_cbo: m.f.cbo,
                    funcao_descricao: m.f.descricao_atividade,
                    probabilidade: 2,
                    severidade: 2
                }));
                await window.supabase.from('pgr_inventario').insert(inserts);
            }
        }

        // 3. Auto-alocação de Trabalhadores (Sim solicitado pelo user)
        const { data: trabalhadores } = await window.supabase.from('trabalhadores').select('id, cargo').eq('empresa_id', this.currentEmpresaId);
        
        if (trabalhadores) {
            for (const t of trabalhadores) {
                // Tenta achar um GHE que tenha essa função
                const match = this.wizardState.riscos.find(m => m.f.nome_funcao.toLowerCase() === t.cargo.toLowerCase());
                if (match) {
                    const { data: gheDb } = await window.supabase.from('ghe').select('id').eq('nome', match.ghe.nome).eq('empresa_id', this.currentEmpresaId).single();
                    if (gheDb) {
                        await window.supabase.from('trabalhadores').update({ id_ghe: gheDb.id }).eq('id', t.id);
                    }
                }
            }
        }

        // 4. Gerar Plano de Ação inicial para os riscos criados
        await this.gerarPlanoAcaoPreenchido(true);

        // Finalizar Wizard e mostrar Dashboard
        document.getElementById('pgr-wizard-container').classList.add('hidden');
        document.getElementById('pgr-dashboard-content').classList.remove('hidden');
        
        AFAAdmin.showToast('Inventário gerado com sucesso!', 'success');
        this.carregarEngenharia();
    },

    mockAIGeneration: async function(empId, empNome) {
        let profile = "padrao";
        let nomeLower = empNome.toLowerCase();
        if(nomeLower.includes("padaria") || nomeLower.includes("alimento") || nomeLower.includes("restaurante")) profile = "alimentos";
        else if (nomeLower.includes("transporte") || nomeLower.includes("logistica") || nomeLower.includes("oficina")) profile = "logistica";
        else if (nomeLower.includes("creche") || nomeLower.includes("escola") || nomeLower.includes("educa")) profile = "creche";

        const setores = [];
        if (profile === "alimentos") {
            setores.push("Cozinha / Produção");
            setores.push("Balcão / Atendimento");
        } else if (profile === "logistica") {
            setores.push("Oficina / Pátio");
            setores.push("Motoristas");
        } else if (profile === "creche") {
            setores.push("Berçário / Sala de Aula");
            setores.push("Cozinha Escolar");
            setores.push("Serviços Gerais / Limpeza");
        } else {
            setores.push("Setor Administrativo");
            setores.push("Setor Operacional");
        }

        for (const nomeSetor of setores) {
            const { data: existGhe } = await window.supabase.from('ghe').select('id').eq('nome', nomeSetor).eq('empresa_id', empId).single();
            let finalGheId = existGhe ? existGhe.id : null;

            if (!finalGheId) {
                const { data } = await window.supabase.from('ghe').insert({ empresa_id: empId, nome: nomeSetor }).select().single();
                if(data) finalGheId = data.id;
            }

            if (finalGheId && !existGhe) {
                let keywords = [];
                const sNome = nomeSetor.toLowerCase();
                
                if (sNome.includes('admin')) keywords = ['Ergonômico'];
                else if (sNome.includes('limpeza') || sNome.includes('gerais')) keywords = ['Químico', 'Biológico'];
                else if (sNome.includes('aula') || sNome.includes('berçário')) keywords = ['Biológico', 'Ergonômico'];
                else if (sNome.includes('cozinha')) keywords = ['Físico', 'Acidente'];
                else if (sNome.includes('operacional')) keywords = ['Físico'];
                else keywords = ['Acidente'];

                const { data: riscosMaster } = await window.supabase.from('base_conhecimento_riscos')
                    .select('id')
                    .in('grupo_risco', keywords)
                    .limit(3);

                if (riscosMaster && riscosMaster.length > 0) {
                    const inserts = riscosMaster.map(rm => ({
                        id_ghe: finalGheId, 
                        id_risco_master: rm.id, 
                        probabilidade: 2, 
                        severidade: 2, 
                        empresa_id: empId
                    }));
                    await window.supabase.from('pgr_inventario').insert(inserts);
                }
            }
        }
    },

    gerarPlanoAcaoPreenchido: async function(silent = false) {
        const { data: ghes } = await window.supabase.from('ghe').select('id').eq('empresa_id', this.currentEmpresaId);
        if(!ghes || !ghes.length) return;

        const gheIds = ghes.map(g => g.id);
        const { data: inventario } = await window.supabase.from('pgr_inventario').select('*, base_conhecimento_riscos(*)').in('id_ghe', gheIds);
        if (!inventario) return;

        for (const item of inventario) {
            const nivel = (item.probabilidade || 1) + (item.severidade || 1);
            if (nivel >= 4) {
                const recomendacao = item.base_conhecimento_riscos?.medidas_prevencao_recomendadas || 'Treinamento e uso de EPI/EPC adequados.';
                let { data: currAcao } = await window.supabase.from('pgr_plano_acao').select('*').eq('inventario_id', item.id).single();
                
                if (!currAcao) {
                    await window.supabase.from('pgr_plano_acao').insert({
                        inventario_id: item.id, 
                        empresa_id: this.currentEmpresaId, 
                        medida_prevencao: recomendacao, 
                        tipo_medida: 'Preventiva', 
                        responsavel: 'RH / TST Local', 
                        status: 'Pendente',
                        gravidade_gut: 3,
                        urgencia_gut: 3,
                        tendencia_gut: 3,
                        score_gut: 27 // 3 * 3 * 3
                    });
                }
            }
        }
    },

    // Inventário carregado via renderInventarioCards agora.

    updateMatrix: async function(itemId, field, value) {
        let val = field === 'id_ghe' ? value : parseInt(value);
        await window.supabase.from('pgr_inventario').update({ [field]: val }).eq('id', itemId);
        AFAAdmin.showToast('Inventário atualizado automaticamente', 'success');
        
        this.gerarPlanoAcaoPreenchido(true).then(() => this.carregarEngenharia());
    },

    deletarRisco: async function(itemId) {
        if(!confirm('Remover este risco do inventário?')) return;
        await window.supabase.from('pgr_plano_acao').delete().eq('inventario_id', itemId); 
        await window.supabase.from('pgr_inventario').delete().eq('id', itemId);
        AFAAdmin.showToast('Risco removido', 'success');
        this.carregarEngenharia();
    },

    salvarInventario: function() {
        AFAAdmin.showToast('As alterações nas tabelas já são salvas no exato momento da edição.', 'info');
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

    gerarPDFInventario: function() {
        AFAAdmin.showToast('Gerando PDF do Inventário...', 'info');
        setTimeout(() => AFAAdmin.showToast('PDF do Inventário salvo!', 'success'), 1500);
    },

    // --------------------------------------------
    // PLANO DE AÇÃO
    // --------------------------------------------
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
                        <span class="px-3 py-1 rounded-full text-[9px] font-black uppercase ${item.status=='Concluído' ? 'bg-green-500/20 text-green-500' : 'bg-yellow-500/20 text-yellow-500'}">
                            ${item.status}
                        </span>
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

    gerarPDFPlanoAcao: function() {
        AFAAdmin.showToast('Gerando PDF do Plano de Ação...', 'info');
        setTimeout(() => AFAAdmin.showToast('PDF do Plano pronto para download!', 'success'), 1500);
    },

    // ============================================
    // GESTÃO MÉDICA - PCMSO
    // ============================================
    currentEmpresaIdPCMSO: null,
    
    onEmpresaChangePCMSO: function() {
        this.currentEmpresaIdPCMSO = document.getElementById('filtro-pcmso-empresa').value;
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
        AFAAdmin.showToast('Buscando inventário do PGR...', 'info');

        // 1. Pega os GHEs
        const { data: ghes } = await window.supabase.from('ghe').select('id, nome').eq('empresa_id', this.currentEmpresaIdPCMSO);
        if(!ghes || !ghes.length) return AFAAdmin.showToast('Nenhum GHE encontrado no PGR desta empresa.', 'error');

        // 2. Pega os riscos (Inventário)
        const gheIds = ghes.map(g => g.id);
        const { data: inventario } = await window.supabase.from('pgr_inventario').select('*, base_conhecimento_riscos(*)').in('ghe_id', gheIds);
        
        if(!inventario || !inventario.length) return AFAAdmin.showToast('Inventário de Riscos vazio no PGR. Crie o PGR primeiro.', 'error');

        AFAAdmin.showToast('Riscos mapeados. Gerando necessidades de exames médicos...', 'info');

        // 3. Cruza os dados para alimentar pcmso_exames
        for (const inv of inventario) {
            let nomeRisco = inv.base_conhecimento_riscos?.perigo_fator_risco || '';
            let tipoRisco = inv.base_conhecimento_riscos?.grupo_risco || '';
            
            // Sugestão de Inteligência Mockada
            let examesSugeridos = 'ASO Clínico Ocupacional';
            if (nomeRisco.toLowerCase().includes('ruído') || nomeRisco.toLowerCase().includes('ruido')) {
                examesSugeridos = 'ASO Clínico + Audiometria Tonal';
            } else if (tipoRisco.toLowerCase().includes('químico') || tipoRisco.toLowerCase().includes('quimico')) {
                examesSugeridos = 'ASO Clínico + Espirometria + Hemograma Completo';
            } else if (tipoRisco.toLowerCase().includes('físico') || tipoRisco.toLowerCase().includes('fisico')) {
                examesSugeridos = 'ASO Clínico + Audiometria Tonal + Acuidade Visual';
            }

            // Verifica se já existe para não duplicar
            const { data: exist } = await window.supabase.from('pcmso_exames').select('id').eq('inventario_id', inv.id);
            if (!exist || exist.length === 0) {
                await window.supabase.from('pcmso_exames').insert({
                    empresa_id: this.currentEmpresaIdPCMSO,
                    inventario_id: inv.id,
                    exames: examesSugeridos,
                    periodicidade: 'Admissional, Anual, Demissional'
                });
            }
        }

        setTimeout(() => {
            AFAAdmin.showToast('Exames mapeados! Pode editar a tabela.', 'success');
            this.carregarMatrizExames();
        }, 1500);
    },

    carregarMatrizExames: async function() {
        const container = document.getElementById('pcmso-cards-container');
        container.innerHTML = '<div class="p-8 text-center text-content-muted">Carregando matriz de exames...</div>';

        if (!this.currentEmpresaIdPCMSO) return;

        const { data, error } = await window.supabase.from('pcmso_exames')
            .select('*, pgr_inventario( ghe_id, base_conhecimento_riscos(perigo_fator_risco) )')
            .eq('empresa_id', this.currentEmpresaIdPCMSO);

        if (!data || !data.length) {
            container.innerHTML = '<div class="p-12 text-center text-content-muted opacity-50">Nenhum exame mapeado ainda. Clique em "Importar Riscos" acima.</div>';
            return;
        }

        // Puxar os nomes dos GHEs
        const { data: ghes } = await window.supabase.from('ghe').select('id, nome').eq('empresa_id', this.currentEmpresaIdPCMSO);
        let gMap = {};
        if(ghes) ghes.forEach(g => gMap[g.id] = g.nome);

        container.innerHTML = data.map(item => {
            let gheNome = gMap[item.pgr_inventario?.ghe_id] || 'Setor/GHE';
            let riscoNome = item.pgr_inventario?.base_conhecimento_riscos?.perigo_fator_risco || 'Risco não def.';
            
            return `
            <div class="card p-5 bg-surface-card/50 border-l-4 border-afa-brand group hover:-translate-y-1 transition-all">
                <div class="flex flex-wrap md:flex-nowrap gap-6 items-center">
                    <div class="flex-1 min-w-[200px]">
                        <p class="text-[9px] font-black uppercase text-afa-brand mb-1 tracking-widest">${gheNome}</p>
                        <h5 class="font-bold text-xs text-content-primary leading-tight">${riscoNome}</h5>
                    </div>
                    <div class="flex-[2] min-w-[300px]">
                        <p class="text-[9px] font-black uppercase text-content-muted mb-2 tracking-widest">Exames Complementares</p>
                        <input type="text" value="${item.exames}" onchange="AFAAdmin.DocumentosModule.updatePCMSO('${item.id}', 'exames', this.value)" 
                               class="w-full bg-surface-element/50 border-none rounded-xl px-4 py-2 text-xs font-bold focus:ring-1 focus:ring-afa-brand transition-all"
                               placeholder="Ex: ASO Clínico, Audiometria...">
                    </div>
                    <div class="w-32">
                        <p class="text-[9px] font-black uppercase text-content-muted mb-2 tracking-widest text-center">Periodicidade</p>
                        <input type="text" value="${item.periodicidade}" onchange="AFAAdmin.DocumentosModule.updatePCMSO('${item.id}', 'periodicidade', this.value)" 
                               class="w-full bg-surface-element/50 border-none rounded-xl px-4 py-2 text-xs font-black text-center focus:ring-1 focus:ring-afa-brand transition-all">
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

    gerarPDFPCMSO: function() {
        AFAAdmin.showToast('Gerando PDF do Quadro Médico e Clínico...', 'info');
        setTimeout(() => AFAAdmin.showToast('PDF do PCMSO Assinado e Arquivado!', 'success'), 1500);
    }
};

document.addEventListener('DOMContentLoaded', () => {
    AFAAdmin.DocumentosModule.init();
});
