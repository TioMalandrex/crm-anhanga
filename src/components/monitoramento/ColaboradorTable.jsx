import React, { useState, useMemo } from 'react';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';
import { ETAPAS_FUNIL } from '@/lib/constants';

const formatCurrency = (v) => (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 });

const formatLastAccess = (date) => {
  if (!date) return 'Nunca';
  const diff = Date.now() - new Date(date).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 1) return 'Agora';
  if (h < 24) return `Há ${h}h`;
  const d = Math.floor(h / 24);
  if (d === 1) return 'Ontem';
  return `Há ${d}d`;
};

const roleLabels = { admin: 'Admin', gestor: 'Gestor', user: 'Usuário' };

export default function ColaboradorTable({ stats, onSelect, selectedId }) {
  const [sortField, setSortField] = useState('dealsAtivos');
  const [sortDir, setSortDir] = useState('desc');

  const sorted = useMemo(() => {
    const arr = [...(stats || [])];
    arr.sort((a, b) => {
      if (sortField === 'nome') {
        return sortDir === 'asc' ? (a.nome || '').localeCompare(b.nome || '') : (b.nome || '').localeCompare(a.nome || '');
      }
      let aVal, bVal;
      if (sortField === 'lastAccess') {
        aVal = a.lastAccess ? new Date(a.lastAccess).getTime() : 0;
        bVal = b.lastAccess ? new Date(b.lastAccess).getTime() : 0;
      } else {
        aVal = a[sortField] || 0;
        bVal = b[sortField] || 0;
      }
      return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
    });
    return arr;
  }, [stats, sortField, sortDir]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field) return <ChevronsUpDown className="h-3 w-3 opacity-40" />;
    return sortDir === 'asc' ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />;
  };

  const columns = [
    { key: 'nome', label: 'Colaborador' },
    { key: 'lastAccess', label: 'Últ. Acesso' },
    { key: 'dealsAtivos', label: 'Deals' },
    { key: 'pipelineValor', label: 'Pipeline' },
    { key: 'atendimentos', label: 'Atend.' },
    { key: 'conversionRate', label: 'Conv.' },
  ];

  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((col) => (
              <TableHead key={col.key} className="cursor-pointer select-none" onClick={() => handleSort(col.key)}>
                <div className="flex items-center gap-1">
                  {col.label}
                  <SortIcon field={col.key} />
                </div>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((s) => (
            <TableRow
              key={s.id}
              className={`cursor-pointer ${selectedId === s.id ? 'bg-primary/5' : ''}`}
              onClick={() => onSelect(s.id)}
            >
              <TableCell>
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full shrink-0 ${s.recentActivity ? 'bg-green-500' : 'bg-muted-foreground/30'}`} />
                  <div>
                    <p className="font-medium">{s.nome}</p>
                    <Badge variant="outline" className="text-xs font-normal">{roleLabels[s.role] || s.role}</Badge>
                  </div>
                </div>
              </TableCell>
              <TableCell className="text-muted-foreground text-sm whitespace-nowrap">{formatLastAccess(s.lastAccess)}</TableCell>
              <TableCell>
                <span className="font-medium tabular-nums">{s.dealsAtivos}</span>
                <div className="flex gap-0.5 mt-1 flex-wrap">
                  {ETAPAS_FUNIL.map((e) => s.dealsByEtapa?.[e.value] > 0 && (
                    <span key={e.value} className="text-xs px-1.5 py-0.5 rounded" style={{ backgroundColor: e.color + '20', color: e.color }} title={`${e.label}: ${s.dealsByEtapa[e.value]}`}>
                      {s.dealsByEtapa[e.value]}
                    </span>
                  ))}
                </div>
              </TableCell>
              <TableCell className="font-medium tabular-nums whitespace-nowrap">{formatCurrency(s.pipelineValor)}</TableCell>
              <TableCell className="tabular-nums">{s.atendimentos}</TableCell>
              <TableCell>
                <span className={`font-medium tabular-nums ${s.conversionRate >= 30 ? 'text-green-600' : s.conversionRate >= 15 ? 'text-orange-600' : 'text-muted-foreground'}`}>
                  {s.conversionRate}%
                </span>
              </TableCell>
            </TableRow>
          ))}
          {sorted.length === 0 && (
            <TableRow>
              <TableCell colSpan={columns.length} className="text-center text-muted-foreground py-8">
                Nenhum colaborador encontrado
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}