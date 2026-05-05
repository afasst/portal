import { supabase } from '/src/shared/supabaseClient.js';
import { getSupabaseSession, logout } from '/src/shared/session.js';

let parceiroLogado = null;
let clientesCarteira = [];

function showToast(msg, tipo) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const cores = { success: 'bg-emerald-500', error: 'bg-red-500', info: 'bg-blue-500', warning: 'bg-yellow-500 text-black' };
  const el = document.createElement('div');
  el.className = (cores[tipo] || cores.info) + ' text-white text-xs font-bold px-4 py-3 rounded-xl shadow-lg flex items-center gap-2';
  const icons = { success: 'check-circle', error: 'warning-circle', info: 'info', warning: 'warning' };
  el.innerHTML = '<i class="ph ph-' + (icons[tipo] || 'info') + '"></i> ' + msg;
  container.appendChild(el);
  setTimeout(function() { el.style.opacity = '0'; el.style.transition = 'opacity 0.3s'; setTimeout(function() { el.remove(); }, 300); }, 3500);
}

async function init() {
    const session = await getSupabaseSession();
    if (!session) { window.location.href = 'login.html'; return; }

    const { data: parceiro } = await supabase.from('parceiros').select('*').eq('id', session.user.id).single();
    if(parceiro) {
        parceiroLogado = parceiro;
        document.getElementById('nome-parceiro').innerText = parceiro.nome;
        carregarCarteira();
        carregarSelectEmpresas();
    } else {
        showToast('Parceiro não encontrado. Contate o administrador.', 'error');
    }
}

async function carregarCarteira() {
    const { data: empresas } = await supabase.from('empresas').select('id, nome_fantasia, cnpj').eq('parceiro_id', parceiroLogado.id).order('nome_fantasia');
    clientesCarteira = empresas || [];

    const container = document.getElementById('container-carteira');
    if(!empresas || empresas.length === 0) {
        container.innerHTML = '<div class="text-center py-12"><p class="text-content-muted">Nenhum cliente encontrado</p></div>';
        return;
    }

    container.innerHTML = '';
    for(const emp of empresas) {
        const { data: mov } = await supabase
            .from('movimentacoes_mensais')
            .select('status_afa, recibo_esocial')
            .eq('empresa_id', emp.id)
            .order('criado_em', { ascending: false })
            .limit(1)
            .maybeSingle();

        const st = mov?.status_afa || 'nao_enviado';
        const recibo = mov?.recibo_esocial;
        
        const stClass = st === 'concluido' ? 'text-green-500' : st === 'pendente' ? 'text-yellow-500' : 'text-red-500';
        const stIcon = st === 'concluido' ? '<i class="ph-fill ph-check-circle"></i>' : st === 'pendente' ? '<i class="ph-fill ph-hourglass-high"></i>' : '<i class="ph-fill ph-warning-circle"></i>';
        
        container.innerHTML += `
            <div class="flex items-center justify-between p-4 border-b border-surface-border hover:bg-surface-element transition-all">
                <div>
                    <p class="text-sm font-bold">${emp.nome_fantasia}</p>
                    <p class="text-xs text-content-muted font-mono">${emp.cnpj || 'Sem CNPJ'}</p>
                    ${recibo ? `
                        <p class="text-[9px] font-bold text-green-600 mt-1 flex items-center gap-1">
                            <i class="ph ph-fingerprint"></i> eSocial: ${recibo}
                        </p>
                    ` : ''}
                </div>
                <span class="text-sm font-bold flex items-center gap-1.5 ${stClass}">${stIcon} ${st === 'concluido' ? 'Validado' : st === 'pendente' ? 'Enviado' : 'Pendente'}</span>
            </div>
        `;
    }
}

async function carregarSelectEmpresas() {
    const { data: empresas } = await supabase.from('empresas').select('id, nome_fantasia, cnpj').eq('parceiro_id', parceiroLogado.id).order('nome_fantasia');
    const select = document.getElementById('select-empresa');
    if(select && empresas) {
        select.innerHTML = '<option value="">Selecione...</option>' + empresas.map(e => `<option value="${e.id}">${e.nome_fantasia} - ${e.cnpj || ''}</option>`).join('');
    }
}

window.enviarArquivoAfa = async (e) => {
    e.preventDefault();
    const empresaId = document.getElementById('select-empresa').value;
    const fileInput = document.getElementById('file-input');
    const file = fileInput.files[0];
    const btn = document.getElementById('btn-submit');

    if(!empresaId) return showToast('Selecione um cliente.', 'warning');
    if(!file) return showToast('Selecione um arquivo.', 'warning');

    btn.innerText = "Enviando...";
    btn.disabled = true;

    const fileName = `${empresaId}/${Date.now()}_${file.name}`;
    const { data, error } = await supabase.storage.from('documentos_clientes').upload(fileName, file);

    if(error) {
        showToast('Erro ao enviar: ' + error.message, 'error');
        btn.innerText = "Enviar para AFA";
        btn.disabled = false;
        return;
    }

    const { data: publicUrl } = supabase.storage.from('documentos_clientes').getPublicUrl(fileName);
    
    const { error: dbError } = await supabase.from('movimentacoes_mensais').insert({
        empresa_id: empresaId,
        tipo_envio: 'documentos',
        status_afa: 'pendente',
        arquivo_url: publicUrl.publicUrl,
        mes_referencia: new Date().toISOString()
    });

    if(!dbError) {
        showToast('Documentação enviada com sucesso!', 'success');
        document.getElementById('form-upload-parceiro').reset();
        showView('dashboard');
        carregarCarteira();
    } else {
        showToast('Erro ao registrar.', 'error');
    }

    btn.innerText = "Enviar para AFA";
    btn.disabled = false;
};

window.importarTrabalhadores = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const empresaId = document.getElementById('select-empresa').value;
    if (!empresaId) {
        showToast('Selecione um cliente primeiro!', 'warning');
        event.target.value = '';
        return;
    }

    try {
        const data = await parseFile(file);
        if (!data || data.length === 0) return showToast('Nenhum dado encontrado', 'warning');

        const colunas = Object.keys(data[0]).map(k => k.toLowerCase());
        const map = detectarMapeamento(colunas, ['nome', 'cpf', 'cargo', 'setor', 'data_admissao', 'data_demissao', 'matricula', 'funcao', 'data_nascimento', 'sexo']);

        if (!map.nome && !map.cpf) return showToast('Colunas obrigatórias: Nome ou CPF', 'error');

        let inseridos = 0, erros = 0;
        for (const row of data) {
            try {
                const trab = {
                    empresa_id: empresaId,
                    nome: map.nome ? getValue(row, map.nome) : null,
                    cpf: map.cpf ? getValue(row, map.cpf)?.replace(/\D/g, '') : null,
                    matricula_esocial: map.matricula ? getValue(row, map.matricula) : null,
                    funcao: map.funcao ? getValue(row, map.funcao) : null,
                    data_nascimento: map.data_nascimento ? formatDateFromExcel(getValue(row, map.data_nascimento)) : null,
                    sexo: map.sexo ? getValue(row, map.sexo)?.substring(0,1).toUpperCase() : null,
                    cargo: map.cargo ? getValue(row, map.cargo) : null,
                    setor: map.setor ? getValue(row, map.setor) : null,
                    data_admissao: map.data_admissao ? formatDateFromExcel(getValue(row, map.data_admissao)) : null,
                    data_demissao: map.data_demissao ? formatDateFromExcel(getValue(row, map.data_demissao)) : null,
                    situacao: map.data_demissao && getValue(row, map.data_demissao) ? 'desligado' : 'ativo',
                    status_vinculo: map.data_demissao && getValue(row, map.data_demissao) ? 'inativo' : 'ativo'
                };
                if (!trab.nome || !trab.cpf) continue;
                const { error } = await supabase.from('trabalhadores').insert(trab);
                if (!error) inseridos++; else erros++;
            } catch (e) { erros++; }
        }

        showToast(`${inseridos} trabalhadores importados${erros > 0 ? ', ' + erros + ' erros' : ''}`, erros > 0 ? 'warning' : 'success');
        
        await supabase.from('movimentacoes_mensais').insert({
            empresa_id: empresaId,
            tipo_envio: 'importacao_vidas',
            status_afa: 'pendente',
            mes_referencia: new Date().toISOString()
        });

    } catch (err) { showToast('Erro na importação: ' + err.message, 'error'); }
    event.target.value = '';
};

function parseFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = e.target.result;
                let rows;
                if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
                    const workbook = XLSX.read(data, { type: 'binary' });
                    rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
                } else {
                    const text = new TextDecoder('utf-8').decode(data);
                    const lines = text.split(/\r?\n/).filter(r => r.trim());
                    const headers = lines[0].split(/[,;]/).map(h => h.trim().replace(/"/g, ''));
                    rows = lines.slice(1).map(line => {
                        const values = line.split(/[,;]/).map(v => v.trim().replace(/"/g, ''));
                        const obj = {};
                        headers.forEach((h, i) => { obj[h] = values[i] || ''; });
                        return obj;
                    });
                }
                resolve(rows);
            } catch (err) { reject(err); }
        };
        reader.onerror = reject;
        reader.readAsBinaryString(file);
    });
}

function detectarMapeamento(colunas, campos) {
    const map = {};
    campos.forEach(c => { const f = colunas.find(col => col.includes(c) || c.includes(col)); if(f) map[c] = f; });
    return map;
}

function getValue(row, key) {
    if (!key) return null;
    return row[key] || row[key.toLowerCase()] || row[key.toUpperCase()] || null;
}

function formatDateFromExcel(val) {
    if (!val) return null;
    if (val instanceof Date) return val.toISOString().split('T')[0];
    if (typeof val === 'number') { const d = new Date((val - 25569) * 86400 * 1000); return d.toISOString().split('T')[0]; }
    const d = new Date(val);
    return isNaN(d) ? null : d.toISOString().split('T')[0];
}

window.showView = (v, btn = null) => {
    ['dashboard', 'envio-lote'].forEach(id => document.getElementById(`view-${id}`).classList.add('hidden'));
    document.getElementById(`view-${v}`).classList.remove('hidden');
    
    document.querySelectorAll('.nav-btn').forEach(b => { b.classList.remove('active-nav'); b.classList.add('text-content-muted'); });
    if(btn) { btn.classList.add('active-nav'); btn.classList.remove('text-content-muted'); }
    
    if (btn) {
        document.getElementById('view-title').innerText = btn.innerText.trim();
    } else {
        document.getElementById('view-title').innerText = v;
    }
};

window.logout = logout;

const themeToggle = document.getElementById('theme-toggle');
const html = document.documentElement;
const savedTheme = localStorage.getItem('afa_theme') || 'dark';
if (savedTheme === 'dark') html.classList.add('dark');

if(themeToggle) {
    themeToggle.addEventListener('click', function() {
        html.classList.toggle('dark');
        localStorage.setItem('afa_theme', html.classList.contains('dark') ? 'dark' : 'light');
    });
}

async function startApp() {
    await Promise.all([
        new Promise(function(resolve) {
            if (window.parceiroAccessGranted) resolve();
            else document.addEventListener('parceiro:accessGranted', function() { resolve(); }, { once: true });
        }),
        window.afaSupabaseReady
    ]);
    init();
}

startApp();