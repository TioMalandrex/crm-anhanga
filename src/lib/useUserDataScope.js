import { useCrmAuth } from '@/lib/CrmAuthContext';

/**
 * Returns the current CRM user's data scope.
 * - isAdmin: true for roles 'admin' and 'gestor' (see all data)
 * - colaboradorId: the Colaborador record ID (used to filter records)
 * - crmUser: the full CRM user object
 */
export function useUserDataScope() {
  const { crmUser } = useCrmAuth();
  const isAdmin = crmUser?.role === 'admin' || crmUser?.role === 'gestor';
  const colaboradorId = crmUser?.id;
  return { isAdmin, colaboradorId, crmUser };
}