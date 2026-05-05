// ============================================
// actionRegistry.js - Registro Central de Ações
// A IA só executa ações registradas aqui
// ============================================

import { CopilotActionDefinition } from './copilotTypes.js';

class ActionRegistry {
  constructor() {
    this.actions = new Map();
  }

  registerAction(actionDefinition) {
    if (!(actionDefinition instanceof CopilotActionDefinition)) {
      throw new Error('Action definition must be a CopilotActionDefinition instance');
    }
    if (this.actions.has(actionDefinition.name)) {
      throw new Error(`Action '${actionDefinition.name}' já está registrada`);
    }
    this.actions.set(actionDefinition.name, actionDefinition);
  }

  getAction(actionName) {
    return this.actions.get(actionName);
  }

  listActions() {
    return Array.from(this.actions.values());
  }

  hasAction(actionName) {
    return this.actions.has(actionName);
  }
}

const actionRegistry = new ActionRegistry();

export default actionRegistry;