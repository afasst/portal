// ============================================
// copilotExecutor.js - Executor Seguro do Copiloto IA
// ============================================

import actionRegistry from './actionRegistry.js';
import { CopilotActionStatus } from './copilotTypes.js';
import CopilotPermissions from './copilotPermissions.js';
import CopilotAudit from './copilotAudit.js';

class CopilotExecutor {
  async executeAction(request, context) {
    const action = actionRegistry.getAction(request.actionName);
    if (!action) {
      return {
        ok: false,
        status: CopilotActionStatus.FAILED,
        message: `Ação '${request.actionName}' não encontrada no registry`,
        error: 'ACTION_NOT_FOUND'
      };
    }

    if (!CopilotPermissions.canRunCopilotAction(context.user, action)) {
      CopilotAudit.logEvent({
        actionName: request.actionName,
        status: 'rejected',
        input: request.input,
        userId: context.user?.id,
        message: 'Permissão insuficiente',
        risk: action.risk,
        source: request.source
      });
      return {
        ok: false,
        status: CopilotActionStatus.REJECTED,
        message: 'Permissão insuficiente para esta ação',
        error: 'INSUFFICIENT_PERMISSIONS'
      };
    }

    try {
      this._validateInput(action.inputSchema, request.input);

      if (action.requiresConfirmation && !request.confirmationToken) {
        const token = this._generateToken();
        return {
          ok: true,
          status: CopilotActionStatus.AWAITING_CONFIRMATION,
          message: `Confirmação necessária para: ${action.description}`,
          requiresConfirmation: true,
          confirmationToken: token,
          preview: `[Preview] ${action.name} com dados: ${JSON.stringify(request.input)}`
        };
      }

      const result = await action.handler(request.input, context);

      CopilotAudit.logEvent({
        actionName: request.actionName,
        status: 'executed',
        input: request.input,
        userId: context.user?.id,
        message: result.message || 'Ação executada com sucesso',
        risk: action.risk,
        source: request.source
      });

      return {
        ok: true,
        status: CopilotActionStatus.EXECUTED,
        message: result.message || 'Ação executada com sucesso',
        data: result.data || null
      };
    } catch (error) {
      CopilotAudit.logEvent({
        actionName: request.actionName,
        status: 'failed',
        input: request.input,
        userId: context.user?.id,
        message: error.message,
        risk: action.risk,
        source: request.source,
        error: error.message
      });

      return {
        ok: false,
        status: CopilotActionStatus.FAILED,
        message: `Erro ao executar: ${error.message}`,
        error: error.message
      };
    }
  }

  _validateInput(schema, input) {
    if (!schema) return;
    for (const [key, field] of Object.entries(schema)) {
      if (field.required && (!input || !input[key])) {
        throw new Error(`Campo obrigatório '${key}' não fornecido`);
      }
    }
  }

  _generateToken() {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  }
}

export default new CopilotExecutor();