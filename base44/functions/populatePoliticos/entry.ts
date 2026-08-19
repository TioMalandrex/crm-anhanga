import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { processCity } from '../../shared/populateUtils.ts';

const IBGE_UF = { PR: '41', SC: '42', RS: '43' };

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;
    const data = await req.json();
    const { action } = data;

    // Verifies the requester is an approved admin Colaborador
    async function verifyAdmin(): Promise<Response | null> {
      const requesterId = data.requester_id;
      if (!requesterId) return Response.json({ error: 'Não autorizado' }, { status: 401 });
      try {
        const requester = await svc.entities.Colaborador.get(requesterId);
        if (!requester || requester.role !== 'admin' || requester.status !== 'aprovado') {
          return Response.json({ error: 'Acesso restrito a administradores' }, { status: 403 });
        }
      } catch {
        return Response.json({ error: 'Não autorizado' }, { status: 401 });
      }
      return null;
    }

    switch (action) {
      case 'getCities': {
        const authErr = await verifyAdmin();
        if (authErr) return authErr;
        const { uf } = data;
        const code = IBGE_UF[uf];
        if (!code) return Response.json({ error: 'UF inválido. Use SC, PR ou RS.' }, { status: 400 });
        const resp = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${code}/municipios`);
        if (!resp.ok) return Response.json({ error: 'Falha ao consultar IBGE' }, { status: 502 });
        const municipios = await resp.json();
        const cidades = municipios.map((m: any) => m.nome).sort((a: string, b: string) => a.localeCompare(b, 'pt-BR'));
        return Response.json({ uf, total: cidades.length, cidades });
      }

      case 'processBatch': {
        const authErr = await verifyAdmin();
        if (authErr) return authErr;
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
        // Find active running job
        let jobs = await svc.entities.PopulateJob.filter({ status: 'running' }, '-created_date', 1);

        // If none running, check for stale 'processing' jobs (crash recovery — >10 min)
        if (!jobs || jobs.length === 0) {
          const processingJobs = await svc.entities.PopulateJob.filter({ status: 'processing' }, '-created_date', 5);
          const now = Date.now();
          const stale = (processingJobs || []).find((j) => {
            const updated = new Date(j.updated_date).getTime();
            return (now - updated) > 600000;
          });
          if (stale) {
            await svc.entities.PopulateJob.update(stale.id, { status: 'running' });
            jobs = [stale];
          }
        }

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
    return Response.json({ error: error.message || 'Erro interno' }, { status: 500 });
  }
}