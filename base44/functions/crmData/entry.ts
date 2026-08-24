import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { verifyUserFromToken, isManager } from '../../shared/crmAuthUtils.ts';
import { logAudit } from '../../shared/auditUtils.ts';

const JWT_SECRET = process.env.CRM_JWT_SECRET || 'dev-fallback-change-in-prod';

export default async function(req: Request): Promise<Response> {
  try {
    const data = await req.json();
    const { action } = data;
    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;
    const token = data._token;

    // All data operations require an authenticated CRM user
    const auth = await verifyUserFromToken(svc, token, JWT_SECRET);
    if (!auth.ok) return auth.response;
    const { colaborador_id, role, colaborador } = auth;
    const manager = isManager(role);
    const colabName = colaborador.nome_completo || colaborador.nome_usuario;

    switch (action) {
      // ==================== POLITICO ====================
      case 'createPolitico': {
        const created = await svc.entities.Politico.create(data.data);
        await logAudit(svc, { colaborador_id, colaborador_nome: colabName, event_type: 'create', entity_type: 'Politico', entity_id: created.id, entity_name: data.data.nome || '', action: 'createPolitico', changes: JSON.stringify(data.data) });
        return Response.json(created);
      }
      case 'updatePolitico': {
        const updated = await svc.entities.Politico.update(data.id, data.data);
        await logAudit(svc, { colaborador_id, colaborador_nome: colabName, event_type: 'update', entity_type: 'Politico', entity_id: data.id, entity_name: data.data.nome || '', action: 'updatePolitico', changes: JSON.stringify(data.data) });
        return Response.json(updated);
      }
      case 'deletePolitico': {
        const existing = await svc.entities.Politico.get(data.id);
        await svc.entities.Politico.delete(data.id);
        await logAudit(svc, { colaborador_id, colaborador_nome: colabName, event_type: 'delete', entity_type: 'Politico', entity_id: data.id, entity_name: existing?.nome || '', action: 'deletePolitico' });
        return Response.json({ success: true });
      }
      case 'bulkCreatePoliticos': {
        const created = await svc.entities.Politico.bulkCreate(data.records);
        await logAudit(svc, { colaborador_id, colaborador_nome: colabName, event_type: 'create', entity_type: 'Politico', entity_id: '', entity_name: `Bulk: ${data.records.length} registros`, action: 'bulkCreatePoliticos', changes: JSON.stringify({ count: data.records.length }) });
        return Response.json(created);
      }

      // ==================== CAMARA ====================
      case 'createCamara': {
        const created = await svc.entities.Camara.create(data.data);
        await logAudit(svc, { colaborador_id, colaborador_nome: colabName, event_type: 'create', entity_type: 'Camara', entity_id: created.id, entity_name: data.data.nome || '', action: 'createCamara', changes: JSON.stringify(data.data) });
        return Response.json(created);
      }
      case 'updateCamara': {
        const updated = await svc.entities.Camara.update(data.id, data.data);
        await logAudit(svc, { colaborador_id, colaborador_nome: colabName, event_type: 'update', entity_type: 'Camara', entity_id: data.id, entity_name: data.data.nome || '', action: 'updateCamara', changes: JSON.stringify(data.data) });
        return Response.json(updated);
      }
      case 'deleteCamara': {
        const existing = await svc.entities.Camara.get(data.id);
        await svc.entities.Camara.delete(data.id);
        await logAudit(svc, { colaborador_id, colaborador_nome: colabName, event_type: 'delete', entity_type: 'Camara', entity_id: data.id, entity_name: existing?.nome || '', action: 'deleteCamara' });
        return Response.json({ success: true });
      }
      case 'bulkCreateCamaras': {
        const created = await svc.entities.Camara.bulkCreate(data.records);
        await logAudit(svc, { colaborador_id, colaborador_nome: colabName, event_type: 'create', entity_type: 'Camara', entity_id: '', entity_name: `Bulk: ${data.records.length} registros`, action: 'bulkCreateCamaras', changes: JSON.stringify({ count: data.records.length }) });
        return Response.json(created);
      }

      // ==================== DEAL ====================
      case 'createDeal': {
        const dealData = { ...data.data, colaborador_id };
        const created = await svc.entities.Deal.create(dealData);
        await logAudit(svc, { colaborador_id, colaborador_nome: colabName, event_type: 'create', entity_type: 'Deal', entity_id: created.id, entity_name: dealData.deal_type || '', action: 'createDeal', changes: JSON.stringify(dealData) });
        return Response.json(created);
      }
      case 'updateDeal': {
        let existing: any = null;
        try { existing = await svc.entities.Deal.get(data.id); } catch {}
        if (!existing) {
          return Response.json({ error: 'Deal não encontrado' }, { status: 404 });
        }
        if (!manager) {
          if (existing.colaborador_id !== colaborador_id) {
            return Response.json({ error: 'Sem permissão para editar este deal' }, { status: 403 });
          }
        }
        const updated = await svc.entities.Deal.update(data.id, data.data);
        await logAudit(svc, { colaborador_id, colaborador_nome: colabName, event_type: 'update', entity_type: 'Deal', entity_id: data.id, entity_name: existing?.deal_type || '', action: 'updateDeal', changes: JSON.stringify(data.data) });
        const trackedFields = ['etapa_funil', 'deal_status', 'deal_valor'];
        const dealChanges: any = {};
        for (const field of trackedFields) {
          if (data.data[field] !== undefined && existing && existing[field] !== data.data[field]) {
            dealChanges[field] = { valor_anterior: existing[field] ?? null, valor_novo: data.data[field] };
          }
        }
        if (Object.keys(dealChanges).length > 0) {
          await logAudit(svc, { colaborador_id, colaborador_nome: colabName, event_type: 'deal_moved', entity_type: 'Deal', entity_id: data.id, entity_name: existing?.deal_type || '', action: 'updateDeal', changes: JSON.stringify(dealChanges) });
        }
        return Response.json(updated);
      }
      case 'deleteDeal': {
        let existing: any = null;
        try { existing = await svc.entities.Deal.get(data.id); } catch {}
        if (!existing) {
          // Idempotent: deal already removed — treat as success
          return Response.json({ success: true });
        }
        if (!manager) {
          if (existing.colaborador_id !== colaborador_id) {
            return Response.json({ error: 'Sem permissão para excluir este deal' }, { status: 403 });
          }
        }
        await svc.entities.Deal.delete(data.id);
        await logAudit(svc, { colaborador_id, colaborador_nome: colabName, event_type: 'delete', entity_type: 'Deal', entity_id: data.id, entity_name: existing?.deal_type || '', action: 'deleteDeal' });
        return Response.json({ success: true });
      }
      case 'bulkCreateDeals': {
        const records = data.records.map((r: any) => ({ ...r, colaborador_id }));
        const created = await svc.entities.Deal.bulkCreate(records);
        await logAudit(svc, { colaborador_id, colaborador_nome: colabName, event_type: 'create', entity_type: 'Deal', entity_id: '', entity_name: `Bulk: ${records.length} deals`, action: 'bulkCreateDeals', changes: JSON.stringify({ count: records.length }) });
        return Response.json(created);
      }

      // ==================== ATENDIMENTO ====================
      case 'createAtendimento': {
        let atendData = { ...data.data };
        if (!manager) {
          atendData.colaborador_id = colaborador_id;
          if (!atendData.responsavel) {
            atendData.responsavel = colabName;
          }
        }
        const created = await svc.entities.Atendimento.create(atendData);
        await logAudit(svc, { colaborador_id, colaborador_nome: colabName, event_type: 'create', entity_type: 'Atendimento', entity_id: created.id, entity_name: atendData.assunto || '', action: 'createAtendimento', changes: JSON.stringify(atendData) });
        return Response.json(created);
      }
      case 'updateAtendimento': {
        const existing = await svc.entities.Atendimento.get(data.id);
        if (!manager) {
          if (!existing || existing.colaborador_id !== colaborador_id) {
            return Response.json({ error: 'Sem permissão para editar este atendimento' }, { status: 403 });
          }
        }
        const updated = await svc.entities.Atendimento.update(data.id, data.data);
        await logAudit(svc, { colaborador_id, colaborador_nome: colabName, event_type: 'update', entity_type: 'Atendimento', entity_id: data.id, entity_name: existing?.assunto || '', action: 'updateAtendimento', changes: JSON.stringify(data.data) });
        return Response.json(updated);
      }
      case 'deleteAtendimento': {
        const existing = await svc.entities.Atendimento.get(data.id);
        if (!manager) {
          if (!existing || existing.colaborador_id !== colaborador_id) {
            return Response.json({ error: 'Sem permissão para excluir este atendimento' }, { status: 403 });
          }
        }
        await svc.entities.Atendimento.delete(data.id);
        await logAudit(svc, { colaborador_id, colaborador_nome: colabName, event_type: 'delete', entity_type: 'Atendimento', entity_id: data.id, entity_name: existing?.assunto || '', action: 'deleteAtendimento' });
        return Response.json({ success: true });
      }

      // ==================== AUDIT LOG ====================
      case 'logPageView': {
        await logAudit(svc, { colaborador_id, colaborador_nome: colabName, event_type: 'page_view', entity_type: 'Page', entity_name: data.page || '', action: 'page_view', changes: JSON.stringify({ path: data.path || '' }) });
        return Response.json({ success: true });
      }
      case 'logExport': {
        await logAudit(svc, { colaborador_id, colaborador_nome: colabName, event_type: 'export', entity_type: data.entity_type || 'Unknown', entity_name: data.entity_name || '', action: 'export', changes: JSON.stringify({ count: data.count || 0, filters: data.filters || {} }) });
        return Response.json({ success: true });
      }
      case 'logReport': {
        await logAudit(svc, { colaborador_id, colaborador_nome: colabName, event_type: 'report', entity_type: data.entity_type || 'Atendimento', entity_name: data.report_name || 'Relatório', action: 'report', changes: JSON.stringify({ filters: data.filters || {} }) });
        return Response.json({ success: true });
      }

      // ==================== MIGRAÇÃO DE FUSO HORÁRIO ====================
      case 'migrateAtendimentoTimezone': {
        if (role !== 'admin') {
          return Response.json({ error: 'Ação restrita a administradores' }, { status: 403 });
        }
        const offsetHours = Number(data.offsetHours) || 0;
        const dryRun = data.dryRun !== false;
        const startDate = data.startDate || null;
        const endDate = data.endDate || null;

        let allAtend: any[] = [];
        let skip = 0;
        while (true) {
          const batch = await svc.entities.Atendimento.list('-created_date', 500, skip);
          allAtend = [...allAtend, ...(batch || [])];
          if (!batch || batch.length < 500) break;
          skip += 500;
        }

        let inRange = allAtend;
        if (startDate) {
          const s = new Date(startDate).getTime();
          inRange = inRange.filter((a) => new Date(a.data).getTime() >= s);
        }
        if (endDate) {
          const e = new Date(endDate).getTime();
          inRange = inRange.filter((a) => new Date(a.data).getTime() <= e);
        }

        if (dryRun) {
          const preview = inRange.slice(0, 10).map((a) => ({
            id: a.id,
            assunto: a.assunto,
            data_atual: a.data,
            data_corrigida: new Date(new Date(a.data).getTime() + offsetHours * 3600000).toISOString(),
          }));
          return Response.json({
            dryRun: true,
            totalRegistros: allAtend.length,
            totalNoIntervalo: inRange.length,
            offsetHours,
            preview,
          });
        }

        const updates = inRange.map((a) => ({
          id: a.id,
          data: new Date(new Date(a.data).getTime() + offsetHours * 3600000).toISOString(),
        }));

        let updated = 0;
        const chunkSize = 100;
        for (let i = 0; i < updates.length; i += chunkSize) {
          const chunk = updates.slice(i, i + chunkSize);
          await svc.entities.Atendimento.bulkUpdate(chunk);
          updated += chunk.length;
        }

        await logAudit(svc, { colaborador_id, colaborador_nome: colabName, event_type: 'update', entity_type: 'Atendimento', entity_id: '', entity_name: `Migração de fuso: ${updated} registros (offset ${offsetHours >= 0 ? '+' : ''}${offsetHours}h)`, action: 'migrateAtendimentoTimezone', changes: JSON.stringify({ count: updated, offsetHours, startDate, endDate }) });
        return Response.json({ success: true, updated, offsetHours });
      }

      default:
        return Response.json({ error: `Ação desconhecida: ${action}` }, { status: 400 });
    }
  } catch (error) {
    return Response.json({ error: (error as Error).message || 'Erro interno' }, { status: 500 });
  }
}