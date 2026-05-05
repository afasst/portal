import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const supabaseUrl = 'https://rybazealwnwgqmuhfohn.supabase.co';
const serviceKey = process.argv[2];

if (!serviceKey) {
  console.error('Forneça a service_role key como argumento');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false }
});

async function main() {
  const sqlPath = process.argv[3] || './supabase/migrations_consolidado.sql';
  
  if (!fs.existsSync(sqlPath)) {
      console.error(`Arquivo não encontrado: ${sqlPath}`);
      process.exit(1);
  }

  const sqlFile = fs.readFileSync(sqlPath, 'utf8');

  console.log(`Executando migração: ${sqlPath}...`);

  try {
    // Note: exec_sql must be defined in your Supabase database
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

  process.exit(0);
}

main();