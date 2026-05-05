// ============================================
// copilotTypes.js - Tipos do Copiloto IA
// AFA SST Portal
// ============================================

export const CopilotActionRisk = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical'
};

export const CopilotActionStatus = {
  PROPOSED: 'proposed',
  AWAITING_CONFIRMATION: 'awaiting_confirmation',
  EXECUTED: 'executed',
  REJECTED: 'rejected',
  FAILED: 'failed'
};

export class CopilotActionDefinition {
  constructor(name, description, risk, requiresConfirmation, requiredPermission, inputSchema, handler) {
    this.name = name;
    this.description = description;
    this.risk = risk;
    this.requiresConfirmation = requiresConfirmation;
    this.requiredPermission = requiredPermission;
    this.inputSchema = inputSchema;
    this.handler = handler;
  }
}

export class CopilotActionRequest {
  constructor(actionName, input, requestedBy, source, confirmationToken) {
    this.actionName = actionName;
    this.input = input;
    this.requestedBy = requestedBy;
    this.source = source;
    this.confirmationToken = confirmationToken || null;
  }
}

export class CopilotActionResult {
  constructor(ok, status, message, data, requiresConfirmation, confirmationToken, preview, error) {
    this.ok = ok;
    this.status = status;
    this.message = message;
    this.data = data || null;
    this.requiresConfirmation = requiresConfirmation || false;
    this.confirmationToken = confirmationToken || null;
    this.preview = preview || null;
    this.error = error || null;
  }
}