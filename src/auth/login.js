import { supabase } from '/src/shared/supabaseClient.js';

const formGestao = document.getElementById('form-gestao');
const formAluno = document.getElementById('form-aluno');
const btnGestao = document.getElementById('btn-gestao');
const btnAluno = document.getElementById('btn-aluno');

btnGestao.addEventListener('click', () => {
    formGestao.classList.remove('hidden');
    formAluno.classList.add('hidden');
    btnGestao.className = 'flex-1 py-3 text-xs font-bold rounded-xl bg-surface-card border border-transparent text-content-primary transition-all hover:bg-afa-brand/10';
    btnAluno.className = 'flex-1 py-3 text-xs font-bold rounded-xl text-content-muted hover:text-content-primary transition-all hover:bg-surface-card';
});

btnAluno.addEventListener('click', () => {
    formGestao.classList.add('hidden');
    formAluno.classList.remove('hidden');
    btnAluno.className = 'flex-1 py-3 text-xs font-bold rounded-xl bg-surface-card border border-transparent text-content-primary transition-all hover:bg-afa-brand/10';
    btnGestao.className = 'flex-1 py-3 text-xs font-bold rounded-xl text-content-muted hover:text-content-primary transition-all hover:bg-surface-card';
});

formGestao.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email-gestao').value;
    const password = document.getElementById('senha-gestao').value;
    const btn = document.getElementById('btn-submit-gestao');
    
    btn.innerHTML = '<i class="ph ph-spinner animate-spin"></i> AUTENTICANDO...';
    btn.disabled = true;

    try {
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw new Error("E-mail ou senha incorretos.");

        const { data: perfil, error: perfilError } = await supabase.from('perfis').select('tipo, nome').eq('id', authData.user.id).single();
        if (perfilError || !perfil) throw new Error("Perfil não configurado.");

        localStorage.setItem('afa_user_session', JSON.stringify({ id: authData.user.id, nome: perfil.nome, tipo: perfil.tipo }));
        
        const rotas = { 'admin': 'admin.html', 'parceiro': 'parceiro.html', 'cliente': 'cliente.html' };
        window.location.href = rotas[perfil.tipo] || 'login.html';

    } catch (err) {
        alert(err.message);
        btn.innerHTML = '<i class="ph ph-sign-in"></i> Acessar Painel';
        btn.disabled = false;
    }
});

formAluno.addEventListener('submit', async (e) => {
    e.preventDefault();
    const cpf = document.getElementById('cpf-aluno').value.replace(/\D/g, '');
    const btn = document.getElementById('btn-submit-aluno');

    if (cpf.length !== 11) return alert("CPF inválido.");

    btn.innerHTML = '<i class="ph ph-spinner animate-spin"></i> BUSCANDO...';
    btn.disabled = true;

    try {
        const { data: trab, error } = await supabase.from('trabalhadores').select('id, nome, cpf, status_vinculo').eq('cpf', cpf).single();
        if (error || !trab) throw new Error("CPF não encontrado.");
        if (trab.status_vinculo !== 'ativo') throw new Error("Acesso inativo.");

        localStorage.setItem('afa_aluno_session', JSON.stringify(trab));
        window.location.href = 'ead.html';
    } catch (err) {
        alert(err.message);
        btn.innerHTML = '<i class="ph ph-graduation-cap"></i> Entrar no EAD';
        btn.disabled = false;
    }
});