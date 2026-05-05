import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // 1. Verifica se quem está invocando é um admin autenticado
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Não autorizado.");

    // Client normal para verificar a sessão do chamador
    const supabaseUser = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !user) throw new Error("Sessão inválida.");

    // Verifica se o perfil do chamador é 'admin'
    const { data: perfil, error: perfilError } = await supabaseUser
      .from("perfis")
      .select("tipo")
      .eq("id", user.id)
      .single();

    if (perfilError || perfil?.tipo !== "admin") {
      throw new Error("Acesso negado: apenas administradores podem criar usuários.");
    }

    // 2. Extrai os dados do corpo da requisição
    const { nome, email, senha, tipo } = await req.json();

    if (!nome || !email || !tipo) {
      throw new Error("Campos obrigatórios: nome, email, tipo.");
    }

    // 3. Usa o client Admin (Service Role) para criar o usuário — seguro no servidor
    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Cria o usuário no Supabase Auth
    const { data: novoUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: senha || "mudar@123",
      email_confirm: true,
    });

    if (createError) throw new Error(`Erro ao criar usuário: ${createError.message}`);

    // Cria o perfil relacionado na tabela 'perfis'
    const { error: perfilInsertError } = await supabaseAdmin
      .from("perfis")
      .insert([{ id: novoUser.user.id, nome, tipo }]);

    if (perfilInsertError) {
      // Tenta desfazer a criação do auth user em caso de erro no perfil
      await supabaseAdmin.auth.admin.deleteUser(novoUser.user.id);
      throw new Error(`Erro ao criar perfil: ${perfilInsertError.message}`);
    }

    return new Response(
      JSON.stringify({ success: true, userId: novoUser.user.id }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: (error as Error).message }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
