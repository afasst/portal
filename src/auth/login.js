import { supabase } from '/src/shared/supabaseClient.js';
import { checkUserSession } from './session.js';

// Elementos do DOM
const formAcesso = document.getElementById('form-acesso');
const formAdmin = document
.getElementById('form-admin');
const formTrabalhador = document.getElementById('form-trabalhador');

// Verifica se há sessão ativa ao carregar a página
document.addEventListener('DOMContentLoaded', async () => {
    const session = await checkUserSession();
    if (session && session.perfil) {
        // Se já estiver logado, redireciona para a página correta
        const redirecionamentos = {
            'admin': 'admin.html',
            'parceiro': 'parceiro.html',
            'cliente': 'cliente.html'
        };
        window.location.href = redirecionamentos[session.perfil] || 'login.html';
    }
});

// Função para redirecionamento baseado no perfil
function redirecionarPorPerfil(perfil) {
    const rotas = { 
        'admin': 'admin.html',
        'parceiro': 'parceiro.html',
        'cliente': 'cliente.html',
        'trabalhador': 'ead.html'
    };
    window.location.href = rotas[perfil] || 'login.html';
}

// Evento de submissão do formulário de acesso institucional
document.getElementById('form-acesso').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email-acesso').value;
    const password = document.getElementById('senha-acesso').value;
    const tipoAcesso = document.getElementById('tipo-acesso').value;
    const btn = document.getElementById('btn-submit-acesso');
    
    btn.innerHTML = '<i class="ph ph-spinner animate-spin"></i> AUTENTICANDO...';
    btn.disabled = true;

    try {
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ 
            email, 
            password 
        });
        
        if (authError) throw new Error("E-mail ou senha incorretos.");
        
        const { data: perfil, error: perfilError } = await supabase.from('perfis').select('tipo, nome').eq('id', authData.user.id).single();
        if (perfilError || !perfil) throw new Error("Perfil não configurado.");
        
        localStorage.setItem('afa_user_session', JSON.stringify({ id: authData.user.id, nome: perfil.nome, tipo: perfil.tipo }));
        
        // Redireciona baseado no tipo de perfil
        redirecionarPorPerfil(perfil.tipo);
    } catch (err) {
        alert(err.message);
        btn.innerHTML = '<i class="ph ph-arrow-right"></i> Acessar portal';
        btn.disabled = false;
    }
});

// Evento de submissão do formulário de acesso administrativo
document.getElementById('form-admin').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email-admin').value;
    const password = document.getElementById('senha-admin').value;
    const btn = document.getElementById('btn-submit-admin');
    
    btn.innerHTML = '<i class="ph ph-spinner animate-spin"></i> AUTENTICANDO...';
    btn.disabled = true;

    try {
        const { data, error: authError } = await supabase.auth.signInWithPassword({ 
            email, 
            password 
        });
        
        if (authError) throw authError;
        
        // Redireciona para a página de admin após login
        window.location.href = 'admin.html';
    } catch (err) {
        alert('Erro de autenticação: ' + err.message);
        btn.innerHTML = 'Entrar';
        btn.disabled = false;
    }
});

// Evento de submissão do formulário de trabalhador
document.getElementById('form-trabalhador').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nome = document.getElementById('nome-trabalhador').value;
    const cpf = document.getElementById('cpf-trabalhador').value.replace(/\D/g, '');
    
    if (cpf.length !== 11) return alert("CPF inválido.");
    
    const btn = document.getElementById('btn-submit-trabalhador');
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