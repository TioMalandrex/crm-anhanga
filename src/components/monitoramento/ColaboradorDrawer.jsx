import React from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, DollarSign, CalendarCheck, TrendingUp } from 'lucide-react';
import { useMonitorColaboradorDetail } from '@/lib/useMonitor';
import FunnelChart from './FunnelChart';
import AtendimentosChart from './AtendimentosChart';
import AuditTimeline from './AuditTimeline';
import { ETAPAS_FUNIL } from '@/lib/constants';

const formatCurrency = (v) => (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 });
const roleLabels = { admin: 'Admin', gestor: 'Gestor', user: 'Usuário' };

export default function ColaboradorDrawer({ colabId, period, onClose }) {
  const { data, isLoading } = useMonitorColaboradorDetail(colabId, period);

  return (
    <Sheet open={!!colabId} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent side="right" className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Performance do Colaborador</SheetTitle>
          <SheetDescription>Relatório individual de atividade comercial</SheetDescription>
        </SheetHeader>

        {isLoading || !data ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
          </div>
        ) : (
          <div className="space-y-6 mt-6">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground text-lg font-bold">
                {(data.colaborador.nome || '?').charAt(0).toUpperCase()}
              </div>
              <div>
                <h3 className="font-semibold text-lg">{data.colaborador.nome}</h3>
                <Badge variant="outline">{roleLabels[data.colaborador.role] || data.colaborador.role}</Badge>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: Users, label: 'Deals Ativos', value: data.kpis.dealsAtivos },
                { icon: DollarSign, label: 'Pipeline', value: formatCurrency(data.kpis.pipelineValor) },
                { icon: CalendarCheck, label: 'Atendimentos', value: data.kpis.atendimentos },
                { icon: TrendingUp, label: 'Conversão', value: `${data.kpis.conversionRate}%` },
              ].map((kpi, i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                      <kpi.icon className="h-3.5 w-3.5" />
                      {kpi.label}
                    </div>
                    <p className="text-xl font-bold tabular-nums">{kpi.value}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div>
              <h4 className="text-sm font-semibold mb-2">Distribuição no Funil</h4>
              <Card>
                <CardContent className="p-4">
                  <FunnelChart dealsByEtapa={data.dealsByEtapa} />
                </CardContent>
              </Card>
            </div>

            <div>
              <h4 className="text-sm font-semibold mb-2">Atendimentos por Dia</h4>
              <Card>
                <CardContent className="p-4">
                  {Object.keys(data.atendByDay || {}).length > 0 ? (
                    <AtendimentosChart atendByDay={data.atendByDay} />
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-8">Sem atendimentos no período</p>
                  )}
                </CardContent>
              </Card>
            </div>

            <div>
              <h4 className="text-sm font-semibold mb-2">Deals Ativos ({data.activeDeals?.length || 0})</h4>
              <div className="space-y-2">
                {(data.activeDeals || []).map((d) => {
                  const etapa = ETAPAS_FUNIL.find((e) => e.value === d.etapa_funil);
                  return (
                    <div key={d.id} className="flex items-center justify-between rounded-lg border p-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs px-2 py-0.5 rounded" style={{ backgroundColor: etapa?.color + '20', color: etapa?.color }}>
                          {etapa?.label || d.etapa_funil}
                        </span>
                        <Badge variant="outline" className="text-xs">{d.deal_type === 'camara' ? 'Câmara' : 'Político'}</Badge>
                      </div>
                      <span className="font-medium tabular-nums">{formatCurrency(d.deal_valor)}</span>
                    </div>
                  );
                })}
                {(!data.activeDeals || data.activeDeals.length === 0) && (
                  <p className="text-sm text-muted-foreground text-center py-4">Sem deals ativos</p>
                )}
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold mb-2">Atividade Recente</h4>
              <AuditTimeline logs={data.auditTimeline || []} />
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}