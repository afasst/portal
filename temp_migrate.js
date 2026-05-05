import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

function getEnv(key) {
  const env = fs.readFileSync('.env', 'utf8');
  const line = env.split('\n').find(l => l.startsWith(key + '='));
  return line ? line.split('=')[1].trim() : null;
}

const supabaseUrl = getEnv('VITE_SUPABASE_URL');
const serviceKey = getEnv('VITE_SUPABASE_SERVICE_KEY');

if (!supabaseUrl || !serviceKey) {
  console.error('URL ou Service Key não encontrados no .env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false }
});

async function main() {
  const sqlPath = process.argv[2] || './supabase/migrations/012_fix_empresas_columns.sql';
  
  if (!fs.existsSync(sqlPath)) {
      console.error(`Arquivo não encontrado: ${sqlPath}`);
      process.exit(1);
  }

  const sqlFile = fs.readFileSync(sqlPath, 'utf8');
  console.log(`Executando migração: ${sqlPath}...`);

  try {
    const { data, error } = await supabase.rpc('exec_sql', { query: sqlFile });
    if (error) {
      console.error('Erro ao executar SQL:', error);
      process.exit(1);
    }
    console.log('Migração aplicada com sucesso!');
    console.log('Resultado:', data);
  } catch (err) {
    console.error('Erro:', err.message);
    process.exit(1);
  }
}

main();
