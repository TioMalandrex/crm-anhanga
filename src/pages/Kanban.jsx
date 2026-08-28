import React, { useState, useEffect, useMemo, useCallback } from "react";
import { DragDropContext, Droppable } from "@hello-pangea/dnd";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ETAPAS_FUNIL } from "@/lib/constants";
import { useToast } from "@/components/ui/use-toast";
import KanbanCard from "@/components/kanban/KanbanCard";
import KanbanDrawer from "@/components/kanban/KanbanDrawer";
import AddDealDialog from "@/components/kanban/AddDealDialog";
import StatusManagerDialog from "@/components/kanban/StatusManagerDialog";
import { useUserDataScope } from "@/lib/useUserDataScope";
import { useCachedAll, useCachedFiltered } from "@/lib/useCachedQuery";
import { useCrmData } from "@/lib/useCrmData";
import { useCrmAuth } from "@/lib/CrmAuthContext";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Settings2 } from "lucide-react";

const formatCurrency = (v) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);

export default function Kanban() {
  const [deals, setDeals] = useState([]);
  const [politicos, setPoliticos] = useState([]);
  const [camaras, setCamaras] = useState([]);
  const [atendimentos, setAtendimentos] = useState([]);
  const [colaboradores, setColaboradores] = useState([]);
  const [selectedPolitico, setSelectedPolitico] = useState(null);
  const [selectedCamara, setSelectedCamara] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [colaboradorFilter, setColaboradorFilter] = useState("all");
  const [dealTypeFilter, setDealTypeFilter] = useState("ambos");
  const [dealStatuses, setDealStatuses] = useState([]);
  const [statusManagerOpen, setStatusManagerOpen] = useState(false);
  const { toast } = useToast();
  const { isAdmin, colaboradorId } = useUserDataScope();
  const queryClient = useQueryClient();
  const { updateDeal, deleteDeal } = useCrmData();
  const { crmInvoke } = useCrmAuth();

  const loadDealStatuses = useCallback(() => {
    base44.entities.DealStatus.list("ordem", 100)
      .then((data) => setDealStatuses(data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadDealStatuses();
  }, [loadDealStatuses]);

  const dealsServerFilter = isAdmin
    ? (colaboradorFilter === "all" ? {} : { colaborador_id: colaboradorFilter })
    : { colaborador_id: colaboradorId };
  const atendimentosServerFilter = isAdmin ? {} : { colaborador_id: colaboradorId };

  const politicosQuery = useCachedAll({ entity: base44.entities.Politico, queryKey: "politicos", sort: "nome" });
  const camarasQuery = useCachedAll({ entity: base44.entities.Camara, queryKey: "camaras", sort: "nome" });
  const dealsQuery = useCachedFiltered({
    entity: base44.entities.Deal,
    queryKey: "deals",
    filters: dealsServerFilter,
    sort: "-created_date",
    enabled: isAdmin || !!colaboradorId,
  });
  const atendimentosQuery = useCachedFiltered({
    entity: base44.entities.Atendimento,
    queryKey: "atendimentos",
    filters: atendimentosServerFilter,
    sort: "-data",
    enabled: isAdmin || !!colaboradorId,
  });
  const colaboradoresQuery = useQuery({
    queryKey: ["colaboradores"],
    queryFn: async () => {
      const res = await crmInvoke("crmAuth", { action: "listUsers" });
      return (res?.data?.users || [])
        .filter((u) => u.status === "aprovado" && u.nome_usuario !== "Admin")
        .map((u) => ({ id: u.id, nome_completo: u.nome_completo }));
    },
    enabled: isAdmin,
    staleTime: 60000,
  });

  useEffect(() => { setPoliticos(politicosQuery.data || []); }, [politicosQuery.data]);
  useEffect(() => { setCamaras(camarasQuery.data || []); }, [camarasQuery.data]);
  useEffect(() => { setDeals(dealsQuery.data || []); }, [dealsQuery.data]);
  useEffect(() => { setAtendimentos(atendimentosQuery.data || []); }, [atendimentosQuery.data]);
  useEffect(() => { setColaboradores(colaboradoresQuery.data || []); }, [colaboradoresQuery.data]);

  const loading = politicosQuery.isLoading || camarasQuery.isLoading || dealsQuery.isLoading || atendimentosQuery.isLoading;

  const politicoMap = useMemo(() => {
    const map = {};
    politicos.forEach((p) => { map[p.id] = p; });
    return map;
  }, [politicos]);

  const camaraMap = useMemo(() => {
    const map = {};
    camaras.forEach((c) => { map[c.id] = c; });
    return map;
  }, [camaras]);

  const atendimentosByPolitico = useMemo(() => {
    const map = {};
    atendimentos.forEach((a) => {
      if (!map[a.politico_id]) map[a.politico_id] = [];
      map[a.politico_id].push(a);
    });
    Object.keys(map).forEach((k) =>
      map[k].sort((a, b) => new Date(b.data) - new Date(a.data))
    );
    return map;
  }, [atendimentos]);

  const atendimentosByCamara = useMemo(() => {
    const map = {};
    atendimentos.forEach((a) => {
      if (!a.camara_id) return;
      if (!map[a.camara_id]) map[a.camara_id] = [];
      map[a.camara_id].push(a);
    });
    Object.keys(map).forEach((k) =>
      map[k].sort((a, b) => new Date(b.data) - new Date(a.data))
    );
    return map;
  }, [atendimentos]);

  const filteredDeals = useMemo(
    () => dealTypeFilter === "ambos" ? deals : deals.filter((d) => d.deal_type === dealTypeFilter),
    [deals, dealTypeFilter]
  );

  const dealsByEtapa = useMemo(() => {
    const columns = {};
    ETAPAS_FUNIL.forEach((e) => { columns[e.value] = []; });
    filteredDeals.forEach((d) => {
      const etapa = d.etapa_funil || "prospeccao";
      if (!columns[etapa]) columns[etapa] = [];
      columns[etapa].push(d);
    });
    return columns;
  }, [filteredDeals]);

  const onDragEnd = (result) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const deal = deals.find((d) => d.id === draggableId);
    if (!deal) return;
    const newEtapa = destination.droppableId;
    const oldEtapa = deal.etapa_funil || "prospeccao";

    setDeals((prev) =>
      prev.map((d) => (d.id === draggableId ? { ...d, etapa_funil: newEtapa } : d))
    );

    updateDeal(draggableId, { etapa_funil: newEtapa })
      .then(() => queryClient.invalidateQueries({ queryKey: ["deals"] }))
      .catch(() => {
        setDeals((prev) =>
          prev.map((d) => (d.id === draggableId ? { ...d, etapa_funil: oldEtapa } : d))
        );
        queryClient.invalidateQueries({ queryKey: ["deals"] });
        toast({ title: "Erro ao mover card", variant: "destructive" });
      });
  };

  const handleCardClick = (deal) => {
    if (deal.deal_type === "camara") {
      const camara = camaraMap[deal.camara_id];
      if (camara) {
        setSelectedCamara(camara);
        setSelectedPolitico(null);
        setDrawerOpen(true);
      }
    } else {
      const politico = politicoMap[deal.politico_id];
      if (politico) {
        setSelectedPolitico(politico);
        setSelectedCamara(null);
        setDrawerOpen(true);
      }
    }
  };

  const handleDealUpdate = (dealId, data) => {
    setDeals((prev) =>
      prev.map((d) => (d.id === dealId ? { ...d, ...data } : d))
    );
    updateDeal(dealId, data)
      .then(() => queryClient.invalidateQueries({ queryKey: ["deals"] }))
      .catch(() => {
        toast({ title: "Erro ao atualizar deal", variant: "destructive" });
        queryClient.invalidateQueries({ queryKey: ["deals"] });
      });
  };

  const handleDealDelete = (dealId) => {
    deleteDeal(dealId)
      .then(() => {
        setDeals((prev) => prev.filter((d) => d.id !== dealId));
        queryClient.invalidateQueries({ queryKey: ["deals"] });
        toast({ title: "Deal removido do seu Kanban" });
      })
      .catch(() => {
        toast({ title: "Erro ao remover deal", variant: "destructive" });
      });
  };

  const handleNewAtendimento = async (data) => {
    const created = await base44.entities.Atendimento.create(data);
    setAtendimentos((prev) => [created, ...prev]);
    queryClient.invalidateQueries({ queryKey: ["atendimentos"] });
    toast({ title: "Atendimento registrado com sucesso!" });
    return created;
  };

  const handleAddDeal = async (data) => {
    if (data.bulk) {
      const { entity_ids, deal_type, etapa_funil, deal_status, deal_valor } = data;
      const idField = deal_type === "camara" ? "camara_id" : "politico_id";
      try {
        const created = await base44.entities.Deal.bulkCreate(
          entity_ids.map((eid) => ({
            [idField]: eid,
            deal_type,
            colaborador_id: colaboradorId,
            etapa_funil,
            deal_status,
            deal_valor: deal_valor ?? null,
          }))
        );
        setDeals((prev) => [...created, ...prev]);
        queryClient.invalidateQueries({ queryKey: ["deals"] });
        toast({ title: `${created.length} ${deal_type === "camara" ? "câmara(s)" : "político(s)"} adicionado(s) ao Kanban!` });
      } catch {
        toast({ title: "Erro ao adicionar em massa", variant: "destructive" });
      }
      return;
    }
    const created = await base44.entities.Deal.create({
      ...data,
      colaborador_id: colaboradorId,
    });
    setDeals((prev) => [created, ...prev]);
    queryClient.invalidateQueries({ queryKey: ["deals"] });
    toast({ title: `${data.deal_type === "camara" ? "Câmara" : "Político"} adicionado ao seu Kanban!` });
  };

  const defaultStatusName = dealStatuses[0]?.nome || "nova";

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary"></div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-57px)] flex-col bg-background lg:h-screen">
      {/* Header */}
      <div className="border-b border-border bg-card px-6 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground">Kanban Comercial</h1>
            <p className="text-sm text-muted-foreground">
              {isAdmin ? "Visão geral do funil" : "Seu funil de vendas privado"} — {filteredDeals.length} {filteredDeals.length === 1 ? "deal" : "deals"} no pipeline
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg border border-border bg-muted/30 p-0.5">
              {[
                { value: "ambos", label: "Ambos" },
                { value: "politico", label: "Políticos" },
                { value: "camara", label: "Câmaras" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDealTypeFilter(opt.value)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    dealTypeFilter === opt.value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {isAdmin && (
              <Select value={colaboradorFilter} onValueChange={setColaboradorFilter}>
                <SelectTrigger className="w-52">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os colaboradores</SelectItem>
                  {colaboradores.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.nome_completo}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {isAdmin && (
              <Button variant="outline" onClick={() => setStatusManagerOpen(true)}>
                <Settings2 className="h-4 w-4 mr-1" />
                Gerenciar Status
              </Button>
            )}
            <Button onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Adicionar ao Funil
            </Button>
          </div>
        </div>
      </div>

      {/* Board */}
      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex-1 overflow-x-auto overflow-y-hidden p-4">
          <div className="flex h-full min-w-max gap-4">
            {ETAPAS_FUNIL.map((etapa) => {
              const items = dealsByEtapa[etapa.value] || [];
              const total = items.reduce((sum, d) => sum + (d.deal_valor || 0), 0);
              return (
                <Droppable key={etapa.value} droppableId={etapa.value}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`flex w-72 flex-col rounded-lg transition-colors ${
                        snapshot.isDraggingOver ? "bg-muted-foreground/20" : "bg-muted/40"
                      }`}
                    >
                      <div className="mx-1 mt-1 rounded-lg bg-card p-3 shadow-sm">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: etapa.color }} />
                            <span className="text-sm font-semibold text-foreground">{etapa.label}</span>
                          </span>
                          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                            {items.length}
                          </span>
                        </div>
                        {total > 0 && (
                          <p className="mt-1 text-sm font-bold text-primary">{formatCurrency(total)}</p>
                        )}
                      </div>

                      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-1.5 py-2">
                        {items.map((deal, index) => (
                          <KanbanCard
                            key={deal.id}
                            deal={deal}
                            politico={deal.deal_type === "camara" ? null : politicoMap[deal.politico_id]}
                            camara={deal.deal_type === "camara" ? camaraMap[deal.camara_id] : null}
                            index={index}
                            lastAtendimentoDate={atendimentosByPolitico[deal.politico_id]?.[0]?.data}
                            onCardClick={handleCardClick}
                            onDealUpdate={handleDealUpdate}
                            onDealDelete={handleDealDelete}
                            dealStatuses={dealStatuses}
                          />
                        ))}
                        {provided.placeholder}
                        {items.length === 0 && !snapshot.isDraggingOver && (
                          <div className="flex h-20 items-center justify-center rounded-lg border-2 border-dashed border-border text-xs text-muted-foreground">
                            Arraste cards aqui
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </Droppable>
              );
            })}
          </div>
        </div>
      </DragDropContext>

      <KanbanDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        politico={selectedPolitico}
        camara={selectedCamara}
        atendimentos={
          selectedPolitico
            ? atendimentosByPolitico[selectedPolitico.id] || []
            : selectedCamara
            ? atendimentosByCamara[selectedCamara.id] || []
            : []
        }
        onNewAtendimento={handleNewAtendimento}
      />

      <AddDealDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        politicos={politicos}
        camaras={camaras}
        existingDealIds={deals.map((d) => d.deal_type === "camara" ? d.camara_id : d.politico_id).filter(Boolean)}
        onAdd={handleAddDeal}
        dealStatuses={dealStatuses}
      />

      <StatusManagerDialog
        open={statusManagerOpen}
        onOpenChange={setStatusManagerOpen}
        onStatusesChanged={loadDealStatuses}
      />
    </div>
  );
}