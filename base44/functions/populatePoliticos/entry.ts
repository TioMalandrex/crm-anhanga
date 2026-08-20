import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { processCity } from '../../shared/populateUtils.ts';
import { verifyAdminFromToken } from '../../shared/crmAuthUtils.ts';

const IBGE_UF = { PR: '41', SC: '42', RS: '43' };
const JWT_SECRET = process.env.CRM_JWT_SECRET || 'dev-fallback-change-in-prod';

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;
    const data = await req.json();
    const { action } = data;
    const token = data._token;

    switch (action) {
      case 'getCities': {
        const auth = await verifyAdminFromToken(svc, token, JWT_SECRET);
        if (!auth.ok) return auth.response;
        const { uf } = data;
        const code = IBGE_UF[uf as string];
        if (!code) return Response.json({ error: 'UF inválido. Use SC, PR ou RS.' }, { status: 400 });
        const resp = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${code}/municipios`);
        if (!resp.ok) return Response.json({ error: 'Falha ao consultar IBGE' }, { status: 502 });
        const municipios = await resp.json();
        const cidades = municipios.map((m: any) => m.nome).sort((a: string, b: string) => a.localeCompare(b, 'pt-BR'));
        return Response.json({ uf, total: cidades.length, cidades });
      }

      case 'processBatch': {
        const auth = await verifyAdminFromToken(svc, token, JWT_SECRET);
        if (!auth.ok) return auth.response;
        const { uf, cidades } = data;
        if (!uf || !Array.isArray(cidades) || cidades.length === 0) {
          return Response.json({ error: 'Parâmetros inválidos' }, { status: 400 });
        }
        const results = [];
        for (const cidade of cidades) {
          const result = await processCity(svc, cidade, uf);
          results.push(result);
        }
        const summary = {
          total: results.length,
          camarasCreated: results.filter((r) => r.camaraAction === 'created').length,
          camarasUpdated: results.filter((r) => r.camaraAction === 'updated').length,
          vereadoresCreated: results.reduce((s, r) => s + r.vereadoresCreated, 0),
          vereadoresUpdated: results.reduce((s, r) => s + r.vereadoresUpdated, 0),
          errors: results.filter((r) => r.status === 'error').length
        };
        return Response.json({ results, summary });
      }

      case 'processJobBatch': {
        // Allow internal workflow calls (via _internal flag) or admin calls (via JWT token)
        const isInternal = data._internal === true;
        if (!isInternal) {
          const auth = await verifyAdminFromToken(svc, token, JWT_SECRET);
          if (!auth.ok) return auth.response;
        }

        // Always recover stale 'processing' jobs first (crash recovery — >10 min)
        const processingJobs = await svc.entities.PopulateJob.filter({ status: 'processing' }, '-created_date', 5);
        const now = Date.now();
        const stale = (processingJobs || []).find((j) => {
          const updated = new Date(j.updated_date).getTime();
          return (now - updated) > 600000;
        });
        if (stale) {
          await svc.entities.PopulateJob.update(stale.id, { status: 'running' });
        }

        // Find active running job (oldest first — FIFO queue)
        let jobs = await svc.entities.PopulateJob.filter({ status: 'running' }, 'created_date', 1);

        if (!jobs || jobs.length === 0) {
          return Response.json({ status: 'no_active_job' });
        }

        const job = jobs[0];
        const allCidades = job.cidades || [];
        const batch = allCidades.slice(job.indice, job.indice + (job.batchSize || 3));

        if (batch.length === 0) {
          await svc.entities.PopulateJob.update(job.id, { status: 'done' });
          return Response.json({ status: 'done', jobId: job.id });
        }

        // Lock the job to prevent overlapping workflow runs
        await svc.entities.PopulateJob.update(job.id, { status: 'processing' });

        const results = [];
        for (const cidade of batch) {
          const result = await processCity(svc, cidade, job.uf);
          results.push(result);
        }

        const newIndice = job.indice + batch.length;
        const isDone = newIndice >= allCidades.length;
        const allResults = [...(job.resultados || []), ...results];

        // Re-read the job to check if admin paused during processing
        const currentJob = await svc.entities.PopulateJob.get(job.id);
        const wasPaused = currentJob.status === 'paused';

        const update: Record<string, any> = {
          indice: newIndice,
          resultados: allResults,
          camaras_created: (job.camaras_created || 0) + results.filter((r) => r.camaraAction === 'created').length,
          camaras_updated: (job.camaras_updated || 0) + results.filter((r) => r.camaraAction === 'updated').length,
          vereadores_created: (job.vereadores_created || 0) + results.reduce((s, r) => s + r.vereadoresCreated, 0),
          vereadores_updated: (job.vereadores_updated || 0) + results.reduce((s, r) => s + r.vereadoresUpdated, 0),
          errors: (job.errors || 0) + results.filter((r) => r.status === 'error').length,
          status: isDone ? 'done' : (wasPaused ? 'paused' : 'running')
        };

        await svc.entities.PopulateJob.update(job.id, update);

        return Response.json({
          status: isDone ? 'done' : 'running',
          jobId: job.id,
          processed: newIndice,
          total: allCidades.length,
          batchResults: results
        });
      }

      default:
        return Response.json({ error: `Ação desconhecida: ${action}` }, { status: 400 });
    }
  } catch (error) {
    return Response.json({ error: (error as Error).message || 'Erro interno' }, { status: 500 });
  }
}