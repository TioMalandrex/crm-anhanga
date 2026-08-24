import React, { useState, useMemo } from "react";
import {
  FileText, Download, TrendingUp, TrendingDown, Users, Target,
  DollarSign, CheckCircle2, CalendarDays, BarChart3, AlertCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import SearchableSelect from "@/components/ui/searchable-select";
import { useCrmAuth } from "@/lib/CrmAuthContext";
import { useMonitorColaboradores, useRelatorioMensal } from "@/lib/useMonitor";
import { useCrmData } from "@/lib/useCrmData";
import { TIPOS_ATENDIMENTO, STATUS_ATENDIMENTO } from "@/lib/constants";
import { gerarRelatorioMensalPDF } from "@/lib/relatorioAtendimentos";
import { useToast } from "@/components/ui/use-toast";

const MESES = [
  { value: 1, label: "Janeiro" }, { value: 2, label: "Fevereiro" }, { value: 3, label: "Março" },
  { value: 4, label: "Abril" }, { value: 5, label: "Maio" }, { value: 6, label: "Junho" },
  { value: 7, label: "Julho" }, { value: 8, label: "Agosto" }, { value: 9, label: "Setembro" },
  { value: 10, label: "Outubro" }, { value: 11, label: "Novembro" }, { value: 12, label: "Dezembro" },
];

const formatBRL = (n) => (n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function RelatorioMensal() {
  const { crmUser } = useCrmAuth();
  const isManager = crmUser?.role === "admin" || crmUser?.role === "gestor";
  const { logReport } = useCrmData();
  const { toast } = useToast();

  const nowBrt = useMemo(() => {
    const d = new Date();
    const brt = new Date(d.toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
    return { mes: brt.getMonth() + 1, ano: brt.getFullYear() };
  }, []);

  const [mes, setMes] = useState(nowBrt.mes);
  const [ano, setAno] = useState(nowBrt.ano);
  const [colaboradorSel, setColaboradorSel] = useState("todos");

  const { data: colabsData } = useMonitorColaboradores(isManager);
  const colaboradores = colabsData?.colaboradores || [];

  const targetId = isManager ? (colaboradorSel === "todos" ? null : colaboradorSel) : crmUser?.id;
  const { data: report, isLoading } = useRelatorioMensal(mes, ano, targetId);

  const anos = useMemo(() => {
    const arr = [];
    for (let a = nowBrt.ano; a >= nowBrt.ano - 3; a--) arr.push(a);
    return arr;
  }, [nowBrt.ano]);

  const colabOptions = useMemo(() => [
    { value: "todos", label: "Todos os colaboradores" },
    ...colaboradores.map((c) => ({ value: c.id, label: c.nome, secondary: `@${c.nome_usuario}` })),
  ], [colaboradores]);

  const handleGerarPDF = () => {
    if (!report) return;
    try {
      gerarRelatorioMensalPDF(report);
      logReport("RelatorioMensal", report.periodo.label, { escopo: report.escopo });
      toast({ title: "Relatório gerado", description: `PDF de ${report.periodo.label} exportado com sucesso.` });
    } catch (e) {
      toast({ title: "Erro ao gerar PDF", description: e?.message || "Falha na exportação", variant: "destructive" });
    }
  };

  const g = report?.global;

  return (
    <div className="p-4 md:p-8 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-heading font-semibold text-foreground flex items-center gap-2">
          <FileText className="h-6 w-6 text-primary" />
          Relatório Mensal
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Acompanhe o total de atendimentos e o desempenho comercial por colaborador.
        </p>
      </div>

      {/* Controles */}
      <Card>
        <CardContent className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <Label>Mês</Label>
              <Select value={String(mes)} onValueChange={(v) => setMes(Number(v))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MESES.map((m) => <SelectItem key={m.value} value={String(m.value)}>{m.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Ano</Label>
              <Select value={String(ano)} onValueChange={(v) => setAno(Number(v))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {anos.map((a) => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {isManager && (
              <div className="space-y-1.5 md:col-span-2">
                <Label>Colaborador</Label>
                <SearchableSelect
                  options={colabOptions}
                  value={colaboradorSel}
                  onValueChange={setColaboradorSel}
                  placeholder="Selecionar colaborador"
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {isLoading || !g ? (
        <Card>
          <CardContent className="p-10 flex items-center justify-center text-muted-foreground">
            <div className="h-6 w-6 border-2 border-muted border-t-primary rounded-full animate-spin mr-3" />
            Carregando indicadores de {MESES[mes - 1]?.label} {ano}...
          </CardContent>
        </Card>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <KpiCard icon={CalendarDays} label="Atendimentos" value={g.totalAtendimentos} delta={g.crescimentoAtendimentos} />
            <KpiCard icon={Users} label="Deals criados" value={g.dealsCriados} />
            <KpiCard icon={CheckCircle2} label="Deals ganhos" value={g.dealsGanhos} />
            <KpiCard icon={Target} label="Conversão" value={`${g.taxaConversao}%`} />
            <KpiCard icon={DollarSign} label="Pipeline" value={formatBRL(g.valorPipeline)} />
            <KpiCard icon={BarChart3} label="Valor fechado" value={formatBRL(g.valorFechado)} delta={g.crescimentoValor} />
          </div>

          {/* Por tipo / Por status */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-base">Atendimentos por tipo</CardTitle></CardHeader>
              <CardContent className="space-y-2.5">
                {TIPOS_ATENDIMENTO.filter((t) => (g.porTipo?.[t.value] || 0) > 0).length === 0 && (
                  <p className="text-sm text-muted-foreground">Nenhum atendimento no período.</p>
                )}
                {TIPOS_ATENDIMENTO.map((t) => {
                  const count = g.porTipo?.[t.value] || 0;
                  if (count === 0) return null;
                  const pctTotal = g.totalAtendimentos > 0 ? Math.round((count / g.totalAtendimentos) * 100) : 0;
                  return (
                    <div key={t.value} className="flex items-center gap-3">
                      <span className="text-sm text-muted-foreground w-28 shrink-0">{t.label}</span>
                      <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${pctTotal}%` }} />
                      </div>
                      <span className="text-sm font-medium w-20 text-right">{count} ({pctTotal}%)</span>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-base">Atendimentos por status</CardTitle></CardHeader>
              <CardContent className="space-y-2.5">
                {STATUS_ATENDIMENTO.filter((s) => (g.porStatus?.[s.value] || 0) > 0).length === 0 && (
                  <p className="text-sm text-muted-foreground">Nenhum atendimento no período.</p>
                )}
                {STATUS_ATENDIMENTO.map((s) => {
                  const count = g.porStatus?.[s.value] || 0;
                  if (count === 0) return null;
                  const pctTotal = g.totalAtendimentos > 0 ? Math.round((count / g.totalAtendimentos) * 100) : 0;
                  return (
                    <div key={s.value} className="flex items-center gap-3">
                      <span className="text-sm text-muted-foreground w-28 shrink-0">{s.label}</span>
                      <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${pctTotal}%` }} />
                      </div>
                      <span className="text-sm font-medium w-20 text-right">{count} ({pctTotal}%)</span>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>

          {/* Botão gerar PDF */}
          <div className="flex justify-end">
            <Button size="lg" onClick={handleGerarPDF} className="gap-2">
              <Download className="h-4 w-4" />
              Gerar PDF
            </Button>
          </div>

          {/* Consolidado: alerta + tabela */}
          {report.escopo === "consolidado" && (
            <>
              {report.semAtividade?.length > 0 && (
                <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-950/20 dark:border-amber-900">
                  <CardContent className="p-4 flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-amber-800 dark:text-amber-400">Colaboradores sem atividade no mês</p>
                      <p className="text-sm text-amber-700 dark:text-amber-500 mt-0.5">{report.semAtividade.map((s) => s.nome).join(", ")}</p>
                    </div>
                  </CardContent>
                </Card>
              )}
              <Card>
                <CardHeader><CardTitle className="text-base">Desempenho por colaborador</CardTitle></CardHeader>
                <CardContent className="p-0 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="text-left font-medium px-4 py-2.5">Colaborador</th>
                        <th className="text-right font-medium px-3 py-2.5">Atend.</th>
                        <th className="text-right font-medium px-3 py-2.5">Deals</th>
                        <th className="text-right font-medium px-3 py-2.5">Ganhos</th>
                        <th className="text-right font-medium px-3 py-2.5">Pipeline</th>
                        <th className="text-right font-medium px-3 py-2.5">Fechado</th>
                        <th className="text-right font-medium px-4 py-2.5">Conv.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.colaboradores.map((c) => (
                        <tr key={c.id} className="border-b last:border-0 hover:bg-muted/30">
                          <td className="px-4 py-2.5 font-medium">{c.nome}</td>
                          <td className="text-right px-3 py-2.5">{c.totalAtendimentos}</td>
                          <td className="text-right px-3 py-2.5">{c.dealsCriados}</td>
                          <td className="text-right px-3 py-2.5">{c.dealsGanhos}</td>
                          <td className="text-right px-3 py-2.5">{formatBRL(c.valorPipeline)}</td>
                          <td className="text-right px-3 py-2.5">{formatBRL(c.valorFechado)}</td>
                          <td className="text-right px-4 py-2.5">{c.taxaConversao}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
}

function KpiCard({ icon: Icon, label, value, delta }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 text-muted-foreground mb-2">
          <Icon className="h-4 w-4" />
          <span className="text-xs font-medium uppercase tracking-wide">{label}</span>
        </div>
        <div className="flex items-end gap-2">
          <span className="text-xl font-semibold text-foreground">{value}</span>
          {delta !== undefined && (
            <span className={`text-xs font-medium flex items-center gap-0.5 mb-1 ${delta >= 0 ? "text-green-600" : "text-red-600"}`}>
              {delta >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {delta > 0 ? "+" : ""}{delta}%
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}