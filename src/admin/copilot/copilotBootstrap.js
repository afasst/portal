// ============================================
// copilotBootstrap.js - Inicialização dos módulos do Copiloto IA
// Carrega o serviço de IA com tool calling
// ============================================

(async function bootstrapCopilot() {
  
  try {
    
    const interpreter = (await import('./copilotInterpreter.js'));
    const { askAI } = await import('./openaiService.js');

window.__copilotInterpreter = interpreter;
    window.__askAI = askAI;

    
    document.dispatchEvent(new CustomEvent('copilot:ready'));
  } catch (_err) {
    console.error('[Copilot] Erro ao inicializar.');
  }
})();