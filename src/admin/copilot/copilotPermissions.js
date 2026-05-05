// ============================================
// copilotPermissions.js - Permissões do Copiloto IA
// ============================================

class CopilotPermissions {
  static canRunCopilotAction(user, actionDefinition) {
    if (!user) return false;

    if (actionDefinition.requiredPermission) {
      return user.role === 'admin';
    }

    return true;
  }
}

export default CopilotPermissions;