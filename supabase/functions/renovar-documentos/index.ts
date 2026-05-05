import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@^2.39.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  try {
    const { action } = await req.json().catch(() => ({}));

    if (action === "stats") {
      const { data: stats, error: statsError } = await supabase.rpc("fn_estatisticas_renovacao");
      if (statsError) throw statsError;

      const { data: aVencer, error: aVencerError } = await supabase.rpc("fn_documentos_a_vencer", { dias_antecipacao: 90 });
      if (aVencerError) throw aVencerError;

      return new Response(
        JSON.stringify({
          success: true,
          stats: stats?.[0] || {},
          documentos_a_vencer: aVencer || []
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "force-renew") {
      const { documentoId } = await req.json();
      if (!documentoId) throw new Error("ID do documento não fornecido");

      const { data: doc, error: docError } = await supabase
        .from("programas_sst")
        .select("*")
        .eq("id", documentoId)
        .single();

      if (docError || !doc) throw new Error("Documento não encontrado");
      if (doc.status !== "vigente") throw new Error("Documento não está vigente");

      const periodicidade = doc.periodicidade_meses || (doc.tipo === "LTCAT" ? 24 : 12);
      const novaVersao = doc.versao + 1;

      await supabase.from("programas_sst").update({ status: "vencido", atualizado_em: new Date().toISOString() }).eq("id", doc.id);

      const { error: insertError } = await supabase.from("programas_sst").insert({
        empresa_id: doc.empresa_id,
        unidade_id: doc.unidade_id,
        tipo: doc.tipo,
        status: "vigente",
        versao: novaVersao,
        valido_de: new Date().toISOString().split("T")[0],
        valido_ate: new Date(Date.now() + periodicidade * 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        renovacao_automatica: doc.renovacao_automatica,
        periodicidade_meses: periodicidade,
        data_ultima_renovacao: new Date().toISOString(),
        arquivo_url: doc.arquivo_url,
        observacoes: `Renovação forçada via API em ${new Date().toISOString()}. Versão anterior: ${doc.versao}`,
      });

      if (insertError) throw insertError;

      return new Response(
        JSON.stringify({ success: true, message: `Documento renovado para versão ${novaVersao}` }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: result, error: rpcError } = await supabase.rpc("fn_renovar_documentos_vencidos");

    if (rpcError) {
      console.error("Erro na função RPC:", rpcError);
      return new Response(
        JSON.stringify({ success: false, error: rpcError.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const renovados = result?.[0] || [];
    const erros = result?.[1] || [];

    console.log(`Renovação automática: ${renovados.length} documentos processados`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `${renovados.length} documento(s) renovado(s) automaticamente`,
        renovados: renovados.length,
        erros: erros.length > 0 ? erros : null
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Erro na Edge Function:", error);
    return new Response(
      JSON.stringify({ success: false, error: (error as Error).message }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});