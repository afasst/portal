import { supabase } from '/src/shared/supabaseClient.js';

const EAD_SESSION_KEY = 'afa_aluno_session';

export async function requireEADGuard() {
  const stored = localStorage.getItem(EAD_SESSION_KEY);
  
  if (!stored) {
    window.location.href = 'login.html';
    return null;
  }

  let worker;
  try {
    worker = JSON.parse(stored);
  } catch {
    window.location.href = 'login.html';
    return null;
  }

  if (!worker || !worker.id) {
    window.location.href = 'login.html';
    return null;
  }

  const { data, error } = await supabase
    .from('trabalhadores')
    .select('id, nome, cpf, empresa_id, status_vinculo')
    .eq('id', worker.id)
    .eq('status_vinculo', 'ativo')
    .single();

  if (error || !data) {
    window.location.href = 'login.html';
    return null;
  }

  window.workerAccessGranted = true;
  window.afaWorker = data;
  return data;
}

export function getWorker() {
  return window.afaWorker || null;
}