import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

const IBGE_UF = { PR: '41', SC: '42', RS: '43' };

function normalize(s) {
  if (!s) return '';
  return String(s).toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function clean(v) {
  if (v === null || v === undefined) return '';
  return String(v).trim();
}

const CAMARA_FIELDS = [
  'nome', 'endereco', 'telefone', 'email', 'site',
  'presidente', 'presidente_partido',
  'vice_presidente_1', 'vice_presidente_1_partido',
  'vice_presidente_2', 'vice_presidente_2_partido',
  'secretario_1', 'secretario_1_partido',
  'secretario_2', 'secretario_2_partido'
];

const LLM_SCHEMA = {
  type: "object",
  properties: {
    camara: {
      type: "object",
      properties: {
        nome: { type: "string" },
        endereco: { type: "string" },
        telefone: { type: "string" },
        email: { type: "string" },
        site: { type: "string" },
        presidente: { type: "string" },
        presidente_partido: { type: "string" },
        vice_presidente_1: { type: "string" },
        vice_presidente_1_partido: { type: "string" },
        vice_presidente_2: { type: "string" },
        vice_presidente_2_partido: { type: "string" },
        secretario_1: { type: "string" },
        secretario_1_partido: { type: "string" },
        secretario_2: { type: "string" },
        secretario_2_partido: { type: "string" },
        num_vereadores: { type: "number" }
      }
    },
    vereadores: {
      type: "array",
      items: {
        type: "object",
        properties: {
          nome: { type: "string" },
          partido: { type: "string" }
        }
      }
    }
  }
};

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;
    const data = await req.json();
    const { action } = data;

    switch (action) {
      case 'getCities': {
        const { uf } = data;
        const code = IBGE_UF[uf];
        if (!code) return Response.json({ error: 'UF inválido. Use SC, PR ou RS.' }, { status: 400 });
        const resp = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${code}/municipios`);
        if (!resp.ok) return Response.json({ error: 'Falha ao consultar IBGE' }, { status: 502 });
        const municipios = await resp.json();
        const cidades = municipios.map((m) => m.nome).sort((a, b) => a.localeCompare(b, 'pt-BR'));
        return Response.json({ uf, total: cidades.length, cidades });
      }

      case 'processBatch': {
        const { uf, cidades, colaborador_id } = data;
        if (!colaborador_id) return Response.json({ error: 'Não autorizado' }, { status: 401 });
        const col = await svc.entities.Colaborador.get(colaborador_id);
        if (!col || col.role !== 'admin' || col.status !== 'aprovado') {
          return Response.json({ error: 'Acesso restrito a administradores' }, { status: 403 });
        }
        if (!uf || !Array.isArray(cidades) || cidades.length === 0) {
          return Response.json({ error: 'Parâmetros inválidos' }, { status: 400 });
        }
        const code = IBGE_UF[uf];
        if (!code) return Response.json({ error: 'UF inválido' }, { status: 400 });

        const results = [];
        for (const cidade of cidades) {
          const result = {
            cidade, status: 'ok', camaraAction: 'none',
            vereadoresCreated: 0, vereadoresUpdated: 0, vereadoresTotal: 0,
            error: null
          };
          try {
            const prompt = `Pesquise na internet informações atualizadas para 2025-2026 sobre a Câmara Municipal de ${cidade}, estado de ${uf} (Brasil). Retorne: (1) dados de contato da câmara (endereço completo, telefone, e-mail, site oficial), (2) a mesa diretora atual do mandato 2025-2028 (presidente, 1º vice-presidente, 2º vice-presidente, 1º secretário e 2º secretário, com o partido de cada um), (3) o número total de vereadores, e (4) a lista completa dos vereadores em exercício com nome e partido. Se não encontrar algum dado, deixe o campo como string vazia. Use fontes oficiais das câmaras municipais.`;

            const llmResp = await svc.integrations.Core.InvokeLLM({
              prompt,
              add_context_from_internet: true,
              model: 'gemini_3_flash',
              response_json_schema: LLM_SCHEMA
            });

            const camaraData = (llmResp && llmResp.camara) ? llmResp.camara : {};
            const vereadores = (llmResp && Array.isArray(llmResp.vereadores)) ? llmResp.vereadores : [];

            // Merge câmara
            const existingCameras = await svc.entities.Camara.filter({ cidade, estado: uf }, '-created_date', 50);
            if (existingCameras && existingCameras.length > 0) {
              const cam = existingCameras[0];
              const updates = {};
              for (const f of CAMARA_FIELDS) {
                if (clean(camaraData[f]) && !clean(cam[f])) updates[f] = camaraData[f];
              }
              const numVer = camaraData.num_vereadores ? Number(camaraData.num_vereadores) : null;
              if (numVer && !isNaN(numVer) && !cam.num_vereadores) updates.num_vereadores = numVer;
              if (Object.keys(updates).length > 0) {
                await svc.entities.Camara.update(cam.id, updates);
                result.camaraAction = 'updated';
              }
            } else {
              const newCam = {
                nome: clean(camaraData.nome) || `Câmara Municipal de ${cidade}`,
                cidade, estado: uf, regiao: 'Sul'
              };
              for (const f of CAMARA_FIELDS) {
                if (f !== 'nome') newCam[f] = clean(camaraData[f]);
              }
              const numVer = camaraData.num_vereadores ? Number(camaraData.num_vereadores) : null;
              if (numVer && !isNaN(numVer)) newCam.num_vereadores = numVer;
              await svc.entities.Camara.create(newCam);
              result.camaraAction = 'created';
            }

            // Merge vereadores
            const existingVereadores = await svc.entities.Politico.filter(
              { cidade, estado: uf, cargo: 'vereador' }, '-created_date', 100
            );
            const camaraNome = clean(camaraData.nome) || `Câmara Municipal de ${cidade}`;
            let created = 0, updated = 0;
            const toCreate = [];
            for (const v of vereadores) {
              const nome = clean(v.nome);
              if (!nome) continue;
              const normNome = normalize(nome);
              const existing = (existingVereadores || []).find((ev) => normalize(ev.nome) === normNome);
              if (existing) {
                const updates = {};
                if (clean(v.partido) && !clean(existing.partido)) updates.partido = v.partido;
                if (!clean(existing.camara)) updates.camara = camaraNome;
                if (Object.keys(updates).length > 0) {
                  await svc.entities.Politico.update(existing.id, updates);
                  updated++;
                }
              } else {
                toCreate.push({
                  nome, cargo: 'vereador', partido: clean(v.partido),
                  camara: camaraNome, cidade, estado: uf, regiao: 'Sul',
                  status: 'ativo', nivel_interesse: 'nao_respondeu',
                  etapa_funil: 'prospeccao', deal_status: 'nova', modo_status: 'automatico'
                });
              }
            }
            if (toCreate.length > 0) {
              await svc.entities.Politico.bulkCreate(toCreate);
              created = toCreate.length;
            }
            result.vereadoresCreated = created;
            result.vereadoresUpdated = updated;
            result.vereadoresTotal = vereadores.length;
          } catch (e) {
            result.status = 'error';
            result.error = e.message || 'Erro desconhecido';
          }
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

      default:
        return Response.json({ error: `Ação desconhecida: ${action}` }, { status: 400 });
    }
  } catch (error) {
    return Response.json({ error: error.message || 'Erro interno' }, { status: 500 });
  }
}