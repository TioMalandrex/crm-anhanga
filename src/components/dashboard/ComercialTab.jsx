import React, { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  UserPlus, Target, CalendarClock, CheckCircle2, FileText, Award, Percent, Clock,
} from "lucide-react";
import { ETAPAS_FUNIL } from "@/lib/constants";

const formatCurrency = (v) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);

const isThisMonth = (iso) => {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
};

export default function ComercialTab({ politicos, atendimentos }) {
  const kpis = useMemo(() => {
    const now = new Date();

    const novosLeads = politicos.filter((p) => {
      const d = new Date(p.created_date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;

    const leadsQualificados = politicos.filter(
      (p) => p.nivel_interesse === "alto" || p.nivel_interesse === "medio"
    ).length;

    const reunioesAgendadas = atendimentos.filter(
      (a) => a.tipo === "reuniao" && a.status === "agendado" && isThisMonth(a.data)
    ).length;

    const reunioesRealizadas = atendimentos.filter(
      (a) => a.tipo === "reuniao" && a.status === "realizado" && isThisMonth(a.data)
    ).length;

    const propostasEnviadas = politicos.filter(
      (p) => p.etapa_funil === "proposta_enviada"
    ).length;

    const novosClientes = politicos.filter((p) => p.etapa_funil === "cliente").length;

    const taxaConversao = novosLeads > 0
      ? ((novosClientes / novosLeads) * 100).toFixed(1)
      : "0.0";

    // Ciclo médio: para cada político com etapa_funil = 'cliente',
    // calcular dias entre created_date e a data do atendimento mais recente
    const clientes = politicos.filter((p) => p.etapa_funil === "cliente");
    const ciclos = clientes
      .map((p) => {
        const poliAtendimentos = atendimentos.filter((a) => a.politico_id === p.id);
        if (poliAtendimentos.length === 0) return null;
        const latest = poliAtendimentos.sort(
          (a, b) => new Date(b.data) - new Date(a.data)
        )[0];
        const created = new Date(p.created_date);
        const latestDate = new Date(latest.data);
        return Math.round((latestDate - created) / (1000 * 60 * 60 * 24));
      })
      .filter((d) => d !== null && d >= 0);

    const cicloMedio =
      ciclos.length > 0
        ? Math.round(ciclos.reduce((sum, d) => sum + d, 0) / ciclos.length)
        : null;

    return {
      novosLeads,
      leadsQualificados,
      reunioesAgendadas,
      reunioesRealizadas,
      propostasEnviadas,
      novosClientes,
      taxaConversao,
      cicloMedio,
    };
  }, [politicos, atendimentos]);

  const funnelData = useMemo(() => {
    return ETAPAS_FUNIL.map((etapa) => {
      const items = politicos.filter(
        (p) => (p.etapa_funil || "prospeccao") === etapa.value
      );
      return {
        ...etapa,
        count: items.length,
        total: items.reduce((sum, p) => sum + (p.deal_valor || 0), 0),
      };
    });
  }, [politicos]);

  const maxCount = Math.max(...funnelData.map((d) => d.count), 1);

  const kpiCards = [
    { label: "Novos Leads", value: kpis.novosLeads, icon: UserPlus, color: "text-primary bg-primary/10", sub: "este mês" },
    { label: "Leads Qualificados", value: kpis.leadsQualificados, icon: Target, color: "text-foreground bg-foreground/10", sub: "interesse alto/médio" },
    { label: "Reuniões Agendadas", value: kpis.reunioesAgendadas, icon: CalendarClock, color: "text-muted-foreground bg-muted-foreground/15", sub: "este mês" },
    { label: "Reuniões Realizadas", value: kpis.reunioesRealizadas, icon: CheckCircle2, color: "text-primary bg-primary/10", sub: "este mês" },
    { label: "Propostas Enviadas", value: kpis.propostasEnviadas, icon: FileText, color: "text-foreground bg-foreground/10", sub: "no pipeline" },
    { label: "Novos Clientes", value: kpis.novosClientes, icon: Award, color: "text-primary bg-primary/10", sub: "fechados" },
    { label: "Taxa de Conversão", value: `${kpis.taxaConversao}%`, icon: Percent, color: "text-muted-foreground bg-muted-foreground/15", sub: "leads → clientes" },
    { label: "Ciclo Médio de Venda", value: kpis.cicloMedio !== null ? `${kpis.cicloMedio} dias` : "—", icon: Clock, color: "text-foreground bg-foreground/10", sub: "média de dias" },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpiCards.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="flex items-center gap-3 p-4 sm:p-5">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11 ${kpi.color}`}>
                <kpi.icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xl font-bold tracking-tight sm:text-2xl">{kpi.value}</p>
                <p className="truncate text-xs text-muted-foreground">{kpi.label}</p>
                <p className="truncate text-[10px] text-muted-foreground/70">{kpi.sub}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Funil de Vendas */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Funil de Vendas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {funnelData.map((etapa) => (
            <div key={etapa.value} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 font-medium">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: etapa.color }} />
                  {etapa.label}
                </span>
                <span className="text-muted-foreground">
                  {etapa.count} {etapa.count === 1 ? "político" : "políticos"}
                  {etapa.total > 0 && (
                    <span className="ml-2 font-semibold text-primary">
                      {formatCurrency(etapa.total)}
                    </span>
                  )}
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${(etapa.count / maxCount) * 100}%`,
                    backgroundColor: etapa.color,
                  }}
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}