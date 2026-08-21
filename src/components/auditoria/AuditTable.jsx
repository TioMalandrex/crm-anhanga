import React, { useState } from 'react';
import { LogIn, LogOut, AlertCircle, Plus, Pencil, Trash2, ArrowRightLeft, Eye, Download, FileText, ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import OnlineIndicator from '@/components/OnlineIndicator';

const eventConfig = {
  login: { icon: LogIn, color: 'text-green-600', bg: 'bg-green-100', label: 'Login' },
  logout: { icon: LogOut, color: 'text-slate-600', bg: 'bg-slate-100', label: 'Logout' },
  login_failed: { icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-100', label: 'Tentativa falha' },
  page_view: { icon: Eye, color: 'text-slate-600', bg: 'bg-slate-100', label: 'Acesso' },
  create: { icon: Plus, color: 'text-blue-600', bg: 'bg-blue-100', label: 'Criação' },
  update: { icon: Pencil, color: 'text-orange-600', bg: 'bg-orange-100', label: 'Edição' },
  delete: { icon: Trash2, color: 'text-red-600', bg: 'bg-red-100', label: 'Exclusão' },
  deal_moved: { icon: ArrowRightLeft, color: 'text-indigo-600', bg: 'bg-indigo-100', label: 'Movimentação' },
  export: { icon: Download, color: 'text-purple-600', bg: 'bg-purple-100', label: 'Exportação' },
  report: { icon: FileText, color: 'text-cyan-600', bg: 'bg-cyan-100', label: 'Relatório' },
};

const formatDateTime = (date) =>
  new Date(date).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function AuditTable({ logs, colaboradores = [] }) {
  const [expanded, setExpanded] = useState(null);
  const colabMap = React.useMemo(() => {
    const m = {};
    colaboradores.forEach((c) => { m[c.id] = c.last_seen; });
    return m;
  }, [colaboradores]);

  return (
    <div className="rounded-xl border border-border overflow-x-auto scrollbar-thin">
      <table className="w-full min-w-[640px]">
        <thead className="bg-muted/50">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Data/Hora</th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Colaborador</th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Evento</th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Entidade</th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">Detalhes</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {logs.map((log, i) => {
            const cfg = eventConfig[log.event_type] || eventConfig.update;
            const key = log.id || i;
            const isExpanded = expanded === key;
            const hasChanges = log.changes && log.changes !== '' && log.changes !== '{}';
            return (
              <React.Fragment key={key}>
                <tr className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap">{formatDateTime(log.created_date)}</td>
                  <td className="px-4 py-3 text-sm font-medium">
                    <span className="flex items-center gap-2">
                      <OnlineIndicator lastSeen={colabMap[log.colaborador_id]} />
                      {log.colaborador_nome || '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium', cfg.bg, cfg.color)}>
                      <cfg.icon className="h-3.5 w-3.5" />
                      {cfg.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <span className="font-medium">{log.entity_type}</span>
                    {log.entity_name && <span className="text-muted-foreground">: {log.entity_name}</span>}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {hasChanges ? (
                      <button
                        onClick={() => setExpanded(isExpanded ? null : key)}
                        className="flex items-center gap-1 text-primary hover:underline"
                      >
                        {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                        Ver mudanças
                      </button>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
                {isExpanded && hasChanges && (
                  <tr className="bg-muted/20">
                    <td colSpan={5} className="px-4 py-3">
                      <pre className="text-xs text-muted-foreground whitespace-pre-wrap break-all max-h-40 overflow-y-auto scrollbar-thin">
                        {(() => {
                          try {
                            return JSON.stringify(JSON.parse(log.changes), null, 2);
                          } catch {
                            return log.changes;
                          }
                        })()}
                      </pre>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}