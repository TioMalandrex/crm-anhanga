import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { verifyUserFromToken, isManager } from '../../shared/crmAuthUtils.ts';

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

    switch (action) {
      // ==================== POLITICO ====================
      case 'createPolitico': {
        const created = await svc.entities.Politico.create(data.data);
        return Response.json(created);
      }
      case 'updatePolitico': {
        const updated = await svc.entities.Politico.update(data.id, data.data);
        return Response.json(updated);
      }
      case 'deletePolitico': {
        await svc.entities.Politico.delete(data.id);
        return Response.json({ success: true });
      }
      case 'bulkCreatePoliticos': {
        const created = await svc.entities.Politico.bulkCreate(data.records);
        return Response.json(created);
      }

      // ==================== CAMARA ====================
      case 'createCamara': {
        const created = await svc.entities.Camara.create(data.data);
        return Response.json(created);
      }
      case 'updateCamara': {
        const updated = await svc.entities.Camara.update(data.id, data.data);
        return Response.json(updated);
      }
      case 'deleteCamara': {
        await svc.entities.Camara.delete(data.id);
        return Response.json({ success: true });
      }
      case 'bulkCreateCamaras': {
        const created = await svc.entities.Camara.bulkCreate(data.records);
        return Response.json(created);
      }

      // ==================== DEAL ====================
      case 'createDeal': {
        let dealData = { ...data.data };
        if (!manager) {
          dealData.colaborador_id = colaborador_id;
        }
        const created = await svc.entities.Deal.create(dealData);
        return Response.json(created);
      }
      case 'updateDeal': {
        if (!manager) {
          const existing = await svc.entities.Deal.get(data.id);
          if (!existing || existing.colaborador_id !== colaborador_id) {
            return Response.json({ error: 'Sem permissão para editar este deal' }, { status: 403 });
          }
        }
        const updated = await svc.entities.Deal.update(data.id, data.data);
        return Response.json(updated);
      }
      case 'deleteDeal': {
        if (!manager) {
          const existing = await svc.entities.Deal.get(data.id);
          if (!existing || existing.colaborador_id !== colaborador_id) {
            return Response.json({ error: 'Sem permissão para excluir este deal' }, { status: 403 });
          }
        }
        await svc.entities.Deal.delete(data.id);
        return Response.json({ success: true });
      }
      case 'bulkCreateDeals': {
        let records = data.records;
        if (!manager) {
          records = records.map((r: any) => ({ ...r, colaborador_id }));
        }
        const created = await svc.entities.Deal.bulkCreate(records);
        return Response.json(created);
      }

      // ==================== ATENDIMENTO ====================
      case 'createAtendimento': {
        let atendData = { ...data.data };
        if (!manager) {
          atendData.colaborador_id = colaborador_id;
          if (!atendData.responsavel) {
            atendData.responsavel = colaborador.nome_completo || colaborador.nome_usuario;
          }
        }
        const created = await svc.entities.Atendimento.create(atendData);
        return Response.json(created);
      }
      case 'updateAtendimento': {
        if (!manager) {
          const existing = await svc.entities.Atendimento.get(data.id);
          if (!existing || existing.colaborador_id !== colaborador_id) {
            return Response.json({ error: 'Sem permissão para editar este atendimento' }, { status: 403 });
          }
        }
        const updated = await svc.entities.Atendimento.update(data.id, data.data);
        return Response.json(updated);
      }
      case 'deleteAtendimento': {
        if (!manager) {
          const existing = await svc.entities.Atendimento.get(data.id);
          if (!existing || existing.colaborador_id !== colaborador_id) {
            return Response.json({ error: 'Sem permissão para excluir este atendimento' }, { status: 403 });
          }
        }
        await svc.entities.Atendimento.delete(data.id);
        return Response.json({ success: true });
      }

      default:
        return Response.json({ error: `Ação desconhecida: ${action}` }, { status: 400 });
    }
  } catch (error) {
    return Response.json({ error: (error as Error).message || 'Erro interno' }, { status: 500 });
  }
}