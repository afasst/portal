// Admin Copilot Panel - Interface do chat
// Este arquivo foi refatorado para funcionar corretamente com o módulo

(function () {
  
  var PANEL_HTML =
    '<div style="padding:16px;border-bottom:1px solid var(--border-color,#333);display:flex;justify-content:space-between;align-items:center;">' +
      '<strong>Copiloto IA</strong>' +
      '<button id="copilot-close" style="background:none;border:none;color:inherit;font-size:22px;cursor:pointer;">&times;</button>' +
    '</div>' +
    '<div id="copilot-messages" style="flex:1;overflow:auto;padding:16px;font-size:13px;line-height:1.6;display:flex;flex-direction:column;gap:4px;"></div>' +
    '<div id="copilot-status" style="padding:4px 16px;font-size:11px;color:var(--text-muted,#666);display:none;">' +
      '<span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:#f59e0b;margin-right:6px;"></span>' +
      '<span id="copilot-status-text">Consultando banco de dados...</span>' +
    '</div>' +
    '<form id="copilot-form" style="padding:12px;border-top:1px solid var(--border-color,#333);display:flex;gap:8px;">' +
      '<input id="copilot-input" placeholder="Faca uma pergunta sobre os dados..." style="flex:1;padding:10px;border-radius:10px;border:1px solid var(--border-color,#333);background:var(--bg-element,#222);color:inherit;font-size:13px;">' +
      '<button style="padding:10px 16px;border-radius:10px;border:none;background:#b21212;color:white;font-weight:700;cursor:pointer;font-size:13px;">Enviar</button>' +
    '</form>';

  var messageHistory = [];
  var ready = false;
  var lastUserMessage = '';

  function addMessage(text, isUser) {
    var container = document.getElementById('copilot-messages');
    if (!container) return;
    var html;
    if (isUser) {
      html = '<div style="text-align:right;margin:8px 0;"><span style="background:var(--bg-element,#222);padding:8px 14px;border-radius:16px 16px 4px 16px;display:inline-block;max-width:88%;font-size:13px;line-height:1.5;"><strong style="opacity:.6;font-size:11px;">VOCE</strong><br>' + text + '</span></div>';
    } else {
      var formatted = text.replace(/\n/g, '<br>');
      html = '<div style="margin:8px 0;"><span style="background:rgba(178,18,18,.08);padding:8px 14px;border-radius:16px 16px 16px 4px;display:inline-block;max-width:88%;font-size:13px;line-height:1.5;"><strong style="opacity:.6;font-size:11px;color:#b21212;">COPILOTO IA</strong><br>' + formatted + '</span></div>';
    }
    container.insertAdjacentHTML('beforeend', html);
    container.scrollTop = container.scrollHeight;
  }

  function setLoading(loading) {
    var status = document.getElementById('copilot-status');
    var textEl = document.getElementById('copilot-status-text');
    if (!status) return;
    status.style.display = loading ? 'block' : 'none';
    if (textEl) textEl.textContent = loading ? 'Consultando banco de dados e processando...' : '';
  }

  function waitForAI() {
    return new Promise(function (resolve) {
      if (window.__askAI) { resolve(); return; }
      document.addEventListener('copilot:ready', function () { resolve(); }, { once: true });
      setTimeout(resolve, 8000);
    });
  }

  function createCopilot() {
    if (document.getElementById('copilot-toggle')) return;

    var root = document.getElementById('admin-copilot-root') || document.body;

    var button = document.createElement('button');
    button.id = 'copilot-toggle';
    button.textContent = 'IA';
    button.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:99999;width:56px;height:56px;border-radius:999px;border:none;background:#b21212;color:white;font-weight:800;cursor:pointer;box-shadow:0 12px 30px rgba(0,0,0,.35);font-size:18px;';

    var panel = document.createElement('div');
    panel.id = 'copilot-panel';
    panel.style.cssText = 'position:fixed;top:0;right:-440px;width:420px;max-width:100vw;height:100vh;z-index:99998;background:var(--bg-card,#111);color:var(--text-primary,#fff);border-left:1px solid var(--border-color,#333);transition:right .3s ease;display:flex;flex-direction:column;box-shadow:-20px 0 60px rgba(0,0,0,.4);font-family:Outfit,sans-serif;';

    panel.innerHTML = PANEL_HTML;
    root.appendChild(panel);
    root.appendChild(button);

    function toggle() {
      var isOpen = panel.style.right === '0px';
      panel.style.right = isOpen ? '-440px' : '0px';
    }

    button.onclick = toggle;
    panel.querySelector('#copilot-close').onclick = toggle;

    addMessage('Ola! Sou o copiloto inteligente da AFA. Posso consultar dados em tempo real sobre empresas, trabalhadores, ASOs, documentos e muito mais.\n\nExemplos:\n- "Quantas empresas temos?"\n- "Liste os trabalhadores da empresa X"\n- "Mostre os ASOs vencidos"\n- "Qual a situacao da empresa Y?"');

    panel.querySelector('#copilot-form').onsubmit = async function (e) {
      e.preventDefault();
      var input = panel.querySelector('#copilot-input');
      var text = input.value.trim();
      if (!text) return;

      input.value = '';
      addMessage(text, true);
      setLoading(true);

      try {
        if (!window.__askAI) {
          await waitForAI();
        }

        if (!window.__askAI) {
          addMessage('O servico de IA ainda nao carregou. Aguarde um momento e tente novamente.');
          setLoading(false);
          return;
        }

        var result = await window.__askAI(text, messageHistory);

        if (result.error) {
          addMessage('Erro: ' + result.error);
        } else {
          addMessage(result.message);
          if (result.history) {
            // Manter apenas última interação (usuário + IA) no histórico
            messageHistory = result.history.slice(-2);
          }
        }
      } catch (err) {
        var safeMsg = String(err.message || '')
          .replace(/sk-proj-[A-Za-z0-9_-]{10,}/g, '[REDACTED]')
          .replace(/sk-[A-Za-z0-9_-]{20,}/g, '[REDACTED]')
          .replace(/nvapi-[A-Za-z0-9_-]{10,}/g, '[REDACTED]')
          .replace(/eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, '[REDACTED]')
          .replace(/Bearer\s+sk-[A-Za-z0-9_-]{3,}/gi, 'Bearer [REDACTED]');
        addMessage('Erro ao processar: ' + safeMsg);
      }

      setLoading(false);
    };

    // Marca como pronto mesmo sem o AI estar carregado
    ready = true;
    window.AdminCopilot = { toggle: toggle };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createCopilot);
  } else {
    createCopilot();
  }

})();