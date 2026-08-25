import React, { useState, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Search, CalendarCheck, FileDown } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { TIPOS_ATENDIMENTO, STATUS_ATENDIMENTO } from "@/lib/constants";
import { gerarRelatorioAtendimentosPDF } from "@/lib/relatorioAtendimentos";
import AtendimentoList from "@/components/atendimentos/AtendimentoList";
import AtendimentoForm from "@/components/atendimentos/AtendimentoForm";
import ListPagination from "@/components/ui/ListPagination";
import { useUserDataScope } from "@/lib/useUserDataScope";
import { useCrmData } from "@/lib/useCrmData";
import { usePaginatedQuery } from "@/lib/usePaginatedQuery";
import { useCachedAll } from "@/lib/useCachedQuery";
import { fetchAllFiltered } from "@/lib/entityPagination";

const emptyFilters = { busca: "", tipo: "", status: "", entidade: "" };
const PAGE_SIZE = 24;

export default function Atendimentos() {
  const [filters, setFilters] = useState(emptyFilters);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const { toast } = useToast();
  const { isAdmin, colaboradorId } = useUserDataScope();
  const { logReport } = useCrmData();
  const queryClient = useQueryClient();

  const serverFilters = {};
  if (filters.tipo) serverFilters.tipo = filters.tipo;
  if (filters.status) serverFilters.status = filters.status;
  if (filters.entidade) serverFilters.atendimento_type = filters.entidade;
  if (!isAdmin) serverFilters.colaborador_id = colaboradorId;

  const { data: politicos } = useCachedAll({
    entity: base44.entities.Politico,
    queryKey: "politicos",
    sort: "nome",
  });
  const { data: camaras } = useCachedAll({
    entity: base44.entities.Camara,
    queryKey: "camaras",
    sort: "nome",
  });
  const politicoMap = useMemo(
    () => Object.fromEntries((politicos || []).map((p) => [p.id, p.nome])),
    [politicos]
  );
  const camaraMap = useMemo(
    () => Object.fromEntries((camaras || []).map((c) => [c.id, c.nome])),
    [camaras]
  );

  const clientFilter = useCallback(
    (a) => {
      if (!filters.busca) return true;
      const q = filters.busca.toLowerCase();
      const type = a.atendimento_type || (a.politico_id ? "politico" : "camara");
      const nome = type === "camara" ? (camaraMap[a.camara_id] || "") : (politicoMap[a.politico_id] || "");
      return [a.assunto, a.descricao, a.responsavel, nome].filter(Boolean).some((v) => v.toLowerCase().includes(q));
    },
    [filters.busca, politicoMap, camaraMap]
  );
  const clientFilterKey = filters.busca + "::" + Object.keys(politicoMap).length + "::" + Object.keys(camaraMap).length;

  const { data, total, currentPage, totalPages, setPage, isLoading, isFetching } = usePaginatedQuery({
    entity: base44.entities.Atendimento,
    queryKey: "atendimentos",
    serverFilters,
    clientFilter,
    clientFilterKey,
    sort: "-data",
    pageSize: PAGE_SIZE,
    enabled: isAdmin || !!colaboradorId,
  });

  const handleGerarPDF = async () => {
    setGeneratingPdf(true);
    try {
      const allFiltered = await fetchAllFiltered(base44.entities.Atendimento, serverFilters, "-data", 5000);
      const q = filters.busca?.toLowerCase();
      const finalList = q
        ? allFiltered.filter((a) => {
            const type = a.atendimento_type || (a.politico_id ? "politico" : "camara");
            const nome = type === "camara" ? (camaraMap[a.camara_id] || "") : (politicoMap[a.politico_id] || "");
            return [a.assunto, a.descricao, a.responsavel, nome].filter(Boolean).some((v) => v.toLowerCase().includes(q));
          })
        : allFiltered;
      if (!finalList.length) {
        toast({ title: "Nenhum atendimento para gerar relatório.", variant: "destructive" });
        return;
      }
      gerarRelatorioAtendimentosPDF(finalList, politicoMap, camaraMap, filters);
      logReport('Atendimento', 'Relatório de Atendimentos', filters);
      toast({ title: "Relatório PDF gerado com sucesso!" });
    } catch {
      toast({ title: "Erro ao gerar relatório", variant: "destructive" });
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleCreate = async (formData) => {
    setSubmitting(true);
    try {
      await base44.entities.Atendimento.create(formData);
      toast({ title: "Atendimento registrado com sucesso!" });
      setDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["atendimentos"] });
    } catch {
      toast({ title: "Erro ao registrar atendimento", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleChanged = () => queryClient.invalidateQueries({ queryKey: ["atendimentos"] });

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Atendimentos</h1>
          <p className="text-sm text-muted-foreground">
            {isLoading ? "Carregando..." : `${total} atendimento(s)`}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleGerarPDF} disabled={generatingPdf || isLoading}>
            <FileDown className="h-4 w-4 mr-1" />
            {generatingPdf ? "Gerando..." : "Relatório PDF"}
          </Button>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-1" />
            Novo Atendimento
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 rounded-xl border border-border bg-card p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label>Buscar</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input value={filters.busca} onChange={(e) => setFilters({ ...filters, busca: e.target.value })} placeholder="Assunto, político..." className="pl-9" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Tipo</Label>
            <Select value={filters.tipo || "all"} onValueChange={(v) => setFilters({ ...filters, tipo: v === "all" ? "" : v })}>
              <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {TIPOS_ATENDIMENTO.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={filters.status || "all"} onValueChange={(v) => setFilters({ ...filters, status: v === "all" ? "" : v })}>
              <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {STATUS_ATENDIMENTO.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Entidade</Label>
            <Select value={filters.entidade || "all"} onValueChange={(v) => setFilters({ ...filters, entidade: v === "all" ? "" : v })}>
              <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="politico">Político</SelectItem>
                <SelectItem value="camara">Câmara</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
        </div>
      ) : total === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-12 text-center">
          <CalendarCheck className="mx-auto h-8 w-8 text-muted-foreground/40" />
          <p className="mt-3 text-sm text-muted-foreground">Nenhum atendimento registrado.</p>
        </div>
      ) : (
        <>
          {isFetching && (
            <div className="mb-3 flex justify-end">
              <span className="text-xs text-muted-foreground">Atualizando...</span>
            </div>
          )}
          <AtendimentoList atendimentos={data} politicoMap={politicoMap} camaraMap={camaraMap} showEntidadeName onChanged={handleChanged} />
          <ListPagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setPage}
            total={total}
            pageSize={PAGE_SIZE}
          />
        </>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto scrollbar-thin">
          <DialogHeader>
            <DialogTitle>Novo Atendimento</DialogTitle>
          </DialogHeader>
          <AtendimentoForm
            onSubmit={handleCreate}
            isSubmitting={submitting}
            onCancel={() => setDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}