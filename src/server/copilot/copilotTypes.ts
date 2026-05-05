export type RiskLevel = 'low' | 'medium' | 'high' | 'technical';

export type ActionStatus = 'pending_confirmation' | 'executing' | 'completed' | 'failed' | 'cancelled';

export interface CopilotContext {
  currentPage: string;
  currentCompanyId: string | null;
  currentWorkerId: string | null;
  currentPartnerId: string | null;
  currentDocumentId: string | null;
  selectedRows: string[];
  lastCreatedEntity: {
    type: string;
    id: string;
    name: string;
  } | null;
}

export interface ActionSchema {
  name: string;
  description: string;
  parameters: Record<string, {
    type: 'string' | 'number' | 'boolean' | 'uuid' | 'date' | 'json';
    required: boolean;
    description: string;
    validation?: string;
  }>;
  returns: {
    type: 'array' | 'object' | 'boolean' | 'uuid';
    description: string;
  };
}

export interface ActionDefinition {
  id: string;
  name: string;
  description: string;
  schema: ActionSchema;
  riskLevel: RiskLevel;
  requiresConfirmation: boolean;
  technical: boolean;
  createsDraftAi: boolean;
  category: 'operacional' | 'sst' | 'documento';
}

export interface ActionExecution {
  actionId: string;
  parameters: Record<string, unknown>;
  userId: string;
  context: CopilotContext;
}

export interface ActionResult {
  success: boolean;
  data?: unknown;
  error?: string;
  createdEntity?: {
    type: string;
    id: string;
    name: string;
  };
  requiresHumanValidation?: boolean;
}

export interface AuditLog {
  id: string;
  actionId: string;
  actionName: string;
  userId: string;
  parameters: Record<string, unknown>;
  result: ActionResult;
  status: ActionStatus;
  riskLevel: RiskLevel;
  createdAt: string;
  confirmedAt?: string;
  executedAt?: string;
}

export interface ProposedAction {
  id: string;
  action: ActionDefinition;
  parameters: Record<string, unknown>;
  context: CopilotContext;
  summary: string;
  riskDisplay: string;
}

export const RISK_LABELS: Record<RiskLevel, { label: string; color: string; bg: string }> = {
  low: { label: 'Baixo', color: 'text-green-600', bg: 'bg-green-50' },
  medium: { label: 'Médio', color: 'text-yellow-600', bg: 'bg-yellow-50' },
  high: { label: 'Alto', color: 'text-orange-600', bg: 'bg-orange-50' },
  technical: { label: 'Técnico', color: 'text-blue-600', bg: 'bg-blue-50' },
};

export const MATRIX_3x3 = {
  calculateScore: (probability: number, severity: number): number => probability + severity,
  getLevel: (score: number): RiskLevel => {
    if (score <= 3) return 'low';
    if (score === 4) return 'medium';
    if (score === 5) return 'high';
    return 'technical';
  },
  getLabel: (score: number): string => {
    if (score <= 3) return 'Baixo';
    if (score === 4) return 'Moderado';
    if (score === 5) return 'Alto';
    return 'Crítico';
  },
};