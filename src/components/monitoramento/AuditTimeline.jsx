import React from 'react';
import { LogIn, LogOut, AlertCircle, Plus, Pencil, Trash2, ArrowRightLeft, Eye, Download, FileText } from 'lucide-react';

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

const formatTime = (date) => {
  const diff = Date.now() - new Date(date).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 1) return 'Agora';
  if (h < 24) return `Há ${h}h`;
  const days = Math.floor(h / 24);
  return `Há ${days}d`;
};

export default function AuditTimeline({ logs }) {
  if (!logs || logs.length === 0) {
    return <p className="text-sm text-muted-foreground text-center py-4">Sem atividade registrada</p>;
  }

  return (
    <div className="space-y-2 max-h-80 overflow-y-auto scrollbar-thin pr-2">
      {logs.map((log, i) => {
        const cfg = eventConfig[log.event_type] || eventConfig.update;
        return (
          <div key={log.id || i} className="flex gap-3">
            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${cfg.bg}`}>
              <cfg.icon className={`h-4 w-4 ${cfg.color}`} />
            </div>
            <div className="flex-1 min-w-0 pb-3 border-b border-border last:border-0">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">{cfg.label}</p>
                <span className="text-xs text-muted-foreground shrink-0">{formatTime(log.created_date)}</span>
              </div>
              <p className="text-xs text-muted-foreground truncate">
                {log.entity_type}{log.entity_name ? `: ${log.entity_name}` : ''}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}