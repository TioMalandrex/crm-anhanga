import React, { useState, useEffect, useMemo } from "react";
import { DragDropContext, Droppable } from "@hello-pangea/dnd";
import { base44 } from "@/api/base44Client";
import { ETAPAS_FUNIL } from "@/lib/constants";
import { useToast } from "@/components/ui/use-toast";
import KanbanCard from "@/components/kanban/KanbanCard";
import KanbanDrawer from "@/components/kanban/KanbanDrawer";
import { useUserDataScope } from "@/lib/useUserDataScope";

const formatCurrency = (v) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);

export default function Kanban() {
  const [politicos, setPoliticos] = useState([]);
  const [atendimentos, setAtendimentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPolitico, setSelectedPolitico] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { toast } = useToast();

  const { isAdmin, colaboradorId } = useUserDataScope();

  useEffect(() => {
    // Políticos são base compartilhada (leitura para todos) — sempre carrega todos
    const politicosPromise = base44.entities.Politico.list("-created_date", 500);
    // Atendimentos são dados operacionais — filtrados por colaborador para usuários comuns
    const atendimentosPromise = isAdmin
      ? base44.entities.Atendimento.list("-data", 500)
      : base44.entities.Atendimento.filter({ colaborador_id: colaboradorId }, "-data", 500);
    Promise.all([politicosPromise, atendimentosPromise])
      .then(([p, a]) => {
        setPoliticos(p);
        setAtendimentos(a);
      })
      .catch(() => {
        toast({ title: "Erro ao carregar dados do Kanban", variant: "destructive" });
      })
      .finally(() => setLoading(false));
  }, [isAdmin, colaboradorId]);

  // Group atendimentos by politico_id (already sorted by date desc from API)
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

  // Group politicos by etapa_funil
  const politicosByEtapa = useMemo(() => {
    const columns = {};
    ETAPAS_FUNIL.forEach((e) => { columns[e.value] = []; });
    politicos.forEach((p) => {
      const etapa = p.etapa_funil || "prospeccao";
      if (!columns[etapa]) columns[etapa] = [];
      columns[etapa].push(p);
    });
    return columns;
  }, [politicos]);

  const onDragEnd = (result) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (!isAdmin) return; // usuários comuns não podem editar a base compartilhada
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const politico = politicos.find((p) => p.id === draggableId);
    if (!politico) return;
    const newEtapa = destination.droppableId;
    const oldEtapa = politico.etapa_funil || "prospeccao";

    // Optimistic update
    setPoliticos((prev) =>
      prev.map((p) => (p.id === draggableId ? { ...p, etapa_funil: newEtapa } : p))
    );

    // API call in background
    base44.entities.Politico.update(draggableId, { etapa_funil: newEtapa }).catch(() => {
      // Revert on error
      setPoliticos((prev) =>
        prev.map((p) => (p.id === draggableId ? { ...p, etapa_funil: oldEtapa } : p))
      );
      toast({ title: "Erro ao mover card", variant: "destructive" });
    });
  };

  const handleCardClick = (politico) => {
    setSelectedPolitico(politico);
    setDrawerOpen(true);
  };

  const handleDealUpdate = (politicoId, data) => {
    if (!isAdmin) return; // usuários comuns não podem editar a base compartilhada
    setPoliticos((prev) =>
      prev.map((p) => (p.id === politicoId ? { ...p, ...data } : p))
    );
    if (selectedPolitico?.id === politicoId) {
      setSelectedPolitico((prev) => ({ ...prev, ...data }));
    }
    base44.entities.Politico.update(politicoId, data).catch(() => {
      toast({ title: "Erro ao atualizar deal", variant: "destructive" });
    });
  };

  const handleNewAtendimento = async (data) => {
    const created = await base44.entities.Atendimento.create(data);
    setAtendimentos((prev) => [created, ...prev]);
    toast({ title: "Atendimento registrado com sucesso!" });
    return created;
  };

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
        <h1 className="text-xl font-bold text-foreground">Kanban Comercial</h1>
        <p className="text-sm text-muted-foreground">
          Funil de vendas — {politicos.length} {politicos.length === 1 ? "político" : "políticos"} no pipeline
        </p>
      </div>

      {/* Board */}
      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex-1 overflow-x-auto overflow-y-hidden p-4">
          <div className="flex h-full min-w-max gap-4">
            {ETAPAS_FUNIL.map((etapa) => {
              const items = politicosByEtapa[etapa.value] || [];
              const total = items.reduce((sum, p) => sum + (p.deal_valor || 0), 0);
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
                      {/* Column header */}
                      <div className="mx-1 mt-1 rounded-lg bg-card p-3 shadow-sm">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: etapa.color }}
                            />
                            <span className="text-sm font-semibold text-foreground">
                              {etapa.label}
                            </span>
                          </span>
                          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                            {items.length}
                          </span>
                        </div>
                        {total > 0 && (
                          <p className="mt-1 text-sm font-bold text-primary">
                            {formatCurrency(total)}
                          </p>
                        )}
                      </div>

                      {/* Cards area */}
                      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-1.5 py-2">
                        {items.map((p, index) => (
                          <KanbanCard
                            key={p.id}
                            politico={p}
                            index={index}
                            lastAtendimentoDate={atendimentosByPolitico[p.id]?.[0]?.data}
                            onCardClick={handleCardClick}
                            onDealUpdate={handleDealUpdate}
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

      {/* Drawer */}
      <KanbanDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        politico={selectedPolitico}
        atendimentos={selectedPolitico ? atendimentosByPolitico[selectedPolitico.id] || [] : []}
        onNewAtendimento={handleNewAtendimento}
      />
    </div>
  );
}