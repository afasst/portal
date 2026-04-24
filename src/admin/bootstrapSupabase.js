import { supabase } from '/src/shared/supabaseClient.js';

console.log('>>> INICIANDO SUPABASE...');

window.supabase = supabase;

window.supabase.supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
window.supabase.supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

console.log('>>> SUPABASE CRIADO!', typeof window.supabase);