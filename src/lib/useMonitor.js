import { useQuery } from '@tanstack/react-query';
import { useCrmAuth } from './CrmAuthContext';

export function useMonitorDashboard(period) {
  const { crmInvoke } = useCrmAuth();
  return useQuery({
    queryKey: ['monitorDashboard', period],
    queryFn: async () => {
      const res = await crmInvoke('crmMonitor', { action: 'getDashboard', period });
      return res.data;
    },
    staleTime: 15000,
    refetchInterval: 30000,
  });
}

export function useMonitorColaboradorDetail(colaborador_id, period, enabled = true) {
  const { crmInvoke } = useCrmAuth();
  return useQuery({
    queryKey: ['monitorDetail', colaborador_id, period],
    queryFn: async () => {
      const res = await crmInvoke('crmMonitor', { action: 'getColaboradorDetail', colaborador_id, period });
      return res.data;
    },
    enabled: !!colaborador_id && enabled,
    staleTime: 30000,
  });
}

export function useMonitorColaboradores(enabled = true) {
  const { crmInvoke } = useCrmAuth();
  return useQuery({
    queryKey: ['monitorColaboradores'],
    queryFn: async () => {
      const res = await crmInvoke('crmMonitor', { action: 'getColaboradores' });
      return res.data;
    },
    enabled,
    staleTime: 120000,
  });
}

export function useMonitorAuditLog(filters, page = 1, enabled = true) {
  const { crmInvoke } = useCrmAuth();
  return useQuery({
    queryKey: ['monitorAudit', filters, page],
    queryFn: async () => {
      const res = await crmInvoke('crmMonitor', { action: 'getAuditLog', ...filters, page });
      return res.data;
    },
    enabled,
    staleTime: 30000,
  });
}

export function useRelatorioMensal(mes, ano, colaborador_id, enabled = true) {
  const { crmInvoke } = useCrmAuth();
  return useQuery({
    queryKey: ['relatorioMensal', mes, ano, colaborador_id],
    queryFn: async () => {
      const res = await crmInvoke('crmMonitor', { action: 'getRelatorioMensal', mes, ano, colaborador_id: colaborador_id || undefined });
      return res.data;
    },
    enabled: !!mes && !!ano && enabled,
    staleTime: 60000,
  });
}