import React, { useState } from 'react';
import { ScrollText, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { useCrmAuth } from '@/lib/CrmAuthContext';
import { useMonitorAuditLog, useMonitorColaboradores } from '@/lib/useMonitor';
import AuditFilters from '@/components/auditoria/AuditFilters';
import AuditTable from '@/components/auditoria/AuditTable';
import ListPagination from '@/components/ui/ListPagination';

const PAGE_SIZE = 20;

export default function Auditoria() {
  const [filters, setFilters] = useState({ colaborador_id: '', event_type: 'all', period: '30d' });
  const [page, setPage] = useState(1);
  const { toast } = useToast();
  const { crmUser } = useCrmAuth();

  const isManager = crmUser?.role === 'admin' || crmUser?.role === 'gestor';

  const { data: colabData } = useMonitorColaboradores(isManager);
  const colaboradores = colabData?.colaboradores || [];

  const { data, isLoading } = useMonitorAuditLog(filters, page, isManager);
  const logs = data?.logs || [];
  const total = data?.total || 0;
  const totalPages = data?.totalPages || 1;
  const currentPage = data?.currentPage || 1;

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
    setPage(1);
  };

  const handleExport = () => {
    if (!logs.length) {
      toast({ title: 'Nenhum log para exportar', variant: 'destructive' });
      return;
    }
    const headers = ['Data', 'Colaborador', 'Evento', 'Entidade', 'Ação', 'Mudanças'];
    const rows = logs.map((l) => [
      new Date(l.created_date).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
      l.colaborador_nome || '',
      l.event_type || '',
      l.entity_type || '',
      l.action || '',
      (l.changes || '').replace(/"/g, "'"),
    ]);
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `auditoria_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Exportação concluída' });
  };

  if (!isManager) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <ScrollText className="mx-auto h-10 w-10 text-muted-foreground/40" />
          <p className="mt-3 text-sm text-muted-foreground">Acesso restrito a administradores e gestores.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ScrollText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Auditoria</h1>
            <p className="text-sm text-muted-foreground">Histórico de acessos, ações e modificações</p>
          </div>
        </div>
        <Button variant="outline" onClick={handleExport} disabled={isLoading || !logs.length}>
          <Download className="h-4 w-4 mr-2" />
          Exportar CSV
        </Button>
      </div>

      <AuditFilters filters={filters} onChange={handleFilterChange} colaboradores={colaboradores} />

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
        </div>
      ) : logs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-12 text-center">
          <ScrollText className="mx-auto h-8 w-8 text-muted-foreground/40" />
          <p className="mt-3 text-sm text-muted-foreground">Nenhum evento encontrado para os filtros selecionados.</p>
        </div>
      ) : (
        <>
          <AuditTable logs={logs} colaboradores={colaboradores} />
          <ListPagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setPage}
            total={total}
            pageSize={PAGE_SIZE}
          />
        </>
      )}
    </div>
  );
}