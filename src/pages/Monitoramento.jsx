import React, { useState } from 'react';
import { Activity } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useMonitorDashboard } from '@/lib/useMonitor';
import RankingCards from '@/components/monitoramento/RankingCards';
import ColaboradorTable from '@/components/monitoramento/ColaboradorTable';
import ColaboradorDrawer from '@/components/monitoramento/ColaboradorDrawer';

const formatCurrency = (v) => (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 });

export default function Monitoramento() {
  const [period, setPeriod] = useState('30d');
  const [selectedColab, setSelectedColab] = useState(null);
  const { data, isLoading } = useMonitorDashboard(period);

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Monitoramento</h1>
            <p className="text-sm text-muted-foreground">Acompanhamento de performance e auditoria</p>
          </div>
        </div>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="today">Hoje</SelectItem>
            <SelectItem value="7d">Últimos 7 dias</SelectItem>
            <SelectItem value="30d">Últimos 30 dias</SelectItem>
            <SelectItem value="all">Tudo</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
        </div>
      ) : data ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Colaboradores', value: data.globalKPIs?.totalColaboradores || 0 },
              { label: 'Deals Ativos', value: data.globalKPIs?.totalDealsAtivos || 0 },
              { label: 'Pipeline Total', value: formatCurrency(data.globalKPIs?.totalPipeline || 0) },
              { label: 'Atendimentos', value: data.globalKPIs?.totalAtendimentos || 0 },
            ].map((kpi, i) => (
              <div key={i} className="rounded-xl border bg-card p-4">
                <p className="text-xs text-muted-foreground">{kpi.label}</p>
                <p className="text-xl font-bold tabular-nums mt-1">{kpi.value}</p>
              </div>
            ))}
          </div>

          <RankingCards rankings={data.rankings} />

          <div>
            <h2 className="text-lg font-semibold mb-3">Comparativo por Colaborador</h2>
            <ColaboradorTable
              stats={data.stats}
              onSelect={setSelectedColab}
              selectedId={selectedColab}
            />
          </div>
        </>
      ) : (
        <div className="text-center py-20 text-muted-foreground">Erro ao carregar dados</div>
      )}

      <ColaboradorDrawer
        colabId={selectedColab}
        period={period}
        onClose={() => setSelectedColab(null)}
      />
    </div>
  );
}