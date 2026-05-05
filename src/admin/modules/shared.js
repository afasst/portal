// ============================================
// MÓDULO SHARED - Utilitários e Funções Compartilhadas
// AFA SST Portal - Admin Modular
// ============================================

if (!window.AFAAdmin) window.AFAAdmin = {};

// --------------------------------------------
// Utilitário de UI: Toast Notifications
// --------------------------------------------
AFAAdmin.showToast = function(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    
    const toast = document.createElement('div');
    let typeClass = type === 'success' ? 'toast-success' : type === 'error' ? 'toast-error' : 'toast-info';
    toast.className = `toast ${typeClass}`;
    toast.innerHTML = message;
    container.appendChild(toast);
    
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 4000);
};

// --------------------------------------------
// Helpers de UI: Avatar e Badge
// --------------------------------------------
AFAAdmin.getAvatar = function(name, type = 'company') {
    const initial = name ? name.charAt(0).toUpperCase() : '?';
    const colors = ['bg-blue-900', 'bg-emerald-900', 'bg-purple-900', 'bg-orange-900', 'bg-red-900'];
    const color = colors[name ? name.length % colors.length : 0];
    return `<div class="w-8 h-8 rounded-lg flex items-center justify-center ${color} text-white flex-shrink-0 shadow-inner">
                <span class="font-bold text-[10px] opacity-90">${initial}</span>
            </div>`;
};

AFAAdmin.getBadge = function(status) {
    const st = (status || '').toLowerCase();
    if (st === 'ativo' || st === 'cliente' || st === 'concluido') {
        return `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>${status}</span>`;
    }
    if (st === 'inativo') {
        return `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-gray-500/10 text-gray-400 border border-gray-500/20">
            <span class="w-1.5 h-1.5 rounded-full bg-gray-400"></span>Inativo</span>`;
    }
    return `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-yellow-500/10 text-yellow-500 border border-yellow-500/20">
        <span class="w-1.5 h-1.5 rounded-full bg-yellow-500"></span>${status || 'Pendente'}</span>`;
};

AFAAdmin.setText = function(id, val) {
    const el = document.getElementById(id);
    if (el) el.innerText = val;
};

// --------------------------------------------
// Funções de Data (preservadas do original)
// --------------------------------------------
AFAAdmin.formatarDataRobusta = function(str) {
    if (!str) return null;
    if (!isNaN(str) && str > 20000) {
        const date = new Date(Math.round((str - 25569) * 86400 * 1000));
        return date.toISOString().split('T')[0];
    }
    var p = str.split(/[\/\-\.]/);
    if (p.length === 3) {
        if (p[2].length <= 2) return '20' + p[2].padStart(2, '0') + '-' + p[1].padStart(2, '0') + '-' + p[0].padStart(2, '0');
        if (p[2].length === 4) return p[2] + '-' + p[1].padStart(2, '0') + '-' + p[0].padStart(2, '0');
        if (p[0].length === 4) return p[0] + '-' + p[1].padStart(2, '0') + '-' + p[2].padStart(2, '0');
    }
    return null;
};

AFAAdmin.formatDate = function(dateStr) {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
};

// --------------------------------------------
// Leitor de Arquivos (SheetJS)
// --------------------------------------------
AFAAdmin.lerArquivoSeguro = async function(file) {
    var nome = file.name.toLowerCase();
    var data = await file.arrayBuffer();
    if (typeof XLSX === 'undefined') {
        throw new Error("Biblioteca XLSX não carregada");
    }
    var wb = XLSX.read(data, { type: 'array' });
    return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: "" });
};

// --------------------------------------------
// Carregamento de Filtros (Shared)
// --------------------------------------------
AFAAdmin.carregarFiltros = async function() {
    console.log('[AFAAdmin] Carregando filtros globais...');
    try {
        const [{ data: parceiros, error: pErr }, { data: empresas, error: eErr }] = await Promise.all([
            window.supabase.from('parceiros').select('id, nome').order('nome'),
            window.supabase.from('empresas').select('id, nome_fantasia').order('nome_fantasia')
        ]);
        
        if (pErr) throw pErr;
        if (eErr) throw eErr;
        
        const optsParceiros = '<option value="">Todos os Parceiros</option>' + 
            (parceiros || []).map(p => `<option value="${p.id}">${p.nome}</option>`).join('');
        
        ['filtro-empresa-parceiro', 'filtro-contato-parceiro', 'filtro-fecho-parceiro', 'filtro-sso-parceiro', 'filtro-enc-parceiro'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.innerHTML = optsParceiros;
        });
        
        const optsEmpresas = '<option value="">Todas as Empresas</option>' + 
            (empresas || []).map(e => `<option value="${e.id}">${e.nome_fantasia}</option>`).join('');
        
        ['filtro-trab-empresa', 'filtro-pcmso-empresa', 'filtro-sso-empresa', 'filtro-enc-empresa', 'filtro-pgr-empresa', 'filtro-contato-empresa'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.innerHTML = optsEmpresas;
        });

        console.log('[AFAAdmin] Filtros carregados com sucesso');
    } catch (error) {
        console.error('[AFAAdmin] Erro ao carregar filtros:', error);
        AFAAdmin.showToast('Erro ao carregar opções de filtro', 'error');
    }
};

// --------------------------------------------
// CRUD Empresas (Shared para uso em módulos)
// --------------------------------------------
AFAAdmin.editarEmpresa = async function(id) {
    var emp = await window.supabase.from('empresas').select('*').eq('id', id).single();
    if (!emp.data) return AFAAdmin.showToast('Empresa não encontrada', 'error');
    
    var nome = prompt('Nome Fantasia:', emp.data.nome_fantasia);
    if (nome === null) return;
    
    var cnpj = prompt('CNPJ (Somente números):', emp.data.cnpj);
    var { error } = await window.supabase.from('empresas').update({ nome_fantasia: nome, cnpj: cnpj }).eq('id', id);
    
    if (error) AFAAdmin.showToast('Erro: ' + error.message, 'error');
    else {
        AFAAdmin.showToast('Empresa atualizada!', 'success');
        if (AFAAdmin.CadastroModule) AFAAdmin.CadastroModule.filtrarEmpresas();
    }
};

AFAAdmin.excluirEmpresa = async function(id) {
    if (!confirm('Tem certeza que deseja excluir esta empresa?')) return;
    var { error } = await window.supabase.from('empresas').delete().eq('id', id);
    if (error) AFAAdmin.showToast('Erro: ' + error.message, 'error');
    else {
        AFAAdmin.showToast('Excluído!', 'success');
        if (AFAAdmin.CadastroModule) AFAAdmin.CadastroModule.filtrarEmpresas();
    }
};

AFAAdmin.editarTrabalhador = async function(id) {
    var t = await window.supabase.from('trabalhadores').select('*').eq('id', id).single();
    if (!t.data) return AFAAdmin.showToast('Trabalhador não encontrado', 'error');
    
    var nome = prompt('Nome:', t.data.nome);
    if (nome === null) return;
    
    var cargo = prompt('Cargo:', t.data.cargo || '');
    var { error } = await window.supabase.from('trabalhadores').update({ nome: nome, cargo: cargo || null }).eq('id', id);
    
    if (error) AFAAdmin.showToast('Erro: ' + error.message, 'error');
    else {
        AFAAdmin.showToast('Trabalhador atualizado!', 'success');
        if (AFAAdmin.CadastroModule) AFAAdmin.CadastroModule.filtrarTrabalhadores();
    }
};

AFAAdmin.excluirTrabalhador = async function(id) {
    if (!confirm('Tem certeza que deseja excluir este trabalhador?')) return;
    var { error } = await window.supabase.from('trabalhadores').delete().eq('id', id);
    if (error) AFAAdmin.showToast('Erro: ' + error.message, 'error');
    else {
        AFAAdmin.showToast('Excluído!', 'success');
        if (AFAAdmin.CadastroModule) AFAAdmin.CadastroModule.filtrarTrabalhadores();
    }
};

// --------------------------------------------
// Importação de Empresas (preservada)
// --------------------------------------------
AFAAdmin.importarEmpresas = async function(evt) {
    const btn = evt.target.parentElement;
    const textOrig = btn.innerHTML;
    btn.innerHTML = '<i class="ph ph-spinner animate-spin text-lg"></i> Processando...';
    
    var file = evt.target.files[0];
    if (!file) { btn.innerHTML = textOrig; return; }
    
    try {
        var linhas = await AFAAdmin.lerArquivoSeguro(file);
        if (!linhas || linhas.length < 2) {
            AFAAdmin.showToast('Arquivo vazio ou inválido', 'error');
            return;
        }

        var { data: parceiros } = await window.supabase.from('parceiros').select('id, nome');
        var parcMap = {};
        parceiros?.forEach(p => { parcMap[p.nome.toLowerCase().trim()] = p.id; });

        var headers = linhas[0].map(h => (h || '').toString().toLowerCase().trim());
        var getIdx = kw => headers.findIndex(h => kw.some(k => h.includes(k)));
        var idx = {
            fantasia: getIdx(['fantasia', 'nome', 'razão', 'razao']),
            cnpj: getIdx(['cnpj']),
            email: getIdx(['email', 'e-mail']),
            parceiro: getIdx(['parceiro', 'contador'])
        };

        var success = 0, err = 0;
        for (var i = 1; i < linhas.length; i++) {
            var vals = linhas[i];
            if (!vals || vals.length < 2) continue;
            var getV = ix => ix !== -1 && vals[ix] ? vals[ix].toString().trim() : '';

            var cnpjPlanilha = getV(idx.cnpj).replace(/\D/g, '');
            if (!cnpjPlanilha) continue;

            var nomeParc = getV(idx.parceiro).toLowerCase();
            var parcId = parcMap[nomeParc] || null;

            var dados = {
                razao_social: getV(idx.fantasia),
                nome_fantasia: getV(idx.fantasia),
                cnpj: cnpjPlanilha,
                email: getV(idx.email) || null,
                parceiro_id: parcId,
                status: 'ativo'
            };

            const { error } = await window.supabase.from('empresas').upsert(dados, { onConflict: 'cnpj' });
            error ? err++ : success++;
        }
        
        AFAAdmin.showToast(`Importação finalizada: ${success} salvas, ${err} erros.`, success > 0 ? 'success' : 'error');
        if (AFAAdmin.CadastroModule) AFAAdmin.CadastroModule.filtrarEmpresas();
    } catch (e) {
        AFAAdmin.showToast('Erro ao ler arquivo: ' + e.message, 'error');
    } finally {
        btn.innerHTML = textOrig;
        evt.target.value = '';
    }
};

// --------------------------------------------
// Importação de Trabalhadores (preservada)
// --------------------------------------------
AFAAdmin.importarTrabalhadores = async function(evt) {
    // ✅ FIX: btn-import-trab não existe no HTML. Usa o label pai do input, mesmo padrão de importarEmpresas.
    const btn = evt.target.parentElement;
    if (!btn) return;

    const textOrig = btn.innerHTML;
    btn.innerHTML = '<i class="ph ph-spinner animate-spin text-lg"></i> Analisando...';
    
    var file = evt.target.files[0];
    if (!file) { btn.innerHTML = textOrig; return; }
    
    try {
        var linhas = await AFAAdmin.lerArquivoSeguro(file);
        if (!linhas || linhas.length < 2) {
            AFAAdmin.showToast('Arquivo vazio', 'error');
            return;
        }

        var { data: empresas } = await window.supabase.from('empresas').select('id, nome_fantasia, cnpj, razao_social');
        var empMap = {};
        empresas?.forEach(e => {
            if (e.nome_fantasia) empMap[e.nome_fantasia.toLowerCase().trim()] = e.id;
            if (e.razao_social) empMap[e.razao_social.toLowerCase().trim()] = e.id;
            if (e.cnpj) empMap[e.cnpj.replace(/\D/g, '')] = e.id;
        });

        var headers = linhas[0].map(h => (h || '').toString().toLowerCase().trim());
        var getIdx = kw => headers.findIndex(h => kw.some(k => h.includes(k)));
        var idx = {
            empresa: getIdx(['empresa']),
            cnpj: getIdx(['cnpj']),
            nome: getIdx(['nome', 'funcionário', 'colaborador']),
            cpf: getIdx(['cpf']),
            cargo: getIdx(['cargo', 'função', 'funcao']),
            setor: getIdx(['setor', 'departamento']),
            cbo: getIdx(['cbo']),
            sexo: getIdx(['sexo']),
            nasc: getIdx(['nascimento']),
            matricula: getIdx(['matricula', 'matrícula']),
            admissao: getIdx(['admissão', 'admissao'])
        };

        var success = 0, err = 0;
        for (var i = 1; i < linhas.length; i++) {
            var vals = linhas[i];
            if (!vals || vals.length < 3) continue;
            var getV = ix => ix !== -1 && vals[ix] ? vals[ix].toString().trim() : '';

            var cnpjEmp = getV(idx.cnpj).replace(/\D/g, '');
            var nomeEmp = getV(idx.empresa).toLowerCase();

            var empId = cnpjEmp ? empMap[cnpjEmp] : null;
            if (!empId && nomeEmp) {
                empId = empMap[nomeEmp];
                if (!empId) {
                    for (const [key, val] of Object.entries(empMap)) {
                        if (key.length > 5 && (nomeEmp.includes(key) || key.includes(nomeEmp))) {
                            empId = val;
                            break;
                        }
                    }
                }
            }

            if (!empId) { err++; continue; }

            var cpfLimpo = getV(idx.cpf).replace(/\D/g, '');
            if (!cpfLimpo) continue;

            var sexoStr = getV(idx.sexo).toUpperCase();

            var dados = {
                empresa_id: empId,
                nome: getV(idx.nome),
                cpf: cpfLimpo,
                cargo: getV(idx.cargo) || null,
                setor: getV(idx.setor) || null,
                cbo: getV(idx.cbo) || null,
                matricula_esocial: getV(idx.matricula) || null,
                sexo_biologico: sexoStr.startsWith('M') ? 'masculino' : (sexoStr.startsWith('F') ? 'feminino' : null),
                data_nascimento: AFAAdmin.formatarDataRobusta(getV(idx.nasc)),
                data_admissao: AFAAdmin.formatarDataRobusta(getV(idx.admissao)),
                status_vinculo: 'ativo',
                status: 'ativo'
            };

            const { error } = await window.supabase.from('trabalhadores').upsert(dados, { onConflict: 'cpf' });
            error ? err++ : success++;
        }
        
        AFAAdmin.showToast(`<b>Importação Vidas</b><br/>${success} registrados.<br/>${err} pulados/erros.`, success > 0 ? 'success' : 'error');
        if (AFAAdmin.CadastroModule) AFAAdmin.CadastroModule.filtrarTrabalhadores();
        if (AFAAdmin.DashboardModule) AFAAdmin.DashboardModule.carregarKPIs();
    } catch (e) {
        AFAAdmin.showToast('Falha crítica na importação: ' + e.message, 'error');
    } finally {
        btn.innerHTML = textOrig;
        evt.target.value = '';
    }
};

// Exportar para uso global (apenas se não existir)
if (!window.AFAAdmin) window.AFAAdmin = AFAAdmin;
