import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Trophy, DollarSign, CalendarCheck, TrendingUp } from 'lucide-react';

const formatCurrency = (v) => (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 });

export default function RankingCards({ rankings }) {
  if (!rankings) return null;

  const cards = [
    { title: 'Top por Deals Ativos', icon: Trophy, data: rankings.topByDeals, key: 'dealsAtivos', format: (v) => `${v} deals` },
    { title: 'Top por Pipeline', icon: DollarSign, data: rankings.topByValor, key: 'pipelineValor', format: formatCurrency },
    { title: 'Top por Atendimentos', icon: CalendarCheck, data: rankings.topByAtend, key: 'atendimentos', format: (v) => `${v} atend.` },
    { title: 'Top por Conversão', icon: TrendingUp, data: rankings.topByConv, key: 'conversionRate', format: (v) => `${v}%` },
  ];

  const posStyles = [
    'bg-amber-100 text-amber-700',
    'bg-slate-200 text-slate-700',
    'bg-orange-100 text-orange-700',
    'bg-muted text-muted-foreground',
    'bg-muted text-muted-foreground',
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card, i) => (
        <Card key={i}>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <card.icon className="h-4 w-4" />
              </div>
              <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2">
              {(card.data || []).map((s, idx) => (
                <div key={s.id} className="flex items-center gap-2 text-sm">
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${posStyles[idx] || posStyles[4]}`}>
                    {idx + 1}
                  </span>
                  <span className="flex-1 truncate font-medium">{s.nome}</span>
                  <span className="text-muted-foreground tabular-nums">{card.format(s[card.key])}</span>
                </div>
              ))}
              {(!card.data || card.data.length === 0) && (
                <p className="text-xs text-muted-foreground">Sem dados</p>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}