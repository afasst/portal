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
    const { cpf } = await req.json();

    if (!cpf || cpf.length !== 11) {
      throw new Error("CPF inválido.");
    }

    // Usa o client Admin (Service Role) para consultar com segurança sem expor a tabela
    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: alunoData, error: alunoError } = await supabaseAdmin
      .from("trabalhadores")
      .select("id, nome, empresa_id, status")
      .eq("cpf", cpf)
      .single();

    if (alunoError || !alunoData) {
      throw new Error("CPF não encontrado ou não matriculado pela sua empresa.");
    }

    if (alunoData.status !== "ativo") {
      throw new Error("O seu cadastro encontra-se inativo. Procure o RH da sua empresa.");
    }

    return new Response(
      JSON.stringify({ success: true, aluno: alunoData }),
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
