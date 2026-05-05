import { supabase } from '/src/shared/supabaseClient.js';

const form = document.getElementById('form-login');
const btn = document.getElementById('btn-submit');
const errorMsg = document.getElementById('error-msg');

function mostrarErro(msg) {
  errorMsg.textContent = msg;
  errorMsg.classList.remove('hidden');
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorMsg.classList.add('hidden');

  const email = document.getElementById('email').value;
  const password = document.getElementById('senha').value;

  btn.innerHTML = '<i class="ph ph-spinner animate-spin"></i> Autenticando...';
  btn.disabled = true;

  try {
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) throw new Error('E-mail ou senha incorretos.');

    const { data: perfil, error: perfilError } = await supabase
      .from('perfis')
      .select('tipo, nome')
      .eq('id', authData.user.id)
      .single();

    if (perfilError || !perfil) throw new Error('Perfil não configurado. Contate o administrador.');

    if (perfil.tipo === 'admin') throw new Error('Acesso administrativo. Use o portal específico.');

    if (perfil.tipo !== 'parceiro' && perfil.tipo !== 'cliente') throw new Error('Acesso não autorizado para este perfil.');

    localStorage.setItem('afa_user_session', JSON.stringify({ id: authData.user.id, nome: perfil.nome, tipo: perfil.tipo }));

    const rotas = { parceiro: 'parceiro.html', cliente: 'cliente.html' };
    window.location.href = rotas[perfil.tipo];

  } catch (err) {
    mostrarErro(err.message);
    btn.innerHTML = '<i class="ph ph-sign-in"></i> Acessar';
    btn.disabled = false;
  }
});