import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, UserCheck, TrendingUp, CalendarCheck, ArrowRight, MapPin } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid } from "recharts";
import { base44 } from "@/api/base44Client";
import { REGIOES, NIVEIS_INTERESSE } from "@/lib/constants";
import { calcularStatusPolitico } from "@/lib/politicoUtils";
import { useUserDataScope } from "@/lib/useUserDataScope";
import AtendimentoList from "@/components/atendimentos/AtendimentoList";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import ComercialTab from "@/components/dashboard/ComercialTab";
import { fetchAll, fetchAllFiltered } from "@/lib/entityPagination";

const COLORS = ['#16a34a', '#ea580c', '#dc2626', '#9ca3af'];

export default function Dashboard() {
  const [politicos, setPoliticos] = useState([]);
  const [atendimentos, setAtendimentos] = useState([]);
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [politicoMap, setPoliticoMap] = useState({});

  const { isAdmin, colaboradorId } = useUserDataScope();

  useEffect(() => {
    // Políticos são base compartilhada (leitura para todos) — sempre carrega todos
    const politicosPromise = fetchAll(base44.entities.Politico, "-created_date");
    // Atendimentos são dados operacionais — filtrados por colaborador para usuários comuns
    const atendimentosPromise = isAdmin
      ? fetchAll(base44.entities.Atendimento, "-data")
      : fetchAllFiltered(base44.entities.Atendimento, { colaborador_id: colaboradorId }, "-data");
    const dealsPromise = isAdmin
      ? fetchAll(base44.entities.Deal, "-created_date")
      : fetchAllFiltered(base44.entities.Deal, { colaborador_id: colaboradorId }, "-created_date");
    Promise.all([politicosPromise, atendimentosPromise, dealsPromise])
      .then(([p, a, d]) => {
        setPoliticos(p);
        setAtendimentos(a);
        setDeals(d);
        setPoliticoMap(Object.fromEntries(p.map((x) => [x.id, x.nome])));
      })
      .finally(() => setLoading(false));
  }, [isAdmin, colaboradorId]);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center py-20">
        <div className="h-8 w-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const totalPoliticos = politicos.length;
  const ativos = politicos.filter((p) => calcularStatusPolitico(p) === "ativo").length;
  const altoInteresse = politicos.filter((p) => p.nivel_interesse === "alto").length;
  const now = new Date();
  const atendMes = atendimentos.filter((a) => {
    const d = new Date(a.data);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  const regiaoData = REGIOES.map((r) => ({
    nome: r.replace("Centro-Oeste", "C. Oeste"),
    total: politicos.filter((p) => p.regiao === r).length,
  })).filter((d) => d.total > 0);

  const interesseData = NIVEIS_INTERESSE.map((n) => ({
    nome: n.label,
    total: politicos.filter((p) => p.nivel_interesse === n.value).length,
  })).filter((d) => d.total > 0);

  const stats = [
    { label: "Total de Políticos", value: totalPoliticos, icon: Users, color: "text-primary bg-primary/10" },
    { label: "Ativos", value: ativos, icon: UserCheck, color: "text-foreground bg-foreground/10" },
    { label: "Alto Interesse", value: altoInteresse, icon: TrendingUp, color: "text-muted-foreground bg-muted-foreground/15" },
    { label: "Atendimentos (mês)", value: atendMes, icon: CalendarCheck, color: "text-primary bg-primary/5" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Visão geral da sua base política</p>
        </div>
        <div className="flex gap-2">
          <Button asChild>
            <Link to="/politicos/novo">+ Novo Político</Link>
          </Button>
        </div>
      </div>

      <Tabs defaultValue="visao-geral" className="mt-2">
        <TabsList>
          <TabsTrigger value="visao-geral">Visão Geral</TabsTrigger>
          <TabsTrigger value="comercial">Comercial</TabsTrigger>
        </TabsList>
        <TabsContent value="visao-geral" className="mt-6 space-y-6">
        {/* Stat cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="flex items-center gap-4 p-5">
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${s.color}`}>
                <s.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              Políticos por Região
            </CardTitle>
          </CardHeader>
          <CardContent>
            {regiaoData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={regiaoData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" vertical={false} />
                  <XAxis dataKey="nome" tick={{ fontSize: 12 }} className="text-muted-foreground" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} className="text-muted-foreground" />
                  <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid hsl(var(--border))" }} />
                  <Bar dataKey="total" fill="hsl(var(--chart-1))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-12 text-center text-sm text-muted-foreground">Sem dados de região</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              Nível de Interesse
            </CardTitle>
          </CardHeader>
          <CardContent>
            {interesseData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={interesseData} dataKey="total" nameKey="nome" cx="50%" cy="50%" outerRadius={90} innerRadius={50} paddingAngle={2}>
                    {interesseData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid hsl(var(--border))" }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-12 text-center text-sm text-muted-foreground">Sem dados de interesse</p>
            )}
            {interesseData.length > 0 && (
              <div className="mt-2 flex flex-wrap justify-center gap-3">
                {interesseData.map((d, i) => (
                  <span key={d.nome} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    {d.nome} ({d.total})
                  </span>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent atendimentos */}
      <div className="mt-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Atendimentos Recentes</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link to="/atendimentos">
                Ver todos <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <AtendimentoList atendimentos={atendimentos.slice(0, 10)} politicoMap={politicoMap} showPoliticoName />
          </CardContent>
        </Card>
      </div>
        </TabsContent>
        <TabsContent value="comercial" className="mt-6">
          <ComercialTab politicos={politicos} atendimentos={atendimentos} deals={deals} />
        </TabsContent>
      </Tabs>
    </div>
  );
}