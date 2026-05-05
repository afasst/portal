// ============================================
// copilotAudit.js - Auditoria do Copiloto IA
// ============================================

class CopilotAudit {
  static logEvent(event) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      userId: event.userId || 'unknown',
      actionName: event.actionName,
      status: event.status,
      input: event.input,
      message: event.message,
      risk: event.risk,
      source: event.source,
      error: event.error || null
    };
    // Audit log interno — sem expor dados no console
  }
}

export default CopilotAudit;