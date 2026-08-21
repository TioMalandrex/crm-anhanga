// Shared audit logging utility — used by crmData and crmAuth to record actions.
// Audit logging is fire-and-forget: it must never break the main operation.

export async function logAudit(svc: any, params: {
  colaborador_id: string;
  colaborador_nome: string;
  event_type: string;
  entity_type: string;
  entity_id?: string;
  entity_name?: string;
  action?: string;
  changes?: string;
  ip?: string;
}): Promise<void> {
  try {
    await svc.entities.AuditLog.create({
      colaborador_id: params.colaborador_id,
      colaborador_nome: params.colaborador_nome,
      event_type: params.event_type,
      entity_type: params.entity_type,
      entity_id: params.entity_id || '',
      entity_name: params.entity_name || '',
      action: params.action || '',
      changes: params.changes || '',
      ip: params.ip || '',
    });
  } catch (e) {
    console.error('Audit log error:', e);
  }
}

export function extractIP(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('x-real-ip') || '';
}