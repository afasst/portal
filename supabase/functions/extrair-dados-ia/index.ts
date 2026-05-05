import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
const OPENAI_MODEL = Deno.env.get("OPENAI_MODEL") || "gpt-4o-mini";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req: Request) => {
  // Responde ao pre-flight CORS
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    if (!OPENAI_API_KEY || !OPENAI_API_KEY.startsWith("sk-")) {
      throw new Error("Chave da OpenAI não configurada no servidor.");
    }

    const { publicUrl } = await req.json();

    if (!publicUrl) {
      throw new Error("URL do documento não fornecida.");
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: 'Você é um perito em documentos de RH da AFA SST. Analise a imagem/PDF em anexo (pode ser uma Ficha de Registro, CTPS, CNH ou Print de sistema). Extraia com precisão os dados do trabalhador para cadastro de SST. 
                
                Retorne APENAS um objeto JSON com estas chaves:
                - "nome": Nome completo.
                - "cpf": Apenas números (se possível).
                - "cargo": Título da função.
                - "admissao": Data no formato YYYY-MM-DD.
                
                Se não encontrar um dado, deixe a string vazia "". Não invente dados.',
              },
              {
                type: "image_url",
                image_url: { url: publicUrl },
              },
            ],
          },
        ],
        response_format: { type: "json_object" },

      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Erro na API OpenAI: ${errText}`);
    }

    const aiResult = await response.json();
    const dados = JSON.parse(aiResult.choices[0].message.content);

    return new Response(JSON.stringify({ success: true, dados }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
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
