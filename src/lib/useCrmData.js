import { useCrmAuth } from './CrmAuthContext';

/**
 * Hook que encapsula operações de CRUD via backend function crmData.
 * Todas as escritas passam pelo backend com validação JWT + asServiceRole (bypassa RLS).
 */
export function useCrmData() {
  const { crmInvoke } = useCrmAuth();

  const invoke = async (action, payload = {}) => {
    const res = await crmInvoke('crmData', { action, ...payload });
    return res.data;
  };

  return {
    // Politico
    createPolitico: (data) => invoke('createPolitico', { data }),
    updatePolitico: (id, data) => invoke('updatePolitico', { id, data }),
    deletePolitico: (id) => invoke('deletePolitico', { id }),
    bulkCreatePoliticos: (records) => invoke('bulkCreatePoliticos', { records }),
    // Camara
    createCamara: (data) => invoke('createCamara', { data }),
    updateCamara: (id, data) => invoke('updateCamara', { id, data }),
    deleteCamara: (id) => invoke('deleteCamara', { id }),
    bulkCreateCamaras: (records) => invoke('bulkCreateCamaras', { records }),
    // Deal
    createDeal: (data) => invoke('createDeal', { data }),
    updateDeal: (id, data) => invoke('updateDeal', { id, data }),
    deleteDeal: (id) => invoke('deleteDeal', { id }),
    bulkCreateDeals: (records) => invoke('bulkCreateDeals', { records }),
    // Atendimento
    createAtendimento: (data) => invoke('createAtendimento', { data }),
    updateAtendimento: (id, data) => invoke('updateAtendimento', { id, data }),
    deleteAtendimento: (id) => invoke('deleteAtendimento', { id }),
    // Audit
    logPageView: (page, path) => invoke('logPageView', { page, path }),
    logExport: (entity_type, entity_name, count, filters = {}) => invoke('logExport', { entity_type, entity_name, count, filters }),
    logReport: (entity_type, report_name, filters = {}) => invoke('logReport', { entity_type, report_name, filters }),
  };
}