import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseKey);

// Sinal global de prontidão do Supabase - reutilizado por todas as áreas
window.afaSupabaseReady = Promise.resolve(supabase);