import { supabase } from '/src/shared/supabaseClient.js';

const form = document.getElementById('form-aluno');
const btn = document.getElementById('btn-submit');
const errorMsg = document.getElementById('error-msg');

function mostrarErro(msg) {
  errorMsg.textContent = msg;
  errorMsg.classList.remove('hidden');
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorMsg.classList.add('hidden');

  const cpf = document.getElementById('cpf-aluno').value.replace(/\D/g, '');
  if (cpf.length !== 11) { mostrarErro('CPF inválido. Digite 11 dígitos.'); return; }

  btn.innerHTML = '<i class="ph ph-spinner animate-spin"></i> Buscando...';
  btn.disabled = true;

  try {
    const { data, error } = await supabase
      .from('trabalhadores')
      .select('id, nome, cpf, status_vinculo')
      .eq('cpf', cpf)
      .single();

    if (error || !data) { throw new Error('CPF não encontrado.'); }
    if (data.status_vinculo !== 'ativo') { throw new Error('Acesso inativo. Procure o RH da sua empresa.'); }

    localStorage.setItem('afa_aluno_session', JSON.stringify(data));
    window.location.href = 'ead.html';
  } catch (err) {
    mostrarErro(err.message);
    btn.innerHTML = '<i class="ph ph-graduation-cap"></i> Entrar no EAD';
    btn.disabled = false;
  }
});