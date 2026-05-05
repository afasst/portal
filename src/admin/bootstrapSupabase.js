import { supabase } from '/src/shared/supabaseClient.js';

window.supabase = supabase;
window.afaSupabaseReady = Promise.resolve(supabase);

document.dispatchEvent(new CustomEvent('supabase:ready', { detail: { supabase } }));