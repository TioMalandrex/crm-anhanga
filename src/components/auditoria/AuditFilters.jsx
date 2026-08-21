import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import OnlineIndicator from '@/components/OnlineIndicator';

const EVENT_TYPES = [
  { value: 'all', label: 'Todos os eventos' },
  { value: 'login', label: 'Login' },
  { value: 'logout', label: 'Logout' },
  { value: 'login_failed', label: 'Tentativa falha' },
  { value: 'page_view', label: 'Acesso a página' },
  { value: 'create', label: 'Criação' },
  { value: 'update', label: 'Edição' },
  { value: 'delete', label: 'Exclusão' },
  { value: 'deal_moved', label: 'Movimentação de funil' },
  { value: 'export', label: 'Exportação' },
  { value: 'report', label: 'Relatório' },
];

const PERIODS = [
  { value: 'today', label: 'Hoje' },
  { value: '7d', label: 'Últimos 7 dias' },
  { value: '30d', label: 'Últimos 30 dias' },
  { value: 'all', label: 'Tudo' },
];

export default function AuditFilters({ filters, onChange, colaboradores }) {
  return (
    <div className="mb-6 rounded-xl border border-border bg-card p-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label>Colaborador</Label>
          <Select
            value={filters.colaborador_id || 'all'}
            onValueChange={(v) => onChange({ ...filters, colaborador_id: v === 'all' ? '' : v })}
          >
            <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {colaboradores.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  <span className="flex items-center gap-2">
                    <OnlineIndicator lastSeen={c.last_seen} />
                    {c.nome}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Tipo de Evento</Label>
          <Select
            value={filters.event_type || 'all'}
            onValueChange={(v) => onChange({ ...filters, event_type: v })}
          >
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {EVENT_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Período</Label>
          <Select
            value={filters.period || '30d'}
            onValueChange={(v) => onChange({ ...filters, period: v })}
          >
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {PERIODS.map((p) => (
                <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}