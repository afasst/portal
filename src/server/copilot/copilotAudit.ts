import { createClient } from '@supabase/supabase-js';
import type { CopilotContext, ActionResult, ActionStatus, RiskLevel, AuditLog } from './copilotTypes';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const serviceKey = import.meta.env.VITE_SUPABASE_SERVICE_KEY;

const supabaseAdmin = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false },
});

let pendingActions: Map<string, {
  actionId: string;
  actionName: string;
  userId: string;
  parameters: Record<string, unknown>;
  context: CopilotContext;
  riskLevel: RiskLevel;
  status: ActionStatus;
  startedAt: string;
}> = new Map();

export async function startAction(
  actionId: string,
  actionName: string,
  userId: string,
  parameters: Record<string, unknown>,
  context: CopilotContext,
  riskLevel: RiskLevel
): Promise<string> {
  const pendingId = crypto.randomUUID();

  pendingActions.set(pendingId, {
    actionId,
    actionName,
    userId,
    parameters,
    context,
    riskLevel,
    status: 'pending_confirmation',
    startedAt: new Date().toISOString(),
  });

  try {
    await supabaseAdmin.from('auditoria_logs').insert({
      acao: actionName,
      entidade: actionId,
      entidade_id: pendingId,
      usuario_id: userId,
      dados_anteriores: null,
      dados_novos: parameters,
      ip_origin: context.currentPage,
    });
  } catch (error) {
    console.error('Erro ao salvar auditoria:', error);
  }

  return pendingId;
}

export async function completeAction(
  pendingId: string,
  result: ActionResult,
  context: CopilotContext
): Promise<void> {
  const pending = pendingActions.get(pendingId);
  if (!pending) return;

  pending.status = result.success ? 'completed' : 'failed';
  pendingActions.delete(pendingId);

  try {
    await supabaseAdmin.from('auditoria_logs').insert({
      acao: pending.actionName,
      entidade: pending.actionId,
      entidade_id: result.createdEntity?.id || pendingId,
      usuario_id: pending.userId,
      dados_anteriores: null,
      dados_novos: { ...pending.parameters, resultado: result },
      ip_origin: context.currentPage,
    });
  } catch (error) {
    console.error('Erro ao atualizar auditoria:', error);
  }
}

export async function failAction(
  pendingId: string,
  result: ActionResult
): Promise<void> {
  const pending = pendingActions.get(pendingId);
  if (!pending) return;

  pending.status = 'failed';
  pendingActions.delete(pendingId);
}

export async function cancelAction(pendingId: string): Promise<void> {
  const pending = pendingActions.get(pendingId);
  if (!pending) return;

  pending.status = 'cancelled';
  pendingActions.delete(pendingId);
}

export function getPendingAction(pendingId: string) {
  return pendingActions.get(pendingId);
}

export function getPendingActionsForUser(userId: string): Array<{
  id: string;
  actionName: string;
  status: ActionStatus;
  riskLevel: RiskLevel;
  startedAt: string;
}> {
  return Array.from(pendingActions.values())
    .filter((p) => p.userId === userId)
    .map((p) => ({
      id: p.actionId,
      actionName: p.actionName,
      status: p.status,
      riskLevel: p.riskLevel,
      startedAt: p.startedAt,
    }));
}