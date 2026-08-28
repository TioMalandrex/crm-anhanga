import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { verifyUserFromToken, isManager } from '../../shared/crmAuthUtils.ts';

const JWT_SECRET = process.env.CRM_JWT_SECRET || 'dev-fallback-change-in-prod';

const ETAPAS = ['pesquisa', 'prospeccao', 'contato_feito', 'demonstracao', 'proposta_enviada', 'cliente'];

// Admin master (usuário "Admin") é o administrador do sistema e não realiza atendimentos:
// excluí-lo de todas as listagens de performance.
const isMaster = (c: any) => c?.nome_usuario === 'Admin';

// --- BRT (America/Sao_Paulo, UTC-3 fixo) helpers ---
const BRT_TZ = 'America/Sao_Paulo';

function brtParts(input: Date | string): { year: number; month: number; day: number; hour: number; minute: number; second: number } | null {
  const d = input instanceof Date ? input : new Date(input);
  if (isNaN(d.getTime())) return null;
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: BRT_TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  });
  const parts = fmt.formatToParts(d);
  const get = (t: string) => parts.find((p: any) => p.type === t)?.value || '';
  const hour = Number(get('hour'));
  return {
    year: Number(get('year')), month: Number(get('month')), day: Number(get('day')),
    hour: hour === 24 ? 0 : hour, minute: Number(get('minute')), second: Number(get('second')),
  };
}

function brtDayKey(input: Date | string): string {
  const p = brtParts(input);
  if (!p) return '';
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

// 00:00 BRT de uma data como ponto no tempo UTC (03:00 UTC).
function brtStartOfDay(input: Date | string): Date {
  const p = brtParts(input);
  if (!p) return new Date(NaN);
  return new Date(Date.UTC(p.year, p.month - 1, p.day, 3, 0, 0));
}

// --- Pagination helpers (SDK max 5000 per request) ---
async function fetchAll(svc: any, entity: string, sort = '-created_date', pageSize = 5000): Promise<any[]> {
  let skip = 0;
  let all: any[] = [];
  while (true) {
    const batch = await svc.entities[entity].list(sort, pageSize, skip);
    all = [...all, ...(batch || [])];
    if (!batch || batch.length < pageSize) break;
    skip += pageSize;
  }
  return all;
}

async function fetchAllFiltered(svc: any, entity: string, query: any, sort = '-created_date', pageSize = 5000): Promise<any[]> {
  let skip = 0;
  let all: any[] = [];
  while (true) {
    const batch = await svc.entities[entity].filter(query, sort, pageSize, skip);
    all = [...all, ...(batch || [])];
    if (!batch || batch.length < pageSize) break;
    skip += pageSize;
  }
  return all;
}

function getPeriodCutoff(period: string): Date | null {
  if (period === 'all' || !period) return null;
  // Cortes em horário de Brasília: "Hoje" começa às 00:00 BRT (03:00 UTC).
  const startOfTodayBRT = brtStartOfDay(new Date());
  if (period === 'today') return startOfTodayBRT;
  const days = period === '7d' ? 7 : period === '30d' ? 30 : 0;
  if (days === 0) return null;
  return new Date(startOfTodayBRT.getTime() - days * 24 * 60 * 60 * 1000);
}

export default async function(req: Request): Promise<Response> {
  try {
    const data = await req.json();
    const { action } = data;
    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;
    const token = data._token;

    const auth = await verifyUserFromToken(svc, token, JWT_SECRET);
    if (!auth.ok) return auth.response;
    const { role, colaborador_id: requesterId } = auth;

    // getRelatorioMensal é acessível a todos os colaboradores autenticados (com escopo).
    const isReportAction = action === 'getRelatorioMensal';
    if (!isManager(role) && !isReportAction) {
      return Response.json({ error: 'Acesso restrito a administradores e gestores' }, { status: 403 });
    }

    switch (action) {
      // ==================== DASHBOARD ====================
      case 'getDashboard': {
        const period = data.period || '30d';
        const cutoff = getPeriodCutoff(period);

        const colaboradores = await fetchAll(svc, 'Colaborador', 'nome_completo');
        const activeColabs = colaboradores.filter((c: any) => c.status === 'aprovado' && !isMaster(c));

        const allDeals = await fetchAll(svc, 'Deal');
        const allAtendimentos = await fetchAll(svc, 'Atendimento');
        const auditLogs = await fetchAll(svc, 'AuditLog', '-created_date');

        const dealsInPeriod = cutoff
          ? allDeals.filter((d: any) => new Date(d.created_date) >= cutoff)
          : allDeals;
        const atendInPeriod = cutoff
          ? allAtendimentos.filter((a: any) => new Date(a.created_date) >= cutoff)
          : allAtendimentos;

        const now = Date.now();
        const fiveMinAgo = now - 3 * 60 * 1000;

        const stats = activeColabs.map((colab: any) => {
          const colabId = colab.id;
          const colabDeals = allDeals.filter((d: any) => d.colaborador_id === colabId);
          const activeDeals = colabDeals.filter((d: any) => d.deal_status !== 'perdida');

          const dealsByEtapa: any = {};
          ETAPAS.forEach(e => { dealsByEtapa[e] = 0; });
          activeDeals.forEach((d: any) => {
            if (dealsByEtapa.hasOwnProperty(d.etapa_funil)) dealsByEtapa[d.etapa_funil]++;
          });

          const pipelineValor = activeDeals.reduce((sum: number, d: any) => sum + (d.deal_valor || 0), 0);
          const wonDeals = colabDeals.filter((d: any) => d.etapa_funil === 'cliente');
          const wonValor = wonDeals.reduce((sum: number, d: any) => sum + (d.deal_valor || 0), 0);
          const conversionRate = colabDeals.length > 0
            ? Math.round((wonDeals.length / colabDeals.length) * 100)
            : 0;

          const colabAtend = atendInPeriod.filter((a: any) => a.colaborador_id === colabId);
          const colabDealsInPeriod = dealsInPeriod.filter((d: any) => d.colaborador_id === colabId);

          const loginEvents = auditLogs.filter((l: any) =>
            l.colaborador_id === colabId && (l.event_type === 'login' || l.event_type === 'login_failed')
          );
          const lastLogin = loginEvents.length > 0 ? loginEvents[0].created_date : null;

          const recentActivity = colab.last_seen
            ? new Date(colab.last_seen).getTime() >= fiveMinAgo
            : false;

          return {
            id: colab.id,
            nome: colab.nome_completo || colab.nome_usuario,
            nome_usuario: colab.nome_usuario,
            role: colab.role,
            status: colab.status,
            lastSeen: colab.last_seen || null,
            dealsAtivos: activeDeals.length,
            dealsByEtapa,
            pipelineValor,
            wonDeals: wonDeals.length,
            wonValor,
            conversionRate,
            atendimentos: colabAtend.length,
            dealsInPeriod: colabDealsInPeriod.length,
            lastAccess: lastLogin,
            recentActivity,
          };
        });

        const topByDeals = [...stats].sort((a: any, b: any) => b.dealsAtivos - a.dealsAtivos).slice(0, 5);
        const topByValor = [...stats].sort((a: any, b: any) => b.pipelineValor - a.pipelineValor).slice(0, 5);
        const topByAtend = [...stats].sort((a: any, b: any) => b.atendimentos - a.atendimentos).slice(0, 5);
        const topByConv = [...stats].filter((s: any) => s.dealsAtivos > 0).sort((a: any, b: any) => b.conversionRate - a.conversionRate).slice(0, 5);

        const globalKPIs = {
          totalColaboradores: activeColabs.length,
          totalDealsAtivos: stats.reduce((s: number, x: any) => s + x.dealsAtivos, 0),
          totalPipeline: stats.reduce((s: number, x: any) => s + x.pipelineValor, 0),
          totalAtendimentos: stats.reduce((s: number, x: any) => s + x.atendimentos, 0),
          totalWon: stats.reduce((s: number, x: any) => s + x.wonDeals, 0),
          totalWonValor: stats.reduce((s: number, x: any) => s + x.wonValor, 0),
          avgConversion: stats.length > 0
            ? Math.round(stats.reduce((s: number, x: any) => s + x.conversionRate, 0) / stats.length)
            : 0,
        };

        // Audit summary
        const auditInPeriod = cutoff
          ? auditLogs.filter((l: any) => new Date(l.created_date) >= cutoff)
          : auditLogs;

        const eventsByType: any = {};
        auditInPeriod.forEach((l: any) => {
          eventsByType[l.event_type] = (eventsByType[l.event_type] || 0) + 1;
        });

        const recentPageViews = auditInPeriod
          .filter((l: any) => l.event_type === 'page_view')
          .slice(0, 10);

        const recentModifications = auditInPeriod
          .filter((l: any) => ['create', 'update', 'delete', 'deal_moved'].includes(l.event_type))
          .slice(0, 10);

        const auditSummary = {
          eventsByType,
          recentPageViews,
          recentModifications,
          totalEvents: auditInPeriod.length,
        };

        return Response.json({ stats, rankings: { topByDeals, topByValor, topByAtend, topByConv }, globalKPIs, auditSummary });
      }

      // ==================== COLABORADOR DETAIL ====================
      case 'getColaboradorDetail': {
        const colabId = data.colaborador_id;
        const period = data.period || '30d';
        const cutoff = getPeriodCutoff(period);

        const colab = await svc.entities.Colaborador.get(colabId);
        if (!colab) return Response.json({ error: 'Colaborador não encontrado' }, { status: 404 });

        const allDeals = await fetchAll(svc, 'Deal');
        const colabDeals = allDeals.filter((d: any) => d.colaborador_id === colabId);
        const activeDeals = colabDeals.filter((d: any) => d.deal_status !== 'perdida');

        const dealsByEtapa: any = {};
        ETAPAS.forEach(e => { dealsByEtapa[e] = 0; });
        activeDeals.forEach((d: any) => {
          if (dealsByEtapa.hasOwnProperty(d.etapa_funil)) dealsByEtapa[d.etapa_funil]++;
        });

        const wonDeals = colabDeals.filter((d: any) => d.etapa_funil === 'cliente');
        const wonValor = wonDeals.reduce((sum: number, d: any) => sum + (d.deal_valor || 0), 0);
        const conversionRate = colabDeals.length > 0
          ? Math.round((wonDeals.length / colabDeals.length) * 100)
          : 0;

        const allAtend = await fetchAll(svc, 'Atendimento');
        const colabAtend = allAtend.filter((a: any) => a.colaborador_id === colabId);
        const atendInPeriod = cutoff
          ? colabAtend.filter((a: any) => new Date(a.created_date) >= cutoff)
          : colabAtend;

        const atendByDay: any = {};
        atendInPeriod.forEach((a: any) => {
          const day = brtDayKey(a.created_date);
          if (day) atendByDay[day] = (atendByDay[day] || 0) + 1;
        });

        const allAudit = await fetchAllFiltered(svc, 'AuditLog', { colaborador_id: colabId }, '-created_date');
        const auditInPeriod = cutoff
          ? allAudit.filter((l: any) => new Date(l.created_date) >= cutoff)
          : allAudit;

        const activeDealsList = activeDeals.map((d: any) => ({
          id: d.id,
          etapa_funil: d.etapa_funil,
          deal_status: d.deal_status,
          deal_valor: d.deal_valor,
          deal_type: d.deal_type,
          politico_id: d.politico_id,
          camara_id: d.camara_id,
        }));

        return Response.json({
          colaborador: {
            id: colab.id,
            nome: colab.nome_completo || colab.nome_usuario,
            nome_usuario: colab.nome_usuario,
            role: colab.role,
            status: colab.status,
          },
          kpis: {
            dealsAtivos: activeDeals.length,
            pipelineValor: activeDeals.reduce((s: number, d: any) => s + (d.deal_valor || 0), 0),
            atendimentos: atendInPeriod.length,
            conversionRate,
            wonDeals: wonDeals.length,
            wonValor,
          },
          dealsByEtapa,
          atendByDay,
          auditTimeline: auditInPeriod.slice(0, 50),
          activeDeals: activeDealsList,
        });
      }

      // ==================== COLABORADORES LIST ====================
      case 'getColaboradores': {
        const colaboradores = await fetchAll(svc, 'Colaborador', 'nome_completo');
        return Response.json({ colaboradores: colaboradores.filter((c: any) => !isMaster(c)).map((c: any) => ({ id: c.id, nome: c.nome_completo || c.nome_usuario, nome_usuario: c.nome_usuario, role: c.role, last_seen: c.last_seen || null })) });
      }

      // ==================== AUDIT LOG ====================
      case 'getAuditLog': {
        if (role !== 'admin') {
          return Response.json({ error: 'Acesso à auditoria restrito a administradores' }, { status: 403 });
        }
        const { colaborador_id, event_type, period, page = 1, pageSize = 20 } = data;
        const cutoff = getPeriodCutoff(period || '30d');

        const query: any = {};
        if (colaborador_id) query.colaborador_id = colaborador_id;
        if (event_type && event_type !== 'all') query.event_type = event_type;

        let logs = await fetchAllFiltered(svc, 'AuditLog', query, '-created_date');
        if (cutoff) {
          logs = logs.filter((l: any) => new Date(l.created_date) >= cutoff);
        }

        const total = logs.length;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        const currentPage = Math.min(page, totalPages);
        const start = (currentPage - 1) * pageSize;
        const pageData = logs.slice(start, start + pageSize);

        return Response.json({ logs: pageData, total, currentPage, totalPages });
      }

      // ==================== RELATÓRIO MENSAL ====================
      case 'getRelatorioMensal': {
        const mes = Number(data.mes);
        const ano = Number(data.ano);
        if (!mes || mes < 1 || mes > 12 || !ano) {
          return Response.json({ error: 'Mês e ano são obrigatórios' }, { status: 400 });
        }

        // Escopo: usuário comum só vê o próprio ID; gestor/admin pode ver todos ou um específico.
        let colabIdAlvo = data.colaborador_id || null;
        if (!isManager(role)) {
          colabIdAlvo = requesterId;
        }
        const consolidado = isManager(role) && !colabIdAlvo;

        // Intervalo do mês em horário de Brasília (UTC-3): 00:00 BRT = 03:00 UTC.
        const startUtc = new Date(Date.UTC(ano, mes - 1, 1, 3, 0, 0));
        const endUtc = new Date(Date.UTC(ano, mes, 1, 3, 0, 0));
        const prevStartUtc = new Date(Date.UTC(ano, mes - 2, 1, 3, 0, 0));

        const inRange = (iso: any, start: Date, end: Date) => {
          if (!iso) return false;
          const d = new Date(iso);
          return d >= start && d < end;
        };

        const TIPOS = ['reuniao', 'ligacao', 'email', 'whatsapp', 'visita', 'encontro', 'outro'];
        const STATUS_ATEND = ['agendado', 'realizado', 'cancelado'];
        const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

        const allAtend = await fetchAll(svc, 'Atendimento', '-data');
        const allDeals = await fetchAll(svc, 'Deal', '-created_date');
        const colaboradores = await fetchAll(svc, 'Colaborador', 'nome_completo');
        const colabMap: any = {};
        colaboradores.forEach((c: any) => { colabMap[c.id] = c; });

        const approvedColabs = colaboradores.filter((c: any) => c.status === 'aprovado' && !isMaster(c));
        const colabIdsFinal = consolidado
          ? approvedColabs.map((c: any) => c.id)
          : [colabIdAlvo];

        const buildStats = (cid: string) => {
          const atend = allAtend.filter((a: any) => a.colaborador_id === cid);
          const deals = allDeals.filter((d: any) => d.colaborador_id === cid);
          const atendMes = atend.filter((a: any) => inRange(a.data, startUtc, endUtc));
          const atendPrev = atend.filter((a: any) => inRange(a.data, prevStartUtc, startUtc));
          const dealsMes = deals.filter((d: any) => inRange(d.created_date, startUtc, endUtc));
          const dealsPrev = deals.filter((d: any) => inRange(d.created_date, prevStartUtc, startUtc));

          const porTipo: any = {};
          TIPOS.forEach((t) => { porTipo[t] = 0; });
          atendMes.forEach((a: any) => { if (porTipo.hasOwnProperty(a.tipo)) porTipo[a.tipo]++; });

          const porStatus: any = {};
          STATUS_ATEND.forEach((s) => { porStatus[s] = 0; });
          atendMes.forEach((a: any) => { if (porStatus.hasOwnProperty(a.status)) porStatus[a.status]++; });

          const dealsGanhos = dealsMes.filter((d: any) => d.etapa_funil === 'cliente');
          const valorFechado = dealsGanhos.reduce((s: number, d: any) => s + (d.deal_valor || 0), 0);
          const valorPipeline = dealsMes
            .filter((d: any) => d.deal_status !== 'perdida')
            .reduce((s: number, d: any) => s + (d.deal_valor || 0), 0);
          const taxaConversao = dealsMes.length > 0
            ? Math.round((dealsGanhos.length / dealsMes.length) * 100)
            : 0;
          const valorFechadoPrev = dealsPrev
            .filter((d: any) => d.etapa_funil === 'cliente')
            .reduce((s: number, d: any) => s + (d.deal_valor || 0), 0);

          const colab = colabMap[cid] || {};
          return {
            id: cid,
            nome: colab.nome_completo || colab.nome_usuario || '—',
            role: colab.role || null,
            totalAtendimentos: atendMes.length,
            totalAtendimentosPrev: atendPrev.length,
            porTipo,
            porStatus,
            dealsCriados: dealsMes.length,
            dealsGanhos: dealsGanhos.length,
            valorPipeline,
            valorFechado,
            valorFechadoPrev,
            taxaConversao,
          };
        };

        const colaboradoresStats = colabIdsFinal.map(buildStats);

        const sumKey = (arr: any[], key: string) => arr.reduce((s: number, x: any) => s + (x[key] || 0), 0);
        const mergeMap = (arr: any[], key: string) => {
          const m: any = {};
          arr.forEach((x: any) => {
            Object.keys(x[key] || {}).forEach((k) => { m[k] = (m[k] || 0) + x[key][k]; });
          });
          return m;
        };

        const totalAtendimentos = sumKey(colaboradoresStats, 'totalAtendimentos');
        const totalAtendimentosPrev = sumKey(colaboradoresStats, 'totalAtendimentosPrev');
        const totalDealsCriados = sumKey(colaboradoresStats, 'dealsCriados');
        const totalDealsGanhos = sumKey(colaboradoresStats, 'dealsGanhos');
        const totalValorPipeline = sumKey(colaboradoresStats, 'valorPipeline');
        const totalValorFechado = sumKey(colaboradoresStats, 'valorFechado');
        const totalValorFechadoPrev = sumKey(colaboradoresStats, 'valorFechadoPrev');

        const crescimento = (atual: number, prev: number) => {
          if (prev > 0) return Math.round(((atual - prev) / prev) * 100);
          return atual > 0 ? 100 : 0;
        };

        const global = {
          totalAtendimentos,
          totalAtendimentosPrev,
          porTipo: mergeMap(colaboradoresStats, 'porTipo'),
          porStatus: mergeMap(colaboradoresStats, 'porStatus'),
          dealsCriados: totalDealsCriados,
          dealsGanhos: totalDealsGanhos,
          valorPipeline: totalValorPipeline,
          valorFechado: totalValorFechado,
          valorFechadoPrev: totalValorFechadoPrev,
          taxaConversao: totalDealsCriados > 0 ? Math.round((totalDealsGanhos / totalDealsCriados) * 100) : 0,
          crescimentoAtendimentos: crescimento(totalAtendimentos, totalAtendimentosPrev),
          crescimentoValor: crescimento(totalValorFechado, totalValorFechadoPrev),
        };

        const withActivity = colaboradoresStats.filter((s: any) => s.totalAtendimentos > 0 || s.dealsCriados > 0);
        const topByAtend = [...withActivity].sort((a: any, b: any) => b.totalAtendimentos - a.totalAtendimentos).slice(0, 5);
        const topByValor = [...withActivity].sort((a: any, b: any) => b.valorFechado - a.valorFechado).slice(0, 5);
        const topByConv = [...withActivity].filter((s: any) => s.dealsCriados > 0).sort((a: any, b: any) => b.taxaConversao - a.taxaConversao).slice(0, 5);
        const semAtividade = colaboradoresStats
          .filter((s: any) => s.totalAtendimentos === 0 && s.dealsCriados === 0)
          .map((s: any) => ({ id: s.id, nome: s.nome }));

        return Response.json({
          periodo: { mes, ano, label: `${MESES[mes - 1]} de ${ano}` },
          escopo: consolidado ? 'consolidado' : 'individual',
          colaborador: consolidado ? null : { id: colabIdAlvo, nome: colabMap[colabIdAlvo]?.nome_completo || colabMap[colabIdAlvo]?.nome_usuario || '—' },
          colaboradores: colaboradoresStats,
          global,
          rankings: { topByAtend, topByValor, topByConv },
          semAtividade,
        });
      }

      default:
        return Response.json({ error: `Ação desconhecida: ${action}` }, { status: 400 });
    }
  } catch (error) {
    return Response.json({ error: (error as Error).message || 'Erro interno' }, { status: 500 });
  }
}